/* VYRA indirme modülü. Kullanım:
   VyraIndirme.init({container, play(url,baslik,kayit), show()});
   VyraIndirme.attachPlayer(iframe, indirButonu, baslikOku);  // isteğe bağlı */
(()=>{
const CSS=".vyra-dl .btn,.vyra-dl button{cursor:pointer}.vyra-dl .dl-item{display:flex;justify-content:space-between;gap:8px;padding:10px 0}\n.ia-search{display:flex;gap:9px;margin:14px 0 8px}\n.ia-search input{flex:1;min-width:0;min-height:46px;padding:10px 13px;border:1px solid #ffffff20;border-radius:13px;background:#101018;color:#fff;font:inherit}\n.ia-search .btn{flex:none;padding:0 18px}\n.ia-results{display:grid;gap:12px;margin:12px 0 22px}\n.ia-card{display:flex;gap:12px;padding:11px;border:1px solid #ffffff16;border-radius:16px;background:#ffffff06;min-width:0}\n.ia-poster{width:72px;height:104px;flex:none;object-fit:cover;border-radius:9px;background:#171522}\n.ia-card-body{flex:1;min-width:0}\n.ia-card-body b,.ia-card-body small{display:block;overflow-wrap:anywhere}\n.ia-card-body small{font-size:11px;color:#ffffff75;margin-top:4px}\n.ia-desc{font-size:12px;color:#ffffff9a;line-height:1.4;margin:7px 0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n.ia-open{min-height:34px;padding:7px 10px;font-size:12px;margin-top:8px}\n.ia-files{margin:18px 0;padding:14px;border:1px solid #8b66ff44;border-radius:16px;background:#8b66ff0b}\n.ia-file{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #ffffff14}\n.ia-file-info{flex:1;min-width:0}\n.ia-file-info b,.ia-file-info small{display:block;overflow-wrap:anywhere}\n.ia-file-info b{font-size:12px}\n.ia-file-info small{font-size:11px;color:#ffffff75;margin-top:4px}\n.ia-file-info .ia-download-state{color:#c7b9ff;line-height:1.4}\n.ia-file-actions{display:flex;gap:6px;flex-wrap:wrap}\n.ia-file-actions button,.ia-download{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 10px;border:1px solid #ffffff24;border-radius:10px;background:#ffffff0b;color:#fff;text-decoration:none;font:500 12px system-ui}\n.ia-file-actions .ia-play{background:#8b66ff;color:white;border-color:#8b66ff}\n.ia-note{font-size:11px;line-height:1.5;color:#ffffff85;margin:12px 0 0}\n.ia-local-title{margin-top:28px;padding-top:18px;border-top:1px solid #ffffff18}\n.offline-url-card{display:grid;gap:8px;margin:14px 0 24px;padding:15px;border:1px solid #8b66ff44;border-radius:16px;background:linear-gradient(145deg,#8b66ff12,#ffffff04)}\n.offline-url-card label{font-size:12px;color:#ffffffa8;margin-top:3px}\n.offline-url-card input{width:100%;min-width:0;min-height:44px;padding:10px 12px;border:1px solid #ffffff20;border-radius:12px;background:#101018;color:#fff;font:inherit}\n.offline-url-actions{display:flex;gap:8px;flex-wrap:wrap}\n.offline-url-actions .btn{min-height:42px}\n.offline-progress>div{height:7px;border-radius:99px;background:#ffffff18;overflow:hidden}\n.offline-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8b66ff,#c4a7ff);border-radius:99px;transition:width .15s}\n.offline-progress small{display:block;color:#ffffff9a;font-size:11px;margin-top:7px}\n#bingePlayer .bp-offline{width:42px;height:42px;min-height:42px;display:grid;place-items:center;border-radius:50%;padding:0;background:linear-gradient(145deg,#ffffff24,#ffffff0c);border:1px solid #ffffff28;color:#fff;font-size:22px;flex:none}\n#bingePlayer .bp-offline:active{transform:scale(.96)}";
const HTML="<div class=\"vyra-dl\">\n <h2>Offline indirme</h2>\n <p class=\"meta\">Oynatıcıdaki İndir düğmesi önce VYRA'nın erişebildiği medya kaynağını otomatik algılamayı dener. Erişilebilir doğrudan video dosyaları bu cihaza kaydedilir; kayıtlar VYRA'nın yerel kütüphanesinde tutulur.</p>\n <div class=\"offline-url-card\">\n  <label for=\"directName\">Medya adı</label><input id=\"directName\" type=\"text\" maxlength=\"120\" placeholder=\"Film / bölüm adı\">\n  <label for=\"directUrl\">Doğrudan video bağlantısı</label><input id=\"directUrl\" type=\"url\" inputmode=\"url\" placeholder=\"https://ornek.com/video.mp4\" autocomplete=\"off\">\n  <div class=\"offline-url-actions\"><button id=\"directSave\" class=\"btn\">Bağlantıdan indir</button><button id=\"directPick\" class=\"btn\" type=\"button\">Cihazdan video seç</button><button id=\"directCancel\" class=\"btn\" hidden>İptal</button><input id=\"directFile\" type=\"file\" accept=\"video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.ogv\" hidden></div>\n  <div class=\"offline-progress\" id=\"directProgress\" hidden><div><i id=\"directProgressBar\"></i></div><small id=\"directStatus\" aria-live=\"polite\"></small></div>\n  <p class=\"ia-note\">Otomatik kaynak algılama, BingeAPI'nin VYRA'ya açıkça ilettiği veya ana sayfadan görülebilen kaynaklarla sınırlıdır. Doğrudan MP4/WebM/M4V/MOV/OGV dosyası ve sunucunun CORS izni gerekir. “Cihazdan video seç” ile iPhone Dosyalar veya bilgisayarından aldığın videoyu VYRA'nın İndirilenler bölümüne aktarabilirsin. BingeAPI iframe'i medya dosyası/manifest adresini VYRA'ya vermediği için oynatılan akışı buradan otomatik çekmek mümkün değil; oynatıcıdan gelen olaylar yalnızca süre, oynatma ve sunucu bilgisidir. DRM/korumalı akışlar desteklenmez.</p>\n </div>\n <h2>Internet Archive</h2>\n <p class=\"meta\">Internet Archive'ın açık video arşivinde ara. Yalnızca erişime açık ve indirilebilir dosyalar gösterilir; içeriklerin kullanım haklarını ayrıca kontrol et.</p>\n <div class=\"ia-search\"><input id=\"iaQuery\" type=\"search\" placeholder=\"Film, belgesel veya video ara\" aria-label=\"Internet Archive'da ara\"><button id=\"iaSearch\" class=\"btn\">Ara</button></div>\n <p id=\"iaStatus\" class=\"meta\" aria-live=\"polite\">Arşivde arama yapmak için bir başlık yaz.</p>\n <div id=\"iaResults\" class=\"ia-results\"></div>\n <div id=\"iaFiles\" class=\"ia-files\" hidden></div>\n <h2 class=\"ia-local-title\">Cihaza kaydedilenler</h2><p class=\"meta\">Internet Archive dosyasını Safari üzerinden indirip ardından Kütüphane bölümünden VYRA'ya ekleyebilirsin.</p>\n <div id=\"dlList\"></div>\n</div>";
let db,opts={},refresh=()=>{},ready;
const $=id=>document.getElementById(id);
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,m='readonly')=>db.transaction(n,m).objectStore(n);
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null&&x!=='')n.textContent=x;return n};
function smart(n){const s=n.replace(/\.(mp4|m4v|mov|mkv|avi|webm)$/i,'').replace(/[._]+/g,' ').trim(),res=s.match(/\b(2160|1440|1080|720|480)p\b/i)?.[0];
const m=s.match(/^(.+?)[\s-]*\b(?:s(\d{1,2})\s*e(\d{1,3})|(\d{1,2})x(\d{2})\b|season\s*(\d+)\s*episode\s*(\d+)|(\d+)\.?\s*sezon\s*(\d+)\.?\s*bölüm|()(\d+)\.?\s*bölüm)/i);
if(m){const g=m.slice(2).filter(v=>v!==undefined);return{show:m[1].trim(),season:+g[0]||1,ep:+g[1],res}}
const y=s.match(/^(.+?)[\s(\[]+((?:19|20)\d\d)\b/);return{title:(y?y[1]:s.replace(/\b(2160p|1440p|1080p|720p|480p|web-?dl|webrip|bluray|x26[45]|hdtv)\b.*$/i,'')).trim()||s,year:y?.[2],res}}
function probe(file,at=.2){return new Promise(ok=>{const t=document.createElement('video'),u=URL.createObjectURL(file);let done=false;
const end=(poster='')=>{if(done)return;done=true;const r={poster,dur:isFinite(t.duration)?t.duration:0,w:t.videoWidth,h:t.videoHeight};t.removeAttribute('src');t.load();URL.revokeObjectURL(u);ok(r)};
t.muted=true;t.playsInline=true;t.preload='auto';
t.onloadeddata=()=>{if(isFinite(t.duration))t.currentTime=t.duration*at;else end()};
t.onseeked=()=>{const c=document.createElement('canvas');c.width=Math.min(960,t.videoWidth)||960;c.height=c.width*t.videoHeight/t.videoWidth||540;c.getContext('2d').drawImage(t,0,0,c.width,c.height);end(c.toDataURL('image/jpeg',.75))};
t.onerror=()=>end();setTimeout(end,9000);t.src=u;t.load();t.play().then(()=>t.pause()).catch(()=>{})})}
const both=f=>new Promise((ok,no)=>{const t=db.transaction(['files','meta'],'readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);f(t.objectStore('files'),t.objectStore('meta'))});
const ensurePersist=async()=>{try{if(navigator.storage?.persist&&!(await navigator.storage.persisted?.()))await navigator.storage.persist()}catch{}};
async function verifyStored(id,f){const g=await req(store('files').get(id));if(!g||g.size!==f.size)throw new Error('verify');await g.slice(0,65536).arrayBuffer();await g.slice(Math.max(0,g.size-65536)).arrayBuffer()}
function btn(t,f,c){const b=el('button',c,t);b.onclick=f;return b}
const IC={plus:'<path d="M12 5v14M5 12h14"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',redo:'<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'};
const openDB=()=>new Promise((ok,no)=>{const o=indexedDB.open(opts.dbName||'sinemam',1);o.onupgradeneeded=()=>{o.result.createObjectStore('meta',{keyPath:'id'});o.result.createObjectStore('files')};o.onsuccess=()=>ok(db=o.result);o.onerror=()=>no(o.error)});
const open=(url,name,meta)=>opts.play(url,name,meta);
async function openLocal(x){const f=await req(store('files').get(x.id));if(!f)throw new Error('yok');open(URL.createObjectURL(f),x.name,x)}
function defaultPlay(url,name){window.open(url,'_blank')}

async function init(o={}){
 if(ready)return ready;
 opts={play:defaultPlay,show:()=>o.container.scrollIntoView(),...o};
 return ready=(async()=>{
  await openDB();
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  opts.container.innerHTML=HTML;

/* Internet Archive catalog integration. Search and metadata are public JSON APIs.
   Binary files are opened through Archive's own download endpoint; they are not
   fetched into IndexedDB because Archive data-node downloads do not provide browser CORS. */
(()=>{
 const q=$('iaQuery'),status=$('iaStatus'),results=$('iaResults'),filesBox=$('iaFiles');
 const videoExt=/\.(mp4|m4v|mov|webm|ogv|avi|mkv)$/i;
 const fmtBytes=n=>{const v=Number(n)||0;return v>=1e9?(v/1e9).toFixed(2)+' GB':v>=1e6?(v/1e6).toFixed(1)+' MB':v>=1024?(v/1024).toFixed(0)+' KB':'Boyut bilinmiyor'};
 const safeText=x=>String(x??'').trim();
 let iaTurn=0;
 function iaFileUrl(id,name){return 'https://archive.org/download/'+encodeURIComponent(id)+'/'+name.split('/').map(encodeURIComponent).join('/')}
 function iaCard(item){
  const card=el('article','ia-card'),img=el('img','ia-poster'),body=el('div','ia-card-body');
  img.loading='lazy';img.alt='';img.src='https://archive.org/services/img/'+encodeURIComponent(item.identifier);img.onerror=()=>{img.style.visibility='hidden'};
  body.append(el('b','',safeText(item.title)||item.identifier),el('small','', [item.year,item.identifier].filter(Boolean).join(' · ')));
  if(item.description)body.append(el('p','ia-desc',safeText(item.description).slice(0,180)));
  body.append(btn('Dosyaları ve oynatmayı gör',()=>iaLoadItem(item),'ia-open'));
  card.append(img,body);return card;
 }
 async function iaSearch(){
  const term=q.value.trim();if(!term){status.textContent='Aramak için bir film veya video adı yaz.';return}
  const turn=++iaTurn;results.textContent='';filesBox.hidden=true;filesBox.textContent='';status.textContent='Internet Archive aranıyor…';
  try{
   const params=new URLSearchParams();
   params.set('q','mediatype:movies AND title:"'+term.replace(/["\\]/g,' ')+'"');
   ['identifier','title','year','description','downloads'].forEach(f=>params.append('fl[]',f));
   params.set('rows','24');params.set('page','1');params.set('output','json');params.append('sort[]','downloads desc');
   const r=await fetch('https://archive.org/advancedsearch.php?'+params.toString(),{headers:{accept:'application/json'}});
   if(!r.ok)throw new Error('HTTP '+r.status);const data=await r.json();if(turn!==iaTurn)return;
   const docs=data?.response?.docs||[];results.textContent='';
   if(!docs.length){status.textContent='Bu aramada video bulunamadı. Daha kısa veya İngilizce bir başlık deneyebilirsin.';return}
   status.textContent=(data.response.numFound||docs.length).toLocaleString('tr-TR')+' arşiv sonucu · ilk '+docs.length+' kayıt';
   results.append(...docs.map(iaCard));
  }catch(e){if(turn!==iaTurn)return;status.textContent='Arşive ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.';}
 }
 async function iaDownloadToVYRA(item,file,state){
  const fileName=safeText(file.name),url=iaFileUrl(item.identifier,fileName);
  state.textContent='İndirme hazırlanıyor…';
  try{
   await ensurePersist();
   const expected=Number(file.size)||0,estimate=await navigator.storage?.estimate?.().catch(()=>null);
   if(expected&&estimate?.quota&&expected>Math.max(0,estimate.quota-(estimate.usage||0))*.9)throw new Error('Cihazda bu dosya için yeterli boş alan görünmüyor.');
   const response=await fetch(url,{mode:'cors',credentials:'omit'});
   if(!response.ok)throw new Error('Dosya sunucudan alınamadı (HTTP '+response.status+').');
   const type=(response.headers.get('content-type')||'').toLowerCase();
   if(type.includes('text/html')||type.includes('mpegurl')||type.includes('dash+xml'))throw new Error('Bu kayıt doğrudan video dosyası değil.');
   const total=Number(response.headers.get('content-length'))||expected;let blob;
   if(response.body?.getReader){
    const reader=response.body.getReader(),chunks=[];let received=0;
    while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.byteLength;
     state.textContent=total?`İndiriliyor · ${(received/1048576).toFixed(1)} / ${(total/1048576).toFixed(1)} MB · %${Math.min(99,Math.round(received/total*100))}`:`İndiriliyor · ${(received/1048576).toFixed(1)} MB`;
    }
    blob=new Blob(chunks,{type:type.startsWith('video/')?type:'video/mp4'});
   }else blob=await response.blob();
   if(!blob.size)throw new Error('İndirilen dosya boş.');
   const probeResult=await probe(blob),parsed=smart(fileName),id=Date.now()+Math.random().toString(36).slice(2);
   const title=safeText(item.title||item.identifier);
   const meta={...parsed,...probeResult,id,name:title,orig:fileName,size:blob.size,added:Date.now(),pos:0,bad:!probeResult.w,downloaded:true,sourceHost:'archive.org',sourceId:item.identifier};
   await both((files,metas)=>{files.put(blob,id);metas.put(meta)});
   try{await verifyStored(id,blob)}catch(err){await both((files,metas)=>{files.delete(id);metas.delete(id)}).catch(()=>{});throw new Error('Dosya cihazda doğrulanamadı; kayıt tamamlanmadı.');}
   state.textContent=`VYRA’ya kaydedildi · ${fmtBytes(blob.size)}`;
   refresh();
  }catch(err){
   const msg=err?.message||'İndirme başarısız.';
   state.textContent=msg==='Failed to fetch'?'Tarayıcı bu kaynağa doğrudan erişemedi (CORS). “Arşivden indir” bağlantısını kullan.':msg;
  }
 }
 async function iaLoadItem(item){
  filesBox.hidden=false;filesBox.textContent='';filesBox.append(el('h3','',safeText(item.title)||item.identifier),el('p','meta','Dosyalar kontrol ediliyor…'));
  try{
   const r=await fetch('https://archive.org/metadata/'+encodeURIComponent(item.identifier),{headers:{accept:'application/json'}});
   if(!r.ok)throw new Error('HTTP '+r.status);const data=await r.json();
   if(!data?.metadata)throw new Error('Kayıt bulunamadı');
   filesBox.textContent='';filesBox.append(el('h3','',safeText(data.metadata.title)||item.title||item.identifier));
   if(data.metadata['access-restricted-item']){filesBox.append(el('p','empty','Bu arşiv kaydı erişim kısıtlamalı. VYRA indirme veya oynatma bağlantısı göstermiyor.'));return}
   const candidates=(data.files||[]).filter(f=>{
    const name=safeText(f.name),format=safeText(f.format).toLowerCase(),priv=String(f.private||'').toLowerCase();
    return videoExt.test(name)&&priv!=='true'&&priv!=='1'&&!format.includes('stream only')&&String(f.source||'')!=='metadata';
   }).sort((a,b)=>(Number(a.size)||Infinity)-(Number(b.size)||Infinity));
   if(!candidates.length){filesBox.append(el('p','empty','Bu kayıtta VYRA’nın açabileceği, herkese açık MP4/WebM/MOV/AVI/MKV dosyası bulunamadı. Bazı kayıtlar yalnızca çevrimiçi akış sunabilir.'));return}
   filesBox.append(el('p','meta',candidates.length+' uygun video dosyası bulundu.'));
   for(const f of candidates){
    const row=el('div','ia-file'),info=el('div','ia-file-info'),actions=el('div','ia-file-actions'),state=el('small','ia-download-state','');
    info.append(el('b','',f.name),el('small','',[safeText(f.format),fmtBytes(f.size)].filter(Boolean).join(' · ')),state);
    const url=iaFileUrl(item.identifier,f.name);
    actions.append(btn('▶ Oynat',()=>{filesBox.hidden=true;open(url,safeText(data.metadata.title||item.title)+' · '+f.name,null)},'ia-play'));
    actions.append(btn('VYRA’ya indir',()=>iaDownloadToVYRA(item,f,state),'ia-save'));
    const a=el('a','ia-download','Arşivden indir');a.href=url;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',f.name+' dosyasını Internet Archive üzerinden indir');actions.append(a);
    row.append(info,actions);filesBox.append(row);
   }
   const note=el('p','ia-note','“VYRA’ya indir” dosyayı doğrudan bu cihazın VYRA çevrimdışı kütüphanesine kaydetmeyi dener; yüzde ve boyut bilgisi gösterir. Sunucu tarayıcıdan dosya erişimine izin vermezse “Arşivden indir” bağlantısı kullanılabilir.');filesBox.append(note);
  }catch(e){filesBox.textContent='';filesBox.append(el('p','empty','Dosya bilgileri alınamadı. Bu kayıt kaldırılmış, kısıtlanmış veya geçici olarak erişilemez olabilir.'))}
 }
 $('iaSearch').addEventListener('click',iaSearch);q.addEventListener('keydown',e=>{if(e.key==='Enter')iaSearch()});
 refresh=()=>{
  const box=$('dlList');if(!box)return;box.textContent='';
  req(store('meta').getAll()).then(all=>{const items=all.filter(x=>x.downloaded).sort((a,b)=>(b.added||0)-(a.added||0));
   if(!items.length){box.append(el('p','empty','Henüz VYRA’ya aktarılmış indirme yok.'));return}
   const groups=new Map();for(const x of items){const key=x.show?`${x.show} · ${x.season||1}. Sezon`:'Filmler';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
   for(const [name,list] of groups){box.append(el('h3','',name));for(const x of list){const row=el('div','dl-item'),info=el('div','dl-info'),actions=el('div','dl-actions');info.append(el('b','',x.name),el('small','',[x.show?`${x.season||1}. Sezon · ${x.episode||'?'} . Bölüm`:'Film',fmtBytes(x.size||0)].join(' · ')));actions.append(btn('Oynat',async()=>{try{await openLocal(x)}catch{alert('Video dosyası bulunamadı.')}}),btn('Sil',async()=>{if(!confirm('Bu indirme cihazdan silinsin mi?'))return;await both((f,m)=>{f.delete(x.id);m.delete(x.id)});refresh()}));row.append(info,actions);box.append(row)}}
  }).catch(()=>box.append(el('p','empty','İndirme listesi okunamadı.')));
 };
})();


/* Offline indirme: yalnızca kullanıcının yetkili olduğu, CORS izinli doğrudan video dosyaları. */
(()=>{
 const nameEl=$('directName'),urlEl=$('directUrl'),saveBtn=$('directSave'),cancelBtn=$('directCancel'),progress=$('directProgress'),bar=$('directProgressBar'),status=$('directStatus');
 if(!nameEl||!urlEl||!saveBtn)return;
 let controller=null;
 const fmt=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':n>=1e6?(n/1e6).toFixed(1)+' MB':(n/1024).toFixed(0)+' KB';
 const reset=()=>{controller=null;saveBtn.disabled=false;saveBtn.textContent='Cihaza indir';cancelBtn.hidden=true;};
 cancelBtn.addEventListener('click',()=>{controller?.abort();status.textContent='İndirme iptal edildi.';reset()});
 saveBtn.addEventListener('click',async()=>{
  if(controller)return;
  let u;try{u=new URL(urlEl.value.trim())}catch{status.textContent='Geçerli bir bağlantı gir.';progress.hidden=false;return}
  if(u.protocol!=='https:'){status.textContent='Güvenlik için HTTPS bağlantısı gerekli.';progress.hidden=false;return}
  if(!/\.(mp4|m4v|mov|webm|ogv)(?:$|[?#])/i.test(u.href)){status.textContent='Bu alan doğrudan MP4, M4V, MOV, WebM veya OGV dosyası bekliyor. BingeAPI iframe adresi ya da M3U8/DASH oynatma listesi burada çalışmaz.';progress.hidden=false;return}
  const title=(nameEl.value.trim()||decodeURIComponent(u.pathname.split('/').pop()||'Offline video')).slice(0,120);
  controller=new AbortController();saveBtn.disabled=true;saveBtn.textContent='İndiriliyor…';cancelBtn.hidden=false;progress.hidden=false;bar.style.width='0%';status.textContent='Bağlantı kontrol ediliyor…';
  try{
   ensurePersist();
   const response=await fetch(u.href,{mode:'cors',credentials:'omit',signal:controller.signal,redirect:'follow'});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const type=(response.headers.get('content-type')||'').toLowerCase();
   if(type.includes('text/html')||type.includes('mpegurl')||type.includes('dash+xml'))throw new Error('Bu adres doğrudan video dosyası değil.');
   const total=Number(response.headers.get('content-length'))||0;
   const estimate=await navigator.storage?.estimate?.().catch(()=>null);
   if(total&&estimate?.quota&&total>Math.max(0,estimate.quota-(estimate.usage||0))*.9)throw new Error('Cihazın tarayıcı depolama alanı bu dosya için yetersiz görünüyor.');
   let blob;
   if(response.body?.getReader){
    const reader=response.body.getReader(),chunks=[];let received=0;
    while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.byteLength;
     if(total){const pct=Math.min(99,received/total*100);bar.style.width=pct+'%';status.textContent=`İndiriliyor · ${fmt(received)} / ${fmt(total)} (${Math.round(pct)}%)`}
     else status.textContent=`İndiriliyor · ${fmt(received)}`;
    }
    blob=new Blob(chunks,{type:type.startsWith('video/')?type:'video/mp4'});
   }else blob=await response.blob();
   if(!blob.size)throw new Error('İndirilen dosya boş.');
   const estimateAfter=await navigator.storage?.estimate?.().catch(()=>null);
   if(estimateAfter?.quota&&(estimateAfter.usage||0)+blob.size>estimateAfter.quota*.95)throw new Error('Tarayıcı depolama kotası yetersiz.');
   const fileName=decodeURIComponent(u.pathname.split('/').pop()||title+'.mp4');
   const probeResult=await probe(blob);
   const parsed=smart(title+'.mp4');
   const id=Date.now()+Math.random().toString(36).slice(2);
   const meta={...parsed,...probeResult,id,name:title,orig:fileName,size:blob.size,added:Date.now(),pos:0,bad:!probeResult.w,downloaded:true,sourceHost:u.host};
   await both((files,metas)=>{files.put(blob,id);metas.put(meta)});
   try{await verifyStored(id,blob)}catch(err){await both((files,metas)=>{files.delete(id);metas.delete(id)}).catch(()=>{});throw new Error('Dosya cihazda doğrulanamadı; kayıt tamamlanmadı.')}
   bar.style.width='100%';status.textContent=`Tamamlandı · ${fmt(blob.size)} · İndirilenler listesine eklendi.`;
   urlEl.value='';nameEl.value='';refresh();
  }catch(err){status.textContent=err.name==='AbortError'?'İndirme iptal edildi.':err.message==='Failed to fetch'?'İndirme başarısız. Sunucu CORS izni vermiyor veya bağlantı engellendi.':(err.message||'İndirme başarısız.');}
  finally{reset()}
 });
 const pickBtn=$('directPick'),fileInput=$('directFile');
 pickBtn?.addEventListener('click',()=>fileInput?.click());
 fileInput?.addEventListener('change',async()=>{
  const file=fileInput.files?.[0];if(!file)return;
  progress.hidden=false;bar.style.width='0%';pickBtn.disabled=true;saveBtn.disabled=true;
  status.textContent='Dosya VYRA kütüphanesine aktarılıyor…';
  try{
   if(!file.size)throw new Error('Seçilen dosya boş.');
   const ext=(file.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'';
   const allowed=['mp4','m4v','mov','webm','ogv','mkv','avi'];
   if(!file.type.startsWith('video/')&&!allowed.includes(ext))throw new Error('Video dosyası seçmelisin.');
   await ensurePersist();
   const probeResult=await probe(file),parsed=smart(file.name);
   const id=Date.now()+Math.random().toString(36).slice(2);
   const meta={...parsed,...probeResult,id,name:(nameEl.value.trim()||file.name).slice(0,120),orig:file.name,size:file.size,added:Date.now(),pos:0,bad:!probeResult.w,downloaded:true,sourceHost:'Cihazdan aktarıldı'};
   await both((files,metas)=>{files.put(file,id);metas.put(meta)});
   await verifyStored(id,file);
   bar.style.width='100%';status.textContent=`Aktarıldı · ${fmt(file.size)} · İndirilenler listesine eklendi.`;
   fileInput.value='';nameEl.value='';
   refresh();
  }catch(err){status.textContent=err.message||'Dosya aktarılamadı.'}
  finally{pickBtn.disabled=false;saveBtn.disabled=false;}
 });
})();

  refresh();
 })();
}

function attachPlayer(frame,button,getTitle=()=>'VYRA video'){
 const shim={bingeOffline:button,bingeTitle:{get textContent(){return getTitle()}}};
 {
 const document={getElementById:id=>shim[id]||window.document.getElementById(id),querySelector:q=>window.document.querySelector(q)};
 const downloadsTab=null;
/* VYRA içi otomatik kaynak algılama. Harici eklenti gerekmez.
     Yalnızca oynatıcının açıkça paylaştığı veya ana sayfa performans
     kayıtlarında görülebilen HTTPS medya URL'leri kabul edilir. */
  const vyraStreamState={candidate:null,seenAt:0};
  const classifyStream=(raw)=>{
    if(typeof raw!=='string'||raw.length>4096)return null;
    let u;try{u=new URL(raw,location.href)}catch{return null}
    if(u.protocol!=='https:'||u.hostname===location.hostname)return null;
    const path=(u.pathname+u.search).toLowerCase();
    let kind='';
    if(/\.(m3u8)(?:$|[?&])/i.test(path)||/mpegurl/i.test(path))kind='hls';
    else if(/\.(mpd)(?:$|[?&])/i.test(path)||/dash\+xml/i.test(path))kind='dash';
    else if(/\.(mp4|m4v|mov|webm|ogv)(?:$|[?&])/i.test(path))kind='file';
    else if(/^blob:/i.test(raw))kind='blob';
    return kind?{url:u.href,kind,host:u.host,at:Date.now()}:null;
  };
  const scanPayload=(value,depth=0)=>{
    if(depth>5||value==null)return null;
    if(typeof value==='string')return classifyStream(value);
    if(Array.isArray(value)){for(const x of value){const c=scanPayload(x,depth+1);if(c)return c}return null}
    if(typeof value==='object'){
      for(const [k,v] of Object.entries(value)){
        if(/url|src|file|manifest|stream|source|media/i.test(k)){const c=scanPayload(v,depth+1);if(c)return c}
      }
      for(const v of Object.values(value)){const c=scanPayload(v,depth+1);if(c)return c}
    }
    return null;
  };
  const rememberStream=(candidate)=>{if(candidate){vyraStreamState.candidate=candidate;vyraStreamState.seenAt=Date.now();}};
  const scanVisibleResources=()=>{
    try{
      const entries=performance.getEntriesByType('resource').slice(-500).reverse();
      for(const entry of entries){const c=classifyStream(entry.name);if(c&&c.kind!=='blob'){rememberStream(c);return c}}
    }catch{}
    return null;
  };
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||!event.data)return;
    const candidate=scanPayload(event.data);
    if(candidate)rememberStream(candidate);
  });
  document.getElementById('bingeOffline').addEventListener('click',()=>{
    const title=(document.getElementById('bingeTitle')?.textContent||'VYRA video').replace(/^VYRA\s*[·|—-]\s*/,'').trim();
    const name=document.getElementById('directName'),url=document.getElementById('directUrl');
    const status=document.getElementById('directStatus'),progress=document.getElementById('directProgress');
    
    const candidate=(vyraStreamState.candidate&&Date.now()-vyraStreamState.seenAt<120000?vyraStreamState.candidate:null)||scanVisibleResources();
    if(name&&!name.value)name.value=title;
    if(candidate?.kind==='file'){
      if(url)url.value=candidate.url;
      opts.show();
      if(progress){progress.hidden=false;status.textContent='VYRA oynatıcı kaynağı algıladı: '+candidate.host+'. İndirme başlatılıyor…';}
      const save=document.getElementById('directSave');
      if(save)setTimeout(()=>save.click(),80);
      return;
    }
    opts.show();
    if(progress)progress.hidden=false;
    if(candidate?.kind==='hls'||candidate?.kind==='dash'){
      if(url)url.value=candidate.url;
      status.textContent=(candidate.kind==='hls'?'HLS (.m3u8)':'DASH (.mpd)')+' kaynağı algılandı. Bu sürümün yerel kayıt motoru henüz segmentleri tek video dosyasına dönüştürmediği için indirme başlatılmadı. DRM/şifreli akışlar desteklenmez.';
    }else if(candidate?.kind==='blob'){
      status.textContent='Oynatıcı geçici bir BLOB kaynağı kullanıyor. Bu adres tek başına indirilebilir bir video dosyası değildir; gerçek manifest veya medya URL’si paylaşılmadı.';
    }else{
      status.textContent='VYRA oynatıcıdan indirilebilir bir medya adresi alamadı. BingeAPI iframe’i kaynak URL’sini ana uygulamaya açıklamadığında tarayıcı güvenliği bunu engeller. Bu durumda uygulama içinden otomatik indirme teknik olarak mümkün değildir; sahte/boş dosya indirmesi başlatılmadı.';
    }
  });
  
 }
}
window.VyraIndirme={init,attachPlayer,refresh:()=>refresh()};
})();
