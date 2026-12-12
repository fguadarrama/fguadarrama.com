/* Morph the sample coordinates and pigment weights, keeping one stationary grain.
   The animated shader is derived without changing its original source or t=0 path. */
(() => {
  'use strict';
  const helpers=`
uniform sampler2D u_paragraphField;
uniform float u_paragraphMix,u_paragraphRotation,u_paragraphOrganic,u_paragraphFalloff;
uniform vec4 u_paragraphGeometry;
float paragraphExtend(float x){
  float m=.06;
  if(x<m)return m*exp((x-m)/m);
  if(x>1.-m)return 1.-m*exp((1.-m-x)/m);
  return x;
}
vec2 paragraphPoint(vec2 uv){
  vec2 d=uv-u_paragraphGeometry.xy;
  float a=u_paragraphRotation;
  vec2 p=vec2(.735,.315)+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/u_paragraphGeometry.zw;
  p+=(vec2(fbm(p*2.+vec2(1.3,4.2)),fbm(p*2.+vec2(6.1,2.4)))-.46875)*vec2(.12,.10)*u_paragraphOrganic;
  return p;
}
`;
  const field=`
  if(u_has_reference>.5){
    vec2 originalPoint=(p-vec2(.662920099,.331507346))/breathing+vec2(.662920099,.331507346);
    vec2 destination=paragraphPoint(vec2(vUv.x,1.-vUv.y));
    // Transport the same cloud to its reading geometry instead of dissolving
    // two unrelated images. Closing traverses these exact coordinates in reverse.
    vec2 point=mix(originalPoint,destination,u_paragraphMix);
    vec2 mirrored=1.-abs(mod(point,2.)-1.);
    vec3 source=texture2D(u_reference,mirrored).rgb;
    vec3 cream=vec3(238.,234.,222.)/255.;
    vec3 blue=vec3(7.,61.,172.)/255.;
    vec3 pale=vec3(203.,217.,227.)/255.;
    vec3 a=blue-cream,b=pale-cream,d=source-cream;
    float aa=dot(a,a),ab=dot(a,b),bb=dot(b,b);
    vec2 fitted=max(vec2(dot(a,d)*bb-dot(b,d)*ab,dot(b,d)*aa-dot(a,d)*ab)/max(aa*bb-ab*ab,.000001),0.);
    fitted/=max(1.,fitted.x+fitted.y);
    vec3 raw=vec3(max(0.,1.-fitted.x-fitted.y),fitted.y,fitted.x);
    vec3 residual=source-(cream*raw.x+pale*raw.y+blue*raw.z);
    vec4 fieldSample=texture2D(u_paragraphField,vec2(paragraphExtend(point.x),paragraphExtend(point.y)));
    float deep=dot(fieldSample.rg,vec2(256./257.,1./257.));
    float light=dot(fieldSample.ba,vec2(256./257.,1./257.));
    vec3 soft=vec3(max(0.,1.-deep-light),light,deep);
    vec3 pigments=mix(raw,soft,u_paragraphMix);
    pigments.z=pow(max(pigments.z,0.),mix(1.,u_paragraphFalloff,u_paragraphMix));
    pigments*=u_density;
    pigments/=max(dot(pigments,vec3(1.)),.000001);
    color=u_cream*pigments.x+u_pale*pigments.y+u_cobalt*pigments.z+residual*(1.-u_paragraphMix);
  }
`;
  const source=ReferenceAuroraShaders.fragment;
  const start=source.indexOf('  if (u_has_reference > 0.5) {');
  const end=source.indexOf('  // GradFlow grain',start);
  if(start<0||end<0)throw new Error('No se encontró el campo de referencia para la transición.');
  window.ParagraphTransition=Object.freeze({fragment:
    (source.slice(0,start)+field+source.slice(end)).replace('void main() {',helpers+'\nvoid main() {')});
})();
