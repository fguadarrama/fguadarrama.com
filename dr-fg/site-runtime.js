/* Public runtime: approved presets and interactions, without authoring controls. */
(() => {
  'use strict';
  const canvas=document.querySelector('#aurora');
  const header=document.querySelector('#masthead');
  const nav=header.querySelector('.section-nav');
  const article=document.querySelector('#section-content');
  const copy=document.querySelector('#section-copy');
  const body=window.PARAGRAPH_TEXT_DEFAULTS.parameters;
  const families={ibmplexserif:'"IBM Plex Serif",serif',ibmplexsans:'"IBM Plex Sans",sans-serif'};
  const shadow=s=>s.shadowOn?`${s.shadowX}px ${s.shadowY}px ${s.shadowBlur}px rgba(${[1,3,5].map(i=>parseInt(s.shadowColor.slice(i,i+2),16)).join(',')},${s.shadowOpacity})`:'none';
  function variables(element,prefix,values){
    for(const [key,value] of Object.entries(values))element.style.setProperty(prefix+key,String(value));
  }
  const navigation=window.NAVIGATION_TEXT_DEFAULTS.parameters;
  variables(nav,'',{'--bar-weight':navigation.weight,'--bar-nav-size':navigation.size+'px',
    '--bar-leading':navigation.leading,'--bar-tracking':navigation.tracking+'em',
    '--bar-shadow':shadow(navigation),'--navigation-style':navigation.italic?'italic':'normal',
    '--navigation-color':navigation.color,'--navigation-gap':navigation.gap+'px'});
  nav.style.textTransform=navigation.uppercase?'uppercase':'none';
  const titles=window.SANS_TITLE_DEFAULTS.parameters;
  variables(article,'--sans-title-',{weight:titles.weight,size:titles.size+'px',leading:titles.leading,
    tracking:titles.tracking+'em',style:titles.italic?'italic':'normal',color:titles.color,shadow:shadow(titles)});
  variables(copy,'--prose-',{family:families[body.family],weight:body.weight,size:body.size+'px',
    leading:body.leading,tracking:body.tracking+'em',measure:body.measure+'ch',spacing:body.spacing+'em',
    'strong-weight':500,italic:body.italic?'italic':'normal',color:body.color,shadow:shadow(body)});
  document.addEventListener('sectioncontentchange',event=>{
    copy.querySelectorAll('.section-prose p,.section-prose h3').forEach((block,blockIndex)=>{
      if(block.matches('h3'))return;
      const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT),nodes=[];
      while(walker.nextNode())nodes.push(walker.currentNode);
      let wordIndex=0;
      for(const node of nodes){
        const fragment=document.createDocumentFragment();
        for(const part of node.textContent.split(/(\s+)/u)){
          if(!part)continue;
          if(/^\s+$/u.test(part)){fragment.append(document.createTextNode(part));continue;}
          const id=`${event.detail.section}:${blockIndex}:${wordIndex++}`;
          const entry=window.PARAGRAPH_TEXT_DEFAULTS.words[id];
          if(!entry||entry.text!==part){fragment.append(document.createTextNode(part));continue;}
          const word=document.createElement('span');word.className='prose-word';word.dataset.proseWord=id;word.textContent=part;
          const s={...body,...entry.styles};
          const mappings={family:['fontFamily',families[s.family]],weight:['fontWeight',s.weight],size:['fontSize',s.size+'px'],
            leading:['lineHeight',s.leading],tracking:['letterSpacing',s.tracking+'em'],italic:['fontStyle',s.italic?'italic':'normal'],color:['color',s.color]};
          for(const key of Object.keys(entry.styles))if(mappings[key])word.style[mappings[key][0]]=mappings[key][1];
          if(Object.keys(entry.styles).some(key=>key.startsWith('shadow')))word.style.textShadow=shadow(s);
          fragment.append(word);
        }
        node.replaceWith(fragment);
      }
    });
  });
  let queued=false;
  function fit(){
    queued=false;nav.style.setProperty('--nav-fit','1');
    const children=[...nav.children],gap=parseFloat(getComputedStyle(nav).columnGap)||0;
    const available=nav.clientWidth-gap*(children.length-1);
    const natural=children.reduce((sum,child)=>sum+child.getBoundingClientRect().width,0);
    if(natural>available)nav.style.setProperty('--nav-fit',String(Math.max(.1,available/natural)));
    document.documentElement.style.setProperty('--masthead-height',header.offsetHeight+'px');
    header.dispatchEvent(new Event('barlayoutchange'));
  }
  function queueFit(){if(!queued){queued=true;requestAnimationFrame(fit);}}
  addEventListener('resize',queueFit);addEventListener('pageshow',queueFit);document.fonts.ready.then(queueFit);queueFit();
  const movement=window.MOVEMENT_COOL;
  const renderer=createReferenceAurora(canvas,{...movement.config,image:document.querySelector('#reference'),
    ...(movement.paused?{paused:true}:{})});
  const reading=window.ParagraphState.importState(window.PARAGRAPH_COMPARISON.proposal);
  document.addEventListener('sectionactivitychange',event=>{
    const active=Boolean(event.detail.active),brake=event.detail.brake??true;
    if(active){
      if(brake||renderer.frozen)renderer.freeze();
      if(brake)renderer.setParagraphPreview(reading,{animate:true});
    }else{
      if(canvas.dataset.paragraphPreview==='true')renderer.setParagraphPreview(null);
      renderer.thaw();
    }
  });
  document.addEventListener('sectionreturntiming',event=>{
    event.detail.duration=Math.max(event.detail.duration,renderer.brakingRemaining,renderer.returnFromParagraph());
  });
  function status(){document.querySelector('#status').hidden=renderer.ready||canvas.dataset.state==='loading';}
  for(const name of ['auroraready','webglcontextlost','webglcontextrestored'])canvas.addEventListener(name,status);
  status();
})();
