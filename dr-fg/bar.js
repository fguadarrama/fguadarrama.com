(() => {
  'use strict';
  const header=document.querySelector('#masthead');
  const controls=[...document.querySelectorAll('.typography-panel input[id^="bar-"]')];
  for(const [id,value] of Object.entries(window.CURRENT_BAR_STYLE?.base||{})){
    const input=document.getElementById(id);if(!input)continue;
    if(input.type==='checkbox')input.checked=value;else input.value=String(value);
  }
  const navigation=header.querySelector('.section-nav');
  function fitNavigation(){
    navigation.style.setProperty('--nav-fit','1');
    const gap=Number.parseFloat(getComputedStyle(navigation).columnGap)||0;
    const children=[...navigation.children];
    const available=navigation.clientWidth-gap*(children.length-1);
    const natural=children.reduce((sum,child)=>sum+child.getBoundingClientRect().width,0);
    if(natural>available)navigation.style.setProperty('--nav-fit',String(Math.max(.1,available/natural)));
  }
  let queued=false;
  function updateHeader(){
    document.documentElement.style.setProperty('--masthead-height',header.offsetHeight+'px');
    header.dispatchEvent(new Event('barlayoutchange'));queued=false;
  }
  function queueHeader(){if(!queued){queued=true;requestAnimationFrame(updateHeader);}}
  function applyTypography(){
    if(document.querySelector('#bar-typography-controls')?.disabled)return;
    const values=Object.fromEntries(controls.map(input=>[input.id,input.type==='checkbox'?input.checked:input.type==='color'?input.value:Number(input.value)]));
    const style=document.documentElement.style;
    style.setProperty('--bar-weight',values['bar-weight']);
    style.setProperty('--bar-leading',values['bar-leading']);
    style.setProperty('--bar-tracking',values['bar-tracking']+'em');
    style.setProperty('--bar-name-size',values['bar-name-size']+'px');
    style.setProperty('--bar-nav-size',values['bar-nav-size']+'px');
    header.querySelector('.section-nav').style.textTransform=values['bar-uppercase']?'uppercase':'none';
    const color=values['bar-shadow-color'];
    const rgb=[1,3,5].map(index=>parseInt(color.slice(index,index+2),16));
    const rgba=`rgba(${rgb.join(',')},${values['bar-shadow-opacity']})`;
    const shadow=`${values['bar-shadow-x']}px ${values['bar-shadow-y']}px ${values['bar-shadow-blur']}px ${rgba}`;
    const shadowOn=values['bar-shadow-on'];
    style.setProperty('--bar-shadow',shadowOn?shadow:'none');
    style.setProperty('--logo-shadow',shadowOn?`drop-shadow(${shadow})`:'none');
    controls.forEach(input=>{
      const output=document.getElementById(input.id+'-value');
      if(output){
        const value=Number(input.value);
        const suffix=input.id==='bar-tracking'?' em':input.id.includes('size')||['bar-shadow-x','bar-shadow-y','bar-shadow-blur'].includes(input.id)?' px':input.id==='bar-shadow-opacity'?' %':'';
        output.textContent=(input.id==='bar-shadow-opacity'?Math.round(value*100):value)+suffix;
      }
      if(input.id.startsWith('bar-shadow-')&&input.id!=='bar-shadow-on')input.disabled=!shadowOn;
    });
    header.dataset.typography=JSON.stringify(values);
    header.dispatchEvent(new Event('barbasechange'));fitNavigation();queueHeader();
  }
  controls.forEach(input=>input.addEventListener('input',applyTypography));
  document.querySelector('#reset-bar').addEventListener('click',()=>{
    controls.forEach(input=>{if(input.type==='checkbox')input.checked=input.defaultChecked;else input.value=input.defaultValue;});
    applyTypography();
    header.dispatchEvent(new Event('barbasereset'));
  });
  // Keep the two editors out of each other's way on narrow screens.
  const drawers=[...document.querySelectorAll('.panel>.panel-main')];
  drawers.forEach(drawer=>drawer.addEventListener('toggle',()=>{
    if(drawer.open)drawers.filter(other=>other!==drawer).forEach(other=>{other.open=false;});
  }));
addEventListener('resize',()=>{fitNavigation();queueHeader();});addEventListener('pageshow',queueHeader);
  document.fonts.ready.then(()=>{fitNavigation();queueHeader();});
  header.addEventListener('wordtypographychange',()=>{fitNavigation();queueHeader();});
  applyTypography();updateHeader();
})();
