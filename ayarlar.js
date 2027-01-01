/* VYRA: Ayarlar ekranı */
{const fmtB=window.fmtB=n=>n<1e3?n+' B':n<1e6?(n/1e3).toFixed(1)+' KB':n<1e9?(n/1e6).toFixed(1)+' MB':(n/1e9).toFixed(2)+' GB';
let mc={k:null,b:0,n:0,miss:0,at:0};
window.mediaStat=async force=>{const ids=(await req(store('meta').getAllKeys())).map(String).sort(),key=ids.join('|');if(!force&&key===mc.k)return mc;
const want=new Set(ids);let b=0,n=0;await new Promise((ok,no)=>{const c=store('files').openCursor();c.onsuccess=()=>{const r=c.result;if(!r)return ok();if(want.has(String(r.key))&&r.value&&typeof r.value.size==='number'){b+=r.value.size;n++}r.continue()};c.onerror=()=>no(c.error)});
return mc={k:key,b,n,miss:want.size-n,at:Date.now()}};
if(localStorage.vyraCalm==='1')document.documentElement.classList.add('calm');
if(localStorage.vyraSort)$('sort').value=localStorage.vyraSort;$('sort').addEventListener('change',()=>localStorage.vyraSort=$('sort').value);
const 
left=x=>x.dur?Math.max(1,Math.ceil((x.dur-x.pos)/60))+' dk kaldı':'',pc=x=>x.dur&&x.pos>5?Math.min(100,Math.round(x.pos/x.dur*100)):0,
ic=p=>`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${p}</svg>`,hap=()=>localStorage.vyraHap!=='0'&&navigator.vibrate?.(8);
home=async()=>{}; /* Ana Sayfa artık çevrimiçi katalogdan (bkz. VYRA katalog modülü); yerel kütüphaneden beslenmez */
const SP=[[.75,'0.75x'],[1,'Normal'],[1.25,'1.25x'],[1.5,'1.5x'],[2,'2x']];
/* Atatürk arka planı: dalgalanan Türk bayrağı, portre, kızıl ışık, sis ve 1881–1938 sonsuzluğu — ayarların arkasında sabit durur */
let ataKatmanEl=null;
function ataKatman(){
 if(ataKatmanEl)return ataKatmanEl;
 const w=el('div','ata-arka');w.setAttribute('role','img');w.setAttribute('aria-label','1881 – 1938 · Mustafa Kemal Atatürk anısına');
 const ust=el('div','ata-ust'),cv=document.createElement('canvas');
 const foto=el('img','ata-foto');foto.alt='';foto.decoding='async';foto.src='assets/ata.webp';
 ust.append(cv,el('div','ata-kizil'),el('div','ata-karart'),el('div','ata-sis'),foto);
 const yil=el('div','ata-yil');yil.innerHTML='1881<br>193<span class="sonsuz"><canvas></canvas></span>';
 w.append(ust,yil);ataKatmanEl=w;
 const kaydi=()=>w.classList.toggle('kaydi',(window.scrollY||document.documentElement.scrollTop||0)>24);
 addEventListener('scroll',kaydi,{passive:true});kaydi();
 const yavas=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const durgun=()=>document.documentElement.classList.contains('lite')||document.documentElement.classList.contains('calm');
 const gorunur=()=>w.isConnected&&w.getClientRects().length>0;
 cv.style.background='linear-gradient(90deg,#b80712,#5c0309 50%,#141114 80%)';
 const gl=cv.getContext('webgl',{alpha:false});
 if(gl){
  cv.width=1200;cv.height=312;gl.viewport(0,0,1200,312);
  /* düz bayrak dokusu */
  const f=document.createElement('canvas');f.width=1024;f.height=266;const g=f.getContext('2d');
  g.fillStyle='#c4000f';g.fillRect(0,0,1024,266);
  const daire=(x,y,r,k)=>{g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  daire(350,133,88,'#e9dcdc');daire(372,133,70,'#c4000f');
  g.fillStyle='#e9dcdc';g.beginPath();
  for(let i=0;i<10;i++){const r=i%2?17:44,a=Math.PI+i*Math.PI/5;g.lineTo(478+r*Math.cos(a),133+r*Math.sin(a))}
  g.fill();
  const vs='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const fs=`precision highp float;varying vec2 v;uniform sampler2D tx;uniform float T;
float r(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p,float t){
 return .50*sin(p.x*4.2+p.y*2.4-t*3.4)
  +.24*sin(p.x*7.9-p.y*3.6-t*4.9+2.*n(p*1.5))
  +.55*(n(vec2(p.x*3.-t*2.,p.y*3.5+p.x*1.7))-.5)
  +.14*(n(vec2(p.x*9.-t*4.5,p.y*11.-p.x*4.))-.5);}
vec3 kumas(vec2 uv,float t){
 vec2 p=vec2(uv.x*3.85,uv.y);float a=.4+.6*smoothstep(0.,.5,uv.x),e=.012;
 float h=H(p,t);
 vec2 d=vec2(H(p+vec2(e,0.),t)-h,H(p+vec2(0.,e),t)-h)/e;
 vec2 q=uv+vec2(d.x*.004,d.y*.012+h*.05)*a;
 vec3 renk=texture2D(tx,clamp(q,0.,1.)).rgb;
 vec3 N=normalize(vec3(-d*.2*a,1.)),L=normalize(vec3(-.55,-.35,.75));
 float isik=max(dot(N,L),0.);
 float parla=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),24.);
 return renk*(.18+1.08*isik)+vec3(.9,.35,.35)*parla*.32;}
void main(){
 vec3 k=kumas(v,T)*.6+kumas(v,T-.035)*.25+kumas(v,T-.07)*.15;
 float s=n(vec2(v.x*4.-T*.35,v.y*2.+T*.08))*.65+n(vec2(v.x*9.-T*.7,v.y*5.))*.35;
 k=mix(k,vec3(.62,.55,.57),smoothstep(.4,.95,s)*(.12+.22*v.y));
 k=mix(k,vec3(.08,.067,.078),smoothstep(.46,.82,v.x));
 gl_FragColor=vec4(k,1.);}`;
  const pr=gl.createProgram();
  for(const[tip,kod]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(tip);gl.shaderSource(s,kod);gl.compileShader(s);gl.attachShader(pr,s)}
  gl.linkProgram(pr);
  if(gl.getProgramParameter(pr,gl.LINK_STATUS)){
   gl.useProgram(pr);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,f);
   for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   const T=gl.getUniformLocation(pr,'T');
   const ciz=ms=>{gl.uniform1f(T,ms*.00065%600);gl.drawArrays(gl.TRIANGLES,0,3)};
   if(yavas)ciz(1000);
   else{let durdu=false;(function don(ms){if(gorunur()){if(durgun()){if(!durdu){ciz(1000);durdu=true}}else{durdu=false;ciz(ms)}}requestAnimationFrame(don)})(0)}
  }
 }
 /* sonsuzluk: şeklin kendisinden saçılan ışık perdeleri */
 const sc=yil.querySelector('.sonsuz canvas'),sx=sc.getContext('2d');
 sc.width=360;sc.height=270;
 const yol=new Path2D('M15 9C12 4 10 3 7.5 3C4 3 2 6 2 9S4 15 7.5 15C10 15 12 14 15 9C18 4 20 3 22.5 3C26 3 28 6 28 9S26 15 22.5 15C20 15 18 14 15 9Z');
 const isik=ms=>{
  const t=ms/1000;
  sx.setTransform(1,0,0,1,0,0);sx.clearRect(0,0,360,270);
  sx.globalCompositeOperation='lighter';sx.lineCap='round';
  for(let k=1;k<=22;k++){
   const o=2.4*(1+k*.075);
   sx.setTransform(o,0,0,o*(1+k*.018),180+Math.sin(t*.5+k*.28)*k*.35-15*o,135-k*1.3-9*o*(1+k*.018));
   const g=sx.createLinearGradient(0,0,30,0);
   for(let i=0;i<=12;i++){
    const v=Math.pow(.5+.5*Math.sin(i*1.9+t*.7+k*.09)*Math.sin(i*.8-t*.43),2);
    g.addColorStop(i/12,`rgba(255,${222+i%3*12},${150+i%4*22},${v})`);
   }
   sx.strokeStyle=g;sx.lineWidth=1.3;sx.globalAlpha=.2*Math.pow(1-k/23,1.4);sx.stroke(yol);
  }
  sx.setTransform(2.4,0,0,2.4,144,113.4);
  sx.globalAlpha=1;sx.shadowColor='#ffdf8a';sx.shadowBlur=16;sx.strokeStyle='#fff8e4';sx.lineWidth=2.6;sx.stroke(yol);
  sx.shadowBlur=0;
 };
 if(yavas)isik(3000);
 else{let durdu=false;(function don(ms){if(gorunur()){if(durgun()){if(!durdu){isik(3000);durdu=true}}else{durdu=false;isik(ms)}}requestAnimationFrame(don)})(0)}
 return w;
}
function settingsUI(){const S=$('settings');S.textContent='';S.className='st';const ab=el('p');ab.id='about';ab.hidden=true;
S.append(ataKatman());
S.append(el('h2','','Ayarlar'),ab);{const pb=$('profileBtn'),card=el('button','pcard'),av=el('span','pav'),tx=el('span','ptx'),m=window.vyraMembership;av.innerHTML=pb?pb.innerHTML:'';const pn=(()=>{try{return String(JSON.parse(localStorage.getItem('vyra-profile')||'{}').profileName||'').trim()}catch{return''}})();const lbl=(pb?.getAttribute('aria-label')||'').replace(/ profili$| menüsü$/,'');const un=m?.type==='unlimited',leg=m?.type==='legacy',exp=m?.expiresAt&&window.expiryForSettings?window.expiryForSettings(m.expiresAt):0,leftTxt=exp?Math.max(0,Math.ceil((exp-Date.now())/864e5))+' gün kaldı':'Süresiz erişim';const badge=el('span','pbadge'+(un?' un':leg?' leg':''));badge.append(el('i','',un?'∞':leg?'★':'◷'),el('span','',un?'Sınırsız üyelik':leg?'Mevcut üyelik':m?'30 günlük üyelik':'Profili düzenle'));tx.append(el('b','',lbl&&lbl!=='Profil'?lbl:(pn||lbl||'Profil')),badge,el('small','',m?(un?'Tüm içerikler · Telefon + bilgisayar · '+leftTxt:leg?'Tüm içerikler · Telefon + bilgisayar':'Erişim · '+leftTxt):'Profil adı, fotoğraf ve izleme geçmişi'));card.type='button';card.append(av,tx);card.onclick=()=>window.vyraOpenProfile?.();S.append(card)}
const G=(t,...rows)=>{const l=el('div','sl');l.append(...rows);S.append(el('h4','sg',t),l)};
const R=(t,d,right,f,c='')=>{if(!f){c+=' info';f=()=>{const sh=open_();sh.append(el('h2','vyra-sheet__title',t),el('p','vyra-sheet__body',[d,right?.textContent].filter(Boolean).join(' · ')||'Bu bilgi kartı; değiştirilecek bir ayar yok.'),vyraSheetActions(vyraSheetButton('Tamam',()=>sh.close(),'primary')))}}const r=el(f?'button':'div','sr '+c),x=el('div','tx');const name=el('b','',t);x.append(name);r.append(x);if(right)r.append(right);if(f)r.onclick=f;if(d){const q=el('span','hq','?'),tip=e=>{e.preventDefault();e.stopPropagation();help(r,q,t,d)};q.setAttribute('role','button');q.tabIndex=0;q.setAttribute('aria-label',t+' nedir?');q.setAttribute('aria-expanded','false');q.onclick=tip;q.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')tip(e)};name.append(q);if(c.includes('info'))r.onclick=tip}return r};
const SC=(()=>{const D=n=>`style="animation-delay:${n}s"`,N=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),
R=(x,y,w,h,c='g',r=8,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}" ${e}/>`,
C=(x,y,r,c='w',e='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${c}" ${e}/>`,
P=(d,c='s',e='')=>`<path d="${d}" class="${c}" ${e}/>`,
T=(x,y,t,c='t',e='')=>`<text x="${x}" y="${y}" class="${c}" ${e}>${t}</text>`,
G=(c,b,e='')=>`<g class="${c}" ${e}>${b}</g>`,
H=()=>C(150,55,54,'halo'),
scr=()=>R(58,6,184,98,'scr',18),
poster=(x,y=22,w=44,h=66)=>R(x,y,w,h,'po',10)+C(x+w-13,y+13,6,'r')+P(`M${x+6} ${y+h-12}l11-14 9 10 6-7 12 11z`,'d'),
play=(x,y,r=18)=>G('beat',C(x,y,r,'gl')+P(`M${x-r*.3} ${y-r*.45}l${r*.75} ${r*.45}-${r*.75} ${r*.45}z`,'w'));
return{
update:H()+G('spin',P('M124 33a38 38 0 0 1 62 6M176 77a38 38 0 0 1-62-6','s th')+P('M180 22v17h-17M120 88V71h17','s th'))+C(150,55,17,'gl')+C(150,55,6,'r'),
ok:H()+G('ring',C(150,55,40,'s ring'))+G('ok',C(150,55,24,'gr')+P('M139 56l8 8 15-17','s check draw','pathLength="1"')),
motion:H()+N(4,i=>G('rise',poster(47+i*54),D(i*.18))),
trailer:H()+scr()+P('M72 88l40-46 28 32 18-19 66 33z','d')+R(86,86,128,4,'line',2)+R(86,86,128,4,'acc grow',2)+play(150,52,20)+T(226,22,'sessiz','t sm'),
tilt:H()+G('tilt',poster(124,18,52,74)+R(126,20,16,70,'shine',6))+G('finger',C(186,84,11,'gl')+C(186,84,5,'w')),
snow:H()+scr()+N(18,i=>G('fall',C(70+(i*37)%166,12,1.2+i%3*.7,'w'),D(-(i*.31))))+P('M70 92q40-16 80-4t80-6v8q0 12-12 12H82q-12 0-12-12z','w soft'),
optimize:H()+P('M98 88a52 52 0 0 1 104 0','s track')+P('M98 88a52 52 0 0 1 104 0','s acc draw','pathLength="1"')+G('needle',P('M150 88V46','s th'))+C(150,88,8,'w')+C(150,88,4,'r'),
perf:H()+G('full',R(82,32,136,46,'gl',18)+C(108,55,11,'r')+T(162,60,'Tam'))+G('lite',R(82,32,136,46,'g',18)+C(108,55,11,'w')+T(162,60,'Hafif')),
haptic:H()+G('buzz',R(128,14,44,82,'po',12)+R(142,20,16,4,'d',2)+C(150,58,12,'gl')+C(150,58,5,'w'))+G('wave',P('M114 40q-10 15 0 30M186 40q10 15 0 30','s'))+G('wave',P('M100 30q-18 25 0 50M200 30q18 25 0 50','s'),D(.25)),
next:H()+G('out',R(56,24,104,62,'po',12)+T(108,60,'Bölüm 3','t sm'))+G('in',R(164,24,104,62,'scr',12)+T(216,60,'Bölüm 4','t sm')+P('M206 68l14 7-14 7z','w'))+R(84,94,132,4,'line',2)+R(84,94,132,4,'acc grow',2),
skip:H()+scr()+R(80,86,140,4,'line',2)+G('jump',C(112,88,7,'w'))+G('pop',C(186,44,24,'gl')+T(186,49,'+10 sn','t sm'))+P('M132 30l16 11-16 11zM149 30l16 11-16 11z','w soft'),
intro:H()+scr()+G('logo',P('M126 34l24 44 24-44h-13l-11 21-11-21z','r'))+R(78,56,144,2,'w beam',1),
wave:H()+N(17,i=>G('eq',R(83+i*8,27,4,56,i%4?'w':'r',2),D(-(i*.17%.9)))),
subs:H()+scr()+P('M68 88l44-46 32 32 22-20 58 34z','d')+G('w1',R(92,72,44,17,'sub',6)+T(114,84,'Her','t sm'))+G('w2',R(138,72,34,17,'sub',6)+T(155,84,'şey','t sm'))+G('w3',R(174,72,34,17,'sub',6)+T(191,84,'yolda','t sm')),
audio:H()+R(78,34,144,40,'g',20)+G('pick',R(84,38,66,32,'r',16))+T(117,58,'TR','t pa')+T(183,58,'EN','t pb')+P('M96 90q9-10 18 0t18 0 18 0 18 0 18 0 18 0','s acc flow'),
history:H()+N(3,i=>G('fly',R(76,16+i*28,148,23,'gl',8)+R(84,21+i*28,20,13,i?'po':'r',4)+R(112,25+i*28,74,5,'w soft',2),D(i*.16)))+G('ok',C(158,60,19,'gr')+P('M149 60l6 7 12-13','s check draw','pathLength="1"'))+G('ring',C(158,60,31,'s ring')),
space:H()+C(150,55,34,'s track')+C(150,55,34,'s acc arc','pathLength="1" transform="rotate(-90 150 55)"')+T(150,60,'boş alan','t sm'),
keep:H()+G('beat',P('M150 14l34 12v26c0 23-15 38-34 46-19-8-34-23-34-46V26z','po')+R(136,50,28,22,'g',7)+P('M142 50v-7a8 8 0 0 1 16 0v7','s lock'))+G('bounce',T(84,42,'✕','t x'))+G('bounce',T(216,74,'✕','t x'),D(.5)),
covers:H()+N(3,i=>R(78+i*50,12,46,68,'gl',10)+G('fade',poster(78+i*50,12)+P(`M${97+i*50} 92l10 5-10 5z`,'w'),D(i*.2)))}})();
/* Otomatik seçilince: logo + ince çubuk. Çubuk dolarken kare hızı gerçekten ölçülür. */
function optimizeScreen(onCancel,onDone){
 const d=document.createElement('dialog'),mk=(t,css,x)=>{const n=document.createElement(t);n.style.cssText=css;if(x)n.textContent=x;return n};
 d.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;background:transparent;color:#fff;overflow:hidden';
 const box=mk('div','position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(320px,84vw);display:flex;flex-direction:column;align-items:center;gap:24px;padding:30px 22px 26px;box-sizing:border-box;border:1px solid rgb(255 255 255/.14);border-radius:28px;background:linear-gradient(170deg,#1b1e2b,#0b0c12);box-shadow:0 30px 70px -30px #000,inset 0 1px 0 rgb(255 255 255/.18)');
 const img=mk('img','width:76px;height:76px;object-fit:contain;filter:drop-shadow(0 8px 18px rgb(0 0 0/.6))');img.src=window.VYRA_CROC||'assets/ba07b6960e.png';img.alt='VYRA';
 const track=mk('div','width:180px;height:4px;border-radius:4px;background:#2c2c2e;overflow:hidden');
 const bar=mk('div','height:100%;background:#fff;transform:scaleX(0);transform-origin:left;transition:transform 2.2s cubic-bezier(.4,0,.2,1)');track.append(bar);
 const text=mk('p','margin:0;font-size:14px;color:#8e8e93;text-align:center;padding:0 24px','Cihazın için ayarlanıyor');text.setAttribute('role','status');
 const no=mk('button','position:absolute;bottom:calc(28px + env(safe-area-inset-bottom,0px));background:none;border:0;color:#8e8e93;font-size:15px;padding:10px 20px','Vazgeç');no.type='button';
 box.append(img,track,text,no);d.append(box);document.body.append(d);d.showModal();try{if(!actCalm()){d.animate([{opacity:0},{opacity:1}],{duration:220,easing:'ease-out'});box.animate([{opacity:0,transform:'translate(-50%,-46%) scale(.92)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})}}catch{}
 let off=false;const close=()=>{off=true;d.close();d.remove()};
 const cancel=()=>{close();onCancel()};no.onclick=cancel;d.oncancel=e=>{e.preventDefault();cancel()};
 requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.transform='scaleX(1)'));
 let n=0,t0=0,fps=0;const f=t=>{if(off)return;t0||=t;n++;if(t-t0<1500)requestAnimationFrame(f);else fps=Math.round((n-1)*1000/(t-t0))};requestAnimationFrame(f);
 setTimeout(()=>{if(off)return;
  if(fps){const lite=fps<48||(navigator.deviceMemory||8)<=4||!!navigator.connection?.saveData;localStorage.vyraPerfAuto=lite?'lite':'full';window.vyraApplyPerf?.()}
  track.style.visibility='hidden';no.hidden=true;text.textContent=fps?'Tamamlandı':'Ölçülemedi, önceki sonuç kullanılıyor';text.style.color='#fff';
  setTimeout(()=>{if(off)return;close();onDone()},900)},2400);
}
/* ---- Satır içi işlem kartı: satırın altında açılır, işin her adımını animasyonla gösterir ---- */
const actCalm=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const actIcoDefs='<defs><linearGradient id="vsR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d5a"/><stop offset="1" stop-color="#c40812"/></linearGradient><linearGradient id="vsW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c3c8d6"/></linearGradient><linearGradient id="vsG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient><linearGradient id="vsS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#222940"/><stop offset="1" stop-color="#0b0d14"/></linearGradient><linearGradient id="vsGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff08c"/><stop offset="1" stop-color="#14a54b"/></linearGradient><linearGradient id="vsB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fb0ff"/><stop offset="1" stop-color="#3f63ff"/></linearGradient><radialGradient id="vsHalo"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
const actSVG=()=>`<svg viewBox="0 0 300 110" data-phase="check">${actIcoDefs}
 <circle cx="150" cy="55" r="54" class="halo"/>
 <g data-ph="check"><circle cx="150" cy="55" r="27" class="gl"/><path class="s th" d="M123 55h54M150 28c10 8 10 46 0 54M150 28c-10 8-10 46 0 54"/><path class="s acc pulse" d="M185 39a27 27 0 0 1 0 32"/><path class="s acc pulse" d="M197 30a42 42 0 0 1 0 50" style="animation-delay:.45s"/><g class="orb"><circle cx="150" cy="22" r="4.5" class="bl"/></g></g>
 <g data-ph="new"><circle cx="150" cy="55" r="31" class="gl"/><g class="bob"><path class="s th" d="M150 75V40M134 54l16-16 16 16"/></g><path class="s sm spark" d="M104 32l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path class="s sm spark s2" d="M200 68l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/></g>
 <g data-ph="dl"><circle cx="150" cy="45" r="24" class="gl"/><g class="bob"><path class="s th" d="M150 27v34M136 49l14 14 14-14"/></g><rect x="64" y="86" width="172" height="6" rx="3" class="line"/><rect x="64" y="86" width="172" height="6" rx="3" class="acc dlbar"/></g>
 <g data-ph="done"><circle cx="106" cy="55" r="24" class="gr"/><path class="s check draw" d="M93 56l9 9 17-19" pathLength="1"/><g class="crochalo"><circle cx="216" cy="55" r="36" class="gl"/></g><g class="crocg"><image href="${window.VYRA_CROC||''}" x="186" y="25" width="60" height="60" preserveAspectRatio="xMidYMid meet"/></g></g>
 <g data-ph="err"><circle cx="150" cy="55" r="28" class="gl"/><path class="s th" d="M126 48a34 34 0 0 1 48 0M135 61a21 21 0 0 1 30 0"/><circle cx="150" cy="72" r="4.5" class="w"/><path class="s th red" d="M122 26l56 58"/></g>
 <g data-ph="measure"><path class="s track" d="M98 84a52 52 0 0 1 104 0"/><path class="s acc draw" d="M98 84a52 52 0 0 1 104 0" pathLength="1"/><g class="needle2"><path class="s th" d="M150 84V44"/></g><circle cx="150" cy="84" r="8" class="w"/><circle cx="150" cy="84" r="3.5" class="r"/></g>
</svg>`;
function actClose(r){const c=r&&r._act;if(!c)return;r._act=null;const rm=()=>c.remove();if(!actCalm()&&c.animate){const h=c.getBoundingClientRect().height;const a=c.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:220,easing:'cubic-bezier(.4,0,1,1)'});a.onfinish=a.oncancel=rm;setTimeout(rm,300)}else rm();r.classList.remove('busy');r.removeAttribute('aria-busy')}
function actCard(r,phase,t,d){for(const o of S.querySelectorAll('.hcard.act')){const p=o.previousElementSibling;if(p&&p._act===o){p._act=null;p.classList.remove('busy');p.removeAttribute('aria-busy')}o.remove()}
 for(const o of r.parentNode.querySelectorAll('.hcard:not(.act)'))o.remove();for(const o of r.parentNode.querySelectorAll('.hq'))o.setAttribute('aria-expanded','false');
 const c=el('div','hcard act');c.dataset.phase=phase;const stage=el('div','stage');stage.setAttribute('aria-hidden','true');stage.innerHTML=actSVG();const svg=stage.querySelector('svg');svg.dataset.phase=phase;
 const body=el('div','actbody'),b=el('b','actt',t),sm=el('small','acts',d||''),bt=el('div','actbtns');body.append(b,sm,bt);
 c.append(stage,body);r.after(c);r._act=c;r.classList.add('busy');r.setAttribute('aria-busy','true');
 if(!actCalm()&&c.animate){c.animate([{height:'0px',opacity:0,transform:'translateY(-6px)'},{height:c.scrollHeight+'px',opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})}
 return {c,b,sm,bt,svg}}
function actSet(a,phase,t,d){a.svg.dataset.phase=phase;a.c.dataset.phase=phase;if(t)a.b.textContent=t;if(d!==undefined)a.sm.textContent=d;
 if(!actCalm()&&a.svg.animate)a.svg.animate([{opacity:.35,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'})}
const actBtn=(label,fn,cls)=>{const x=el('button','actb'+(cls?' '+cls:''),label);x.type='button';x.onclick=fn;return x};
function actUpdate(){const r=this;if(r._act){actClose(r);return}
 const a=actCard(r,'check','Kontrol ediliyor…','Sürüme bakılıyor');
 const go=async()=>{actSet(a,'dl','İndiriliyor…','Yeni sürüm alınıyor · %8');a.bt.replaceChildren();let n=8;const tm=setInterval(()=>{n=Math.min(96,n+Math.ceil((97-n)*.16));if(a.c.isConnected)a.sm.textContent='Yeni sürüm alınıyor · %'+n},240);
  let ok=false;try{ok=await window.vyraApplyUpdate?.()}catch{ok=false}clearInterval(tm);
  if(ok===false&&a.c.isConnected){actSet(a,'err','Bağlantı yok','İndirilemedi. İnternetini kontrol edip tekrar dene.');a.bt.replaceChildren(actBtn('Tekrar dene',go,'ghost'),actBtn('Kapat',()=>actClose(r),'ghost'))}};
 const show=u=>{if(!a.c.isConnected)return;
  if(!u||u.state==='unknown'){actSet(a,'err','Kontrol edilemedi','İnternetini kontrol edip yeniden dene.');a.bt.replaceChildren(actBtn('Tekrar dene',()=>{actClose(r);r.click()},'ghost'),actBtn('Kapat',()=>actClose(r),'ghost'));return}
  if(u.state==='new'){actSet(a,'new','Yeni sürüm hazır'+(u.remote?.build?' · sürüm '+u.remote.build:''),'İndirip yeniden başlatmak için Güncelle’ye dokun.');a.bt.replaceChildren(actBtn('Güncelle',go,'pri'),actBtn('Sonra',()=>actClose(r),'ghost'));return}
  actSet(a,'done','Uygulaman güncel','Sürüm '+(window.VYRA_BUILD||'?')+' · Yeni sürüm yok.');a.bt.replaceChildren(actBtn('Yine de yenile',go,'ghost'),actBtn('Kapat',()=>actClose(r),'ghost'))};
 Promise.resolve().then(()=>window.vyraCheckUpdate?.()).then(show).catch(()=>show(null))}
function actOptimize(){const r=this;if(r._act){actClose(r);return}
 const a=actCard(r,'measure','Cihazın ölçülüyor…','Ekrana dokunma. Bu bir saniye sürer.');
 const fps=new Promise(ok=>{let n=0,t0=0;const done=v=>{clearTimeout(to);ok(v)},to=setTimeout(()=>ok(0),3000);const f=t=>{t0||=t;n++;t-t0<1200?requestAnimationFrame(f):done(Math.round((n-1)*1000/(t-t0)))};requestAnimationFrame(f)});
 fps.then(v=>{if(!a.c.isConnected)return;
  if(!v){actSet(a,'err','Ölçülemedi','Uygulama ekrandayken yeniden dene.');a.bt.replaceChildren(actBtn('Tekrar dene',()=>{actClose(r);actOptimize.call(r)},'ghost'),actBtn('Kapat',()=>actClose(r),'ghost'));return}
  const why=[];if(v<48)why.push('akıcılık düşük');if((navigator.deviceMemory||8)<=4)why.push('bellek sınırlı');if(navigator.connection?.saveData)why.push('veri tasarrufu açık');
  const lite=why.length>0;localStorage.vyraPerfAuto=lite?'lite':'full';localStorage.vyraPerf='auto';window.vyraApplyPerf?.();
  actSet(a,'done',lite?'Hafif mod uygulandı':'Tam mod uygulandı',v+' kare/sn · '+(lite?'Sebep: '+why.join(', ')+'.':'Cihazın tüm efektleri rahat kaldırıyor.'));
  a.bt.replaceChildren(actBtn('Tamam',()=>{actClose(r);settingsUI()},'pri'))})}
const HELP={'Güncellemeleri kontrol et':['Yeni sürüm var mı bakar.','update'],'Animasyonlar':['Geçiş ve hareketleri açar, kapatır.','motion'],'Fragmanı otomatik oynat':['Detayda fragman sessiz başlar.','trailer'],'3D poster':['Poster parmağınla eğilir.','tilt'],'Yılbaşı teması':['Kar ve ışıltı ekler.','snow'],'Akıllı optimizasyon':['Cihazını ölçüp uygun modu seçer.','optimize'],'Performans modu':['Hafif mod ağır efektleri kapatır.','perf'],'Haptik geri bildirim':['Dokununca hafif titreşir.','haptic'],'Otomatik sonraki bölüm':['Bölüm bitince sıradaki başlar.','next'],'Atlama süresi':['İleri geri sarma adımı.','skip'],'VYRA açılış animasyonu':['Video başlarken logo girer.','intro'],'Açılış sesi':['İntronun sesi.','wave'],'Varsayılan altyazı':['Seçtiğin dil hatırlanır.','subs'],'Ses tercihi':['Seçtiğin ses dili hatırlanır.','audio'],'İzleme geçmişini temizle':['Geçmişi siler, geri alınamaz.','history'],'Kalan alan':['VYRA için kalan boş kota.','space'],'Kütüphanedeki medya':['Videolarının kapladığı yer.','space'],'Tarayıcı depolaması':['Kullanılan ve toplam alan.','space'],'Kalıcı depolama':['Videoların kendiliğinden silinmesini önler.','keep'],'Kapak görsellerini temizle':['Sadece kapaklar silinir, videolar kalır.','covers']};
function help(r,q,t,d){const old=r.nextElementSibling;if(old&&old.classList.contains('hcard')&&!old.classList.contains('act')){old.remove();q.setAttribute('aria-expanded','false');return}for(const o of r.parentNode.querySelectorAll('.hcard')){const pv=o.previousElementSibling;if(pv&&pv._act===o){pv._act=null;pv.classList.remove('busy');pv.removeAttribute('aria-busy')}o.remove()}for(const o of r.parentNode.querySelectorAll('.hq'))o.setAttribute('aria-expanded','false');const h=HELP[t],c=el('div','hcard');if(h){const stage=el('div','stage');stage.setAttribute('aria-hidden','true');stage.innerHTML='<svg viewBox="0 0 300 110"><defs><linearGradient id="vsR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d5a"/><stop offset="1" stop-color="#c40812"/></linearGradient><linearGradient id="vsW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c3c8d6"/></linearGradient><linearGradient id="vsG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient><linearGradient id="vsD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a425c"/><stop offset="1" stop-color="#11141e"/></linearGradient><linearGradient id="vsS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#222940"/><stop offset="1" stop-color="#0b0d14"/></linearGradient><linearGradient id="vsB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fb0ff"/><stop offset="1" stop-color="#3f63ff"/></linearGradient><linearGradient id="vsGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff08c"/><stop offset="1" stop-color="#14a54b"/></linearGradient><radialGradient id="vsHalo"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'+SC[h[1]]+'</svg>';c.append(stage)}c.append(el('p','',h?h[0]:d));r.after(c);q.setAttribute('aria-expanded','true')}
const member=window.vyraMembership;if(member){const exp=member.expiresAt?expiryForSettings(member.expiresAt):0,act=member.activatedAt?expiryForSettings(member.activatedAt):0,uni=member.type==='unlimited',leg=member.type==='legacy',remaining=exp?Math.max(0,Math.ceil((exp-Date.now())/86400000))+' gün':'Süresiz',code=member.code||localStorage.vcode||'',mask=code?code.replace(/(VYRA-\w{4})-\w{4}/,'$1-••••'):'—';
G('Ayrıcalığın',R('Üyelik türü',uni?'Sınırsız üyelik: süre sınırı olmadan tüm içerikler açık.':leg?'Mevcut üyeliğin bu cihaza tanımlı.':'30 günlük üyelik: tüm içerikler 30 gün açık.',uni&&window.vyraUE?window.vyraUE():el('span','vl',uni?'SINIRSIZ':leg?'AKTİF':'30 GÜN')),R('Durum','Kodun açık ve bu cihaza bağlı.',el('span','vl vr-on','● Aktif')),R('Erişim','Uygulamadaki tüm film ve diziler üyelik türüne göre açılır.',el('span','vl','Tüm içerikler')),R('Cihazlar','Aynı kodla telefon ve bilgisayarda giriş yapabilirsin.',el('span','vl','Telefon + bilgisayar')),R('Başlangıç tarihi','Üyeliğin bu cihazda etkinleştirildiği tarih.',el('span','vl',act?new Date(act).toLocaleDateString('tr-TR'):'—')),R('Bitiş tarihi','Süre bitince erişim durur; yönetici süreyi uzatabilir.',el('span','vl',exp?new Date(exp).toLocaleDateString('tr-TR'):'Süresiz')),R('Kalan süre','Üyeliğinin bitmesine kalan gün.',el('span','vl',remaining)),R('Üyelik kodu','Yalnızca bu cihazda görünür. Kimseyle paylaşma.',el('span','vl',mask)))};
const tog=(t,d,get,set)=>{const w=el('span','sw'+(get()?' on':'')),r=R(t,d,w,()=>{const v2=!get();set(v2);w.classList.toggle('on',v2);r.setAttribute('aria-checked',v2);hap()});r.setAttribute('role','switch');r.setAttribute('aria-checked',get());return r};
const ch=(t,d,opts,get,set)=>{const cur=opts.find(o=>o[0]===get());return R(t,d,el('span','vl',cur?cur[1]:'—'),()=>{const sh=open_(),a=vyraSheetActions();sh.append(el('h2','vyra-sheet__title',t));for(const[val,n]of opts)a.append(vyraSheetButton(n,()=>{set(val);hap();sh.close();settingsUI()},val===get()?'primary':'secondary'));a.append(vyraSheetButton('Vazgeç',()=>sh.close(),'tertiary'));sh.append(a)})};
const P=k=>()=>pref[k],K=k=>val=>keep(k,val),L=(k,d)=>()=>(localStorage[k]??d),LS=k=>val=>{localStorage[k]=val};
G('Deneyim',R('Güncellemeleri kontrol et','VYRA’nın en yeni deneyimine tek dokunuşla ulaş.',el('span','vl','Kontrol et'),actUpdate),
tog('Animasyonlar','Akıcı geçişler ve canlı hareketler.',()=>localStorage.vyraCalm!=='1',on=>{localStorage.vyraCalm=on?'0':'1';document.documentElement.classList.toggle('calm',!on)}),tog('Fragmanı otomatik oynat','Detay sayfasında sessiz fragman. Kapalıyken Fragman düğmesiyle açılır.',()=>localStorage.vyraTrailer!=='0',on=>localStorage.vyraTrailer=on?'1':'0'),tog('3D poster','Detay sayfasında giriş hareketi ve parmakla eğme.',()=>localStorage.vyra3d!=='0',on=>localStorage.vyra3d=on?'1':'0'),tog('Yılbaşı teması','Yılın son günlerine özel kar ve ışıltı. 15 Aralık – 6 Ocak.',()=>localStorage.vyraXmas!=='0',on=>{localStorage.vyraXmas=on?'':'0'}),
R('Akıllı optimizasyon','Cihazını ölçer ve en uygun modu kendisi uygular.',el('span','vl','Çalıştır'),actOptimize),ch('Performans modu','Cihazın zorlanıyorsa Hafif seç: cam efektleri ve ağır animasyonlar kapanır. Şu an: '+(window.vyraPerf&&window.vyraPerf.lite?'Hafif':'Tam'),[['auto','Otomatik'],['lite','Hafif'],['full','Tam']],L('vyraPerf','auto'),val=>{const prev=localStorage.vyraPerf||'auto';localStorage.vyraPerf=val;window.vyraApplyPerf&&window.vyraApplyPerf();
if(val==='auto'&&prev!=='auto')optimizeScreen(()=>{localStorage.vyraPerf=prev;window.vyraApplyPerf?.();settingsUI()},()=>settingsUI())}),tog('Haptik geri bildirim','Dokunuşlarda hafif titreşim. iPhone için iOS 17.4 ve üzeri gerekir.',()=>localStorage.vyraHap!=='0',on=>localStorage.vyraHap=on?'1':'0'));
G('Sinema',ch('Varsayılan oynatma hızı','',SP,P('speed'),K('speed')),tog('Otomatik sonraki bölüm','Hikâye hiç bölünmesin; sıradaki bölüm kendiliğinden başlasın.',P('auto'),K('auto')),
ch('Sonraki bölüm geri sayımı','',[5,10,15,20].map(n=>[n,n+' sn']),P('count'),K('count')),ch('Atlama süresi','Sahneler arasında kendi ritminde ilerle.',[5,10,15,30].map(n=>[n,n+' sn']),P('skip'),K('skip')),
tog('VYRA açılış animasyonu','Oynatma başlarken logo introsu.',()=>localStorage.vyraIntro!=='0',on=>localStorage.vyraIntro=on?'1':'0'),tog('Açılış sesi','İntroda VYRA sinematik sesi. Oynatıcı sessizdeyse çalmaz.',()=>localStorage.vyraIntroSound!=='0',on=>localStorage.vyraIntroSound=on?'1':'0'),
ch('Kontrolleri otomatik gizle','',[['2500','2.5 sn'],['3500','3.5 sn'],['6000','6 sn'],['10000','10 sn']],L('vyraHide','3500'),LS('vyraHide')));
G('Ses ve Söz',R('Varsayılan altyazı',pref.sub?'Tercihin seninle: seçtiğin dil hatırlanır.':'Bir kez seç, VYRA hatırlasın.',el('span','vl',pref.sub||'Kapalı'),pref.sub?()=>{keep('sub','');settingsUI()}:null),
ch('Altyazı boyutu','',[[80,'Küçük'],[100,'Normal'],[125,'Büyük'],[150,'Çok büyük']],P('size'),K('size')),ch('Altyazı arka planı','',[[0,'Yok'],[.3,'Hafif'],[.5,'Orta'],[.8,'Koyu']],P('bg'),K('bg')),
ch('Altyazı konumu','',[['alt','Alt'],['orta','Orta'],['üst','Üst']],P('line'),K('line')),tog('Altyazı gölgesi','',P('shadow'),K('shadow')),
R('Ses tercihi',pref.aud?'Dokununca sıfırlanır.':'Oynatıcıda ses parçası seçtiğinde hatırlanır.',el('span','vl',pref.aud||'Varsayılan'),pref.aud?()=>{keep('aud','');settingsUI()}:null));
G('Cihazlar',R('QR okut','',el('span','vl','Yakında')));
G('Gizlilik',R('İzleme geçmişini temizle','Temiz bir sayfa aç. Bu işlem geri alınamaz.',null,async()=>{$('yes').textContent='Temizle';const r=await ask('İzleme geçmişinin tamamı silinsin mi?');$('yes').textContent='Tamam';if(r===null)return;let done=false;try{done=await window.vyraClearWatchHistory?.()}catch{}if(!done){alert('İzleme geçmişi şu an temizlenemedi. Biraz sonra tekrar dene.');return}const w=$('wx');if(w)delete w.dataset.ok;if(!$('watching').hidden)show('library')},'dng'));
const ms=el('span','vl','…'),cnt=el('span','vl','…'),br=el('span','vl','…'),fr=el('span','vl','…'),pr=el('span','vl','…'),stt=el('small','','Hesaplanıyor…'),ref=R('Depolama bilgisini yenile','',null,()=>calc(true),'act');ref.firstChild.append(stt);
const bar=el('div','sbar'),bm=el('i','m'),bo=el('i','o'),lg=el('small','sbl');bar.append(bm,bo);const barRow=el('div','sr sbr'),bt=el('div','tx');bt.append(el('b','','Depolama alanı'),bar,lg);barRow.append(bt);
const perRow=R('Kalıcı depolama','Açıkken tarayıcı videoları kendiliğinden silmez. Dokunarak izin iste.',pr,async()=>{pr.textContent='…';await ensurePersist();calc(false)},'act');
const det=[R('Kalan alan','Tarayıcının VYRA için ayırdığı kotadan boş kalan. Cihazın toplam boş alanı olmayabilir.',fr),R('Kütüphanedeki medya','Kişisel arşivinin kapladığı alan.',ms),R('Video dosyası','',cnt),R('Tarayıcı depolaması','Kapaklar ve veriler dahil, tarayıcının tahmini kullanımı / toplam kotası.',br)];det.forEach(n=>n.hidden=true);const more=R('Detaylar','',el('span','vl','Göster'),()=>{const hide=!det[0].hidden;det.forEach(n=>{n.hidden=hide;if(hide&&n.nextElementSibling?.classList.contains('hcard'))n.nextElementSibling.remove()});more.lastChild.textContent=hide?'Göster':'Gizle'});
G('Arşiv',barRow,more,...det,perRow,ref,
R('Kapak görsellerini temizle','Videolar ve izleme ilerlemesi silinmez. Kapaklar Ayrıntılar > Kapak ile yeniden alınabilir.',null,async()=>{$('yes').textContent='Temizle';const r=await ask('Tüm kapak görselleri silinsin mi?');$('yes').textContent='Tamam';if(r===null)return;const all=await req(store('meta').getAll());await both((f,m)=>all.forEach(x=>{if(x.poster){delete x.poster;m.put(x)}}));draw();calc(true)},'dng'));
async function calc(f){stt.textContent='Hesaplanıyor…';let m={b:0,n:0,miss:0,at:Date.now()};try{m=await mediaStat(f);ms.textContent=fmtB(m.b);cnt.textContent=m.n+(m.miss?` (${m.miss} eksik)`:'');stt.textContent='Son hesaplama '+new Date(m.at).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'})}catch{stt.textContent='Kütüphane okunamadı.';ms.textContent='—'}
const e=await navigator.storage?.estimate?.().catch(()=>null);br.textContent=e?.quota?`${fmtB(e.usage)} / ${fmtB(e.quota)}`:'Bilinmiyor';
if(e?.quota){const used=e.usage||0,free=Math.max(0,e.quota-used),mp=Math.min(100,m.b/e.quota*100),op=Math.min(100-mp,Math.max(0,used-m.b)/e.quota*100);fr.textContent=fmtB(free);bm.style.width=Math.max(mp,m.b?1.5:0)+'%';bo.style.width=op+'%';lg.textContent=`${fmtB(m.b)} video  •  ${fmtB(Math.max(0,used-m.b))} diğer  •  ${fmtB(free)} boş  (toplam ${fmtB(e.quota)})`}else{fr.textContent='Bilinmiyor';lg.textContent='Bu tarayıcı depolama bilgisi vermiyor.'}
let ps=null;try{ps=await navigator.storage?.persisted?.()}catch{}pr.textContent=ps===null?'Desteklenmiyor':ps?'Açık':'Kapalı'}calc(false);
G('VYRA Dünyası',R('VYRA','Film ve dizi dünyan, tek bir sahnede.',el('span','vl','Sürüm '+(window.VYRA_BUILD||'')),()=>window.vyraShowPatchNotes?.()),R('Telif Hakkı','© 2026 VYRA. Tüm hakları saklıdır.',el('span','vl','Oku'),()=>{const sh=open_();sh.append(el('h2','vyra-sheet__title','© 2026 VYRA'));for(const t of['VYRA adı, logosu, arayüz tasarımı ve yazılımı geliştiricisine aittir. İzinsiz kopyalanamaz, çoğaltılamaz ve dağıtılamaz. Tüm hakları saklıdır.','Film ve dizi adları, afişleri, görselleri ve videoları ilgili hak sahiplerine aittir. VYRA bu içerikler üzerinde hak iddia etmez.','Bu ürün TMDB API’sini kullanır; TMDB tarafından onaylanmamış veya sertifikalandırılmamıştır.'])sh.append(el('p','vyra-sheet__body',t));sh.append(vyraSheetActions(vyraSheetButton('Kapat',()=>sh.close(),'tertiary')))}),R('Gizlilik','Profil adın, avatarın, izleme geçmişin, cihaz bilgin ve IP adresin üyelik kaydında saklanır. Kendi eklediğin videolar cihazında kalır.',null),R('Geliştirici','',el('span','vl','Kivanceth')))}
const sh0=show;show=async t=>{if(t==='settings'){try{settingsUI()}catch(e){console.error('settingsUI',e)}}await sh0(t)};}
