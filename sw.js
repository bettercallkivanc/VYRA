/* VYRA service worker: sayfa ve görsellerde önce önbellek; kod dosyalarında (.js, .css) önce ağ, yavaşsa ya da yoksa önbellek.
   Yüklenen dosyalar bir sonraki açılışta kendiliğinden gelir. Yeni bir dosya eklenirse SHELL listesine de yaz. */
const CACHE='vyra-shell-v75';
const SHELL=['./index.html','./vyra-tokens.css','./app.css','./vyra-components.css','./vyra-settings.css','./lg-lens.js','./ayarlar.js','./avatars.js','./uyelik.js','./oynatici.js','./katalog.js','./vyra-indirme.js','./beast-games.jpg','./assets/ata.webp','./assets/03608fc096.png','./assets/23903c1637.gif','./assets/b74402f74c.png','./assets/ba07b6960e.png','./assets/bn-neon.gif','./assets/bn-maske.jpg','./assets/bn-ofke.jpg','./assets/bn-zirh.gif','./assets/bn-scream.gif','./assets/bn-orumcek.gif','./assets/bn-deadpool.gif'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE),req=f=>new Request(f,{cache:'reload'});
    /* temel dosyalar inmezse kurulum iptal olur, eski sürüm çalışmaya devam eder */
    const core=SHELL.filter(f=>!f.startsWith('./assets/')&&!f.endsWith('.jpg'));
    await c.addAll(core.map(req));
    await Promise.allSettled(SHELL.filter(f=>!core.includes(f)).map(f=>c.add(req(f))));
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    /* ana adres ile index.html aynı sayfa: tek kopya tut ki güncelleme ikisine de yansısın */
    const home=new URL('./',self.registration.scope).pathname;
    const key=r.mode==='navigate'&&(u.pathname===home||u.pathname===home+'index.html')?'./index.html':r;
    const fresh=r.cache==='no-store'||r.cache==='reload';
    /* kod dosyaları: her açılışta sunucuya sor ki yeni sürüm kendiliğinden gelsin; 3 sn içinde gelmezse önbellek */
    if(!fresh&&/\.(js|css)$/.test(u.pathname)){
      const hit=await c.match(r);
      const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.status===200&&!res.redirected)c.put(r,res.clone()).catch(()=>{});return res});
      if(!hit)return net;
      e.waitUntil(net.catch(()=>{}));
      return Promise.race([net.then(res=>res.ok?res:hit.clone(),()=>hit.clone()),new Promise(done=>setTimeout(()=>done(hit.clone()),3000))]);
    }
    if(!fresh){const hit=await c.match(key);if(hit)return hit}
    try{
      const res=await fetch(r);
      /* güncelleme kontrolünün ?cb= istekleri önbelleği şişirmesin */
      if(res&&res.status===200&&!res.redirected&&!u.searchParams.has('cb'))c.put(key,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      return (await c.match(key))||(r.mode==='navigate'&&(await c.match('./index.html')))||Response.error();
    }
  })());
});

/* ---------- PUSH BİLDİRİM (uygulama kapalıyken de gelir) ---------- */
const ICON='./assets/ba07b6960e.png'; /* uygulama ikonunun yolu; yoksa tarayıcı varsayılanı kullanır */
self.addEventListener('push',e=>{
  let p={};
  try{p=e.data?e.data.json():{}}catch{try{p={title:'VYRA',body:e.data.text()}}catch{}}
  const d=Object.assign({},p.notification||{},p.data||{});
  const o={body:d.body||'',icon:ICON,badge:ICON,data:{url:d.url||'./'}};
  if(d.tag){o.tag=d.tag;o.renotify=true}
  e.waitUntil((async()=>{
    /* uygulama ekrandaysa içeride kart göster; iPhone her push'ta sistem bildirimi ister */
    if(!/iPhone|iPad|Macintosh/.test(navigator.userAgent)){
      const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.visibilityState==='visible'&&c.url.startsWith(self.registration.scope));
      if(open.length){open.forEach(c=>c.postMessage({vyraPush:{title:d.title||'VYRA',body:d.body||''}}));return}
    }
    await self.registration.showNotification(d.title||'VYRA',o);
  })());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{
    const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cs){if(c.url.startsWith(self.registration.scope)&&'focus' in c){await c.focus();return}}
    return self.clients.openWindow(url);
  })());
});
