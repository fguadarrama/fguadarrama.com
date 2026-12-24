// Adapted from ozzyx.xyz/craft/tornado.txt, published through its “Copy for AI”.
// The funnel, timing, raster atlas and landing equations retain the reference values.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=t=>clamp(t,0,1);
const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const LAND=1.15, HANDOFF=.7, DEG=180/Math.PI;

export class Tornado {
  constructor(surface,copy,window,canvas){
    Object.assign(this,{surface,copy,window,canvas,ctx:canvas.getContext('2d'),flights:[],frame:0});
  }
  stop(){
    cancelAnimationFrame(this.frame);
    this.flights.forEach(a=>a.cancel());this.flights=[];
    this.copy.querySelectorAll('.t-char').forEach(el=>{el.style.opacity='1';el.style.transform=''});
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    this.running=false;
    this.copy.dataset.tornado='idle';
  }
  split(){
    const walk=document.createTreeWalker(this.copy,NodeFilter.SHOW_TEXT);
    const nodes=[];while(walk.nextNode()){
      const n=walk.currentNode;
      if(n.textContent.trim()&&!n.parentElement.closest('button,label,input,textarea,.settings,.contact-form,.sr-only,.t-char'))nodes.push(n);
    }
    for(const node of nodes){
      const fragment=document.createDocumentFragment();
      for(const part of node.textContent.split(/(\s+)/)){
        if(!part.trim()){fragment.append(document.createTextNode(part));continue}
        const word=document.createElement('span');word.className='t-word';
        for(const ch of part){const el=document.createElement('span');el.className='t-char';el.textContent=ch;word.append(el)}
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
  }
  play(reduced=false){
    this.stop();
    if(reduced)return;
    const sr=this.surface.getBoundingClientRect(),sx=sr.width/this.surface.offsetWidth,sy=sr.height/this.surface.offsetHeight;
    const wr=this.window.getBoundingClientRect(),pr=this.copy.getBoundingClientRect();
    const glyphs=[...this.copy.querySelectorAll('.t-char')];
    const visible=glyphs.filter(el=>{
      if(el.closest('.record-panel[inert]'))return false;
      const r=el.getBoundingClientRect();return r.top>=wr.top+8&&r.bottom<=wr.bottom-8;
    });
    if(!visible.length)return;
    this.copy.dataset.tornado='running';
    const all=visible.map((el,i)=>{
      const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
      const fs=parseFloat(cs.fontSize)||19,font=`${cs.fontStyle} ${cs.fontWeight}`;
      return {el,ch:el.textContent,color:cs.color,fontKey:`${font} ${fs}px ${cs.fontFamily}`,font,fs,family:cs.fontFamily,fx:(r.left+r.width/2-sr.left)/sx,fy:(r.top+r.height/2-sr.top)/sy,
        width:r.width/sx,height:r.height/sy,h0:(i*.7548776662)%1,th0:i*2.39996,
        rj:hash(i+7)<.22?.28+hash(i+17)*.4:.74+hash(i+7)*.34,wj:.86+hash(i+13)*.3,
        bp:hash(i+3)*6.283,sway:.7+hash(i+31)*.6,dust:hash(i+41)<.09,
        vx:0,vy:0,pvx:0,pvy:0,rot:0,sc:.55,al:0,gone:false,rel:-1,dur:LAND};
    });
    const dpr=Math.min(devicePixelRatio||1,2),w=this.surface.offsetWidth,h=this.surface.offsetHeight;
    this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
    const S=clamp(dpr*1.6,2,3.5),pad=Math.ceil(2*S),img=document.createElement('canvas'),actx=img.getContext('2d');
    // Preserve each text size when an expanded record joins the tornado.
    const fonts=new Map(),cells=new Map();let x=0,cellH=0;
    for(const l of all){
      if(!fonts.has(l.fontKey)){
        this.ctx.font=l.fontKey;
        const m=this.ctx.measureText('Hxdgp'),asc=m.fontBoundingBoxAscent||l.fs*.95,desc=m.fontBoundingBoxDescent||l.fs*.25;
        const rasterFont=`${l.font} ${l.fs*S}px ${l.family}`;
        actx.font=rasterFont;
        const am=actx.measureText('Hxdgp'),aAsc=am.fontBoundingBoxAscent||asc*S,aDesc=am.fontBoundingBoxDescent||desc*S;
        fonts.set(l.fontKey,{rasterFont,asc,desc,aAsc});
        cellH=Math.max(cellH,Math.ceil(aAsc+aDesc)+pad*2);
      }
      l.metrics=fonts.get(l.fontKey);
      l.cellKey=`${l.fontKey}\0${l.color}\0${l.ch}`;
      if(cells.has(l.cellKey))continue;
      actx.font=l.metrics.rasterFont;
      const sw=Math.ceil(actx.measureText(l.ch).width)+pad*2;
      cells.set(l.cellKey,{sx:x,sw,ch:l.ch,color:l.color,metrics:l.metrics});x+=sw;
    }
    img.width=Math.max(1,x);img.height=cellH;
    actx.textBaseline='alphabetic';
    for(const c of cells.values()){actx.font=c.metrics.rasterFont;actx.fillStyle=c.color;actx.fillText(c.ch,c.sx+pad,pad+c.metrics.aAsc)}
    const left=(pr.left-sr.left)/sx,width=pr.width/sx;
    // Hide clipped edge glyphs too; scrolling settles every letter immediately.
    glyphs.forEach(el=>{el.style.opacity='0'});
    for(let i=0;i<all.length;i++){
      const l=all[i],{asc,desc,aAsc}=l.metrics;
      l.cell=cells.get(l.cellKey);l.dx=-l.width/2-pad/S;l.dy=l.height*asc/(asc+desc)-l.height/2-(pad+aAsc)/S;l.dw=l.cell.sw/S;
      l.drop=unit(.78*(l.fx-left)/width+.22*i/(all.length-1||1)+(hash(i)-.5)*.05);l.el.style.opacity='0';
    }
    const y0=Math.min(...all.map(l=>l.fy)),y1=Math.max(...all.map(l=>l.fy));
    this.stage={x0:left-width*.14,span:width*1.28,cy:(y0+y1)/2,height:Math.min(h*1.15,980),radius:Math.min(width*.42,330),dpr};
    this.letters=all;this.atlas={img,h:cellH,inv:1/S};this.start=0;this.running=true;
    const step=now=>{
      if(!this.start)this.start=now;
      const t=(now-this.start)/1000-.3;
      if(t>=0)this.draw(t);
      if(this.running)this.frame=requestAnimationFrame(step);
    };
    this.frame=requestAnimationFrame(step);
  }
  release(l,t){
    l.rel=t;l.dx0=l.vx-l.fx;l.dy0=l.vy-l.fy;l.rot0=l.rot;l.sc0=l.sc;l.al0=l.al;
    const reach=Math.abs(l.dx0)+Math.abs(l.dy0);
    l.ax=clamp(reach*.016,1,4.5)*l.sway;l.ay=clamp(reach*.006,.5,2)*l.sway;
    l.ar=(.014+.028*l.sway)*(l.bp>3.14?1:-1);l.dur=LAND*(.9+l.sway*.16);
  }
  handoff(l){
    l.gone=true;const transform=`translate(${l.vx-l.fx}px,${l.vy-l.fy}px) scale(${l.sc}) rotate(${l.rot*DEG}deg)`;
    l.el.style.opacity='1';
    const a=l.el.animate([{transform,opacity:l.al},{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1}],{duration:l.dur*(1-HANDOFF)*1000,easing:'cubic-bezier(.23,1,.32,1)'});
    this.flights.push(a);
  }
  draw(t){
    const all=this.letters,s=this.stage,pass=(t-1.6)/6.4,axisX=s.x0+s.span*pass;
    const sway=14*Math.sin(t*.7),bend=58*Math.sin(t*.34+.6),breathe=1+.06*Math.sin(t*.5),power=.8+.35*Math.sin(unit(pass)*Math.PI),tipY=s.cy+s.height*.3;
    for(const l of all){
      if(l.gone)continue;
      if(l.rel>=0){
        const p=unit((t-l.rel)/l.dur);
        if(p>=HANDOFF){this.handoff(l);continue}
        const inv=1-p,arrive=1-inv*inv*inv,damp=inv*inv*Math.sqrt(inv);
        l.pvx=l.vx;l.pvy=l.vy;
        l.vx=l.fx+l.dx0*(1-arrive)+l.ax*Math.sin(p*6.6)*damp;
        l.vy=l.fy+l.dy0*(1-arrive)-l.ay*Math.sin(p*5.3)*damp;
        l.rot=l.rot0*(1-arrive)+l.ar*Math.sin(p*6)*damp;
        l.sc=l.sc0+(1-l.sc0)*arrive+.012*Math.sin(p*Math.PI);l.al=l.al0+(1-l.al0)*unit(p/.4);continue;
      }
      const hh=l.dust?.012+l.h0*.055:(l.h0+.085*t+.02*Math.sin(t*.8+l.bp))%1;
      const cycle=l.dust?1:unit(hh/.09)*unit((1-hh)/.12);
      const profile=l.dust?.55+1.5*l.rj:.08+.62*Math.pow(hh,1.25)+.55*Math.pow(unit((hh-.72)/.28),2);
      const r=s.radius*profile*l.rj*breathe,th=l.th0+t*4.6*power*(l.dust?.42:1.35-.7*hh)*l.wj;
      const cos=Math.cos(th),sin=Math.sin(th),depth=(cos+1)/2,born=unit((t-(1-l.h0)*1.3)/.32);
      l.pvx=l.vx;l.pvy=l.vy;l.vx=axisX+sway+bend*hh*hh+r*sin;l.vy=tipY-hh*s.height+r*cos*.24;
      if(!l.pvx){l.pvx=l.vx;l.pvy=l.vy}
      l.rot=.6*Math.atan2(-sin*.24,Math.abs(cos)+.35)+(l.bp-3.14)*.035;
      l.sc=(.5+.62*depth)*(.55+.45*born);l.al=(.12+.88*depth)*born*cycle;
      if(t>=1.6+l.drop*6.4||pass>1.02)this.release(l,t);
    }
    const ctx=this.ctx,at=this.atlas,dpr=s.dpr;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    for(let layer=0;layer<2;layer++)for(const l of all){
      if(l.gone||l.al<.015||(layer===0)===(l.sc>.81))continue;
      const sx=l.sc*(1+clamp(Math.abs(l.vx-l.pvx)/26,0,.5))*dpr,sy=l.sc*dpr,co=Math.cos(l.rot),si=Math.sin(l.rot);
      ctx.setTransform(co*sx,si*sx,-si*sy,co*sy,l.vx*dpr,l.vy*dpr);ctx.globalAlpha=l.al;
      ctx.drawImage(at.img,l.cell.sx,0,l.cell.sw,at.h,l.dx,l.dy,l.dw,at.h*at.inv);
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
    if(all.every(l=>l.gone)){
      this.running=false;
      this.copy.querySelectorAll('.t-char').forEach(el=>{el.style.opacity='1'});
      // Canvas handoff precedes the last DOM landing; separators wait for both.
      const flights=this.flights;
      Promise.all(flights.map(a=>a.finished)).then(()=>{
        if(this.flights===flights)this.copy.dataset.tornado='idle';
      }).catch(()=>{});
    }
  }
}
