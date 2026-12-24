/* VYRA service worker: önce ağ, olmazsa önbellek.
   Yüklenen dosyalar bir sonraki açılışta kendiliğinden gelir. Yeni bir dosya eklenirse SHELL listesine de yaz. */
const CACHE='vyra-shell-v2';
const SHELL=['./','./index.html','./app.css','./ayarlar.js','./assets/03608fc096.png','./assets/23903c1637.gif','./assets/b74402f74c.png','./assets/ba07b6960e.png'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(f=>c.add(f)))).catch(()=>{}));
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
    try{
      const res=await fetch(r,{cache:'no-cache'});
      if(res&&res.ok)c.put(r,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      return (await c.match(r))||(r.mode==='navigate'&&(await c.match('./index.html')))||Response.error();
    }
  })());
});

/* ---------- PUSH BİLDİRİM (uygulama kapalıyken de gelir) ---------- */
const ICON='./icon-192.png'; /* uygulama ikonunun yolu; yoksa tarayıcı varsayılanı kullanır */
self.addEventListener('push',e=>{
  let p={};
  try{p=e.data?e.data.json():{}}catch{try{p={title:'VYRA',body:e.data.text()}}catch{}}
  const d=Object.assign({},p.notification||{},p.data||{});
  const o={body:d.body||'',icon:d.icon||ICON,badge:d.badge||ICON,data:{url:d.url||'./'}};
  if(d.tag){o.tag=d.tag;o.renotify=true}
  e.waitUntil(self.registration.showNotification(d.title||'VYRA',o));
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
