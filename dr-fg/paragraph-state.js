/* Independent, serializable appearance for a still paragraph-background preview. */
(() => {
  'use strict';
  const defaults=Object.freeze({
    name:'Azul intenso · modo párrafo',expandX:3.6,expandY:3,centerX:.5,centerY:.5,
    rotation:0,falloff:.75,exposure:1,noise:.15,blur:6,organic:.55,mode:'organic',
    cobalt:'#073dac',cobaltDensity:2,
    ivory:'#eeebde',ivoryOn:true,ivoryDensity:.08,
    pale:'#cbd9e3',paleOn:true,paleDensity:.12
  });
  const limits={expandX:[1,10],expandY:[1,10],centerX:[0,1],centerY:[0,1],rotation:[-180,180],
    falloff:[.35,2.5],exposure:[.45,1.2],noise:[0,.5],blur:[0,30],organic:[0,1],cobaltDensity:[.25,8],ivoryDensity:[0,2],paleDensity:[0,2]};
  function normalize(input={}){
    const state={...defaults};
    for(const [key,[min,max]] of Object.entries(limits)){
      const value=input[key];
      if(value!==''&&value!==null&&Number.isFinite(Number(value)))state[key]=Math.max(min,Math.min(max,Number(value)));
    }
    for(const key of ['cobalt','ivory','pale'])if(/^#[\da-f]{6}$/i.test(input[key]||''))state[key]=input[key].toLowerCase();
    for(const key of ['ivoryOn','paleOn'])if(typeof input[key]==='boolean')state[key]=input[key];
    if(['organic','legacy'].includes(input.mode))state.mode=input.mode;
    if(typeof input.name==='string')state.name=input.name.trim().slice(0,100)||defaults.name;
    return state;
  }
  function exportState(state,viewport){
    return {schemaVersion:2,kind:'dr-fg-paragraph-background',model:'reference-smoke-v2',
      reference:{path:'assets/reference.jpg',anchor:[.735,.315]},parameters:normalize(state),
      rendering:{phase:0,paused:true,pointerTracking:false},
      viewport:{width:viewport.width,height:viewport.height},
      transition:{status:'pending-user-selection'}};
  }
  function importState(document){
    const supported=(document?.schemaVersion===1&&document?.model==='reference-smoke-v1')||
      (document?.schemaVersion===2&&document?.model==='reference-smoke-v2');
    if(document?.kind!=='dr-fg-paragraph-background'||!supported||!document.parameters||typeof document.parameters!=='object'||Array.isArray(document.parameters)){
      throw new Error('El archivo no corresponde a un estado de fondo de esta página.');
    }
    return normalize({...document.parameters,...(document.schemaVersion===1?{mode:'legacy'}:{})});
  }
  window.ParagraphState=Object.freeze({defaults,normalize,exportState,importState});
})();
