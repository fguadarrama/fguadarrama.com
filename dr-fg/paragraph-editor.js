(() => {
  'use strict';
  const model=window.ParagraphState;
  const storageKey='dr-fg:paragraph-background:v1';
  const panel=document.querySelector('#paragraph-drawer');
  const preview=document.querySelector('#paragraph-preview');
  const name=document.querySelector('#paragraph-name');
  const jsonView=document.querySelector('#paragraph-json');
  const feedback=document.querySelector('#paragraph-feedback');
  const smooth=document.querySelector('#paragraph-smooth');
  const fields=[...panel.querySelectorAll('[data-paragraph-param]')];
  let state=model.importState(window.PARAGRAPH_COMPARISON.proposal);
  try{const saved=localStorage.getItem(storageKey);if(saved)state=model.importState(JSON.parse(saved));}catch{}
  function documentState(){return model.exportState(state,{width:innerWidth,height:innerHeight});}
  function json(){return JSON.stringify(documentState(),null,2);}
  function apply({animate=false}={}){
    jsonView.value=json();
    try{localStorage.setItem(storageKey,json());}catch{}
    document.dispatchEvent(new CustomEvent('paragraphappearancechange',{
      detail:{active:preview.checked,parameters:state,animate}
    }));
  }
  function render(){
    name.value=state.name;
    smooth.checked=state.mode==='organic';
    for(const input of fields){
      const key=input.dataset.paragraphParam;
      if(input.type==='checkbox')input.checked=state[key];else input.value=String(state[key]);
      const output=document.getElementById(input.id+'-value');
      if(output){
        const value=state[key];
        output.textContent=input.type==='color'?value:
          ['centerX','centerY'].includes(key)?Math.round(value*100)+' %':
          key==='rotation'?value+'°':key==='blur'?value+' px':['expandX','expandY','cobaltDensity','ivoryDensity','paleDensity','exposure'].includes(key)?value.toFixed(2)+'×':value.toFixed(2);
      }
      if(key.startsWith('ivory')&&key!=='ivoryOn')input.disabled=!state.ivoryOn;
      if(key.startsWith('pale')&&key!=='paleOn')input.disabled=!state.paleOn;
      if(key==='organic')input.disabled=state.mode!=='organic';
    }
    document.querySelector('#paragraph-preview-note').textContent=preview.checked?
      'Vista final fija. Puedes cerrar este panel para revisar el párrafo completo.':
      'Activa la vista final para ver tus ajustes con el párrafo. Desactívala para comparar con el fondo actual.';
    jsonView.value=json();
  }
  fields.forEach(input=>input.addEventListener('input',()=>{
    const key=input.dataset.paragraphParam;
    state=model.normalize({...state,[key]:input.type==='checkbox'?input.checked:input.type==='color'?input.value:Number(input.value)});
    render();apply();
  }));
  name.addEventListener('change',()=>{state=model.normalize({...state,name:name.value});render();apply();});
  smooth.addEventListener('change',()=>{
    state=model.normalize({...state,mode:smooth.checked?'organic':'legacy'});render();apply();
  });
  function loadComparison(key){
    state=model.importState(window.PARAGRAPH_COMPARISON[key]);preview.checked=true;render();apply();
    document.dispatchEvent(new Event('paragraphpreviewrequest'));
    feedback.textContent=key==='proposal'?'Propuesta suave cargada. Puedes compararla con tus parámetros.':'Tus parámetros originales cargados para comparar.';
  }
  document.querySelector('#paragraph-proposal').addEventListener('click',()=>loadComparison('proposal'));
  document.querySelector('#paragraph-reference').addEventListener('click',()=>loadComparison('reference'));
  preview.addEventListener('change',()=>{
    render();apply();
    if(preview.checked)document.dispatchEvent(new Event('paragraphpreviewrequest'));
  });
  document.addEventListener('paragraphpreviewended',()=>{preview.checked=false;render();});
  // Navigation must use the chosen reading appearance on every opening, not
  // only after the editor's preview switch has been manually enabled.
  // Wait for the bar and paragraph entrance; closing is owned by demo.js.
  document.addEventListener('sectionactivitychange',event=>{
    if(!event.detail.active||!(event.detail.brake??true))return;
    preview.checked=true;render();apply({animate:true});
  });
  document.querySelector('#paragraph-reset').addEventListener('click',()=>{
    state=model.normalize();render();apply();feedback.textContent='Ajustes del párrafo restablecidos.';
  });
  document.querySelector('#paragraph-export').addEventListener('click',()=>{
    // Read the name even when its field has not lost focus yet.
    state=model.normalize({...state,name:name.value});render();apply();
    const url=URL.createObjectURL(new Blob([json()+'\n'],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='dr-fg-parrafo.json';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    feedback.textContent='JSON descargado. Compártelo aquí cuando elijas tu estado final.';
  });
  document.querySelector('#paragraph-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(json());feedback.textContent='JSON copiado. Puedes pegarlo en el chat.';}
    catch{
      document.querySelector('#paragraph-json-details').open=true;
      jsonView.focus();jsonView.select();feedback.textContent='Seleccioné el JSON para que puedas copiarlo.';
    }
  });
  const fileInput=document.querySelector('#paragraph-file');
  document.querySelector('#paragraph-import').addEventListener('click',()=>fileInput.click());
  fileInput.addEventListener('change',async()=>{
    const file=fileInput.files[0];if(!file)return;
    try{
      if(file.size>65536)throw new Error('El archivo es demasiado grande para un estado de fondo.');
      state=model.importState(JSON.parse(await file.text()));render();apply();
      feedback.textContent=preview.checked?'Estado importado y mostrado.':'Estado importado. Activa la vista final para revisarlo.';
    }catch(error){feedback.textContent=error instanceof SyntaxError?'No se pudo leer el JSON.':error.message;}
    fileInput.value='';
  });
  addEventListener('resize',()=>{jsonView.value=json();});
  render();
})();
