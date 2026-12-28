/* VYRA alt bar: sıvı cam optiği.
   Chromium : backdrop-filter + SVG feDisplacementMap. Canlı görüntü kırılır, kaydırmada JS çalışmaz.
   Safari   : canlı backdrop kırılamaz. Barın altındaki şerit bir kez canvas'a yakalanır,
              kaydırırken WebGL yalnızca kaydırma farkını günceller (tek çizim çağrısı).
              CORS izni vermeyen görsel varsa aynı şerit 2D canvas ile kırılır.
   Test için adrese ?lens=gl eklenirse Safari yolu zorlanır. */
(()=>{
'use strict';
const PAD=34,EXT=900,S=80;               /* yan pay, dikey ön yakalama, harita ölçeği (px) */
const live=!/lens=gl/.test(location.search)&&!!navigator.userAgentData?.brands.some(b=>/Chrom/.test(b.brand));
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.contains('calm');
let bar,w=0,h=0,k=1,key='',amp=1,on=false;
let svg,feImg,feDisp,glc,gl,uni,tex,flat,fctx,strip,sctx,capY=0,tainted=false,ready=false;
let timer=0,frame=0,lastCap=0;
const imgs=new Map();

/* ---------- optik: (x,y) pikselinin görüntüyü nereden örnekleyeceği (fark, px) ---------- */
function optic(x,y){
  const r=h/2,cx=w/2,cy=h/2,ax=Math.min(Math.max(x,r),w-r),ex=x-ax,ey=y-cy,len=Math.hypot(ex,ey);
  const nx=len?ex/len:0,ny=len?ey/len:0,d=Math.max(0,r-len),t=Math.max(0,1-d/22),u=x/w,v=y/h;
  /* hafif toplama + yüzey kavisi (iki eksende farklı frekans) */
  let dx=-(x-cx)*.025+1.8*Math.sin(6.283*(v*.9+u*1.6));
  let dy=-(y-cy)*.07+2.2*Math.sin(6.283*(u*2.25+.1))*(.6+.4*Math.cos(3.1416*(y-cy)/h));
  /* kenar kalınlığı: içe doğru güçlü kırılma, en uçta hafif katlanma; yanlarda daha yoğun */
  const push=t*t*(13+12*nx*nx),twist=t*t*3.5*(x<cx?1:-1);
  dx+=-nx*push-ny*twist;
  dy+=-ny*push+nx*twist;
  return [dx,dy];
}
function mapURL(){
  const c=document.createElement('canvas');c.width=w*2;c.height=h*2;
  const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),p=im.data;
  for(let j=0,i=0;j<c.height;j++)for(let q=0;q<c.width;q++,i+=4){
    const [dx,dy]=optic((q+.5)/2,(j+.5)/2);
    p[i]=128+dx/S*255;p[i+1]=128+dy/S*255;p[i+2]=128;p[i+3]=255;
  }
  g.putImageData(im,0,0);
  return [c.toDataURL(),c];
}

/* ---------- Chromium: canlı SVG filtresi ---------- */
function makeSVG(){
  const pass=(n,m,a)=>`<feDisplacementMap in="SourceGraphic" in2="map" scale="${S*a}" data-a="${a}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${m}" result="${n}"/>`;
  const box=document.createElement('div');
  box.innerHTML=`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="vyra-lens" filterUnits="userSpaceOnUse" x="0" y="0" color-interpolation-filters="sRGB"><feImage result="map" x="0" y="0" preserveAspectRatio="none"/>`
   +pass('r','1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0',1.022)+pass('g','0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0',1)+pass('b','0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0',.978)
   +`<feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/><feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/></filter></svg>`;
  svg=box.firstChild;document.body.append(svg);
  feImg=svg.querySelector('feImage');feDisp=[...svg.querySelectorAll('feDisplacementMap')];
}

/* ---------- Safari: WebGL ---------- */
function makeGL(){
  glc=document.createElement('canvas');glc.className='lg-lens';glc.setAttribute('aria-hidden','true');
  gl=glc.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)return;
  const sh=(type,code)=>{const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);return s};
  const pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision highp float;
