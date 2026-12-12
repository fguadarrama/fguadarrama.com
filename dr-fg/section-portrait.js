/* A decorative opacity reveal driven by the aurora's actual reversible clock. */
(() => {
  'use strict';
  const canvas=document.querySelector('#aurora');
  const source=document.querySelector('#about-content').content.querySelector('img').src;
  let prepared=null,portrait=null;
  function prepare(section){
    if(section!=='#acerca-de')return Promise.resolve();
    if(!prepared){
      const image=new Image();image.src=source;
      // Fetch and decode during the bar ascent, before the shared fade begins.
      prepared=image.decode().catch(()=>{});
    }
    return prepared;
  }
  function paint(progress){
    if(!portrait)return;
    portrait.style.opacity=String(progress);
    portrait.style.willChange=progress>0&&progress<1?'opacity':'auto';
    portrait.dataset.revealProgress=String(progress);
  }
  document.addEventListener('sectioncontentchange',()=>{
    portrait=document.querySelector('#section-copy .about-photo');
    paint(Number(canvas.dataset.paragraphMix)||0);
  });
  canvas.addEventListener('paragraphtransitionframe',event=>paint(event.detail.progress));
  window.SectionPortrait=Object.freeze({prepare});
})();
