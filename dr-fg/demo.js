(() => {
  'use strict';
  const canvas=document.querySelector('#aurora');
  const motion=document.querySelector('#motion');
  const motionLabel=document.querySelector('#motion-label');
  const compare=document.querySelector('#compare');
  const reference=document.querySelector('#reference');
  const status=document.querySelector('#status');
  const movementCool=window.MOVEMENT_COOL;
  function restorePresetControls(preset){
    const config=preset.config;
    for(const [key,value] of Object.entries(config)){
      const input=document.getElementById(key);
      if(input?.type==='range')input.value=String(value);
    }
    ['ivory','pale','cobalt'].forEach((color,index)=>{
      document.getElementById(color).value=String(config.density[index]||1);
      document.getElementById(`${color}-on`).checked=config.density[index]>0;
      document.getElementById(`${color}-color`).value='#'+config.colors.slice(index*3,index*3+3).map(value=>Math.round(value*255).toString(16).padStart(2,'0')).join('');
    });
    ['deformation','drift','breathing'].forEach(key=>{document.getElementById(`${key}-on`).checked=config[key]>0;});
    document.getElementById('angle').value=String(config.direction);
    const direction=document.getElementById('direction');
    direction.value=config.directional?String(config.direction):'organic';
    if(!direction.value)direction.value='custom';
    document.getElementById('interactive').checked=!!config.interactive;
    document.getElementById('pointer-invert').checked=config.pointerMode<0;
  }
  if(movementCool)restorePresetControls(movementCool);
  const renderer=createReferenceAurora(canvas,{...movementCool?.config,image:reference,
    ...(movementCool?.paused?{paused:true}:{})});
  const colors=['ivory','pale','cobalt'];
  const effects=['deformation','drift','breathing'];
  const pointerParameters=['pointerStrength','pointerRadius','pointerSmoothing'];
  const ranges=['speed','scale','noise','intensity','angle','transition',...effects,...pointerParameters,...colors].map(id=>document.getElementById(id));
  const toggles=colors.map(id=>document.getElementById(`${id}-on`));
  const pickers=colors.map(id=>document.getElementById(`${id}-color`));
  const direction=document.getElementById('direction');
  const interactive=document.getElementById('interactive');
  const autoMotion=document.getElementById('auto-motion');
  const invert=document.getElementById('pointer-invert');
  const effectToggles=effects.map(id=>document.getElementById(`${id}-on`));
  const rgb=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
  let comparing=false, userPaused=renderer.paused, sectionActive=false;
  function applySettings(){
    const values=Object.fromEntries(ranges.map(input=>[input.id,Number(input.value)]));
    const density=colors.map((color,index)=>toggles[index].checked?values[color]:0);
    const palette=pickers.flatMap(input=>rgb(input.value).map(value=>value/255));
    if(!sectionActive)renderer.configure({speed:values.speed,scale:values.scale,noise:values.noise,intensity:values.intensity,density,colors:palette,
      direction:values.angle,directional:direction.value==='organic'?0:1,interactive:interactive.checked?1:0,transition:values.transition,
      ...Object.fromEntries(effects.map((key,i)=>[key,effectToggles[i].checked?values[key]:0])),
      ...Object.fromEntries(pointerParameters.map(key=>[key,values[key]])),pointerMode:invert.checked?-1:1});
    ranges.forEach(input=>{
      const index=colors.indexOf(input.id);
      const effectIndex=effects.indexOf(input.id);
      const enabled=(index<0||toggles[index].checked)&&(effectIndex<0||effectToggles[effectIndex].checked)&&(!pointerParameters.includes(input.id)||interactive.checked);
      const suffix=input.id==='angle'?'°':['transition','pointerSmoothing'].includes(input.id)?' ms':input.id==='pointerRadius'?' %':input.id==='noise'?'':'×';
      const digits=['angle','transition','pointerSmoothing','pointerRadius'].includes(input.id)?0:2;
      const display=input.id==='pointerRadius'?Number(input.value)*100:Number(input.value);
      document.getElementById(`${input.id}-value`).textContent=enabled||pointerParameters.includes(input.id)?`${display.toFixed(digits)}${suffix}`:'Apagado';
      input.disabled=sectionActive||comparing||!renderer.ready||!enabled||(input.id==='angle'&&direction.value==='organic');
    });
    const count=toggles.filter(input=>input.checked).length;
    toggles.forEach(input=>{input.disabled=sectionActive||comparing||!renderer.ready||(count===1&&input.checked);});
    pickers.forEach((input,index)=>{
      input.disabled=sectionActive||comparing||!renderer.ready||!toggles[index].checked;
      document.getElementById(`${colors[index]}-code`).textContent=input.value;
    });
    document.getElementById('ivory-rgb').textContent=`rgb(${rgb(pickers[0].value).join(', ')})`;
    direction.disabled=interactive.disabled=sectionActive||comparing||!renderer.ready;
    autoMotion.checked=!userPaused;
    autoMotion.disabled=sectionActive||comparing||!renderer.ready;
    effectToggles.forEach(input=>{input.disabled=sectionActive||comparing||!renderer.ready;});
    invert.disabled=sectionActive||comparing||!renderer.ready||!interactive.checked;
    document.getElementById('reset').disabled=sectionActive||comparing||!renderer.ready;
    document.getElementById('restore-movement-cool').disabled=sectionActive||comparing||!renderer.ready;
  }
  ranges.forEach(input=>input.addEventListener('input',applySettings));
  toggles.forEach(input=>input.addEventListener('change',applySettings));
  pickers.forEach(input=>input.addEventListener('input',applySettings));
  interactive.addEventListener('change',applySettings);
  invert.addEventListener('change',applySettings);
  effectToggles.forEach(input=>input.addEventListener('change',applySettings));
  autoMotion.addEventListener('change',()=>{
    userPaused=!autoMotion.checked;
    if(userPaused)renderer.pause();else renderer.resume();
    update();
  });
  direction.addEventListener('change',()=>{
    if(!['organic','custom'].includes(direction.value))document.getElementById('angle').value=direction.value;
    applySettings();
  });
  document.getElementById('angle').addEventListener('input',()=>{
    const angle=document.getElementById('angle').value;
    direction.value=[...direction.options].some(option=>option.value===angle)?angle:'custom';
    applySettings();
  });
  document.getElementById('reset').addEventListener('click',()=>{
    ranges.forEach(input=>{input.value=input.defaultValue;});
    toggles.forEach(input=>{input.checked=true;});
    pickers.forEach(input=>{input.value=input.defaultValue;});
    direction.value='organic';interactive.checked=false;
    effectToggles.forEach(input=>{input.checked=true;});
    invert.checked=false;
    applySettings();
    renderer.restart();
  });
  document.getElementById('restore-movement-cool').addEventListener('click',()=>{
    restorePresetControls(movementCool);
    userPaused=movementCool.paused||matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(userPaused)renderer.pause();else renderer.resume();
    update();renderer.restart();
  });
  function update(){
    motion.disabled=sectionActive||comparing||!renderer.ready;
    motion.setAttribute('aria-pressed',String(userPaused));
    motion.classList.toggle('is-paused',userPaused);
    motionLabel.textContent=userPaused?'Reproducir':'Pausar';
    compare.setAttribute('aria-pressed',String(comparing));
    compare.disabled=sectionActive||!renderer.ready;
    compare.textContent=comparing?'Ver animación':'Ver original';
    reference.hidden=!comparing;
    canvas.hidden=comparing;
    status.hidden=renderer.ready||canvas.dataset.state==='loading';
    applySettings();
  }
  motion.addEventListener('click',()=>{
    userPaused=!userPaused;
    if(userPaused)renderer.pause();else renderer.resume();
    update();
  });
  compare.addEventListener('click',()=>{
    comparing=!comparing;
    if(comparing||userPaused)renderer.pause();else renderer.resume();
    update();
  });
  canvas.addEventListener('motionpreferencechange',()=>{userPaused=renderer.paused;if(comparing)renderer.pause();update();});
  canvas.addEventListener('webglcontextrestored',update);
  canvas.addEventListener('webglcontextlost',update);
  canvas.addEventListener('auroraready',update);
  document.addEventListener('sectionactivitychange',event=>{
    const active=Boolean(event.detail.active);
    const changed=active!==sectionActive;
    sectionActive=active;
    // Reading controls lock on click; braking waits for the paragraph reveal.
    if(active&&((event.detail.brake??true)||renderer.frozen))renderer.freeze();
    else if(!active){
      if(canvas.dataset.paragraphPreview==='true')renderer.setParagraphPreview(null);
      renderer.thaw();
      document.dispatchEvent(new Event('paragraphpreviewended'));
    }
    if(changed)update();
  });
  document.addEventListener('sectionreturntiming',event=>{
    event.detail.duration=Math.max(event.detail.duration,renderer.brakingRemaining,renderer.returnFromParagraph());
  });
  document.addEventListener('paragraphappearancechange',event=>{
    if(event.detail.active&&comparing){comparing=false;update();}
    renderer.setParagraphPreview(event.detail.active?event.detail.parameters:null,{animate:Boolean(event.detail.animate)});
  });
  update();
})();