uniform sampler2D img,map;uniform vec2 size,tsize,origin;uniform float k,amp;
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*k-gl_FragCoord.y)/k;
  vec2 d=(texture2D(map,p/size).rg-128./255.)*${S}.*amp;
  vec2 q=p+origin;
  gl_FragColor=vec4(texture2D(img,(q+d*1.022)/tsize).r,texture2D(img,(q+d)/tsize).g,texture2D(img,(q+d*.978)/tsize).b,1.);
}`));
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){gl=null;return}
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  uni={};for(const n of ['img','map','size','tsize','origin','k','amp'])uni[n]=gl.getUniformLocation(pr,n);
  gl.uniform1i(uni.img,0);gl.uniform1i(uni.map,1);
  tex=[0,1].map(i=>{
    const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
    for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    return t;
  });
  glc.addEventListener('webglcontextlost',()=>{gl=null;capture()});
  bar.prepend(glc);
}

/* ---------- şerit yakalama ---------- */
/* görseli CORS ile iste; izin yoksa asıl öğeyi kullan ve 2D yoluna geç */
function source(url,el){
  let u;try{u=new URL(url,location.href)}catch{return null}
  if(u.protocol==='data:'||u.origin===location.origin)return el||load(url,false);
  const c=load(url,true);
  if(c)return c;
  if(imgs.get('c'+url)?.failed){tainted=true;return el||load(url,false)}
  return null;
}
function load(url,cors){
  const id=(cors?'c':'n')+url;let i=imgs.get(id);
  if(!i){
    i=new Image();if(cors)i.crossOrigin='anonymous';
    i.onload=()=>later(30);i.onerror=()=>{i.failed=true;later(30)};
    i.src=url;imgs.set(id,i);
    if(imgs.size>160)imgs.delete(imgs.keys().next().value);
  }
  return i.complete&&i.naturalWidth?i:null;
}
function rounded(c,x,y,a,b,r){c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,a,b,Math.min(r,a/2,b/2));else c.rect(x,y,a,b)}
function fit(c,el,iw,ih,b,mode,pos){
  let a=b.width,z=b.height;
  if(mode==='cover'||mode==='contain'){const s=(mode==='cover'?Math.max:Math.min)(b.width/iw,b.height/ih);a=iw*s;z=ih*s}
  const p=(pos||'50% 50%').split(' ').map(v=>v.endsWith('%')?parseFloat(v)/100:.5);
  try{c.drawImage(el,b.left+(b.width-a)*p[0],b.top+(b.height-z)*(p[1]??.5),a,z)}catch{}
}
const hit=(b,a)=>b.width>0&&b.height>0&&b.right>a.l&&b.left<a.r&&b.bottom>a.t&&b.top<a.b;
function text(c,node,s,area){
  const rg=document.createRange();rg.selectNodeContents(node);
  if(!hit(rg.getBoundingClientRect(),area))return;
  c.font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  c.fillStyle=s.color;c.textBaseline='middle';c.textAlign='left';
  const re=/\S+/g;let m;
  while((m=re.exec(node.data))){
    rg.setStart(node,m.index);rg.setEnd(node,m.index+m[0].length);
    const b=rg.getBoundingClientRect();
    if(hit(b,area))c.fillText(s.textTransform==='uppercase'?m[0].toLocaleUpperCase('tr'):m[0],b.left,b.top+b.height/2,b.width);
  }
}
function walk(c,el,area,alpha){
  if(el===bar||/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|svg|IFRAME)$/i.test(el.tagName))return;
  const b=el.getBoundingClientRect(),root=el===document.body;
  if(!root&&b.height&&(b.bottom<area.t-600||b.top>area.b+600))return;
  const s=getComputedStyle(el);
  if(s.display==='none')return;
  /* başlık, bildirim, arka plan ışığı gibi sabit katmanlar sayfayla kaymaz; şeride alınmaz */
  if(s.position==='fixed'&&(s.pointerEvents==='none'||b.height<innerHeight/2))return;
  const a=alpha*parseFloat(s.opacity);
  if(a<.02)return;
  const inside=hit(b,area),rad=parseFloat(s.borderTopLeftRadius)||0,clips=s.overflowX!=='visible'&&!root&&el!==document.documentElement;
  if(clips&&!inside)return;
  const seen=s.visibility==='visible';
  c.save();c.globalAlpha=a;
  if(inside&&seen){
    if(s.backgroundColor!=='rgba(0, 0, 0, 0)'&&!root){c.fillStyle=s.backgroundColor;rounded(c,b.left,b.top,b.width,b.height,rad);c.fill()}
    const bg=/url\("?(.*?)"?\)/.exec(s.backgroundImage),tag=el.tagName;
    if(bg||tag==='IMG'||tag==='VIDEO'){
      c.save();rounded(c,b.left,b.top,b.width,b.height,rad);c.clip();
      if(bg){const i=source(bg[1]);if(i)fit(c,i,i.naturalWidth,i.naturalHeight,b,s.backgroundSize,s.backgroundPosition)}
      if(tag==='IMG'&&el.complete&&el.naturalWidth){const i=source(el.currentSrc||el.src,el);if(i)fit(c,i,i.naturalWidth,i.naturalHeight,b,s.objectFit,s.objectPosition)}
      if(tag==='VIDEO'&&el.readyState>1){const u=el.currentSrc;if(u&&!u.startsWith('blob:')&&new URL(u,location.href).origin!==location.origin)tainted=true;fit(c,el,el.videoWidth,el.videoHeight,b,s.objectFit,s.objectPosition)}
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
function capture(){
  clearTimeout(timer);timer=0;
  if(!on||live)return;
  const r=bar.getBoundingClientRect(),x=r.left+r.width/2-w/2,y=r.top+r.height/2-h/2;
  const area={l:x-PAD,t:y-PAD-EXT,r:x+w+PAD,b:y+h+PAD+EXT};
  if(!strip||tainted){strip=document.createElement('canvas');sctx=null}
  const tw=Math.round((w+PAD*2)*k),th=Math.round((h+PAD*2+EXT*2)*k);
  if(strip.width!==tw||strip.height!==th){strip.width=tw;strip.height=th}
  sctx=sctx||strip.getContext('2d');
  tainted=false;
  sctx.setTransform(k,0,0,k,0,0);
  const bg=getComputedStyle(document.body).backgroundColor;
  sctx.fillStyle=bg==='rgba(0, 0, 0, 0)'?'#0b0b0b':bg;
  sctx.fillRect(0,0,w+PAD*2,h+PAD*2+EXT*2);
  sctx.translate(-area.l,-area.t);
  capY=scrollY;lastCap=performance.now();
  walk(sctx,document.body,area,1);
  if(gl&&!tainted){
    try{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[0]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,strip)}
    catch{tainted=true}
  }
  ready=true;draw();
}
/* yakalama seyrek: değişiklikler birleştirilir */
function later(ms){if(!live&&on&&!timer)timer=setTimeout(capture,Math.max(ms,150-(performance.now()-lastCap)))}

/* ---------- çizim: yakalama yok, yalnızca kaydırma farkı ---------- */
function draw(){
  if(!ready||!on||live)return;
  const off=Math.max(-EXT,Math.min(EXT,scrollY-capY)),useGL=gl&&!tainted;
  if(glc)glc.style.display=useGL?'':'none';
  if(flat)flat.style.display=useGL?'none':'';
  if(useGL){
    gl.viewport(0,0,glc.width,glc.height);
    gl.uniform2f(uni.size,w,h);gl.uniform2f(uni.tsize,w+PAD*2,h+PAD*2+EXT*2);
    gl.uniform2f(uni.origin,PAD,PAD+EXT+off);gl.uniform1f(uni.k,k);gl.uniform1f(uni.amp,amp);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return;
  }
  if(!flat){flat=document.createElement('canvas');flat.className='lg-lens';flat.setAttribute('aria-hidden','true');bar.prepend(flat)}
  if(flat.width!==Math.round(w*k)){flat.width=Math.round(w*k);flat.height=Math.round(h*k);fctx=flat.getContext('2d');cells=null}
  if(!cells){cells=[];for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){const a=optic(x,y+2),b=optic(x+4,y+2),c=optic(x+2,y),d=optic(x+2,y+4);
    cells.push([x,y,x+a[0],x+4+b[0],y+c[1],y+4+d[1]])}}
  for(const [x,y,a,b,c,d] of cells)
    fctx.drawImage(strip,(Math.min(a,b)+PAD)*k,(Math.min(c,d)+PAD+EXT+off)*k,Math.max(.5,Math.abs(b-a))*k,Math.max(.5,Math.abs(d-c))*k,x*k,y*k,4*k+1,4*k+1);
}
let cells=null;

/* ---------- boyut, durum, dokunma ---------- */
function layout(){
  const off=document.documentElement.classList.contains('lite')||!bar.offsetWidth;
  on=!off;
  bar.classList.toggle('lens',on&&!live);bar.classList.toggle('svg',on&&live);
  if(off){ready=false;return}
  const nk=Math.min(devicePixelRatio||1,2),nkey=bar.offsetWidth+'x'+bar.offsetHeight+'x'+nk;
  if(nkey===key){later(0);return}
  key=nkey;w=bar.offsetWidth;h=bar.offsetHeight;k=nk;cells=null;
  const [url,map]=mapURL();
  if(live){
    const f=svg.querySelector('filter');
    for(const e of [f,feImg]){e.setAttribute('width',w);e.setAttribute('height',h)}
    feImg.setAttribute('href',url);
  }else{
    if(gl){
      glc.width=Math.round(w*k);glc.height=Math.round(h*k);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[1]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,map);
    }
    capture();
  }
}
/* dokunma ve sekme değişiminde kırılma kısa süre güçlenir; döngü yalnızca geçiş boyunca çalışır */
function tween(to,ms,back){
  if(calm()||!on)return;
  cancelAnimationFrame(frame);
  const from=amp,t0=performance.now();
  const step=now=>{
    const t=Math.min(1,Math.max(0,(now-t0)/ms)),e=1-Math.pow(1-t,3);
    amp=back?from+(to-from)*Math.sin(Math.PI*e):from+(to-from)*e;
    if(back&&t===1)amp=1;
    if(live)for(const d of feDisp)d.setAttribute('scale',S*d.dataset.a*amp);else draw();
    if(t<1)frame=requestAnimationFrame(step);
  };
  frame=requestAnimationFrame(step);
}

function start(){
  bar=document.getElementById('lg');
  if(!bar){
    const mo=new MutationObserver(()=>{if(document.getElementById('lg')){mo.disconnect();start()}});
    mo.observe(document.body,{childList:true,subtree:true});
    return;
  }
  live?makeSVG():makeGL();
  new ResizeObserver(layout).observe(bar);
  addEventListener('resize',layout);
  new MutationObserver(layout).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  if(!live){
    /* sayfa kaydırması: aynı karede tek GPU çizimi. Şerit biterse ya da iç liste kayarsa yeniden yakala */
    addEventListener('scroll',e=>{
      if(e.target===document){
        if(Math.abs(scrollY-capY)>EXT-60)capture();else draw();
        clearTimeout(timer);timer=setTimeout(capture,220);
      }else if(!bar.contains(e.target))later(0);
    },{capture:true,passive:true});
    for(const ev of ['load','transitionend','animationend'])addEventListener(ev,()=>later(80),{capture:true,passive:true});
    new MutationObserver(m=>{if(m.some(x=>!bar.contains(x.target)&&x.target!==document.documentElement))later(120)})
      .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','style','src','hidden','open']});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)later(0)});
    document.fonts?.ready.then(()=>later(0));
  }
  bar.addEventListener('pointerdown',()=>tween(1.22,220));
  for(const ev of ['pointerup','pointercancel'])bar.addEventListener(ev,()=>tween(1,380));
  new MutationObserver(m=>{if(m.some(x=>x.target.getAttribute('aria-current')))setTimeout(()=>tween(1.18,520,true),0)})
    .observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  layout();
}
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
})();
