/* VYRA service worker: önce ağ, olmazsa önbellek.
   index.html GitHub'a yüklendiği anda bir sonraki açılışta kendiliğinden gelir; bu dosyanın bir daha değişmesi gerekmez. */
const CACHE='vyra-shell-v1';
const SHELL=['./','./index.html'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}));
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
