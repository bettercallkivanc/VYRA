
/* ===== VYRA ÇEVRİMİÇİ KATALOG (TMDB API) =====
   TMDB metadata API. Kimlik bilgileri statik istemcide yer aldığı için kaynak kodundan görülebilir.
   Video dosyası/akışı TMDB'den alınmaz; oynatma BingeAPI entegrasyonundan ayrıdır.
*/
{
/* Rotten Tomatoes puanı için omdbapi.com'dan alınan ücretsiz anahtarı tırnakların arasına yaz. Boşsa puan gizli kalır. */
const OMDB_KEY='aa6fec2c';
const TMDB_TOKEN='eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTZkYjI2OTFhMDU2NjlkZjRhNzVhNzc3YjBkOTc2ZSIsIm5iZiI6MTc5Njk0NDQ1NS4xNzkwMDAxLCJzdWIiOiI2YjFiMzI0NzBiOWFiYjUwODU5OTQ0MzIiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.xb17mSVSsRVyOYxtY_av2O3yGZlZ94wbdRnNg9vj8Uo';
const TMDB_API_KEY='116db2691a05669df4a75a777b0d976e';
const BASE='https://api.themoviedb.org/3',IMG='https://image.tmdb.org/t/p/',TTL=6*36e5;
const GENRES={movie:{28:'Aksiyon',12:'Macera',16:'Animasyon',35:'Komedi',80:'Suç',99:'Belgesel',18:'Dram',10751:'Aile',14:'Fantastik',36:'Tarih',27:'Korku',10402:'Müzik',9648:'Gizem',10749:'Romantik',878:'Bilim Kurgu',10770:'TV Filmi',53:'Gerilim',10752:'Savaş',37:'Western'},series:{10759:'Aksiyon & Macera',16:'Animasyon',35:'Komedi',80:'Suç',99:'Belgesel',18:'Dram',10751:'Aile',10762:'Çocuk',9648:'Gizem',10763:'Haber',10764:'Reality',10765:'Bilim Kurgu & Fantastik',10766:'Pembe Dizi',10767:'Talk Show',10768:'Savaş & Politika',37:'Western'}};
let cdb;const copen=()=>cdb?Promise.resolve(cdb):new Promise((ok,no)=>{const r=indexedDB.open('vyra-catalog',1);r.onupgradeneeded=()=>{for(const n of['cache','watch','links'])r.result.createObjectStore(n,{keyPath:'k'})};r.onsuccess=()=>ok(cdb=r.result);r.onerror=()=>no(r.error)});
const cs=async(n,m='readonly')=>(await copen()).transaction(n,m).objectStore(n);
const C={get:async(n,k)=>req((await cs(n)).get(k)),put:async(n,o)=>req((await cs(n,'readwrite')).put(o)),del:async(n,k)=>req((await cs(n,'readwrite')).delete(k)),all:async n=>req((await cs(n)).getAll()),clear:async n=>req((await cs(n,'readwrite')).clear())};
const net={stale:0},enc=encodeURIComponent;
const MEM=new Map(),FLY=new Map(),WAITQ=[];let SLOTS=4;
const slot=()=>new Promise(ok=>{const go=()=>{SLOTS--;ok()};SLOTS>0?go():WAITQ.push(go)}),unslot=()=>{SLOTS++;WAITQ.shift()?.()};
const memSet=(k,d)=>{MEM.delete(k);MEM.set(k,{t:Date.now(),d});if(MEM.size>300)MEM.delete(MEM.keys().next().value)};
const tmGet=async(url,headers)=>{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),12000);try{return await fetch(url,{headers,signal:ac.signal})}finally{clearTimeout(tm)}};
/* TMDB: aynı yol bir kez istenir (bellek + IndexedDB, 6 saat), aynı anda en fazla 4 istek gider, 429'da bekleyip bir kez denenir.
   pick verilirse yalnızca seçilen küçük veri saklanır. */
function api(path,pick){const m=MEM.get(path);if(m&&Date.now()-m.t<TTL)return Promise.resolve(m.d);
 if(FLY.has(path))return FLY.get(path);
 const p=(async()=>{const hit=await C.get('cache',path).catch(()=>null);if(hit&&Date.now()-hit.t<TTL&&navigator.onLine!==false){memSet(path,hit.d);return hit.d}
 await slot();
 try{if(navigator.onLine===false)throw 0;const H={accept:'application/json',Authorization:'Bearer '+TMDB_TOKEN};let r=await tmGet(BASE+path,H);
  if(r.status===429){await new Promise(ok=>setTimeout(ok,Math.min(4,Number(r.headers.get('retry-after'))||1)*1000));r=await tmGet(BASE+path,H)}
  else if((r.status===401||r.status===403)&&TMDB_API_KEY){r=await tmGet(BASE+path+(path.includes('?')?'&':'?')+'api_key='+TMDB_API_KEY,{accept:'application/json'})}
  if(!r.ok)throw new Error('HTTP '+r.status);const raw=await r.json(),d=pick?pick(raw):raw;memSet(path,d);C.put('cache',{k:path,t:Date.now(),d}).catch(()=>{});return d}
 catch(e){if(hit){net.stale=Math.min(net.stale||hit.t,hit.t);return hit.d}throw e}
 finally{unslot()}})().finally(()=>FLY.delete(path));
 FLY.set(path,p);return p}
