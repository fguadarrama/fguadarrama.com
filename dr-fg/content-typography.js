(() => {
  'use strict';
  const copy=document.querySelector('#section-copy'),panel=document.querySelector('#prose-controls');
  const fields=[...panel.querySelectorAll('[data-prose]')],feedback=document.querySelector('#prose-feedback');
  const scope=document.querySelector('#prose-selection'),selectToggle=document.querySelector('#prose-select-words');
  const reset=document.querySelector('#prose-reset'),all=document.querySelector('#prose-edit-all');
  const handle=document.querySelector('#typography-drawer .handle-label');
  const drawer=document.querySelector('#typography-drawer');
  const barControls=document.querySelector('#bar-typography-controls');
  const storageKey='dr-fg:content-typography:v3';
  const fonts={jost:{family:'"Jost",sans-serif',min:100,max:900,italic:true},
    cormorant:{family:'"Cormorant",serif',min:300,max:700,italic:true},
    upright:{family:'"Cormorant Upright",serif',min:300,max:700,italic:false},
    instrument:{family:'"Instrument Serif",serif',min:400,max:400,italic:true}};
  const defaultDocument=window.PARAGRAPH_TEXT_DEFAULTS;
  const defaults={...defaultDocument.parameters};
  const limits={weight:[100,900],size:[14,36],leading:[1,2.2],tracking:[-.05,.15],measure:[32,82],spacing:[.5,2.5],
    headingWeight:[100,900],shadowOpacity:[0,1],shadowX:[-12,12],shadowY:[-12,12],shadowBlur:[0,30]};
  const wordKeys=['family','weight','size','leading','tracking','italic','color','shadowOn','shadowColor','shadowOpacity','shadowX','shadowY','shadowBlur'];
  const selected=new Set();
  let base={...defaults},overrides=Object.create(null),words=[],anchor=null,suppressClick=false,paragraphMode=false;
  function validValues(input={},word=false){
    const result={};
    if(Object.hasOwn(fonts,input.family))result.family=input.family;
    for(const [name,[min,max]] of Object.entries(limits)){
      if(word&&!wordKeys.includes(name))continue;
      if(input[name]!==null&&input[name]!==''&&Number.isFinite(Number(input[name])))result[name]=Math.max(min,Math.min(word&&name==='size'?72:max,Number(input[name])));
    }
    for(const name of ['italic','shadowOn'])if(typeof input[name]==='boolean')result[name]=input[name];
    for(const name of ['color','shadowColor'])if(/^#[\da-f]{6}$/i.test(input[name]||''))result[name]=input[name].toLowerCase();
    return result;
  }
  function constrain(state){
    const font=fonts[state.family];
    for(const name of ['weight','headingWeight'])state[name]=Math.max(font.min,Math.min(font.max,state[name]));
    if(!font.italic)state.italic=false;
    return state;
  }
  function importState(value){
    if(![1,2].includes(value?.schemaVersion)||value.kind!=='dr-fg-paragraph-typography'||!value.parameters||typeof value.parameters!=='object'||Array.isArray(value.parameters))throw new Error('El archivo no corresponde a los ajustes del texto.');
    const next=Object.create(null);
    if(value.schemaVersion===2&&value.words){
      if(typeof value.words!=='object'||Array.isArray(value.words)||Object.keys(value.words).length>10000)throw new Error('Los formatos de palabras no son válidos.');
      for(const [id,entry] of Object.entries(value.words)){
        if(!/^#[a-z-]+:\d+:\d+$/.test(id)||!entry||typeof entry.text!=='string'||entry.text.length>500||!entry.styles||typeof entry.styles!=='object')continue;
        const styles=validValues(entry.styles,true);
        if(Object.keys(styles).length)next[id]={text:entry.text,styles};
      }
    }
    return {base:constrain({...defaults,...validValues(value.parameters)}),overrides:next};
  }
  function restoreDefaults(){const initial=importState(defaultDocument);base=initial.base;overrides=initial.overrides;}
  restoreDefaults();
  try{
    const saved=localStorage.getItem(storageKey);
    if(saved){const imported=importState(JSON.parse(saved));base=imported.base;overrides=imported.overrides;}
  }catch{}
  function documentState(){return {schemaVersion:2,kind:'dr-fg-paragraph-typography',parameters:{...base},words:overrides};}
  function shadow(state){
    const rgb=[1,3,5].map(i=>parseInt(state.shadowColor.slice(i,i+2),16));
    return state.shadowOn?`${state.shadowX}px ${state.shadowY}px ${state.shadowBlur}px rgba(${rgb.join(',')},${state.shadowOpacity})`:'none';
  }
  function custom(word){const entry=overrides[word.dataset.proseWord];return entry?.text===word.textContent?entry.styles:{};}
  function effective(word){
    const heading=word.closest('h3');
    return constrain({...base,...(heading?{weight:base.headingWeight,size:base.size*1.25,leading:1.25}:{}),...custom(word)});
  }
  function applyWord(word){
    const styles=custom(word),state=effective(word);
    word.removeAttribute('style');
    const mappings={family:['fontFamily',fonts[state.family].family],weight:['fontWeight',String(state.weight)],size:['fontSize',state.size+'px'],
      leading:['lineHeight',String(state.leading)],tracking:['letterSpacing',state.tracking+'em'],italic:['fontStyle',state.italic?'italic':'normal'],color:['color',state.color]};
    for(const [name,[property,value]] of Object.entries(mappings))if(Object.hasOwn(styles,name))word.style[property]=value;
    if(Object.hasOwn(styles,'family')){word.style.fontWeight=String(state.weight);word.style.fontStyle=state.italic?'italic':'normal';}
    if(Object.keys(styles).some(name=>name.startsWith('shadow')))word.style.textShadow=shadow(state);
    word.classList.toggle('is-prose-selected',selected.has(word.dataset.proseWord)&&selectToggle.checked);
    word.toggleAttribute('data-custom-typography',Object.keys(styles).length>0);
  }
  function render(){
    const properties={family:fonts[base.family].family,weight:base.weight,size:base.size+'px',leading:base.leading,tracking:base.tracking+'em',
      measure:base.measure+'ch',spacing:base.spacing+'em','heading-weight':base.headingWeight,italic:base.italic?'italic':'normal',color:base.color,shadow:shadow(base)};
    for(const [name,value] of Object.entries(properties))copy.style.setProperty('--prose-'+name,String(value));
    copy.dataset.typography=JSON.stringify(base);
    copy.dataset.wordTypography=JSON.stringify(overrides);
    copy.classList.toggle('can-select-prose',selectToggle.checked);
    words.forEach(applyWord);
    syncEditor();
    try{localStorage.setItem(storageKey,JSON.stringify(documentState()));}catch{}
  }
  function syncEditor(){
    const targets=words.filter(word=>selected.has(word.dataset.proseWord));
    const states=targets.length?targets.map(effective):[base],state=states[0],font=fonts[state.family];
    const mixed=name=>states.some(s=>s[name]!==state[name]);
    scope.textContent=targets.length?`${targets.length} ${targets.length===1?'palabra seleccionada':'palabras seleccionadas'}: ${targets.map(w=>w.textContent).join(' ')}`:'Editando todo el texto';
    all.hidden=!targets.length;
    reset.textContent=targets.length?'Quitar formato de la selección':'Restablecer todo el texto';
    handle.textContent=paragraphMode?(targets.length?'Tipografía · '+targets.length:'Tipografía · párrafo'):'Tipografía · barra';
    handle.dataset.shortLabel=paragraphMode?(targets.length?'Texto '+targets.length:'Texto'):'Barra';
    copy.dataset.selectedWords=JSON.stringify(targets.map(w=>w.dataset.proseWord));
    for(const input of fields){
      const name=input.dataset.prose,globalOnly=!wordKeys.includes(name);
      if(globalOnly)input.closest('.setting').hidden=targets.length>0;
      const label=panel.querySelector(`label[for="${input.id}"]`);
      const names={family:'Fuente',weight:'Peso',size:'Tamaño',leading:'Interlineado',tracking:'Interletraje',color:'Color'};
      if(label&&names[name])label.textContent=names[name]+(targets.length?' de la selección':' del párrafo');
      input.disabled=targets.length>0&&globalOnly;
      const value=globalOnly?base[name]:state[name];
      if(name==='weight'||name==='headingWeight'){
        input.min=mixed('family')?100:font.min;input.max=mixed('family')?900:font.max;
        input.disabled||=font.min===font.max&&!mixed('family');
      }
      if(name==='size')input.max=targets.length?72:36;
      if(name==='italic')input.disabled||=states.every(s=>!fonts[s.family].italic);
      if(name.startsWith('shadow')&&name!=='shadowOn')input.disabled||=states.every(s=>!s.shadowOn);
      if(input.type==='checkbox'){input.checked=value;input.indeterminate=targets.length>0&&mixed(name);}
      else input.value=String(value);
      if(name==='family'&&mixed(name))input.value='mixed';
      const output=document.querySelector('#'+input.id+'-value');
      if(output){
        const suffix=name==='measure'?' ch':['spacing','tracking'].includes(name)?' em':['size','shadowX','shadowY','shadowBlur'].includes(name)?' px':name==='shadowOpacity'?' %':'';
        output.textContent=targets.length&&!globalOnly&&mixed(name)?'Mixto':(name==='shadowOpacity'?Math.round(value*100):value)+suffix;
      }
      if(input.type==='range')input.setAttribute('aria-valuetext',targets.length&&!globalOnly&&mixed(name)?'Mixto':String(value));
    }
  }
  function prepareWords(){
    selected.clear();anchor=null;words=[];
    const section=document.querySelector('#section-content').dataset.section;
    copy.querySelectorAll('.section-prose p,.section-prose h3').forEach((block,blockIndex)=>{
      // Preserve every whitespace character: wrapping must not rewrite the copy.
      const text=block.textContent,fragment=document.createDocumentFragment();let wordIndex=0;
      for(const part of text.split(/(\s+)/u)){
        if(!part)continue;
        if(/^\s+$/u.test(part)){fragment.append(document.createTextNode(part));continue;}
        const span=document.createElement('span');span.className='prose-word';span.textContent=part;
        span.dataset.proseWord=`${section}:${blockIndex}:${wordIndex++}`;words.push(span);fragment.append(span);
      }
      block.replaceChildren(fragment);
    });
    render();
  }
  document.addEventListener('sectioncontentchange',prepareWords);
  copy.addEventListener('click',event=>{
    if(!selectToggle.checked)return;
    if(suppressClick){suppressClick=false;return;}
    const word=event.target.closest('.prose-word');if(!word||!copy.contains(word))return;
    const id=word.dataset.proseWord;
    if(event.shiftKey&&anchor){
      const start=words.findIndex(w=>w.dataset.proseWord===anchor),end=words.indexOf(word);
      if(start>=0)words.slice(Math.min(start,end),Math.max(start,end)+1).forEach(w=>selected.add(w.dataset.proseWord));
    }else{if(selected.has(id))selected.delete(id);else selected.add(id);anchor=id;}
    getSelection()?.removeAllRanges();render();
  });
  copy.addEventListener('pointerup',event=>{
    if(!selectToggle.checked)return;
    const selection=getSelection();
    if(!selection?.rangeCount||selection.isCollapsed||!copy.contains(selection.anchorNode)||!copy.contains(selection.focusNode))return;
    const range=selection.getRangeAt(0),targets=words.filter(word=>range.intersectsNode(word));
    if(!targets.length)return;
    if(!event.metaKey&&!event.ctrlKey)selected.clear();
    targets.forEach(word=>selected.add(word.dataset.proseWord));anchor=targets[0].dataset.proseWord;
    suppressClick=true;selection.removeAllRanges();render();
  });
  function clearSelection(){selected.clear();anchor=null;suppressClick=false;render();}
  function setMode(active){
    if(active!==paragraphMode&&active)panel.open=true;
    paragraphMode=active;
    panel.hidden=!active;panel.inert=!active;
    barControls.hidden=active;barControls.disabled=active;barControls.inert=active;
    drawer.dataset.editorMode=active?'paragraph':'bar';
    drawer.querySelector('summary').setAttribute('aria-label',active?'Abrir o cerrar tipografía del párrafo':'Abrir o cerrar tipografía de la barra');
    document.querySelector('#masthead').dispatchEvent(new Event('typographymodechange'));
    syncEditor();
  }
  all.addEventListener('click',clearSelection);
  selectToggle.addEventListener('change',clearSelection);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&selected.size){event.preventDefault();event.stopImmediatePropagation();clearSelection();}
  },true);
  document.addEventListener('sectionactivitychange',event=>{setMode(Boolean(event.detail.active));if(!event.detail.active)clearSelection();});
  fields.forEach(input=>input.addEventListener('input',()=>{
    const name=input.dataset.prose,value=input.type==='checkbox'?input.checked:['color','select-one'].includes(input.type)?input.value:Number(input.value);
    if(value==='mixed')return;
    if(selected.size){
      if(!wordKeys.includes(name))return;
      const change=validValues({[name]:value},true);
      for(const word of words.filter(w=>selected.has(w.dataset.proseWord))){
        overrides[word.dataset.proseWord]={text:word.textContent,styles:{...custom(word),...change}};
      }
    }else base=constrain({...base,...validValues({[name]:value})});
    render();
  }));
  reset.addEventListener('click',()=>{
    if(selected.size){for(const id of selected)delete overrides[id];feedback.textContent='La selección vuelve a heredar el formato del párrafo.';}
    else{restoreDefaults();feedback.textContent='Texto y palabras restablecidos a tus valores por defecto.';}
    render();
  });
  document.querySelector('#prose-export').addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(documentState(),null,2)+'\n'],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='dr-fg-texto.json';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);feedback.textContent='Texto y formatos individuales exportados.';
  });
  const file=document.querySelector('#prose-file');
  document.querySelector('#prose-import').addEventListener('click',()=>file.click());
  file.addEventListener('change',async()=>{
    const chosen=file.files[0];if(!chosen)return;
    try{
      if(chosen.size>1048576)throw new Error('El archivo es demasiado grande.');
      const imported=importState(JSON.parse(await chosen.text()));base=imported.base;overrides=imported.overrides;
      selected.clear();anchor=null;render();feedback.textContent='Texto y formatos individuales importados.';
    }catch(error){feedback.textContent=error instanceof SyntaxError?'No se pudo leer el JSON.':error.message;}
    file.value='';
  });
  setMode(false);prepareWords();
})();
