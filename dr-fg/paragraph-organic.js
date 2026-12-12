/* Still paragraph renderer. The original animated shader/texture are untouched. */
(() => {
  'use strict';
  const fragment=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_field;
uniform vec4 u_geometry;
uniform float u_rotation,u_organic,u_falloff,u_noise,u_exposure;
uniform vec3 u_density,u_cream,u_pale,u_cobalt;
varying vec2 vUv;
vec2 hash(vec2 p){return fract(sin(vec2(dot(p,vec2(2127.1,81.17)),dot(p,vec2(1269.5,283.37))))*43758.5453);}
float smoothNoise(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
  return .5+.5*mix(mix(dot(-1.0+2.0*hash(i),f),dot(-1.0+2.0*hash(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),
    mix(dot(-1.0+2.0*hash(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(-1.0+2.0*hash(i+vec2(1.,1.)),f-vec2(1.,1.)),u.x),u.y);
}
float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=a*smoothNoise(p);p*=2.;a*=.5;}return n;}
float extend(float x){
  // C1 edge extension: no mirrored copy and no abrupt clamp crease.
  float m=.06;
  if(x<m)return m*exp((x-m)/m);
  if(x>1.-m)return 1.-m*exp((1.-m-x)/m);
  return x;
}
void main(){
  vec2 uv=vec2(vUv.x,1.-vUv.y),d=uv-u_geometry.xy;
  float a=u_rotation;
  vec2 p=vec2(.735,.315)+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/u_geometry.zw;
  p+=(vec2(fbm(p*2.+vec2(1.3,4.2)),fbm(p*2.+vec2(6.1,2.4)))-.46875)*vec2(.12,.10)*u_organic;
  vec4 fieldSample=texture2D(u_field,vec2(extend(p.x),extend(p.y)));
  // Two smoothly interpolated 16-bit weights prevent visible tonal steps.
  float blue=dot(fieldSample.rg,vec2(256./257.,1./257.));
  float light=dot(fieldSample.ba,vec2(256./257.,1./257.));
  vec3 weights=vec3(max(0.,1.-blue-light),light,pow(max(blue,0.),u_falloff))*u_density;
  weights/=max(dot(weights,vec3(1.)),.000001);
  vec3 color=u_cream*weights.x+u_pale*weights.y+u_cobalt*weights.z;
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  color*=1.-u_noise*.4+u_noise*grain*.4;
  gl_FragColor=vec4(clamp(color*u_exposure,0.,1.),1.);
}`;
  function gaussian(field,width,height,sigma){
    const radius=Math.ceil(sigma*3),kernel=[];let total=0;
    for(let k=-radius;k<=radius;k++){const v=Math.exp(-k*k/(2*sigma*sigma));kernel.push(v);total+=v;}
    for(let i=0;i<kernel.length;i++)kernel[i]/=total;
    const horizontal=new Float32Array(field.length),result=new Float32Array(field.length);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<2;c++){
      let value=0;
      for(let k=-radius;k<=radius;k++)value+=field[(y*width+Math.max(0,Math.min(width-1,x+k)))*2+c]*kernel[k+radius];
      horizontal[(y*width+x)*2+c]=value;
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<2;c++){
      let value=0;
      for(let k=-radius;k<=radius;k++)value+=horizontal[(Math.max(0,Math.min(height-1,y+k))*width+x)*2+c]*kernel[k+radius];
      result[(y*width+x)*2+c]=value;
    }
    return result;
  }
  function colorField(image,width,height){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height).data,result=new Float32Array(width*height*2);
    const cream=[238,234,222].map(v=>v/255),blue=[7,61,172].map(v=>v/255),pale=[203,217,227].map(v=>v/255);
    const a=blue.map((v,i)=>v-cream[i]),b=pale.map((v,i)=>v-cream[i]);
    const dot=(u,v)=>u.reduce((n,x,i)=>n+x*v[i],0);
    const aa=dot(a,a),ab=dot(a,b),bb=dot(b,b),det=Math.max(aa*bb-ab*ab,.000001);
    for(let i=0;i<width*height;i++){
      const d=[0,1,2].map(c=>pixels[i*4+c]/255-cream[c]);
      const deep=Math.max(0,(dot(a,d)*bb-dot(b,d)*ab)/det),light=Math.max(0,(dot(b,d)*aa-dot(a,d)*ab)/det);
      const sum=Math.max(1,deep+light);result[i*2]=deep/sum;result[i*2+1]=light/sum;
    }
    return result;
  }
  function pack(field){
    const bytes=new Uint8Array(field.length*2);
    for(let i=0;i<field.length;i++){
      const value=Math.round(Math.max(0,Math.min(1,field[i]))*65535);
      bytes[i*2]=value>>8;bytes[i*2+1]=value&255;
    }
    return bytes;
  }
  function create(gl,image){
    const compile=(type,source)=>{
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const vertex=compile(gl.VERTEX_SHADER,ReferenceAuroraShaders.vertex),frag=compile(gl.FRAGMENT_SHADER,fragment);
    const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,frag);gl.bindAttribLocation(program,0,'position');gl.linkProgram(program);
    gl.deleteShader(vertex);gl.deleteShader(frag);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    const keys=['u_field','u_geometry','u_rotation','u_organic','u_falloff','u_noise','u_exposure','u_density','u_cream','u_pale','u_cobalt'];
    const uniforms=Object.fromEntries(keys.map(key=>[key,gl.getUniformLocation(program,key)]));
    const width=192,height=108,base=colorField(image,width,height),texture=gl.createTexture();let lastBlur=-1;
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    function bind(state){
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
      if(lastBlur!==state.blur){
        const sigma=Math.hypot(1.4,state.blur*width/image.naturalWidth);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,pack(gaussian(base,width,height,sigma)));
        lastBlur=state.blur;
      }
    }
    function draw(state){
      bind(state);gl.useProgram(program);
      const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
      gl.uniform1i(uniforms.u_field,1);
      gl.uniform4f(uniforms.u_geometry,state.centerX,state.centerY,state.expandX,state.expandY);
      gl.uniform1f(uniforms.u_rotation,state.rotation*Math.PI/180);
      gl.uniform1f(uniforms.u_organic,state.organic);
      gl.uniform1f(uniforms.u_falloff,state.falloff);
      gl.uniform1f(uniforms.u_noise,state.noise);gl.uniform1f(uniforms.u_exposure,state.exposure);
      gl.uniform3f(uniforms.u_density,state.ivoryOn?state.ivoryDensity:0,state.paleOn?state.paleDensity:0,state.cobaltDensity);
      gl.uniform3f(uniforms.u_cream,...rgb(state.ivory));gl.uniform3f(uniforms.u_pale,...rgb(state.pale));gl.uniform3f(uniforms.u_cobalt,...rgb(state.cobalt));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {draw,bind,destroy(){gl.deleteTexture(texture);gl.deleteProgram(program);}};
  }
  window.ParagraphOrganic=Object.freeze({create,gaussian,pack});
})();
