
const $=id=>document.getElementById(id),v=$('v');
let db,cur,hls,url,locked=false,channels=[],editing,saved=0;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,m='readonly')=>db.transaction(n,m).objectStore(n);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
function card(name,img,fn,pct){const c=el('div','card'),a=el('div','art');if(img)a.style.backgroundImage=`url("${img.replace(/["\\\n]/g,'')}")`;if(pct){const i=el('i');i.style.width=pct+'%';a.append(i)}c.append(a,el('p','',name));a.onclick=fn;return c}
function rows(box,groups){box.textContent='';for(const[g,cards]of groups){const r=el('div','row');r.append(...cards);box.append(el('h2','',g),r)}}
const group=(m,k,x)=>(m.get(k)||m.set(k,[]).get(k)).push(x);

const clean=n=>n.replace(/\.[^.]+$/,'').replace(/[._]+/g,' ').replace(/\b(2160p|1080p|720p|480p|web-?dl|webrip|bluray|x26[45]|hdtv)\b.*$/i,'').trim()||n;
function smart(n){const s=n.replace(/\.(mp4|m4v|mov|mkv|avi|webm)$/i,'').replace(/[._]+/g,' ').trim(),res=s.match(/\b(2160|1440|1080|720|480)p\b/i)?.[0];
const m=s.match(/^(.+?)[\s-]*\b(?:s(\d{1,2})\s*e(\d{1,3})|(\d{1,2})x(\d{2})\b|season\s*(\d+)\s*episode\s*(\d+)|(\d+)\.?\s*sezon\s*(\d+)\.?\s*bölüm|()(\d+)\.?\s*bölüm)/i);
if(m){const g=m.slice(2).filter(v=>v!==undefined);return{show:m[1].trim(),season:+g[0]||1,ep:+g[1],res}}
const y=s.match(/^(.+?)[\s(\[]+((?:19|20)\d\d)\b/);return{title:(y?y[1]:s.replace(/\b(2160p|1440p|1080p|720p|480p|web-?dl|webrip|bluray|x26[45]|hdtv)\b.*$/i,'')).trim()||s,year:y?.[2],res}}
const code=p=>`${p.show} S${String(p.season).padStart(2,'0')}E${String(p.ep).padStart(2,'0')}`;
function probe(file,at=.2){return new Promise(ok=>{const t=document.createElement('video'),u=URL.createObjectURL(file);let done=false;
const end=(poster='')=>{if(done)return;done=true;const r={poster,dur:isFinite(t.duration)?t.duration:0,w:t.videoWidth,h:t.videoHeight};t.removeAttribute('src');t.load();URL.revokeObjectURL(u);ok(r)};
t.muted=true;t.playsInline=true;t.preload='auto';
t.onloadeddata=()=>{if(isFinite(t.duration))t.currentTime=t.duration*at;else end()};
t.onseeked=()=>{const c=document.createElement('canvas');c.width=Math.min(960,t.videoWidth)||960;c.height=c.width*t.videoHeight/t.videoWidth||540;c.getContext('2d').drawImage(t,0,0,c.width,c.height);end(c.toDataURL('image/jpeg',.75))};
t.onerror=()=>end();setTimeout(end,9000);t.src=u;t.load();t.play().then(()=>t.pause()).catch(()=>{})})}
const both=f=>new Promise((ok,no)=>{const t=db.transaction(['files','meta'],'readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);f(t.objectStore('files'),t.objectStore('meta'))});
async function same(a,b){if(a.size!==b.size)return false;for(const o of[0,Math.max(0,(a.size>>1)-32768),Math.max(0,a.size-65536)]){const[p,q]=await Promise.all([a,b].map(f=>f.slice(o,o+65536).arrayBuffer())),y=new Uint8Array(q);if(!new Uint8Array(p).every((v,i)=>v===y[i]))return false}return true}
/* ---- Kalıcı depolama ve kayıp dosya yardımcıları ---- */
const ensurePersist=async()=>{try{if(navigator.storage?.persist&&!(await navigator.storage.persisted?.()))await navigator.storage.persist()}catch{}};
async function verifyStored(id,f){const g=await req(store('files').get(id));if(!g||g.size!==f.size)throw new Error('verify');await g.slice(0,65536).arrayBuffer();await g.slice(Math.max(0,g.size-65536)).arrayBuffer()}
async function lostList(){const ms=await req(store('meta').getAll()),ks=new Set((await req(store('files').getAllKeys())).map(String));return ms.filter(x=>!ks.has(String(x.id)))}
const nk=s=>(s||'').toLowerCase().replace(/\.[^.]+$/,'').replace(/[^a-z0-9ğüşıöç]+/g,'');
const lostHit=(lost,f)=>lost.find(l=>l.orig===f.name)||lost.find(l=>l.size&&l.size===f.size&&nk(l.orig||l.name)===nk(f.name))||lost.find(l=>nk(l.orig)&&nk(l.orig)===nk(f.name));
async function relink(l,f){await both(fs=>fs.put(f,l.id));await verifyStored(l.id,f);l.size=f.size;l.orig=f.name;if(!l.w){const r=await probe(f);if(r.w){l.w=r.w;l.h=r.h;l.dur=l.dur||r.dur;l.bad=false}}await req(store('meta','readwrite').put(l))}
async function lostBanner(){let l=[];try{l=await lostList()}catch{return null}if(!l.length)return null;
const d=el('div','lostb'),t=el('div'),r=el('div','r'),i=el('input');i.type='file';i.multiple=true;i.accept='video/*,.mkv,.avi,.mov,.mp4,.m4v,.webm';i.hidden=true;
t.append(el('b','',l.length+' video dosyası bu cihazda bulunamadı'),el('small','','Tarayıcı depolamadan silmiş olabilir. Aynı dosyaları seçersen kayıtların, favorilerin ve izleme konumların korunur. Hepsini bir seferde seçebilirsin.'));
i.onchange=async()=>{const fs=[...i.files],left=[...l],ok=[],no=[];i.value='';ensurePersist();
for(const f of fs){const h=lostHit(left,f);if(!h){no.push(f.name);continue}try{await relink(h,f);left.splice(left.indexOf(h),1);ok.push(f.name)}catch{no.push(f.name)}}
$('no').textContent='Kapat';$('yes').textContent='Tamam';await ask(`${ok.length} dosya yeniden bağlandı.`+(no.length?`\n${no.length} dosya hiçbir kayıtla eşleşmedi: ${no.slice(0,4).join(', ')}${no.length>4?'…':''}`:'')+(left.length?`\n${left.length} kayıt hâlâ dosyasız.`:''));$('no').textContent='Vazgeç';draw()};
r.append(btn('Dosyaları yeniden bağla',()=>i.click(),'nr'),btn('Kayıtları sil',async()=>{$('no').textContent='Vazgeç';$('yes').textContent='Sil';const a=await ask(l.length+' dosyasız kayıt listeden silinsin mi?');$('yes').textContent='Tamam';if(a===null)return;await both((f,m)=>l.forEach(x=>m.delete(x.id)));draw()},'ng'),i);d.append(t,r);return d}
$('add').onchange=async e=>{const files=[...e.target.files],log=[];e.target.value='';ensurePersist();const lost=await lostList();
for(const[i,f]of files.entries()){$('status').textContent=`Ekleniyor ${i+1}/${files.length}: ${f.name}`;
try{if(!f.size||!(f.type.startsWith('video/')||/\.(mp4|m4v|mov|mkv|avi|webm)$/i.test(f.name))){log.push(f.name+': video değil veya boş.');continue}
const hit=lostHit(lost,f);if(hit){await relink(hit,f);lost.splice(lost.indexOf(hit),1);log.push(f.name+': eski kaydına yeniden bağlandı, izleme konumun korundu.');continue}
let dup=false;for(const x of await req(store('meta').getAll())){const old=await req(store('files').get(x.id));if(old&&await same(old,f)){dup=true;break}}
if(dup){log.push(f.name+': zaten kütüphanede.');continue}
const p=smart(f.name),r=await probe(f),id=Date.now()+Math.random().toString(36).slice(2);
await both((fs,ms)=>{fs.put(f,id);ms.put({...p,...r,id,name:p.show?code(p):p.title,orig:f.name,size:f.size,added:Date.now(),pos:0,bad:!r.w})});
try{await verifyStored(id,f)}catch{await both((fs,ms)=>{fs.delete(id);ms.delete(id)}).catch(()=>{});log.push(f.name+': tarayıcı dosyayı kalıcı olarak saklayamadı (geri okunamadı), eklenmedi. Boş alanı ve kalıcı depolama iznini kontrol et.');continue}
log.push(f.name+(r.w?': eklendi ve doğrulandı.':': eklendi, ama bu cihaz videoyu okuyamadı (codec veya biçim).'))}
catch(err){log.push(f.name+(err?.name==='QuotaExceededError'?': depolama dolu, kaydedilmedi.':': kaydedilemedi.'))}}
$('status').textContent=log.join('\n');draw()};
const GB=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':(n/1e6).toFixed(1)+' MB';
/* Çözünürlük etiketi: sinema (kırpılmış) 1080p videolar 1920x800 gibi gelir; yüksekliğe değil uzun kenara bakılır. */
const resLabel=x=>{const w=+x.w||0,h=+x.h||0,a=Math.max(w,h),b=Math.min(w,h);
if(!a){const r=parseInt(x.res)||0;return r>=2000?'4K':r>=1400?'1440p':r?r+'p':''}
return a>=3400||b>=2000?'4K':a>=2500||b>=1400?'1440p':a>=1800||b>=1000?'1080p':a>=1200||b>=700?'720p':a>=800||b>=460?'480p':b+'p'};
const cols=()=>[],oldCols=()=>{try{return JSON.parse(localStorage.vyraCols||'[]')}catch{return[]}};
let filter='All',turn=0;
async function draw(){const my=++turn,all=await req(store('meta').getAll());
for(const x of all)if(!x.size){const f=await req(store('files').get(x.id));if(f){x.size=f.size;x.added=x.added||parseInt(x.id);await req(store('meta','readwrite').put(x))}}
const e=await navigator.storage?.estimate?.();if(my!==turn)return;
const shows=new Set(all.map(series).filter(Boolean));
$('stats').textContent=`${all.filter(x=>!series(x)).length} film, ${shows.size} dizi. Medya ${GB(all.reduce((a,x)=>a+(x.size||0),0))}`+(e?`, kullanılan ${GB(e.usage)} / ${GB(e.quota)}`:'');
const chips=$('chips');chips.textContent='';for(const[k,n]of[...['All','Movies','Series','Favorites','Recently Added','Recently Watched'].map(k=>[k,k]),...cols().map(c=>[c.id,c.name])])chips.append(btn({All:'Tümü',Movies:'Filmler',Series:'Diziler',Favorites:'Favoriler','Recently Added':'Yeni eklenen','Recently Watched':'Son izlenen'}[k]||n,()=>{filter=k;draw()},filter===k?'on':''));
const q=$('lq').value.toLocaleLowerCase('tr'),sort=filter==='Recently Added'?'added':filter==='Recently Watched'?'seen':$('sort').value;
let list=all.filter(x=>x.name.toLocaleLowerCase('tr').includes(q)&&(filter==='All'||filter==='Recently Added'||(filter==='Movies'?!series(x):filter==='Series'?series(x):filter==='Favorites'?x.fav:filter==='Recently Watched'?x.seen:x.cols?.includes(filter))));
list.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'tr',{numeric:true}):(b[sort]||0)-(a[sort]||0));
const box=$('lib'),view=localStorage.vyraView||'grid';box.textContent='';box.className=view;$('view').dataset.v=view;
const done=new Set();for(const x of list){const s=series(x);if(s&&sort!=='size'&&(filter==='All'||filter==='Series')){if(done.has(s))continue;done.add(s);const eps=all.filter(y=>series(y)===s);box.append(tile(x,()=>seriesSheet(s,eps),s));box.lastChild.append(el('small','',eps.length+' bölüm'))}
else{box.append(tile(x,()=>detail(x)));box.lastChild.append(el('small','',[GB(x.size||0),x.bad?'Oynatılamayabilir':''].join(' ')))}}
if(!list.length)box.append((all.length||!window.vyraEmptyAdd?el('p','empty',all.length?'Bu filtrede içerik yok.':'Kütüphanen boş. Dosyalar’dan video ekle.'):window.vyraEmptyAdd('Kütüphanen boş. Dosyalar’dan video ekle.')))}
$('cover').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>{editing.poster=r.result;await req(store('meta','readwrite').put(editing));draw()};r.readAsDataURL(f);e.target.value=''};

function ask(m,d){return new Promise(ok=>{const g=$('dlg'),i=$('val');$('msg').textContent=m;i.hidden=d===undefined;i.value=d||'';
const end=r=>{g.close();ok(r)};$('yes').onclick=()=>end(i.value);$('no').onclick=()=>end(null);g.oncancel=()=>ok(null);g.showModal()})}

function open(src,name,meta){cur=meta;$('title').textContent=name;$('player').hidden=false;setLock(false);
if(/\.m3u8/i.test(src)&&!v.canPlayType('application/vnd.apple.mpegurl')&&window.Hls?.isSupported()){hls=new Hls();hls.loadSource(src);hls.attachMedia(v)}else{v.src=src;v.load()}
v.play().catch(()=>{})}
async function openLocal(x){const f=await req(store('files').get(x.id));url=URL.createObjectURL(f);open(url,x.name,x)}
const save=()=>{if(cur&&v.readyState&&v.currentTime){const done=v.currentTime>=v.duration*.95;if(done)cur.watched=true;cur.pos=v.ended?0:v.currentTime;delete cur.hide;req(store('meta','readwrite').put(cur))}};
v.onloadedmetadata=()=>{if(cur&&cur.pos<v.duration-10)v.currentTime=cur.pos};
$('close').onclick=()=>{save();cur=null;v.pause();hls?.destroy();hls=null;v.removeAttribute('src');v.load();if(url)URL.revokeObjectURL(url);url=null;$('player').hidden=true;draw()};
const fmt=s=>isFinite(s)?new Date(s*1000).toISOString().slice(s>=3600?11:14,19):'Canlı';
v.ontimeupdate=()=>{$('seek').value=v.currentTime/v.duration*1000||0;$('time').textContent=fmt(v.currentTime);$('total').textContent=fmt(v.duration);if(Math.abs(v.currentTime-saved)>5){saved=v.currentTime;save()}};
v.onplay=v.onpause=()=>{$('play').classList.toggle('paused',v.paused);$('play').title=v.paused?'Oynat':'Duraklat';$('play').ariaLabel=$('play').title;if(v.paused)$('ui').hidden=locked;poke()};
v.onerror=()=>{if(v.getAttribute('src'))$('title').textContent='Bu video açılamadı (biçim desteklenmiyor veya link kapalı)'};
$('seek').oninput=e=>{if(isFinite(v.duration))v.currentTime=e.target.value/1000*v.duration};
const skip=s=>v.currentTime=Math.max(0,v.currentTime+s);
$('back').onclick=()=>skip(-10);$('fwd').onclick=()=>skip(10);
$('play').onclick=()=>v.paused?v.play():v.pause();
$('fit').onclick=()=>{const c=v.style.objectFit!=='cover';v.style.objectFit=c?'cover':'contain';$('fit').textContent=c?'Sığdır':'Doldur'};
$('tv').onclick=()=>{if(v.webkitShowPlaybackTargetPicker)v.webkitShowPlaybackTargetPicker();else if(v.remote)v.remote.prompt().catch(()=>($('title').textContent='TV bulunamadı. Ekran yansıtmayı dene.'));else ($('title').textContent='Bu tarayıcıda ekran yansıtmayı kullan.')};
function setLock(l){locked=l;$('ui').hidden=l;$('unlock').hidden=!l}
$('lock').onclick=()=>setLock(true);$('unlock').onclick=()=>setLock(false);
let timer,held=false,down=false;const t=$('touch');
t.onpointerdown=()=>{if(locked){$('unlock').hidden=false;return}down=true;held=false;timer=setTimeout(()=>{held=true;v.playbackRate=2;$('fast').hidden=false},400)};
const up=tap=>{if(!down)return;down=false;clearTimeout(timer);v.playbackRate=speed;$('fast').hidden=true;if(tap&&!held)$('ui').hidden=!$('ui').hidden};
t.onpointerup=()=>up(true);t.onpointercancel=t.onpointerleave=()=>up(false);
$('player').oncontextmenu=e=>e.preventDefault();

const o=indexedDB.open('sinemam',1);o.onupgradeneeded=()=>{o.result.createObjectStore('meta',{keyPath:'id'});o.result.createObjectStore('files')};
const t0=performance.now();
const fail=m=>{const p=$('splash');if(!p||p.dataset.err)return;p.dataset.err=1;const b=el('button','','Tekrar dene');b.onclick=()=>location.reload();p.append(el('p','meta',m),b)};
o.onerror=()=>fail('Kütüphane açılamadı. Verilerin silinmedi.');o.onblocked=()=>fail('VYRA başka bir sekmede açık. Onu kapatıp tekrar dene.');
const slow=setTimeout(()=>fail('Açılış uzun sürüyor.'),8000);
o.onsuccess=async()=>{if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));db=o.result;db.onversionchange=()=>db.close();ensurePersist();addEventListener('pointerdown',ensurePersist,{once:true,passive:true});try{await draw();await document.querySelector('#home .feature>img')?.decode().catch(()=>{})}catch{return fail('Kütüphane okunamadı. Verilerin silinmedi.')}
clearTimeout(slow);{const p=$('splash'),X=window.vyraXmas;let to;const go=()=>{clearTimeout(to);p.classList.add('out');setTimeout(()=>p.remove(),500)};to=setTimeout(go,Math.max(0,(X?X.min:600)-(performance.now()-t0)));if(X)X.cut=go}};
const tabs={home:'home',discover:'discover',library:'offline',live:'online',settings:'settings'};
async function show0(t){for(const k in tabs)$(tabs[k]).hidden=k!==t;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));scrollTo(0,0);
if(t==='discover')(window.vxFindOpen||find)();if(t==='settings'){const n=await req(store('meta').count()),e=await navigator.storage?.estimate?.();$('about').textContent=n+' video bu cihazda kayıtlı.'+(e?' Kullanılan alan: '+(e.usage/1e9).toFixed(2)+' GB.':'')}}
async function show(t){
 const d=document,R=d.documentElement,cur=Object.values(tabs).map($).find(s=>s&&!s.hidden),nxt=tabs[t]&&$(tabs[t]);
 if(!d.startViewTransition||!cur||!nxt||cur===nxt||d.hidden||$('splash')||matchMedia('(prefers-reduced-motion:reduce)').matches||R.classList.contains('lite')||R.classList.contains('calm'))return show0(t);
 cur.style.viewTransitionName='vt-page';R.classList.add('vt');
 let vt,err;
 try{vt=d.startViewTransition(async()=>{cur.style.viewTransitionName='';nxt.style.viewTransitionName='vt-page';await show0(t)});await vt.updateCallbackDone}catch(e){err=e}
 try{await vt?.finished}catch{}
 cur.style.viewTransitionName=nxt.style.viewTransitionName='';R.classList.remove('vt');
 if(err)throw err;
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
const series=x=>x.kind==='movie'?undefined:x.show||smart(x.name).show;
const info=x=>[series(x)?'Dizi':'Film',x.year||smart(x.name).year,x.dur&&isFinite(x.dur)?Math.max(1,Math.round(x.dur/60))+' dk':''].filter(Boolean).join('   ');
const going=x=>!x.hide&&x.pos>5&&(!x.dur||x.pos<x.dur*.95);
function btn(t,f,c){const b=el('button',c,t);b.onclick=f;return b}
const IC={plus:'<path d="M12 5v14M5 12h14"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',redo:'<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'};
function ibtn(ic,t,f,c){const b=btn('',f,c);b.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${IC[ic]}</svg>`;if(t)b.append(t);return b}
function pic(x){const i=el('img');i.loading='lazy';i.alt='';i.src=x.poster;return i}
function tile(x,fn,name){const c=el('div','card'),a=btn('',fn,'art');a.style.padding=0;a.setAttribute('aria-label',name||x.name);if(x.poster)a.append(pic(x));if(going(x)&&x.dur){const i=el('i');i.style.width=x.pos/x.dur*100+'%';a.append(i)}c.append(a,el('p','',name||x.name));return c}
const play=x=>{$('sheet').close();openLocal(x)};
async function restart(x){x.pos=0;delete x.watched;delete x.hide;try{await req(store('meta','readwrite').put(x))}catch{}play(x)}
const local=openLocal;openLocal=async x=>{x.seen=Date.now();await req(store('meta','readwrite').put(x));return local(x)};
function detail(x,eps){const s=$('sheet');s.textContent='';if(x.poster)s.append(pic(x));const a=el('div','acts');
const fav=btn(x.fav?'Favoriden çıkar':'Favorilere ekle',async()=>{x.fav=!x.fav;fav.textContent=x.fav?'Favoriden çıkar':'Favorilere ekle';await req(store('meta','readwrite').put(x));draw()});
a.append(btn(going(x)?'Devam et':'İzle',()=>play(x),'on'),fav,btn('Kapat',()=>s.close()));
s.append(el('h2','',x.name),el('p','meta',info(x)),el('p','desc','Cihazında kayıtlı, internet olmadan izlenir.'),a);
if(eps?.length>1){s.append(el('h2','','Bölümler'));const l=el('div','acts');l.append(...eps.map(e=>btn(e.name,()=>detail(e,eps))));s.append(l)}
if(!s.open)s.showModal()}
async function home(){const all=await req(store('meta').getAll()),h=$('home');window.vyraTint=null;
const recent=[...all].sort((a,b)=>(b.added||parseInt(b.id))-(a.added||parseInt(a.id))),seen=all.filter(x=>x.seen).sort((a,b)=>b.seen-a.seen),cont=[...seen,...all.filter(x=>!x.seen)].filter(going);
const x=cont[0]||recent.find(r=>r.poster)||recent[0],card=el('article',x?'feature':'starter'),box=el('div','body'),a=el('div','acts');h.textContent='';
if(x){if(x.poster){const i=pic(x);i.loading='eager';i.onload=()=>{const c=document.createElement('canvas').getContext('2d');c.drawImage(i,0,0,1,1);const[r,g,b]=c.getImageData(0,0,1,1).data,m=Math.max(r,g,b,1);window.vyraTint=[r/m,g/m,b/m]};card.append(i)}
box.append(el('h4','',series(x)||x.name),el('p','meta',(series(x)?x.name.slice(series(x).length).trim()+'   ':'')+info(x)));if(x.desc)box.append(el('p','desc',x.desc));
a.append(btn(going(x)?'Devam et':'İzle',()=>play(x),'on'),btn('Detaylar',()=>detail(x)))}
else{box.append(el('h4','','Kendi sinemana hoş geldin'),el('p','desc','Cihazındaki filmleri ve dizileri ekle.'));a.append(btn('Medya ekle',()=>{show('library');$('add').click()},'on'))}
box.append(a);if(!x)box.append(el('p','meta','Videolar yalnızca bu cihazda saklanır ve internetsiz oynatılır.'));card.append(box);h.append(card);
const key=i=>series(i)||i.id,used=new Set(x?[key(x)]:[]);
const rail=(t,list,{again,cls='',grouped=true}={})=>{const local=new Set(),l=list.filter(i=>{const k=key(i);if(local.has(k)||(!again&&used.has(k)))return false;local.add(k);return true}).slice(0,30);if(!l.length)return;
const r=el('div','row '+cls);for(const i of l){used.add(key(i));const n=grouped&&series(i),c=tile(i,()=>detail(i,null,!!n),n||i.name);c.append(el('p','meta',cls?[series(i)?i.name.slice(series(i).length).trim():'',i.dur?Math.ceil((i.dur-i.pos)/60)+' dk kaldı':''].join('  '):info(i)));if(cls)cwTools(c,i);r.append(c)}h.append(el('h2','',t),r)};
rail('İzlemeye devam et',cont,{cls:'wide',grouped:false,again:true});rail('Yeni eklenenler',recent.slice(0,12));rail('Filmler',all.filter(i=>!series(i)));
rail('Diziler',all.filter(series),{again:true});rail('Favoriler',all.filter(i=>i.fav),{again:true,grouped:false});rail('Son izlenenler',seen)}
async function find(){const q=$('find').value.toLocaleLowerCase('tr'),all=await req(store('meta').getAll()),m=all.filter(x=>x.name.toLocaleLowerCase('tr').includes(q));$('found').textContent='';$('found').append(...m.map(x=>tile(x,()=>detail(x))));if(!m.length)$('found').append((all.length||!window.vyraEmptyAdd?el('p','empty',all.length?'Bu adla bir video yok.':'Aramak için önce Kütüphane’den video ekle.'):window.vyraEmptyAdd('Aramak için önce Kütüphane’den video ekle.')))}
$('find').oninput=find;
const lib=draw;draw=async()=>{await lib();await home()};
{const hd=document.querySelector('header'),am=document.querySelector('.ambient');let q=0;addEventListener('scroll',()=>{q||=requestAnimationFrame(()=>{q=0;hd.classList.toggle('scrolled',scrollY>20);am.style.opacity=Math.max(.3,1-scrollY/600)})},{passive:true})}

let speed=1,idle;
function poke(){clearTimeout(idle);idle=setTimeout(()=>{if(locked)$('unlock').hidden=true;else if(!v.paused&&$('panel').hidden)$('ui').hidden=true},+localStorage.vyraHide||3500)}
$('player').addEventListener('pointerup',poke);$('player').addEventListener('input',poke);
v.addEventListener('timeupdate',()=>$('seek').style.setProperty('--p',$('seek').value/10+'%'));
v.addEventListener('volumechange',()=>$('mute').classList.toggle('off',v.muted));
$('mute').onclick=()=>v.muted=!v.muted;
const shut=()=>{$('panel').hidden=true;poke()};$('done').onclick=shut;
function options(){const o=$('opts');o.textContent='';
const sect=(t,items)=>{const d=el('div');for(const[n,on,f]of items){const b=el('button',on?'sel':'',n);b.onclick=()=>{f();options()};d.append(b)}o.append(el('h5','',t),d)};
sect('Hız',[.5,.75,1,1.25,1.5,2].map(s=>[s+'x',s===speed,()=>v.playbackRate=speed=s]));
const tt=[...v.textTracks].filter(t=>t.kind==='subtitles'||t.kind==='captions');
sect('Altyazı',[['Kapalı',!tt.some(t=>t.mode==='showing'),()=>tt.forEach(t=>t.mode='disabled')],...tt.map((t,i)=>[t.label||t.language||'Altyazı '+(i+1),t.mode==='showing',()=>tt.forEach(u=>u.mode=u===t?'showing':'disabled')]),['Dosyadan ekle',false,()=>$('subfile').click()]]);
const at=[...(hls?hls.audioTracks:v.audioTracks||[])];
sect('Ses parçası',at.length>1?at.map((t,i)=>[t.name||t.label||t.language||'Ses '+(i+1),hls?hls.audioTrack===i:t.enabled,()=>{if(hls)hls.audioTrack=i;else at.forEach(u=>u.enabled=u===t)}]):[['Varsayılan',true,()=>{}]])}
$('gear').onclick=$('cc').onclick=()=>{if($('panel').hidden){options();$('panel').hidden=false}else shut()};
$('subfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const buf=await f.arrayBuffer();let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{s=new TextDecoder('windows-1254').decode(buf)}
s=s.replace(/\r/g,'').replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2');if(!s.startsWith('WEBVTT'))s='WEBVTT\n\n'+s;
for(const t of v.textTracks)t.mode='disabled';const t=el('track');t.kind='subtitles';t.label=f.name;t.src=URL.createObjectURL(new Blob([s],{type:'text/vtt'}));v.append(t);t.track.mode='showing';e.target.value='';options()};
const start=open;open=async(src,name,meta)=>{v.querySelectorAll('track').forEach(t=>t.remove());speed=1;$('panel').hidden=true;$('next').hidden=true;$('ui').hidden=false;
start(src,name,meta);const s=meta&&series(meta);$('title').textContent=s||name;$('sub').textContent=s?name.slice(s.length).trim():'';poke();
if(!s)return;const l=(await req(store('meta').getAll())).filter(x=>series(x)===s).sort((a,b)=>a.name.localeCompare(b.name,'tr',{numeric:true})),n=l[l.findIndex(x=>x.id===meta.id)+1];
if(n&&cur===meta){$('next').hidden=false;$('next').onclick=()=>{save();cur=null;hls?.destroy();hls=null;v.pause();openLocal(n)}}};
function open_(){const s=$('sheet');s.textContent='';if(!s.open)s.showModal();return s}
const arm=(t,f)=>{const b=btn(t,()=>{if(b.dataset.ok)f();else{b.dataset.ok=1;b.textContent='Emin misin?'}});return b};
function seriesSheet(n,eps){const s=open_();s.append(el('h2','',n));let last;
for(const x of[...eps].sort((a,b)=>a.name.localeCompare(b.name,'tr',{numeric:true}))){const k=x.season||smart(x.name).season||1;if(k!==last){s.append(el('h2','',k+'. sezon'));last=k}s.append(btn(x.name,()=>detail(x)))}
s.append(btn('Kapat',()=>s.close(),'on'))}
const put=async x=>{try{await req(store('meta','readwrite').put(x));draw()}catch{$('status').textContent='Değişiklik kaydedilemedi.'}};
const plain=detail;detail=(x,eps)=>{plain(x,eps);const s=$('sheet'),a=el('div','acts');
s.append(el('p','meta',[GB(x.size||0),x.w?x.w+'×'+x.h:x.res,x.orig?.split('.').pop().toUpperCase()].filter(Boolean).join('   ')),a);
a.append(btn('Düzenle',()=>edit(x)),btn('Kapak',()=>posters(x)),arm('Sil',async()=>{try{await both((fs,ms)=>{fs.delete(x.id);ms.delete(x.id)});s.close();draw()}catch{a.append('Silinemedi.')}}));
for(const c of cols()){const label=()=>(x.cols?.includes(c.id)?'✓ ':'+ ')+c.name,b=btn(label(),()=>{x.cols=x.cols?.includes(c.id)?x.cols.filter(i=>i!==c.id):[...x.cols||[],c.id];b.textContent=label();put(x)});a.append(b)}};
function edit(x){const s=open_(),p={...smart(x.name),...x},f={};s.append(el('h2','','Bilgileri düzenle'));
for(const[k,l]of[['title','Film adı'],['year','Yıl'],['show','Dizi adı (film ise boş)'],['season','Sezon'],['ep','Bölüm']]){const i=el('input');i.placeholder=l;i.setAttribute('aria-label',l);i.value=p[k]||(k==='title'&&!p.show?x.name:'');f[k]=i;s.append(i)}
s.append(btn('Kaydet',()=>{const show=f.show.value.trim();Object.assign(x,{show,kind:show?'series':'movie',title:f.title.value.trim(),year:f.year.value,season:+f.season.value||1,ep:+f.ep.value||1});x.name=show?code(x):x.title||x.name;put(x);s.close()},'on'),btn('Vazgeç',()=>s.close()))}
async function posters(x){const s=open_(),g=el('div','frames'),note=el('p','meta','Kareler hazırlanıyor…');s.append(el('h2','','Kapak seç'),note,g,btn('Görsel yükle',()=>{editing=x;s.close();$('cover').click()}),btn('Kapat',()=>s.close()));
const f=await req(store('files').get(x.id));for(const at of[.1,.3,.5,.7]){if(!s.open||!g.isConnected)return;const{poster}=await probe(f,at);if(poster){const b=btn('',()=>{x.poster=poster;put(x);s.close()}),i=el('img');i.src=poster;b.append(i);g.append(b)}}
note.textContent=g.children.length?'Bir kareye dokun.':'Bu videodan kare alınamadı. Görsel yükleyebilirsin.'}
function manage(){const s=open_(),list=cols(),save=l=>{localStorage.vyraCols=JSON.stringify(l);draw();manage()},n=el('input');n.placeholder='Yeni koleksiyon adı';
s.append(el('h2','','Koleksiyonlar'),n,btn('Oluştur',()=>{if(n.value.trim())save([...list,{id:'c'+Date.now(),name:n.value.trim()}])},'on'));
for(const c of list){const i=el('input');i.value=c.name;i.onchange=()=>{c.name=i.value.trim()||c.name;save(list)};s.append(i,arm('Koleksiyonu sil',()=>{if(filter===c.id)filter='All';save(list.filter(y=>y!==c))}))}
s.append(btn('Kapat',()=>s.close()))}
$('cols').onclick=manage;$('lq').oninput=draw;$('sort').onchange=draw;
$('view').onclick=()=>{localStorage.vyraView=$('lib').className==='grid'?'list':'grid';draw()};
$('persist').onclick=async()=>{$('status').textContent=await navigator.storage?.persist?.()?'Kalıcı depolama açık.':'Tarayıcı kalıcı depolama izni vermedi veya desteklemiyor.'};

let trail=[],ret=false;const pg=$('page');
const order=(a,b)=>a.name.localeCompare(b.name,'tr',{numeric:true});
async function paint(){const top=trail.at(-1);if(!top)return pg.close();const all=await req(store('meta').getAll());let x=all.find(i=>i.id===top.id);
const s=x&&series(x),eps=s?all.filter(i=>series(i)===s).sort(order):[];
if(!x){trail.pop();return paint()}
if(top.show&&s)x=[...eps].sort((a,b)=>(b.seen||0)-(a.seen||0)).find(going)||eps.find(e=>!e.watched)||eps[0];
const y=pg.scrollTop,art=el('div','art-top'),bk=btn('‹',()=>{trail.pop();paint()},'icon bk'),acts=el('div','acts');bk.setAttribute('aria-label','Geri');bk.style.fontSize='28px';
if(x.poster)art.append(pic(x));pg.textContent='';
pg.append(bk,art,el('h2','',top.show&&s?s:x.name),el('p','meta',info(x)+(top.show&&s?'   '+eps.length+' bölüm':'')));
const prog=going(x);
pg.append(ibtn('play',prog?`Devam et  ${fmt(x.pos)}`+(top.show&&s?`  •  ${x.season||smart(x.name).season||1}. sezon ${x.ep||smart(x.name).ep}. bölüm`:''):'İzle',()=>{ret=true;pg.close();play(x)},'main nr'));
if(prog)pg.append(ibtn('redo','Baştan başla',()=>{ret=true;pg.close();restart(x)},'main ng'));
if(x.desc)pg.append(el('p','desc',x.desc));
const put2=async()=>{await put(x)};
acts.append(btn(x.fav?'Favoriden çıkar':'Favorilere ekle',()=>{x.fav=!x.fav;put2()}),btn('Düzenle',()=>edit(x)),btn('Kapak',()=>posters(x)),arm('Sil',async()=>{try{await both((f,m)=>{f.delete(x.id);m.delete(x.id)});draw()}catch{acts.append('Silinemedi.')}}));
for(const c of cols()){const has=x.cols?.includes(c.id);acts.append(btn((has?'✓ ':'+ ')+c.name,()=>{x.cols=has?x.cols.filter(i=>i!==c.id):[...x.cols||[],c.id];put2()}))}
pg.append(acts);
if(eps.length>1){let last;for(const e of eps){const k=e.season||smart(e.name).season||1;if(k!==last){pg.append(el('h3','',k+'. sezon'));last=k}
const b=btn(e.name.slice(s.length).trim()||e.name,()=>{trail.push({id:e.id});pg.scrollTop=0;paint()},'ep'+(e.id===x.id?' sel':''));if(going(e))b.append(el('span','meta',fmt(e.pos)));pg.append(b)}}
pg.append(el('p','meta',[GB(x.size||0),x.w?x.w+'×'+x.h:x.res,x.orig?.split('.').pop().toUpperCase()].filter(Boolean).join('   ')));
if(!pg.open){pg.showModal()}pg.scrollTop=y}
detail=(x,eps,asShow=false)=>{trail=[{id:x.id,show:asShow}];pg.scrollTop=0;return paint()};
seriesSheet=(n,eps)=>detail([...eps].sort(order)[0],eps,true);
pg.oncancel=e=>{e.preventDefault();trail.pop();paint()};
const redraw=draw;draw=async()=>{await redraw();if(pg.open)await paint()};
const shutPlayer=$('close').onclick;$('close').onclick=()=>{const id=cur?.id;shutPlayer();if(ret){ret=false;const top=trail.at(-1);if(top&&!top.show&&id)top.id=id;paint()}};
document.querySelector('header [data-tab=discover]').addEventListener('click',()=>$('find').focus());
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});addEventListener('pagehide',save);

let seq=0,diag='';
const MIME={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mkv:'video/x-matroska',avi:'video/x-msvideo'};
function pfail(msg,why){diag=[why,'error: '+(v.error?v.error.code+' '+v.error.message:'yok'),'readyState: '+v.readyState,'networkState: '+v.networkState,diag].join('\n');
$('player').hidden=false;$('ui').hidden=false;$('unlock').hidden=true;$('title').textContent=msg+' (ayrıntı için dokun)';$('title').dataset.err=1}
openLocal=async x=>{const my=++seq;delete $('title').dataset.err;let f,type;diag='id: '+x.id;
try{f=await req(store('files').get(x.id));if(my!==seq)return;
diag+='\nkayıt: '+(f?'var':'yok')+'\nboyut: '+f?.size+' / beklenen '+x.size+'\ntür: '+(f?.type||'boş')+'\ndosya: '+(x.orig||x.name);
if(!f||!f.size)return missing(x);
await f.slice(0,64).arrayBuffer();await f.slice(-64).arrayBuffer()}
catch(e){if(my===seq)pfail('Video verisi okunamadı','Okuma hatası: '+e?.name+' '+e?.message);return}
if(my!==seq)return;
type=f.type.startsWith('video/')?f.type:MIME[(x.orig||'').split('.').pop().toLowerCase()];
blobNow=type&&type!==f.type?new Blob([f],{type}):f;direct=false;v.srcObject=null;
const old=url;url=URL.createObjectURL(blobNow);
diag+='\nkullanılan tür: '+(type||'boş')+'\ncanPlayType: '+(v.canPlayType(type||'')||'hayır')+'\nURL: '+url.slice(0,40);
x.seen=Date.now();req(store('meta','readwrite').put(x)).catch(()=>{});
open(url,x.name,x);if(old)URL.revokeObjectURL(old)};
let blobNow=null,direct=false;
v.onerror=()=>{if(!v.error)return;const odd=url&&!url.startsWith('blob:');
if(odd&&!direct&&blobNow){direct=true;try{v.removeAttribute('src');v.srcObject=blobNow;v.load();v.play().catch(()=>{});return}catch{}}
if(odd||direct)pfail('Bu önizleme videoyu açamıyor, Safari’de aç','Tarayıcı dışı adres: '+url.slice(0,15));else if(v.getAttribute('src'))pfail('Video açılamadı','Oynatıcı hatası')};
$('title').onclick=()=>{if($('title').dataset.err)ask(diag)};
$('msg').style.cssText='white-space:pre-line;overflow-wrap:anywhere';
const closeBase=$('close').onclick;$('close').onclick=()=>{seq++;delete $('title').dataset.err;blobNow=null;v.srcObject=null;closeBase()};

{const P=$('player'),mk=(c,...k)=>{const d=el('div',c);d.append(...k);return d};
const icon=(id,label,path)=>{const b=el('button');b.id=id;b.title=b.ariaLabel=label;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;return b};
const aud=icon('aud','Ses parçası','<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>'),fs=icon('fs','Tam ekran (Apple oynatıcısı)','<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>');
$('ptop').append(mk('grp l g',$('close'),document.querySelector('#ptop .name')),mk('grp r g',$('mute'),aud,$('cc'),$('gear')));
const bot=$('pbot'),[times,row]=bot.querySelectorAll('.line'),nx=$('next');
row.id='acts';row.className='';$('lock').className=fs.className=nx.className='g';nx.append('Sonraki bölüm');row.append($('lock'),fs,nx);bot.prepend(mk('tl g',$('seek'),times));
for(const id of['back','play','fwd','unlock'])$(id).className+=' g';
const yw=el('small','yw','Şu an izliyorsun'),h=el('h3'),ep=el('p'),go=el('button'),rs=el('button'),rb=mk('rb',go,rs);go.id='go';rs.id='rs';
const res=mk('',yw,h,ep,rb);res.id='resume';$('ui').append(res);go.onclick=()=>v.play();
rs.onclick=()=>{if(cur){cur.pos=0;delete cur.watched;delete cur.hide}v.currentTime=0;v.play().catch(()=>{})};
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const paused=on=>{P.classList.toggle('paused',on);if(!on)return;h.textContent=cur?(series(cur)||cur.name):'';ep.textContent=[$('sub').textContent,fmt(v.currentTime)+' / '+fmt(v.duration)].filter(Boolean).join('  •  ');
const end=v.ended;go.hidden=end;go.className='nr';go.innerHTML=svg(IC.play);go.append('Devam et');rs.className=end?'nr':'ng';rs.innerHTML=svg(IC.redo);rs.append('Baştan başla');if(!locked)$('ui').hidden=false};
v.addEventListener('pause',()=>paused(true));v.addEventListener('play',()=>paused(false));v.addEventListener('loadstart',()=>paused(false));
v.addEventListener('canplay',()=>{if(v.paused)paused(true)});v.addEventListener('seeked',()=>{if(v.paused)paused(true)});
const tap=$('touch').onpointerup;$('touch').onpointerup=e=>{tap(e);if(v.paused&&!locked)$('ui').hidden=false};
let rem=true;const total=()=>{if(isFinite(v.duration))$('total').textContent=rem?'-'+fmt(Math.max(0,v.duration-v.currentTime)):fmt(v.duration)};
v.addEventListener('timeupdate',total);$('total').style.pointerEvents='auto';$('total').onclick=()=>{rem=!rem;total()};
const menu=m=>()=>{const n=$('panel');if(!n.hidden&&n.dataset.m===m)return shut();n.dataset.m=m;options();n.hidden=false};
aud.onclick=menu('a');$('cc').onclick=menu('s');$('gear').onclick=menu('g');
fs.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(P.requestFullscreen)P.requestFullscreen().catch(()=>{});else v.webkitEnterFullscreen?.()};}

{const P=$('player'),M=new Image(),T=document.createElement('canvas'),FX=-0.080128,FY=0.260417,FR=0.104989;let BX=0,BY=0,BW=0,BH=0,AC,RV;const Q=document.createElement('canvas'),qc=Q.getContext('2d');const unlock=()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running'){AC.resume();const b=AC.createBufferSource();b.buffer=AC.createBuffer(1,1,22050);b.connect(AC.destination);b.start(0)}}catch{}};for(const ev of['touchend','click','keydown'])addEventListener(ev,unlock,{capture:true,passive:true});
M.onload=()=>{T.width=M.width;T.height=M.height};M.src=window.VYRA_CROC;
let it=null;const clamp=n=>Math.max(0,Math.min(1,n)),calm=matchMedia('(prefers-reduced-motion:reduce)');
function done(resume,fade=250){const i=it;if(!i)return;it=null;cancelAnimationFrame(i.raf);v.muted=i.muted;P.classList.remove('intro');
if(resume&&v.paused&&v.getAttribute('src'))v.play().catch(()=>{});
i.c.style.transition=`opacity ${fade}ms`;i.c.style.opacity=0;i.c.style.pointerEvents='none';setTimeout(()=>i.c.remove(),fade);poke()}
function tudum(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume?.();const R=AC.sampleRate,t=AC.currentTime+.22,m=AC.createGain(),cp=AC.createDynamicsCompressor();m.gain.value=.8;m.connect(cp).connect(AC.destination);
if(!RV){const n=R*2.2|0,ib=AC.createBuffer(2,n,R);for(let ch=0;ch<2;ch++){const d=ib.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}RV=ib}
const rv=AC.createConvolver(),wet=AC.createGain();rv.buffer=RV;wet.gain.value=.32;m.connect(rv).connect(wet).connect(cp);
const hit=(at,f,lv)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*.42,at+.4);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(lv,at+.006);g.gain.exponentialRampToValueAtTime(.001,at+.7);o.connect(g).connect(m);o.start(at);o.stop(at+.75);
const nb=AC.createBuffer(1,R*.09|0,R),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);const ns=AC.createBufferSource(),lp=AC.createBiquadFilter(),ng=AC.createGain();ns.buffer=nb;lp.type='lowpass';lp.frequency.value=1100;ng.gain.value=.45*lv;ns.connect(lp).connect(ng).connect(m);ns.start(at)};
hit(t,118,1);hit(t+.26,84,1.1);const st=t+.26,pad=AC.createGain(),f=AC.createBiquadFilter();f.type='lowpass';f.Q.value=2;f.frequency.setValueAtTime(220,st);f.frequency.exponentialRampToValueAtTime(3200,st+.9);f.frequency.exponentialRampToValueAtTime(500,st+2.6);
pad.gain.setValueAtTime(0,st);pad.gain.linearRampToValueAtTime(.09,st+.75);pad.gain.exponentialRampToValueAtTime(.0008,st+2.9);f.connect(pad).connect(m);
for(const fr of[41.2,82.4,123.5,164.8,207.7,246.9,329.6,415.3])for(const dt of[-9,0,9]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.detune.value=dt;o.connect(f);o.start(st);o.stop(st+3)}}catch{}}
function begin(){if(localStorage.vyraIntro==='0'){if(v.paused&&v.getAttribute('src'))v.play().catch(()=>{});return}const muted=it?it.muted:v.muted;done(false,0);const c=el('canvas');c.id='intro';const x=c.getContext('2d');if(!x||!T.width)return;
const i=it={c,muted,ready:false,go:false,t:0,last:0};v.muted=true;P.classList.add('intro');P.append(c);if(!muted&&localStorage.vyraIntroSound!=='0')tudum();
c.onpointerup=e=>{e.stopPropagation();done(true,180)};const still=calm.matches,HOLD=1500,END=still?1500:2500,E3=n=>1-Math.pow(1-clamp(n),3);
const frame=now=>{if(it!==i)return;const dt=i.last?Math.min(50,now-i.last):0;i.last=now;i.t+=dt;i.wait=(i.wait||0)+dt;
if(!i.ready&&i.t>HOLD){i.t=HOLD;if(i.wait>7000)return done(true)}
const k=Math.min(2,devicePixelRatio||1),W=Math.round(c.clientWidth*k),H=Math.round(c.clientHeight*k);if(c.width!==W||c.height!==H){c.width=W;c.height=H}
if(i.t>=HOLD&&!i.go){i.go=true;v.muted=i.muted;v.play().catch(()=>{})}
const a=still?1:E3((i.t-120)/900),p=still?0:clamp((i.t-HOLD)/(END-HOLD)),u=Math.min(W,H);
/* Obsidian introsu: logo oranı korunur, kaynak boyutunun üstüne büyütülmez */
const dw=Math.min(u*.56,M.width)*(still?1:.95+.05*a+.04*p),dh=dw*M.height/M.width,ox=(W-dw)/2,oy=(H-dh)/2;
x.globalCompositeOperation='source-over';x.globalAlpha=1;x.fillStyle='#08090d';x.fillRect(0,0,W,H);
const g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,u*.75);g.addColorStop(0,`rgba(125,150,210,${.2*a*(1-p)})`);g.addColorStop(1,'rgba(8,9,13,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
x.imageSmoothingQuality='high';const ma=a*(1-p);x.globalAlpha=ma;x.drawImage(M,ox,oy,dw,dh);
const sp=still?0:clamp((i.t-600)/800);if(sp>0&&sp<1){const qw=Math.ceil(dw),qh=Math.ceil(dh);if(Q.width!==qw||Q.height!==qh){Q.width=qw;Q.height=qh}qc.globalCompositeOperation='source-over';qc.clearRect(0,0,qw,qh);qc.drawImage(M,0,0,qw,qh);qc.globalCompositeOperation='source-in';
const bx=(-.3+1.6*sp)*qw,lg=qc.createLinearGradient(bx-qw*.2,0,bx+qw*.2,qh*.35);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.55)');lg.addColorStop(1,'rgba(255,255,255,0)');qc.fillStyle=lg;qc.fillRect(0,0,qw,qh);x.globalAlpha=ma*Math.sin(Math.PI*sp);x.drawImage(Q,ox,oy)}
if(i.t>=END)return done(true,still?350:180);i.raf=requestAnimationFrame(frame)};frame(performance.now());i.raf||(i.raf=requestAnimationFrame(frame))}
v.addEventListener('playing',()=>{if(it&&!it.go){v.pause();it.ready=true}});
v.addEventListener('canplay',()=>{const i=it;if(i)setTimeout(()=>{if(it===i&&v.paused)i.ready=true},300)});
v.addEventListener('error',()=>{if(v.error)done(false,0)});
const base=open;open=(src,name,meta)=>{begin();return base(src,name,meta)};
const shutBase=$('close').onclick;$('close').onclick=()=>{done(false,0);shutBase()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)done(false,0)});}

const PD={speed:1,skip:10,auto:true,count:10,size:100,color:'#ffffff',bg:.5,shadow:true,line:'alt',sub:'',aud:''};
let pref={...PD};try{Object.assign(pref,JSON.parse(localStorage.vyraPrefs||'{}'))}catch{}
const keep=(k,val)=>{pref[k]=val;try{localStorage.vyraPrefs=JSON.stringify(pref)}catch{}apply()};
const cueCss=document.head.appendChild(el('style'));
const subs=()=>[...v.textTracks].filter(t=>t.kind==='subtitles'||t.kind==='captions'),lang=t=>t.language||t.label;
function fixCue(c){const snap=pref.line!=='orta',line=pref.line==='alt'?'auto':pref.line==='üst'?1:50;if(c.snapToLines!==snap)c.snapToLines=snap;if(c.line!==line)c.line=line;if(c.align!=='center')c.align='center';try{if(c.position!==50)c.position=50;if('positionAlign'in c&&c.positionAlign!=='center')c.positionAlign='center';if(c.size!==100)c.size=100}catch{}}
function place(){for(const t of subs())for(const c of t.cues||[])fixCue(c)}
v.addEventListener('load',place,true);v.textTracks.addEventListener?.('change',place);v.textTracks.addEventListener?.('addtrack',e=>e.track.addEventListener('cuechange',()=>{for(const c of e.track.activeCues||[])fixCue(c)}));
function apply(){v.playbackRate=speed=pref.speed;cueCss.textContent=`video::cue{font-size:${pref.size}%;color:${pref.color};background:rgba(0,0,0,${pref.bg});text-shadow:${pref.shadow?'0 1px 4px #000':'none'}}`;
for(const[id,sign]of[['back','geri'],['fwd','ileri']]){$(id).querySelector('text').textContent=pref.skip;$(id).title=$(id).ariaLabel=`${pref.skip} saniye ${sign}`}place()}
$('back').onclick=()=>skip(-pref.skip);$('fwd').onclick=()=>skip(pref.skip);
v.addEventListener('loadeddata',()=>{apply();const a=[...v.audioTracks||[]],w=a.find(t=>lang(t)===pref.aud);if(w)a.forEach(t=>t.enabled=t===w);for(const t of subs())if(pref.sub&&lang(t)===pref.sub)t.mode='showing'});
v.addEventListener('playing',()=>v.playbackRate=speed);v.addEventListener('pause',()=>save());
options=()=>{const o=$('opts'),m=$('panel').dataset.m;o.textContent='';
const sect=(t,items)=>{const d=el('div');for(const[n,on,f]of items)d.append(btn(n,()=>{f();options()},on?'sel':''));o.append(el('h5','',t),d)};
const pick=(t,k,list)=>sect(t,list.map(([n,val])=>[n,pref[k]===val,()=>keep(k,val)]));
const num=a=>a.map(n=>[n+' sn',n]),onoff=[['Açık',true],['Kapalı',false]];
if(m==='g'){pick('Oynatma hızı','speed',[.5,.75,1,1.25,1.5,1.75,2].map(n=>[n+'x',n]));pick('Atlama süresi','skip',num([5,10,15,30]));pick('Sonraki bölümü otomatik oynat','auto',onoff);pick('Geri sayım','count',num([5,10,15,20]));
const q=hls?.levels||[];if(q.length>1)sect('Görüntü kalitesi',[['Otomatik',hls.autoLevelEnabled,()=>hls.currentLevel=-1],...q.map((l,i)=>[l.height+'p',!hls.autoLevelEnabled&&hls.currentLevel===i,()=>hls.currentLevel=i])])}
if(m==='a'){const a=[...(hls?hls.audioTracks:v.audioTracks||[])];if(a.length)sect('Ses parçası',a.map((t,i)=>[t.name||t.label||t.language||'Ses '+(i+1),hls?hls.audioTrack===i:t.enabled,()=>{if(hls)hls.audioTrack=i;else a.forEach(u=>u.enabled=u===t);keep('aud',lang(t))}]));else o.append(el('h5','','Tarayıcı bu videoda seçilebilir ses parçası bildirmiyor.'))}
if(m==='s'){const t=subs();sect('Altyazı',[['Kapalı',!t.some(u=>u.mode==='showing'),()=>{t.forEach(u=>u.mode='disabled');keep('sub','')}],...t.map((u,i)=>[u.label||u.language||'Altyazı '+(i+1),u.mode==='showing',()=>{t.forEach(w=>w.mode=w===u?'showing':'disabled');keep('sub',lang(u));place()}]),['Dosyadan ekle',false,()=>$('subfile').click()]]);
pick('Yazı boyutu','size',[['Küçük',75],['Normal',100],['Büyük',135]]);pick('Yazı rengi','color',[['Beyaz','#ffffff'],['Sarı','#ffe45c']]);pick('Arka plan','bg',[['Yok',0],['Yarı',.5],['Koyu',.85]]);pick('Gölge','shadow',onoff);pick('Konum','line',[['Alt','alt'],['Orta','orta'],['Üst','üst']])}};
$('subfile').addEventListener('change',()=>setTimeout(place,500));
$('player').addEventListener('pointerdown',e=>{if(!$('panel').hidden&&!e.target.closest('#panel,#ptop')){e.stopPropagation();shut()}},true);
let tick,resumeTick=null;const clear=()=>{clearInterval(tick);resumeTick=null;$('player').querySelector('.over')?.remove();$('player').classList.remove('lost')};
const over=(...k)=>{clear();const d=el('div','over');d.append(...k);$('player').append(d);return d};
v.addEventListener('ended',()=>{save();const x=cur;if(!x||!series(x))return;const has=!$('next').hidden,go=()=>{clear();$('next').click()};{const nc=$('nextcard');if(nc){const hit=has&&pref.auto&&nc.dataset.shown&&!nc.dataset.off;nc.hidden=true;if(hit){go();return}}}
const n=has?btn('Sonraki bölümü oynat',go,'g'):'';over(el('h3','','Bölüm bitti'),n,btn('Bölümü tekrar oynat',()=>{clear();v.currentTime=0;v.play()},'g'),btn('Diziye dön',()=>{clear();$('close').click();detail(x,null,true)},'g'));
if(has&&pref.auto&&!$('nextcard')?.dataset.off){let left=pref.count;const show=()=>n.textContent=`Sonraki bölüm ${left} sn`;show();resumeTick=()=>{clearInterval(tick);tick=setInterval(()=>{if(--left<1)go();else show()},1000)};resumeTick()}});
v.addEventListener('play',clear);v.addEventListener('loadstart',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInterval(tick);else resumeTick?.()});
{const c=el('div','g'),go2=el('button','nc-go'),x=el('button','nc-x'),sm=el('small'),b2=el('b','','Sonraki bölüm');
c.id='nextcard';c.hidden=true;go2.append(b2,sm);x.ariaLabel=x.title='Vazgeç';x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';c.append(go2,x);$('player').append(c);
const hide=()=>{c.hidden=true},reset=()=>{hide();delete c.dataset.shown;delete c.dataset.off};
go2.onclick=()=>{hide();$('next').click()};x.onclick=()=>{c.dataset.off='1';hide()};
v.addEventListener('timeupdate',()=>{const d=v.duration,x0=cur;
 if(!pref.auto||!x0||!series(x0)||$('next').hidden||!isFinite(d)||d<120){hide();return}
 if(c.dataset.off)return;const left=Math.ceil(d-v.currentTime);
 if(left>pref.count){reset();return}
 if(left>0){sm.textContent=left+' sn';c.dataset.shown='1';c.hidden=false}});
v.addEventListener('loadstart',reset);
const pip=el('button'),std=!!document.pictureInPictureEnabled&&!v.disablePictureInPicture,ios=typeof v.webkitSetPresentationMode==='function'&&!!v.webkitSupportsPresentationMode?.('picture-in-picture');
if(std||ios){pip.id='pip';pip.title=pip.ariaLabel='Pencere içinde pencere';pip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><rect x="12" y="12" width="6" height="4" rx="1"/></svg>';$('gear').before(pip);
 pip.onclick=async()=>{try{if(std){document.pictureInPictureElement===v?await document.exitPictureInPicture():await v.requestPictureInPicture()}else v.webkitSetPresentationMode(v.webkitPresentationMode==='picture-in-picture'?'inline':'picture-in-picture')}catch(e){console.error('pip',e)}};
 const mark=()=>pip.classList.toggle('on',document.pictureInPictureElement===v||v.webkitPresentationMode==='picture-in-picture');
 for(const e of['enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged'])v.addEventListener(e,mark);
 const c0=$('close').onclick;$('close').onclick=function(){try{if(document.pictureInPictureElement===v)document.exitPictureInPicture().catch(()=>{});if(v.webkitPresentationMode==='picture-in-picture')v.webkitSetPresentationMode('inline')}catch{}return c0.apply(this,arguments)}}}
const closeP=$('close').onclick;$('close').onclick=()=>{clear();shut();closeP()};
function missing(x){$('player').hidden=false;$('ui').hidden=false;$('title').textContent=x.name;
const i=el('input');i.type='file';i.accept='video/*,.mkv';i.hidden=true;const l=el('label','g','Dosyayı yeniden seç');l.append(i);const note=el('p','meta',x.orig||x.name);
i.onchange=async()=>{const f=i.files[0];if(!f||!f.size)return;try{await relink(x,f);clear();openLocal(x)}catch(e){note.textContent='Kaydedilemedi: '+(e?.name||'depolama hatası')}};
const diag=el('p','meta','Tanı: kontrol ediliyor…');(async()=>{try{const k=await req(store('files').getAllKeys()),f=await req(store('files').get(x.id)),ps=await navigator.storage?.persisted?.();diag.textContent=`Tanı: kayıt ${f?'var ('+GB(f.size)+')':'yok'} · depoda ${k.length} dosya · kalıcı depolama ${ps?'açık':'kapalı'} · adres ${location.protocol}//${location.host||'(dosya)'}`}catch(e){diag.textContent='Tanı: '+(e?.name||e)}})();
over(el('h3','','Video dosyası bu cihazda bulunamadı'),el('p','','Tarayıcı bu videoyu depolamadan silmiş olabilir. Aynı dosyayı seçersen favorin ve izleme konumun korunur. Birden fazla kayıp dosyayı Kütüphane ekranından topluca bağlayabilirsin.'),note,l,diag);$('player').classList.add('lost')}
function cwTools(c,x){const menu=()=>{const d=open_(),set=async o=>{Object.assign(x,o);d.close();await put(x)};d.append(el('h2','',x.name),btn('Detayları aç',()=>{d.close();detail(x)}),btn('İzlendi olarak işaretle',()=>set({watched:true,pos:0})),btn('Devam listesinden kaldır',()=>set({hide:true})),btn('Kapat',()=>d.close()))};
const a=el('div','acts');a.append(btn('Devam et',()=>play(x)),btn('⋯',menu));c.append(a);let t;const art=c.firstChild,stop=()=>clearTimeout(t),tap=art.onclick;let long=false;
art.onpointerdown=()=>{long=false;t=setTimeout(()=>{long=true;menu()},500)};art.onpointerup=art.onpointerleave=art.onpointercancel=stop;art.onclick=e=>{if(!long)tap(e)}}
apply();
