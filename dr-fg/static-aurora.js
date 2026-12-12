/* Standard home aurora only: no paragraph navigation, editor or reading state. */
(() => {
  'use strict';
  const canvas=document.querySelector('#static-aurora');
  const button=document.querySelector('#static-motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const preset=window.MOVEMENT_COOL;
  const renderer=createReferenceAurora(canvas,{
    ...preset.config,image:document.querySelector('#static-reference'),paused:reduced.matches||preset.paused
  });
  function update(){
    button.hidden=!renderer.ready;
    button.setAttribute('aria-label',renderer.paused?'Reanudar animación del fondo':'Pausar animación del fondo');
    button.querySelector('[data-pause]').toggleAttribute('hidden',renderer.paused);
    button.querySelector('[data-play]').toggleAttribute('hidden',!renderer.paused);
  }
  button.addEventListener('click',()=>{
    if(renderer.paused)renderer.resume();else renderer.pause();
    update();
  });
  for(const event of ['auroraready','webglcontextlost','webglcontextrestored','motionpreferencechange'])canvas.addEventListener(event,update);
  update();
})();
