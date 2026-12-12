(() => {
  'use strict';
  const header=document.querySelector('#masthead');
  const name=document.querySelector('.doctor-name');
  const fonts={
    jost:{label:'Jost',family:'Jost',fallback:'sans-serif',min:100,max:900,italic:true},
    davinci:{label:'TRJN DaVinci',family:'TRJN DaVinci Installed',fallback:'serif',weights:[100,300,400,500,600,700,900],italic:true},
    cormorant:{label:'Cormorant',family:'Cormorant',fallback:'serif',min:300,max:700,italic:true},
    upright:{label:'Cormorant Upright',family:'Cormorant Upright',fallback:'serif',weights:[300,400,500,600,700],italic:false},
    instrument:{label:'Instrument Serif',family:'Instrument Serif',fallback:'serif',weights:[400],italic:true}
  };
  const words=[...header.querySelectorAll('.bar-word')];
  const states={};
  const fields=['weight','size','leading','tracking','italic','shadow-on','shadow-color','shadow-opacity','shadow-x','shadow-y','shadow-blur'];
  const controls=Object.fromEntries(fields.map(key=>[key,document.getElementById('word-'+key)]));
  const custom=document.querySelector('#word-custom');
  const staticWeight=document.querySelector('#word-static-weight');
  const choices=[...document.querySelectorAll('[data-word-target]')];
  const fontLoads=new Map();
  let selected=words[0].dataset.word, nameFont=window.CURRENT_BAR_STYLE?.nameFont||'jost';
  const byId=id=>words.find(word=>word.dataset.word===id);
  const isName=id=>id.startsWith('doctor-');
  const familyFor=(id,state)=>fonts[state.family==='inherit'?(isName(id)?nameFont:'jost'):state.family];
  function actualWeight(meta,requested){
    if(meta.weights)return meta.weights.reduce((best,value)=>Math.abs(value-requested)<=Math.abs(best-requested)?value:best);
    return Math.max(meta.min,Math.min(meta.max,requested));
  }
  function base(id){
    const value=key=>document.querySelector('#bar-'+key).value;
    return {enabled:false,family:'inherit',weight:Number(value('weight')),size:Number(value(isName(id)?'name-size':'nav-size')),
      leading:Number(value('leading')),tracking:Number(value('tracking')),italic:false,
      'shadow-on':document.querySelector('#bar-shadow-on').checked,'shadow-color':value('shadow-color'),
      'shadow-opacity':Number(value('shadow-opacity')),'shadow-x':Number(value('shadow-x')),
      'shadow-y':Number(value('shadow-y')),'shadow-blur':Number(value('shadow-blur'))};
  }
  function describe(meta){return meta.label+' · pesos '+(meta.weights?meta.weights.join(', '):meta.min+'–'+meta.max);}
  function refreshLayout(){header.dispatchEvent(new Event('wordtypographychange'));}
  function loadFont(meta,weight,italic=false){
    const style=italic&&meta.italic?'italic':'normal';
    const key=meta.family+':'+weight+':'+style;
    if(!fontLoads.has(key)){
      fontLoads.set(key,document.fonts.load(`${style} ${weight} 20px "${meta.family}"`).then(faces=>{refreshLayout();return faces.length>0;}).catch(()=>false));
    }
    return fontLoads.get(key);
  }
  function updateNameFont(){
    // The identity is now supplied as outlined SVG; only navigation remains type.
    if(!name.querySelector('.bar-word'))return;
    const meta=fonts[nameFont],requested=Number(document.querySelector('#bar-weight').value);
    const weight=actualWeight(meta,requested);
    name.style.fontFamily=`"${meta.family}", ${meta.fallback}`;
    name.style.fontWeight=String(weight);
    header.dataset.nameFont=nameFont;
    const status=document.querySelector('#name-font-status');
    status.textContent=describe(meta);
    loadFont(meta,weight).then(loaded=>{
      if(nameFont!==Object.keys(fonts).find(key=>fonts[key]===meta))return;
      status.textContent=loaded?describe(meta):meta.label+' · No se pudo cargar la fuente';
      status.dataset.loaded=String(loaded);
    });
  }
  function shadow(state){
    if(!state['shadow-on'])return 'none';
    const hex=state['shadow-color'];
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    return `${state['shadow-x']}px ${state['shadow-y']}px ${state['shadow-blur']}px rgba(${rgb.join(',')},${state['shadow-opacity']})`;
  }
  function render(){
    updateNameFont();
    words.forEach(word=>{
      const id=word.dataset.word,state=states[id];
      word.removeAttribute('style');
      if(!state.enabled)return;
      const meta=familyFor(id,state),weight=actualWeight(meta,state.weight);
      if(state.family!=='inherit')word.style.fontFamily=`"${meta.family}", ${meta.fallback}`;
      word.style.fontWeight=String(weight);
      const factor=isName(id)?'var(--name-responsive-scale,1)':'var(--nav-responsive-scale,1)*var(--nav-fit,1)';
      word.style.fontSize=`calc(${state.size}px * ${factor})`;
      word.style.lineHeight=String(state.leading);
      word.style.letterSpacing=state.tracking+'em';
      word.style.fontStyle=state.italic&&meta.italic?'italic':'normal';
      word.style.textShadow=shadow(state);
      loadFont(meta,weight,state.italic);
    });
    header.dataset.wordTypography=JSON.stringify(states);
    refreshLayout();markSelection();
  }
  function markSelection(){
    const open=document.querySelector('#typography-drawer').open&&!document.querySelector('#bar-typography-controls')?.disabled;
    words.forEach(word=>word.classList.toggle('is-word-selected',open&&word.dataset.word===selected));
  }
  function syncEditor(){
    const state=states[selected],meta=familyFor(selected,state);
    custom.checked=state.enabled;
    controls.weight.min=meta.min??Math.min(...meta.weights);
    controls.weight.max=meta.max??Math.max(...meta.weights);
    controls.weight.closest('.setting').hidden=!!meta.weights;
    staticWeight.parentElement.hidden=!meta.weights;
    if(meta.weights){
      staticWeight.replaceChildren(...meta.weights.map(weight=>{const option=document.createElement('option');option.value=weight;option.textContent=weight;return option;}));
      staticWeight.value=String(actualWeight(meta,state.weight));
      staticWeight.disabled=!state.enabled||meta.weights.length===1;
    }
    for(const [key,input] of Object.entries(controls)){
      if(input.type==='checkbox')input.checked=key==='italic'?state[key]&&meta.italic:state[key];else input.value=String(state[key]);
      input.disabled=!state.enabled||(key==='italic'&&!meta.italic)||(key.startsWith('shadow-')&&key!=='shadow-on'&&!state['shadow-on']);
      const output=document.getElementById('word-'+key+'-value');
      if(output){
        const value=key==='weight'?actualWeight(meta,state[key]):state[key];
        const suffix=key==='tracking'?' em':key==='size'||['shadow-x','shadow-y','shadow-blur'].includes(key)?' px':key==='shadow-opacity'?' %':'';
        output.textContent=(key==='shadow-opacity'?Math.round(value*100):value)+suffix;
      }
    }
    document.querySelectorAll('input[name="word-font"]').forEach(input=>{input.checked=input.value===state.family;input.disabled=!state.enabled;});
    choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.wordTarget===selected)));
    document.querySelector('#word-selection').textContent='Palabra seleccionada: '+byId(selected).textContent;
    markSelection();
  }
  choices.forEach(button=>button.addEventListener('click',()=>{
    const prose=document.querySelector('#prose-controls');if(prose)prose.open=false;
    selected=button.dataset.wordTarget;
    if(!states[selected].enabled)states[selected]=base(selected);
    syncEditor();
  }));
  custom.addEventListener('change',()=>{
    if(custom.checked&&!states[selected].enabled)states[selected]=base(selected);
    states[selected].enabled=custom.checked;render();syncEditor();
  });
  for(const [key,input] of Object.entries(controls))input.addEventListener('input',()=>{
    const state=states[selected];state[key]=input.type==='checkbox'?input.checked:input.type==='color'?input.value:Number(input.value);
    render();syncEditor();
  });
  staticWeight.addEventListener('change',()=>{states[selected].weight=Number(staticWeight.value);render();syncEditor();});
  document.querySelectorAll('input[name="name-font"]').forEach(input=>input.addEventListener('change',()=>{
    if(!input.checked)return;nameFont=input.value;
    words.filter(word=>!states[word.dataset.word].enabled).forEach(word=>{states[word.dataset.word]=base(word.dataset.word);});
    render();syncEditor();
  }));
  document.querySelectorAll('input[name="word-font"]').forEach(input=>input.addEventListener('change',()=>{
    if(!input.checked)return;states[selected].family=input.value;render();syncEditor();
  }));
  document.querySelector('#reset-word').addEventListener('click',()=>{states[selected]=base(selected);render();syncEditor();});
  header.addEventListener('barbasechange',()=>{
    words.filter(word=>!states[word.dataset.word]?.enabled).forEach(word=>{states[word.dataset.word]=base(word.dataset.word);});
    render();syncEditor();
  });
  header.addEventListener('barbasereset',()=>{
    nameFont='jost';
    const defaultNameFont=document.querySelector('input[name="name-font"][value="jost"]');
    if(defaultNameFont)defaultNameFont.checked=true;
    words.forEach(word=>{states[word.dataset.word]=base(word.dataset.word);});render();syncEditor();
  });
  document.querySelector('#typography-drawer').addEventListener('toggle',markSelection);
  document.querySelector('#prose-controls')?.addEventListener('toggle',markSelection);
  header.addEventListener('typographymodechange',markSelection);
  words.forEach(word=>{states[word.dataset.word]={...base(word.dataset.word),...window.CURRENT_BAR_STYLE?.words?.[word.dataset.word]};});
  const initialFamily=document.querySelector(`input[name="name-font"][value="${nameFont}"]`);
  if(initialFamily)initialFamily.checked=true;
  render();syncEditor();
})();
