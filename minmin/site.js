import {Tornado} from './tornado.js';

const $=s=>document.querySelector(s),root=$('.minmin'),copy=$('#copy'),surface=$('#surface'),reading=$('#reading-window'),wheel=$('#wheel'),ring=$('#wheel-ring');
const slugs=['inicio','experiencia','formacion','publicaciones','contacto','ajustes'];
const labels={es:['Inicio','Experiencia','Formación académica','Publicaciones seleccionadas','Contacto','Ajustes'],en:['Home','Experience','Education','Selected publications','Contact','Settings']};
const content=await fetch('./content.json').then(r=>{if(!r.ok)throw Error('No se pudo cargar el contenido');return r.json()});
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:900px)');
let prefs={language:'es',theme:'light',sound:'on',motion:'on'};
try{prefs={...prefs,...JSON.parse(localStorage.getItem('minmin-preferences')||'{}')}}catch{}
if(!labels[prefs.language])prefs.language='es';
let index=Math.max(0,slugs.indexOf(location.hash.slice(1))),position=index,renderVersion=0,ignoreScrollUntil=0;
const tornado=new Tornado(surface,copy,reading,$('#tornado'));
const mod=(v,n=6)=>(v%n+n)%n;
const relative=(target,at)=>{const d=mod(target-mod(at));return d>3?d-6:d};
const text=(es,en)=>prefs.language==='es'?es:en;
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p=s=>`<p>${escape(s)}</p>`;
let audio;
function tick(){
  if(prefs.sound!=='on')return;
  try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(880,audio.currentTime);o.frequency.exponentialRampToValueAtTime(540,audio.currentTime+.035);g.gain.setValueAtTime(.015,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.045);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.05)}catch{}
}
function layout(){
  const stage=$('#stage'),w=stage.clientWidth,h=stage.clientHeight;
  if(mobile.matches){
    surface.style.width=`${w/.9}px`;surface.style.height=`${h/.9}px`;
    surface.style.transform='translate(-50%,-50%) scale(.9)';
    copy.style.fontSize=w/.9<640?'17px':'19px';
  }else{
    surface.style.width='1280px';surface.style.height='800px';surface.style.transform=`translate(-50%,-50%) scale(${Math.min(w/1280,h/800)})`;copy.style.fontSize='19px';
  }
  surface.style.visibility='visible';
  updateWheel();
}
function updateWheel(){
  const step=mobile.matches?.15:.062;
  ring.style.transform=`rotate(${-position*step}rad)`;
  [...ring.children].forEach((el,i)=>{
    const rel=relative(i,position),slot=position+rel;
    el.style.transform=`rotate(${slot*step}rad)`;
    el.style.opacity=Math.max(0,1-Math.abs(rel*step)/(mobile.matches?.62:.44))**1.4;
    el.setAttribute('aria-current',i===index?'page':'false');
    el.querySelector('.wheel-name').textContent=labels[prefs.language][i];
    el.setAttribute('aria-label',`${String(i+1).padStart(2,'0')} ${labels[prefs.language][i]}`);
  });
  $('#count').textContent=`${String(index+1).padStart(2,'0')} / 06`;
}
for(let i=0;i<6;i++){
  const a=document.createElement('a');a.href=`#${slugs[i]}`;a.className='wheel-item';
  a.innerHTML=`<span class="wheel-num">0${i+1}</span><span class="wheel-tick" aria-hidden="true"></span><span class="wheel-name"></span>`;
  a.addEventListener('click',e=>{e.preventDefault();navigate(i,e.detail===0)});ring.append(a);
}
function record(r){
  // The citation already contains its DOI; make that occurrence the link.
  return `<article><div class="record-meta"><span>${escape(r.date)}</span><span>${escape(r.meta)}</span></div><h3>${escape(r.title)}</h3>${r.paragraphs.map(s=>{
    let html=escape(s);for(const link of r.links)html=html.replace(escape(link.label),`<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${escape(link.label)}</a>`);return `<p>${html}</p>`;
  }).join('')}</article>`;
}
function choices(key,name,options){return `<div class="setting-row"><span>${name}</span><div class="choices" role="group" aria-label="${name}">${options.map(([value,label])=>`<button type="button" class="pill" data-setting="${key}" data-value="${value}" aria-pressed="${prefs[key]===value}">${label}</button>`).join('')}</div></div>`}
function settings(){return `<div class="settings">${choices('theme',text('Tema','Theme'),[['light',text('Claro','Light')],['dark',text('Oscuro','Dark')]])}${choices('language',text('Idioma','Language'),[['es','Es'],['en','En']])}${choices('sound',text('Sonidos de interfaz','Interface sounds'),[['on',text('Sí','On')],['off',text('No','Off')]])}${choices('motion',text('Animaciones','Animations'),[['on',text('Sí','On')],['off',text('No','Off')]])}</div>`}
function contact(){return `<div class="contact-actions"><a href="https://linkedin.com/in/FranciscoGuadarrama" target="_blank" rel="noopener noreferrer">LinkedIn</a><button class="text-button" id="request-cv" type="button">${text('Solicitar currículum','Request CV')}</button><button class="text-button" id="write-message" type="button" aria-expanded="false" aria-controls="contact-form">${text('Envíame un mensaje','Send me a message')}</button></div><form id="contact-form" class="contact-form" action="https://formspree.io/f/maqpznrg" method="post" hidden><label>${text('Mensaje','Message')}<textarea name="message" maxlength="500" required></textarea></label><label>${text('Nombre','Name')}<input name="name" maxlength="60" autocomplete="name" required></label><label>${text('Correo electrónico','Email address')}<input name="email" type="email" maxlength="80" autocomplete="email" required></label><input class="honeypot" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="pill">${text('Enviar mensaje','Send message')}</button><p class="form-status" role="status"></p></form>`}
function applyPreferences(){
  root.dataset.tone=prefs.theme;root.dataset.motion=(prefs.motion==='off'||reduce.matches)?'off':'on';
  document.documentElement.lang=prefs.language;
  $('meta[name="theme-color"]').content=prefs.theme==='dark'?'#0a0a0a':'#ffffff';
  $('#previous').setAttribute('aria-label',text('Apartado anterior','Previous section'));
  $('#next').setAttribute('aria-label',text('Apartado siguiente','Next section'));
  reading.setAttribute('aria-label',text('Contenido de la sección','Section content'));
}
async function render(animate=true){
  const version=++renderVersion;tornado.stop();applyPreferences();
  ignoreScrollUntil=performance.now()+180;
  const data=content[prefs.language];
  copy.innerHTML=index===0?data.home.map(p).join(''):index<4?data[['','experience','education','publications'][index]].map(record).join(''):index===4?contact():settings();
  reading.scrollTop=0;$('#section-title').textContent=labels[prefs.language][index];updateWheel();
  $('#announcement').textContent=labels[prefs.language][index];
  if(index===4)bindContact();
  if(index===5)copy.querySelectorAll('[data-setting]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.setting;prefs[key]=button.dataset.value;
    try{localStorage.setItem('minmin-preferences',JSON.stringify(prefs))}catch{}
    render(false).then(()=>copy.querySelector(`[data-setting="${key}"][data-value="${prefs[key]}"]`)?.focus({preventScroll:true}));
  }));
  await document.fonts.ready;if(version!==renderVersion)return;
  layout();tornado.split();
  if(animate&&index<4)tornado.play(root.dataset.motion==='off');
}
function navigate(target,keyboard=false,delta){
  target=mod(target);if(target===index)return;
  tick();position+=delta??relative(target,position);index=target;
  history.pushState(null,'',`#${slugs[index]}`);render(!keyboard);
}
$('#previous').addEventListener('click',e=>navigate(index-1,e.detail===0,-1));
$('#next').addEventListener('click',e=>navigate(index+1,e.detail===0,1));
wheel.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();const d=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;
  if(e.key==='Home')navigate(0,true);else if(e.key==='End')navigate(5,true);else navigate(index+d,true,d);
  ring.children[index].focus({preventScroll:true});
});
let wheelDelta=0,lastWheel=0;
wheel.addEventListener('wheel',e=>{
  e.preventDefault();const now=performance.now();if(now-lastWheel<220)return;
  wheelDelta+=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?16:1);
  if(Math.abs(wheelDelta)>=60){const d=Math.sign(wheelDelta);wheelDelta=0;lastWheel=now;navigate(index+d,false,d)}
},{passive:false});
let drag=null,dragged=false;
wheel.addEventListener('pointerdown',e=>{if(mobile.matches&&e.button===0){drag={id:e.pointerId,x:e.clientX};dragged=false}});
wheel.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const amount=drag.x-e.clientX;if(Math.abs(amount)<40)return;wheel.setPointerCapture(e.pointerId);const d=Math.trunc(amount/40);drag.x-=40*d;dragged=true;navigate(index+d,false,d)});
wheel.addEventListener('pointerup',()=>drag=null);wheel.addEventListener('pointercancel',()=>drag=null);
wheel.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopPropagation();dragged=false}},true);
copy.addEventListener('click',e=>{if(index>3||e.target.closest('a,button,input,textarea')||getSelection()?.toString())return;tornado.play(root.dataset.motion==='off')});
reading.addEventListener('scroll',()=>{if(tornado.running&&performance.now()>ignoreScrollUntil)tornado.stop()},{passive:true});
let resize,stageWidth=0,stageHeight=0;
new ResizeObserver(()=>{
  const stage=$('#stage'),changed=stageWidth&&(stageWidth!==stage.clientWidth||stageHeight!==stage.clientHeight);
  if(changed)tornado.stop();
  stageWidth=stage.clientWidth;stageHeight=stage.clientHeight;
  layout();clearTimeout(resize);resize=setTimeout(layout,80);
}).observe($('#stage'));
mobile.addEventListener('change',()=>{ring.style.transition='none';layout();requestAnimationFrame(()=>ring.style.transition='')});
reduce.addEventListener('change',()=>{tornado.stop();applyPreferences()});
addEventListener('popstate',()=>{const target=Math.max(0,slugs.indexOf(location.hash.slice(1)));position+=relative(target,position);index=target;render(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)tornado.stop()});
function bindContact(){
  const form=$('#contact-form'),trigger=$('#write-message');
  const open=()=>{form.hidden=false;trigger.setAttribute('aria-expanded','true');form.elements.message.focus({preventScroll:true});};
  trigger.addEventListener('click',open);
  $('#request-cv').addEventListener('click',()=>{open();form.elements.message.value=text('Hola, me gustaría solicitar tu currículum.','Hi, I would like to request your CV.');});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const button=form.querySelector('[type=submit]'),status=form.querySelector('.form-status');button.disabled=true;
    try{const response=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});if(!response.ok)throw Error();form.reset();status.textContent=text('Gracias. Tu mensaje se ha enviado.','Thank you. Your message has been sent.');}
    catch{status.textContent=text('No se pudo enviar el mensaje. Inténtalo nuevamente o contáctame en LinkedIn.','The message could not be sent. Try again or contact me on LinkedIn.');}
    finally{button.disabled=false}
  });
}
render();
