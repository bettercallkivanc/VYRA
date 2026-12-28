/* VYRA alt bar merceği.
   iOS Safari canlı backdrop'a SVG displacement uygulamaz. Bu yüzden barın altındaki görsel ve yazılar
   bir canvas'a yeniden çizilir ve eğri bir mercekten geçirilir. Piksel okunmaz (CORS gerekmez).
   Yalnızca #lg içine bir canvas ekler; sayfaya ve navigasyona dokunmaz. */
(()=>{
'use strict';
const ZX=1.08,ZY=1.18,   /* orta büyütme: yatay, dikey */
      BAND=20,BEND=18,   /* kenar kırılma bandı ve gücü (px) */
      PAD=34;
let bar,out,octx,src,sctx,cells,key='',queued=false;
const imgs=new Map();

function setup(){
  bar=document.getElementById('lg');
  if(!bar)return false;
  out=document.createElement('canvas');
  out.setAttribute('aria-hidden','true');
  out.className='lg-lens';
  src=document.createElement('canvas');
  octx=out.getContext('2d');sctx=src.getContext('2d');
  bar.prepend(out);
  return true;
}

/* her hücre için kaynak dikdörtgeni bir kez hesaplanır */
function build(w,h){
  const r=h/2,cx=w/2,cy=h/2;
  const map=(x,y)=>{
    const ax=Math.min(Math.max(x,r),w-r),dx=x-ax,dy=y-cy,len=Math.hypot(dx,dy);
    const d=Math.max(0,r-len),t=Math.max(0,1-d/BAND),push=BEND*t*t*t;
    const nx=len?dx/len:0,ny=len?dy/len:0;
    return [cx+(x-cx)/ZX+nx*push+PAD, cy+(y-cy)/ZY+ny*push+PAD];
  };
  cells=[];
  const add=(x,y,n)=>{
    const mx=x+n/2,my=y+n/2;
    const l=map(x,my)[0],rr=map(x+n,my)[0],t=map(mx,y)[1],b=map(mx,y+n)[1];
    cells.push([Math.min(l,rr),Math.min(t,b),Math.max(.5,Math.abs(rr-l)),Math.max(.5,Math.abs(b-t)),x,y,n]);
  };
  /* kenarda ince (3px), ortada iri (6px) hücre: eğri pürüzsüz, çizim hafif */
  for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=6){
    const mx=x+3,my=y+3,d=r-Math.hypot(mx-Math.min(Math.max(mx,r),w-r),my-cy);
    if(d>BAND+4)add(x,y,6);
    else for(const [i,j] of [[0,0],[3,0],[0,3],[3,3]])add(x+i,y+j,3);
  }
}

function image(url){
  let i=imgs.get(url);
  if(!i){i=new Image();i.onload=schedule;i.src=url;imgs.set(url,i)}
  return i.complete&&i.naturalWidth?i:null;
}

function rounded(c,x,y,w,h,r){
  c.beginPath();
  if(r&&c.roundRect)c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else c.rect(x,y,w,h);
}

/* object-fit / background-size karşılığı */
function fit(c,el,iw,ih,b,mode,pos){
  let w=b.width,h=b.height;
  if(mode==='cover'||mode==='contain'){
    const s=(mode==='cover'?Math.max:Math.min)(b.width/iw,b.height/ih);w=iw*s;h=ih*s;
  }
  const p=(pos||'50% 50%').split(' ').map(v=>v.endsWith('%')?parseFloat(v)/100:.5);
  try{c.drawImage(el,b.left+(b.width-w)*p[0],b.top+(b.height-h)*(p[1]??.5),w,h)}catch(e){}
}

function text(c,node,s,area){
  const rg=document.createRange();
  rg.selectNodeContents(node);
  const all=rg.getBoundingClientRect();
  if(!hit(all,area))return;
  c.font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  c.fillStyle=s.color;c.textBaseline='middle';c.textAlign='left';
  const re=/\S+/g;let m;
  while((m=re.exec(node.data))){
    rg.setStart(node,m.index);rg.setEnd(node,m.index+m[0].length);
    const b=rg.getBoundingClientRect();
    if(!hit(b,area))continue;
    const t=s.textTransform==='uppercase'?m[0].toLocaleUpperCase('tr'):m[0];
    c.fillText(t,b.left,b.top+b.height/2,b.width);
  }
}

const hit=(b,a)=>b.width>0&&b.height>0&&b.right>a.l&&b.left<a.r&&b.bottom>a.t&&b.top<a.b;

function walk(c,el,area,alpha){
  if(el===bar||/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|svg|IFRAME)$/.test(el.tagName))return;
  const b=el.getBoundingClientRect();
  /* ekranın çok uzağındaki dalları hiç gezme */
  if(el!==document.body&&b.height&&(b.bottom<area.t-600||b.top>area.b+600))return;
  const s=getComputedStyle(el);
  if(s.display==='none')return;
  const a=alpha*parseFloat(s.opacity);
  if(a<.02)return;
  const inside=hit(b,area),rad=parseFloat(s.borderTopLeftRadius)||0;
  const clips=s.overflowX!=='visible'&&el!==document.body&&el!==document.documentElement;
  if(clips&&!inside)return;
  const seen=s.visibility==='visible';
  c.save();c.globalAlpha=a;
  if(inside&&seen){
    if(s.backgroundColor!=='rgba(0, 0, 0, 0)'&&el!==document.body){c.fillStyle=s.backgroundColor;rounded(c,b.left,b.top,b.width,b.height,rad);c.fill()}
    const bg=/url\("?(.*?)"?\)/.exec(s.backgroundImage);
    const media=el.tagName==='IMG'?el.complete&&el.naturalWidth:el.tagName==='VIDEO'?el.readyState>1:el.tagName==='CANVAS'&&el.width;
    if(bg||media){
      c.save();rounded(c,b.left,b.top,b.width,b.height,rad);c.clip();
      if(bg){const i=image(bg[1]);if(i)fit(c,i,i.naturalWidth,i.naturalHeight,b,s.backgroundSize,s.backgroundPosition)}
      if(media)fit(c,el,el.naturalWidth||el.videoWidth||el.width,el.naturalHeight||el.videoHeight||el.height,b,s.objectFit,s.objectPosition);
      c.restore();
    }
  }
  if(clips){rounded(c,b.left,b.top,b.width,b.height,rad);c.clip()}
  for(const n of el.childNodes){
    if(n.nodeType===1)walk(c,n,area,a);
    else if(n.nodeType===3&&seen&&n.data.trim()){c.globalAlpha=a;text(c,n,s,area)}
  }
  c.restore();
}

