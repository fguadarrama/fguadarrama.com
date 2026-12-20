(() => {
  'use strict';
  const header=document.querySelector('#masthead');
  const article=document.querySelector('#section-content');
  const heading=document.querySelector('#section-title');
  const copy=document.querySelector('#section-copy');
  const close=document.querySelector('#close-section');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const triggers=[...header.querySelectorAll('.section-nav>a,.section-nav>button')];
  const rootStyle=getComputedStyle(document.documentElement);
  const travelDuration=parseFloat(rootStyle.getPropertyValue('--section-travel-duration'));
  const copyDuration=parseFloat(rootStyle.getPropertyValue('--section-copy-duration'));
  // Symmetric sine easing distributes this half-screen journey across 1400ms.
  // Keep a single reversible timeline so closing retraces the opening path.
  const travelEasing=rootStyle.getPropertyValue('--ease-in-out').trim();
  const copyEasing=rootStyle.getPropertyValue('--ease-out').trim();
  let requested=null, rendered=null, revision=0, lastTrigger=null, focusOnReturn=false, copyExit=null;
  const trace=[];
  header.dataset.reducedMotion=String(reduced.matches);
  function key(trigger){return trigger.matches('[data-booking]')?'#agendar-consulta':trigger.getAttribute('href');}
  function triggerFor(hash){return triggers.find(trigger=>key(trigger)===hash);}
  function barFrames(){return [{transform:`translate3d(0,${innerHeight*.5}px,0)`},{transform:'translate3d(0,0px,0)'}];}
  function copyFrames(){return [{opacity:0,transform:reduced.matches?'translate3d(0,0,0)':'translate3d(0,8px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}];}
  function mobileIdentityFrames(){return [{transform:`translate3d(0,${-innerHeight*.3}px,0)`},{transform:'translate3d(0,0px,0)'}];}
  const barMotion=header.animate(barFrames(),{duration:travelDuration,easing:travelEasing,fill:'both'});
  // Identity and travel share one reversible set of clocks, including the slower
  // return. Aligned SVG layers blend the original into the supplied heavier mark.
  const identityMotions=[
    ...header.querySelectorAll('.brand-white')
  ].map(layer=>layer.animate([{opacity:0},{opacity:1}],{duration:travelDuration,easing:travelEasing,fill:'both'}));
  identityMotions.push(header.querySelector('.brand-name').animate([
    {opacity:1,transform:'translate3d(0,0,0)'},
    {opacity:0,transform:reduced.matches?'translate3d(0,0,0)':'translate3d(-8px,0,0)'}
  ],{duration:travelDuration,easing:travelEasing,fill:'both'}));
  identityMotions.push(header.querySelector('.brand-original').animate([
    {opacity:1},{opacity:0}
  ],{duration:travelDuration,easing:travelEasing,fill:'both'}));
  // Keep the circle's left edge and vertical axis anchored as it becomes compact.
  // The original's ivory shadow fades with it; the compact white mark has none.
  identityMotions.push(header.querySelector('.brand-symbol').animate([
    {transform:'scale(1)'},{transform:'scale(.75)'}
  ],{duration:travelDuration,easing:travelEasing,fill:'both'}));
  // Mobile has an independent, readable white identity in the upper fifth.
  // Its offset and compact state follow the same reversible travel clock.
  const mobilePositionMotion=header.querySelector('.brand-mobile').animate(mobileIdentityFrames(),{
    duration:travelDuration,easing:travelEasing,fill:'both'
  });
  identityMotions.push(mobilePositionMotion,
    header.querySelector('.brand-mobile-symbol').animate([
      {transform:'scale(1)'},{transform:'scale(.75)'}
    ],{duration:travelDuration,easing:travelEasing,fill:'both'}),
    header.querySelector('.brand-mobile-name').animate([
      {opacity:1},{opacity:0}
    ],{duration:travelDuration,easing:travelEasing,fill:'both'})
  );
  identityMotions.forEach(animation=>{animation.pause();animation.currentTime=0;});
  const copyMotion=article.animate(copyFrames(),{duration:copyDuration,easing:copyEasing,fill:'both'});
  barMotion.pause();barMotion.currentTime=0;copyMotion.pause();copyMotion.currentTime=0;
  function record(state){
    header.dataset.sectionState=state;
    const background=document.querySelector('#aurora').dataset;
    trace.push({state,section:requested,time:Math.round(performance.now()),barTop:+header.getBoundingClientRect().top.toFixed(2),textHidden:article.hidden,backgroundState:background.state,backgroundTime:background.renderTime});
    if(trace.length>20)trace.shift();
    header.dataset.navigationTrace=JSON.stringify(trace);
  }
  function holdBackground(active,brake=active){
    document.dispatchEvent(new CustomEvent('sectionactivitychange',{detail:{active,brake}}));
  }
  function drive(animation,open,duration,animate,speed=1){
    const endpoint=open?duration:0;
    if(!animate){
      animation.playbackRate=open?1:-1;animation.currentTime=endpoint;animation.finish();animation.pause();
      return Promise.resolve();
    }
    if(Math.abs(Number(animation.currentTime)-endpoint)<.1){animation.pause();animation.currentTime=endpoint;return Promise.resolve();}
    // Reuse the same animation: a direction change reverses its exact timeline in place.
    animation.updatePlaybackRate((open?1:-1)*speed);animation.play();
    return animation.finished.catch(()=>{});
  }
  function driveBar(open,animate,speed=1){
    return Promise.all([barMotion,...identityMotions].map(animation=>drive(animation,open,travelDuration,animate,speed)));
  }
  function updateExpanded(){
    triggers.forEach(trigger=>{
      const expanded=key(trigger)===requested;
      trigger.setAttribute('aria-expanded',String(expanded));
      if(expanded)trigger.setAttribute('aria-current','true');else trigger.removeAttribute('aria-current');
    });
  }
  function syncTypography(){
    // Section chrome stays stable while the navigation has its own editor.
    const style=getComputedStyle(header);
    for(const property of ['font-family','font-weight','font-size','font-style','font-stretch','font-variation-settings','line-height','letter-spacing','text-shadow','color'])article.style.setProperty(property,style.getPropertyValue(property));
    article.style.textShadow=rootStyle.getPropertyValue('--bar-shadow');
  }
  function renderText(hash){
    rendered=hash;
    article.dataset.section=hash;
    heading.textContent=triggerFor(hash).textContent.trim();
    if(hash==='#acerca-de'){
      copy.tabIndex=0;
      copy.setAttribute('role','region');
      copy.setAttribute('aria-label','Biografía y enfoque del Dr. Guadarrama');
      copy.replaceChildren(document.querySelector('#about-content').content.cloneNode(true));
    }else if(hash==='#tratamientos'){
      copy.tabIndex=0;
      copy.setAttribute('role','region');
      copy.setAttribute('aria-label','Tratamientos para el cáncer y cuidados de soporte');
      copy.replaceChildren(document.querySelector('#treatments-content').content.cloneNode(true));
    }else if(hash==='#preguntas'||hash==='#agendar-consulta'){
      copy.tabIndex=0;
      copy.setAttribute('role','region');
      copy.setAttribute('aria-label',hash==='#preguntas'?'Preguntas frecuentes':'Agendar una consulta');
      copy.replaceChildren(document.querySelector(hash==='#preguntas'?'#questions-content':'#booking-content').content.cloneNode(true));
    }else{
    for(const attribute of ['tabindex','role','aria-label'])copy.removeAttribute(attribute);
    const prose=document.createElement('div');prose.className='section-prose';
    prose.append(...[
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
      'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'
    ].map(text=>{const paragraph=document.createElement('p');paragraph.textContent=text;return paragraph;}));
    copy.replaceChildren(prose);
    }
    copy.scrollTop=0;
    document.dispatchEvent(new CustomEvent('sectioncontentchange',{detail:{section:hash}}));
    article.scrollTop=0;syncTypography();
  }
  async function hideText(animate){
    if(article.hidden)return;
    article.inert=true;
    article.style.pointerEvents='none';
    if(copyExit)return copyExit.finished.catch(()=>{});
    // Reversing the entrance also reversed its ease-out into a late, abrupt fade.
    // Exit from the currently visible opacity and keep the paragraph stationary.
    const opacity=getComputedStyle(article).opacity;
    copyMotion.pause();
    copyExit=article.animate([{opacity},{opacity:0}],{
      duration:animate?copyDuration:0,easing:copyEasing,fill:'both'
    });
    await copyExit.finished.catch(()=>{});
  }
  function resetTextEntry(){
    copyMotion.pause();copyMotion.currentTime=0;
    copyExit?.cancel();copyExit=null;
  }
  async function openSection(hash,trigger,animate=true,focusContent=false){
    if(hash===requested)return closeSection(animate,focusContent);
    const token=++revision;
    requested=hash;lastTrigger=trigger;focusOnReturn=focusContent;
    // Lock background controls now; keep its normal motion through bar + text entry.
    holdBackground(true,false);
    document.querySelectorAll('.panel>.panel-main').forEach(drawer=>{
      if(drawer.id!=='paragraph-drawer'||!document.querySelector('#paragraph-preview')?.checked)drawer.open=false;
    });
    updateExpanded();record('moving-up');
    const portraitReady=window.SectionPortrait?.prepare(hash)||Promise.resolve();
    const oldText=hideText(animate);
    await Promise.all([oldText,driveBar(true,animate&&!reduced.matches),portraitReady]);
    if(token!==revision)return;
    article.hidden=true;resetTextEntry();renderText(hash);
    article.hidden=false;article.inert=false;article.style.pointerEvents='auto';
    header.classList.add('is-docked');record('revealing');
    await drive(copyMotion,true,copyDuration,animate);
    if(token!==revision)return;
    // Only the fully revealed paragraph starts the background's slow braking.
    holdBackground(true,true);
    record('open');
    if(focusContent)heading.focus({preventScroll:true});
  }
  async function closeSection(animate=true,focusTrigger=focusOnReturn){
    // A second close must not restart either leg or attach a competing completion.
    if(!requested)return;
    const token=++revision;
    requested=null;updateExpanded();record('hiding');
    await hideText(animate);
    if(token!==revision)return;
    article.hidden=true;article.inert=true;rendered=null;
    header.classList.remove('is-docked');record('moving-down');
    // An early close can overlap the last part of the accepted 3s braking.
    // Stretch only this return so bar and background settle together, rather than
    // switching a still-decelerating background straight back to acceleration.
    const timing={duration:travelDuration};
    document.dispatchEvent(new CustomEvent('sectionreturntiming',{detail:timing}));
    await driveBar(false,animate&&!reduced.matches,travelDuration/timing.duration);
    if(token!==revision)return;
    holdBackground(false);record('idle');
    if(focusTrigger)lastTrigger?.focus({preventScroll:true});
  }
  triggers.forEach(trigger=>{
    trigger.setAttribute('aria-controls','section-content');trigger.setAttribute('aria-expanded','false');
    trigger.addEventListener('click',event=>{event.preventDefault();openSection(key(trigger),trigger,true,event.detail===0);});
  });
  close.addEventListener('click',event=>closeSection(true,event.detail===0||focusOnReturn));
  document.addEventListener('paragraphpreviewrequest',()=>{
    if(!requested)openSection('#tratamientos',triggerFor('#tratamientos'));
  });
  header.querySelectorAll('.brand,.doctor-name>a').forEach(link=>link.addEventListener('click',event=>{
    event.preventDefault();closeSection(true,event.detail===0||focusOnReturn);
  }));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&(requested||!article.hidden)){event.preventDefault();closeSection(true,true);}
  });
  function reflow(){
    barMotion.effect.setKeyframes(barFrames());
    mobilePositionMotion.effect.setKeyframes(mobileIdentityFrames());
    syncTypography();
  }
  addEventListener('resize',reflow);
  header.addEventListener('barlayoutchange',reflow);
  header.addEventListener('wordtypographychange',syncTypography);
  reduced.addEventListener('change',()=>{
    header.dataset.reducedMotion=String(reduced.matches);
    ++revision;copyExit?.cancel();copyExit=null;copyMotion.effect.setKeyframes(copyFrames());
    const open=!!requested;
    driveBar(open,false);
    holdBackground(open);
    if(open){renderText(requested);article.hidden=false;article.inert=false;article.style.pointerEvents='auto';drive(copyMotion,true,copyDuration,false);record('open');}
    else{article.hidden=true;article.inert=true;drive(copyMotion,false,copyDuration,false);record('idle');}
  });
  updateExpanded();record('idle');
})();
