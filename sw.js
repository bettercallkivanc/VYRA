
/* VYRA service worker: önce ağ, olmazsa önbellek.
   Mevcut sistem korunmuştur. */
importScripts(
  'https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js'
);

firebase.initializeApp({
  apiKey:'AIzaSyDbSr-4IF9ARbShR_qIOfPKewtcSX0pSW8',
  authDomain:'vyra-23b8b.firebaseapp.com',
  projectId:'vyra-23b8b',
  storageBucket:'vyra-23b8b.firebasestorage.app',
  messagingSenderId:'780599795605',
  appId:'1:780599795605:web:a6570f25e6e04c8e5f609c'
});

const fcm = firebase.messaging();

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

/* ---------- PUSH BİLDİRİM ---------- */
const ICON='./icon-192.png';

self.addEventListener('push',e=>{
  let p={};
  try{p=e.data?e.data.json():{}}
  catch{try{p={title:'VYRA',body:e.data.text()}}catch{}}

  /* Firebase notification payload'ını Firebase SDK'ya bırak */
  if(p.notification && p.from) return;

  const d=Object.assign({},p.notification||{},p.data||{});
  const o={
    body:d.body||'',
    icon:d.icon||ICON,
    badge:d.badge||ICON,
    data:{url:d.url||'./'}
  };
  if(d.tag){o.tag=d.tag;o.renotify=true}
  e.waitUntil(self.registration.showNotification(d.title||'VYRA',o));
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{
    const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cs){
      if(c.url.startsWith(self.registration.scope)&&'focus' in c){
        await c.focus();
        return;
      }
    }
    return self.clients.openWindow(url);
  })());
});