const tl=t=>t==='series'?'Dizi':'Film',tmType=t=>t==='series'?'tv':'movie';
const norm=(o,type)=>{const name=o.title||o.name||'';const date=o.release_date||o.first_air_date||'';const ids=(o.genre_ids||o.genres?.map(g=>g.id)||[]);return{k:type+':'+o.id,id:String(o.id),type,title:name,year:String(date).slice(0,4),date,overview:o.overview||'',poster:o.poster_path?IMG+'w500'+o.poster_path:'',backdrop:o.backdrop_path?IMG+'w1280'+o.backdrop_path:'',genres:ids.map(id=>GENRES[type]?.[id]).filter(Boolean),rating:o.vote_average&&o.vote_count>=50?Number(o.vote_average).toFixed(1):'',votes:o.vote_count||0,pop:o.popularity||0,lang:o.original_language||'',adult:!!o.adult}};
const genreId=(type,name)=>Object.entries(GENRES[type]||{}).find(([,v])=>v===name)?.[0];
async function list(t,id,x,page=1){const mv=t==='movie',dk=mv?'primary_release_date':'first_air_date';
if(x?.startsWith('search=')){const d=await api('/search/'+tmType(t)+'?'+new URLSearchParams({language:'tr-TR',page:String(page),query:decodeURIComponent(x.slice(7))}));return(d.results||[]).map(o=>norm(o,t)).filter(i=>i.title&&i.poster)}
if(x?.startsWith('genre=')){const gid=genreId(t,decodeURIComponent(x.slice(6)));return shelf(t,'rec',page,gid?{with_genres:gid}:{})}
/* Öne çıkanlar: son 3 yılın çok oylanmış yapımları */
if(id==='imdbRating')return(await shelf(t,'top',page,{sort_by:'vote_average.desc',[dk+'.gte']:dayAgo(1095)})).sort((a,b)=>weighted(b)-weighted(a));
if(id==='year')return shelf(t,'new',page,{[dk+'.gte']:new Date().getFullYear()+'-01-01'});
/* Popüler: film son 2 yıl; dizi son 1 yılda bölümü yayınlanmış */
return shelf(t,'pop',page,mv?{[dk+'.gte']:dayAgo(730)}:{'air_date.gte':dayAgo(365),'air_date.lte':dayAgo(0)})}
const manifest=async()=>({catalogs:Object.entries(GENRES).flatMap(([t,gs])=>[{type:t==='series'?'series':'movie',id:'top',extra:[{name:'genre',options:Object.values(gs)}]}])});
const mcat=(m,t,id)=>m?.catalogs?.find(c=>c.type===t&&c.id===id),gopts=(m,t)=>mcat(m,t,'top')?.extra?.find(e=>e.name==='genre')?.options||[];
const inter=(a,b)=>{const r=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i])r.push(a[i]);if(b[i])r.push(b[i])}return r};
const watchSet=new Set(),loadWatch=async()=>{watchSet.clear();for(const w of await C.all('watch').catch(()=>[]))watchSet.add(w.k)};
const fmtD=t=>new Date(t).toLocaleString('tr',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
/* ---- bileşenler ---- */
/* ---- yaş rozeti (+18) ve izlendi işareti ---- */
const AGE_KEY='vx-age',AGE_TTL=30*864e5,AGE_MIN=18;let AGE={};try{AGE=JSON.parse(localStorage.getItem(AGE_KEY))||{}}catch{}
let ageT;const ageSave=()=>{clearTimeout(ageT);ageT=setTimeout(()=>{try{const ks=Object.keys(AGE);if(ks.length>4000){ks.sort((a,b)=>AGE[a].t-AGE[b].t).slice(0,2000).forEach(k=>delete AGE[k])}localStorage.setItem(AGE_KEY,JSON.stringify(AGE))}catch{}},800)};
const ageNum=x=>{const m=/(\d+)/.exec(String(x||''));return m?+m[1]:0};
const ageGet=k=>{const e=AGE[k];return e&&Date.now()-e.t<AGE_TTL?e:null};
window.vxAgeNote=(k,cert)=>{AGE[k]={a:ageNum(cert),t:Date.now()};ageSave()};
const ageQ=[],ageWait=new Map();let ageRun=0;
const ageFetch=async it=>{const mv=it.type!=='series',calc=d=>{const tr=(d.results||[]).find(r=>r.iso_3166_1==='TR');return ageNum(mv?tr?.release_dates?.find(r=>r.certification)?.certification:tr?.rating)},d=await api(mv?`/movie/${it.id}/release_dates`:`/tv/${it.id}/content_ratings`,d=>({a:calc(d)}));return d.a!==undefined?d.a:calc(d)};
const agePump=()=>{while(ageRun<2&&ageQ.length){const it=ageQ.shift();ageRun++;ageFetch(it).then(a=>{AGE[it.k]={a,t:Date.now()};ageSave();(ageWait.get(it.k)||[]).forEach(f=>f(a))}).catch(()=>{}).finally(()=>{ageWait.delete(it.k);ageRun--;agePump()})}};
const ageAsk=(it,cb)=>{const w=ageWait.get(it.k);if(w){w.push(cb);return}ageWait.set(it.k,[cb]);ageQ.push(it);agePump()};
const ageIO='IntersectionObserver'in window&&!navigator.connection?.saveData?new IntersectionObserver(es=>{for(const e of es){const t=e.target;clearTimeout(t._ageT);if(!e.isIntersecting)continue;t._ageT=setTimeout(()=>{if(!t._age)return;ageIO.unobserve(t);ageAsk(t._age.it,t._age.paint)},700)}},{rootMargin:'0px'}):null;
function ageBadge(p,bd,it){const paint=a=>{if(a>=AGE_MIN&&!bd.querySelector('.age'))bd.prepend(el('span','age',a+'+'))};
 if(it.adult){paint(AGE_MIN);return}const e=ageGet(it.k);if(e){paint(e.a);return}if(ageIO){p._age={it,paint};ageIO.observe(p)}}
const DONE_KEY='vx-done';let DONE={};try{DONE=JSON.parse(localStorage.getItem(DONE_KEY))||{}}catch{}
const isDone=k=>!!DONE[k];
const markDone=(k,on)=>{if(on===!!DONE[k])return;if(on)DONE[k]=Date.now();else delete DONE[k];try{localStorage.setItem(DONE_KEY,JSON.stringify(DONE))}catch{}
 document.querySelectorAll('.cp[data-k]').forEach(p=>{if(p.dataset.k!==k)return;const bd=p.querySelector('.bd');if(!bd)return;bd.querySelector('.seen')?.remove();if(on)bd.append(el('span','seen','✓ İzlendi'))})};
const syncDone=list=>{for(const x of list||[]){const d=Number(x.duration)||0,t=Number(x.position)||0;if(x.type!=='series'&&d>0&&t/d>=.95)markDone('movie:'+x.id,true)}};
{const vv=document.getElementById('v');if(vv)vv.addEventListener('timeupdate',()=>{const n=window.vxNow,d=vv.duration;if(!n||!isFinite(d)||d<=60)return;const t=(document.getElementById('title')?.textContent||'').toLowerCase();if(!t||!t.includes(String(n.title||'').toLowerCase()))return;const r=vv.currentTime/d;if(r>=.95)markDone(n.k,true);else if(DONE[n.k]&&r<.9&&vv.currentTime>120)markDone(n.k,false)})}
function pcard(it){const c=el('div','cx'),p=el('div','cp');p.setAttribute('role','button');p.tabIndex=0;const i=el('img');i.loading='lazy';i.alt='';i.decoding='async';i.src=it.poster.replace('/w500/','/w342/');i.onerror=()=>{i.style.visibility='hidden'};p.dataset.t=it.title;p.dataset.bd=it.backdrop||'';p.append(i,el('span','tag',tl(it.type)));if(it.rating)p.append(el('span','rt','★ '+it.rating));p.dataset.k=it.k;{const bd=el('div','bd');p.append(bd);if(isDone(it.k))bd.append(el('span','seen','✓ İzlendi'));ageBadge(p,bd,it)}if(watchSet.has(it.k))p.append(el('span','wl','✓'));c.append(p,el('b','',it.title),el('small','',[it.year,tl(it.type)].filter(Boolean).join(' · ')));p.onclick=()=>openCat(it);p.onkeydown=e=>{if(e.key==='Enter')openCat(it)};return c}
const rail=(t,items,sub,more)=>{if(!items?.length)return null;const f=document.createDocumentFragment(),sh=el('div','sh'),h=el('h3','',t);sh.append(h);if(more)sh.append(btn('Tümü ›',()=>openAll(t,items,more),'shall'));const car=el('div','crail');for(const i of items.slice(0,20))car.append(pcard(i));if(more){const seen=new Set(items.map(i=>i.k));let page=1,busy=false,empty=0;car.addEventListener('scroll',async()=>{if(busy||empty>2||page>=500||car.scrollLeft+car.clientWidth<car.scrollWidth-600)return;busy=true;try{const next=(await more(page+1)).filter(i=>!seen.has(i.k)&&seen.add(i.k));page++;empty=next.length?0:empty+1;car.append(...next.map(pcard))}catch{}busy=false},{passive:true})}f.append(sh,car);return f};
function openAll(title,items,more){const d=el('dialog');d.id='all';const head=el('div','allh'),back=btn('‹',()=>d.close(),'allb'),grid=el('div','cgrid'),end=el('p','meta','Yükleniyor…');back.setAttribute('aria-label','Geri');head.append(back,el('h2','',title));
const seen=new Set(),add=l=>{const n=l.filter(i=>!seen.has(i.k)&&seen.add(i.k));grid.append(...n.map(pcard));return n.length};add(items);d.append(head,grid,end);document.body.append(d);let page=1,busy=false,empty=0;
const io=new IntersectionObserver(async es=>{if(busy||!es.some(e=>e.isIntersecting))return;busy=true;try{const n=add(await more(page+1));page++;empty=n?0:empty+1;if(empty>2||page>=500){io.disconnect();end.remove()}else{io.unobserve(end);io.observe(end)}}catch{end.textContent='Devamı yüklenemedi. Dokunup tekrar dene.';end.onclick=()=>{end.textContent='Yükleniyor…';io.unobserve(end);io.observe(end)}}busy=false},{root:d,rootMargin:'800px 0px'});
d.onclose=()=>{io.disconnect();d.remove()};d.showModal();io.observe(end)}
const continueRail=items=>items?.length?window.vxContinue('İzlemeye Devam Et',items,it=>(window.vxNow=it.type!=='series'?{k:'movie:'+it.id,title:it.title}:null,window.openBinge?.({id:it.id,type:it.type,title:it.title,poster:it.poster,position:it.position,duration:it.duration},it.season,it.episode))):null;
function errCard(retry){const d=el('div','cerr');d.append(el('h3','','Katalog yüklenemedi'),el('p','','Sunucuya ulaşılamıyor. Bağlantını kontrol edip yeniden dene. Daha önce yüklenen katalog kayıtları önbellekten gösterilebilir; yerel kütüphanen etkilenmez.'),btn('Yeniden dene',retry,'nr'));return d}
const staleBar=()=>{if(!net.stale)return null;const d=el('div','lostb stale');d.append(el('b','','Çevrimdışı katalog'),el('small','',`Katalog güncellenemedi. ${fmtD(net.stale)} tarihli önbellek gösteriliyor.`));return d};
/* Haftalık öne çıkan afiş: 2 Ocak 2027 gecesine kadar ilk sırada, sonra kendiliğinden kalkar */
const PROMO={k:'series:249522',id:'249522',type:'series',title:'Beast Games',year:'2024',genres:['Reality'],rating:'',overview:'',poster:'./assets/beast-games.jpg',backdrop:'./assets/beast-games.jpg',promo:true};
function addPromo(list){if(Date.now()>=Date.parse('2027-01-03T00:00:00+03:00'))return;const rest=list.filter(x=>x.k!==PROMO.k);list.length=0;list.push({...PROMO},...rest)}
function heroSlider(list,tag='Bugün gündemde'){const f=document.createDocumentFragment(),track=el('div','hs'),dots=el('div','hdots');let cur=0,hold=Date.now();
list.forEach((it,n)=>{const sl=el('div','hsl'),art=el('div','ha2'),pic=el('picture'),wide=el('source'),i=el('img'),b=el('div','hb2');
wide.media='(min-width:700px)';wide.srcset=it.backdrop;i.src=(it.backdrop||it.poster).replace('/w1280','/w780');i.alt='';if(n)i.loading='lazy';pic.append(wide,i);art.append(pic);if(it.promo){sl.classList.add('promo');art.onclick=()=>openCat(it)}
b.append(el('h3','',it.title),el('p','vrank','#'+(list[0].promo?n:n+1)+' · '+tag));const ch=el('div','chp');for(const t of[it.year,it.genres[0],it.rating?'★ '+it.rating:''])if(t)ch.append(el('span','',t));b.append(ch);if(it.overview)b.append(el('p','vdesc',it.overview));
const a=el('div','ha'),w=ibtn('info','Detaylar',()=>openCat(it),'pl'),label=()=>watchSet.has(it.k)?'✓ Kaydedildi':'Kaydet',wb=btn(label(),async()=>{await toggleWatch(it);wb.textContent=label()},'rs');
a.append(w,wb);b.append(a);sl.append(art,b);track.append(sl);
const d=btn('',()=>go(n),n?'':'on');d.setAttribute('aria-label',(n+1)+'. öneri: '+it.title);dots.append(d)});
const go=n=>track.scrollTo({left:n*track.clientWidth,behavior:'smooth'});
track.addEventListener('scroll',()=>{const n=Math.round(track.scrollLeft/(track.clientWidth||1));if(n===cur)return;cur=n;[...dots.children].forEach((d,k)=>d.classList.toggle('on',k===n))},{passive:true});
for(const e of['pointerdown','touchstart','touchend','wheel','focusin'])for(const x of[track,dots])x.addEventListener(e,()=>{hold=Date.now()},{passive:true});
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){const tm=setInterval(()=>{if(!track.isConnected){if(Date.now()-born>5000)clearInterval(tm);return}if(document.hidden||!track.offsetParent||$('cat').open||scrollY>300||Date.now()-hold<10000)return;go((cur+1)%list.length)},7000),born=Date.now()}
f.append(track,dots);return f}
/* İzleme geçmişi ve kayıtlara göre öneri */
async function recommend(box,hist,wl,my){const uniq=new Map();for(const x of[...hist,...wl]){const id=String(x.id||''),type=x.type==='series'?'series':'movie';if(/^\d+$/.test(id)&&!uniq.has(type+':'+id))uniq.set(type+':'+id,{id,type,w:x.duration?1+Math.min(1,x.position/x.duration):.8})}
const seeds=[...uniq.values()].slice(0,8);if(!seeds.length)return;
const get=async n=>{const score=new Map();await Promise.all(seeds.map(async(sd,i)=>{try{const d=await api(`/${tmType(sd.type)}/${sd.id}/recommendations?language=tr-TR&page=${n}`);for(const it of sift(d.results,sd.type,'rec')){if(uniq.has(it.k))continue;const e=score.get(it.k)||{it,v:0};e.v+=sd.w*(1-i*.08);score.set(it.k,e)}}catch{}}));return[...score.values()].sort((a,b)=>b.v-a.v).map(e=>e.it)};
const first=await get(1);if(!box.isConnected||!first.length)return;box.append(rail('Sana Göre',first,hist.length?'izlediklerine göre':'kaydettiklerine göre',get))}
/* ---- VYRA Süzgeci: tüm öneri yüzeyleri (arama hariç) buradan geçer. Puanlar TMDB puanıdır. ---- */
const IN_LANG=new Set(['hi','ta','te','ml','kn','bn','mr','pa','gu','or','as','ur']);
const BAD_GENRE={movie:[99,10770],series:[99,10763,10764,10766,10767]};
/* [film en az oy, dizi en az oy, en az puan] */
const GATE={new:[150,80,6],pop:[200,100,6],rec:[200,100,6.2],top:[1500,500,7.2]};
const dayAgo=d=>new Date(Date.now()-d*864e5).toISOString().slice(0,10);
const passes=(o,type,mode)=>{const[mv,tv,r]=GATE[mode],date=o.release_date||o.first_air_date,ids=o.genre_ids||o.genres?.map(g=>g.id)||[];
 return!o.adult&&!!o.poster_path&&!!date&&date<=dayAgo(0)&&!IN_LANG.has(o.original_language)&&!o.origin_country?.includes('IN')&&!ids.some(g=>BAD_GENRE[type].includes(g))&&(o.vote_count||0)>=(type==='movie'?mv:tv)&&(o.vote_average||0)>=r};
const sift=(raw,type,mode)=>(raw||[]).filter(o=>passes(o,type,mode)).map(o=>norm(o,type)).filter(i=>i.title);
/* az oylu yüksek puan ortalamaya çekilir */
const weighted=i=>(i.votes*Number(i.rating)+500*6.5)/(i.votes+500);
/* sunucu tarafı sorgu: eşikler TMDB'ye de gönderilir ki sayfalar dolu gelsin */
async function shelf(type,mode,page,extra={}){const mv=type==='movie',[m,t,r]=GATE[mode],q=new URLSearchParams({language:'tr-TR',page:String(page),include_adult:'false',sort_by:'popularity.desc','vote_count.gte':String(mv?m:t),'vote_average.gte':String(r),without_genres:BAD_GENRE[type].join(','),...extra});
 if(mv)q.set('with_runtime.gte','70');
 return sift((await api('/discover/'+tmType(type)+'?'+q)).results,type,mode)}
const fresh=(type,page)=>shelf(type,'new',page,type==='movie'?{region:'US',with_release_type:'4|5','primary_release_date.gte':dayAgo(210),'primary_release_date.lte':dayAgo(0)}:{'first_air_date.gte':dayAgo(365),'first_air_date.lte':dayAgo(0)});
/* ---- Ana Sayfa ---- */
let hTurn=0,hAt=0,hBusy=null,hAgain=false;
function renderHome(force){if(hBusy){if(force)hAgain=true;return hBusy}hBusy=doHome(force).finally(()=>{hBusy=null;if(hAgain){hAgain=false;renderHome(true)}});return hBusy}
addEventListener('vyra-member-ready',()=>{hAt=0;const home=$('home');if(home)delete home.dataset.ok;renderHome(true)});
const vyFin=x=>{const d=Number(x.duration)||0;return!!x.done||d>0&&(Number(x.position)||0)/d>=.95||x.type!=='series'&&isDone('movie:'+x.id)};
const vyUniq=list=>{const seen=new Set();return[...(list||[])].filter(x=>x&&x.id).sort((a,b)=>(Number(b.watchedAt)||0)-(Number(a.watchedAt)||0)).filter(x=>{const k=x.type+':'+x.id;return!seen.has(k)&&seen.add(k)})};
window.vyFin=vyFin;window.vyUniq=vyUniq;
const recentRail=items=>{if(!items.length)return null;const f=document.createDocumentFragment(),sh=el('div','sh'),car=el('div','crail');sh.append(el('h3','','Son İzlenenler'));for(const x of items){const c=el('div','cx'),q=btn('',()=>(window.vxNow=x.type!=='series'?{k:'movie:'+x.id,title:x.title}:null,window.openBinge?.({id:x.id,type:x.type,title:x.title,poster:x.poster,position:vyFin(x)?0:x.position,duration:x.duration},x.season,x.episode)),'cp'),i=el('img');q.setAttribute('aria-label',(x.title||'İçerik')+' oynat');i.alt='';i.loading='lazy';i.src=x.poster||'';q.append(i);c.append(q,el('b','',x.title||'İçerik'));if(x.type==='series')c.append(el('small','','S'+(x.season||1)+' B'+(x.episode||1)));car.append(c)}f.append(sh,car);return f};
const SNAP='vyra-home';
const readSnap=()=>{try{const d=JSON.parse(localStorage.getItem(SNAP));return d&&Array.isArray(d.v)&&d.v.length===6?d:null}catch{return null}};
/* 3) biten bölümün sıradakisi: yalnızca yayınlanmış bölümler */
const tvInfo=id=>api('/tv/'+id+'?language=tr-TR');
const vyNext=async list=>(await Promise.all(vyUniq(list).slice(0,12).filter(x=>x.type==='series'&&/^\d+$/.test(String(x.id))&&vyFin(x)).map(async x=>{try{
 const m=await tvInfo(x.id),last=m.last_episode_to_air;if(!last)return null;
 let s=Number(x.season)||1,e=(Number(x.episode)||1)+1;const ss=(m.seasons||[]).filter(y=>y.season_number>0&&y.episode_count>0),row=ss.find(y=>y.season_number===s);
 if(!row||e>row.episode_count){const n=ss.filter(y=>y.season_number>s).sort((a,b)=>a.season_number-b.season_number)[0];if(!n)return null;s=n.season_number;e=1}
 if(s>last.season_number||s===last.season_number&&e>last.episode_number)return null;
 return{...x,season:s,episode:e,position:0,duration:0,done:false,next:true}}catch{return null}}))).filter(Boolean);