function draw(){
  queued=false;
  const off=document.documentElement.classList.contains('lite')||!bar.offsetWidth||document.hidden;
  bar.classList.toggle('lens',!off);
  if(off)return;
  const w=bar.offsetWidth,h=bar.offsetHeight,k=Math.min(devicePixelRatio||1,2);
  if(key!==w+'x'+h+'x'+k){
    key=w+'x'+h+'x'+k;
    out.width=w*k;out.height=h*k;src.width=(w+PAD*2)*k;src.height=(h+PAD*2)*k;
    build(w,h);
  }
  const r=bar.getBoundingClientRect();
  const x=r.left+r.width/2-w/2,y=r.top+r.height/2-h/2;
  const area={l:x-PAD,t:y-PAD,r:x+w+PAD,b:y+h+PAD};
  sctx.setTransform(k,0,0,k,0,0);
  sctx.fillStyle=getComputedStyle(document.body).backgroundColor;
  if(sctx.fillStyle==='rgba(0, 0, 0, 0)')sctx.fillStyle='#0b0b0b';
  sctx.fillRect(0,0,w+PAD*2,h+PAD*2);
  sctx.translate(-area.l,-area.t);
  walk(sctx,document.body,area,1);
  octx.clearRect(0,0,out.width,out.height);
  for(const [sx,sy,sw,sh,dx,dy,n] of cells)
    octx.drawImage(src,sx*k,sy*k,sw*k,sh*k,dx*k,dy*k,n*k+1,n*k+1);
}

function schedule(){if(!queued){queued=true;requestAnimationFrame(draw)}}

function start(){
  if(!setup()){
    const mo=new MutationObserver(()=>{if(document.getElementById('lg')){mo.disconnect();start()}});
    mo.observe(document.body,{childList:true,subtree:true});
    return;
  }
  for(const ev of ['scroll','load','transitionend','animationend','pointerup'])addEventListener(ev,schedule,{capture:true,passive:true});
  addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(m=>{if(m.some(x=>!bar.contains(x.target)))schedule()}).observe(document.body,{childList:true,subtree:true,attributes:true});
  setInterval(schedule,250); /* kendiliğinden dönen afişler */
  schedule();
}
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
})();
