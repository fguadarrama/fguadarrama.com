/* Opt-in frame recorder. No UI and no sampling in the normal preview. */
(() => {
  if(new URLSearchParams(location.search).get('motion-debug')!=='1')return;
  const header=document.querySelector('#masthead');
  const article=document.querySelector('#section-content');
  const canvas=document.querySelector('#aurora');
  const output=document.createElement('output');
  output.id='motion-debug-trace';output.hidden=true;document.body.append(output);
  let recording=false,start=null,frames=[];
  function frame(now){
    if(start===null)start=now;
    const text=getComputedStyle(article);
    const bar=header.getAnimations()[0];
    const copy=article.getAnimations()[0];
    frames.push({ms:+(now-start).toFixed(2),y:+header.getBoundingClientRect().top.toFixed(3),
      opacity:+text.opacity,textY:+article.getBoundingClientRect().top.toFixed(3),hidden:article.hidden,
      nav:header.dataset.sectionState,bg:canvas.dataset.state,gain:+canvas.dataset.sceneGain,
      phase:+canvas.dataset.renderTime,pointer:JSON.parse(canvas.dataset.pointer||'{}'),
      paragraphMix:+canvas.dataset.paragraphMix,paragraphPosition:+canvas.dataset.paragraphPosition,
      portraitOpacity:document.querySelector('.about-photo')?Number(getComputedStyle(document.querySelector('.about-photo')).opacity):null,
      portraitLoaded:Boolean(document.querySelector('.about-photo img')?.complete&&document.querySelector('.about-photo img')?.naturalWidth),
      barTime:bar?.currentTime,barRate:bar?.playbackRate,barState:bar?.playState,
      brandWhite:Number(getComputedStyle(document.querySelector('.brand-white')).opacity),
      brandName:Number(getComputedStyle(document.querySelector('.brand-name')).opacity),
      brandTime:document.querySelector('.brand-white').getAnimations()[0]?.currentTime,
      copyTime:copy?.currentTime,copyRate:copy?.playbackRate,
      focus:document.activeElement?.id||document.activeElement?.tagName});
    const settled=(header.dataset.sectionState==='idle'&&['running','paused'].includes(canvas.dataset.state))||
      (header.dataset.sectionState==='open'&&canvas.dataset.state==='preview');
    if((settled&&now-start>1800)||now-start>8500){
      recording=false;output.textContent=JSON.stringify({viewport:[innerWidth,innerHeight],frames});
      output.dataset.state='complete';return;
    }
    requestAnimationFrame(frame);
  }
  new MutationObserver(()=>{
    if(!['hiding','moving-up'].includes(header.dataset.sectionState)||recording)return;
    recording=true;start=null;frames=[];output.dataset.state='recording';
    requestAnimationFrame(frame);
  }).observe(header,{attributes:true,attributeFilter:['data-section-state']});
})();
