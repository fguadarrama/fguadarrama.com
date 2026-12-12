'use strict';
/* Standalone WebGL renderer; no framework or dependency on /dr-fg. */
window.createReferenceAurora = (canvas, options = {}) => {
  const stage = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const defaults = {
    speed: 1, intensity: 1, scale: 1.2, noise: 0, direction: 0,
    directional: 0, interactive: 0, density: [1, 1, 1],
    deformation: 1, drift: 1, breathing: 1,
    pointerStrength: 1, pointerRadius: .38, pointerSmoothing: 80, pointerMode: 1,
    colors: [238/255,235/255,222/255,203/255,217/255,227/255,7/255,61/255,172/255]
  };
  const copy = value => ({...value, density:[...value.density], colors:[...value.colors]});
  let target=copy(defaults), current=copy(defaults), from=copy(defaults);
  let transition=options.transition ?? 700, blendStart=0, blending=false;
  let gl=null, program=null, buffer=null, texture=null, uniforms={}, hasReference=false, initVersion=0;
  const referenceImage=options.image || new Image();
  if(!options.image)referenceImage.src=options.reference ?? 'assets/reference.jpg';
  let ready=false, stopped=false, paused=options.paused ?? reduced.matches;
  let frozen=false, resumePending=false;
  let paragraphPreview=null;
  let organicParagraph=null;
  let paragraphProgram=null,paragraphUniforms={};
  // One reversible timeline; never restart from either endpoint on interruption.
  const paragraphDuration=3000;
  const paragraphResumeLead=1200;
  let paragraphPosition=0,paragraphTarget=0;
  let paragraphReturning=false;
  let reportedParagraphMix=0;
  const paragraphMoving=()=>paragraphPosition!==paragraphTarget;
  const paragraphMix=()=> (1-Math.cos(Math.PI*paragraphPosition))/2;
  let transportTime=0, configTime=0;
  const autoMotion=new MotionEnvelope(paused?0:1);
  const sceneMotion=new MotionEnvelope(1);
  let previousState='';
  let inView=true, active=true, raf=0, last=0, lastDraw=0;
  let time=0, offset=[0,0];
  const pointer={x:.5,y:.5,targetX:.5,targetY:.5,inside:false,strength:0};
  let lastPointerReport=0;
  const finite=(value,min,max,fallback)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
  const scalarKeys=['speed','intensity','scale','noise','direction','directional','interactive',
    'deformation','drift','breathing','pointerStrength','pointerRadius','pointerSmoothing','pointerMode'];
  function blend(now){
    if(!blending)return;
    const amount=transition===0?1:Math.min(1,(now-blendStart)/transition);
    const k=amount*amount*(3-2*amount);
    scalarKeys.forEach(key=>{current[key]=from[key]+(target[key]-from[key])*k;});
    ['density','colors'].forEach(key=>{current[key]=from[key].map((value,i)=>value+(target[key][i]-value)*k);});
    if(amount===1){current=copy(target);blending=false;}
  }
  function reportSettings(){
    canvas.dataset.settings=JSON.stringify({...target,transition});
  }
  function configure(settings={}){
    blend(configTime);
    const next=copy(target);
    const limits={speed:[0,2],intensity:[0,2],scale:[.5,3],noise:[0,.5],direction:[0,360],directional:[0,1],interactive:[0,1],
      deformation:[0,2],drift:[0,2],breathing:[0,2],pointerStrength:[0,2],pointerRadius:[.1,1],pointerSmoothing:[0,800],pointerMode:[-1,1]};
    scalarKeys.forEach(key=>{if(settings[key]!==undefined)next[key]=finite(settings[key],...limits[key],next[key]);});
    for(const [key,length,max] of [['density',3,2],['colors',9,1]]){
      if(Array.isArray(settings[key])&&settings[key].length===length){next[key]=settings[key].map((value,i)=>finite(value,0,max,next[key][i]));}
    }
    if(settings.transition!==undefined)transition=finite(settings.transition,0,2000,transition);
    if(JSON.stringify(next)!==JSON.stringify(target)){
      from=copy(current);target=next;
      // Interpolate heading through the shortest turn without changing the current position.
      from.direction=target.direction-(((target.direction-current.direction+540)%360)-180);
      blendStart=configTime;
      blending=ready&&transition>0&&!paused&&!frozen&&!reduced.matches&&!document.hidden&&inView&&active;
      if(!blending)current=copy(target);
    }else if(transition===0&&blending){current=copy(target);blending=false;}
    reportSettings();draw(true);schedule();
  }
  function compile(type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);return null;}
    return shader;
  }
  function draw(report=false){
    if(!ready||gl.isContextLost())return;
    const reading=paragraphPreview;
    const amount=paragraphMix();
    const morph=reading?.mode==='organic'&&amount>0&&amount<1&&hasReference;
    const preview=amount===1?reading:null;
    const drawUniforms=morph?paragraphUniforms:uniforms;
    const mix=(a,b)=>a+(b-a)*amount;
    const densities=reading?[reading.ivoryOn?reading.ivoryDensity:0,reading.paleOn?reading.paleDensity:0,reading.cobaltDensity]:current.density;
    const hexRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    gl.viewport(0,0,canvas.width,canvas.height);
    if(preview?.mode==='organic'&&hasReference){
      if(!organicParagraph)organicParagraph=ParagraphOrganic.create(gl,referenceImage);
      organicParagraph.draw(preview);
    }else{
    gl.useProgram(morph?paragraphProgram:program);
    gl.uniform1f(drawUniforms.u_time,preview?0:time);
    gl.uniform2f(drawUniforms.u_resolution,stage.clientWidth,stage.clientHeight);
    gl.uniform1f(drawUniforms.u_anchor,stage.clientWidth<=760?.58:.5);
    gl.uniform1f(drawUniforms.u_motion,current.intensity);
    gl.uniform3f(drawUniforms.u_density,...(morph?current.density.map((v,i)=>mix(v,densities[i])):preview?densities:current.density));
    gl.uniform1f(drawUniforms.u_scale,current.scale);
    gl.uniform1f(drawUniforms.u_noise,morph?mix(current.noise,reading.noise):preview?preview.noise:current.noise);
    gl.uniform3f(drawUniforms.u_cream,...(morph?current.colors.slice(0,3).map((v,i)=>mix(v,hexRgb(reading.ivory)[i])):preview?hexRgb(preview.ivory):current.colors.slice(0,3)));
    gl.uniform3f(drawUniforms.u_pale,...(morph?current.colors.slice(3,6).map((v,i)=>mix(v,hexRgb(reading.pale)[i])):preview?hexRgb(preview.pale):current.colors.slice(3,6)));
    gl.uniform3f(drawUniforms.u_cobalt,...(morph?current.colors.slice(6,9).map((v,i)=>mix(v,hexRgb(reading.cobalt)[i])):preview?hexRgb(preview.cobalt):current.colors.slice(6,9)));
    gl.uniform3f(drawUniforms.u_pointer,pointer.x,pointer.y,preview?0:pointer.strength*current.interactive*current.pointerStrength);
    gl.uniform1f(drawUniforms.u_pointerRadius,current.pointerRadius);
    gl.uniform1f(drawUniforms.u_pointerMode,current.pointerMode);
    gl.uniform3f(drawUniforms.u_effects,current.deformation,current.drift,current.breathing);
    gl.uniform2f(drawUniforms.u_offset,...(preview?[0,0]:offset));
    gl.uniform1f(drawUniforms.u_directional,current.directional);
    gl.uniform1f(drawUniforms.u_reading,preview?1:0);
    gl.uniform4f(drawUniforms.u_readingGeometry,preview?.centerX??.5,preview?.centerY??.5,preview?.expandX??1,preview?.expandY??1);
    gl.uniform1f(drawUniforms.u_readingRotation,(preview?.rotation??0)*Math.PI/180);
    gl.uniform1f(drawUniforms.u_readingFalloff,preview?.falloff??1);
    gl.uniform2f(drawUniforms.u_readingBlur,(preview?.blur??0)/1344,(preview?.blur??0)/756);
    gl.uniform1f(drawUniforms.u_exposure,morph?mix(1,reading.exposure):(preview?.exposure??1));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.uniform1i(drawUniforms.u_reference,0);
    gl.uniform1f(drawUniforms.u_has_reference,hasReference?1:0);
    if(morph){
      if(!organicParagraph)organicParagraph=ParagraphOrganic.create(gl,referenceImage);
      organicParagraph.bind(reading);
      gl.uniform1i(drawUniforms.u_paragraphField,1);
      gl.uniform1f(drawUniforms.u_paragraphMix,amount);
      gl.uniform4f(drawUniforms.u_paragraphGeometry,reading.centerX,reading.centerY,reading.expandX,reading.expandY);
      gl.uniform1f(drawUniforms.u_paragraphRotation,reading.rotation*Math.PI/180);
      gl.uniform1f(drawUniforms.u_paragraphOrganic,reading.organic);
      gl.uniform1f(drawUniforms.u_paragraphFalloff,reading.falloff);
    }
    gl.drawArrays(gl.TRIANGLES,0,3);
    }
    canvas.dataset.renderTime=time.toFixed(3);
    canvas.dataset.offset=JSON.stringify(offset.map(value=>+value.toFixed(4)));
    canvas.dataset.motionGain=(autoMotion.value*sceneMotion.value).toFixed(4);
    canvas.dataset.sceneGain=sceneMotion.value.toFixed(4);
    canvas.dataset.motionRampMs=String(sceneMotion.duration);
    canvas.dataset.resumePending=String(resumePending);
    canvas.dataset.paragraphPreview=String(!!reading);
    canvas.dataset.paragraphMix=amount.toFixed(5);
    canvas.dataset.paragraphPosition=paragraphPosition.toFixed(5);
    canvas.dataset.paragraphTarget=String(paragraphTarget);
    if(reading||reportedParagraphMix!==amount)canvas.dispatchEvent(new CustomEvent('paragraphtransitionframe',{detail:{progress:amount,target:paragraphTarget}}));
    reportedParagraphMix=amount;
    if(report)canvas.dataset.paragraphSettings=reading?JSON.stringify(reading):'';
    if(report||performance.now()-lastPointerReport>500){
      canvas.dataset.pointer=JSON.stringify({x:+pointer.x.toFixed(3),y:+pointer.y.toFixed(3),strength:+(pointer.strength*current.interactive*current.pointerStrength).toFixed(3)});
      lastPointerReport=performance.now();
    }
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.max(1,Math.round(stage.clientWidth*ratio));
    canvas.height=Math.max(1,Math.round(stage.clientHeight*ratio));draw(true);
  }
  function frame(now){
    raf=0;
    if(!ready||stopped||!inView||document.hidden||!active)return;
    const dt=last?Math.min((now-last)/1000,.1):0;last=now;
    const previousGain=autoMotion.value*sceneMotion.value;
    const previousSceneGain=sceneMotion.value;
    transportTime+=dt*1000;
    if(paragraphMoving()){
      const direction=Math.sign(paragraphTarget-paragraphPosition);
      paragraphPosition+=direction*Math.min(Math.abs(paragraphTarget-paragraphPosition),dt*1000/paragraphDuration);
    }
    autoMotion.sample(transportTime);sceneMotion.sample(transportTime);
    // Let drift gather speed under the last part of the returning cloud. Two
    // consecutive zero-velocity endpoints read as a pause, even without a delay.
    // Retain the frozen phase and the existing acceleration envelope; only its
    // start overlaps the return. The final thaw must not restart that envelope.
    if(paragraphReturning&&frozen&&paragraphTarget===0&&
      paragraphPosition*paragraphDuration<=paragraphResumeLead&&
      !sceneMotion.active&&sceneMotion.value===0)beginThaw(false);
    // Integrate velocity, never reset the simulation phase when changing on/off.
    const motionDt=dt*(previousGain+autoMotion.value*sceneMotion.value)/2;
    const sceneDt=dt*(previousSceneGain+sceneMotion.value)/2;
    configTime+=sceneDt*1000;blend(configTime);
    time+=motionDt*current.speed;
    const distance=motionDt*current.speed*current.intensity*current.drift*current.directional*.065;
    const angle=current.direction*Math.PI/180;
    // Match the screen heading to the angle despite the 16:9 source aspect.
    offset[0]=(offset[0]+Math.cos(angle)*distance/(1344/756))%2;
    offset[1]=(offset[1]+Math.sin(angle)*distance)%2;
    const lens=pointer.inside?current.interactive:0;
    const smoothing=sceneDt===0?0:current.pointerSmoothing===0?1:1-Math.exp(-sceneDt*1000/current.pointerSmoothing);
    pointer.strength+=(lens-pointer.strength)*smoothing;
    pointer.x+=(pointer.targetX-pointer.x)*smoothing;
    pointer.y+=(pointer.targetY-pointer.y)*smoothing;
    const stateChanged=updateState();
    // The spatial morph follows every display frame; the untouched idle aurora
    // retains its economical 30fps cadence.
    if(stateChanged||paragraphMoving()||now-lastDraw>=1000/30){draw(stateChanged);lastDraw=now;}
    // A low-frame-rate early close may reach center slightly before the final
    // braking frame. Paint the zero-speed endpoint before starting acceleration.
    if(resumePending&&!sceneMotion.active&&sceneMotion.value===0)beginThaw(false);
    schedule();
  }
  function pointerPending(){
    if(current.interactive<=0)return false;
    const lens=pointer.inside?current.interactive:0;
    return Math.abs(lens-pointer.strength)>.001||Math.abs(pointer.targetX-pointer.x)>.0001||Math.abs(pointer.targetY-pointer.y)>.0001;
  }
  function schedule(){
    const needsFrame=paragraphMoving()||sceneMotion.active||(sceneMotion.value>0&&(autoMotion.active||autoMotion.value>0||blending||pointerPending()));
    if(!raf&&ready&&!stopped&&inView&&!document.hidden&&active&&needsFrame)raf=requestAnimationFrame(frame);
  }
  function updateState(){
    const state=!ready?'unavailable':paragraphMoving()?(paragraphTarget?'entering-paragraph':'leaving-paragraph'):paragraphPosition===1?'preview':frozen?(sceneMotion.active?'decelerating':'frozen'):
      sceneMotion.active?'accelerating':autoMotion.active?(autoMotion.target?'accelerating':'decelerating'):paused?'paused':'running';
    canvas.dataset.state=state;
    if(state===previousState)return false;
    previousState=state;
    if(state==='frozen')canvas.dataset.frozenTime=time.toFixed(3);
    if(state==='paused')canvas.dataset.pausedTime=time.toFixed(3);
    return true;
  }
  function sync(){
    if(raf)cancelAnimationFrame(raf);raf=0;last=0;
    updateState();
    draw(true);schedule();
  }
  function beginThaw(repaint=true){
    resumePending=false;frozen=false;
    canvas.dataset.resumedTime=time.toFixed(3);
    sceneMotion.set(1,transportTime,reduced.matches);
    if(repaint)sync();else updateState();
  }
  function init(){
    organicParagraph=null;paragraphProgram=null;paragraphUniforms={};
    const version=++initVersion;
    canvas.dataset.state='loading';
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    ready=false;
    if(!gl||!window.ReferenceAuroraShaders){sync();return;}
    const vertex=compile(gl.VERTEX_SHADER,ReferenceAuroraShaders.vertex);
    const fragment=compile(gl.FRAGMENT_SHADER,ReferenceAuroraShaders.fragment);
    if(!vertex||!fragment){sync();return;}
    program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);
    gl.bindAttribLocation(program,0,'position');gl.linkProgram(program);
    gl.deleteShader(vertex);gl.deleteShader(fragment);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){sync();return;}
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    const names=['u_time','u_resolution','u_anchor','u_motion','u_density','u_scale','u_noise','u_cream','u_pale','u_cobalt','u_pointer','u_offset','u_directional','u_reference','u_has_reference','u_effects','u_pointerRadius','u_pointerMode','u_reading','u_readingGeometry','u_readingRotation','u_readingFalloff','u_readingBlur','u_exposure'];
    uniforms=Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(program,name)]));
    const paragraphFragment=compile(gl.FRAGMENT_SHADER,ParagraphTransition.fragment);
    const paragraphVertex=compile(gl.VERTEX_SHADER,ReferenceAuroraShaders.vertex);
    if(!paragraphFragment||!paragraphVertex){sync();return;}
    paragraphProgram=gl.createProgram();gl.attachShader(paragraphProgram,paragraphVertex);gl.attachShader(paragraphProgram,paragraphFragment);
    gl.bindAttribLocation(paragraphProgram,0,'position');gl.linkProgram(paragraphProgram);
    gl.deleteShader(paragraphVertex);gl.deleteShader(paragraphFragment);
    if(!gl.getProgramParameter(paragraphProgram,gl.LINK_STATUS)){sync();return;}
    paragraphUniforms=Object.fromEntries([...names,'u_paragraphField','u_paragraphMix','u_paragraphGeometry','u_paragraphRotation','u_paragraphOrganic','u_paragraphFalloff'].map(name=>[name,gl.getUniformLocation(paragraphProgram,name)]));
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([238,235,222]));
    function finish(useReference){
      if(stopped||version!==initVersion||gl.isContextLost())return;
      hasReference=false;
      if(useReference){
        try{
          gl.bindTexture(gl.TEXTURE_2D,texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,referenceImage);
          hasReference=true;
        }catch(error){hasReference=false;}
      }
      canvas.dataset.reference=hasReference?'loaded':'procedural-fallback';
      ready=true;resize();stage.classList.add('is-ready');sync();
      canvas.dispatchEvent(new Event('auroraready'));
    }
    referenceImage.decode().then(()=>finish(true),()=>finish(false));
  }
  const onLost=event=>{event.preventDefault();ready=false;stage.classList.remove('is-ready');sync();};
  const onVisible=()=>sync();
  const onHide=()=>{active=false;sync();};
  const onShow=()=>{active=true;resize();sync();};
  const onReduced=()=>{
    paused=reduced.matches;
    autoMotion.set(paused?0:1,transportTime,true);
    sceneMotion.set(frozen?0:1,transportTime,true);
    paragraphPosition=paragraphTarget;
    if(resumePending)beginThaw();else sync();
    canvas.dispatchEvent(new Event('motionpreferencechange'));
  };
  const onPointer=event=>{
    // New pointer targets must not warp the background while reading/returning.
    // Existing pointer motion still decelerates via sceneDt, without snapping.
    if(frozen||paragraphPreview)return;
    const rect=stage.getBoundingClientRect();
    const overControls=event.target instanceof Element&&!!event.target.closest('.panel,.masthead,.inline-section,dialog');
    const x=(event.clientX-rect.left)/Math.max(rect.width,1);
    const y=(event.clientY-rect.top)/Math.max(rect.height,1);
    pointer.inside=!overControls&&x>=0&&x<=1&&y>=0&&y<=1;
    if(pointer.inside){pointer.targetX=x;pointer.targetY=y;}
    schedule();
  };
  const onLeave=()=>{if(frozen||paragraphPreview)return;pointer.inside=false;schedule();};
  const resizeObserver=new ResizeObserver(resize);
  const intersectionObserver=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();});
  resizeObserver.observe(stage);intersectionObserver.observe(stage);
  document.addEventListener('visibilitychange',onVisible);
  addEventListener('pagehide',onHide);addEventListener('pageshow',onShow);
  addEventListener('pointermove',onPointer,{passive:true});document.addEventListener('pointerleave',onLeave);
  reduced.addEventListener('change',onReduced);
  canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',init);
  configure(options);init();
  return {
    get ready(){return ready;},get paused(){return paused;},get frozen(){return frozen;},
    get brakingRemaining(){return frozen&&sceneMotion.active&&sceneMotion.target===0?
      Math.max(0,sceneMotion.duration-(transportTime-sceneMotion.start)):0;},configure,
    setParagraphPreview(settings,{animate=false}={}){
      if(settings){
        paragraphReturning=false;
        paragraphPreview=ParagraphState.normalize(settings);paragraphTarget=1;
        if(!animate||reduced.matches||paragraphPreview.mode!=='organic')paragraphPosition=1;
      }else{paragraphReturning=false;paragraphTarget=0;paragraphPosition=0;paragraphPreview=null;}
      sync();
    },
    returnFromParagraph(){
      paragraphReturning=true;paragraphTarget=0;
      if(reduced.matches)paragraphPosition=0;
      sync();
      return paragraphPosition*paragraphDuration;
    },
    freeze(){
      resumePending=false;
      if(frozen)return;
      frozen=true;
      canvas.dataset.freezeRequestedTime=time.toFixed(3);
      sceneMotion.set(0,transportTime,reduced.matches);sync();
    },
    thaw(){
      if(!frozen)return;
      if(sceneMotion.active&&sceneMotion.target===0){resumePending=true;return;}
      beginThaw();
    },
    restart(){
      current=copy(target);blending=false;time=0;offset=[0,0];last=0;
      pointer.strength=0;draw(true);
    },
    pause(){paused=true;autoMotion.set(0,transportTime,reduced.matches);sync();},
    resume(){paused=false;autoMotion.set(1,transportTime,reduced.matches);sync();},
    destroy(){
      stopped=true;sync();resizeObserver.disconnect();intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange',onVisible);
      removeEventListener('pagehide',onHide);removeEventListener('pageshow',onShow);
      removeEventListener('pointermove',onPointer);document.removeEventListener('pointerleave',onLeave);
      reduced.removeEventListener('change',onReduced);
      canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',init);
      if(gl){organicParagraph?.destroy();if(paragraphProgram)gl.deleteProgram(paragraphProgram);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);if(texture)gl.deleteTexture(texture);}
    }
  };
};