window.vyNext=vyNext;
async function paintHome(data,my){const h=$('home');
const{v,trend,continueItems,recentItems,wl}=data,[pm,ps]=v,feat=inter(v[2],v[3]);
h.textContent='';h.dataset.ok=1;hAt=Date.now();const slides=trend.length?trend:[...feat,...pm,...ps].filter(x=>x.backdrop).slice(0,6),hero=slides[0],top=el('section','hm');
 addPromo(slides);
if(hero){top.append(heroSlider(slides,trend.length?'Bugün gündemde':'Öne çıkan'));h.append(top)}else h.append(el('div','cerr'));
const bar=staleBar();if(bar)h.append(bar);const add=f=>{if(f)h.append(f)};add(continueRail(continueItems));add(recentRail(recentItems));
const saved=await window.vySaved().catch(()=>null);if(my!==hTurn)return;add(saved);
const recBox=el('div','recbox');h.append(recBox);recommend(recBox,continueItems,wl,my);
const best=async n=>inter(...await Promise.all([list('movie','imdbRating','',n),list('series','imdbRating','',n)]));
add(rail('Yeni Çıkanlar',v[4],'filmler',n=>fresh('movie',n)));
add(rail('Öne Çıkanlar',feat,'yüksek puanlılar',best));add(rail('Popüler Filmler',pm,'',n=>list('movie','top','',n)));add(rail('Popüler Diziler',ps,'',n=>list('series','top','',n)));add(rail('Yeni Diziler',v[5],'',n=>fresh('series',n)));

}
async function collect(snap){const hist=window.vyraWatchHistory?await window.vyraWatchHistory().catch(()=>null):null;
 let continueItems=snap?.continueItems||[],recentItems=snap?.recentItems||[];
 if(hist){syncDone(hist);recentItems=vyUniq(hist);continueItems=[...recentItems.filter(x=>!vyFin(x)),...await vyNext(hist)].sort((a,b)=>(Number(b.watchedAt)||0)-(Number(a.watchedAt)||0))}
 const R=await Promise.allSettled([list('movie','top'),list('series','top'),list('movie','imdbRating'),list('series','imdbRating'),fresh('movie',1),fresh('series',1)]);
 if(R.every(r=>r.status==='rejected'))return null;
 const v=R.map((r,i)=>r.status==='fulfilled'?r.value:snap?.v[i]||[]);
 let trend=snap?.trend||[];try{trend=((await api('/trending/all/day?language=tr-TR')).results||[]).filter(o=>o.backdrop_path&&(o.media_type==='tv'&&passes(o,'series','pop')||o.media_type==='movie'&&passes(o,'movie','new')&&o.release_date>=dayAgo(730))).map(o=>norm(o,o.media_type==='tv'?'series':'movie')).slice(0,6)}catch{}
 return{v,trend,continueItems,recentItems}}
async function doHome(force){const my=++hTurn,h=$('home');if(!force&&h.dataset.ok&&Date.now()-hAt<60000)return;
 await loadWatch();const wl=(await C.all('watch').catch(()=>[])).sort((a,b)=>b.added-a.added),snap=readSnap();
 let shown=h.dataset.sig||'';
 const paint=async d=>{const sig=JSON.stringify([d,wl.map(x=>x.k)]);if(h.dataset.ok&&sig===shown){hAt=Date.now();return}
  const y=scrollY,rails=()=>[...h.querySelectorAll('.crail')],x=rails().map(r=>r.scrollLeft),had=!!h.dataset.ok;
  await paintHome({...d,wl},my);if(my!==hTurn)return;h.dataset.sig=shown=sig;if(had){rails().forEach((r,i)=>r.scrollLeft=x[i]||0);if(!h.hidden)scrollTo(0,y)}};
 /* 2) son görülen ana sayfa hemen çizilir, güncel veri arkada gelir */
 if(!h.dataset.ok){if(snap)await paint(snap);else{h.textContent='';const sk=el('div','cerr vx-sk'),row=()=>{const r=el('div','vx-sk-row');for(let i=0;i<6;i++)r.append(el('i'));return r};sk.setAttribute('aria-busy','true');sk.setAttribute('aria-label','Katalog yükleniyor');sk.append(el('div','vx-sk-hero'),el('div','vx-sk-h'),row(),el('div','vx-sk-h'),row());h.append(sk)}}
 if(my!==hTurn)return;net.stale=0;const data=await collect(snap);if(my!==hTurn)return;
 if(!data){if(!h.dataset.ok){h.textContent='';h.append(errCard(()=>renderHome(true)))}return}
 try{localStorage.setItem(SNAP,JSON.stringify(data))}catch{}
 await paint(data)}
window.vySaved=async(title='Kaydettiklerim')=>rail(title,(await C.all('watch').catch(()=>[])).sort((a,b)=>b.added-a.added));
const TH=[['Korku',27,'horror'],['Gerilim',53,'thriller'],['Aksiyon',28,10759],['Macera',12,'adventure'],['Komedi',35,35],['Dram',18,18],['Suç',80,80],['Gizem',9648,9648],['Bilim Kurgu',878,10765],['Fantastik',14,'fantasy'],['Romantik',10749,'romance'],['Animasyon',16,16],['Aile',10751,10751],['Belgesel',99,99],['Tarih',36,'history'],['Savaş',10752,10768],['Western',37,37],['Müzik',10402,'music'],['Anime','anime','anime'],['Süper Kahraman','superhero','superhero'],['Psikolojik','psychological thriller','psychological thriller'],['Zombi','zombie','zombie'],['Hayatta Kalma','survival','survival'],['Zaman Yolculuğu','time travel','time travel'],['Biyografi','biography','biography'],['Spor','sports','sports']];
const kwId={};
const disc=async(type,key,page,year)=>{const t=type==='series'?'tv':'movie',dk=t==='tv'?'first_air_date':'primary_release_date',q=new URLSearchParams({language:'tr-TR',page:String(page),include_adult:'false',sort_by:'popularity.desc','vote_count.gte':'50'});clean(t,q);
 if(typeof key==='number')q.set('with_genres',key);else if(key){if(!(key in kwId)){const r=(await api('/search/keyword?query='+enc(key))).results||[];kwId[key]=r.find(x=>x.name.toLowerCase()===key)?.id||0}if(!kwId[key])return[];q.set('with_keywords',kwId[key])}
 if(year){q.set('sort_by',dk+'.desc');q.set('vote_count.gte','30');q.set('vote_average.gte','5.5');q.set(dk+'.gte',year+'-01-01');q.set(dk+'.lte',new Date().toISOString().slice(0,10))}
 return((await api('/discover/'+t+'?'+q)).results||[]).filter(o=>o.poster_path).map(o=>norm(o,type))};
const both=(m,tv,year)=>async page=>inter(...await Promise.all([disc('movie',m,page,year).catch(()=>[]),disc('series',tv,page,year).catch(()=>[])]));
async function toggleWatch(it){if(watchSet.has(it.k)){await C.del('watch',it.k);watchSet.delete(it.k)}else{await C.put('watch',{k:it.k,id:it.id,type:it.type,title:it.title,year:it.year,date:it.date,overview:it.overview,poster:it.poster,backdrop:it.backdrop,genres:it.genres,rating:it.rating,added:Date.now()});watchSet.add(it.k)}hAt=0}
/* ---- Katalog detayı ---- */
document.body.append(Object.assign(document.createElement('dialog'),{id:'cat'}));let cTurn=0;
let lastShot=null;
addEventListener('click',e=>{const i=e.target.closest?.('.card,.ps,.vx-p,#found button')?.querySelector('img');lastShot=i?{src:i.src,r:i.getBoundingClientRect(),at:Date.now()}:null},true);
function fly(){const s=lastShot;lastShot=null;if(!s||Date.now()-s.at>1500||matchMedia('(prefers-reduced-motion:reduce)').matches)return;requestAnimationFrame(()=>{const d=$('cat'),to=d?.querySelector('.art-top');if(!d?.open||!to)return;const g=el('img','vx-fly');g.src=s.src;d.append(g);const box=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'}),w=innerWidth>600?600:innerWidth;
const a=g.animate([{...box(s.r),opacity:1,borderRadius:'12px'},{...box({left:(innerWidth-w)/2,top:0,width:w,height:w*9/16}),opacity:.85,borderRadius:'0px',offset:.8},{...box({left:(innerWidth-w)/2,top:0,width:w,height:w*9/16}),opacity:0,borderRadius:'0px'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});a.onfinish=a.oncancel=()=>g.remove()})}
let trailerSound=false,trailerStop=null;
const cmdOff=x=>x.querySelector('iframe')?.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'*');
function preview(key,live,force){const born=Date.now();let rv,ready=false,state;trailerSound=false;if(!force&&localStorage.vyraTrailer==='0')return;if(!force&&(matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData))return;trailerStop?.();let dead=false,f,w,tm;
const wait=setTimeout(()=>{const d=$('cat'),top=d?.querySelector('.art-top');if(dead||!live()||!d.open||!top)return;
w=el('div','vx-tr');f=el('iframe','vx-pre');f.title='Fragman';f.allow='autoplay; encrypted-media';f.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?autoplay=1&mute=1&playsinline=1&controls=0&rel=0&fs=0&disablekb=1&iv_load_policy=3&enablejsapi=1`;
const say=o=>f.contentWindow?.postMessage(JSON.stringify(o),'*'),cmd=func=>say({event:'command',func,args:[]});
const ico=on=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>'+(on?'<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>':'<path d="M16 9l6 6M22 9l-6 6"/>')+'</svg>';
const mb=el('button','vx-mute');mb.type='button';const paintMute=()=>{mb.innerHTML=ico(trailerSound);mb.setAttribute('aria-label',trailerSound?'Sesi kapat':'Sesi aç')};paintMute();
const apply=()=>{cmd(trailerSound?'unMute':'mute');if(trailerSound)cmd('playVideo')};
mb.onclick=()=>{trailerSound=!trailerSound;paintMute();apply()};
let started=false;const msg=e=>{if(e.source!==f.contentWindow)return;let x;try{x=JSON.parse(e.data)}catch{return}const st=x.info?.playerState;if(st===undefined)return;state=st;
if(st===1){started=true;if(ready)w.classList.add('play');else rv??=setTimeout(()=>{ready=true;if(!dead&&state===1)w.classList.add('play')},force?600:Math.max(900,4000-(Date.now()-born)))}
else if(st===0)stop();
else if(st!==3){w.classList.remove('play');if(started){trailerSound=false;paintMute();cmd('mute');cmd('playVideo')}}};
addEventListener('message',msg);f.onload=()=>say({event:'listening',id:1,channel:'widget'});
const xb=el('button','vx-x','✕');xb.type='button';xb.setAttribute('aria-label','Fragmanı kapat');xb.onclick=()=>stop();
w.append(f,mb,xb);top.style.position='relative';(top.querySelector('.p3')||top).append(w);
w.off=()=>{clearTimeout(rv);removeEventListener('message',msg)};
tm=setInterval(()=>{if(!live()||!d.open||!f.isConnected||d.querySelector('video,iframe:not(.vx-pre)'))stop()},400)},force?0:1500);
const stop=()=>{dead=true;clearTimeout(wait);clearInterval(tm);if(w){const x=w;w.off();if(x.classList.contains('play')){cmdOff(x);x.classList.remove('play');setTimeout(()=>x.remove(),800)}else x.remove()}if(trailerStop===stop)trailerStop=null};trailerStop=stop}
let holdT,held=false;
function peek(node,it){let x,y;const stop=()=>clearTimeout(holdT);node.addEventListener('pointerdown',e=>{held=false;x=e.clientX;y=e.clientY;stop();holdT=setTimeout(async()=>{held=true;const d=el('dialog','vx-peek'),p=el('p','','Yükleniyor…');d.append(el('h3','',it.title),el('small','',String(it.year||'')),p,btn('Kapat',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);d.showModal();try{const m=await api(`/${tmType(it.type)}/${it.id}?language=tr-TR`);p.textContent=(m.vote_average&&m.vote_count>=50?'★ '+m.vote_average.toFixed(1)+' · ':'')+(m.genres||[]).map(g=>g.name).join(', ')+'\n'+(m.overview||'Açıklama yok.')}catch{p.textContent='Bilgi alınamadı.'}},550)});
node.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)stop()});node.addEventListener('pointerup',stop);node.addEventListener('pointercancel',stop);
node.addEventListener('click',e=>{if(held){held=false;e.preventDefault();e.stopImmediatePropagation()}},true);return node}
const newEp=(node,it)=>{if(it.type!=='series'||!watchSet.has(it.k))return;tvInfo(it.id).then(m=>{const d=m.last_episode_to_air?.air_date,p=node.querySelector('.cp');if(!p||!d||d<dayAgo(14)||d>dayAgo(0))return;const b=el('span','nep','Yeni bölüm');b.style.cssText='position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:3;white-space:nowrap;padding:4px 9px;border-radius:99px;background:#e50914;color:#fff;font:700 10.5px/1.2 system-ui;pointer-events:none';p.append(b)}).catch(()=>{})};
const basePcard=pcard;pcard=it=>{const n=basePcard(it);newEp(n,it);return peek(n,it)};
window.vxContinue=(label,list,play)=>{const f=document.createDocumentFragment(),sh=el('div','sh'),row=el('div','vx-cw');sh.append(el('h3','',label));
list.slice(0,20).forEach((x,n)=>{const hero=!n,d=Number(x.duration)||0,pos=Number(x.position)||0,pc=d>0?Math.min(99,Math.round(pos/d*100)):0,se=Number(x.season)||1,ep=Number(x.episode)||1,tv=x.type==='series';
const w=el('div',hero?'vx-hero':'vx-tile'),b=btn('',()=>play(x),'vx-art'),i=el('img');i.alt='';i.src=x.poster||'';i.onerror=()=>{i.style.visibility='hidden'};b.setAttribute('aria-label',(x.title||'İçerik')+' izlemeye devam et');b.append(i);
if(hero)b.append(el('span','vx-title',x.title||'İçerik'),el('span','vx-play','▶'));
if(pc){const t=el('span','vx-bar'),fill=el('i');fill.style.width=pc+'%';t.append(fill);b.append(t)}w.append(b);
if(hero){const code=el('small','',tv?`S${se} B${ep}`:'Film');w.append(code,el('b','',x.next?'Sıradaki bölüm':d>0?Math.max(1,Math.ceil((d-pos)/60))+' dk kaldı':'Devam et'));
api(`/${tmType(x.type)}/${x.id}?language=tr-TR`).then(m=>{if(m.backdrop_path){i.style.visibility='';i.src=IMG+'w780'+m.backdrop_path}}).catch(()=>{});
if(tv)api(`/tv/${x.id}/season/${se}/episode/${ep}?language=tr-TR`).then(m=>{if(m.name)code.textContent+=' · '+m.name}).catch(()=>{})}
row.append(w)});f.append(sh,row);return f};
async function vxtra(it,box,live){fly();try{
const t=tmType(it.type),m=await api(`/${t}/${it.id}?language=tr-TR&append_to_response=credits,videos,recommendations,release_dates,content_ratings`);if(!live())return;
const head=n=>box.append(el('h2','',n)),acts=el('div','vx-acts');
const pickV=l=>{const y=(l||[]).filter(v=>v.site==='YouTube');return y.find(v=>v.type==='Trailer')||y.find(v=>v.type==='Teaser')};
let tr=pickV(m.videos?.results);if(!tr){try{tr=pickV((await api(`/${t}/${it.id}/videos?language=en-US`)).results)}catch{}if(!live())return}
if(tr)preview(tr.key,live);
if(tr)acts.append(btn('Fragman',()=>{trailerSound=true;preview(tr.key,live,true);$('cat').scrollTo({top:0,behavior:'smooth'})}));
if(navigator.share)acts.append(btn('Paylaş',()=>navigator.share({title:it.title,url:location.href.split('#')[0]}).catch(()=>{})));
box.append(acts);
if(t==='tv'){const ss=(m.seasons||[]).filter(x=>x.season_number>0);if(ss.length){head('Bölümler');const pickS=el('select','vx-sel'),list=el('div');pickS.setAttribute('aria-label','Bölüm listesinin sezonu');for(const x of ss){const o=el('option','',x.season_number+'. Sezon');o.value=x.season_number;pickS.append(o)}let turn=0;
const load=async()=>{const my=++turn,n=pickS.value;list.textContent='Yükleniyor…';try{const d=await api(`/tv/${it.id}/season/${n}?language=tr-TR`);if(my!==turn||!live())return;list.textContent='';for(const e of d.episodes||[]){const c=el('div','vx-ep'),img=el('img'),tx=el('div');img.loading='lazy';img.alt='';if(e.still_path)img.src=IMG+'w300'+e.still_path;
tx.append(el('b','',e.episode_number+'. '+e.name),el('small','',e.runtime?e.runtime+' dk':''));
const play=btn('▶ İzle',()=>{document.querySelector('.vx-pre')?.remove();openBinge(it,Number(n),e.episode_number)});tx.append(play);
if(e.overview){const more=btn('Açıklamayı göster (spoiler olabilir)',()=>more.replaceWith(el('p','',e.overview)));tx.append(more)}
c.append(img,tx);list.append(c)}}catch{if(my===turn)list.textContent='Bölümler alınamadı. Sezonu yeniden seç.'}};
pickS.onchange=load;box.append(pickS,list);load()}}
const age=t==='movie'?(m.release_dates?.results||[]).find(r=>r.iso_3166_1==='TR')?.release_dates.find(r=>r.certification)?.certification:(m.content_ratings?.results||[]).find(r=>r.iso_3166_1==='TR')?.rating;
window.vxAgeNote?.(it.type+':'+it.id,age);const cast=(m.credits?.cast||[]).slice(0,12);
if(cast.length){head('Oyuncular');const r=el('div','vx-row');for(const p of cast){const c=el('div','vx-p'),i=el('img');i.loading='lazy';i.alt='';if(p.profile_path)i.src=IMG+'w185'+p.profile_path;c.append(p.profile_path?i:el('div','vx-noimg',p.name.charAt(0)),el('b','',p.name),el('small','',p.character||''));r.append(c)}box.append(r)}
const sim=sift(m.recommendations?.results,it.type,'rec').slice(0,12);
if(sim.length){head('Benzer yapımlar');const r=el('div','vx-row');for(const x of sim){const b=btn('',()=>openCat(x),'vx-p'),i=el('img');i.loading='lazy';i.src=x.poster;i.alt=x.title;b.append(i);r.append(b)}box.append(r)}
const dir=t==='movie'?(m.credits?.crew||[]).filter(c=>c.job==='Director'):m.created_by||[];
const info=[[t==='movie'?'Yönetmen':'Yaratıcı',dir.map(c=>c.name).join(', ')],['Ülke',(m.production_countries||[]).map(c=>{try{return new Intl.DisplayNames(['tr'],{type:'region'}).of(c.iso_3166_1)}catch{return c.name}}).join(', ')],['Yıl',it.year],['Yaş sınırı',age],['Durum',{'Released':'Yayınlandı','Ended':'Sona erdi','Returning Series':'Devam ediyor','Canceled':'İptal edildi'}[m.status]]].filter(a=>a[1]);
if(info.length){head('Bilgiler');for(const[k,v]of info)box.append(el('p','meta',k+': '+v))}
}catch{}}
/* Tomatometer: eleştirmenlerin beğenme yüzdesi. 7 gün önbellekte tutulur (günlük sorgu sınırı). */
async function rtScore(id){if(!OMDB_KEY||!/^tt\d+$/.test(id||''))return'';const key='vyra-rt:'+id;try{const h=JSON.parse(localStorage.getItem(key));if(h&&Date.now()-h.t<7*864e5)return h.v}catch{}
try{const d=await(await fetch('https://www.omdbapi.com/?i='+id+'&apikey='+encodeURIComponent(OMDB_KEY))).json();if(d.Response!=='True')return'';const v=(d.Ratings||[]).find(r=>r.Source==='Rotten Tomatoes')?.Value||'';try{localStorage.setItem(key,JSON.stringify({v,t:Date.now()}))}catch{}return v}catch{return''}}
function poster3d(top,src){const halo=el('img','p3h'),st=el('div','p3'),card=el('div','p3c'),i=el('img');top.classList.add('p3d');halo.src=i.src=src;halo.alt=i.alt='';i.onerror=()=>st.style.visibility=halo.style.visibility='hidden';card.append(i);st.append(card);top.append(halo,st);
if(localStorage.vyra3d==='0'){card.classList.add('off');return}
const set=(x,y)=>{card.style.setProperty('--ry',x*34+'deg');card.style.setProperty('--rx',-y*24+'deg');card.style.setProperty('--gx',(x+.5)*100+'%');card.style.setProperty('--gy',(y+.5)*100+'%')};
st.addEventListener('pointermove',e=>{const r=st.getBoundingClientRect();card.classList.add('drag');set(Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5)),Math.max(-.5,Math.min(.5,(e.clientY-r.top)/r.height-.5)))});
for(const n of['pointerup','pointercancel','pointerleave'])st.addEventListener(n,()=>{card.classList.remove('drag');card.removeAttribute('style')})}
async function openCat(it){const d=$('cat'),my=++cTurn;d.textContent='';await loadWatch();const top=el('div','art-top'),bk=btn('‹',()=>d.close(),'icon bk'),body=el('div','cb');bk.setAttribute('aria-label','Geri');bk.style.fontSize='28px';const im=(it.poster||it.backdrop||'').replace('/w500','/w780');if(im)poster3d(top,im);const ex=el('div','cb vx');d.append(bk,top,body,ex);vxtra(it,ex,()=>my===cTurn);if(!d.open)d.showModal();d.scrollTop=0;d.onclose=async()=>{if(hAt!==0)return;const y=scrollY,q=()=>[...document.querySelectorAll('#home .crail')],x=q().map(r=>r.scrollLeft);await renderHome(true);q().forEach((r,i)=>r.scrollLeft=x[i]||0);scrollTo(0,y)};
let det=null;const paint=async()=>{if(my!==cTurn)return;body.textContent='';const lk=await C.get('links',it.k).catch(()=>null);let lm=null;if(lk){try{lm=await req(store('meta').get(lk.mid))}catch{}if(!lm)C.del('links',it.k).catch(()=>{})}const m={...it,...(det||{})};body.append(el('h2','',m.name||it.title));const meta=[it.year||String(m.releaseInfo||'').slice(0,4),tl(it.type)];if(m.runtime)meta.push(String(m.runtime).replace(/min/,'dk'));if(m.imdbRating)meta.push('★ '+m.imdbRating);if(m.rt)meta.push('🍅 '+m.rt);const vids=(det?.videos||[]).filter(x=>x.season>0),seas=new Map();for(const x of vids){const s=seas.get(x.season)||{n:x.season,c:0,y:''};s.c++;if(!s.y&&x.released)s.y=x.released.slice(0,4);seas.set(x.season,s)}if(it.type==='series'&&seas.size)meta.push(seas.size+' sezon',vids.length+' bölüm');body.append(el('p','meta',meta.filter(Boolean).join('  •  ')));const gn=(det?.genres&&det.genres.length?det.genres:it.genres)||[];if(gn.length){const c=el('div','chp');for(const g of gn)c.append(el('span','',g));body.append(c)}body.append(el('p','desc',(det?.description||it.overview)||'Bu başlık için açıklama bulunamadı.'));const actions=el('div','detail-actions');const saved=watchSet.has(it.k),wbtn=btn(saved?'✓ Kaydedildi':'Kaydet',async()=>{await toggleWatch(it);paint()},'watch-icon'+(saved?' saved':''));wbtn.setAttribute('aria-pressed',saved);
let binge;
if(it.type==='movie'){binge=btn('▶  İzle',()=>{window.vxNow={k:'movie:'+it.id,title:it.title};openBinge(it)},'main nr detail-play')}
else{const eps=vids.slice().sort((a,b)=>(a.season-b.season)||(a.episode-b.episode)),seasons=[...new Set(eps.map(x=>x.season))],seasonSel=el('select','binge-select'),episodeSel=el('select','binge-select');seasonSel.setAttribute('aria-label','Sezon seç');episodeSel.setAttribute('aria-label','Bölüm seç');const fillEpisodes=()=>{const sn=Number(seasonSel.value);episodeSel.textContent='';for(const ep of eps.filter(x=>x.season===sn)){const op=el('option');op.value=String(ep.episode);op.textContent=`${ep.episode}. Bölüm${ep.title?' · '+ep.title:''}`;episodeSel.append(op)}};for(const sn of seasons){const op=el('option');op.value=String(sn);op.textContent=sn+'. Sezon';seasonSel.append(op)}if(seasons.length){seasonSel.value=String(seasons[0]);fillEpisodes();seasonSel.onchange=fillEpisodes}else{seasonSel.disabled=true;episodeSel.disabled=true}binge=btn('▶  Oynat',()=>{if(seasonSel.value&&episodeSel.value)openBinge(it,Number(seasonSel.value),Number(episodeSel.value))},'main nr detail-play');binge.disabled=!eps.length;const picks=el('div','episode-picks');picks.append(seasonSel,episodeSel);body.append(picks);if(!eps.length)body.append(el('p','meta','Bölüm listesi şu an alınamadı.'))}
actions.append(binge,wbtn);body.append(actions);
if(it.type==='series'&&seas.size){body.append(el('h3','','Sezonlar'));for(const s of seas.values()){const r=el('div','srow');r.append(el('b','',s.n+'. sezon'),el('span','',[s.c+' bölüm',s.y].filter(Boolean).join('  •  ')));body.append(r)}}

};await paint();
try{const raw=await api('/'+tmType(it.type)+'/'+enc(it.id)+'?language=tr-TR&append_to_response=external_ids');let videos=[];if(it.type==='series'){const seasons=(raw.seasons||[]).filter(s=>s.season_number>0);const all=await Promise.all(seasons.map(s=>api('/tv/'+it.id+'/season/'+s.season_number+'?language=tr-TR').catch(()=>null)));for(const season of all)for(const ep of season?.episodes||[])videos.push({season:ep.season_number,episode:ep.episode_number,title:ep.name,released:ep.air_date})}
det={name:raw.title||raw.name,releaseInfo:raw.release_date||raw.first_air_date,description:raw.overview,genres:(raw.genres||[]).map(g=>g.name),runtime:raw.runtime?raw.runtime+' min':raw.episode_run_time?.[0]?raw.episode_run_time[0]+' min':'',imdbRating:raw.vote_average&&raw.vote_count>=50?Number(raw.vote_average).toFixed(1):'',videos};await paint();const rt=await rtScore(raw.external_ids?.imdb_id);if(rt&&my===cTurn){det.rt=rt;await paint()}}catch{if(my===cTurn)body.append(el('p','meta','Ek ayrıntılar şu an alınamadı. Kayıtlı bilgi gösteriliyor.'))}}
async function pick(it,done){const s=open_(),all=(await req(store('meta').getAll())).sort((a,b)=>a.name.localeCompare(b.name,'tr',{numeric:true}));s.append(el('h2','','Yerel dosya seç'),el('p','meta','“'+it.title+'” ile ilişkilendirilecek. Orijinal video değişmez.'));if(!all.length)s.append(el('p','meta','Kütüphanende video yok. Önce Kütüphane’den ekle.'));for(const x of all)s.append(btn(x.name,async()=>{await C.put('links',{k:it.k,mid:x.id,at:Date.now()});s.close();done()}));s.append(btn('Vazgeç',()=>s.close()))}
/* ---- Keşfet ---- */
const D={type:'movie',g:'',q:''};let dTurn=0,dt;
function buildDiscover(){const s=$('discover');s.textContent='';const inp=el('input');inp.id='find';inp.type='search';inp.placeholder='Film veya dizi ara';inp.value=D.q;inp.setAttribute('aria-label','Film veya dizi ara');const seg=el('div','seg');seg.id='dseg';for(const[k,n]of[['movie','Filmler'],['series','Diziler']])seg.append(btn(n,()=>{D.type=k;D.q='';D.g='';buildDiscover();find()},D.type===k?'on':''));const gch=el('div','gch');gch.id='gch';const st=el('div');st.id='dst';const fd=el('div','cgrid');fd.id='found';s.append(el('h2','','Keşfet'),inp,seg,gch,st,fd);inp.oninput=()=>{D.q=inp.value.trim();clearTimeout(dt);if(D.q.length===1)return;dt=setTimeout(find,450)};manifest().then(m=>{for(const g of gopts(m,D.type))gch.append(btn(g,()=>{D.g=D.g===g?'':g;D.q='';inp.value='';gch.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.textContent===D.g));find()},D.g===g?'gc on':'gc'))}).catch(()=>{})}
find=async()=>{const my=++dTurn;if(!$('dseg'))buildDiscover();const fd=$('found'),st=$('dst');await loadWatch();net.stale=0;try{let items;if(D.q){const rs=await Promise.all(['movie','series'].map(t=>list(t,'top','search='+enc(D.q)).catch(()=>[])));items=inter(rs[0],rs[1])}else items=await list(D.type,'top',D.g?'genre='+enc(D.g):'');if(my!==dTurn)return;fd.textContent='';st.textContent='';const bar=staleBar();if(bar)st.append(bar);if(!items.length)fd.append(el('p','empty',D.q?'“'+D.q+'” için sonuç yok.':'Bu türde sonuç yok.'));else{st.append(el('p','meta',items.length+' sonuç'));fd.append(...items.map(pcard))}}catch{if(my!==dTurn)return;fd.textContent='';st.textContent='';fd.append(errCard(find))}};
/* ---- Gelişmiş arama ---- */
const F={open:false,g:[],from:'',to:'',r:'',c:'',sort:'popularity.desc',role:'title'};
const recent=()=>{try{return JSON.parse(localStorage.getItem('vx-recent'))||[]}catch{return[]}};
const remember=q=>{if(q)try{localStorage.setItem('vx-recent',JSON.stringify([q,...recent().filter(x=>x!==q)].slice(0,10)))}catch{}};
const baseBuild=buildDiscover;
buildDiscover=()=>{baseBuild();const inp=$('find'),panel=el('div','vx-f'),quick=el('div','vx-chips ob-hist'),dl=el('datalist');dl.id='vx-dl';
const run=()=>{D.q=inp.value.trim();find()},use=q=>{inp.value=q;remember(q);run()};
inp.addEventListener('change',()=>remember(inp.value.trim()));
panel.append(el('div','vx-grab'));
const ph=()=>{inp.placeholder={title:'Film veya dizi ara',actor:'Oyuncu adı yaz',director:'Yönetmen adı yaz'}[F.role]};
const sel=(label,key,opts)=>{const w=el('div','vx-line'),row=el('div','vx-chips');w.append(el('small','',label),row);
if(key==='from'||key==='to'){const n=el('select');n.setAttribute('aria-label',label);for(const[v,t]of opts){const o=el('option','',v?t:label);o.value=v;n.append(o)}n.value=F[key];n.onchange=()=>{F[key]=n.value;find()};let box=panel.querySelector('.vx-years');if(!box){w.firstChild.textContent='Yıl aralığı';row.className='vx-years';panel.append(w);box=row}box.append(n);return}
for(const[v,t]of opts){const b=btn(t,()=>{F[key]=v;for(const x of row.children)x.classList.toggle('on',x===b);if(key==='role')ph();find()},F[key]===v?'on':'');row.append(b)}panel.append(w)};
const years=[['','Tümü']];for(let y=new Date().getFullYear();y>=1990;y--)years.push([String(y),String(y)]);
sel('Arama türü','role',[['title','Başlık'],['actor','Oyuncu'],['director','Yönetmen']]);
sel('Sıralama','sort',[['popularity.desc','Popüler'],['new','Yeni'],['vote_average.desc','Puan']]);
sel('İlk yıl','from',years);sel('Son yıl','to',years);
sel('Puan','r',[['','Tümü'],['6','6+'],['7','7+'],['8','8+']]);
sel('Ülke','c',[['','Tümü'],['TR','Türkiye'],['US','ABD'],['KR','Kore'],['GB','İngiltere'],['FR','Fransa'],['ES','İspanya'],['JP','Japonya']]);
const gs=el('div','vx-chips');for(const[id,n]of Object.entries(GENRES[D.type]||GENRES.tv||{})){const b=btn(n,()=>{F.g=F.g.includes(id)?F.g.filter(x=>x!==id):[...F.g,id];b.classList.toggle('on');find()},F.g.includes(id)?'on':'');gs.append(b)}panel.append(gs,btn('Sonuçları göster',()=>{F.open=false;panel.hidden=true},'vx-done'));
panel.hidden=!F.open;const tg=btn('Filtreler',()=>{F.open=!F.open;panel.hidden=!F.open},'vx-toggle');tg.setAttribute('aria-label','Filtreler');tg.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
for(const q of recent().slice(0,6))quick.append(btn(q,()=>use(q)));
api('/trending/all/week?language=tr-TR').then(d=>{for(const x of(d.results||[]).slice(0,4)){const n=x.title||x.name;if(n)quick.append(btn('↗ '+n,()=>use(n)))}}).catch(()=>{});
$('gch').before(dl,tg,panel,quick);$('gch').hidden=true};
$('dseg')?.remove();
let moreIO=null,lastSig='',lastAt=0;const sigNow=()=>JSON.stringify([D.q,D.type,D.g,F.g,F.from,F.to,F.r,F.c,F.sort,F.role]);
window.vxFindOpen=()=>{const fd=$('found');if(fd&&fd.querySelector('.cx')&&sigNow()===lastSig&&Date.now()-lastAt<6e5)return;find()};
find=async()=>{const my=++dTurn;moreIO?.disconnect();$('vx-more')?.remove();if(!$('dseg'))buildDiscover();const fd=$('found'),st=$('dst'),type=D.type,t=tmType(type);await loadWatch();if(my!==dTurn)return;net.stale=0;
const dk=t==='movie'?'primary_release_date':'first_air_date',date=o=>o.release_date||o.first_air_date||'';
const genres=F.g.filter(g=>GENRES[type]?.[g]);
const ok=o=>{const y=date(o).slice(0,4);return(!F.from||y>=F.from)&&(!F.to||y&&y<=F.to)&&(!F.r||o.vote_average>=+F.r)&&(!genres.length||genres.some(g=>(o.genre_ids||[]).includes(+g)))};
const query=D.q,seen=new Set();let note='';
const load=async page=>{let raw,d;
if(query&&F.role!=='title'){const p=(await api('/search/person?language=tr-TR&query='+encodeURIComponent(query))).results?.[0];const cr=p?await api(`/person/${p.id}/${t}_credits?language=tr-TR`):{};raw=((F.role==='actor'?cr.cast:(cr.crew||[]).filter(c=>c.job==='Director'))||[]).filter(ok);note=p?p.name:'';if(F.c)note+=' · ülke filtresi kişi aramasında uygulanmaz'}
else if(query){d=await api(`/search/${t}?language=tr-TR&page=${page}&query=${encodeURIComponent(query)}`);raw=(d.results||[]).filter(ok);if(F.c)note='Ülke filtresi ad aramasında uygulanmaz'}
else{const q=new URLSearchParams({language:'tr-TR',page:String(page),include_adult:'false',sort_by:F.sort==='new'?dk+'.desc':F.sort,'vote_count.gte':F.sort==='vote_average.desc'?'200':'50'});if(t==='movie')q.set('with_runtime.gte','70');
if(genres.length)q.set('with_genres',genres.join('|'));if(F.c)q.set('with_origin_country',F.c);if(F.r)q.set('vote_average.gte',F.r);if(F.from)q.set(dk+'.gte',F.from+'-01-01');
const today=new Date().toISOString().slice(0,10),end=F.to?F.to+'-12-31':today;q.set(dk+'.lte',end<today?end:today);
d=await api(`/discover/${t}?${q}`);raw=d.results||[]}
if(query){const k=F.sort==='new'?date:o=>F.sort==='popularity.desc'?o.popularity:o.vote_average;raw.sort((a,b)=>k(b)>k(a)?1:k(b)<k(a)?-1:0)}
return{items:raw.map(o=>norm(o,type)).filter(i=>i.title&&i.poster&&!seen.has(i.k)&&seen.add(i.k)),pages:Math.min(d?.total_pages||1,500),total:d?.total_results}};
if(!fd.querySelector('.cx'))fd.replaceChildren(...Array.from({length:9},()=>el('div','ob-sk')));
try{const first=await load(1);if(my!==dTurn)return;lastSig=sigNow();lastAt=Date.now();
let page=1,empty=0,busy=false;const pages=first.pages;
fd.textContent='';st.textContent='';const bar=staleBar();if(bar)st.append(bar);
const count=()=>[(!query&&first.total?first.total.toLocaleString('tr'):seen.size)+' sonuç',note].filter(Boolean).join(' · '),meta=el('p','meta',count());st.append(meta);
fd.append(...first.items.map(pcard));
const none=()=>{if(!seen.size)fd.append(el('p','empty','Sonuç yok. Filtreleri azaltmayı dene.'))};
if(pages<2){none();return}
const more=el('p','meta','Yükleniyor…');more.id='vx-more';fd.after(more);
const done=()=>{moreIO.disconnect();more.remove();none()};
moreIO=new IntersectionObserver(async es=>{if(busy||my!==dTurn||!es.some(e=>e.isIntersecting))return;busy=true;
try{const r=await load(page+1);if(my!==dTurn)return;page++;empty=r.items.length?0:empty+1;fd.append(...r.items.map(pcard));meta.textContent=count();
if(page>=pages||empty>=5)done();else{moreIO.unobserve(more);moreIO.observe(more)}}
catch{if(my===dTurn){more.textContent='Devamı yüklenemedi. Dokunup tekrar dene.';more.onclick=()=>{more.textContent='Yükleniyor…';moreIO.unobserve(more);moreIO.observe(more)}}}
busy=false},{rootMargin:'800px 0px'});moreIO.observe(more)}
catch{if(my!==dTurn)return;st.textContent='';fd.textContent='';fd.append(errCard(find))}};
/* ===== Yayın platformları: hikâye daireleri + her platforma ait sayfa ===== */
const REGION='TR';
const PLATS=[
 {id:'netflix',name:'Netflix',short:'Netflix',ids:'8',re:/^netflix(?!\s*kids)/i,c:['#e50914','#6e0008'],mark:'N',logo:'/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg',core:1},
 {id:'prime',name:'Prime Video',short:'Prime',ids:'9|119',re:/^(amazon\s)?prime video/i,c:['#00a8e1','#0a2f6b'],mark:'prime',logo:'/pvske1MyAoymrs5bguRfVqYiM9a.jpg',core:1},
 {id:'disney',name:'Disney+',short:'Disney+',ids:'337',re:/^disney(\s?\+|\s?plus)/i,c:['#1b49d6','#0a1a5c'],mark:'D+',core:1},
 {id:'max',name:'HBO Max',short:'HBO Max',ids:'1899|384',re:/^(hbo\s)?max$/i,c:['#e50914','#2e2e2e'],mark:'max',core:1},
 {id:'apple',name:'Apple TV+',short:'Apple TV+',ids:'350',re:/^apple tv(\s?\+|\s?plus)(?!.*channel)/i,c:['#2b2b2e','#050505'],mark:'tv+',logo:'/2E03IAZsX4ZaUqM7tXlctEPMGWS.jpg',core:1},
 {id:'paramount',name:'Paramount+',short:'Paramount+',ids:'531',re:/^paramount(\s?\+|\s?plus)(?!.*channel)/i,c:['#0064ff','#00257a'],mark:'P+'},
 {id:'exxen',name:'Exxen',short:'Exxen',ids:'',re:/^exxen/i,c:['#d9b400','#6b5600'],mark:'E'},
 {id:'gain',name:'Gain',short:'Gain',ids:'',re:/^gain/i,c:['#ff2d55','#6b0f26'],mark:'G'},
 {id:'tabii',name:'Tabii',short:'Tabii',ids:'',re:/^tabii/i,c:['#0f9d8a','#064a41'],mark:'t'},
 {id:'blutv',name:'BluTV',short:'BluTV',ids:'',re:/^blutv$/i,c:['#0aa5ff','#04325e'],mark:'blu'},
 {id:'crunchyroll',name:'Crunchyroll',short:'Crunchyroll',ids:'283',re:/^crunchyroll$/i,c:['#f47521','#7a2c00'],mark:'CR'},
 {id:'mubi',name:'MUBI',short:'MUBI',ids:'11',re:/^mubi$/i,c:['#222','#000'],mark:'M'}
];
const PLAT_MOVIE=['Aksiyon','Komedi','Dram','Bilim Kurgu','Korku','Gerilim','Animasyon','Romantik'],PLAT_TV=['Aksiyon & Macera','Komedi','Dram','Suç','Bilim Kurgu & Fantastik','Gizem','Animasyon'];
tabs.platform='platform';
let resP=null;
/* TMDB'nin Türkiye'deki yayın platformu listesinden kimlik ve logo çözülür; liste alınamazsa sabit değerler kullanılır. */
const resolvePlats=()=>resP||(resP=(async()=>{
 const rs=await Promise.allSettled(['movie','tv'].map(t=>api('/watch/providers/'+t+'?language=tr-TR&watch_region='+REGION)));
 const ok=rs.some(r=>r.status==='fulfilled'),all=new Map();
 for(const r of rs)if(r.status==='fulfilled')for(const x of r.value.results||[])all.set(x.provider_id,x);
 for(const p of PLATS){
  if(!ok){p.avail=!!p.core;continue}
  const m=[...all.values()].filter(x=>p.re.test(x.provider_name));
  p.avail=m.length>0;
  if(m.length){p.ids=[...new Set(m.map(x=>x.provider_id))].join('|');const lg=m.find(x=>x.logo_path);if(lg)p.logo=lg.logo_path}
 }
 if(!ok)resP=null;
 return ok})());
const paintLogo=(ic,p)=>{if(!p.logo||ic.querySelector('img'))return;const i=new Image();i.alt='';i.decoding='async';i.onload=()=>{ic.textContent='';ic.append(i)};i.src=IMG+'w154'+p.logo};
const platIcon=p=>{const ic=el('span','pic');ic.style.background='linear-gradient(145deg,'+p.c[0]+','+p.c[1]+')';ic.textContent=p.mark;if(p.mark.length>2)ic.dataset.sm=1;paintLogo(ic,p);return ic};
const platCircle=p=>{const b=el('button','pstory');b.type='button';b.dataset.p=p.id;b.setAttribute('aria-label',p.name+' platformu');b.append(platIcon(p),p.short);b.onclick=()=>openPlatform(p);return b};
/* Ana sayfadaki mevcut hikâye satırına platform daireleri eklenir (satır yoksa kendi satırı kurulur). */
window.vyraAddPlatformStories=h=>{
 if(!h||!h.dataset.ok||h.querySelector('.pstory'))return;
 let st=h.querySelector('.stories');
 if(!st){const sh=el('div','sh');sh.append(el('h3','','Platformlar'));st=el('div','stories pstories');const top=h.querySelector('.hm')||h.querySelector(':scope>.cerr');if(top)top.after(sh,st);else h.prepend(sh,st)}
 if(!st.querySelector('.kstory'))st.prepend(kCircle());
 for(const p of PLATS)if(p.core||p.avail)st.append(platCircle(p));
 resolvePlats().then(()=>{
  for(const p of PLATS){const b=st.querySelector('.pstory[data-p="'+p.id+'"]');
   if(!p.avail){b?.remove();continue}
   if(!b)st.append(platCircle(p));else paintLogo(b.querySelector('.pic'),p)}
 }).catch(()=>{});
};
let pTurn=0,platY=0;
const lazy=(n,f)=>{if(!('IntersectionObserver' in window)){f();return}const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();f()}},{rootMargin:'700px 0px'});io.observe(n)};
async function openPlatform(p){
 const my=++pTurn,sec=$('platform');if(!sec)return;
 if($('home')&&!$('home').hidden)platY=scrollY;
 sec.textContent='';
 const bar=el('div','plbar'),back=btn('‹',async()=>{pTurn++;await show('home');scrollTo(0,platY)},'plback'),ttl=el('div','plt');
 back.setAttribute('aria-label','Geri');
 const ic=platIcon(p);ttl.append(el('h2','',p.name),el('small','','Filmler ve diziler'));
 bar.append(back,ic,ttl);
 const body=el('div','plbody'),sk=el('div','cerr');sk.append(el('p','meta',p.name+' içerikleri yükleniyor…'));body.append(sk);
 sec.append(bar,body);
 await show('platform');document.querySelector('nav [data-tab=home]')?.classList.add('on');
 try{await resolvePlats()}catch{}
 if(my!==pTurn)return;
 paintLogo(ic,p);
 await buildPlatform(p,body,my);
}
async function buildPlatform(p,body,my){
 await loadWatch();
 const today=new Date().toISOString().slice(0,10);
 const q=(t,sort,extra={})=>{const qs=new URLSearchParams({language:'tr-TR',page:'1',watch_region:REGION,with_watch_providers:p.ids,with_watch_monetization_types:'flatrate|free|ads',sort_by:sort,include_adult:'false',...extra});return api('/discover/'+tmType(t)+'?'+qs).then(d=>sift(d.results,t,'new'))};
 const pop=(t,n=1)=>q(t,'popularity.desc',{page:n}),top=(t,n=1)=>q(t,'vote_average.desc',{page:n,'vote_count.gte':t==='movie'?'300':'150'}),
  fresh=(t,n=1)=>q(t,t==='movie'?'primary_release_date.desc':'first_air_date.desc',{page:n,'vote_count.gte':'50',...(t==='movie'?{'with_runtime.gte':'70',without_genres:'99,10770'}:{}),[t==='movie'?'primary_release_date.lte':'first_air_date.lte']:today});
 const R=await Promise.allSettled([pop('movie'),pop('series'),top('movie'),top('series'),fresh('movie'),fresh('series')]);
 if(my!==pTurn)return;
 const v=i=>R[i].status==='fulfilled'?R[i].value:[];
 body.textContent='';
 if(R.every(r=>r.status==='rejected')){body.append(errCard(()=>openPlatform(p)));return}
   const since=new Date(Date.now()-120*864e5).toISOString().slice(0,10);
  const F2=await Promise.allSettled([q('movie','popularity.desc',{'primary_release_date.gte':since,'primary_release_date.lte':today}),q('series','popularity.desc',{'air_date.gte':since,'air_date.lte':today})]);
  if(my!==pTurn)return;
  let slides=inter(...F2.map(r=>r.status==='fulfilled'?r.value:[])).filter(x=>x.backdrop).slice(0,6);if(!slides.length)slides=inter(v(0),v(1)).filter(x=>x.backdrop).slice(0,6);
  if(slides.length){const wrap=el('div','plhero');wrap.append(heroSlider(slides,p.name+' · Gündemde'));body.append(wrap)}
const seg=el('div','seg plseg');
 for(const[k,n]of[['all','Tümü'],['movie','Filmler'],['series','Diziler']]){const bt=btn(n,()=>{for(const x of seg.children)x.classList.toggle('on',x===bt);for(const d of body.querySelectorAll('.plsec'))d.hidden=k!=='all'&&d.dataset.t!==k},k==='all'?'on':'');seg.append(bt)}
 body.append(seg);
 const section=(t,label,sets,genres)=>{
  const d=el('div','plsec');d.dataset.t=t;d.append(el('h2','plh',label));let n=0;
  for(const[title,items,more]of sets){const f=rail(title,items,'',more);if(f){d.append(f);n++}}
  if(!n)d.append(el('p','empty','Bu platformda '+label.toLowerCase()+' bulunamadı.'));
  else for(const g of genres){if(!genreId(t,g))continue;const ph=el('div','plph');d.append(ph);
   lazy(ph,async()=>{if(my!==pTurn)return;try{const get=n=>q(t,'popularity.desc',{page:n,with_genres:genreId(t,g)});const f=rail(g,await get(1),'',get);f?ph.replaceWith(f):ph.remove()}catch{ph.remove()}})}
  return d};
 body.append(section('movie','Filmler',[['Popüler',v(0),n=>pop('movie',n)],['En yüksek puanlılar',v(2),n=>top('movie',n)],['Yeni çıkanlar',v(4),n=>fresh('movie',n)]],PLAT_MOVIE),
  section('series','Diziler',[['Popüler',v(1),n=>pop('series',n)],['En yüksek puanlılar',v(3),n=>top('series',n)],['Yeni çıkanlar',v(5),n=>fresh('series',n)]],PLAT_TV));
 
}
/* ---- Keşfet: kaydırmalı fragman akışı (reels) ---- */
const KS=(p,w=22)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const KP={
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 on:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
 off:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
 mark:'<path d="M7 4h10a1 1 0 011 1v15l-6-4-6 4V5a1 1 0 011-1z"/>',
 markOn:'<path d="M7 4h10a1 1 0 011 1v15l-6-4-6 4V5a1 1 0 011-1z" fill="currentColor"/>',
 go:'<path d="M5 12h13M13 6l6 6-6 6"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
 cc:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.2 10.3a2.2 2.2 0 100 3.4M17 10.3a2.2 2.2 0 100 3.4"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'
};
const KSVG='<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5h10" opacity=".35"/><path d="M9 7h14" opacity=".65"/><rect x="6" y="10.5" width="20" height="18" rx="6" fill="#ffffff1f"/><path d="M13.5 15.5v8l7-4z" fill="#fff"/></svg>';
const kCircle=()=>{const b=el('button','kstory');b.type='button';b.setAttribute('aria-label','Keşfet: fragman akışı');const ic=el('span','pic kpic');ic.innerHTML=KSVG;b.append(ic,'Keşfet');b.onclick=()=>openKesfet();return b};
/* Fragman seçimi: önce Türkçe (dublaj/yerelleştirilmiş) fragman, yoksa İngilizce fragman + Türkçe altyazı denemesi */
const kYt=async it=>{const t=tmType(it.type);let best=null;
 for(const q of['include_video_language=tr,en&language=tr-TR','include_video_language=en&language=en-US']){
  try{const d=await api('/'+t+'/'+it.id+'/videos?'+q);
   const v=(d.results||[]).filter(x=>x.site==='YouTube'&&/^[\w-]{11}$/.test(x.key)&&(x.type==='Trailer'||x.type==='Teaser'));
   const rank=x=>(x.iso_639_1==='tr'?0:10)+(x.type==='Trailer'?0:3)+(x.official?0:1);
   v.sort((a,b)=>rank(a)-rank(b));
   if(v[0]){const c={key:v[0].key,tr:v[0].iso_639_1==='tr'};if(c.tr)return c;if(!best)best=c}
   if(best)return best}catch{}}
 return best};
const kShuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const kPost=(f,fn)=>{try{f&&f.contentWindow&&f.contentWindow.postMessage(JSON.stringify({event:'command',func:fn,args:[]}),'*')}catch{}};
/* Türkçe altyazıyı zorla: önce Türkçe parça (cc_lang_pref), yoksa mevcut parçayı YouTube'un otomatik çevirisiyle Türkçe'ye çevir. */
const kArg=(f,fn,args)=>{try{f&&f.contentWindow&&f.contentWindow.postMessage(JSON.stringify({event:'command',func:fn,args}),'*')}catch{}};
const kTr=f=>{kArg(f,'loadModule',['captions']);for(const m of['captions','cc']){kArg(f,'setOption',[m,'track',{translationLanguage:'tr'}]);kArg(f,'setOption',[m,'fontSizeIncrement',1])}};
/*kx:start*/
/* ---- Reels yardımcıları: Türkçe altyazı kaynağı (Invidious genel API + Google çeviri) ve renk paleti ---- */
const kFetch=async(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||7000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('http '+r.status);return r}finally{clearTimeout(t)}};
const KINV=['https://inv.nadeko.net','https://yewtu.be','https://invidious.nerdvpn.de','https://invidious.privacyredirect.com'];
let kInstP=null,kGood=null;const kBad=new Set();
const kInst=()=>kInstP||(kInstP=(async()=>{
 try{const c=JSON.parse(localStorage.getItem('vx-inv')||'null');if(c&&Date.now()-c.t<216e5&&c.l&&c.l.length)return c.l}catch{}
 let l=[];
 try{const j=await(await kFetch('https://api.invidious.io/instances.json?sort_by=type,health',7000)).json();
  l=j.filter(x=>x[1]&&x[1].type==='https'&&x[1].api===true&&x[1].cors!==false).map(x=>String(x[1].uri).replace(/\/+$/,'')).slice(0,6)}catch{}
 l=[...new Set([...l,...KINV])];
 try{localStorage.setItem('vx-inv',JSON.stringify({t:Date.now(),l}))}catch{}
 return l})());
const kTime=s=>{const p=s.trim().replace(',','.').split(':').map(Number);return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1]};
const kDec=t=>t.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const kVtt=txt=>{const out=[];for(const blk of String(txt).replace(/\r/g,'').split(/\n\n+/)){const ln=blk.split('\n'),i=ln.findIndex(l=>l.includes('-->'));if(i<0)continue;const m=ln[i].match(/([\d:.,]+)\s*-->\s*([\d:.,]+)/);if(!m)continue;const t=kDec(ln.slice(i+1).join(' '));if(!t)continue;const s=kTime(m[1]),e=kTime(m[2]),p=out[out.length-1];if(p&&p.t===t){p.e=Math.max(p.e,e);continue}out.push({s,e,t})}return out};
const kTrLike=c=>/[ışğüöçİŞĞÜÖÇ]/.test(c.slice(0,12).map(x=>x.t).join(' '));
const kGrab=async(base,id,tk,ex)=>{let u=tk.url?(/^https?:/.test(tk.url)?tk.url:base+tk.url):base+'/api/v1/captions/'+id+'?label='+encodeURIComponent(tk.label);if(ex)u+=(u.includes('?')?'&':'?')+ex;return kVtt(await(await kFetch(u,10000)).text())};
/* {cues,tr:true} Türkçe hazır · {cues,tr:false} çevrilecek · {none:true} altyazı yok · {err:true} kaynak ulaşılamıyor */
async function kSubs(id){
 let list=await kInst();list=[...(kGood?[kGood]:[]),...list.filter(x=>x!==kGood)].filter(x=>!kBad.has(x)).slice(0,4);
 for(const base of list){
  let j;try{j=await(await kFetch(base+'/api/v1/captions/'+id,7000)).json()}catch{kBad.add(base);continue}
  kGood=base;const caps=Array.isArray(j&&j.captions)?j.captions:[];
  if(!caps.length)return{none:true};
  const isTr=c=>/^tr/i.test(c.languageCode||''),isEn=c=>/^en/i.test(c.languageCode||''),man=c=>!/auto/i.test(c.label||'');
  const tr=caps.find(c=>isTr(c)&&man(c))||caps.find(isTr),en=caps.find(c=>isEn(c)&&man(c))||caps.find(isEn);
  try{
   if(tr){const c=await kGrab(base,id,tr);if(c.length)return{cues:c,tr:true}}
   if(en){const c=await kGrab(base,id,en,'tlang=tr');if(c.length&&kTrLike(c))return{cues:c,tr:true}}
   const o=en||caps[0],c=await kGrab(base,id,o);if(c.length)return{cues:c,tr:false};
   return{none:true}
  }catch{continue}}
 return{err:true}}
const kTc=new Map();
const kTx=t=>{if(kTc.has(t))return kTc.get(t);const p=(async()=>{const j=await(await kFetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q='+encodeURIComponent(t),6000)).json();return(j[0]||[]).map(x=>x[0]).join('').trim()})();kTc.set(t,p);p.catch(()=>kTc.delete(t));return p};
const kAt=(cues,t)=>{let lo=0,hi=cues.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(cues[m].s<=t){r=m;lo=m+1}else hi=m-1}return r};
const kWarm=(s,i)=>{if(!s.cues||s.trDone)return;for(let j=i;j<Math.min(s.cues.length,i+6);j++){const c=s.cues[j];if(c.tr!==undefined||c.p)continue;c.p=1;kTx(c.t).then(v=>{c.tr=v||null}).catch(()=>{c.tr=null})}};
const kPaint=(s,txt)=>{if(s.sh===txt||!s.capT)return;s.sh=txt;if(!txt){s.capT.classList.remove('on');return}s.capT.textContent=txt;s.capT.classList.add('on')};
/* ---- renk paleti: görselden 3 canlı ton (CORS olmazsa başlığa göre türetilir) ---- */
const kHsl=(r,g,b)=>{r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,d=M-m;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}return[h,s,l]};
const kPick=px=>{const B=Array.from({length:12},()=>({w:0,x:0,y:0}));
 for(let i=0;i<px.length;i+=4){const[h,s,l]=kHsl(px[i],px[i+1],px[i+2]);if(l<.1||l>.93||s<.12)continue;const w=(s+.15)*(1-Math.abs(l-.5)),b=B[Math.floor(h/30)%12],a=h*Math.PI/180;b.w+=w;b.x+=Math.cos(a)*w;b.y+=Math.sin(a)*w}
 const top=B.filter(b=>b.w>0).map(b=>({w:b.w,h:(Math.atan2(b.y,b.x)*180/Math.PI+360)%360})).sort((a,b)=>b.w-a.w),hs=[];
 for(const b of top){if(hs.every(h=>{const d=Math.abs(h-b.h)%360;return Math.min(d,360-d)>=38}))hs.push(b.h);if(hs.length===3)break}
 if(!hs.length)return null;while(hs.length<3)hs.push((hs[0]+(hs.length===1?42:-42)+360)%360);
 return hs.map(h=>'hsl('+Math.round(h)+' 88% 58%)')};
const kHash=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;const a=h%360;return[a,(a+48)%360,(a+300)%360].map(x=>'hsl('+x+' 88% 58%)')};
const kPal=src=>new Promise(res=>{if(!src)return res(null);let done=0;const f=v=>{if(!done){done=1;res(v)}};setTimeout(()=>f(null),4500);const im=new Image();im.crossOrigin='anonymous';
 im.onload=()=>{try{const c=document.createElement('canvas');c.width=32;c.height=18;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,32,18);f(kPick(x.getImageData(0,0,32,18).data))}catch{f(null)}};im.onerror=()=>f(null);im.src=src});
/* arka plan rengi: videonun 3 küçük resminden (başı/ortası/sonu) ortalama renk; yalnızca renk dizesi önbelleğe alınır */
const kBgC=new Map();
const kBgLoad=(id,n)=>{const k=id+n;let p=kBgC.get(k);if(p)return p;p=new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.drawImage(i,0,12,120,66,0,0,4,4);const d=x.getImageData(0,0,4,4).data;let R=0,G=0,B=0;for(let j=0;j<64;j+=4){R+=d[j];G+=d[j+1];B+=d[j+2]}R/=16;G/=16;B/=16;const m=(R+G+B)/3,q=v=>Math.max(0,Math.min(255,((v-m)*1.5+m)*.6))|0;r('rgb('+q(R)+','+q(G)+','+q(B)+')')}catch{r(null)}i.onload=i.onerror=null};i.onerror=()=>r(null);i.src='https://i.ytimg.com/vi/'+id+'/'+n+'.jpg'});kBgC.set(k,p);if(kBgC.size>9)kBgC.delete(kBgC.keys().next().value);return p};
const kBg=(s,t)=>{const L=s.du||120,n=t<L*.375?1:t<L*.625?2:3;if(s.bn===n)return;s.bn=n;kBgLoad(s.yt,n).then(c=>{if(!c||s.bn!==n||!s.el.isConnected)return;s.el.style.setProperty('--bgc',c);s.el.classList.add('fr')})};
/*kx:end*/
let kOpen=false;
async function openKesfet(){
 if(kOpen)return;kOpen=true;await loadWatch().catch(()=>{});
 const d=el('dialog');d.id='kesfet';
 const feed=el('div','kfeed'),top=el('div','ktop'),back=el('button','kb');
 back.type='button';back.setAttribute('aria-label','Kapat');back.innerHTML=KS(KP.close,20);back.onclick=()=>d.close();
 const ttl=el('div','kttl'),cnt=el('span','','');ttl.append(el('i','kdot'),el('b','','Keşfet'),cnt);
 const snd=el('button','kb');snd.type=snd.type='button';snd.setAttribute('aria-label','Sesi aç/kapat');snd.innerHTML=KS(KP.off,20);
 top.append(back,ttl,snd);
 const load=el('div','kload');load.append(el('i','kspin'),el('span','','Fragmanlar ve altyazılar hazırlanıyor…'));
 const hint=el('div','khint');hint.innerHTML=KS(KP.down,14)+'<span>Kaydırarak keşfet</span>';
 d.append(feed,top,load);document.body.append(d);
 let muted=true,active=null,mt=0,pool=[],page=1,busy=false,dead=false;const slides=[],seen=new Set();
 snd.onclick=()=>{muted=!muted;snd.innerHTML=KS(muted?KP.off:KP.on,20);if(active?.f)kPost(active.f,muted?'mute':'unMute')};
 const refill=async()=>{const r=await Promise.allSettled([list('series','top',undefined,page),list('series','imdbRating',undefined,page)]);page++;
  const a=r[0].status==='fulfilled'?kShuf(r[0].value.slice()):[],b=r[1].status==='fulfilled'?kShuf(r[1].value.slice()):[];
  for(const x of inter(a,b))if(!seen.has(x.k)&&!x.adult&&x.type==='series'){seen.add(x.k);pool.push(x)}};
 const meta=it=>[it.year,(it.genres||[]).slice(0,2).join(', ')].filter(Boolean);
 const mount=(s,pre)=>{if(s.f||dead)return;const f=document.createElement('iframe'),k=s.yt;
  f.allow='autoplay; encrypted-media; picture-in-picture';f.referrerPolicy='strict-origin-when-cross-origin';f.setAttribute('playsinline','');f.tabIndex=-1;f.title='Fragman';
  const o=/^https?:/.test(location.protocol)?'&origin='+encodeURIComponent(location.origin):'';
  /* hl/cc_*: arayüz ve altyazı dili Türkçe; dublajlı fragmanda altyazı kapalı, diğerlerinde açık istenir */
  f.src='https://www.youtube-nocookie.com/embed/'+k+'?autoplay='+(pre?0:1)+'&mute=1&controls=0&playsinline=1&loop=1&playlist='+k+'&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&hl=tr&cc_lang_pref=tr&cc_load_policy='+(s.tr||s.cues?0:1)+o;
  f.onload=()=>{
   const hs=()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:1}),'*')}catch{}if(!muted)kPost(f,'unMute')};[400,1200,2500].forEach(t=>setTimeout(()=>{if(s.f===f)hs()},t));
   if(s.native)[900,2000,3600,6000].forEach(t=>setTimeout(()=>{if(s.f===f)kTr(f)},t));
   setTimeout(()=>{if(s.f===f&&!s.pre)s.kv.classList.add('live')},3500)};
  s.f=f;s.pre=!!pre;s.paused=false;s.el.classList.remove('paused');s.kv.classList.remove('hold');s.kv.prepend(f)};
 const unmount=s=>{if(!s.f)return;s.f.remove();s.f=null;s.pre=0;s.ps=0;s.ct=null;s.sh=null;s.bn=0;s.el.classList.remove('fr');if(s.capT)s.capT.classList.remove('on');s.kv.classList.remove('live','hold');s.el.classList.remove('paused');s.pf.style.width='0'};
 const kGo=s=>{s.pre=0;if(s.f&&!s.kv.classList.contains('live'))setTimeout(()=>{if(s.f&&active===s)s.kv.classList.add('live')},3500);
  const go=()=>{if(s.f&&active===s&&!s.paused){kPost(s.f,'playVideo');if(!muted)kPost(s.f,'unMute')}};go();[250,700,1500,2600].forEach(t=>setTimeout(()=>{if(active===s&&s.ps!==1)go()},t))};
 const setActive=s=>{if(active===s)return;if(active)active.el.classList.remove('on');active=s;s.el.classList.add('on');
  const i=slides.indexOf(s),nx=slides[i+1];for(const x of slides)if(x!==s&&x!==nx)unmount(x);
  if(!s.f)mount(s);kGo(s);if(nx&&!nx.f)mount(nx,true);kWarm(s,0);
  cnt.textContent=(i+1)+'. fragman';
  if(i>=slides.length-3)more()};
 const io=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting||e.intersectionRatio<.6)continue;const s=slides.find(x=>x.el===e.target);if(!s)continue;clearTimeout(mt);mt=setTimeout(()=>{if(!dead)setActive(s)},90)}},{root:feed,threshold:[.6]});
 const build=(it,yt)=>{const s={it,yt:yt.key,tr:yt.tr,cues:yt.cues,trDone:!!(yt.cues&&!yt.needTr),native:!!yt.native,f:null,paused:false},sec=el('section','ks'),bg=el('img','kbg'),amb=el('div','kamb'),wr=el('div','kwrap'),halo=el('div','khalo'),ring=el('div','kring'),cap=el('div','kcap'),capT=el('span'),mid=el('div','kmid'),kv=el('div','kv'),po=el('img','kpost'),tap=el('div','ktap'),inn=el('div','kin');
  bg.alt=po.alt='';bg.src=po.src=it.backdrop||it.poster;
  const pi=el('div','kpi');pi.innerHTML=KS(KP.play,28);
  const bd=el('div','kbadge'+(yt.tr?' tr':''));bd.innerHTML=(yt.tr?KP&&KS(KP.mic,14):KS(KP.cc,14))+'<span>'+(yt.tr?'Türkçe':yt.native?'Altyazı: otomatik':'Türkçe altyazı')+'</span>';
  const pb=el('div','kpbar'),pf=el('i');pb.append(pf);s.pf=pf;
  kv.append(po,pi,bd,pb,tap);amb.append(el('i'),el('i'),el('i'));wr.append(halo,ring,kv);cap.append(capT);s.capT=capT;mid.append(wr,cap);
  const chips=el('div','kchips');for(const m of meta(it))chips.append(el('span','kc',m));if(it.rating)chips.append(el('span','kc star','★ '+it.rating));
  inn.append(chips,el('h2','',it.title));if(it.overview)inn.append(el('p','ko',it.overview));
  const row=el('div','kbt'),go=el('button','kgo'),sv=el('button','ksv');go.type=sv.type='button';
  go.innerHTML=KS(KP.go,20)+'<span>Diziye git</span>';
  const paint=()=>{const on=watchSet.has(it.k);sv.classList.toggle('on',on);sv.innerHTML=KS(on?KP.markOn:KP.mark,20)+'<span>'+(on?'Favorilerde':'Favorilere ekle')+'</span>'};paint();
  sv.onclick=async()=>{sv.disabled=true;try{await toggleWatch(it);paint()}catch{}sv.disabled=false};
  go.onclick=()=>{if(s.f&&!s.paused)kPost(s.f,'pauseVideo');const c=$('cat');const back=()=>{c.removeEventListener('close',back);if(s.f&&!s.paused&&d.open)kPost(s.f,'playVideo')};c.addEventListener('close',back);openCat(it)};
  row.append(go,sv);inn.append(row);
  tap.onclick=()=>{if(!s.f)return;s.paused=!s.paused;kPost(s.f,s.paused?'pauseVideo':'playVideo');sec.classList.toggle('paused',s.paused);kv.classList.toggle('hold',s.paused)};
  sec.append(bg,amb,mid,inn);s.el=sec;s.kv=kv;slides.push(s);feed.append(sec);io.observe(sec);if(slides.length===1)load.hidden=true;
  kPal(it.backdrop||it.poster).then(p=>{if(dead)return;const c=p||kHash(it.title||it.k||'');c.forEach((v,i)=>sec.style.setProperty('--c'+(i+1),v));sec.classList.add('pal')});return s};
 let errN=0,okSub=0;
 const more=async()=>{if(busy||dead)return;busy=true;
  try{let tries=0,added=0;
   while(added<4&&tries<6&&!dead){if(pool.length<6)await refill();const batch=pool.splice(0,6);if(!batch.length){tries++;continue}
    const rs=await Promise.all(batch.map(async it=>{try{const y=await kYt(it);if(!y||dead)return 0;
     if(y.tr){build(it,y);return 1}
     const sb=await kSubs(y.key);
     if(sb.cues){y.cues=sb.cues;y.needTr=!sb.tr;okSub++;build(it,y);return 1}
     if(sb.err){errN++;if(errN>=4&&!okSub){y.native=true;build(it,y);return 1}}
     return 0}catch{return 0}}));
    added+=rs.reduce((a,b)=>a+b,0);tries++}
  }catch{}
  busy=false;if(!slides.length&&!dead){load.querySelector('.kspin')?.remove();load.lastChild.textContent='Fragman bulunamadı. Bağlantını kontrol edip tekrar dene.';return}
  if(!feed.contains(hint)&&slides.length&&!feed.dataset.sc){d.append(hint)}
  load.hidden=!!slides.length};
 feed.addEventListener('scroll',()=>{if(!feed.dataset.sc&&feed.scrollTop>20){feed.dataset.sc=1;hint.remove()}},{passive:true});
 const onMsg=e=>{if(typeof e.data!=='string'||!/youtube/.test(e.origin))return;let m;try{m=JSON.parse(e.data)}catch{return}
  const s=slides.find(x=>x.f&&x.f.contentWindow===e.source);if(!s)return;
  if(m.event==='onError'){const i=slides.indexOf(s);io.unobserve(s.el);if(active===s)active=null;s.el.remove();slides.splice(i,1);if(slides.length-i<3)more();return}
  const inf=m.info;
  if(m.event==='onStateChange'&&typeof inf==='number')s.ps=inf;
  if(m.event==='infoDelivery'&&inf){if(inf.playerState!=null)s.ps=inf.playerState;if(typeof inf.currentTime==='number'){s.ct=inf.currentTime;s.ca=performance.now()}if(inf.duration>0)s.du=inf.duration}
  if(s.native&&((m.event==='onApiChange'&&(s.ap=(s.ap||0)+1)<=3)||(m.event==='onStateChange'&&inf===1&&!s.cc1&&(s.cc1=1))))setTimeout(()=>{if(s.f)kTr(s.f)},250);
  if((m.event==='onStateChange'&&inf===1)||(m.event==='infoDelivery'&&inf&&inf.playerState===1))s.kv.classList.add('live');
  if(m.event==='infoDelivery'&&inf&&inf.duration>0&&inf.currentTime>=0)s.pf.style.width=Math.min(100,inf.currentTime/inf.duration*100)+'%'};
 const onVis=()=>{if(document.hidden&&active?.f&&!active.paused)kPost(active.f,'pauseVideo');else if(!document.hidden&&active?.f&&!active.paused)kPost(active.f,'playVideo')};
 const kTick=()=>{const s=active;if(!s||s.ct==null)return;let t=s.ct;if(s.ps===1&&!s.paused)t+=(performance.now()-s.ca)/1000;kBg(s,t);if(!s.cues)return;
  const i=kAt(s.cues,t);if(i<0){kPaint(s,'');return}kWarm(s,i);const c=s.cues[i];kPaint(s,t<=c.e+.2?(s.trDone?c.t:(c.tr||'')):'')};
 const ctm=setInterval(kTick,100);let sst=0;
 feed.addEventListener('scroll',()=>{clearTimeout(sst);sst=setTimeout(()=>{if(dead)return;const h=feed.clientHeight||innerHeight,s=slides[Math.round(feed.scrollTop/h)];if(s)setActive(s)},70)},{passive:true});
 addEventListener('message',onMsg);document.addEventListener('visibilitychange',onVis);
 d.onclose=()=>{dead=true;kOpen=false;clearTimeout(mt);clearInterval(ctm);clearTimeout(sst);io.disconnect();removeEventListener('message',onMsg);document.removeEventListener('visibilitychange',onVis);for(const x of slides)unmount(x);d.remove()};
 d.showModal();more();
}
/* ---- dışa açılanlar ---- */
{const S=$('settings'),open=window._sOpen=window._sOpen||new Set(['Deneyim']);let busy=false;const acc=()=>{if(busy)return;busy=true;for(const h of S.querySelectorAll('h4.sg')){const g=h.nextElementSibling;if(!g||!g.classList.contains('sl')||h.dataset.acc)continue;h.dataset.acc=1;const n=h.textContent.trim();h.setAttribute('role','button');h.tabIndex=0;const sync=()=>{h.dataset.open=open.has(n)?1:0;g.hidden=!open.has(n)};sync();const tg=()=>{open.has(n)?open.delete(n):open.add(n);sync()};h.onclick=tg;h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}}}busy=false};new MutationObserver(acc).observe(S,{childList:true});acc()}
window.vyraCat=C;window.vyraCatClear=async()=>{await C.clear('cache');hAt=0};window.vyraCatCounts=async()=>({w:(await C.all('watch')).length,c:(await C.all('cache')).length});const sh1=show;show=async t=>{await sh1(t);if(t==='home')renderHome(false)};addEventListener('online',()=>{hAt=0;renderHome(true);if($('dseg'))find()});buildDiscover();renderHome(true);
}

