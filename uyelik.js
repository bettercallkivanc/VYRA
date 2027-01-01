
const $=id=>document.getElementById(id),auth=$('vyra-auth'),LS=localStorage,V='13.5.0';
const cfg={apiKey:"AIzaSyDbSr-4IF9ARbShR_qIOfPKewtcSX0pSW8",authDomain:"vyra-23b8b.firebaseapp.com",projectId:"vyra-23b8b",storageBucket:"vyra-23b8b.firebasestorage.app",messagingSenderId:"780599795605",appId:"1:780599795605:web:a6570f25e6e04c8e5f609c"};
const VAPID_PUBLIC_KEY="BCYmxhhycOEKuAa1_3Ka6J7SbIaWbb0WIOPvH-qFlB8Rm4NXx2UCMNJmsJ-AC2lCbS_H4kWytl6NRmGHiSwWkcY";
const show=w=>{for(const s of ['login','welcome','admin-login','admin-panel'])$('va-'+s).hidden=s!==w;$('va-card').classList.toggle('wide',w==='admin-panel');auth.classList.remove('winter')};
const adminOpen=()=>!$('va-admin-panel').hidden||!$('va-admin-login').hidden;
const say=t=>{$('va-message').textContent=t;const g=$('va-ban-gif');if(g)g.hidden=!/engellendi/i.test(t||'')},asay=t=>$('va-admin-message').textContent=t;
const lock=t=>{if(adminOpen()){say(t);return}auth.hidden=false;show('login');say(t)};
(async()=>{
let A,U,F,M;
try{[A,U,F,M]=await Promise.all(['app','auth','firestore','messaging'].map(n=>import(`https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`)));}
catch{if(LS.vcode&&!LS.vban)auth.hidden=true;else say('İnternet bağlantısı gerekli.');return}
const {doc,getDoc,setDoc,updateDoc,deleteDoc,collection,getDocs,onSnapshot,serverTimestamp:now,runTransaction,Timestamp}=F;
const app=A.initializeApp(cfg),me=U.getAuth(app),db=F.getFirestore(app),pushMessaging=M.getMessaging(app);
const PUSH_FLAG='vyraPushEnabled',PUSH_ASK='vyraPushAsked';
const lsGet=k=>{try{return localStorage.getItem(k)}catch{return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const pushDone=()=>lsGet(PUSH_FLAG)==='1';
const pushOK=()=>'Notification' in window&&'serviceWorker' in navigator;
const PUSH_BELL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';
const PUSH_CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/* Cihaz anahtarını alır ve cihaz belgesine yazar (belge yoksa oluşturur). */
const registerPush=async(fresh)=>{
 const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
 await navigator.serviceWorker.ready;
 /* İzin ayarlardan kapatılıp açıldıysa eski abonelik ölmüş olabilir: abonelik yoksa ya da daha önce reddedildiyse anahtarı baştan al. */
 let sub=null;try{sub=await registration.pushManager.getSubscription()}catch{}
 if(fresh||!sub){try{await M.deleteToken(pushMessaging)}catch{}}
 const token=await M.getToken(pushMessaging,{vapidKey:VAPID_PUBLIC_KEY,serviceWorkerRegistration:registration});
 if(!token)throw new Error('FCM cihaz anahtarı alınamadı.');
 if(!ref||!me.currentUser)throw new Error('Önce aktivasyon kodunla giriş yapmalısın.');
 await setDoc(ref,{fcmToken:token,fcmTokenUpdatedAt:now(),pushEnabled:true},{merge:true});
 lsSet(PUSH_FLAG,'1');lsSet(PUSH_ASK,'0');return token};
/* İzin zaten verilmişse düğmeye gerek yok: her açılışta sessizce kaydeder, anahtar yenilenmiş olsa bile admin listesi doğru kalır. */
const pushErr=e=>{const c=String((e&&e.code)||''),m=String((e&&e.message)||'');
 if(/permission-denied/.test(c+m))return 'Sunucu kaydı reddetti (permission-denied). Firestore kuralları devices belgesine fcmToken yazmaya izin vermiyor olabilir.';
 return (m||'Bildirim açılamadı.')+(c&&!m.includes(c)?' ('+c+')':'')};
/* Sonuç: null = izin yok / destek yok, {ok:true} = kaydedildi, {ok:false,err} = izin var ama kayıt başarısız (kullanıcıya gösterilir). */
const syncPush=async()=>{
 if(!pushOK()||Notification.permission!=='granted')return null;
 try{await registerPush(lsGet(PUSH_ASK)==='1'||!pushDone());return{ok:true}}
 catch(e){lsSet(PUSH_FLAG,'0');return{ok:false,err:pushErr(e)}}};
const enablePushButton=(why)=>{
 /* Bir kez açıldıysa, bir kez reddedildiyse ya da izin kalıcı kapalıysa düğme bir daha çıkmaz.
    İstisna: izin var ama kayıt başarısız olduysa (why) düğme hata mesajıyla geri gelir. */
 if('Notification' in window&&Notification.permission==='denied')return null;
 if(!why&&(pushDone()||lsGet(PUSH_ASK)==='1'))return null;
 let b=document.getElementById('vyra-push-enable');if(b){if(why)b._say(why);return b}
 b=document.createElement('button');b.id='vyra-push-enable';b.type='button';b.dataset.st='idle';b.setAttribute('aria-label','VYRA bildirimlerini aç');
 const ico=document.createElement('span');ico.className='vpe-ic';ico.innerHTML=PUSH_BELL;
 const label=document.createElement('span');label.className='vpe-tx';label.textContent='Bildirimleri aç';
 b.append(ico,label);
 let msgTimer=0;
 /* Giriş sonrası auth katmanı gizli olduğu için hata mesajını kendi küçük kartında gösteriyoruz. */
 const say=text=>{let m=document.getElementById('vyra-push-msg');if(!m){m=document.createElement('div');m.id='vyra-push-msg';m.setAttribute('role','status');document.body.append(m);void m.offsetWidth}m.textContent=text;m.classList.add('on');clearTimeout(msgTimer);msgTimer=setTimeout(()=>{m.classList.remove('on');setTimeout(()=>m.remove(),350)},6000)};
 const set=(st,text,icon)=>{b.dataset.st=st;label.textContent=text;if(icon)ico.innerHTML=icon;b.disabled=st==='busy'||st==='ok'};
 const hide=()=>{b.classList.add('out');setTimeout(()=>b.remove(),450)};
 b._say=say;
 b.onclick=async()=>{set('busy','Açılıyor…');try{
  if(!pushOK())throw new Error('Bildirim için uygulamayı Ana Ekrana ekleyip oradan aç.');
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(permission!=='granted')throw new Error('Bildirim izni verilmedi.');
  await registerPush(true);
  set('ok','Bildirimler açık',PUSH_CHECK);setTimeout(hide,1400);
 }catch(e){
  set('idle','Bildirimleri aç',PUSH_BELL);say(pushErr(e));
  /* İzin verilmediyse düğme kalkar ve bir daha sorulmaz. */
  if(!('Notification' in window&&Notification.permission==='granted')){lsSet(PUSH_ASK,'1');hide()}
 }};
 document.body.append(b);if(why)say(why);return b;
};
/* Bildirim sesi ve yanıp sönen nokta. iPhone sesi ilk dokunuştan sonra açar. */
let ac=null,chimeWait=false,chimeAt=0;
const vyraChime=()=>{if(!ac||ac.state!=='running'){chimeWait=true;return}if(Date.now()-chimeAt<1500)return;chimeAt=Date.now();chimeWait=false;
 [[880,0],[1318.5,.11]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.14,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.45);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5)})};
const unlockAudio=()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=ac||new C();if(ac.state!=='running')ac.resume().then(()=>{if(chimeWait)vyraChime()}).catch(()=>{});else if(chimeWait)vyraChime()};
['touchend','click'].forEach(t=>document.addEventListener(t,unlockAudio,{capture:true,passive:true}));
let lastNote=localStorage.getItem('vyraNoteSeen')||'';
setInterval(()=>{let l=[];try{l=JSON.parse(localStorage.getItem('vyraNotes'))||[]}catch{}const fresh=l.filter(n=>!n.read),i=document.querySelector('#vnBtn i');if(i)i.hidden=!fresh.length;const key=fresh.map(n=>n.id).join();if(key&&key!==lastNote){if(fresh.some(n=>!lastNote.split(',').includes(String(n.id))))vyraChime();lastNote=key;localStorage.setItem('vyraNoteSeen',key)}},2000);
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#vnBtn i:not([hidden]){animation:vnBlink 1.1s ease-in-out infinite}
@keyframes vnBlink{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(255,255,255,.7)}50%{opacity:.35;box-shadow:0 0 0 6px rgba(255,255,255,0)}}
.vp-add{display:grid;place-items:center;aspect-ratio:1;border:1.5px dashed #777;border-radius:14px;background:#111;color:#fff;font:300 34px/1 system-ui}
#vc{position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:calc(env(safe-area-inset-top) + 14px) 20px calc(env(safe-area-inset-bottom) + 18px);font-family:-apple-system,system-ui,sans-serif}
#vc h2{margin:0;font-size:17px;font-weight:600}
#vc canvas{width:min(88vw,380px,52vh);aspect-ratio:1;border-radius:22%;touch-action:none;background:#111;box-shadow:0 0 0 1px #333}
#vc .t{width:min(88vw,380px);display:flex;gap:14px;align-items:center}
#vc input{flex:1;accent-color:#fff}
#vc button{min-height:48px;border:0;border-radius:14px;padding:0 18px;background:#1c1c1e;color:#fff;font:600 16px system-ui}
#vc .t .ok{flex:1;background:#fff;color:#000}`}));

/* Galeriden fotoğraf: sürükle, iki parmakla yakınlaştır, döndür */
const cropPhoto=(file,done)=>{const url=URL.createObjectURL(file),img=new Image();
 img.onerror=()=>{URL.revokeObjectURL(url);toast('Bu fotoğraf açılamadı.',true)};
 img.onload=()=>{const S=720,box=el('div'),cv=el('canvas'),x=cv.getContext('2d'),zoom=el('input'),pts=new Map();box.id='vc';cv.width=cv.height=S;zoom.type='range';zoom.min=1;zoom.max=4;zoom.step=.01;zoom.value=1;zoom.setAttribute('aria-label','Yakınlaştır');
  let z=1,px=0,py=0,r=0;
  const draw=()=>{const side=r%2,w=side?img.height:img.width,h=side?img.width:img.height,k=S/Math.min(w,h)*z,mx=(w*k-S)/2,my=(h*k-S)/2;px=Math.max(-mx,Math.min(mx,px));py=Math.max(-my,Math.min(my,py));x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,S,S);x.translate(S/2+px,S/2+py);x.rotate(r*Math.PI/2);x.scale(k,k);x.drawImage(img,-img.width/2,-img.height/2);zoom.value=z};
  const setZ=v=>{const n=Math.max(1,Math.min(4,v));px*=n/z;py*=n/z;z=n;draw()};
  zoom.oninput=()=>setZ(+zoom.value);
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])};
  cv.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const q=[...pts].find(([id])=>id!==e.pointerId)?.[1],f=S/cv.clientWidth;pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(q){const a=Math.hypot(o[0]-q[0],o[1]-q[1]),b=Math.hypot(e.clientX-q[0],e.clientY-q[1]);if(a)setZ(z*b/a)}else{px+=(e.clientX-o[0])*f;py+=(e.clientY-o[1])*f;draw()}};
  cv.onpointerup=cv.onpointercancel=e=>pts.delete(e.pointerId);
  const btn=(t,fn,c)=>{const b=el('button',c||'',t);b.type='button';b.onclick=fn;return b},end=()=>{URL.revokeObjectURL(url);box.remove()};
  const tools=el('div','t'),foot=el('div','t');tools.append(zoom,btn('Döndür',()=>{r=(r+1)%4;px=py=0;draw()}));
  foot.append(btn('Vazgeç',end),btn('Fotoğrafı kullan',()=>{const o=el('canvas');o.width=o.height=256;o.getContext('2d').drawImage(cv,0,0,256,256);end();done(o.toDataURL('image/jpeg',.85))},'ok'));
  box.append(el('h2','','Fotoğrafı ayarla'),cv,tools,foot);document.body.append(box);draw()};
 img.src=url};

/* Uygulama açıkken gelen bildirim: sistem bildirimi yerine uygulama içi Obsidian kartı */
let notifyTimer=0;
const inAppNotify=(title,body)=>{
 let n=document.getElementById('vyra-notify');if(n)n.remove();clearTimeout(notifyTimer);
 n=document.createElement('div');n.id='vyra-notify';n.setAttribute('role','alert');
 const ic=document.createElement('div');ic.className='ntf-ic';const im=document.createElement('img');im.src=window.VYRA_CROC||'./assets/ba07b6960e.png';im.alt='';im.onerror=()=>im.remove();ic.append(im);
 const tx=document.createElement('div');tx.className='ntf-tx';
 const top=document.createElement('div');top.className='ntf-top';const a=document.createElement('span');const c=document.createElement('span');c.textContent='şimdi';top.append(a,c);
 const tt=document.createElement('b');tt.textContent=title||'';tx.append(top);if(title&&title!=='VYRA')tx.append(tt);vyraChime();
 if(body){const p=document.createElement('p');p.textContent=body;tx.append(p)}
 n.append(ic,tx);
 const close=()=>{clearTimeout(notifyTimer);n.classList.add('out');setTimeout(()=>n.remove(),380)};
 n.onclick=close;
 let y0=0;n.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});
 n.addEventListener('touchmove',e=>{const d=e.touches[0].clientY-y0;if(d<0)n.style.transform='translateY('+d+'px)'},{passive:true});
 n.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientY-y0;if(d<-30)close();else n.style.transform=''});
 document.body.append(n);notifyTimer=setTimeout(close,6500)};
navigator.serviceWorker?.addEventListener('message',e=>{const n=e.data&&e.data.vyraPush;if(n)inAppNotify(n.title,n.body)});navigator.serviceWorker?.startMessages?.();
const aapp=A.initializeApp(cfg,'admin'),boss=U.getAuth(aapp),adb=F.getFirestore(aapp);
let ref,stops=[],presenceTimer=null;
let lastSeenWrite=0;
const touchPresence=()=>{if(!ref||!me.currentUser||document.visibilityState!=='visible'||Date.now()-lastSeenWrite<840000)return;lastSeenWrite=Date.now();updateDoc(ref,{lastSeen:now()}).catch(()=>{})};
const startPresence=()=>{if(presenceTimer)clearInterval(presenceTimer);touchPresence();presenceTimer=setInterval(touchPresence,15*60*1000)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')touchPresence()});
const expiryMs=x=>x&&typeof x.toMillis==='function'?x.toMillis():0;window.expiryForSettings=expiryMs;
function welcome(type,expiresAt){
 const box=$('va-welcome'),unlimited=type==='unlimited';box.classList.toggle('unlimited',unlimited);
 $('va-welcome-mark').textContent=unlimited?'♛':'✓';
 $('va-welcome-kicker').textContent=unlimited?'VYRA UNLIMITED':'VYRA MEMBERSHIP';
 $('va-welcome-title').textContent=unlimited?'Unlimited Access Aktif':'Üyeliğiniz aktif edildi';
 $('va-welcome-desc').textContent=unlimited?'Sınırsız erişiminiz başarıyla etkinleştirildi.':'30 günlük üyeliğiniz başarıyla etkinleştirildi.';
 $('va-welcome-meta').textContent=unlimited?'Sınırsız erişim · Telefon + bilgisayar':`30 günlük erişim · Bitiş: ${new Date(expiryMs(expiresAt)).toLocaleDateString('tr-TR')}`;
 auth.hidden=false;
 if(window.vyraUnlimitedWelcome){try{window.vyraUnlimitedWelcome(()=>{auth.hidden=true;show('login')},unlimited?{}:{kind:'standard',edition:'30 Gün',tags:['30 günlük erişim','Bitiş '+new Date(expiryMs(expiresAt)).toLocaleDateString('tr-TR'),'Telefon + bilgisayar']});return}catch{}}
 show('welcome');
}
$('va-welcome-continue').onclick=()=>{auth.hidden=true;show('login')};
async function logDevice(r){
  try{
   let model='',ip='';
   try{model=(await navigator.userAgentData?.getHighEntropyValues(['model']))?.model||''}catch{}
   if(!model)model=(/\(([^)]*)\)/.exec(navigator.userAgent)?.[1]||'').slice(0,80);
   model+=' · '+screen.width+'×'+screen.height;
   try{ip=(await (await fetch('https://api.ipify.org?format=json')).json()).ip||''}catch{}
   const sig=r.id+'|'+model+'|'+ip;let last='';try{last=localStorage.getItem('vyraDev')||''}catch{}
   if(last===sig)return;
   const cur=(await getDoc(r)).data()||{},old=cur.ipLog||[];
   if(cur.model===model&&(!ip||cur.ip===ip)){try{localStorage.setItem('vyraDev',sig)}catch{}return}
   await updateDoc(r,ip?{model,ip,ipLog:[ip,...old.filter(x=>x!==ip)].slice(0,8)}:{model});
  }catch(e){console.warn('Cihaz bilgisi kaydedilemedi',e)}
 }
 /* QR ile giriş: bilgisayar QR gösterir, giriş yapmış telefon okutup onaylar; kod RSA ile şifreli gider */
 const lib=(u,n)=>window[n]?Promise.resolve():new Promise((ok,no)=>{const x=document.createElement('script');x.src=u;x.onload=ok;x.onerror=no;document.head.append(x)});
 const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),unb=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),RSA={name:'RSA-OAEP',hash:'SHA-256'};
 function qrBox(title,stop){const d=document.createElement('div'),h=document.createElement('p'),body=document.createElement('div'),x=document.createElement('button');
  d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#050507;color:#fff;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;font:500 16px system-ui';
  h.textContent=title;x.textContent='Kapat';x.type='button';x.style.cssText='border:0;border-radius:14px;padding:12px 28px;font:600 15px system-ui';
  const close=()=>{stop();d.remove()};x.onclick=close;d.append(h,body,x);(auth.hidden?document.body:auth).append(d);return{body,h,close}}
 function qrInline(title,stop){const hide=[$('va-code'),$('va-enter'),$('va-qr')],d=document.createElement('div'),x=document.createElement('button'),h=document.createElement('p'),body=document.createElement('div');
  d.style.cssText='position:relative;display:grid;justify-items:center;gap:12px;padding:40px 0 8px;text-align:center';
  x.type='button';x.textContent='✕';x.setAttribute('aria-label','İptal');x.style.cssText='position:absolute;top:0;right:0;width:36px;height:36px;border:0;border-radius:50%;background:#ffffff26;color:#fff;font:600 16px system-ui';
  h.textContent=title;h.style.cssText='margin:0;font-size:13px';d.append(x,body,h);$('va-code').before(d);hide.forEach(e=>e.style.setProperty('display','none','important'));
  const close=()=>{stop();d.remove();hide.forEach(e=>e.style.removeProperty('display'))};x.onclick=close;return{body,h,close}}
 function qrArt(q){const n=q.getModuleCount(),u=8,t=(n+8)*u,c=document.createElement('canvas'),g=c.getContext('2d'),at=v=>(v+4)*u;c.width=c.height=t;
  const box=(x,y,w,r,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+w,r);g.arcTo(x+w,y+w,x,y+w,r);g.arcTo(x,y+w,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill()};
  box(0,0,t,u*4,'#fff');
  for(let r=0;r<n;r++)for(let k=0;k<n;k++){if((r<7&&(k<7||k>=n-7))||(r>=n-7&&k<7)||!q.isDark(r,k))continue;g.fillStyle='#06210f';g.beginPath();g.arc(at(k)+u/2,at(r)+u/2,u*.46,0,7);g.fill()}
  for(const[x,y]of[[0,0],[n-7,0],[0,n-7]]){box(at(x),at(y),7*u,2*u,'#06210f');box(at(x)+u,at(y)+u,5*u,u*1.4,'#fff');box(at(x)+2*u,at(y)+2*u,3*u,u,'#0b6b32')}
  const w=n*u*.26,o=(t-w)/2,l=document.querySelector('#va-login img')||$('logo');box(o,o,w,w/4,'#07130c');
  if(l.complete&&l.naturalWidth){const k=(w-u)/Math.max(l.naturalWidth,l.naturalHeight),lw=l.naturalWidth*k,lh=l.naturalHeight*k;g.drawImage(l,(t-lw)/2,(t-lh)/2,lw,lh)}
  const im=document.createElement('img');im.alt='Giriş QR kodu';im.src=c.toDataURL();im.style.cssText='display:block!important;width:260px!important;height:260px!important;max-width:100%!important;object-fit:contain!important;filter:none!important;margin:0!important';return im}
 let isHuman=false;
 function human(done){if(isHuman)return done();
  const d=document.createElement('div');d.id='vy-bot';
  d.innerHTML=`<style>#vy-bot{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 50% 30%,#0d2a18f2,#010201fa 70%);font:14px/1.45 -apple-system,system-ui,sans-serif;color:#f2f5f3;-webkit-user-select:none;user-select:none}
#vy-bot .c{width:min(100%,380px);box-sizing:border-box;padding:18px;border-radius:30px;background:#0b0d0cf0;border:1px solid #ffffff17;box-shadow:0 40px 100px #000,inset 0 1px #ffffff12;animation:vyin .45s cubic-bezier(.2,.9,.3,1.2)}
#vy-bot .h{display:flex;align-items:center;gap:10px;margin-bottom:14px;text-align:left}#vy-bot .h div{flex:1}#vy-bot b{display:block;font-size:18px;letter-spacing:-.02em}#vy-bot small{color:#8b948e;font-size:13px}
#vy-bot .i{all:unset;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#ffffff10;cursor:pointer;font-size:17px}
#vy-bot canvas{display:block;width:100%;height:auto;border-radius:20px}
#vy-bot .t{position:relative;height:58px;margin-top:14px;border-radius:18px;background:#000;border:1px solid #ffffff12;overflow:hidden;display:grid;place-items:center;color:#7d867f}
#vy-bot .f{position:absolute;left:0;top:0;bottom:0;width:60px;background:linear-gradient(90deg,#14532d,#22c55e88)}
#vy-bot .k{all:unset;position:absolute;left:4px;top:4px;width:56px;height:50px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(160deg,#fff,#cfe9d8);color:#062b14;font:800 24px system-ui;cursor:grab;touch-action:none;box-shadow:0 4px 20px #22c55e77}
#vy-bot .k:focus-visible,#vy-bot .i:focus-visible{outline:2px solid #4ade80}#vy-bot .v{margin-top:12px;text-align:center;font-size:11px;letter-spacing:.18em;color:#4d5750}
#vy-bot .bad{animation:vysh .4s}#vy-bot .ok .f{width:100%!important}@keyframes vyin{from{opacity:0;transform:translateY(24px) scale(.95)}}@keyframes vysh{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}
@media(prefers-reduced-motion:reduce){#vy-bot *{animation:none!important}}</style>
<div class="c" role="dialog" aria-label="Robot değilim doğrulaması"><div class="h"><div><b>Robot değilim</b><small aria-live="polite">Eksik parçayı yerine oturt</small></div><button type="button" class="i r" aria-label="Yeni yapboz">↻</button><button type="button" class="i x" aria-label="Kapat">✕</button></div>
<canvas width="640" height="360"></canvas><div class="t"><span>Sağa kaydır</span><div class="f"></div><button type="button" class="k" aria-label="Parçayı ok tuşlarıyla taşı, Enter ile onayla">››</button></div><div class="v">VYRA GÜVENLİK</div></div>`;
  (auth.hidden?document.body:auth).append(d);
  const $q=c=>d.querySelector(c),cv=$q('canvas'),g=cv.getContext('2d'),k=$q('.k'),msg=$q('small'),bg=document.createElement('canvas'),b=bg.getContext('2d'),logo=document.querySelector('#va-login img')||$('logo');
  bg.width=640;bg.height=360;let gx,gy,v=0,drag=false,sx=0,from=0,moves=0,locked=false;const S=92;
  const piece=(c,x,y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x+30,y);c.arc(x+46,y,16,Math.PI,0);c.lineTo(x+S,y);c.lineTo(x+S,y+30);c.arc(x+S,y+46,16,-Math.PI/2,Math.PI/2);c.lineTo(x+S,y+S);c.lineTo(x,y+S);c.closePath()};
  const scene=()=>{let l=b.createLinearGradient(0,0,0,360);l.addColorStop(0,'#123d24');l.addColorStop(1,'#020503');b.fillStyle=l;b.fillRect(0,0,640,360);
    for(let i=0;i<9;i++){b.fillStyle='#86efac0d';b.beginPath();b.moveTo(320,-40);const x=Math.random()*760-60;b.lineTo(x,360);b.lineTo(x+50,360);b.fill()}
    for(let i=0;i<90;i++){b.fillStyle=`rgba(134,239,172,${Math.random()*.6})`;b.beginPath();b.arc(Math.random()*640,Math.random()*360,Math.random()*2.4,0,7);b.fill()}
    b.strokeStyle='#4ade8033';b.lineWidth=2;for(let r=40;r<380;r+=34){b.beginPath();b.ellipse(320,330,r,r*.2,0,0,7);b.stroke()}
    if(logo.complete&&logo.naturalWidth){const w=430,h=w*logo.naturalHeight/logo.naturalWidth;b.shadowColor='#22c55e';b.shadowBlur=40;b.drawImage(logo,105,180-h/2,w,h);b.shadowBlur=0}
    else{b.fillStyle='#bbf7d0';b.font='900 italic 130px system-ui';b.textAlign='center';b.fillText('VYRA',320,225)}};
  const paint=()=>{g.drawImage(bg,0,0);if(!locked){piece(g,gx,gy);g.fillStyle='#000c';g.fill();g.strokeStyle='#ffffff66';g.lineWidth=2;g.stroke();
      const x=16+v*500;g.save();g.shadowColor='#000';g.shadowBlur=24;piece(g,x,gy);g.fillStyle='#000';g.fill();g.restore();g.save();piece(g,x,gy);g.clip();g.drawImage(bg,x-gx,0);g.restore();piece(g,x,gy);g.strokeStyle='#eafff1';g.lineWidth=3;g.stroke()}};
  const span=()=>$q('.t').clientWidth-66,set=n=>{v=Math.min(1,Math.max(0,n));k.style.left=4+v*span()+'px';$q('.f').style.width=60+v*span()+'px';$q('.t span').style.opacity=1-v*3;paint()};
  const fresh=()=>{gx=250+Math.random()*260;gy=60+Math.random()*190;scene();set(0)};
  const check=byKey=>{if((byKey||moves>3)&&Math.abs(16+v*500-gx)<=11){locked=isHuman=true;paint();$q('.t').classList.add('ok');k.textContent='✓';msg.textContent='Doğrulandı';msg.style.color='#4ade80';setTimeout(()=>{d.remove();done()},800)}
    else{const c=$q('.c');c.style.animation='none';c.classList.remove('bad');void c.offsetWidth;c.style.animation='';c.classList.add('bad');msg.textContent='Tam oturmadı, tekrar dene';set(0)}moves=0};
  k.onpointerdown=e=>{if(locked)return;drag=true;sx=e.clientX;from=v;k.setPointerCapture(e.pointerId)};
  k.onpointermove=e=>{if(drag){moves++;set(from+(e.clientX-sx)/span())}};
  k.onpointerup=k.onpointercancel=()=>{if(drag){drag=false;check(false)}};
  k.onkeydown=e=>{if(locked)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();set(v+(e.key==='ArrowRight'?.01:-.01))}else if(e.key==='Enter'){e.preventDefault();check(true)}};
  $q('.r').onclick=()=>{if(!locked)fresh()};$q('.x').onclick=()=>d.remove();fresh()}
 async function qrShow(){let un,timer,done=false;const box=qrInline('Telefonunda VYRA → Ayarlar → “QR okut” ile bu kodu tara',()=>{done=true;un?.();clearTimeout(timer)});
  try{await lib('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','qrcode');await me.authStateReady();if(!me.currentUser)await U.signInAnonymously(me);
   const keys=await crypto.subtle.generateKey({...RSA,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt']);
   const id=crypto.randomUUID(),q=qrcode(0,'M');q.addData('vyraqr:'+id+':'+b64(await crypto.subtle.exportKey('spki',keys.publicKey)));q.make();
   if(done)return;box.body.replaceChildren(qrArt(q));
   un=onSnapshot(F.query(collection(db,'siralama'),F.where('qrId','==',id)),async sn=>{const c=sn.docs[0]?.data().qrData;if(!c||done)return;const code=new TextDecoder().decode(await crypto.subtle.decrypt(RSA,keys.privateKey,unb(c)));box.close();enter(code)},e=>{console.warn(e);box.h.textContent='QR bağlantısı kurulamadı ('+(e.code||e.message)+')'});
   timer=setTimeout(()=>{done=true;un();box.body.textContent='';box.h.textContent='Süre doldu. Kapatıp yeniden dene.'},120000)
  }catch(e){console.warn(e);box.h.textContent='QR oluşturulamadı.'}}
 async function qrScan(){let stream,off=false;const box=qrBox('Bilgisayardaki QR kodu göster',()=>{off=true;stream?.getTracks().forEach(t=>t.stop())});
  try{await lib('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js','jsQR');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
   if(off){stream.getTracks().forEach(t=>t.stop());return}
   const v=document.createElement('video'),c=document.createElement('canvas');v.playsInline=true;v.muted=true;v.srcObject=stream;v.style.width='min(85vw,360px)';box.body.append(v);await v.play();
   const tick=async()=>{if(off)return;if(v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;const g=c.getContext('2d');g.drawImage(v,0,0);
     const m=/^vyraqr:([\w-]{36}):([A-Za-z0-9+/=]+)$/.exec(jsQR(g.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data||'');
     if(m){box.close();if(!confirm('Bu cihaz senin üyeliğinle giriş yapacak. QR kodu sana başkası gönderdiyse İptal’e bas. Onaylıyor musun?'))return;
      try{if(!await swapPc())return;const key=await crypto.subtle.importKey('spki',unb(m[2]),RSA,false,['encrypt']);await me.authStateReady();const r=doc(db,'siralama',me.currentUser.uid),had=(await getDoc(r)).exists();
       await setDoc(r,{qrId:m[1],qrData:b64(await crypto.subtle.encrypt(RSA,key,new TextEncoder().encode(LS.vcode)))},{merge:true});
       setTimeout(()=>(had?updateDoc(r,{qrId:F.deleteField(),qrData:F.deleteField()}):deleteDoc(r)).catch(()=>{}),15000);toast('Giriş onaylandı')}catch(e){console.warn(e);toast('Onay gönderilemedi',true)}return}}
    setTimeout(tick,250)};tick()
  }catch(e){console.warn(e);box.h.textContent='Kamera açılamadı. Kamera iznini kontrol et.'}}
 {const make=(t,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=fn;b.style.cssText='border:1px solid #444;border-radius:14px;padding:12px 20px;background:#1b1c22;color:#fff;font:600 15px system-ui';return b};
  const link=make('▣ QR ile giriş',()=>human(qrShow));link.id='va-qr';link.style.cssText='display:block;margin:12px auto 0;border:0;background:none;padding:8px 14px;color:#fff;font:700 15px system-ui';$('va-enter').after(link);
  }
 async function enter(code){
 try{
  await me.authStateReady();
  const uid=(me.currentUser||(await U.signInAnonymously(me)).user).uid;
  ref=doc(db,'devices',uid);
  const codeRef=doc(db,'codes',code);
  const membership=await runTransaction(db,async tx=>{
   const [snap,device]=await Promise.all([tx.get(codeRef),tx.get(ref)]);
   if(device.data()?.banned)throw new Error('DEVICE_BANNED');
   if(!snap.exists()||!snap.data().active)throw new Error('CODE_INVALID');
   const data=snap.data();
   if(Array.isArray(data.blockedUids)&&data.blockedUids.includes(uid))throw new Error('CODE_RESET');
   const owner=data.claimedBy||null;
    const kind=/iPhone|iPad|Android|Mobi/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)?'phone':'pc';
    if(owner&&owner!==uid&&data.pairUid!==uid){
     if(!data.claimedKind)throw new Error('OPEN_FIRST');
     if(data.pairUid||data.claimedKind===kind)throw new Error('CODE_USED');
     tx.update(codeRef,{pairUid:uid});
    }
    if(owner===uid&&!data.claimedKind)tx.update(codeRef,{claimedKind:kind});
   
   if(device.exists()&&device.data()?.code&&device.data().code!==code)throw new Error('DEVICE_ALREADY_BOUND');
   const legacy=!owner&&device.data()?.code===code;
   const type=(legacy||data.membershipType==='legacy')?'legacy':data.membershipType==='unlimited'?'unlimited':'standard';
   const first=!owner&&!legacy;
   const activatedAt=data.activatedAt||Timestamp.now();
   const expiresAt=type==='unlimited'||type==='legacy'?null:(data.expiresAt||Timestamp.fromMillis(activatedAt.toMillis()+30*86400000));
   if(expiresAt&&expiryMs(expiresAt)<=Date.now())throw new Error('CODE_EXPIRED');
   if(!owner)tx.update(codeRef,{claimedBy:uid,claimedKind:kind,membershipType:type,activatedAt,expiresAt});
   const info={code,membershipType:type,expiresAt,ua:navigator.userAgent.slice(0,200),lastSeen:now()};
   const d=device.data();
    if(device.exists()){if(d.code!==code||d.membershipType!==type||d.ua!==info.ua||Date.now()-(d.lastSeen?.toMillis?.()||0)>840000)tx.update(ref,info)}else tx.set(ref,{...info,content:'',banned:false});
   return{type,expiresAt,first,activatedAt};
  });
  window.vyraMembership={type:membership.type,expiresAt:membership.expiresAt,activatedAt:membership.activatedAt||null,code};
  window.dispatchEvent(new Event('vyra-member-ready'));
  LS.vcode=code;delete LS.vban;logDevice(ref);lastSeenWrite=Date.now();watch(code);startPresence();flushHistory();requestAnimationFrame(async()=>{const r=await syncPush();if(r&&r.ok)return;enablePushButton(r&&r.err)});
  if(membership.first)welcome(membership.type,membership.expiresAt);
  else if(!adminOpen())auth.hidden=true;
 }catch(e){
  const codeErr=e.message||e.code;
  if(codeErr==='DEVICE_BANNED'){LS.vban=1;return lock('Bu cihazın erişimi engellendi.')}
  if(codeErr==='CODE_USED'){delete LS.vcode;
    setDoc(ref,{rejectedCode:code,ua:navigator.userAgent.slice(0,200),lastSeen:now()},{merge:true}).then(()=>logDevice(ref)).catch(()=>{});
    return lock('Bu kodun telefon veya bilgisayar hakkı dolu. Cihaz değiştirdiysen yöneticiye yaz.')}
   if(codeErr==='OPEN_FIRST'){delete LS.vcode;return lock('Önce ilk cihazında uygulamayı bir kez aç, sonra burada tekrar dene.')}
  if(codeErr==='CODE_RESET'){delete LS.vcode;return lock('Yönetici bu cihazın üyelik bağlantısını sıfırladı. Yeni cihazla giriş yapabilirsin.')}
  if(codeErr==='DEVICE_ALREADY_BOUND'){delete LS.vcode;return lock('Bu cihaz başka bir üyelik koduna bağlı.')}
  if(codeErr==='CODE_EXPIRED'){delete LS.vcode;return lock('Bu üyeliğin süresi dolmuş.')}
  if(codeErr==='CODE_INVALID'){delete LS.vcode;return lock('Kod geçersiz veya kapatılmış.')}
  if(e.code==='unavailable'&&LS.vcode&&!LS.vban){watch(LS.vcode);startPresence();if(!adminOpen())auth.hidden=true}
  else lock('Bağlanılamadı: '+(e.code||e.message));
 }
}
let playing=false,liveCode='',nowOn=null;
 const takePlay=()=>{if(!liveCode||!me.currentUser)return;playing=true;const u=me.currentUser.uid;if(nowOn===u)return;nowOn=u;updateDoc(doc(db,'codes',liveCode),{nowUid:u}).catch(()=>{nowOn=null})};
 document.addEventListener('play',takePlay,true);
 function watch(code){
  liveCode=code;
  stops.forEach(f=>f());
 stops=[onSnapshot(ref,s=>{const d=s.data();if(!d)return;
   if(!s.metadata.fromCache||cloudHist)cloudHist=Array.isArray(d.watchHistory)?d.watchHistory:[];
   if(d.banned){LS.vban=1;document.querySelectorAll('video').forEach(v=>v.pause());document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelectorAll('iframe').forEach(f=>f.src='about:blank');lock('Bu cihazın erişimi engellendi.')}
   else if(LS.vban){delete LS.vban;enter(code)}
   if(!s.metadata.fromCache)window.vyraProfileSync?.(d);
   if(d.msg)window.vyraNote?.(d.msg.id,d.msg.text);
   if(d.msg&&LS.vmsg!==d.msg.id){LS.vmsg=d.msg.id;(window.vyraShowAdminMessage?window.vyraShowAdminMessage(d.msg.text):alert('Yönetici mesajı:\n\n'+d.msg.text))}}),
  onSnapshot(doc(db,'codes',code),s=>{const x=s.data();
    if(!s.metadata.fromCache)nowOn=x?.nowUid||null;
    if(playing&&!s.metadata.fromCache&&x?.nowUid&&x.nowUid!==me.currentUser?.uid){playing=false;document.querySelectorAll('video').forEach(v=>v.pause());document.querySelectorAll('iframe').forEach(f=>f.src='about:blank');window.vyraShowAdminMessage?.('İzleme diğer cihazında başlatıldı.')}const my=me.currentUser?.uid;if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites&&my&&x?.claimedBy&&x.claimedBy!==my&&x.pairUid!==my){stops.forEach(f=>f());stops=[];clearInterval(presenceTimer);F.deleteDoc(ref).catch(()=>{});delete LS.vcode;lock('Bu üyelik başka bir bilgisayarda açıldı.');return}if(!s.metadata.fromCache&&Array.isArray(x?.blockedUids)&&x.blockedUids.includes(me.currentUser?.uid)){delete LS.vcode;lock('Yönetici bu cihazın üyelik bağlantısını sıfırladı.');return}if(!s.metadata.fromCache&&(!x?.active||(x?.expiresAt&&expiryMs(x.expiresAt)<=Date.now()))){delete LS.vcode;lock(x?.active?'Üyeliğinin süresi doldu.':'Kodun kapatıldı.')}})];
}
const go=()=>{const c=$('va-code').value.trim().toUpperCase();if(!/^VYRA-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c))return say('Kod biçimi hatalı.');human(()=>{say('Kontrol ediliyor…');enter(c)})};
$('va-enter').onclick=go;$('va-code').onkeydown=e=>{if(e.key==='Enter')go()};
const play=window.openBinge;
 document.addEventListener('click',()=>setTimeout(()=>{if(document.querySelector('#bingePlayer iframe'))takePlay()},800),true);
let activeWatchEntry=null,cloudHist=null,lastFlush=0,lastLocal=0,flushTimer=null,inflight={};
const histStore=()=>'vyraHist:'+(me.currentUser?.uid||'');
const readPending=()=>{try{return JSON.parse(localStorage.getItem(histStore())||'{}')}catch{return{}}};
const writePending=p=>{try{localStorage.setItem(histStore(),JSON.stringify(p))}catch{}};
const histKey=x=>[x.type,x.id,Number(x.season)||1,Number(x.episode)||1].join(':');
const mergedHistory=()=>{const m=new Map();for(const x of [...(cloudHist||[]),...Object.values(readPending())]){const k=histKey(x),o=m.get(k);if(!o||(x.watchedAt||0)>=(o.watchedAt||0))m.set(k,x)}return [...m.values()].sort((a,b)=>(b.watchedAt||0)-(a.watchedAt||0)).slice(0,20)};
const loadCloud=async()=>{if(cloudHist)return;const s=await getDoc(ref),x=s.data()?.watchHistory;cloudHist=Array.isArray(x)?x:[]};
const vyDone=x=>{const d=Number(x.duration)||1;return{...x,done:true,duration:d,position:d}};
/* yerel (ücretsiz) kayıt */
const saveLocal=()=>{if(!ref||!activeWatchEntry)return;const p=readPending(),k=histKey(activeWatchEntry),old=p[k]||(cloudHist||[]).find(x=>histKey(x)===k);
 if(old&&old.position===activeWatchEntry.position&&old.duration===activeWatchEntry.duration&&!!old.done===!!activeWatchEntry.done)return;
 activeWatchEntry={...activeWatchEntry,watchedAt:Date.now()};p[k]=activeWatchEntry;writePending(p);lastLocal=Date.now()};
/* buluta gönderim: sunucu onaylayana kadar yerel kayıt silinmez */
const flushHistory=async()=>{
 clearTimeout(flushTimer);flushTimer=null;
 if(!ref)return;
 const fresh=()=>Object.entries(readPending()).filter(([k,x])=>x.watchedAt>(inflight[k]||0));
 if(!fresh().length)return;
 if(!cloudHist){try{await loadCloud()}catch{return}}
 const sent=fresh();if(!sent.length)return;
 sent.forEach(([k,x])=>inflight[k]=x.watchedAt);
 const list=mergedHistory(),top=list[0];
 cloudHist=list;lastFlush=lastSeenWrite=Date.now();
 updateDoc(ref,{content:top.title+(top.type==='series'?` (S${top.season} B${top.episode})`:''),watchHistory:list,lastSeen:now()}).then(()=>{
  const p=readPending();sent.forEach(([k,x])=>{if(p[k]&&p[k].watchedAt<=x.watchedAt)delete p[k]});writePending(p);
  const home=document.getElementById('home');if(home)delete home.dataset.ok;
 }).catch(()=>{sent.forEach(([k])=>delete inflight[k])});
};
const commitHistory=()=>{saveLocal();flushHistory()};
if(play)window.openBinge=(item,s,e)=>{
 if(!item)return;
 saveLocal();
 const entry={id:String(item.id),type:item.type==='series'?'series':'movie',title:String(item.title||item.name||item.id).slice(0,120),poster:String(item.poster||'').slice(0,500),season:Number(s)||1,episode:Number(e)||1,position:Number(item.position)||0,duration:Number(item.duration)||0,watchedAt:Date.now()};
 window.vyraResumePosition=entry.position;window.vyraPlayerDuration=0;
 play(item,s,e);
 const open=()=>{const prev=mergedHistory().find(x=>histKey(x)===histKey(entry)),over=prev?.done||(prev?.duration>0&&prev.position/prev.duration>=.95);
  /* konum verilmeden açılırsa kayıtlı konum 0 ile ezilmez */
  activeWatchEntry={...entry,done:!!prev?.done,position:entry.position||(over?0:prev?.position)||0,duration:entry.duration||prev?.duration||0,watchedAt:Date.now()};
  window.vyraResumePosition=activeWatchEntry.position;
  const p=readPending();p[histKey(entry)]=activeWatchEntry;writePending(p);lastLocal=Date.now();flushHistory()};
 activeWatchEntry=null;
 if(!ref)return;
 if(cloudHist)open();else{const t=activeWatchEntry={...entry,opening:true};loadCloud().catch(()=>{}).then(()=>{if(activeWatchEntry===t)open()})}
};
/* Çerçeveler. Süre yalnızca video gerçekten akarken sayılır; ileri sarmak süre kazandırmaz. */
const RK='vyra-rewards',SPIDER=/yepyeni (bir )?g[uü]n|brand new day/i,MIN=1800;
const readR=()=>{try{return JSON.parse(localStorage.getItem(RK))||{}}catch{return{}}},writeR=r=>{try{localStorage.setItem(RK,JSON.stringify(r))}catch{}};
let tick=null,rewardPush=0;
/* Sıralama: yalnızca katılmayı seçen üyeler görünür */
const inRank=()=>localStorage.getItem('vyra-rank')==='1';
const publishRank=async()=>{const uid=me.currentUser?.uid;if(!ref||!uid||!inRank())return;let p={};try{p=JSON.parse(localStorage.getItem('vyra-profile'))||{}}catch{}
 await setDoc(doc(db,'siralama',uid),{name:String(p.profileName||'Profilim').slice(0,24),avatar:p.profileAvatar||'',frame:localStorage.getItem('vyra-frame')||'',sec:Math.round(Object.values(readR()).reduce((t,x)=>t+(x.s||0),0))})};
const saveRewards=()=>{if(!ref)return;updateDoc(ref,{rewards:readR()}).catch(()=>{});publishRank().catch(()=>{})};
const drawRank=async box=>{box.textContent='';const uid=me.currentUser?.uid;
 const join=el('button','vr-join',inRank()?'Sıralamadan çık':'Sıralamaya katıl');join.type='button';
 join.onclick=async()=>{join.disabled=true;try{if(inRank()){await deleteDoc(doc(db,'siralama',uid));localStorage.removeItem('vyra-rank')}else{localStorage.setItem('vyra-rank','1');await publishRank()}}catch(e){localStorage.removeItem('vyra-rank');toast(err(e),true)}drawRank(box)};
 try{await publishRank();const snap=await getDocs(F.query(collection(db,'siralama'),F.orderBy('sec','desc'),F.limit(20)));
  let admins=new Set();try{admins=new Set((await getDocs(collection(db,'adminler'))).docs.map(d=>d.id))}catch{}
  const fmt=m=>m>=60?`${Math.floor(m/60)} sa ${m%60} dk`:`${m} dk`;
  const rows=snap.docs.map((d,i)=>{const x=d.data()||{};return{rank:i+1,name:x.name||'Üye',avatar:x.avatar||'',frame:x.frame||'',sec:Number(x.sec)||0,mine:d.id===uid,admin:admins.has(d.id)}});
  const pic=e=>{const p=el('span','vr-pic');avatarRender(p,e.avatar);applyFrame(p,e.frame,e.admin);return p};
  if(rows.length){const top=rows.slice(0,3),list=rows.slice(3),pod=el('div','vr-pod');
   for(const idx of [1,0,2]){const e=top[idx];if(!e)continue;const s=el('div','vr-spot vr-'+e.rank+(e.mine?' mine':'')),ring=el('div','vr-ring');
    ring.append(pic(e),el('i','vr-medal',String(e.rank)));if(e.rank===1)ring.append(el('i','vr-crown','♛'));
    s.append(ring,el('b','vr-name',e.name),el('small','vr-time',fmt(Math.floor(e.sec/60))));pod.append(s)}
   box.append(pod);
   if(list.length){const ul=el('div','vr-list');for(const e of list){const r=el('div','vr-row'+(e.mine?' mine':''));
    r.append(el('b','vr-rank',String(e.rank)),pic(e),el('span','vr-name',e.name),el('small','vr-time',fmt(Math.floor(e.sec/60))));ul.append(r)}box.append(ul)}
  }else box.append(el('p','vr-empty','Henüz kimse katılmadı. İlk sen ol.'))}catch(e){box.append(el('p','vr-empty','Sıralama şu an yüklenemedi.'))}
 box.append(join,el('p','vr-note','Katılırsan profil adın, fotoğrafın ve izleme süren diğer üyelere görünür.'))};
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.vr-box{margin:14px 0 12px;color:#fff}
.vr-pod{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.16fr) minmax(0,1fr);align-items:end;gap:4px;margin-bottom:14px;padding:34px 8px 18px;overflow:hidden;border:1px solid rgb(255 255 255/.12);border-radius:26px;isolation:isolate;background:radial-gradient(90% 70% at 50% -10%,rgb(255 255 255/.16),transparent 60%),radial-gradient(60% 60% at 10% 100%,rgb(233 196 106/.16),transparent 70%),radial-gradient(60% 60% at 90% 100%,rgb(160 180 255/.14),transparent 70%),linear-gradient(170deg,rgb(255 255 255/.09),rgb(255 255 255/.02) 55%,rgb(255 255 255/.04));box-shadow:inset 0 1px 0 rgb(255 255 255/.22),0 22px 46px -26px #000;-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%)}
.vr-pod::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(115deg,transparent 32%,rgb(255 255 255/.10) 46%,transparent 60%);background-size:220% 100%;animation:vr-sheen 7s ease-in-out infinite}
.vr-spot{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;text-align:center;animation:vr-rise .6s cubic-bezier(.22,1,.36,1) both}
.vr-spot.vr-2{animation-delay:.08s}.vr-spot.vr-3{animation-delay:.16s}
.vr-ring{--m1:#fff6c9;--m2:#f3c452;--m3:#a26b12;--glow:rgb(255 210 90/.6);position:relative;display:grid;place-items:center;flex:none;width:64px;height:64px;border-radius:50%;padding:3px;background:conic-gradient(from 210deg,var(--m1),var(--m2),var(--m3),var(--m1));box-shadow:0 10px 24px -10px #000,0 0 0 1px rgb(255 255 255/.2),inset 0 1px 1px rgb(255 255 255/.5);margin-bottom:6px}
.vr-ring::before{content:"";position:absolute;inset:-6px;z-index:-1;border-radius:50%;background:radial-gradient(circle,var(--glow),transparent 68%);opacity:.75;animation:vr-breathe 3.6s ease-in-out infinite}
.vr-2 .vr-ring{--m1:#f2f6ff;--m2:#aab4c8;--m3:#6d7689;--glow:rgb(190 205 235/.55);width:58px;height:58px}
.vr-3 .vr-ring{--m1:#ffd2a1;--m2:#d98a4b;--m3:#8a5530;--glow:rgb(240 150 80/.45);width:58px;height:58px}
.vr-1 .vr-ring{width:86px;height:86px;padding:4px;box-shadow:0 16px 34px -12px #000,0 0 0 1px rgb(255 240 190/.45),inset 0 1px 1px rgb(255 255 255/.65)}
.vr-ring .vr-pic{width:100%;height:100%}
.vr-medal{position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);display:grid;place-items:center;min-width:24px;height:24px;padding:0 5px;border-radius:99px;border:1px solid rgb(255 255 255/.45);background:linear-gradient(180deg,var(--m1),var(--m3));color:#1b1408;font:800 12px/1 system-ui;font-style:normal;box-shadow:0 4px 10px -3px #000,inset 0 1px 0 rgb(255 255 255/.6)}
.vr-1 .vr-medal{min-width:28px;height:28px;font-size:13px;bottom:-10px}
.vr-crown{position:absolute;top:-19px;left:50%;transform:translateX(-50%) rotate(-6deg);color:#ffe07a;font-size:20px;line-height:1;font-style:normal;text-shadow:0 2px 10px rgb(255 200 60/.7);animation:vr-float 3.8s ease-in-out infinite}
.vr-spot .vr-name{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12.5px;font-weight:700;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 6px #000}
.vr-1 .vr-name{font-size:14.5px}
.vr-spot .vr-time{font-size:10.5px;font-weight:600;color:rgb(245 245 247/.62)}
.vr-spot.mine .vr-name{color:#ffe7a8}
.vr-list{display:flex;flex-direction:column;gap:6px}
.vr-row{display:flex;align-items:center;gap:10px;padding:7px 12px 7px 10px;border:1px solid rgb(255 255 255/.07);border-radius:16px;background:linear-gradient(110deg,rgb(255 255 255/.065),rgb(255 255 255/.02));box-shadow:inset 0 1px 0 rgb(255 255 255/.08);transition:transform .2s ease,border-color .2s ease}
.vr-row:active{transform:scale(.985)}
.vr-row.mine{border-color:rgb(233 196 106/.42);background:linear-gradient(110deg,rgb(233 196 106/.18),rgb(255 255 255/.03));box-shadow:inset 0 1px 0 rgb(255 240 190/.22),0 10px 22px -16px rgb(233 196 106/.55)}
.vr-rank{flex:none;width:22px;text-align:center;font:800 13px/1 system-ui;color:rgb(245 245 247/.55)}
.vr-pic{flex:none;width:38px;height:38px;display:grid;place-items:center}
.vr-pic img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.vr-row .vr-name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13.5px;font-weight:600}
.vr-row .vr-time{flex:none;font-size:11px;font-weight:600;color:rgb(245 245 247/.6)}
.vr-empty{margin:0;padding:22px 12px;text-align:center;border:1px dashed rgb(255 255 255/.16);border-radius:20px;background:rgb(255 255 255/.03);color:rgb(245 245 247/.62);font-size:13px}
.vr-join{width:100%;min-height:48px;margin-top:12px;border:0;border-radius:16px;background:linear-gradient(180deg,#fff,#e4e6ee);color:#0b0c11;font:700 15px system-ui;letter-spacing:-.01em;box-shadow:0 12px 26px -14px #000,inset 0 1px 0 rgb(255 255 255/.9)}
.vr-join:active{transform:scale(.985);opacity:.9}
.vr-note{margin:10px 2px 0;color:rgb(245 245 247/.5);font-size:11.5px;line-height:1.45;text-align:center}
@keyframes vr-sheen{0%,60%{background-position:180% 0}100%{background-position:-80% 0}}
@keyframes vr-rise{from{opacity:0;transform:translateY(16px) scale(.94)}to{opacity:1;transform:none}}
@keyframes vr-breathe{50%{opacity:.35;transform:scale(1.08)}}
@keyframes vr-float{50%{transform:translateX(-50%) translateY(-3px) rotate(-6deg)}}
@media (prefers-reduced-motion:reduce){.vr-pod::before,.vr-ring::before,.vr-spot,.vr-crown{animation:none!important}}
html.calm .vr-pod::before,html.calm .vr-ring::before,html.calm .vr-spot,html.calm .vr-crown,html.lite .vr-pod::before,html.lite .vr-ring::before,html.lite .vr-spot,html.lite .vr-crown{animation:none!important}
html.lite .vr-pod{-webkit-backdrop-filter:none;backdrop-filter:none}`}));
const countWatch=(kind,pos)=>{const a=activeWatchEntry;if(!a)return;if(kind==='pause'){tick=null;saveRewards();return}
 if(kind!=='time'&&kind!=='ended')return;const r=readR(),id=a.type+'-'+a.id,it=r[id]||{s:0,end:false,t:a.title};
 if(kind==='ended')it.end=true;else if(Number.isFinite(pos)){const now=Date.now(),wall=tick&&tick.id===id?(now-tick.at)/1000:0,moved=wall?pos-tick.pos:0;
  if(wall>0&&wall<15&&moved>0&&moved<=wall*2.2+1.5)it.s+=Math.min(wall,moved);tick={id,pos,at:now};if(a.duration>0&&pos/a.duration>=.9)it.end=true}
 r[id]=it;writeR(r);if(Date.now()-rewardPush>600000){rewardPush=Date.now();saveRewards()}};
window.addEventListener('message',e=>{const f=document.getElementById('bingeFrame');if(f&&e.source===f.contentWindow&&e.data?.source==='bingeapi_player')countWatch(e.data.event,Number(e.data.info))});
const doneList=()=>Object.values(readR()).filter(x=>x.end&&x.s>=MIN);
const newYear=()=>{const d=new Date();return d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=7)};
const svg=b=>`url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>"+b+'</svg>')}")`;
const orbit=(n,shape,off=0)=>Array.from({length:n},(_,i)=>`<g transform='rotate(${off+i*360/n} 50 50) translate(50 5)'>${shape(i)}</g>`).join('');
const C=(r,c,w,x='',k='')=>`<circle cx='50' cy='50' r='${r}' fill='none' stroke='${c}' stroke-width='${w}' ${x}>${k}</circle>`;
const an=(n,v,d,x='')=>`<animate attributeName='${n}' values='${v}' dur='${d}s' repeatCount='indefinite' ${x}/>`;
const tr=(t,v,d)=>`<animateTransform attributeName='transform' type='${t}' values='${v}' dur='${d}s' repeatCount='indefinite'/>`;
const spin=(d,b,to=360)=>`<g>${b}${tr('rotate',`0 50 50;${to} 50 50`,d)}</g>`;
const around=(n,fn,off=0)=>Array.from({length:n},(_,i)=>`<g transform='rotate(${off+i*360/n} 50 50)'>${fn(i)}</g>`).join('');
const P=(d,f,x='',k='')=>`<path d='${d}' fill='${f}' ${x}>${k}</path>`;
const leaves=(c,c2)=>C(37,c2,2)+[-1,1].map(m=>Array.from({length:8},(_,i)=>`<g transform='rotate(${180+m*(22+i*17)} 50 50)'><ellipse cx='50' cy='8.5' rx='2.6' ry='6' fill='${c}' transform='rotate(${m*55} 50 8.5)'>${an('fill',`${c};#fff;${c}`,3,`begin='${i*.18}s'`)}</ellipse></g>`).join('')).join('');
const star=(x,y,r,c,b=0)=>P(`M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z`,c,'',an('opacity','0;1;0',1.8,`begin='${b}s'`));
const ART={
 uye:C(37,'#8d8d99',2.4)+C(40,'#ffffff30',.6)+spin(3,C(37,'#fff',2.6,"stroke-dasharray='30 203' stroke-linecap='round'")),
 sinirsiz:C(38,'#c99b32',4.5)+C(41.5,'#fff0b8',.7)+C(35.8,'#fff0b8',.7)+spin(4,C(38,'#fff8dc',4.5,"stroke-dasharray='16 223'"))+P('M36 15 33 1l10 7 7-9 7 9 10-7-3 14Z','#ffd65c',"stroke='#8a6418' stroke-width='1'")+star(12,26,6,'#fff3c0')+star(89,70,7,'#fff3c0',.8)+star(20,86,5,'#fff3c0',1.3),
 uc:C(39,'#8a5530',7)+C(39,'#e8a66c',7,"stroke-dasharray='13 2.3'")+C(39,'#4a2814',1)+around(8,()=>"<circle cx='50' cy='11' r='1.8' fill='#ffe0c2' stroke='#4a2814' stroke-width='.6'/>"),
 bes:around(14,i=>`<g>${P('M50 17C38 11 46 6 49 -1C49 6 61 10 50 17Z','#ff3b00','',an('d',"M50 17C38 11 46 6 49 -1C49 6 61 10 50 17Z;M50 17C40 11 56 9 53 3C54 9 60 12 50 17Z;M50 17C38 11 46 6 49 -1C49 6 61 10 50 17Z",.5+i%4*.13))}${P('M50 17C44 13 48 10 50 5C51 10 56 13 50 17Z','#ffd23d')}</g>`)+C(37,'#ffb000',3.5,'',an('stroke','#ffb000;#ff4d00;#ffb000',.8)),
 ilk:C(37,'#35c48d',3)+C(41,'#c8ffe8',1,"stroke-dasharray='1 6'")+"<circle cx='79' cy='79' r='9' fill='#14513a' stroke='#c8ffe8' stroke-width='1.4'/>"+P('M74 79l4 4 7-8','none',"stroke='#fff' stroke-width='2.4'"),
 on:leaves('#c3cad8','#8b93a3'),
 yb:leaves('#ffcc33','#b8860b')+P('M50 81l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z','#ffe680',"stroke='#7a5600'"),
 elli:around(12,i=>P(i%2?'M46 15 50 4 54 15Z':'M44 15 50 -1 56 15Z','#17122b',"stroke='#b9a4ff' stroke-width='.8'",an('fill','#17122b;#6d46ff;#17122b',2.4,`begin='${i*.2}s'`)))+C(37,'#0a0a10',4)+C(38.8,'#b9a4ff',.9),
 s1:C(37,'#2f8bff',3.5)+[0,.7,1.4].map(b=>C(37,'#8cc8ff',1.5,'',an('r','37;49',2.1,`begin='${b}s'`)+an('opacity','1;0',2.1,`begin='${b}s'`))).join(''),
 s10:C(37,'#4a36b0',3)+P('M20 4A17 17 0 1 0 38 27A14 14 0 0 1 20 4Z','#ffe9a8',"stroke='#120c33'")+star(82,14,7,'#fff')+star(93,50,4,'#c7b8ff',.6)+star(78,88,6,'#fff',1.1)+star(10,66,4,'#c7b8ff',1.5),
 s25:C(40,'#06363a',8)+C(40,'#b6fff4',.8,"stroke-dasharray='5 5'")+spin(1.8,C(40,'#00e0e0',5,"stroke-dasharray='55 197' stroke-linecap='round' opacity='.6'")+"<circle cx='50' cy='91' r='3' fill='#fff'/>",-360),
 s50:[[37,'#ff2bd6',"70 12 100 8"],[43,'#35f0ff',"20 10 160 14"]].map(([r,c,d])=>C(r,c,5,`opacity='.25' stroke-dasharray='${d}'`)+C(r,c,2.2,`stroke-dasharray='${d}'`,an('opacity','1;1;.2;1;.4;1;1',2.6))).join(''),
 s100:[0,60,120].map((a,i)=>`<g transform='rotate(${a} 50 50)'><ellipse cx='50' cy='50' rx='48' ry='19' fill='none' stroke='#8d6bff' stroke-width='.8' opacity='.8'/><circle r='${3.4-i*.6}' fill='${['#ff8ad8','#7de2ff','#ffd66b'][i]}'><animateMotion dur='${3+i}s' repeatCount='indefinite' path='M2 50a48 19 0 1 0 96 0a48 19 0 1 0-96 0'/></circle></g>`).join('')+C(37,'#5b2cff',2.5),
 film:spin(12,C(41,'#14080c',11)+C(41,'#fff',4,"stroke-dasharray='4 5.73'"))+C(35.8,'#ff4d6d',1.6)+C(47,'#ff4d6d',1),
 dizi:Array.from({length:12},(_,i)=>C(40,'#b7ff6a',5,`stroke-dasharray='17 234.3' stroke-dashoffset='${-i*20.94}'`,an('opacity','1;.15;.15;1',2.4,`begin='${i*.2}s'`))).join('')+C(36.5,'#166534',2),
 kesif:C(39,'#6b2a00',7)+around(36,i=>`<path d='M50 8v${i%3?2:4}' stroke='#ffe0b0' stroke-width='.7'/>`)+P('M46 12 50 -1 54 12Z','#ff5a36')+P('M46 88 50 101 54 88Z','#ffe0b0')+spin(7,"<circle cx='89' cy='50' r='3.5' fill='#fff' stroke='#c2570c' stroke-width='1.5'/>"),
 ag:C(37,'#d7262e',4)+around(12,()=>P('M50 13V1M50 4Q56 9 62 6M50 9Q55 13 60 11','none',"stroke='#fff' stroke-width='.7'"))+`<g><path d='M80 14v60' stroke='#fff' stroke-width='.6'/><circle cx='80' cy='77' r='4.5' fill='#d7262e'/>${around(1,()=>P('M75 73l-5-3M75 77h-6M75 80l-5 4M85 73l5-3M85 77h6M85 80l5 4','none',"stroke='#fff' stroke-width='1'"))}${tr('translate','0 -14;0 6;0 -14',3)}</g>`,
 kar:C(37,'#b8e4ff',4)+P('M22 76l3 16 4-11 4 18 5-13 5 15 7-18 7 18 5-15 5 13 4-18 4 11 3-16Z','#e6f6ff',"stroke='#5aa9e6' stroke-width='.6'")+[12,30,52,70,88].map((x,i)=>`<circle cx='${x}' r='${1.4+i%2}' fill='#fff'>${an('cy','0;100',2.5+i*.5)}${an('opacity','1;0',2.5+i*.5)}</circle>`).join(''),
 isik:C(39,'#1d6b45',2)+C(42,'#35b06f',1,"stroke-dasharray='14 8'")+around(12,i=>`<rect x='48.5' y='8' width='3' height='3' fill='#999'/><ellipse cx='50' cy='6' rx='3.2' ry='4.6' fill='${['#ff4d5e','#ffd34d','#4db8ff','#5dff9e'][i%4]}'>${an('opacity','1;.2;1',1,`begin='${i%2*.5}s'`)}</ellipse>`),
 admin:[1,-1].map(m=>`<g transform='translate(50 0) scale(${m} 1) translate(-50 0)'>${[0,1,2,3].map(i=>P(`M17 ${44+i*9}Q${1+i*2} ${36+i*9} ${i*3} ${17+i*13}Q${8+i*2} ${34+i*10} 19 ${37+i*9}Z`,'#efe9ff',"stroke='#8b6cff' stroke-width='.8'")).join('')}</g>`).join('')+C(37.5,'#7c5cff',4)+spin(2,C(37.5,'#6fe3ff',4,"stroke-dasharray='40 78'"))+P('M35 15 32 1l11 7 7-10 7 10 11-7-3 14Z','#ffe27a',"stroke='#8a6418'")+"<rect x='31' y='82' width='38' height='13' rx='6.5' fill='#0d0a1c' stroke='#b9a4ff'/><text x='50' y='91.5' text-anchor='middle' font-family='system-ui' font-weight='800' font-size='8' letter-spacing='1' fill='#fff'>ADMIN</text>"};
const FRAMES=[
 ['uye','Üye','VYRA üyelerine',['#5c5c66','#ffffff','#2a2a30'],()=>true,0,'Koleksiyon'],
 ['sinirsiz','Sınırsız','Sınırsız üyelere özel',['#8a6418','#fff0b8','#c99b32'],()=>window.vyraMembership?.type==='unlimited',0,'Koleksiyon'],
 ['uc','Bronz','3 yapım bitir (her biri en az 30 dk)',['#5a321a','#f0b27a','#8a5530'],()=>doneList().length>=3,3,'İzleyerek kazan'],
 ['bes','Ateş','5 yapım bitir (her biri en az 30 dk)',['#ff2d00','#ffc83d','#7a1400'],()=>doneList().length>=5,5,'İzleyerek kazan'],
 ['ag','Ağ','Son Spider-Man filmini bitir (en az 30 dk)',['#d7262e','#ff8a8f','#2456d6'],()=>doneList().some(x=>SPIDER.test(x.t)),0,'İzleyerek kazan'],
 ['kar','Kar tanesi','Yılbaşına özel',['#5aa9e6','#ffffff','#b8e4ff'],()=>newYear(),0,'Özel'],
 ['isik','Yılbaşı ışıkları','Yılbaşına özel',['#0f4a30','#35b06f','#12301f'],()=>newYear(),0,'Özel'],
 ['admin','Admin','Yöneticilere özel',['#7c5cff','#ffffff','#6fe3ff'],()=>!!boss.currentUser,0,'Özel']];
const seen=()=>Object.entries(readR()),hours=()=>Math.floor(seen().reduce((t,[,x])=>t+(x.s||0),0)/3600);
const kind=k=>seen().filter(([id,x])=>x.end&&id.startsWith(k+'-')).length,tried=()=>seen().filter(([,x])=>x.s>=600).length;
for(const [id,title,how,colors,need,val,base] of [
 ['ilk','İlk Adım','1 yapım bitir',['#2f8f6b','#c8ffe8','#14513a'],1,()=>doneList().length,'uye'],
 ['on','Gümüş','10 yapım bitir',['#6d7480','#f4f7ff','#8b93a3'],10,()=>doneList().length,'uc'],
 ['yb','Altın Koleksiyoncu','25 yapım bitir',['#b8860b','#fff3b0','#7a5600'],25,()=>doneList().length,'sinirsiz'],
 ['elli','Obsidyen Efsane','50 yapım bitir',['#08080c','#b9a4ff','#1b1530'],50,()=>doneList().length,'bes'],
 ['s1','Isınma','1 saat izle',['#1677ff','#a8d4ff','#0b2f66'],1,hours,'uye'],
 ['s10','Gece Kuşu','10 saat izle',['#3b2a8c','#c7b8ff','#120c33'],10,hours,'kar'],
 ['s25','Maratoncu','25 saat izle',['#00a6a6','#b6fff4','#04484d'],25,hours,'ag'],
 ['s50','Neon','50 saat izle',['#ff2bd6','#35f0ff','#5b1aff'],50,hours,'isik'],
 ['s100','Kozmos','100 saat izle',['#5b2cff','#ff8ad8','#05041a'],100,hours,'kar'],
 ['film','Sinefil','10 film bitir',['#8b0f2a','#ff9aae','#3d0512'],10,()=>kind('movie'),'sinirsiz'],
 ['dizi','Dizi Kurdu','5 farklı dizi bitir',['#166534','#b7ff6a','#052e16'],5,()=>kind('series'),'ag'],
 ['kesif','Kâşif','15 farklı yapım keşfet (en az 10 dk)',['#c2570c','#ffe0b0','#6b2a00'],15,tried,'uc']]){
 FRAMES.push([id,title,how,colors,()=>val()>=need,need,'İzleyerek kazan',val])}
for(const f of FRAMES)if(f[5]&&!f[7])f[7]=()=>doneList().length;
/*bn*/
const bk_R=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const bk_an=(a,v,d,b=0)=>`<animate attributeName='${a}' values='${v}' dur='${d}s' begin='-${b}s' repeatCount='indefinite'/>`;
const bk_mv=(v,d,b=0,t='translate')=>`<animateTransform attributeName='transform' type='${t}' values='${v}' dur='${d}s' begin='-${b}s' repeatCount='indefinite'/>`;
const bk_stars=n=>bk_R(n,i=>`<circle cx='${i*67%400}' cy='${i*37%130}' r='${1+i%3*.4}' fill='#fff'>${bk_an('opacity','1;.2;1',2+i%3,i%5)}</circle>`);
const bk_hill=(y,c)=>`<path d='M0 ${y}L70 ${y-55}L130 ${y-15}L215 ${y-75}L300 ${y-10}L350 ${y-40}L400 ${y-5}V200H0Z' fill='${c}'/>`;
const BANNERS=[
 ['sehir','Gece Şehri','Herkese açık',0,null,['#0b1030','#43216b'],()=>bk_stars(18)+bk_R(11,i=>{const x=i*38-6,h=55+i*47%80;return`<rect x='${x}' y='${200-h}' width='34' height='${h}' fill='#0a0a18'/>`+bk_R(8,j=>`<rect x='${x+6+j%2*14}' y='${208-h+(j>>1)*13}' width='7' height='6' fill='#ffd36b'>${bk_an('opacity','1;1;.15;1',3+(i+j)%5,i+j)}</rect>`)})],
 ['dag','Gün Batımı','10 saat izle',10,hours,['#3b1c6e','#ff8a5c'],()=>`<circle cx='290' cy='100' r='34' fill='#ffe29a'>${bk_an('cy','92;112;92',12)}</circle>`+bk_hill(160,'#6d2f6b')+bk_hill(195,'#1f1033')+bk_R(3,i=>`<g>${bk_mv(`-40 ${30+i*18};440 ${20+i*18}`,14+i*3,i*5)}<path d='M0 0q6 -6 12 0q6 -6 12 0' fill='none' stroke='#1f1033' stroke-width='2'/></g>`)],
 ['okyanus','Okyanus','10 film bitir',10,()=>kind('movie'),['#062a52','#2bb7c9'],()=>`<circle cx='320' cy='45' r='22' fill='#eafcff'/>`+bk_R(3,i=>`<g>${bk_mv(i%2?'-100 0;0 0':'0 0;-100 0',5+i*2)}<path d='M0 ${120+i*25}${' q25 -16 50 0 t50 0'.repeat(5)}V200H0Z' fill='${['#1679a8','#0d5585','#07365e'][i]}'/></g>`)],
 ['aurora','Kuzey Işıkları','5 farklı dizi bitir',5,()=>kind('series'),['#020b1c','#0b2b3f'],()=>bk_stars(24)+bk_R(3,i=>`<path d='M-20 ${60+i*22}Q100 ${10+i*20} 200 ${65+i*15}T420 ${45+i*20}' fill='none' stroke='${['#3dffb0','#4fd6ff','#b86bff'][i]}' stroke-width='26' opacity='.35' style='filter:blur(9px)'>${bk_mv('0 -10;0 16;0 -10',6+i*2,i)}</path>`)+bk_hill(205,'#04101a')],
 ['yagmur','Neon Yağmur','15 yapım keşfet',15,tried,['#14051f','#5a0f55'],()=>`<circle cx='90' cy='120' r='60' fill='#ff2bd6' opacity='.3' style='filter:blur(22px)'/><circle cx='310' cy='80' r='55' fill='#35f0ff' opacity='.25' style='filter:blur(22px)'/>`+bk_R(36,i=>`<line x1='${i*53%420}' y1='-20' x2='${i*53%420-5}' y2='-4' stroke='#bfe9ff' opacity='.6'>${bk_mv('0 0;-60 240',.8+i%4*.2,i%9*.13)}</line>`)],
 ['uzay','Derin Uzay','50 saat izle',50,hours,['#05020f','#2a1458'],()=>bk_stars(40)+`<circle cx='300' cy='110' r='38' fill='#c56bff'/><ellipse cx='300' cy='110' rx='66' ry='14' fill='none' stroke='#ffd6a0' stroke-width='4' transform='rotate(-18 300 110)'/><g>${bk_mv('-60 20;460 150;460 150',5)}<path d='M0 0l-34 -10' stroke='#fff' stroke-width='2'/></g>`]];
const bnOpen=b=>isAdmin()||!b[3]||b[4]()>=b[3];
let bnN=0;const bk_scene=b=>{const n='bn'+(++bnN),s=el('span','bn');s.innerHTML=`<svg viewBox='0 0 400 200' preserveAspectRatio='xMidYMid slice' aria-hidden='true'><defs><linearGradient id='${n}' x2='0' y2='1'><stop stop-color='${b[5][0]}'/><stop offset='1' stop-color='${b[5][1]}'/></linearGradient></defs><rect width='400' height='200' fill='url(#${n})'/>${b[6]()}</svg>`;if(matchMedia('(prefers-reduced-motion:reduce)').matches)s.firstChild.pauseAnimations();return s};
const applyBanner=(node,id)=>{node.querySelector(':scope>.bn')?.remove();const b=BANNERS.find(x=>x[0]===id);node.classList.toggle('vk',!!b);if(/^img:\/[\w.-]+$/.test(id)){const i=el('span','bn bn-img');i.style.backgroundImage=`url(https://image.tmdb.org/t/p/w1280${id.slice(4)})`;node.dataset.bn=id;node.prepend(i);return}if(b){node.dataset.bn=id;node.prepend(bk_scene(b))}else delete node.dataset.bn};
let pvN=0;const preview=(id,src)=>{const f=FRAMES.find(x=>x[0]===id),n='pv'+(++pvN),box=el('span','pv'),hasImg=/^(data:image\/|https:)/i.test(src||'');
 box.innerHTML=`<svg viewBox='0 0 100 100' aria-hidden='true'><defs><radialGradient id='${n}bg' cx='.34' cy='.24' r='.92'><stop stop-color='#3d4660'/><stop offset='.55' stop-color='#161b28'/><stop offset='1' stop-color='#070910'/></radialGradient><linearGradient id='${n}av' x1='0' y1='0' x2='0' y2='1'><stop stop-color='#d9deee'/><stop offset='1' stop-color='#68738f'/></linearGradient><radialGradient id='${n}halo' cx='.5' cy='.5' r='.5'><stop stop-color='#fff' stop-opacity='.18'/><stop offset='.72' stop-color='#fff' stop-opacity='.04'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><clipPath id='${n}c'><circle cx='50' cy='50' r='35.4'/></clipPath></defs><circle cx='50' cy='50' r='46' fill='url(#${n}halo)'/><g clip-path='url(#${n}c)'><rect x='14' y='14' width='72' height='72' fill='url(#${n}bg)'/><g class='pv-sil'><circle cx='50' cy='40.5' r='12.5' fill='url(#${n}av)'/><path d='M25 85c2-16.5 13-25 25-25s23 8.5 25 25z' fill='url(#${n}av)'/></g><image x='14.6' y='14.6' width='70.8' height='70.8' preserveAspectRatio='xMidYMid slice'/></g><circle cx='50' cy='50' r='35.4' fill='#04060c' opacity='.24'/><circle cx='50' cy='50' r='35.4' fill='none' stroke='#03050b' stroke-width='5' opacity='.45'/>${f?ART[id]:''}</svg>`;
 if(hasImg){box.querySelector('image').setAttribute('href',src);box.querySelector('.pv-sil')?.remove()}else box.querySelector('image')?.remove();return box};
/*shop*/
const SHOP={};
const sh_ring=c=>`<circle cx='50' cy='50' r='39' fill='none' stroke='${c}' stroke-width='5'/>`;
const sh_orbit=(n,shape,d)=>`<g>${Array.from({length:n},(_,i)=>`<g transform='rotate(${i*360/n} 50 50)'>${shape}</g>`).join('')}<animateTransform attributeName='transform' type='rotate' from='0 50 50' to='360 50 50' dur='${d}s' repeatCount='indefinite'/></g>`;
/* Koleksiyonlar: cam madalyon çerçevesi ve işlemeli eşya çizimleri; izleme saatiyle açılır */
const kz_G=(id,...c)=>`<linearGradient id='${id}' x1='0' y1='0' x2='.6' y2='1'>${c.map((x,i)=>`<stop offset='${i/(c.length-1)}' stop-color='${x}'/>`).join('')}</linearGradient>`;
const kz_P=(d,f,x='')=>`<path d='${d}' fill='${f}' ${x}/>`,kz_L=(d,c,w,x='')=>kz_P(d,'none',`stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' ${x}`);
const kz_C=(x,y,r,f,a='')=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${f}'>${a}</circle>`;
const kz_spark=(x,y,c,b)=>`<g transform='translate(${x} ${y})'>${kz_P('M0-4L1-1L4 0L1 1L0 4L-1 1L-4 0L-1-1Z',c,"opacity='.2'")}${bk_an('opacity','.2;1;.2',2.4,b)}${kz_P('M0-3L.7-.7L3 0L.7.7L0 3L-.7.7L-3 0L-.7-.7Z',c)}</g>`;
const kz_gem=(x,y,k,a,b)=>`<g transform='translate(${x} ${y}) scale(${k})'>${kz_P('M0-10L6-3L4 8H-4L-6-3Z',a,"stroke='#06101c' stroke-width='1.1'")}${kz_P('M0-10L1 8H-4L-6-3Z',b)}${kz_L('M-6-3L0 0L6-3M0 0L1 8','#fff',.55,"opacity='.72'")}</g>`;
const kz_leaf=(a,c)=>`<g transform='rotate(${a} 50 50)'>${kz_P('M50 10q8-11 15-4q-7 9-15 4',c,"stroke='#06251a' stroke-width='.7'")}${kz_L('M50 10l11-4','#d9ffe9',.55)}</g>`;
const kz_wreath=c=>[16,36,56,76,96,116,136].map(a=>kz_leaf(a,c)+`<g transform='translate(100 0) scale(-1 1)'>${kz_leaf(a,c)}</g>`).join('');
const kz_hammer=`<g transform='translate(23 73) rotate(-38)'>${kz_P('M-3 3h6v22h-6z','url(#wd)',"stroke='#241308' stroke-width='.8'")}${kz_L('M-3 9l6 3M-3 14l6 3M-3 19l6 3','#d9a066',1.3)}${kz_C(0,27,3.4,'url(#au)')}${kz_P('M-16-13h32l4 4v10l-4 4h-32l-4-4v-10z','url(#fe)',"stroke='#1a2130' stroke-width='1.2'")}${kz_P('M-15-11h30l2 2h-34z','#fff',"opacity='.55'")}${kz_L('M-10-8v9M10-8v9','url(#au)',2.6)}${kz_L('M-4-7l8 3-8 3 8 3','#7fe8ff',1.1)}</g>`;
const kz_DEFS=`<defs>
${kz_G('au','#fff9dd','#f3c452','#a26b12','#4a2c04')}
${kz_G('fe','#ffffff','#c9d2e6','#68758f','#1c2334')}
${kz_G('wd','#b07a48','#6b401f','#2a1408')}
${kz_G('fl','#fffbd6','#ffc12b','#ff5000','#8f1500')}
${kz_G('lq','#ffe4ff','#c26bff','#6323a8','#1b0736')}
${kz_G('gr','#dcffee','#4ade80','#059669','#023326')}
${kz_G('bl','#e4f8ff','#38bdf8','#0369a1','#06263c')}
${kz_G('rd','#ffe1e5','#fb4b63','#991228','#3b0410')}
${kz_G('st','#eef3ff','#9aa6bf','#46516b','#161c2a')}
<filter id='sh' x='-35%' y='-35%' width='170%' height='170%'><feDropShadow dx='0' dy='1.7' stdDeviation='1.35' flood-color='#000' flood-opacity='.8'/></filter>
<filter id='gl' x='-70%' y='-70%' width='240%' height='240%'><feGaussianBlur stdDeviation='2.2' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge></filter>
<filter id='bl' x='-40%' y='-40%' width='180%' height='180%'><feGaussianBlur stdDeviation='3'/></filter>
</defs>`;
const kz_medal=g=>`<circle cx='50' cy='50' r='42' fill='none' stroke='#03050b' stroke-width='5' opacity='.9'/><circle cx='50' cy='50' r='40.2' fill='none' stroke='url(#${g})' stroke-width='3.4'/><circle cx='50' cy='50' r='40.2' fill='none' stroke='#fff' stroke-width='.7' stroke-dasharray='86 167' stroke-dashoffset='-42' opacity='.8'/><circle cx='50' cy='50' r='38.1' fill='none' stroke='#03050b' stroke-width='1.4' opacity='.75'/><circle cx='50' cy='50' r='36.9' fill='none' stroke='url(#${g})' stroke-width='.6' opacity='.7'/>`;
const kz_runes=[`M-3-5V5M-3-5L3-1L-3 1`,`M-3 5L3-5M-3-5L3 5`,`M-3-5H3V0H-3V5`,`M0-6V6M-3-2L0-5L3-2M-3 2L0 5L3 2`,`M-3-5L3 0L-3 5M-3 0H3`,`M-3-5V5H3M0-2V2`,`M-3 5L0-6L3 5M-2 1H2`,`M-3-4Q3-4 3 0Q3 4-3 4M-3-4V4`];
const kz_FR=[
['k-cekic','Gök Gürültüsü Çekici','Efsanevi çekiç ve canlı şimşek',20,'Kuzey Fırtınası',['#4cc9ff','#eaffff','#1b2a4a'],
 kz_medal('fe')+`<circle cx='50' cy='50' r='34' fill='none' stroke='#4cc9ff' stroke-width='.6' stroke-dasharray='2 7' opacity='.5'/>`+[['M79 26l-8 12h7l-11 17',0],['M18 55l8-3-2 7 10 5',1.1]].map(([d,b])=>`<g filter='url(#gl)'>${bk_an('opacity','.2;1;.25;.9;.2',2.5,b)}${kz_L(d,'#42b7ff',2.8,"opacity='.75'")}${kz_L(d,'#f2fdff',1)}</g>`).join('')+`<g transform='translate(50 51) rotate(-34)'>${kz_P('M-4.4 0h8.8v27l-4.4 5.5-4.4-5.5z','url(#wd)',"stroke='#1b0d06' stroke-width='1'")}${[3,8,13,18,23].map(y=>kz_L(`M-4 ${y}h8`,'#d9a15e',1.25,"opacity='.8'")).join('')}${kz_C(0,34.5,3.5,'url(#au)',"stroke='#3d2500' stroke-width='.7'")}${kz_P('M-23-17Q-25-22-18-22H18Q25-22 23-17V1Q23 7 17 7H-17Q-23 7-23 1Z','url(#fe)',"stroke='#080d18' stroke-width='1.4'")}${kz_P('M-22-16H22V-10H-22Z','#fff',"opacity='.35'")}${kz_P('M-18-22H18L15-27H-15Z','url(#au)',"stroke='#3d2500' stroke-width='.8'")}<rect x='-5' y='-18' width='10' height='22' rx='2' fill='#0a1424' opacity='.62'/>${kz_L('M-10-14l5 4-5 4 5 4M10-14l-5 4 5 4-5 4','#8df2ff',1.35,"filter='url(#gl)'")}${[-19.5,-13,13,19.5].map(x=>kz_C(x,-19,1.15,'#fff7d6')).join('')}</g>`],
['k-run','Rün Taşları','Sırayla parlayan on taş',8,'Kuzey Fırtınası',['#22d3ee','#cffafe','#083344'],
 kz_medal('st')+`<circle cx='50' cy='50' r='38' fill='none' stroke='#35f0ff' stroke-width='.6' stroke-dasharray='1.5 5' opacity='.55'/>`+Array.from({length:10},(_,i)=>`<g transform='rotate(${i*36} 50 50)'><g transform='translate(50 8)'><g transform='scale(.72)'>${kz_P('M-5.2-6.5L0-8.5L5.2-6.5L6.4 0L4.2 8.2L-4.2 8.2L-6.4 0Z','url(#st)',"stroke='#070c16' stroke-width='1.1'")}${kz_P('M-5.2-6.5L0-8.5L0 8.2L-4.2 8.2L-6.4 0Z','#fff',"opacity='.14'")}<g transform='translate(0 -1) scale(.62)' filter='url(#gl)'><path d='${kz_runes[i%kz_runes.length]}' fill='none' stroke='${i%3?'#6ff5ff':'#8effd0'}' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'>${bk_an('opacity','.55;1;.55',2.6,i*.25)}</path></g></g></g></g>`).join('')],
['k-kalkan','Muhafız Kalkanı','Perçinli kalkan ve defne',5,'Kuzey Fırtınası',['#93a4c3','#ffffff','#1e3a5f'],
 kz_medal('au')+kz_wreath('#3f9e67')+`<g transform='translate(50 54)'>${kz_P('M-22-21H22V0C22 14 11 23 0 28C-11 23-22 14-22 0Z','url(#au)',"stroke='#2a1800' stroke-width='1.2'")}${kz_P('M-18-17H18V0C18 11.5 9 19.5 0 23.8C-9 19.5-18 11.5-18 0Z','url(#fe)',"stroke='#0b1220' stroke-width='1'")}${kz_P('M-18-17H18V-5H-18Z','url(#wd)',"opacity='.9'")}${kz_P('M-18-5H18V0H-18Z','url(#au)')}${kz_L('M-14-11H14','#fff',.7,"opacity='.35'")}${kz_L('M0-17V23','#0b1220',1.4,"opacity='.55'")}${kz_gem(0,-1,1.05,'url(#bl)','#0369a1')}${[-13,-7,7,13].map(x=>kz_C(x,-2,1.3,'#fff3c4')+kz_C(x-.4,-2.5,.55,'#fff')).join('')}${kz_P('M-9-23L0-30L9-23L4-23L0-27L-4-23Z','url(#au)',"stroke='#2a1800' stroke-width='.8'")}</g>`],
['e-kilic','Alevli Kılıç','Kendi alevinde dönen kılıç',15,'Büyülü Orman',['#ff6a00','#ffe08a','#5a1200'],
 kz_medal('fl')+`<circle cx='50' cy='50' r='33' fill='none' stroke='#ff9d2e' stroke-width='5' opacity='.14' filter='url(#bl)'/>`+`<g transform='rotate(38 50 50) translate(50 50)'>${kz_P('M0-34L6.2-23L5.4 7L-5.4 7L-6.2-23Z','url(#fe)',"stroke='#0c1220' stroke-width='1.1'")}${kz_P('M0-34L0 7L-5.4 7L-6.2-23Z','url(#st)',"opacity='.35'")}${kz_L('M0-32V6','#fff',.75,"opacity='.7'")}<g filter='url(#gl)'>${bk_an('opacity','.78;1;.82;.95;.78',2.4,0)}${kz_P('M-6-22C-15-17-8-10-13-3C-8-6-4-1-6 6C-1 2-2-5-5-9C-1-13-3-19-6-22Z','url(#fl)')}${kz_P('M6-19C14-14 8-8 13-1C8-4 4 1 6 7C1 2 2-4 5-8C1-12 3-17 6-19Z','url(#fl)',"opacity='.9'")}</g><g transform='translate(0 11)'>${kz_P('M-17-3Q0 2 17-3L16 3Q0 8-16 3Z','url(#au)',"stroke='#3d2500' stroke-width='.8'")}${kz_P('M-17-3Q0 2 17-3','#fff',"opacity='.35'")}${kz_gem(0,0,.62,'url(#rd)','#991228')}</g>${kz_P('M-4 15H4V29Q0 33-4 29Z','url(#wd)',"stroke='#1b0d06' stroke-width='.8'")}${[19,23,27].map(y=>kz_L(`M-3.6 ${y}h7.2`,'#e2aa62',1.1,"opacity='.8'")).join('')}${kz_C(0,32.5,4.2,'url(#au)',"stroke='#3d2500' stroke-width='.8'")}${kz_C(0,32.5,1.5,'url(#rd)')}</g>`+[[22,34,.2],[73,69,1.2],[79,31,.7]].map(([x,y,b])=>`<circle cx='${x}' cy='${y}' r='1.4' fill='#ffb44d' filter='url(#gl)'>${bk_mv('0 0;-1 -6;0 0',2.2,b)}${bk_an('opacity','.9;.2;.9',2.2,b)}</circle>`).join('')],
['e-asa','Büyücü Asası','Sarmaşık, kristaller ve asa',12,'Büyülü Orman',['#22c55e','#bbf7d0','#14351f'],
 kz_medal('gr')+`<circle cx='60' cy='23' r='15' fill='#34d399' opacity='.25' filter='url(#bl)'/>`+kz_L('M31 88C38 68 45 48 57 27','url(#wd)',5.6)+kz_L('M33 85C39 67 46 48 56 29','#e0b27a',.9,"opacity='.55'")+kz_L('M57 27C62 18 58 11 67 9M57 27C50 20 54 13 49 10','url(#wd)',2.6)+kz_gem(62,21,1.35,'url(#gr)','#047857')+kz_gem(50,24,.8,'url(#bl)','#0369a1')+kz_gem(69,31,.72,'url(#gr)','#059669')+[[41,58,-55,'#2f9e6e'],[47,45,35,'#3fae7a'],[38,72,40,'#27855c'],[52,34,-40,'#4fc28e']].map(([x,y,a,c])=>`<g transform='translate(${x} ${y}) rotate(${a}) scale(.62)'>${kz_P('M0 0q10-8 18-1q-8 8-18 1',c,"stroke='#052a1c' stroke-width='.9'")}${kz_L('M2 0l11-1','#c8ffe6',.7)}</g>`).join('')+kz_spark(23,38,'#d9ffee',0)+kz_spark(70,12,'#d9ffee',1.1)+kz_spark(84,48,'#aff5d0',.5)+`<circle cx='62' cy='21' r='9' fill='none' stroke='#9fffd5' stroke-width='.6' stroke-dasharray='2 4' opacity='.6'/>`],
['e-iksir','Sihirli İksir','Kaynayan mor iksir şişesi',6,'Büyülü Orman',['#a855f7','#f0abfc','#3b0764'],
 kz_medal('lq')+`<circle cx='50' cy='54' r='25' fill='#a855f7' opacity='.20' filter='url(#bl)'/>`+`<clipPath id='kzBottle'><path d='M-4.5-25H4.5V-16C14-11 22-1 22 11C22 23 12 30 0 30C-12 30-22 23-22 11C-22-1-14-11-4.5-16Z'/></clipPath>`+`<g transform='translate(50 51)'>${kz_P('M-4.5-25H4.5V-16C14-11 22-1 22 11C22 23 12 30 0 30C-12 30-22 23-22 11C-22-1-14-11-4.5-16Z','#12081f',"opacity='.7' stroke='#eed4ff' stroke-width='1.4'")}<g clip-path='url(#kzBottle)'>${kz_P('M-24 2H24V32H-24Z','url(#lq)')}${kz_P('M-24 2Q0-3 24 2V8Q0 3-24 8Z','#f4ccff',"opacity='.85'")}${[[-9,9,2.2,0,2],[7,14,1.6,1,2.6],[0,22,1.2,2,3.2],[-10,20,.9,1,2.8]].map(([x,y,r,b,d])=>`<circle cx='${x}' cy='${y}' r='${r}' fill='#fff' opacity='.65'>${bk_an('cy',`${y};${y-12};${y}`,d,b)}${bk_an('opacity','.7;.15;.7',d,b)}</circle>`).join('')}</g>${kz_L('M-15 9C-17 15-14 21-9 24','#fff',1.2,"opacity='.55'")}${kz_L('M-10 12C-11 15-10 18-8 20','#fff',.7,"opacity='.5'")}<rect x='-5.5' y='-27' width='11' height='9' rx='2.4' fill='url(#fe)' opacity='.92' stroke='#1a0d04' stroke-width='.7'/><rect x='-5' y='-34' width='10' height='8' rx='2.4' fill='url(#wd)' stroke='#1b0d06' stroke-width='.8'/><rect x='-5.8' y='-27.5' width='11.6' height='2.3' rx='1' fill='url(#au)'/></g>`+`<g filter='url(#gl)' opacity='.8'>${kz_L('M26 76C18 70 26 63 20 57M74 76C82 70 74 64 80 58','#d9a4ff',1.2)}</g>`+kz_spark(25,30,'#f3d6ff',0)+kz_spark(76,25,'#f3d6ff',.9)+kz_spark(82,52,'#e5b8ff',1.5)],
['e-hazine','Hazine ve Anahtar','Sandık, altınlar ve yakut anahtar',10,'Büyülü Orman',['#f59e0b','#fde68a','#78350f'],
 kz_medal('au')+`<circle cx='45' cy='62' r='26' fill='#f59e0b' opacity='.18' filter='url(#bl)'/>`+`<g transform='translate(76 22) rotate(34)'>${kz_C(0,0,6.4,'none',"stroke='url(#au)' stroke-width='3'")}${kz_C(0,0,2.2,'url(#rd)',"stroke='#fff' stroke-width='.4'")}<rect x='-1.8' y='5' width='3.6' height='21' rx='1.4' fill='url(#au)' stroke='#3d2500' stroke-width='.6'/>${kz_L('M1.8 21h5v4h-5M1.8 15.5h4v3.2h-4','url(#au)',1.8)}</g>`+[[20,74,4.6],[27,82,4.2],[73,80,4.4],[82,72,3.6],[66,88,3.2]].map(([x,y,r])=>`<g><ellipse cx='${x}' cy='${y+1.4}' rx='${r}' ry='${r*.45}' fill='#5a3703'/><ellipse cx='${x}' cy='${y}' rx='${r}' ry='${r*.52}' fill='url(#au)' stroke='#6b4304' stroke-width='.4'/><ellipse cx='${x-r*.3}' cy='${y-r*.18}' rx='${r*.32}' ry='${r*.14}' fill='#fff' opacity='.5'/></g>`).join('')+`<g transform='translate(44 66)'>${kz_P('M-21-5Q-21-18 0-18Q21-18 21-5Z','url(#wd)',"stroke='#1b0d06' stroke-width='1.2'")}${kz_P('M-21-5H21V15Q21 19 17 19H-17Q-21 19-21 15Z','url(#wd)',"stroke='#1b0d06' stroke-width='1.2'")}<rect x='-21' y='-5' width='42' height='4' fill='url(#au)' stroke='#3d2500' stroke-width='.6'/><rect x='-16' y='-18' width='5' height='37' fill='url(#au)' opacity='.92'/><rect x='11' y='-18' width='5' height='37' fill='url(#au)' opacity='.92'/>${kz_P('M-21-5Q-21-18 0-18Q21-18 21-5','none',"stroke='url(#au)' stroke-width='2.2'")}${kz_P('M-5-8H5V4L0 8L-5 4Z','url(#au)',"stroke='#3d2500' stroke-width='.8'")}${kz_C(0,0,1.6,'#241308')}${kz_L('M0 8V11','#241308',1.5)}${kz_L('M-14-10H14','#fff',.6,"opacity='.25'")}</g>`+kz_spark(28,48,'#fff3b0',.5)+kz_spark(88,44,'#fff3b0',1.5)+kz_spark(64,14,'#fff3b0',.9)]
];
for(const[id,name,desc,h,cat,cols,art]of kz_FR){FRAMES.push([id,name,`${h} saat izle`,cols,()=>hours()>=h,h,'İzleyerek kazan',hours]);const m=/^(kz_medal\('[a-z]+'\)(?:kz_wreath\('[^']+'\))?)/.exec(art),ring=m?m[1]:'',item=art.slice(ring.length);ART[id]=kz_DEFS+`<circle cx='50' cy='50' r='41' fill='none' stroke='${cols[0]}' stroke-width='8' filter='url(#bl)' opacity='.7'><animate attributeName='opacity' values='.25;.68;.25' dur='3.2s' repeatCount='indefinite'/></circle><g filter='url(#sh)'>${ring}${id==='k-run'?item:`<g transform='translate(79 79) scale(.36) translate(-50 -50)'>${item}</g>`}</g>`+[[11,29,0],[89,62,.8],[61,94,1.6]].map(([x,y,b])=>kz_spark(x,y,cols[1],b)).join('');SHOP[id]={type:'frame',name,desc,cat,price:h*20}}
/* yöneticiye bütün çerçeveler açık */
for(const f of FRAMES){const need=f[4];f[4]=()=>isAdmin()||need()}
const kz_mist=(y,c,o)=>kz_P(`M0 ${y}q60-30 120-5t130-5t150-8V200H0Z`,c,`opacity='${o}'`);
for(const[id,name,h,cat,cols,art]of[
['b-kuzey','Kuzey Fırtınası',10,'Kuzey Fırtınası',['#050b1f','#274b7a'],()=>kz_DEFS+bk_stars(20)+[0,1,2,3,4,5,6].map(i=>`<ellipse cx='${i*68}' cy='${8+i%3*9}' rx='62' ry='22' fill='${i%2?'#141f3d':'#1d2c52'}'/>`).join('')+[['M80 25L65 70h16L55 130',0],['M322 22l12 46h-18l30 55',1.3]].map(([d,b])=>`<g>${bk_an('opacity','0;0;1;.1;.8;0',4,b)}${kz_L(d,'#38bdf8',9,"opacity='.35'")}${kz_L(d,'#eaffff',2.5)}</g>`).join('')+bk_hill(165,'#2b3f66')+bk_hill(198,'#101a30')+`<g transform='translate(230 45) scale(1.9) translate(-23 -73)'>${kz_hammer}</g>`+kz_mist(182,'#7fb4ff',.16)],
['b-orman','Büyülü Orman',10,'Büyülü Orman',['#04181c','#11605c'],()=>bk_R(9,i=>kz_P(`M${i*52-20} 200q22-70 8-200h${12+i%3*7}q-8 130 18 200z`,i%2?'#06272a':'#0a3638'))+kz_mist(150,'#2dd4bf',.14)+kz_mist(175,'#031416',1)+bk_R(14,i=>`<g transform='translate(${i*31+9} ${178+i%3*5})'>${kz_P('M-9 0q-2-14 3-28q3 15 2 28M0 0q4-18 14-22q-9 9-8 22',i%2?'#14807a':'#0f5f5c')}</g>`)+bk_R(28,i=>kz_C(i*73%400,i*47%170,1+i%3*.6,'#c8fff0',bk_an('opacity','.1;1;.1',2+i%4,i%6)))+[[70,160,'#4ade80'],[88,170,'#22d3ee'],[318,164,'#22d3ee'],[336,174,'#4ade80']].map(([x,y,c])=>kz_gem(x,y,2,c,'#0f766e')).join('')]]){
 BANNERS.push([id,name,`${h} saat izle`,h,hours,cols,art]);SHOP[id]={type:'banner',name,desc:`${h} saat izle`,cat,price:h*20}}
/* Editor's Choice: her banner, bağlı yapım en az 45 dakika izlenince açılır. Görseller assets/ içinde.
   focus: kare önizlemenin ortalanacağı nokta (0-400). re: izleme kaydındaki başlıkla eşleşir. */
const MISSION_MIN=45,missionIds=()=>{try{return JSON.parse(localStorage.getItem('vyra-mission'))||{}}catch{return{}}};
const watchedMin=(id,m)=>{const pre=m.type+'-',mid=missionIds()[id];return Math.floor(Math.max(0,...Object.entries(readR()).filter(([k,x])=>k.startsWith(pre)&&(k===pre+mid||m.re.test(String(x.t||'').trim()))).map(([,x])=>x.s||0))/60)};
for(const[id,name,file,focus,type,q,year,re]of[
['fb-neon','Neon Şehir','neon.gif',140,'series','Blade Runner 2099',2026,/blade runner[\s:]*2099/i],
['fb-maske','Demir Maske','maske.jpg',205,'movie','Avengers: Doomsday',2026,/(avengers|yenilmezler).*(doomsday|kıyamet)/i],
['fb-ofke','Öfkeli Bruce','ofke.jpg',200,'movie','Spider-Man: Brand New Day',2026,/brand new day|yepyeni (bir )?g[uü]n/i],
['fb-zirh','Adım Iron Man','zirh.gif',236,'movie','Avengers: Endgame',2019,/(avengers|yenilmezler).*(endgame|son oyun)/i],
['fb-scream','Alo, Sidney?','scream.gif',156,'movie','Scream 7',2026,/^(scream|çığlık) (7|vii)$/i],
['fb-orumcek','Örümcek Hissi','orumcek.gif',157,'movie','The Amazing Spider-Man 2',2014,/(amazing spider.?man|nan[ıi]lmaz örümcek.?adam) 2/i],
['fb-deadpool','Maksimum Çaba','deadpool.gif',300,'movie','Deadpool 2',2018,/^deadpool 2$/i]]){
 const mission={type,q,year,re,file},text=`${q} ${type==='series'?'dizisinden':'filminden'} en az ${MISSION_MIN} dk izle`;
 BANNERS.push([id,name,text,1,()=>watchedMin(id,mission)>=MISSION_MIN?1:0,['#000','#000'],()=>`<image href='./assets/bn-${file}' width='400' height='200' preserveAspectRatio='xMidYMid slice'/>`,focus]);SHOP[id]={type:'banner',name,desc:text,cat:'Editör',mission}}
/* kendi bannerın: 30 saatte açılır, görsel bu cihazda saklanır (GIF hareketli kalır) */
let ownUrl='';
const ownStore=()=>new Promise((ok,no)=>{const r=indexedDB.open('vyra-own-banner',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const ownSet=blob=>{if(ownUrl)URL.revokeObjectURL(ownUrl);ownUrl=URL.createObjectURL(blob)};
const ownSave=async blob=>{const db_=await ownStore();await new Promise((ok,no)=>{const t=db_.transaction('b','readwrite');t.objectStore('b').put(blob,'k');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});ownSet(blob)};
ownStore().then(d=>{const q=d.transaction('b').objectStore('b').get('k');q.onsuccess=()=>{if(q.result)ownSet(q.result)}}).catch(()=>{});
BANNERS.push(['own','Kendi bannerın','30 saat izle',30,hours,['#000','#222'],()=>ownUrl?`<image href='${ownUrl}' width='400' height='200' preserveAspectRatio='xMidYMid slice'/>`:'']);
SHOP.own={type:'banner',name:'Kendi bannerın',desc:'30 saat izle, galeriden yükle',cat:'Kendi',price:600};
['Sinema','Epik','El Yazısı','Apple','Fortnite','Discord'].forEach((n,i)=>SHOP['f'+(i+1)]={type:'style',name:n,desc:'İsim yazı tipi',cat:'Yazı',price:120,set:{font:i+1}});
for(const[k,n,p]of[['altin','Altın',250],['neon','Neon',200],['ates','Ateş',220],['gok','Gökkuşağı',280]])SHOP['e-'+k]={type:'style',name:n,desc:'Animasyonlu isim efekti',cat:'İsim efekti',price:p,set:{fx:k}};
for(const[k,n]of[['#5865f2','Blurple'],['#57f287','Yeşil'],['#fee75c','Sarı'],['#eb459e','Fuşya'],['#ed4245','Kırmızı']])SHOP['c-'+k.slice(1)]={type:'style',name:n,desc:'Profil teması',cat:'Tema',price:100,set:{color:k}};
for(const[k,n]of[['capraz','Çapraz'],['merkez','Merkez'],['poster','Poster'],['sag','Sağ Köşe'],['dalga','Dalga']])SHOP['l-'+k]={type:'style',name:n,desc:'Kart düzeni',cat:'Düzen',price:150,set:{lay:k}};
const BASE={font:0,fx:'duz',color:'#8b5cf6',lay:'klasik'};
const isAdmin=()=>!!boss.currentUser||localStorage.getItem('vyra-admin')==='1';
const markAdmin=()=>{const uid=me.currentUser?.uid;if(uid&&boss.currentUser)F.setDoc(F.doc(adb,'adminler',uid),{at:now()}).catch(()=>{})};
const applyFrame=(node,id,admin=isAdmin())=>{if(!node)return;const f=FRAMES.find(x=>x[0]===id&&(id!=='admin'||admin));node.classList.toggle('vf',!!f);node.classList.toggle('vf-admin',!!f&&id==='admin');
 ['--c1','--c2','--c3'].forEach((k,i)=>f?node.style.setProperty(k,f[3][i]):node.style.removeProperty(k));if(f)node.style.setProperty('--deco',svg(ART[id]));else node.style.removeProperty('--deco')};
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.vf{position:relative;isolation:isolate}
html body .vf.vf.vf{overflow:visible!important;border-radius:50%!important;border:0!important;padding:0!important;background:none!important;box-shadow:none!important}
html body .vf.vf.vf>img{width:100%!important;height:100%!important;border-radius:50%!important;object-fit:cover;border:0!important;box-shadow:none!important}
html body .vf.vf.vf::after{display:none!important}
html body .vf.vf.vf::before{content:''!important;display:block!important;position:absolute!important;inset:-20%!important;transform:none!important;padding:0!important;border-radius:0!important;background:var(--deco) center/100% 100% no-repeat!important;box-shadow:none!important;filter:drop-shadow(0 0 3px var(--c1));pointer-events:none;z-index:2;animation:none!important}
#vyra-profile-card .vp-big{margin:18px}
.vp-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin:14px 0;border-radius:16px;background:#050507;box-shadow:inset 0 1px 3px #000,0 1px 0 #ffffff14}
.vp-tabs button{min-height:40px;border:0;border-radius:12px;background:none;color:#8e8e99;font:600 14px system-ui}
.vp-tabs button[aria-selected=true]{color:#fff;background:linear-gradient(#2b2738,#17151f);box-shadow:inset 0 1px 0 #ffffff26,0 6px 14px #0009}
.vp-pane{padding:14px;margin-bottom:16px;border-radius:22px;background:linear-gradient(160deg,#17171d,#09090c);box-shadow:inset 0 1px 0 #ffffff1c,0 16px 34px #0008}
.vf-h{margin:6px 0 10px;color:#fff;font:600 14px system-ui}
.vf-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
.vf-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 6px 10px;border:1px solid #ffffff12;border-radius:18px;background:linear-gradient(165deg,#22222a,#0c0c10);box-shadow:inset 0 1px 0 #ffffff1a,0 8px 16px #0008;color:#fff;font:600 12px/1.3 system-ui;text-align:center;transition:transform .15s}
.vf-item:active{transform:scale(.95)}.vf-item.on{border-color:#a88dff;box-shadow:inset 0 0 22px #7c5cff40,0 0 0 1px #a88dff}
.vf-item i{display:block;width:54px;height:54px;margin-bottom:10px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#3a3a44,#101014) center/cover}
.vf-item.lock i{filter:saturate(.35) brightness(.65)}.vf-item small{color:#8e8e99;font:500 10px/1.3 system-ui}
.vf-item progress{width:80%;height:4px;accent-color:#a88dff}
#vyra-profile-card .vp-avatars{padding:2px;gap:12px}
#vyra-profile-card .vp-avatar,#vyra-profile-card .vp-add{border:1px solid #ffffff1a;box-shadow:inset 0 1px 0 #ffffff26,0 8px 16px #000a;transition:transform .15s}
#vyra-profile-card .vp-avatar.selected{border-color:#a88dff;box-shadow:0 0 0 2px #a88dff,0 0 18px #7c5cff80;transform:translateY(-2px)}
@media(prefers-reduced-motion:reduce){.vf::before,.vf::after{animation:none!important}}`}));
U.onAuthStateChanged(boss,()=>{markAdmin();applyFrame(document.getElementById('profileBtn'),localStorage.getItem('vyra-frame'))});

requestAnimationFrame(()=>applyFrame(document.getElementById('profileBtn'),localStorage.getItem('vyra-frame')));

window.vyraWatchHistory=async()=>{if(!ref)return null;try{await loadCloud()}catch(e){if(!Object.keys(readPending()).length)throw e}return mergedHistory()};
window.vyraClearWatchHistory=async()=>{if(!ref)return false;await updateDoc(ref,{watchHistory:[]});cloudHist=[];inflight={};activeWatchEntry=null;writePending({});return true};
let epGuard=0;
window.addEventListener('message',event=>{
 const frame=document.getElementById('bingeFrame');if(!frame||event.source!==frame.contentWindow||!event.data||event.data.source!=='bingeapi_player'||!activeWatchEntry||activeWatchEntry.opening)return;
 const kind=event.data.event,info=Number(event.data.info);
 /* yeni bölüm açıldıktan hemen sonra eski oynatıcıdan gelen mesajlar yok sayılır */
 if(Date.now()<epGuard&&kind!=='duration')return;
 if(kind==='time'&&Number.isFinite(info)&&info>=5){
  activeWatchEntry={...activeWatchEntry,position:info,duration:Number(window.vyraPlayerDuration)||activeWatchEntry.duration||0};
  if(Date.now()-lastLocal>=5000)saveLocal();
  if(Date.now()-lastFlush>=900000)commitHistory();
 }
 if(kind==='duration'&&Number.isFinite(info)&&info>0){window.vyraPlayerDuration=info;activeWatchEntry={...activeWatchEntry,duration:info};}
 if(kind==='pause'){saveLocal();const wait=300000-(Date.now()-lastFlush);if(wait<=0)flushHistory();else{clearTimeout(flushTimer);flushTimer=setTimeout(flushHistory,wait)}}
 if(kind==='ended'){activeWatchEntry=vyDone(activeWatchEntry);commitHistory();activeWatchEntry=null;}
});
window.addEventListener('vyra-episode-done',()=>{if(!activeWatchEntry||activeWatchEntry.opening)return;epGuard=Date.now()+4000;activeWatchEntry=vyDone(activeWatchEntry);commitHistory();activeWatchEntry=null});
document.getElementById('bingePlayer')?.addEventListener('close',()=>{commitHistory();activeWatchEntry=null});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')commitHistory()});
window.addEventListener('pagehide',commitHistory);
window.addEventListener('online',flushHistory);

const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null&&x!=='')n.textContent=x;return n};
const toast=(t,bad)=>{const n=el('div','va-toast'+(bad?' bad':''),t);auth.append(n);setTimeout(()=>n.remove(),bad?4500:2800)};
const err=e=>e.code==='permission-denied'?'Yetki yok: Firestore kuralları bu işleme izin vermiyor.':'Hata: '+(e.code||e.message);
const setName=async(x,n)=>{const nameRev=Date.now();await updateDoc(x.ref,{profileName:n,nameRev});Object.assign(x,{profileName:n,nameRev});updateDoc(doc(adb,'siralama',x.id),{name:n}).catch(()=>{});renderDevices();toast('Profil adı güncellendi')};
const btn=(x,f,c='')=>{const b=el('button','va-action '+c,x);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await f()}catch(e){toast(err(e),true)}finally{b.disabled=false}};return b};
const dlg=(text,o={})=>new Promise(res=>{
 const m=el('div','va-modal'),b=el('div'),inp=o.input?document.createElement('textarea'):null,row=el('div','va-drow');
 const done=v=>{document.removeEventListener('keydown',onKey,true);m.remove();res(v)};
 const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done(null)}};
 document.addEventListener('keydown',onKey,true);m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 if(!o.input)m.onclick=e=>{if(e.target===m)done(null)};
 b.append(el('p','va-dtext',text));
 if(inp){inp.rows=o.value&&!o.edit?3:4;inp.placeholder=o.ph||'';inp.value=o.value||'';b.append(inp)}
 const no=el('button','va-action',o.value&&!o.edit?'Kapat':'Vazgeç'),ok=el('button','va-action '+(o.danger?'dangerfill':'primary'),o.ok||'Tamam');
 no.type=ok.type='button';no.onclick=()=>done(null);ok.onclick=()=>done(inp?(inp.value.trim()||(o.optional?'':null)):true);
 if(o.value&&!o.edit)row.append(no);else row.append(no,ok);
 b.append(row);m.append(b);auth.append(m);if(inp){inp.focus();if(o.value&&!o.edit)inp.select()}else(o.danger?no:ok).focus()});
async function copy(t){
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(t);return true}}catch{}
 const ta=document.createElement('textarea');ta.value=t;ta.readOnly=true;ta.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
 auth.append(ta);ta.focus();ta.select();ta.setSelectionRange(0,t.length);
 let ok=false;try{ok=document.execCommand('copy')}catch{}
 ta.remove();return ok}
const doCopy=async(t,label)=>{if(await copy(t))toast(label||'Kopyalandı');else await dlg('Otomatik kopyalanamadı. Metni seçip elle kopyala:',{input:true,value:t})};

const S={codes:[],devs:[],sel:new Set(),f:'all',q:'',dq:'',mq:'',at:0,lim:40,dlim:30};
const AS=(()=>{let o={};try{o=JSON.parse(localStorage.vyraAdm||'{}')}catch{}return Object.assign({type:'standard',n:5,confirmGen:true,confirmBulk:true},o)})();
const saveAS=()=>{try{localStorage.vyraAdm=JSON.stringify(AS)}catch{}};
const DAY=864e5,LIVE={per:'all',type:'all'};
/* Sürüm numarası: her güncellemede bir artırılır; "yenile uyarısı" bununla karşılaştırır */
const BUILD=window.VYRA_BUILD;
const ms=t=>t&&t.toMillis?t.toMillis():0;
const ago=t=>{const m=ms(t);if(!m)return'-';const s=(Date.now()-m)/1000;if(s<60)return'az önce';if(s<3600)return Math.floor(s/60)+' dk önce';if(s<86400)return Math.floor(s/3600)+' sa önce';return Math.floor(s/86400)+' gün önce'};
const isToday=t=>!!t&&new Date(t).toDateString()===new Date().toDateString();
const isOnline=x=>!x.banned&&!!ms(x.lastSeen)&&Date.now()-ms(x.lastSeen)<20*60*1000;
const isTodayActive=x=>!x.banned&&!isOnline(x)&&isToday(ms(x.lastSeen));
const presenceLabel=x=>x.banned?['● Yasaklı','ban']:isOnline(x)?['● Şu an aktif','used']:isTodayActive(x)?['● Bugün aktifti','today']:['● Çevrimdışı','offline'];
const osName=x=>{const ua=x.ua||'';return /iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':'Cihaz'};
const usersOf=id=>S.devs.filter(d=>d.code===id);
async function load(force){
 if(!force&&S.at&&Date.now()-S.at<30000)return;
 const [c,d]=await Promise.all([getDocs(collection(adb,'codes')),getDocs(collection(adb,'devices')).catch(()=>null)]);
 S.codes=c.docs.map(x=>({id:x.id,ref:x.ref,...x.data()}));
 if(d)S.devs=d.docs.map(x=>({id:x.id,ref:x.ref,...x.data()})).sort((a,b)=>ms(b.lastSeen)-ms(a.lastSeen));
 const have=new Set(S.codes.map(c=>c.id));S.sel=new Set([...S.sel].filter(id=>have.has(id)));
 S.at=Date.now();foot();
}
function foot(){const f=$('va-foot');if(!f)return;const t=S.at?new Date(S.at).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}):'-';f.textContent=`Sürüm ${BUILD} · ${S.codes.length} kod · ${S.devs.length} cihaz · Güncelleme ${t}`}
const stat=(n,l)=>{const d=el('div');d.append(el('b','',String(n)),el('span','',l));return d};
const pill=(t,c)=>el('span','va-pill '+(c||''),t);

/* ---------- KODLAR ---------- */
const FIL={all:['Tümü',()=>true],normal:['30 Gün',c=>c.membershipType!=='unlimited'],unlimited:['Unlimited',c=>c.membershipType==='unlimited'],free:['Verilmedi',c=>c.active&&!c.issued&&!c.claimedBy],used:['Kullanımda',c=>!!c.claimedBy||usersOf(c.id).length>0],off:['Kapalı',c=>!c.active],soon:['Bitmek üzere',c=>{const e=expiryMs(c.expiresAt);return !!e&&e>Date.now()&&e-Date.now()<3*DAY}],expired:['Süresi doldu',c=>{const e=expiryMs(c.expiresAt);return !!e&&e<=Date.now()}]};
const shown=()=>S.codes.filter(c=>FIL[S.f][1](c)&&(!S.q||c.id.includes(S.q)));
async function patch(ids,data,msg){
 for(let i=0;i<ids.length;i+=400){const b=F.writeBatch(adb);ids.slice(i,i+400).forEach(id=>b.update(doc(adb,'codes',id),data));await b.commit()}
 const by=new Map(S.codes.map(c=>[c.id,c]));ids.forEach(id=>{const c=by.get(id);if(c)Object.assign(c,data)});renderCodes();toast(msg)}
async function removeCodes(ids,skip){
 if(!skip&&!await dlg(ids.length===1?ids[0]+' silinsin mi?':ids.length+' kod silinsin mi? Bu geri alınamaz.',{ok:'Sil',danger:1}))return;
 for(let i=0;i<ids.length;i+=400){const b=F.writeBatch(adb);ids.slice(i,i+400).forEach(id=>b.delete(doc(adb,'codes',id)));await b.commit()}
 const gone=new Set(ids);S.codes=S.codes.filter(c=>!gone.has(c.id));ids.forEach(id=>S.sel.delete(id));renderCodes();toast(ids.length+' kod silindi')}
async function gen(n,type='standard'){
 const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',part=()=>[...crypto.getRandomValues(new Uint8Array(4))].map(x=>abc[x%32]).join(''),have=new Set(S.codes.map(c=>c.id)),ids=new Set();
 while(ids.size<n){const id=`VYRA-${part()}-${part()}`;if(!have.has(id))ids.add(id)}
 const b=F.writeBatch(adb);ids.forEach(id=>b.set(doc(adb,'codes',id),{active:true,issued:false,membershipType:type,claimedBy:null,activatedAt:null,expiresAt:null}));await b.commit();
 [...ids].reverse().forEach(id=>S.codes.unshift({id,ref:doc(adb,'codes',id),active:true,issued:false,membershipType:type,claimedBy:null,activatedAt:null,expiresAt:null}));S.f='all';S.q='';S.lim=40;$('va-cq').value='';renderCodes();toast(n+' yeni '+(type==='unlimited'?'Unlimited':'30 günlük')+' kod üretildi')}
async function resetBinding(c){
 if(!c.claimedBy)return;
 if(!await dlg(`${c.id} kodunun cihaz bağlantısı sıfırlansın mı? Eski cihazın erişimi kesilir ve kod başka cihazda kullanılabilir. Kalan süre korunur.`,{ok:'Bağlantıyı sıfırla',danger:1}))return;
 c={...c,...(await F.getDoc(doc(adb,'codes',c.id))).data()};const row=S.codes.find(k=>k.id===c.id);
 const blocked=[...new Set([...(Array.isArray(c.blockedUids)?c.blockedUids:[]),c.claimedBy,...(c.pairUid?[c.pairUid]:[]),...usersOf(c.id).map(d=>d.id)])];
 const b=F.writeBatch(adb);
 b.update(doc(adb,'codes',c.id),{claimedBy:null,claimedKind:null,pairUid:null,nowUid:null,blockedUids:blocked});
 S.devs.filter(d=>d.code===c.id).forEach(d=>b.delete(d.ref));
 await b.commit();Object.assign(row,{claimedBy:null,claimedKind:null,pairUid:null,nowUid:null,blockedUids:blocked});S.devs=S.devs.filter(d=>d.code!==c.id);renderCodes();renderDevices();toast('Cihaz bağlantısı sıfırlandı. Kod başka cihazda kullanılabilir.');
}
function crow(c){
 const us=usersOf(c.id),r=el('div','va-crow'+(c.active?'':' off'));
 const main=el('div','va-cmain'),top=el('div','va-ctop'),t=el('span','va-ctext',c.id);
 const chk=el('button','va-chk'+(S.sel.has(c.id)?' on':''),S.sel.has(c.id)?'✓':'');chk.type='button';chk.setAttribute('aria-label','Seç');chk.onclick=()=>{S.sel.has(c.id)?S.sel.delete(c.id):S.sel.add(c.id);renderCodes()};
 t.onclick=()=>doCopy(c.id,'Kod kopyalandı');
 const tags=el('div','va-ctags'),type=c.membershipType==='unlimited'?'unlimited':'standard';
 tags.append(pill(type==='unlimited'?'♛ UNLIMITED':'◷ 30 GÜN',type==='unlimited'?'unlimited':'normal'),!c.active?pill('KAPALI','off'):c.claimedBy?pill('KULLANIMDA','used'):c.issued?pill('VERİLDİ','used'):pill('STOKTA'));
 top.append(chk,t,tags);
 const end=expiryMs(c.expiresAt),detail=us.length?(us.length>1?'⚠ '+us.length+' cihaz · ':'')+'Kullanan: '+us.map(d=>osName(d)+' · '+ago(d.lastSeen)).join(', '):c.claimedBy?'Etkinleştirildi':c.issued?'Verildi':'Stokta';
 const sub=el('div','va-csub',detail+(end?' · Bitiş: '+new Date(end).toLocaleDateString('tr-TR'):''));
 const acts=el('div','va-cacts open');
 if(!c.claimedBy)acts.append(btn(type==='unlimited'?'30 güne çevir':'Sınırsıza çevir',()=>patch([c.id],{membershipType:type==='unlimited'?'standard':'unlimited',activatedAt:null,expiresAt:null},'Kod türü güncellendi'),'primary'));
 if(c.pairUid||c.claimedKind==='pc')acts.append(btn('PC bağlantısını sıfırla',()=>resetPc(c),'danger'));
 if(c.claimedBy)acts.append(btn('Cihaz bağlantısını sıfırla',()=>resetBinding(c),'danger'));
 acts.append(btn(c.issued?'Verildi işaretini kaldır':'Verildi olarak işaretle',()=>patch([c.id],{issued:!c.issued},c.issued?'Verilme durumu kaldırıldı':'Kod verildi işaretlendi'),'good'),
  btn(c.active?'Kapat':'Aç',()=>patch([c.id],{active:!c.active},'Kod durumu güncellendi'),c.active?'danger':'good'),
  btn('Sil',()=>removeCodes([c.id]),'delete'));
 main.append(top,sub,acts);r.append(main);return r
}

/* ---------- UYGULAMA YÖNETİMİ (bakım / duyuru / sürüm) ---------- */
const APPST={mMsg:null,mDur:0,bText:'',bTone:'info',bDur:864e5};
const fmtLeft=ms=>{if(ms<=0)return 'bitti';const m=Math.round(ms/6e4);return m<60?m+' dk':m<1440?Math.round(m/60)+' sa':Math.round(m/1440)+' gün'};
function chipsRow(opts,get,set){const row=el('div','va-chips va-optchips');for(const [v,l] of opts){const b=el('button','va-chip'+(get()===v?' on':''),l);b.type='button';b.onclick=()=>{set(v);row.querySelectorAll('button').forEach((x,i)=>x.classList.toggle('on',opts[i][0]===get()))};row.append(b)}return row}
function field(tag,val,ph,max,onin){const f=document.createElement(tag);if(tag==='textarea')f.rows=3;f.className='va-in';f.placeholder=ph;f.maxLength=max;f.value=val||'';f.oninput=()=>onin(f.value);return f}
async function renderApp(){
 const v=$('va-view-app'),ref0=doc(adb,'config','app');let c={};
 try{const sn=await getDoc(ref0);c=sn.exists()?sn.data():{}}catch(e){v.replaceChildren(el('p','va-empty',err(e)+' Firestore kurallarına config/app için okuma ve yazma izni eklemelisin.'));return}
 const save=async(patch,msg)=>{await setDoc(ref0,patch,{merge:true});toast(msg);await renderApp()};
 const m=c.maintenance||{},mOn=!!(m.on&&(!m.until||m.until>Date.now()));
 if(APPST.mMsg===null)APPST.mMsg=m.msg||'';
 /* bakım */
 const A=el('div','va-card');A.append(el('h3','','Bakım modu'));
 const st=el('div','va-state '+(mOn?'bad':'ok'));st.textContent=mOn?('● Açık'+(m.until?' · '+fmtLeft(m.until-Date.now())+' sonra kapanır':'')):'● Kapalı';A.append(st);
 A.append(el('p','va-muted','Açıkken tüm kullanıcılar "Bakımdayız" ekranını görür. Sen yönetici olarak girdiysen etkilenmezsin.'),
  field('textarea',APPST.mMsg,'Kullanıcılara gösterilecek mesaj (boşsa varsayılan)',200,x=>APPST.mMsg=x),
  el('p','va-lab','Süre'),chipsRow([[0,'Süresiz'],[30,'30 dk'],[60,'1 saat'],[180,'3 saat']],()=>APPST.mDur,x=>APPST.mDur=x));
 A.append(mOn?btn('Bakımı kapat',async()=>{await save({maintenance:{on:false}},'Bakım modu kapatıldı')},'primary'):
  btn('Bakım modunu aç',async()=>{if(!await dlg('Tüm kullanıcılara "Bakımdayız" ekranı gösterilecek. Açılsın mı?',{ok:'Bakımı aç',danger:1}))return;
   await save({maintenance:{on:true,msg:APPST.mMsg.trim(),until:APPST.mDur?Date.now()+APPST.mDur*6e4:0,at:Date.now()}},'Bakım modu açıldı')},'danger'));
 if(mOn)A.append(btn('Mesajı / süreyi güncelle',async()=>{await save({maintenance:{on:true,msg:APPST.mMsg.trim(),until:APPST.mDur?Date.now()+APPST.mDur*6e4:0}},'Güncellendi')}));
 /* duyuru */
 const b0=c.banner,bLive=!!(b0&&b0.text&&(!b0.until||b0.until>Date.now()));
 const B=el('div','va-card');B.append(el('h3','','Duyuru bandı'));
 if(bLive){const cur=el('div','va-curban');cur.append(el('b','',b0.text),el('small','',b0.until?'Kalan süre: '+fmtLeft(b0.until-Date.now()):'Süresiz yayında'));B.append(cur,btn('Duyuruyu kaldır',async()=>{await save({banner:null},'Duyuru kaldırıldı')},'danger'))}
 B.append(el('p','va-muted','Ana sayfanın üstünde görünür. Süre bitince kendiliğinden kalkar, kullanıcı isterse kapatabilir.'),
  field('textarea',APPST.bText,'Örn: Hafta sonu yeni diziler eklendi!',140,x=>APPST.bText=x),
  el('p','va-lab','Tür'),chipsRow([['info','Bilgi'],['warn','Önemli']],()=>APPST.bTone,x=>APPST.bTone=x),
  el('p','va-lab','Yayın süresi'),chipsRow([[36e5,'1 saat'],[216e5,'6 saat'],[864e5,'24 saat'],[2592e5,'3 gün'],[0,'Süresiz']],()=>APPST.bDur,x=>APPST.bDur=x),
  btn(bLive?'Yeni duyuruyla değiştir':'Yayınla',async()=>{const t=APPST.bText.trim();if(!t){toast('Duyuru metni boş.',true);return}
   await save({banner:{id:Date.now(),text:t,tone:APPST.bTone,until:APPST.bDur?Date.now()+APPST.bDur:0}},'Duyuru yayınlandı');APPST.bText=''},'primary'));
 /* Bildirim: kayıtlı cihazlar, önizleme ve toplu gönderim (GitHub Actions) */
 const P=el('div','va-card pn-card');
 const readyDevs=()=>(S.devs||[]).filter(d=>!d.banned&&!!d.fcmToken),liveDevs=()=>(S.devs||[]).filter(d=>!d.banned);
 const pnIco=p=>{const s=el('span','pn-ico');s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';return s};
 const SENDP='<path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>',REFP='<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>';
 const pnHead=el('div','pn-head'),pnRef=el('button','pn-ref');pnRef.type='button';pnRef.setAttribute('aria-label','Yenile');pnRef.append(pnIco(REFP));pnHead.append(el('h3','','Bildirim'),pnRef);
 const pnStat=(n,l,c)=>{const d=el('div','pn-stat'+(c?' '+c:''));d.append(el('b','',String(n)),el('small','',l));return d};
 const pnStats=el('div','pn-stats'),pnList=el('div','pn-list'),pnNote=el('p','pn-note');
 /* iPhone bildirim önizlemesi: yazdıkça canlı güncellenir */
 const pnPrev=el('div','pn-prev'),pnPi=el('div','pn-pi'),pnPb=el('div','pn-pb'),pnPt=el('div','pn-pt');
 const pnLogo=document.createElement('img');pnLogo.src='./icon-192.png';pnLogo.alt='';pnLogo.onerror=()=>pnLogo.remove();pnPi.append(pnLogo);
 const pvTitle=el('b','pn-ptitle ph','Başlık'),pvBody=el('p','pn-pbody ph','Mesaj');
 pnPt.append(el('span','','VYRA'),el('span','','şimdi'));pnPb.append(pnPt,pvTitle,pvBody);pnPrev.append(pnPi,pnPb);
 const cT=el('small','pn-cnt','0 / 80'),cB=el('small','pn-cnt','0 / 240');
 let send=null;const sendLabel=el('span','','');
 const refresh=()=>{
  const a=pt.value.trim(),b=pb.value.trim();
  pvTitle.textContent=a||'Başlık';pvTitle.classList.toggle('ph',!a);
  pvBody.textContent=b||'Mesaj';pvBody.classList.toggle('ph',!b);
  cT.textContent=pt.value.length+' / 80';cB.textContent=pb.value.length+' / 240';
  if(send)send.classList.toggle('pn-off',!(a&&b&&readyDevs().length))};
 const pt=field('input','','Başlık',80,refresh);
 const pb=field('textarea','','Mesaj',240,refresh);
 const drawPush=()=>{
  const r=readyDevs(),a=liveDevs();
  pnStats.replaceChildren(pnStat(r.length,'Hazır',r.length?'ok':'bad'),pnStat(a.length,'Cihaz'));
  const rows=[...a].sort((x,y)=>(!!y.fcmToken)-(!!x.fcmToken)).slice(0,5).map(d=>{const row=el('div','pn-dev'+(d.fcmToken?' on':''));row.append(el('i',''),el('span','pn-dn',(d.profileName||'').trim()||osName(d)),el('small','',d.fcmToken?'Hazır':'İzin yok'));return row});
  if(a.length>5)rows.push(el('small','pn-more','+ '+(a.length-5)+' cihaz daha'));
  pnList.replaceChildren(...rows);
  pnNote.textContent=r.length?'':'Hazır cihaz yok. Telefonda Bildirimleri aç düğmesine basıp yenile.';pnNote.hidden=!!r.length;
  sendLabel.textContent=r.length?`${r.length} cihaza gönder`:'Gönderilecek cihaz yok';
  refresh()};
 pnRef.onclick=async()=>{if(pnRef.disabled)return;pnRef.disabled=true;pnRef.classList.add('spin');try{S.at=0;await load(true);drawPush();toast('Yenilendi')}catch(e){toast(err(e),true)}finally{pnRef.disabled=false;pnRef.classList.remove('spin')}};
 const pnRow=(lab,inp,c)=>{const w=el('div','pn-row'),h=el('div','pn-rt');h.append(el('span','va-lab',lab),c);w.append(h,inp);return w};
 send=btn('',async()=>{
  const title=pt.value.trim(),body=pb.value.trim(),n=readyDevs().length;
  if(!title||!body){toast('Başlık ve mesajı doldur.',true);return}
  if(!n){toast('Henüz bildirim izni vermiş cihaz yok.',true);return}
  if(!await dlg(`${n} cihaza bildirim gönderilsin mi?`,{ok:'Gönder'}))return;
  try{await dispatchPushNotification(title,body)}catch(e){toast(e.message||'Bildirim gönderilemedi.',true)}
  drawGh();
 },'pn-send');
 send.append(pnIco(SENDP),sendLabel);
 /* GitHub anahtarı durumu: yanlış anahtar kaydedildiyse buradan sıfırlanır */
 const pnGh=el('div','pn-gh'),ghT=el('small',''),ghB=el('button','pn-link','Sıfırla');ghB.type='button';
 const hasTok=()=>{try{return !!localStorage.getItem('vyraGhToken')}catch{return false}};
 const drawGh=()=>{ghT.textContent=hasTok()?'GitHub bağlantısı kayıtlı':'GitHub bağlantısı yok';ghB.hidden=!hasTok()};
 ghB.onclick=()=>{try{localStorage.removeItem('vyraGhToken')}catch{}drawGh();toast('GitHub anahtarı silindi.')};
 pnGh.append(ghT,ghB);drawGh();
 P.append(pnHead,pnStats,pnList,pnNote,pnPrev,pnRow('Başlık',pt,cT),pnRow('Mesaj',pb,cB),send,pnGh);drawPush();
 v.replaceChildren(P,B,A)}

/* ---------- ÜRETİCİ / ÖZET / SEÇİM / CANLI ---------- */
let updateGo=()=>{};
function sw(label,desc,get,set){
 const r=el('div','va-opt'),t=el('div');t.append(el('b','',label),el('small','',desc));
 const b=el('button','va-sw'+(get()?' on':''));b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',get());
 b.onclick=()=>{set(!get());saveAS();b.classList.toggle('on',get());b.setAttribute('aria-checked',get())};
 r.append(t,b);return r}
function renderGen(){
 const box=$('va-ctools'),tl=()=>AS.type==='unlimited'?'Sınırsız':'30 günlük';
 const seg=el('div','va-seg');
 for(const [t,l] of [['standard','30 günlük'],['unlimited','♛ Sınırsız']]){const b=el('button',AS.type===t?'on':'',l);b.type='button';b.onclick=()=>{AS.type=t;saveAS();updateSeg()};seg.append(b)}
 const nums=el('div','va-nums'),PRE=[1,5,10,25,50];
 const inp=el('input');inp.type='number';inp.inputMode='numeric';inp.min='1';inp.max='500';inp.placeholder='Özel';inp.setAttribute('aria-label','Özel adet');
 for(const n of PRE){const b=el('button','','+'+n);b.type='button';b.dataset.n=n;b.onclick=()=>{AS.n=n;saveAS();inp.value='';updateSeg()};nums.append(b)}
 nums.append(inp);
 const go=el('button','va-go');go.type='button';
 function updateSeg(){seg.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',(i===0)===(AS.type==='standard')));
  nums.querySelectorAll('button').forEach(b=>b.classList.toggle('on',Number(b.dataset.n)===AS.n&&!inp.value));
  go.textContent=`${AS.n} adet ${tl()} kod üret`}
 updateGo=updateSeg;
 inp.value=PRE.includes(AS.n)?'':AS.n;
 inp.oninput=()=>{const v=Math.max(0,Math.min(500,parseInt(inp.value,10)||0));if(v){AS.n=v;saveAS()}updateSeg()};
 go.onclick=async()=>{if(go.disabled)return;const n=AS.n;go.disabled=true;try{
   if(AS.confirmGen&&!await dlg(`${n} adet ${tl()} kod üretilsin mi?`,{ok:'Üret'}))return;await gen(n,AS.type)}catch(e){toast(err(e),true)}finally{go.disabled=false}};
 box.replaceChildren(seg,nums,go);updateSeg();
 const set=$('va-cset');if(!set.children.length){set.replaceChildren(el('summary','','Panel ayarları'),
  sw('Kod üretmeden önce onay iste','Yanlışlıkla fazla kod üretmeyi önler.',()=>AS.confirmGen,v=>AS.confirmGen=v),
  sw('Toplu işlemlerde seçimi onayla','Silme, kapatma gibi işlemlerde seçimin özetini gösterir.',()=>AS.confirmBulk,v=>AS.confirmBulk=v))}
}
function renderInsights(){
 const C=S.codes,stock=C.filter(FIL.free[1]).length,soon=C.filter(FIL.soon[1]).length,exp=C.filter(FIL.expired[1]).length,on=S.devs.filter(isOnline).length;
 const items=[[stock<10?'warn':'ok',`Stokta ${stock} kod${stock<10?' · az kaldı':''}`,'free'],[on?'ok':'',`${on} kişi şu an çevrimiçi`,null]];
 if(soon)items.push(['warn',`${soon} kodun süresi 3 gün içinde bitiyor`,'soon']);
 if(exp)items.push(['bad',`${exp} kodun süresi doldu`,'expired']);
 $('va-insights').replaceChildren(...items.map(([k,t,f])=>{const b=el(f?'button':'span','va-ins '+k,t);if(f){b.type='button';b.onclick=()=>{S.f=f;S.lim=40;renderCodes();$('va-code-list').scrollIntoView({behavior:'smooth',block:'start'})}}return b}))}
async function confirmBulk(ids,verb,danger){
 if(!AS.confirmBulk)return true;
 const cs=ids.map(id=>S.codes.find(c=>c.id===id)).filter(Boolean),used=cs.filter(c=>c.claimedBy).length,free=cs.filter(c=>c.active&&!c.issued&&!c.claimedBy).length,given=cs.length-used-free;
 let t=`${cs.length} kod seçili: ${free} stokta, ${given} verildi, ${used} kullanımda.`;
 if(used&&danger)t+='\n\nKullanımdaki kodlarda cihaz erişimi etkilenebilir.';
 return dlg(`${t}\n\n${verb}?`,{ok:verb,danger:danger?1:0})}
function renderSelbar(){
 const bar=$('va-selbar'),ids=[...S.sel];bar.hidden=!ids.length;if(!ids.length){bar.textContent='';return}
 const info=el('b','',`${ids.length} seçili`),row=el('div','va-selrow');
 row.append(btn('Kopyala',()=>doCopy(ids.join('\n'),ids.length+' kod kopyalandı')),
  btn('Verildi',async()=>{if(!await confirmBulk(ids,'Verildi işaretle'))return;await patch(ids,{issued:true},'Verildi işaretlendi')}),
  btn('Kapat',async()=>{if(!await confirmBulk(ids,'Kapat',1))return;await patch(ids,{active:false},'Kodlar kapatıldı')}),
  btn('Aç',async()=>{if(!await confirmBulk(ids,'Aç'))return;await patch(ids,{active:true},'Kodlar açıldı')}),
  btn('Sil',async()=>{if(!await confirmBulk(ids,'Sil',1))return;await removeCodes(ids,true)},'danger'),
  btn('Temizle',()=>{S.sel.clear();renderCodes()}));
 bar.replaceChildren(info,row)}
function renderLive(){
 const v=$('va-view-live'),D=S.devs,on=D.filter(isOnline),today=D.filter(x=>isOnline(x)||isTodayActive(x)).length;
 const hero=el('div','va-live');const dot=el('i','va-dot'),big=el('b','',String(on.length)),lb=el('span','','kişi şu an çevrimiçi');
 const hl=el('div');hl.append(big,lb);hero.append(dot,hl);
 const mini=el('div','va-stats four');mini.append(stat(D.length,'Toplam Kullanıcı'),stat(D.reduce((a,d)=>a+(Array.isArray(d.watchHistory)?d.watchHistory.length:0),0),'Toplam İzlenme'),stat(on.length,'Aktif Cihaz'),stat(D.filter(x=>x.banned).length,'Yasaklı'));
 const g=new Map();for(const x of on){const k=(x.content||'').trim();if(!k)continue;g.set(k,(g.get(k)||0)+1)}
 const nowBox=el('div','va-card');nowBox.append(el('h3','','Şu an izlenenler'));
 if(g.size)for(const [k,n] of [...g].sort((a,b)=>b[1]-a[1]).slice(0,8)){const r=el('div','va-lrow');r.append(el('span','va-lt',k),el('span','va-ln',n+' kişi'));nowBox.append(r)}
 else nowBox.append(el('p','va-empty','Şu an içerik izleyen yok.'));
 const m=new Map(),per=LIVE.per==='7'?7*DAY:0;
 for(const d of D){const seen=new Set();for(const h of Array.isArray(d.watchHistory)?d.watchHistory:[]){if(!h||!h.id)continue;if(LIVE.type!=='all'&&h.type!==LIVE.type)continue;if(per&&Date.now()-(h.watchedAt||0)>per)continue;const k=h.type+':'+h.id;if(seen.has(k))continue;seen.add(k);const o=m.get(k)||{title:h.title,poster:h.poster,type:h.type,n:0};o.n++;m.set(k,o)}}
 const top=[...m.values()].sort((a,b)=>b.n-a.n).slice(0,10),max=top[0]?.n||1;
 const topBox=el('div','va-card');topBox.append(el('h3','','En çok izlenenler'));
 const chips=el('div','va-chips');
 for(const [k,l,key] of [['all','Tümü','type'],['movie','Film','type'],['series','Dizi','type'],['all','Tüm zamanlar','per'],['7','Son 7 gün','per']]){const b=el('button','va-chip'+(LIVE[key]===k?' on':''),l);b.type='button';b.onclick=()=>{LIVE[key]=k;renderLive()};chips.append(b)}
 topBox.append(chips);
 if(top.length)top.forEach((o,i)=>{const r=el('div','va-trow');const im=el('img');im.alt='';im.loading='lazy';if(o.poster)im.src=o.poster;im.onerror=()=>im.remove();
  const t=el('div','va-tt');t.append(el('b','',o.title||'İçerik'),el('small','',(o.type==='series'?'Dizi':'Film')+' · '+o.n+' cihaz'));const bar=el('i','va-tbar');bar.style.width=Math.max(6,o.n/max*100)+'%';t.append(bar);
  r.append(el('span','va-rk',String(i+1)),im,t);topBox.append(r)});
 else topBox.append(el('p','va-empty','Henüz izleme verisi yok.'));
 topBox.append(el('p','va-muted','Cihazların izleme geçmişinden hesaplanır. Her cihaz bir içerik için bir kez sayılır.'));
 v.replaceChildren(hero,mini,nowBox,topBox)}
let liveTimer=null;
function renderCodes(){
 const C=S.codes;
 $('va-cstats').replaceChildren(stat(C.length,'Toplam'),stat(C.filter(c=>c.membershipType!=='unlimited').length,'30 Gün'),stat(C.filter(c=>c.membershipType==='unlimited').length,'Unlimited'),stat(C.filter(c=>!!c.claimedBy).length,'Kullanımda'),stat(C.filter(c=>!!c.issued).length,'Verildi'),stat(C.filter(c=>!c.active).length,'Kapalı'));
 renderGen();renderInsights();renderSelbar();
 $('va-cbulk').replaceChildren(
  btn('Verilmeyenleri kopyala',()=>doCopy(C.filter(c=>c.active&&!c.issued&&!c.claimedBy).map(c=>c.id).join('\n'),'Verilmeyen kodlar kopyalandı')),
  btn(shown().length&&shown().every(c=>S.sel.has(c.id))?'Seçimi bırak':`Listedekileri seç (${shown().length})`,()=>{const l=shown();if(l.length&&l.every(c=>S.sel.has(c.id)))l.forEach(c=>S.sel.delete(c.id));else l.forEach(c=>S.sel.add(c.id));renderCodes()}),
  btn('↻  Yenile',async()=>{await load(true);renderCodes();toast('Yenilendi')}));
 $('va-cfilters').replaceChildren(...Object.entries(FIL).map(([k,v])=>{const b=el('button','va-chip'+(S.f===k?' on':''),`${v[0]} ${C.filter(v[1]).length}`);b.onclick=()=>{S.f=k;S.lim=40;renderCodes()};return b}));
 const list=shown(),vis=list.slice(0,S.lim);
 $('va-code-list').replaceChildren(...(list.length?vis.map(crow):[el('p','va-empty',C.length?'Kod bulunamadı.':'Henüz kod yok.') ]),...(list.length>vis.length?[btn(`Daha fazla göster (${list.length-vis.length} kod daha)`,()=>{S.lim+=40;renderCodes()},'primary')]:[]));
}
/* ---------- CİHAZLAR ---------- */
async function sendMsg(refs,who){
 const text=await dlg(who,{input:true,ph:'Mesajın…',ok:'Gönder'});if(!text)return;
 const m={msg:{id:String(Date.now()),text}};
 for(let i=0;i<refs.length;i+=400){const b=F.writeBatch(adb);refs.slice(i,i+400).forEach(r=>b.update(r,m));await b.commit()}
 toast('Mesaj gönderildi')}
const ICO={refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',phone:'<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',inf:'<path d="M18 8c-3 0-4.5 4-6 4s-3-4-6-4a4 4 0 000 8c3 0 4.5-4 6-4s3 4 6 4a4 4 0 000-8z"/>',cal:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',ban:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',send:'<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',mon:'<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 21h8M12 16v5"/>',pulse:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',home:'<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.5.7 4 2.7 4 6"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',back:'<path d="M15 5l-7 7 7 7"/>',out:'<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M15 8l4 4-4 4M9 12h10"/>'};
const ic=n=>{const s=el('span','va-ic');s.innerHTML='<svg viewBox="0 0 24 24">'+ICO[n]+'</svg>';return s};
const ib=(n,b)=>{b.prepend(ic(n));return b};
function dcard(x){
 const r=el('div','va-dcard'),m=el('div','va-dmain'),top=el('div','va-ctop');
 const profileLabel=(x.profileName||'Profilim').trim();
 const profileAvatar=x.profileAvatar||'👤';
 const deviceTitle=el('div','va-device-title');
 const avatarChip=el('span','va-device-avatar');
 if(/^(https:\/\/|data:image\/)/i.test(profileAvatar)){const ai=el('img');ai.src=profileAvatar;ai.alt='';ai.loading='lazy';avatarChip.append(ai)}else avatarChip.textContent=profileAvatar;
 deviceTitle.append(avatarChip,el('b','va-device-name',`${osName(x)} · ${profileLabel}`));
 const [presenceText,presenceClass]=presenceLabel(x);
 const deleteLog=el('button','va-log-delete');deleteLog.append(ic('trash'));deleteLog.type='button';deleteLog.title='Log kaydını sil';deleteLog.setAttribute('aria-label','Log kaydını sil');
 deleteLog.onclick=async()=>{if(x.banned){toast('Yasaklı cihaz kaydını silmeden önce yasağı kaldırmalısın.',true);return}if(!await dlg(`${profileLabel} · ${osName(x)} kaydı silinsin mi?`,{ok:'Evet, sil',danger:1}))return;await deleteDoc(x.ref);S.devs=S.devs.filter(d=>d!==x);renderDevices();toast('Log kaydı silindi')};
 top.append(deviceTitle,pill(presenceText,presenceClass),deleteLog);
 const ln=(k,v)=>{const p=el('p','va-dline');p.append(el('b','',k+': '),document.createTextNode(v));return p};
 const last=ms(x.lastSeen);
 const acts=el('div','va-cacts open');
 acts.append(ib('copy',btn('Kodu kopyala',()=>doCopy(x.code||'','Kod kopyalandı'),'primary')),
  ib('ban',btn(x.banned?'Yasağı kaldır':'Yasakla',async()=>{
   if(x.banned){await updateDoc(x.ref,{banned:false,banReason:'',bannedAt:null});Object.assign(x,{banned:false,banReason:'',bannedAt:null});renderDevices();toast('Yasak kaldırıldı');return}
   const note=await dlg(`${osName(x)} ${x.id.slice(0,5)} yasaklansın mı?\nYasak sebebi / not (isteğe bağlı, sonradan hatırlamak için):`,{input:true,optional:true,ph:'Örn: kodu başkasına paylaştı',ok:'Yasakla',danger:1});
   if(note===null)return;
   const bd={banned:true,banReason:note.slice(0,500),bannedAt:Date.now()};await updateDoc(x.ref,bd);Object.assign(x,bd);renderDevices();toast('Cihaz yasaklandı')},x.banned?'good':'danger')),
  ...(x.banned?[ib('chat',btn('Notu düzenle',async()=>{
   const note=await dlg('Yasak sebebi / not:',{input:true,optional:true,edit:true,value:x.banReason||'',ph:'Neden yasaklı?',ok:'Kaydet'});
   if(note===null)return;
   await updateDoc(x.ref,{banReason:note.slice(0,500)});x.banReason=note.slice(0,500);renderDevices();toast('Not kaydedildi')}))]:[]),
  ib('send',btn('Adı değiştir',async()=>{const n=(prompt('Yeni profil adı:',x.profileName||'')||'').trim().slice(0,24);if(n)await setName(x,n)})),
  ib('send',btn('Adı sıfırla',async()=>{if(confirm('Ad sıfırlansın ve üye yeniden seçsin mi?'))await setName(x,'Profilim')})),
  ib('send',btn('Mesaj gönder',()=>sendMsg([x.ref],'Bu cihaza gönderilecek mesaj:'))));
 const info=(k,v,n)=>{const d=el('div','vx-i');d.append(ic(n),el('small','',k),el('b','',v));return d};
 const hist=(Array.isArray(x.watchHistory)?x.watchHistory.slice(0,5).map(h=>h.title+(h.type==='series'?` (S${h.season||1} B${h.episode||1})`:'')).join(' · '):'')||'-';
 const mem=(x.membershipType==='unlimited'?'Unlimited':x.membershipType==='legacy'?'Eski üyelik':'30 günlük')+(x.expiresAt?' · '+new Date(expiryMs(x.expiresAt)).toLocaleDateString('tr-TR'):'');
 const cl=el('div','vx-col'),cr=el('div','vx-col'),grid=el('div','vx-grid'),code=el('div','vx-code');
 cl.append(info('Model',x.model||'-','phone'),info('IP',(x.ipLog||[]).join(', ')||x.ip||'-','globe'),info('Üyelik',mem,'inf'));
 cr.append(info('Son görülme',last?`${ago(x.lastSeen)} (${new Date(last).toLocaleString('tr-TR')})`:'-','cal'),info('Son aktivite',x.content||'-','bolt'),info('İzleme geçmişi',hist,'film'));
 grid.append(cl,cr);code.append(ic('key'),el('span','','Kod: '+(x.code||'-')));
 const banBox=x.banned?(()=>{const d=el('div','va-bannote'),t=el('div','va-bannote-t');t.append(el('b','','Yasak sebebi'));if(x.bannedAt)t.append(el('small','',new Date(Number(x.bannedAt)).toLocaleString('tr-TR')));d.append(t,el('p',x.banReason?'':'va-bannote-empty',x.banReason||'Not yazılmamış'));return d})():null;
 const art=(x.watchHistory||[]).find(h=>h&&/^https:\/\/[^"\\]+$/.test(h.poster||''));if(art)r.style.setProperty('--art',`url("${art.poster}")`);
 m.append(top,code,...(banBox?[banBox]:[]),...(x.rejectedCode?[ln('⚠ Reddedilen giriş',x.rejectedCode)]:[]),grid,acts);
 r.append(m);return r}
function renderDevices(){
 const D=S.devs,q=S.dq.toLowerCase(),list=D.filter(x=>(S.dmode!=='banned'||x.banned)&&(!q||[osName(x),x.id,x.code,x.content,x.profileName,x.deviceName,x.banReason].join(' ').toLowerCase().includes(q)));
 $('va-view-admin').querySelector('h2').textContent=S.dmode==='banned'?'Yasaklı cihazlar':'Cihazlar';
 $('va-dstats').classList.add('four');
 $('va-dstats').replaceChildren(stat(D.length,'Cihaz'),stat(D.filter(isOnline).length,'Şu an aktif'),stat(D.filter(isTodayActive).length,'Bugün aktifti'),stat(D.filter(x=>!x.banned&&!isOnline(x)&&!isTodayActive(x)).length,'Çevrimdışı'));
 $('va-dtools').replaceChildren(btn('Yenile',async()=>{await load(true);renderDevices();toast('Yenilendi')},'primary'));
 const dvis=list.slice(0,S.dlim);
 $('va-devices').replaceChildren(...(list.length?dvis.map(dcard):[el('p','va-empty',D.length?'Eşleşen cihaz yok.':S.dmode==='banned'?'Yasaklı cihaz yok.':'Henüz kayıtlı cihaz yok.')]),...(list.length>dvis.length?[btn(`Daha fazla göster (${list.length-dvis.length} cihaz daha)`,()=>{S.dlim+=30;renderDevices()},'primary')]:[]));
}

async function dispatchPushNotification(title,body){
 let token='';try{token=localStorage.getItem('vyraGhToken')||''}catch{}
 if(!token){token=await dlg('GitHub Fine-grained token (depo için Actions: Read and write izni):',{input:true,ph:'github_pat_…',ok:'Kaydet'});if(!token)return;try{localStorage.setItem('vyraGhToken',token.trim())}catch{}token=token.trim()}
 const response=await fetch('https://api.github.com/repos/bettercallkivanc/VYRA/actions/workflows/push.yml/dispatches',{method:'POST',headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({ref:'main',inputs:{title,body}})});
 if(response.status===204){toast('Bildirim iş akışı başlatıldı. GitHub Actions üzerinden ilerlemeyi görebilirsin.');return}
 let detail='';try{detail=(await response.json()).message||''}catch{}
 if(response.status===401||response.status===403){try{localStorage.removeItem('vyraGhToken')}catch{}throw new Error('GitHub yetkisi reddedildi, kayıtlı anahtar silindi. Yeni anahtarla tekrar dene (Actions: Read and write izni gerekir). '+detail)}
 if(response.status===404)throw new Error('push.yml bulunamadı. Dosyanın main dalında .github/workflows/push.yml konumunda olduğunu kontrol et.');
 throw new Error('GitHub Actions tetiklenemedi ('+response.status+'). '+detail);
}
function renderMsgs(){
 const v=$('va-view-msgs'),D=S.devs;
 const all=el('div','va-card');all.append(el('h3','','Herkese mesaj'),el('p','va-muted',`${D.length} kayıtlı cihaza gider.`),ib('send',btn('Herkese mesaj gönder',()=>sendMsg(D.map(x=>x.ref),`${D.length} kayıtlı cihaza gönderilecek mesaj:`),'primary')));
 const one=el('div','va-card');one.append(el('h3','','Tek cihaza mesaj'));
 const q=document.createElement('input');q.type='search';q.className='va-search';q.placeholder='Cihaz, profil adı veya kod ara…';q.autocomplete='off';q.spellcheck=false;q.value=S.mq;
 const box=el('div');
 const draw=()=>{const k=S.mq.toLowerCase(),L=D.filter(x=>!k||[osName(x),x.profileName,x.code,x.id].join(' ').toLowerCase().includes(k)),vis=L.slice(0,30);
  box.replaceChildren(...vis.map(x=>{const r=el('div','va-lrow');r.append(el('span','va-lt',`${osName(x)} · ${(x.profileName||'Profilim').trim()} · ${ago(x.lastSeen)}`),ib('send',btn('Gönder',()=>sendMsg([x.ref],'Bu cihaza gönderilecek mesaj:'))));return r}));
  if(L.length>vis.length)box.append(el('p','va-muted',`${L.length-vis.length} cihaz daha var, aramayı daralt.`));
  if(!L.length)box.append(el('p','va-empty',D.length?'Eşleşen cihaz yok.':'Henüz kayıtlı cihaz yok.'))};
 q.oninput=()=>{S.mq=q.value.trim();draw()};
 one.append(q,box);draw();
 v.replaceChildren(all,one)}
/* ---------- SEKME / GİRİŞ ---------- */
let tabSeq=0,curTab='live';
const tab=async n=>{
 const seq=++tabSeq;curTab=n;S.dlim=30;$('va-card').scrollTop=0;$('va-admin-panel').classList.remove('va-nav-hide');
 const V={codes:'codes',admin:'admin',bans:'admin',live:'live',app:'app',msgs:'msgs'};S.dmode=n==='bans'?'banned':'all';
 for(const t of Object.keys(V))$('va-tab-'+t).classList.toggle('on',t===n);
 for(const v of ['codes','admin','live','app','msgs'])$('va-view-'+v).hidden=v!==V[n];
 clearInterval(liveTimer);if(n==='live')liveTimer=setInterval(async()=>{if(document.hidden||auth.hidden||$('va-view-live').hidden)return;try{await load(true);renderLive()}catch{}},600000);
 try{await load(n==='app');if(seq!==tabSeq)return;n==='codes'?renderCodes():n==='live'?renderLive():n==='app'?await renderApp():n==='msgs'?renderMsgs():renderDevices()}catch(e){toast(err(e),true)}};
for(const [id,n] of [['live','home'],['admin','users'],['bans','ban'],['msgs','chat'],['codes','mon'],['app','gear']])$('va-tab-'+id).prepend(ic(n));
$('va-admin-close').prepend(ic('back'));$('va-admin-exit').prepend(ic('out'));
$('va-admin-refresh').append(ic('refresh'));
$('va-admin-refresh').onclick=async()=>{const b=$('va-admin-refresh');if(b.disabled)return;b.disabled=true;b.classList.add('spin');try{S.at=0;await tab(curTab);toast('Yenilendi')}finally{b.disabled=false;b.classList.remove('spin')}};
$('va-tab-bans').onclick=()=>tab('bans');$('va-tab-msgs').onclick=()=>tab('msgs');
$('va-tab-codes').onclick=()=>tab('codes');$('va-tab-admin').onclick=()=>tab('admin');$('va-tab-live').onclick=()=>tab('live');$('va-tab-app').onclick=()=>tab('app');
const debounce=(f,ms=160)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
$('va-cq').oninput=debounce(e=>{S.q=e.target.value.trim().toUpperCase();S.lim=40;renderCodes()});
$('va-dq').oninput=debounce(e=>{S.dq=e.target.value.trim();S.dlim=30;renderDevices()});
/* alt gezinme çubuğu: aşağı kaydırırken çekilir, yukarı kaydırınca geri gelir */
{const card=$('va-card'),pan=$('va-admin-panel');let ly=0,tk=false;
 card.addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{tk=false;const y=card.scrollTop,d=y-ly,end=card.scrollHeight-card.clientHeight-y<40;
  if(y<24||end||d<-6)pan.classList.remove('va-nav-hide');else if(d>10)pan.classList.add('va-nav-hide');ly=y})},{passive:true})}
const leave=()=>{clearInterval(liveTimer);if(LS.vcode&&!LS.vban)auth.hidden=true;else show('login')};
const openAdmin=async()=>{
 auth.hidden=false;try{await boss.authStateReady()}catch{}
 if(boss.currentUser){$('va-who').textContent=boss.currentUser.email||'';show('admin-panel');tab('live')}
 else{show('admin-login');asay('')}};
$('va-admin-open').onclick=openAdmin;
$('va-back').onclick=leave;$('va-admin-close').onclick=leave;
const loginErr=e=>{const c=(e&&e.code)||'';return c==='auth/network-request-failed'?'İnternet bağlantısı yok.':c==='auth/too-many-requests'?'Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene.':c==='auth/invalid-email'?'E-posta adresi geçersiz.':c==='auth/user-disabled'?'Bu yönetici hesabı devre dışı.':'E-posta veya şifre yanlış.'};
$('va-admin-submit').onclick=async()=>{const bt=$('va-admin-submit'),mail=$('va-admin-mail').value.trim(),pw=$('va-admin-pass').value;
 if(!mail||!pw)return asay('E-posta ve şifreyi gir.');if(bt.disabled)return;bt.disabled=true;asay('Giriş yapılıyor…');
 try{await U.signInWithEmailAndPassword(boss,mail,pw);$('va-admin-pass').value='';asay('');$('va-who').textContent=boss.currentUser?.email||'';show('admin-panel');tab('live')}
 catch(e){asay(loginErr(e))}finally{bt.disabled=false}};
$('va-admin-mail').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('va-admin-pass').focus()}};
$('va-admin-pass').onkeydown=e=>{if(e.key==='Enter')$('va-admin-submit').click()};
$('va-admin-exit').onclick=async()=>{const u=me.currentUser?.uid;if(u)await F.deleteDoc(F.doc(adb,'adminler',u)).catch(()=>{});if(localStorage.getItem('vyra-frame')==='admin'){localStorage.removeItem('vyra-frame');applyFrame($('profileBtn'),'')}await U.signOut(boss);S.codes=[];S.devs=[];S.sel.clear();S.at=0;leave()};

/* ---------- UYGULAMA YÖNETİMİ: istemci (bakım modu, duyuru bandı) ---------- */
{let CFG={},mDlg=null,mTaps=[];
 const adminBusy=()=>!auth.hidden&&adminOpen();
 const refCfg=()=>doc(db,'config','app');
 function applyMaint(){
  const m=CFG.maintenance,on=!!(m&&m.on&&(!m.until||m.until>Date.now()))&&!boss.currentUser;
  if(!on){if(mDlg&&mDlg.open)mDlg.close();return}
  if(adminBusy())return;
  if(!mDlg){mDlg=document.createElement('dialog');mDlg.id='vyra-maint';mDlg.addEventListener('cancel',e=>e.preventDefault());
   const lg=document.getElementById('logo');
   mDlg.innerHTML='<div class="vm-in"><div class="vm-mark" role="img" aria-label="VYRA"></div><h2>Bakımdayız</h2><p class="vm-msg"></p><p class="vm-eta"></p><button type="button" class="vm-retry">Tekrar dene</button></div>';
   if(window.VYRA_CROC){const im=document.createElement('img');im.src=window.VYRA_CROC;im.alt='VYRA';mDlg.querySelector('.vm-mark').append(im)}else mDlg.querySelector('.vm-mark').textContent='VYRA';
   mDlg.querySelector('.vm-retry').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Kontrol ediliyor…';try{const sn=await getDoc(refCfg());CFG=sn.exists()?sn.data():{}}catch{}applyAll();b.disabled=false;b.textContent='Tekrar dene'};
   /* Gizli geçit: yönetici için logoya 5 kez bas */
   mDlg.querySelector('.vm-mark').addEventListener('click',()=>{const t=Date.now();mTaps=mTaps.filter(x=>t-x<2500);mTaps.push(t);if(mTaps.length>=5){mTaps=[];mDlg.close();openAdmin()}});
   document.body.append(mDlg)}
  mDlg.querySelector('.vm-msg').textContent=m.msg||'Kısa bir bakım yapıyoruz. Birazdan tekrar buradayız.';
  mDlg.querySelector('.vm-eta').textContent=m.until?'Tahmini bitiş: '+new Date(m.until).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}):'';
  if(!mDlg.open){document.querySelectorAll('video').forEach(v=>{try{v.pause()}catch{}});document.querySelectorAll('dialog[open]').forEach(x=>{if(x!==mDlg)x.close()});mDlg.showModal()}}
 function applyBanner(){
  const b=CFG.banner,box=$('vyra-banner');if(b&&b.text)window.vyraNote?.(b.id,b.text);if(!box)return;
  const live=!!(b&&b.text&&(!b.until||b.until>Date.now())&&LS.vbn!==String(b.id));
  if(!live){box.hidden=true;box.dataset.id='';return}
  if(box.dataset.id===String(b.id)&&!box.hidden)return;
  box.dataset.id=String(b.id);box.className='vb-'+(b.tone==='warn'?'warn':'info');
  const x=el('button','vb-x','✕');x.type='button';x.setAttribute('aria-label','Duyuruyu kapat');x.onclick=()=>{LS.vbn=String(b.id);box.hidden=true};
  box.replaceChildren(el('i','vb-dot'),el('span','vb-t',b.text),x);box.hidden=false}
 const applyAll=()=>{try{applyMaint();applyBanner()}catch(e){console.warn('config',e)}};
 let stop=null;const start=()=>{if(stop)return;try{stop=onSnapshot(refCfg(),sn=>{CFG=sn.exists()?sn.data():{};applyAll()},()=>{})}catch{}};
 U.onAuthStateChanged(me,u=>{if(u)start()});U.onAuthStateChanged(boss,()=>applyAll());
 setInterval(applyAll,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)applyAll()})}
/* Yönetici oturumu açıksa uygulamanın üstünde "Yönetim" kısayolu: çıkıp girmeye gerek kalmaz */
{const pill=document.createElement('button');pill.id='vyra-admin-pill';pill.type='button';pill.hidden=true;pill.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 2.6v5.6c0 4.3-2.9 7.4-7 8.8-4.1-1.4-7-4.5-7-8.8V5.6z"/><path d="M9 12l2.1 2.1L15.2 10"/></svg><span>Yönetim</span>';pill.setAttribute('aria-label','Yönetici paneline geç');pill.onclick=()=>openAdmin();document.body.append(pill);
 try{U.onAuthStateChanged(boss,u=>{pill.hidden=!u;if(u){try{localStorage.setItem('vyra-admin','1')}catch{}}})}catch{}}
/* Üye girişi yapılmış olsa bile panele ulaşmak için: logoya 5 kez hızlı bas, ya da adresin sonuna #admin ekle */
let taps=[];
document.addEventListener('click',e=>{if(!e.target.closest('header .logo'))return;const t=Date.now();taps=taps.filter(x=>t-x<2500);taps.push(t);if(taps.length>=5){taps=[];openAdmin()}},true);
const hashAdmin=()=>{if(/^#admin$/i.test(location.hash)){history.replaceState(null,'',location.pathname+location.search);openAdmin()}};
addEventListener('hashchange',hashAdmin);hashAdmin();
// Profil, mevcut anonim cihaz hesabına ve aktivasyon koduna bağlıdır.
let profileAvatars=[{name:'',src:''}];const loadAvatars=async()=>{if(profileAvatars.length<2)try{profileAvatars=(await import('./avatars.js')).default}catch{}};
const avatarRender=(node,value)=>{node.textContent='';if(/^(https:\/\/|data:image\/)/i.test(value||'')){const im=el('img');im.src=value;im.alt='';im.loading='lazy';im.onerror=()=>{node.textContent='👤'};node.append(im)}else node.textContent=value||'👤'};
window.vyraOpenProfile=async()=>{
 if(!ref){toast('Önce üyelik kodunla giriş yapmalısın.',true);return}
 await loadAvatars();let data={profileName:'Profilim',profileAvatar:profileAvatars[0].src};
 try{const snap=await getDoc(ref);if(snap.exists())data={...data,...snap.data()}}catch(e){toast(err(e),true);return}
 document.getElementById('vyra-profile-layer')?.remove();
 const profileBtn=$('profileBtn');if(profileBtn){avatarRender(profileBtn,data.profileAvatar);profileBtn.classList.add('profile-avatar');profileBtn.setAttribute('aria-label',(data.profileName||'Profilim')+' profili');}
 const layer=el('div');layer.id='vyra-profile-layer';
 const card=el('div');card.id='vyra-profile-card';
 const head=el('div','vp-head');head.append(el('h2','','Profilim'));
 const close=el('button','vp-close','×');close.type='button';close.setAttribute('aria-label','Kapat');close.onclick=()=>layer.remove();head.append(close);
 const current=el('div','vp-current'),big=el('div','vp-big'),meta=el('div');avatarRender(big,data.profileAvatar||profileAvatars[0].src);meta.append(el('b','',data.profileName||'Profilim'),window.vyraMembership?.type==='unlimited'&&window.vyraUE?window.vyraUE():el('small','',window.vyraMembership?.type==='legacy'?'Aktif üyelik':window.vyraMembership?.type==='unlimited'?'Unlimited Edition':'30 günlük üyelik'));current.append(big,meta);
 const nameLabel=el('label','','Profil adı'),name=el('input');name.maxLength=24;name.value=data.profileName||'Profilim';name.placeholder='Profil adını yaz';name.autocomplete='nickname';name.disabled=!!localStorage.vyraNameLock;nameLabel.textContent=name.disabled?'Profil adı · değiştirme hakkı kullanıldı':'Profil adı · yalnızca bir kez değiştirilebilir';
 const avatarLabel=el('label','','Profil fotoğrafı seç');const grid=el('div','vp-avatars');let chosen=data.profileAvatar||profileAvatars[0].src;
 let own=chosen.startsWith('data:')?chosen:localStorage.getItem('vyra-photo')||'';
 const drawAvatars=()=>{grid.textContent='';for(const a of own?[...profileAvatars,{name:'Fotoğrafım',src:own}]:profileAvatars){const b=el('button','vp-avatar'+(a.src===chosen?' selected':''));b.type='button';b.setAttribute('aria-label',a.name);const im=el('img');im.src=a.src;im.alt=a.name;im.loading='lazy';im.onerror=()=>{b.textContent='👤'};b.append(im);b.onclick=()=>{chosen=a.src;avatarRender(big,chosen);drawAvatars()};grid.append(b)}
  const add=el('button','vp-add','+'),pick=el('input');add.type='button';add.setAttribute('aria-label','Galeriden fotoğraf ekle');pick.type='file';pick.accept='image/*';
  pick.onchange=()=>{const f=pick.files[0];if(f)cropPhoto(f,src=>{own=chosen=src;try{localStorage.setItem('vyra-photo',src)}catch{}avatarRender(big,chosen);drawAvatars()})};
  add.onclick=()=>pick.click();grid.append(add)};drawAvatars();
 if(data.rewards){const r=readR();for(const [k,v] of Object.entries(data.rewards))if(!r[k]||v.s>r[k].s)r[k]={...v,end:v.end||r[k]?.end};writeR(r)}
 try{await boss.authStateReady()}catch{}
 let frame=localStorage.getItem('vyra-frame')||data.profileFrame||'';applyFrame(big,frame);
 const frames=el('div','vp-pane');
 const drawFrames=()=>{frames.textContent='';const mine=FRAMES.filter(f=>f[0]!=='admin');frames.append(el('p','vf-sum',`${mine.filter(f=>f[4]()).length}/${mine.length} çerçeve açıldı`));
 for(const group of ['Koleksiyon','İzleyerek kazan','Özel']){const list=el('div','vf-grid');
  for(const [id,title,how,,open,need,g,val] of [['','Çerçevesiz','',null,()=>true,0,'Koleksiyon'],...FRAMES]){if(g!==group||(id==='admin'&&!isAdmin()))continue;
   const ok=open()||id===frame,b=el('button','vf-item'+(id===frame?' on':'')+(ok?'':' lock')),pv=preview(id,chosen);b.type='button';
   if(!ok)pv.append(el('em','','🔒 '+how));b.append(pv,document.createTextNode(title),el('small','',ok?(id===frame?'Kullanılıyor':'Açık'):need?`${Math.min(val(),need)}/${need}`:'Kilitli'));
   if(!ok&&need){const p=el('progress');p.max=need;p.value=val();b.append(p)}
   b.onclick=()=>{if(!ok){toast(how,true);return}frame=id;applyFrame(big,id);drawFrames()};list.append(b)}
  frames.append(el('h4','vf-h',group),list)}};drawFrames();
 let banner=localStorage.getItem('vyra-banner')??data.profileBanner??'';
  let look={font:0,fx:'duz',color:'#8b5cf6',...data.profileCard};try{Object.assign(look,JSON.parse(localStorage.getItem('vyra-card')))}catch{}
  const FONTS=[['Sade','system-ui'],['Sinema',"'Bebas Neue',system-ui"],['Epik',"'Cinzel',serif"],['El Yazısı',"'Pacifico',cursive"],['Apple',"ui-rounded,'SF Pro Rounded','Nunito',system-ui"],['Fortnite',"'Lilita One',system-ui"],['Discord',"'gg sans','Figtree',system-ui"]];
  if(!document.getElementById('vk-font')){const l=el('link');l.id='vk-font';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Cinzel:wght@800&family=Pacifico&family=Nunito:wght@800&family=Lilita+One&family=Figtree:wght@800&display=swap';document.head.append(l)}
  current.classList.add('dc');meta.classList.add('dc-body');const title=meta.querySelector('b');title.className='dc-name';
  const exp=window.vyraMembership?.expiresAt,left=Math.ceil(((exp?.toMillis?.()??+new Date(exp||NaN))-Date.now())/864e5);
  if(left>=0&&left<3650){const t=el('div','dc-time'),p=el('progress');p.max=30;p.value=Math.min(left,30);t.append(el('span','',`Üyelik bitimine ${left} gün`),p);meta.append(t)}
  const stats=el('div','dc-stats');for(const[v,n]of[[Math.floor(hours()),'saat'],[kind('movie'),'film'],[kind('series'),'dizi']]){const c=el('span');c.append(el('b','',String(v)),el('small','',n));stats.append(c)}meta.append(stats);
  const paint=()=>{current.dataset.lay=look.lay||'klasik';layer.style.setProperty('--pc',look.color);card.classList.add('vpro');card.style.setProperty('--pc',look.color);title.style.fontFamily=FONTS[look.font]?.[1]||'system-ui';title.dataset.f=look.font;title.dataset.fx=look.fx;applyBanner(current,banner);current.querySelector(':scope>.pk-glow')?.remove();const bn=current.querySelector(':scope>.bn');if(bn){const g=bn.cloneNode(true);g.className='pk-glow';current.prepend(g)}};
  name.addEventListener('input',()=>title.textContent=name.value.trim()||'Profilim');
  current.onclick=()=>{const o=el('div','dc-full'),c=current.cloneNode(true);c.onclick=null;o.style.setProperty('--pc',look.color);o.append(c,el('small','','Kapatmak için dokun'));o.onclick=()=>o.remove();document.body.append(o)};
  paint();
  const photos=el('div','vp-pane');photos.append(grid);
 const ico=d=>{const i=el('i','dc-ico');i.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${d}"/></svg>`;return i};
 meta.querySelector('.dc-time')?.remove();
 {const un=window.vyraMembership?.type==='unlimited',b=el('div','dc-badge'),t=el('div');
  t.append(el('b','',un?'UNLIMITED':'PREMIUM'),el('small','',un?'Süresiz Üyelik':left>=0&&left<3650?`Bitimine ${left} gün`:'Aktif üyelik'));b.append(el('em','',un?'∞':'★'),t);meta.children[1]?.remove();title.after(b);title.classList.toggle('un',un);
  /* kart: banner arkada siyaha erir; isim solda, fotoğraf sağda */
  current.classList.add('pk');meta.querySelector('.dc-time')?.remove();
  const type=window.vyraMembership?.type;current.dataset.plan=type==='unlimited'?'sinirsiz':'aylik';title.nextElementSibling.replaceWith(el('small','pk-plan',type==='unlimited'?'Sınırsız üyelik':type==='legacy'?'Aktif üyelik':'Aylık üyelik'));
  stats.textContent='';for(const[v,n]of[[kind('movie'),'Film'],[kind('series'),'Dizi'],[Math.floor(hours()),'Saat']]){const c=el('span');c.append(el('b','',String(v)),el('small','',n));stats.append(c)}
  const av=el('div','pk-av'),plus=el('button','pk-plus','+');plus.type='button';plus.setAttribute('aria-label','Profil fotoğrafı değiştir');av.append(big,plus);current.append(av);
  const pen=el('button','pk-pen');pen.type='button';pen.setAttribute('aria-label','Banner ve stil değiştir');
  pen.onclick=e=>{e.stopPropagation();openStore()};
  const row=el('div','pk-name');title.before(row);row.append(title);current.append(pen);
  pen.innerHTML=`<svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='#fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M4 20l1-5L16 4l4 4L9 19zM14 6l4 4'/></svg>`;
  const use=src=>{chosen=src;avatarRender(big,src);avatarRender($('profileBtn'),src);applyFrame($('profileBtn'),frame);data.profileAvatar=src;updateDoc(ref,{profileAvatar:src}).catch(()=>toast('Fotoğraf kaydedilemedi',true))};
  plus.onclick=e=>{e.stopPropagation();const o=el('div','pk-sheet'),box=el('div'),g=el('div','pk-grid'),pick=el('input');pick.type='file';pick.accept='image/*';
   const gal=el('button','pk-gal','+');gal.type='button';gal.append(el('small','','Galeriden ekle'));gal.onclick=()=>pick.click();g.append(gal);
   pick.onchange=()=>{const f=pick.files[0];if(f){o.remove();cropPhoto(f,src=>{own=src;try{localStorage.setItem('vyra-photo',src)}catch{}use(src)})}};
   for(const p of own?[{name:'Fotoğrafım',src:own},...profileAvatars]:profileAvatars){const t=el('button',p.src===chosen?'on':''),im=el('img');t.type='button';t.setAttribute('aria-label',p.name);im.src=p.src;im.alt='';im.loading='lazy';t.append(im);t.onclick=()=>{use(p.src);o.remove()};g.append(t)}
   box.append(el('h3','','Profil fotoğrafı'),g);o.append(box);o.onclick=ev=>{if(ev.target===o)o.remove()};document.body.append(o)};}
 let mine=new Set();const need=p=>Math.max(1,Math.round(p.price/20)),open=(id,p)=>isAdmin()||mine.has(id)||(p.mission?watchedMin(id,p.mission)>=MISSION_MIN:hours()>=need(p));
 const load=async()=>{const d=(await getDoc(doc(db,'codes',LS.vcode))).data()||{};mine=new Set(d.owned||[])};
 try{await load();for(const[id,p]of Object.entries(SHOP)){if(open(id,p))continue;if(banner===id)banner='';if(frame===id){frame='';applyFrame(big,'')}for(const[k,v]of Object.entries(p.set||{}))if(look[k]===v)look[k]=BASE[k]}paint()}catch(e){console.warn(e)}
 const openStore=()=>{
  const o=el('div','mk'),top=el('div','mk-top'),row=el('div','mk-row'),wallet=el('span','mk-coin'),x=el('button','mk-x ps-x','✕'),chips=el('div','mk-chips'),scroll=el('div','mk-scroll'),wrap=el('div','mk-wrap'),mark=document.createComment('kart');
  o.lang='tr';x.type='button';x.setAttribute('aria-label','Mağazayı kapat');const titleBox=el('div','mk-heading');titleBox.append(el('small','mk-kicker','VYRA KOLEKSİYONU'),el('b','mk-title','Mağaza'));const walletVal=el('span');wallet.title='İzleme saatin';wallet.append(ico('M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'),walletVal);row.append(titleBox,wallet,x);top.append(row,chips);scroll.append(wrap);o.append(top,scroll);
  let saved={frame,banner,look:{...look}},detail=null;
  const info=Object.fromEntries(kz_FR.map(r=>[r[0],{desc:r[2],cat:r[4]}]));
  const show=s=>{frame=s.frame;banner=s.banner;Object.assign(look,BASE,s.look);applyFrame(big,frame);paint()};
  const equip=next=>{saved=next;show(saved);localStorage.setItem('vyra-frame',frame);localStorage.setItem('vyra-banner',banner);localStorage.setItem('vyra-card',JSON.stringify(look));Object.assign(data,{profileFrame:frame,profileBanner:banner,profileCard:{...look}});applyFrame($('profileBtn'),frame);for(const u of[{profileFrame:frame},{profileBanner:banner},{profileCard:{...look}}])updateDoc(ref,u).catch(()=>{});draw()};
  /* her ürün tek tipte: açık mı, şartı ne, ne kadarı tamam */
  const item=(tab,id)=>{const it={tab,id,open:true,cur:0,max:0,req:'',unit:'saat'};
   if(tab==='style'){const p=SHOP[id];Object.assign(it,id?{name:p.name,desc:p.desc,cat:p.cat,set:p.set}:{name:'Standart görünüm',desc:'Varsayılan ad ve kart stili',cat:'Tema',set:BASE})}
   else if(!id)Object.assign(it,tab==='frame'?{name:'Çerçevesiz',desc:'Sade avatar'}:{name:'Sade',desc:'Banner kullanma'});
   else if(tab==='frame'){const f=FRAMES.find(v=>v[0]===id),k=info[id];Object.assign(it,{name:f[1],desc:k?k.desc:f[2],cat:k?.cat,req:f[2],open:f[4]()});if(f[5]&&f[7]){it.max=f[5];it.cur=f[7]()}}
   else{const b=BANNERS.find(v=>v[0]===id),p=SHOP[id];Object.assign(it,{name:b[1],desc:p?`${p.cat} bannerı`:'Profil bannerı',cat:p?.cat,req:b[2],open:bnOpen(b)});if(b[3]){it.max=b[3];it.cur=b[4]()}}
   const p=id&&SHOP[id];if(p){it.open=open(id,p);it.max=need(p);it.cur=hours();it.req=id==='own'?'30 saat izle, galeriden yükle':`${it.max} saat izle`}
   const t=it.req;it.unit=/saat/.test(t)?'saat':/film/.test(t)?'film':/dizi/.test(t)?'dizi':/keşfet/.test(t)?'keşif':'yapım';
   if(p?.mission)Object.assign(it,{mission:p.mission,desc:p.desc,req:'Görev',max:MISSION_MIN,cur:watchedMin(id,p.mission),unit:'dk'});it.cur=Math.min(it.cur,it.max);   it.tone=it.tab==='frame'?'#8f98ad':it.tab==='banner'?(it.cat==='Editör'?'#e9c46a':'#e50914'):(it.set?.color||'#e50914');it.cur=Math.min(it.cur,it.max);if(id==='own'){it.desc='Galeriden kendi görselin';it.req='30 saat izle'}return it};
  const after=it=>{const n={frame:saved.frame,banner:saved.banner,look:{...saved.look}};if(it.tab==='style')Object.assign(n.look,it.set);else n[it.tab]=it.id;return n};
  const used=it=>JSON.stringify(after(it))===JSON.stringify(saved);
  const art=it=>{if(it.tab==='frame')return preview(it.id,data.profileAvatar);const d=el('span','mk-fill');
   if(it.tab==='banner'){const b=BANNERS.find(v=>v[0]===it.id);if(b&&(it.id!=='own'||ownUrl)){const sc=bk_scene(b);if(b[7])sc.firstChild.setAttribute('viewBox',`${b[7]-100} 0 200 200`);d.append(sc)}else if(it.id==='own')d.append(el('span','mk-none','＋'));else d.append(el('span','mk-none','Ø'));return d}
   const s={...BASE,...it.set};d.style.setProperty('--pc',s.color);
   if(it.set.lay&&it.id){const m=el('i','mk-mini');m.dataset.m=s.lay;m.append(el('u'),el('s'),el('s'));d.append(m);return d}
   const n=el('b','mk-name dc-name',name.value||'Profilim');n.dataset.fx=s.fx;n.style.fontFamily=FONTS[s.font]?.[1]||'system-ui';n.dataset.f=s.font;d.append(n);
   if(it.set.color)d.classList.add('mk-theme');return d};
  const goText=m=>m.type==='series'?'Diziye git →':'Filme git →';
  const goTitle=async it=>{const m=it.mission;close();layer.remove();let found=null;try{found=await window.vyraGoTitle?.(m.type,m.q,m.year)}catch{}
   if(!found){toast(`${m.q} şu an açılamadı. Aramadan bulmayı dene.`,true);return}try{localStorage.setItem('vyra-mission',JSON.stringify({...missionIds(),[it.id]:found.id}))}catch{}};
  const missionCard=it=>{const c=card(it),a=c.querySelector('.mk-art'),f=el('span','mk-fill'),b=el('button','mk-go'+(it.open?' done':''),!it.open?goText(it.mission):used(it)?'Kullanılıyor':'Bannerı kullan');
   f.append(bk_scene(BANNERS.find(v=>v[0]===it.id)));a.replaceChildren(f);b.type='button';b.disabled=it.open&&used(it);
   b.onclick=e=>{e.stopPropagation();it.open?equip(after(it)):goTitle(it)};b.onkeydown=e=>e.stopPropagation();c.querySelector('.mk-info').append(b);return c};
  const state=it=>{const s=el('div','mk-state');
   if(used(it)){s.classList.add('use');s.append(el('i','mk-dot'),el('span','','Kullanılıyor'))}
   else if(it.open){s.classList.add('ok');s.append(el('i','mk-dot'),el('span','','Açık'))}
   else{s.classList.add('lock');s.append(el('i','mk-dot'),el('span','mk-req',it.req||'Görevle açılır'));if(it.max){const meta=el('span','mk-prog'),bar=el('i','mk-bar'),fill=el('i');fill.style.width=Math.max(4,it.cur/it.max*100)+'%';bar.append(fill);meta.append(bar,el('em','',`${it.cur}/${it.max} ${it.unit}`));s.append(meta)}}
   return s};
  const card=it=>{const c=el('div','mk-card'+(used(it)?' on':'')+(it.open?'':' lock')),a=el('div','mk-art'),t=el('div','mk-info');
   c.tabIndex=0;c.style.setProperty('--tone',it.tone||'#e50914');c.setAttribute('role','button');c.setAttribute('aria-label',it.name+' önizle');a.dataset.tab=it.tab;a.append(art(it));t.append(el('b','',it.name),el('p','',it.desc||''),state(it));c.append(a,t);
   c.onclick=()=>openDetail(it);c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(it)}};return c};
  /* karta dokununca alttan önizleme açılır */
  const closeDetail=()=>{if(!detail)return;show(saved);mark.replaceWith(current);detail.remove();detail=null};
  const openDetail=it=>{closeDetail();const back=el('div','mk-back'),box=el('div','mk-sheet'),stage=el('div','mk-stage'),cx=el('button','mk-x','✕'),acts=el('div','mk-acts');cx.type='button';cx.setAttribute('aria-label','Önizlemeyi kapat');cx.onclick=closeDetail;
   current.replaceWith(mark);stage.append(current);show(after(it));
   const go=it.mission&&!it.open,use=el('button','mk-btn',used(it)?'Kullanılıyor':it.open?'Kullan':go?goText(it.mission):'Henüz kilitli');use.type='button';use.disabled=used(it)||(!it.open&&!go);
   use.onclick=()=>{if(go)return goTitle(it);const n=after(it);closeDetail();equip(n)};
   if(it.id==='own'){const up=el('button','mk-btn alt','Galeriden yükle'),pick=el('input');up.type='button';up.disabled=!it.open;pick.type='file';pick.accept='image/*';up.onclick=()=>pick.click();
    pick.onchange=async()=>{const f=pick.files[0];if(!f)return;if(!f.type.startsWith('image/')||f.size>8e6){toast('En fazla 8 MB bir görsel seç.',true);return}try{await ownSave(f);closeDetail();equip({frame:saved.frame,banner:'own',look:{...saved.look}})}catch{toast('Banner kaydedilemedi',true)}};acts.append(up)}
   acts.append(use);const st=state(it);box.append(cx,stage,el('small','mk-detail-tag',it.tab==='frame'?'Avatar çerçevesi':it.tab==='banner'?'Profil bannerı':(it.cat||'Stil')),el('h3','',it.name),el('p','',it.desc||''),st,acts);back.append(box);back.onclick=e=>{if(e.target===back)closeDetail()};o.append(back);detail=back};
  const draw=()=>{walletVal.textContent=hours()+' saat';const pos=scroll.scrollTop;wrap.textContent='';chips.textContent='';
   const chip=(text,node)=>{const b=el('button','',text);b.type='button';b.onclick=()=>scroll.scrollTo({top:scroll.scrollTop+node.getBoundingClientRect().top-scroll.getBoundingClientRect().top-8,behavior:'smooth'});chips.append(b)};
   const group=(label,list)=>{if(!list.length)return;const h=el('div','mk-label');h.append(el('span','',label),el('em','',`${list.length} parça`));const g=el('div','mk-grid');for(const it of list)g.append(card(it));wrap.append(h,g);return h};
   const frames=FRAMES.filter(f=>f[0]!=='admin'||isAdmin()).map(f=>item('frame',f[0])),banners=BANNERS.map(b=>item('banner',b[0]));
   const sets=[['Büyülü Orman','Orman','Ağaçların arasında bir şey parlıyor.'],['Kuzey Fırtınası','Fırtına','Gök yarılıyor. Çekiç sahibini bekliyor.']];
   {const list=banners.filter(i=>i.mission),ed=el('div','mk-ed'),h=el('h2','',"Editor's Choice"),g=el('div','mk-grid mk-missions');h.lang='en';
    for(const[n,i]of list.entries()){const s=el('i');s.style.backgroundImage=`url('./assets/bn-${i.mission.file}')`;s.style.animationDelay=(n-list.length)*4+'s';s.style.animationDuration=list.length*4+'s';ed.append(s)}
    ed.append(el('small','','VYRA GÖREVLERİ'),h,el('p','','İzle, görevi tamamla, bannerı kazan.'),el('span','mk-done',`${list.filter(i=>i.open).length}/${list.length} görev tamamlandı`));
    for(const it of list)g.append(missionCard(it));wrap.append(ed,el('div','mk-label','Görevler'),g);chip("Editor's Choice",ed)}
   for(const[cat,short,story]of sets){const bn=banners.find(i=>i.cat===cat),hero=el('div','mk-hero');hero.tabIndex=0;hero.setAttribute('role','button');
    const htag=el('span','mk-hero-tag');htag.append(el('i',''),'VYRA KOLEKSİYONU');hero.append(bk_scene(BANNERS.find(v=>v[0]===bn.id)),htag,el('h2','',cat),el('p','',story),el('span','mk-hero-cta','Koleksiyonu keşfet'));hero.onclick=()=>openDetail(bn);hero.onkeydown=e=>{if(e.key==='Enter')openDetail(bn)};
    wrap.append(hero);chip(short,hero);group('Avatar çerçeveleri',frames.filter(i=>i.cat===cat));group('Profil bannerı',[bn])}
   const themed=sets.map(s=>s[0]),other=i=>!themed.includes(i.cat);
   chip('Başarımlar',group('Başarım çerçeveleri',[item('frame',''),...frames.filter(i=>i.id&&other(i))]));
   chip('Bannerlar',group('Profil bannerları',[item('banner',''),...banners.filter(i=>other(i)&&!i.mission&&i.id!=='own')]));
   group('Kendi bannerın',banners.filter(i=>i.id==='own'));
   const styles=Object.keys(SHOP).filter(k=>SHOP[k].type==='style').map(k=>item('style',k));let first;
   for(const c of new Set(styles.map(i=>i.cat))){const h=group(c,[...(c==='Tema'?[item('style','')]:[]),...styles.filter(i=>i.cat===c)]);first||=h}
   if(first)chip('İsim stili',first);scroll.scrollTop=pos};
  const onKey=e=>{if(e.key!=='Escape')return;if(!o.isConnected)return removeEventListener('keydown',onKey);detail?closeDetail():close()};
  const close=()=>{closeDetail();show(saved);removeEventListener('keydown',onKey);o.remove()};
  x.onclick=close;addEventListener('keydown',onKey);layer.append(o);draw();
  (async()=>{const ids=missionIds();let changed=false;for(const[id,p]of Object.entries(SHOP)){if(!p.mission||ids[id])continue;try{const f=await window.vyraFindTitle?.(p.mission.type,p.mission.q,p.mission.year);if(f){ids[id]=f.id;changed=true}}catch{}}
   if(changed){localStorage.setItem('vyra-mission',JSON.stringify(ids));if(!detail&&o.isConnected)draw()}})();
  load().then(()=>{if(!detail)draw()}).catch(()=>{})};
 const links=el('div','ps-links');for(const[n,d,fn]of[['Mağaza','M4 9l2-5h12l2 5M5 9v11h14V9M9 20v-6h6v6',openStore]]){const b=el('button','',n);b.type='button';b.prepend(ico(d));b.onclick=fn;links.append(b)}
 const rankLabel=el('label','','En aktif üyeler'),rankBox=el('div','vr-box');drawRank(rankBox);
 const historyTitle=el('h3','vp-history-title','İzlemeye Devam Et');
 const historyBox=el('div','vp-history');
 let history=[];try{history=await window.vyraWatchHistory()||[]}catch{}
 if(history.length){for(const item of history.slice(0,12)){const row=el('div','vp-history-item'),poster=el('img','vp-history-poster');poster.alt='';poster.loading='lazy';poster.src=item.poster||'';poster.onerror=()=>poster.remove();const info=el('div','vp-history-info'),nameText=el('b','',item.title||'İçerik');const sub=item.type==='series'?`Dizi · ${Number(item.season)||1}. sezon ${Number(item.episode)||1}. bölüm`:'Film';info.append(nameText,el('small','',sub));const resume=el('button','vp-history-play','▶');resume.type='button';resume.setAttribute('aria-label',(item.title||'İçerik')+' devam et');resume.onclick=()=>{layer.remove();window.openBinge?.({id:item.id,type:item.type,title:item.title,poster:item.poster},item.season,item.episode)};row.append(poster,info,resume);historyBox.append(row)}}else historyBox.append(el('p','vp-history-empty','Henüz izleme geçmişin yok. Bir film veya dizi açtığında burada görünür.'));
 const note=el('p','vp-note','Profil adı, avatarın ve son açtığın içerikler bu üyelik cihazına kaydedilir. Oynatma konumunu oynatıcı hatırlar.');
 const actions=el('div','vp-actions'),cancel=el('button','','Kapat'),save=el('button','vp-save','Kaydet');cancel.type=save.type='button';cancel.onclick=()=>layer.remove();
 save.onclick=async()=>{const profileName=name.value.trim()||'Profilim';if(profileName.length>24){toast('Profil adı en fazla 24 karakter olabilir.',true);return}save.disabled=true;save.textContent='Kaydediliyor…';try{await updateDoc(ref,{profileName,profileAvatar:chosen,lastSeen:now()});if(profileName!==(data.profileName||'Profilim'))localStorage.vyraNameLock='1';data.profileName=profileName;data.profileAvatar=chosen;data.profileFrame=frame;markAdmin();localStorage.setItem('vyra-frame',frame);applyFrame($('profileBtn'),frame);localStorage.setItem('vyra-banner',banner);data.profileBanner=banner;updateDoc(ref,{profileBanner:banner}).catch(()=>{});localStorage.setItem('vyra-card',JSON.stringify(look));data.profileCard=look;updateDoc(ref,{profileCard:look}).catch(()=>{});updateDoc(ref,{profileFrame:frame}).catch(()=>{});avatarRender(big,chosen);meta.querySelector('b').textContent=profileName;const pb=$('profileBtn');if(pb){avatarRender(pb,chosen);pb.classList.add('profile-avatar');pb.setAttribute('aria-label',profileName+' profili')}toast('Profil kaydedildi.');keepProfile();layer.remove()}catch(e){toast(err(e)+' Profil alanları için Firestore cihaz güncelleme kuralına izin vermeli.',true);save.disabled=false;save.textContent='Tekrar dene'}};
 actions.append(cancel,save);card.append(head,current,nameLabel,name,links,rankLabel,rankBox,note,actions);layer.append(card);layer.addEventListener('click',e=>{if(e.target===layer)layer.remove()});document.body.append(layer);
};
$('profileBtn')?.addEventListener('click',()=>window.vyraOpenProfile?.());
/* Kayıtlı profil her açılışta üst butona geri yüklenir: önce cihazdaki kopya, sonra Firestore */
const showProfile=p=>{const b=$('profileBtn');if(!b||!p)return;if(p.profileAvatar){avatarRender(b,p.profileAvatar);b.classList.add('profile-avatar')}const nm=String(p.profileName||'').trim();if(nm||b.getAttribute('aria-label')==='Profil menüsü')b.setAttribute('aria-label',(nm||'Profilim')+' profili')};
try{showProfile(JSON.parse(localStorage.getItem('vyra-profile')))}catch{}
const keepProfile=async()=>{if(!ref)return;try{const x=(await getDoc(ref)).data();if(!x||(!x.profileAvatar&&!x.profileName))return;showProfile(x);localStorage.setItem('vyra-profile',JSON.stringify({profileName:x.profileName||'Profilim',profileAvatar:x.profileAvatar||''}))}catch{}};
addEventListener('vyra-member-ready',keepProfile);
if(LS.vcode)enter(LS.vcode);
})();

// Profil kurulumu ve yönetici ad güncellemesi
let obBusy=false;
window.vyraProfileSync=async d=>{if(d.banned)return;const unnamed=!d.profileName||d.profileName==='Profilim';
 if(d.nameRev&&localStorage.getItem('vyra-namerev')!==String(d.nameRev)){localStorage.setItem('vyra-namerev',d.nameRev);delete localStorage.vyraNameLock;if(unnamed)localStorage.removeItem('vyra-setup');else toast('Profil adın yönetici tarafından güncellendi.')}
 if(!unnamed||localStorage.getItem('vyra-setup')||obBusy){if(!obBusy){while(!auth.hidden)await new Promise(r=>setTimeout(r,800));tour()}return}obBusy=true;
 while(!auth.hidden)await new Promise(r=>setTimeout(r,800));
 await loadAvatars();onboard(d)};
function onboard(d){const layer=el('div'),card=el('div','ob-card');layer.id='vyra-onboard';layer.append(card);document.body.append(layer);
 const vip=window.vyraMembership?.type==='unlimited';let step=0,name='',pic='';
 const draw=()=>{card.textContent='';const dots=el('div','ob-dots');for(let i=0;i<3;i++)dots.append(el('i',i<=step?'on':''));card.append(dots);
  const head=(t,p)=>card.append(el('h2','',t),el('p','',p)),next=(t,fn)=>{const b=el('button','ob-next',t);b.type='button';b.onclick=fn;card.append(b);return b};
  if(step===0){const l=el('img','ob-logo');l.src=$('logo').src;l.alt='VYRA';card.append(l);head('VYRA’ya hoş geldin',vip?'♛ Unlimited Edition üyeliğin aktif.':'✓ Üyeliğin aktif. Profilini hazırlayalım.');next('Başla',()=>{step=1;draw()})}
  if(step===1){head('Kullanıcı adını seç','Dikkat: adını yalnızca bir kez seçebilirsin, sonradan değiştiremezsin.');const i=el('input');i.maxLength=24;i.placeholder='Kullanıcı adın';i.value=name;card.append(i);
   const b=next('Devam',()=>{step=2;draw()});i.oninput=()=>{name=i.value.trim();b.disabled=name.length<2||name==='Profilim'};i.oninput()}
  if(step===2){head('Profil fotoğrafını seç','Devam etmek için birini seç veya galerinden ekle.');if(pic)card.append(preview('',pic));const g=el('div','ob-grid');
   for(const a of profileAvatars){if(!a.src)continue;const b=el('button',a.src===pic?'on':''),im=el('img');b.type='button';im.src=a.src;im.alt=a.name;b.append(im);b.onclick=()=>{pic=a.src;draw()};g.append(b)}
   const add=el('button','','+'),file=el('input');add.type='button';file.type='file';file.accept='image/*';file.onchange=()=>{if(file.files[0])cropPhoto(file.files[0],src=>{pic=src;draw()})};add.onclick=()=>file.click();g.append(add);card.append(g);
   const b=next('Profilimi kaydet',async()=>{b.disabled=true;try{await updateDoc(ref,{profileName:name,profileAvatar:pic,lastSeen:now()});localStorage.setItem('vyra-setup','1');localStorage.vyraNameLock='1';
     const p=$('profileBtn');if(p){avatarRender(p,pic);p.classList.add('profile-avatar');p.setAttribute('aria-label',name+' profili')}try{localStorage.setItem('vyra-profile',JSON.stringify({profileName:name,profileAvatar:pic}))}catch{}layer.remove();obBusy=false;tour()}catch(e){toast(err(e),true);b.disabled=false}});b.disabled=!pic}};
 draw()}
function tour(){if(localStorage.getItem('vyra-tour'))return;
 const items=[...document.querySelectorAll('#profileBtn,header button,nav button,#lg button')].filter((b,i,a)=>a.indexOf(b)===i&&b.getBoundingClientRect().width>0);if(!items.length)return;
 const text=b=>{const s=(b.id+' '+(b.dataset.tab||'')+' '+(b.getAttribute('aria-label')||'')).toLowerCase();
  if(s.includes('profilebtn'))return'Profilin burada.';if(s.includes('ayar')||s.includes('setting'))return'Ayarlar: uygulama ayarların burada. Güncellemeleri de buradan yapabilirsin.';
  if(s.includes('bildirim')||s.includes('bell')||s.includes('notif'))return'Bildirimlerin buraya gelir.';if(s.includes('home'))return'Ana sayfaya buradan dönersin.';
  const n=b.getAttribute('aria-label')||b.textContent.trim();return n?n+' bölümüne buradan girersin.':'Bu bölüme buradan girersin.'};
 const box=el('div'),ring=el('i'),tip=el('div'),p=el('p'),nx=el('button','','İleri'),skip=el('button','vt-skip','Atla');box.id='vyra-tour';tip.append(p,nx);box.append(ring,tip,skip);document.body.append(box);let n=0;
 const end=()=>{localStorage.setItem('vyra-tour','1');box.remove()};skip.onclick=end;
 const show=()=>{const r=items[n].getBoundingClientRect(),s=Math.max(r.width,r.height)+12;Object.assign(ring.style,{width:s+'px',height:s+'px',left:r.left+r.width/2-s/2+'px',top:r.top+r.height/2-s/2+'px'});
  tip.style.top=r.top+r.height/2+s/2+16+'px';p.textContent='↑ '+text(items[n]);nx.textContent=n===items.length-1?'Bitir':'İleri'};
 nx.onclick=()=>{++n<items.length?show():end()};show()}
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.vf-grid{grid-template-columns:repeat(2,1fr)!important}.vf-sum{color:#b9a4ff;font:600 13px system-ui}
.pv{position:relative;display:block;width:104px;height:104px;flex:none}.pv svg{width:100%;height:100%;overflow:visible}
.pv em{position:absolute;inset:14px;border-radius:50%;display:grid;place-items:center;padding:6px;background:#000b;color:#fff;font:600 9.5px/1.3 system-ui;text-align:center}
#vc{z-index:10070!important}#vyra-onboard{position:fixed;inset:0;z-index:10060;overflow:auto;display:grid;padding:max(24px,env(safe-area-inset-top)) 18px;background:radial-gradient(circle at 50% 0,#1b1c22,#030304 65%);color:#fff;font-family:system-ui;text-align:center}
.ob-card{margin:auto;width:100%;max-width:380px;display:flex;flex-direction:column;align-items:center;gap:14px}.ob-card h2{margin:0;font-size:30px}.ob-card p{margin:0;color:#a5a5b2;line-height:1.45}
.ob-logo{width:220px;filter:drop-shadow(0 12px 24px #000)}
#vyra-tour{position:fixed;inset:0;z-index:10065;color:#fff;font:500 16px/1.45 system-ui;text-align:center}#vyra-tour i{position:fixed;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 200vmax #000c}
#vyra-tour div{position:fixed;left:24px;right:24px}#vyra-tour button{border:0;border-radius:14px;padding:12px 28px;background:#fff;color:#000;font:600 15px system-ui}#vyra-tour .vt-skip{position:fixed;right:18px;bottom:calc(24px + env(safe-area-inset-bottom));background:#2a2a30;color:#fff}
.ob-dots{display:flex;gap:6px}.ob-dots i{width:24px;height:4px;border-radius:4px;background:#2a2a33}.ob-dots i.on{background:#a88dff}
.ob-badge{width:120px;height:120px;border-radius:36px;display:grid;place-items:center;font-size:56px;background:linear-gradient(145deg,#34304a,#0b0a10);box-shadow:inset 0 1px 0 #fff4,0 20px 50px #7c5cff55}
.ob-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;width:100%}.ob-grid button{aspect-ratio:1;padding:0;border:2px solid #ffffff1a;border-radius:50%;overflow:hidden;background:#15151b;color:#fff;font-size:24px}.ob-grid button.on{border-color:#a88dff;box-shadow:0 0 18px #7c5cff}.ob-grid img{width:100%;height:100%;object-fit:cover}
.ob-card .vf-grid{width:100%}.ob-card input{width:100%;box-sizing:border-box;padding:16px;border-radius:16px;border:1px solid #ffffff22;background:#101015;color:#fff;font-size:18px;text-align:center}
.ob-next{width:100%;min-height:52px;border:0;border-radius:16px;background:#fff;color:#000;font:600 17px system-ui}.ob-next:disabled{opacity:.35}`}));

/* PC yerini boşaltma */
const isPc=!(/iPhone|iPad|Android|Mobi/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1));
const pcUid=d=>d.claimedKind==='pc'?d.claimedBy:d.claimedKind==='phone'?d.pairUid:null;
const freed=(d,uid)=>d.pairUid===uid?{pairUid:null,nowUid:null}:{claimedBy:d.pairUid||null,claimedKind:d.pairUid?(d.claimedKind==='pc'?'phone':'pc'):null,pairUid:null,nowUid:null};
async function swapPc(){
 const r=doc(db,'codes',LS.vcode),d=(await getDoc(r)).data(),old=d&&pcUid(d);
 if(!old||old===me.currentUser.uid)return true;
 if(!confirm('Bu üyelik başka bir bilgisayarda açık. Oradan çıkış yapılıp yeni bilgisayarda açılsın mı?'))return false;
 await runTransaction(db,async tx=>{const x=(await tx.get(r)).data();if(pcUid(x)===old)tx.update(r,freed(x,old))});return true}
async function resetPc(c){
 if(!await dlg(`${c.id} kodunun yalnızca bilgisayar bağlantısı sıfırlansın mı? Telefon bağlı kalır.`,{ok:'PC’yi sıfırla',danger:1}))return;
 try{const r=doc(adb,'codes',c.id),d=(await F.getDoc(r)).data(),old=pcUid(d)||d.pairUid;
  if(!old){toast('Bağlı bilgisayar yok.',true);return}
  const up={...freed(d,old),blockedUids:[...new Set([...(d.blockedUids||[]),old])]},b=F.writeBatch(adb);
  b.update(r,up);S.devs.filter(x=>x.id===old).forEach(x=>b.delete(x.ref));await b.commit();
  Object.assign(c,d,up);S.devs=S.devs.filter(x=>x.id!==old);renderCodes();renderDevices();toast('PC bağlantısı sıfırlandı')
 }catch(e){toast(err(e),true)}}
async function logoutPc(){
 if(!confirm('Bu bilgisayardan çıkış yapılsın mı? Üyeliğini başka bir bilgisayarda açabilirsin.'))return;
 try{const r=doc(db,'codes',LS.vcode),uid=me.currentUser.uid;
  stops.forEach(f=>f());stops=[];clearInterval(presenceTimer);
  await runTransaction(db,async tx=>{const d=(await tx.get(r)).data();if(d&&(d.claimedBy===uid||d.pairUid===uid))tx.update(r,freed(d,uid));tx.delete(ref)});
  delete LS.vcode;location.reload()
 }catch(e){console.warn(e);alert('Çıkış yapılamadı: '+(e.code||e.message));location.reload()}}
if(isPc){const b=document.createElement('button');b.type='button';b.id='pc-out';b.textContent='Hesaptan çıkış yap';b.hidden=true;b.onclick=logoutPc;document.body.append(b);
 setInterval(()=>{b.hidden=!(LS.vcode&&ref&&$('va-code').offsetParent===null&&document.querySelector('nav [data-tab=settings].on'))},500)}
/* PC düzeni: yatay afişler ve ray okları */
if(matchMedia('(min-width:1024px) and (pointer:fine)').matches){
 const wide=()=>{document.querySelectorAll('.cp[data-bd]:not([data-w])').forEach(p=>{const i=p.querySelector('img');if(!p.dataset.bd||!i)return;p.dataset.w=1;i.src=p.dataset.bd.replace('/w1280','/w780');const t=document.createElement('span');t.className='pct';t.textContent=p.dataset.t;p.append(t)});
  document.querySelectorAll('.sh').forEach(h=>{const car=h.nextElementSibling;if(h.dataset.ar||!car?.matches('.crail'))return;h.dataset.ar=1;const n=document.createElement('span');n.className='pcar';for(const[t,k,l]of[['‹',-1,'Geri'],['›',1,'İleri']]){const x=document.createElement('button');x.type='button';x.textContent=t;x.setAttribute('aria-label',l);x.onclick=()=>car.scrollBy({left:k*car.clientWidth*.85,behavior:'smooth'});n.append(x)}h.append(n)})};
 let q=0;new MutationObserver(()=>{q||=requestAnimationFrame(()=>{q=0;wide()})}).observe(document.body,{childList:true,subtree:true});wide()}

/* PC ışıkları: afişin rengi ekrana yansır, imleci ışık takip eder */
if(matchMedia('(min-width:1024px) and (pointer:fine)').matches){
 const amb=document.createElement('div'),spot=document.createElement('div');amb.id='pc-amb';spot.id='pc-spot';document.body.append(amb,spot);
 addEventListener('pointermove',e=>{spot.style.setProperty('--mx',e.clientX+'px');spot.style.setProperty('--my',e.clientY+'px')},{passive:true});
 let last='';
 setInterval(()=>{const h=document.querySelector('#home .vh'),on=!!h&&h.offsetParent!==null&&!document.querySelector('dialog[open]')&&$('va-code').offsetParent===null;
  document.body.classList.toggle('pc-lit',on);if(!on)return;
  const src=h.children[Math.round(h.scrollLeft/(h.clientWidth||1))]?.querySelector('img')?.currentSrc;
  if(src&&src!==last){last=src;amb.style.backgroundImage=`url("${src}")`}},700);
}

document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk{display:grid!important;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:center!important;padding:112px 18px 20px!important;min-height:0;border:0;border-radius:28px;background:#050506;box-shadow:0 20px 44px -20px #000;text-align:left}
html body .vp-current.pk::before,html body .vp-current.pk::after{content:none}
html body .vp-current.pk>.bn{inset:0 0 auto;height:235px;border-radius:28px 28px 0 0;-webkit-mask-image:linear-gradient(#000 45%,#0000);mask-image:linear-gradient(#000 45%,#0000)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.pk>.dc-body{grid-area:1/1;background:none;padding:0;border-radius:0;gap:3px;min-width:0;text-shadow:0 2px 10px #000}
html body :is(#vyra-profile-layer,.dc-full) .pk .dc-name{margin:0;font-size:30px;line-height:1.2}
html body :is(#vyra-profile-layer,.dc-full) .pk .pk-plan{color:#a7a8b0;font:500 13px system-ui;letter-spacing:0}
.pk .dc-stats{display:flex!important;justify-content:flex-start;gap:24px;margin-top:14px;padding:0;background:none;border:0;box-shadow:none}
.pk .dc-stats span{display:flex;flex:none;flex-direction:column;align-items:flex-start;padding:0;background:none;border:0}
html body .pk .dc-stats b{color:#fff;font:800 20px system-ui}html body .pk .dc-stats small{color:#8d8e97;font:500 12px system-ui}
.pk-av{grid-area:1/2;position:relative;width:108px;height:108px;margin:6px}
html body .pk-av>.vp-big{width:108px!important;height:108px!important;margin:0!important;border-radius:50%}
.pk-av>.vp-big:not(.vf){border:3px solid #fff;overflow:hidden}
.pk-plus{position:absolute;right:-2px;bottom:-2px;z-index:6;width:32px;height:32px;border:3px solid #050506;border-radius:50%;background:#20c4ee;color:#fff;font:700 20px/1 system-ui;padding:0}
.pk-sheet{position:fixed;inset:0;z-index:20;display:flex;align-items:flex-end;justify-content:center;background:#000a}
.pk-sheet>div{width:min(520px,100%);max-height:70%;overflow-y:auto;padding:18px 16px calc(env(safe-area-inset-bottom,0px) + 20px);border-radius:26px 26px 0 0;background:#111216;color:#fff}
.pk-sheet h3{margin:0 0 14px;font:700 17px system-ui}
.pk-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.pk-grid button{aspect-ratio:1;padding:0;overflow:hidden;border:2px solid transparent;border-radius:50%;background:#1d1f26;color:#fff}
.pk-grid button.on{border-color:#20c4ee}.pk-grid img{width:100%;height:100%;object-fit:cover}
.pk-grid .pk-gal{font:300 26px/1 system-ui;border:2px dashed #ffffff55}.pk-gal small{display:block;margin-top:4px;font:600 9px system-ui}`}));
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body .vp-current.pk>.dc-body,html body .vp-current.pk>.pk-av{position:relative;z-index:2}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.pk .pk-plan{display:block!important;margin:0}
html body :is(#vyra-profile-layer,.dc-full) .pk-av>.vp-big{border-radius:50%!important;padding:0!important}
.pk-av>.vp-big>img{width:100%!important;height:100%!important;border-radius:50%!important;object-fit:cover}
html body .pk-av>.pk-plus{min-width:32px;min-height:32px;height:32px}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .pk-name{z-index:3}
html body .pk.pk .pk-name{display:flex!important;visibility:visible!important;opacity:1!important}
html body .pk.pk .pk-name>.dc-name{display:block!important;visibility:visible!important;opacity:1!important}`}));
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk{overflow:hidden!important;border-radius:28px!important}
html body :is(#vyra-profile-layer,.dc-full) .pk .dc-name{font-size:26px}
html body :is(#vyra-profile-layer,.dc-full) .pk .dc-name::after{width:18px!important;height:18px!important;margin:0 0 0 6px!important;font-size:11px!important;line-height:18px!important;vertical-align:middle}
html body .pk .dc-stats small{color:#b4b5be}`}));
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.pk-sheet{z-index:2147483000}
html body .pk-grid .pk-gal{display:flex;flex-direction:column;align-items:center;justify-content:center}`}));

/* referans kart: ölçüler kart genişliğinin yüzdesi (cqw) */
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk{display:block!important;container-type:inline-size;width:100%;aspect-ratio:100/60;min-height:0!important;padding:0!important;border:0!important;border-radius:4.8cqw!important;background:#000!important;font-family:-apple-system,system-ui,sans-serif}
html body .vp-current.pk.pk>.bn{inset:0 0 auto;height:47cqw;border-radius:0;-webkit-mask-image:linear-gradient(#000 35%,#000b 65%,#0000);mask-image:linear-gradient(#000 35%,#000b 65%,#0000)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.pk.pk>.dc-body{position:absolute!important;inset:0;display:block;margin:0;text-shadow:none}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .pk-name{position:absolute;left:4.5cqw;top:26.3cqw;width:63cqw;height:8.6cqw;display:flex;align-items:center;gap:2.9cqw}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .dc-name{min-width:0;margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#fff;font-size:7.1cqw!important;font-weight:700!important;line-height:8.6cqw!important;letter-spacing:-.01em;text-shadow:none}
html body .pk.pk .dc-name::after{content:none!important}
html body .pk.pk .pk-caret{flex:none;width:2.7cqw;height:1.5cqw;min-width:0;min-height:0;margin:1cqw 0 0;padding:0;border:0;border-radius:0;background:#fff;box-shadow:none;clip-path:polygon(0 0,100% 0,50% 100%)}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .pk-plan{position:absolute;left:4.5cqw;top:35.2cqw;color:#8a8a8e!important;font:400 3.5cqw/4.4cqw -apple-system,system-ui!important}
html body .pk.pk .dc-stats{position:absolute;left:4.5cqw;top:43cqw;display:block!important;margin:0;width:60cqw;height:9.6cqw}
html body .pk.pk .dc-stats span{position:absolute;top:0;display:block;margin:0}
html body .pk.pk .dc-stats span:nth-child(2){left:20.1cqw}html body .pk.pk .dc-stats span:nth-child(3){left:40.3cqw}
html body .pk.pk .dc-stats b{display:block;color:#fff;font:700 4.4cqw/5.4cqw -apple-system,system-ui}
html body .pk.pk .dc-stats small{display:block;color:#77777c!important;font:400 3.3cqw/4.2cqw -apple-system,system-ui}
html body .pk.pk>.pk-av{position:absolute;left:69.2cqw;top:26.5cqw;width:28.7cqw;height:28.7cqw;margin:0}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .pk-av>.vp-big{width:100%!important;height:100%!important;box-sizing:border-box}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk .pk-av>.vp-big:not(.vf){border:1.1cqw solid #17171a!important;box-shadow:none!important}
html body .pk.pk .pk-av>.vp-big::after{display:none}
html body .pk.pk .pk-av>.pk-plus{left:20.2cqw;top:20.3cqw;right:auto;bottom:auto;width:7.2cqw;height:7.2cqw;min-width:0;min-height:0;border:.4cqw solid #000;background:#1fc0e0;box-shadow:none;font-size:0}
.pk .pk-plus::before,.pk .pk-plus::after{content:'';position:absolute;left:50%;top:50%;width:3.4cqw;height:.55cqw;border-radius:1cqw;background:#fff;transform:translate(-50%,-50%)}
.pk .pk-plus::after{transform:translate(-50%,-50%) rotate(90deg)}
html body .pk.pk>.pk-pen{position:absolute;z-index:3;left:4cqw;top:15.4cqw;width:6cqw;height:6cqw;min-width:0;min-height:0;padding:0;border:0;background:none;box-shadow:none}
.pk-pen::before{content:'';position:absolute;left:1cqw;top:2.7cqw;width:4cqw;height:.6cqw;border-radius:1cqw;background:#fff;transform:rotate(-42deg)}`}));
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body .pk.pk .dc-stats span,html body .pk.pk .dc-stats :is(b,small){text-align:left!important}
html body .pk.pk .dc-stats small{color:#85858a!important}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk{box-shadow:none!important;width:calc(100% + 20px);margin:0 -10px}
html body .dc-full .vp-current.dc.pk.pk{width:min(94vw,500px);margin:0}`}));

/* mağaza: üst çubuk sabit, yalnızca altı kayar */
/* tam ekran profil: banner kenardan kenara, köşesiz */
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body #vyra-profile-layer{padding:0!important;background:#000!important;align-items:stretch!important}
html body #vyra-profile-layer>#vyra-profile-card{position:relative;width:min(520px,100%)!important;max-width:520px!important;height:100%!important;max-height:none!important;margin:0 auto!important;padding:0 0 calc(env(safe-area-inset-bottom,0px) + 28px)!important;overflow-x:hidden;overflow-y:auto;border:0!important;border-radius:0!important;background:#000!important;box-shadow:none!important}
html body #vyra-profile-card>*{margin-left:16px;margin-right:16px}
html body #vyra-profile-card>.vp-head{position:absolute;z-index:8;top:max(env(safe-area-inset-top,0px),12px);right:12px;margin:0!important;padding:0;background:none;border:0}
html body #vyra-profile-card .vp-head h2{display:none}
html body #vyra-profile-card .vp-close{width:36px;height:36px;border:0;border-radius:50%;background:#0008;color:#fff}
html body #vyra-profile-card>.vp-current.dc.pk.pk{width:100%!important;margin:0!important;border-radius:0!important;flex:none}
html body .pk.pk>.pk-pen{display:grid;place-items:center;left:12px;top:max(env(safe-area-inset-top,0px),12px);width:36px;height:36px;border-radius:50%;background:#0008}
html body .pk.pk>.pk-pen::before{content:none}`}));

/* Mağaza: obsidyen + liquid glass. Sınıflar "mk-" ile başlar; app.css'teki poster kartı (.ps) ile karışmaz. */
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.mk{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;color:#f5f5f7;font-family:var(--v-font-sans,-apple-system,BlinkMacSystemFont,system-ui,sans-serif);text-align:left;background:radial-gradient(120% 70% at 10% -8%,rgb(229 9 20 / .20),transparent 56%),radial-gradient(95% 60% at 100% 0%,rgb(74 93 168 / .18),transparent 60%),linear-gradient(180deg,#080910 0%,#05060a 46%,#080910 100%);-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;isolation:isolate;overflow:hidden}
.mk::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.45;background-image:radial-gradient(rgb(255 255 255 / .12) .6px,transparent .7px);background-size:22px 22px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 68%);mask-image:linear-gradient(180deg,#000,transparent 68%)}
html body .mk button{display:inline-flex;align-items:center;justify-content:center;flex:none;width:auto;min-width:0;min-height:0;margin:0;border:0;box-shadow:none;font-family:inherit;line-height:1;cursor:pointer;transition:transform var(--v-duration-1,120ms) var(--v-ease-standard,cubic-bezier(.2,.8,.2,1)),background-color var(--v-duration-2,180ms) ease,opacity var(--v-duration-2,180ms) ease}
html body .mk button:active{transform:scale(.97);opacity:.86}
.mk-top{flex:none;position:relative;z-index:3;padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 12px;background:linear-gradient(180deg,rgb(8 9 14 / .94),rgb(8 9 14 / .72));-webkit-backdrop-filter:blur(26px) saturate(160%);backdrop-filter:blur(26px) saturate(160%);border-bottom:1px solid rgb(255 255 255 / .08);box-shadow:0 14px 34px -24px #000}
.mk-row,.mk-chips{width:100%;max-width:1260px;margin:0 auto}
.mk-row{display:flex;align-items:center;gap:10px}
.mk-heading{display:flex;flex-direction:column;gap:3px;margin-right:auto;min-width:0}
.mk-kicker{font-size:9.5px;font-weight:800;letter-spacing:.24em;line-height:1.2;color:#ff5560}
.mk-title{font-size:24px;font-weight:800;letter-spacing:-.03em;line-height:1.05;color:#fff}
.mk-coin{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 10px;border:1px solid rgb(255 255 255 / .12);border-radius:999px;background:linear-gradient(180deg,rgb(255 255 255 / .10),rgb(255 255 255 / .035));color:#ffe7b0;font-size:12px;font-weight:700;letter-spacing:.01em;white-space:nowrap;box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),0 8px 18px -12px #000}
.mk-coin .dc-ico{display:inline-flex;color:#f3c46a;line-height:0}
.mk-coin svg{width:15px;height:15px}
html body .mk button.mk-x{width:38px;height:38px;padding:0;border:1px solid rgb(255 255 255 / .14);border-radius:50%;background:rgb(255 255 255 / .06);color:#f5f5f7;font-size:14px;line-height:1;box-shadow:inset 0 1px 0 rgb(255 255 255 / .16),0 8px 18px -12px #000;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
.mk-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin-top:12px;padding:1px 1px 2px}
.mk-chips::-webkit-scrollbar{display:none}
html body .mk .mk-chips button{height:34px;padding:0 14px;border:1px solid rgb(255 255 255 / .10);border-radius:999px;background:rgb(255 255 255 / .05);color:rgb(245 245 247 / .72);font-size:12px;font-weight:650;letter-spacing:.01em;white-space:nowrap;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08)}
html body .mk .mk-chips button:active{background:rgb(255 255 255 / .12);color:#fff;opacity:1}
.mk-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.mk-wrap{width:100%;max-width:1284px;margin:0 auto;padding:16px 14px calc(env(safe-area-inset-bottom,0px) + 40px);box-sizing:border-box}
.mk-hero{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;min-height:222px;margin-top:2px;padding:22px 20px 20px;box-sizing:border-box;border:1px solid rgb(255 255 255 / .14);border-radius:28px;text-align:left;cursor:pointer;box-shadow:0 28px 60px -30px #000,inset 0 1px 0 rgb(255 255 255 / .22)}
.mk-hero::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,rgb(4 5 10 / .06) 0%,rgb(4 5 10 / .18) 36%,rgb(4 5 10 / .92) 100%),radial-gradient(80% 70% at 86% 8%,rgb(255 255 255 / .15),transparent 60%)}
.mk-hero>.bn{position:absolute;inset:0;z-index:-1;transform:scale(1.02);transition:transform .7s var(--v-ease-out,cubic-bezier(.22,1,.36,1))}
.mk-hero:active>.bn{transform:scale(1.06)}
.mk-hero>*:not(.bn){position:relative;z-index:1;margin:0}
.mk-hero-tag{display:inline-flex;align-items:center;gap:7px;margin-bottom:auto!important;padding:6px 10px;border:1px solid rgb(255 255 255 / .18);border-radius:999px;background:rgb(8 9 14 / .38);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);font-size:9.5px;font-weight:800;letter-spacing:.20em;line-height:1;color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .16)}
.mk-hero-tag i{flex:none;width:5px;height:5px;border-radius:50%;background:#ff3340;box-shadow:0 0 10px #ff3340}
.mk-hero h2{margin:10px 0 5px!important;padding:0;font:700 clamp(30px,10.5vw,58px)/.98 "Cinzel",Georgia,serif;letter-spacing:.02em;text-transform:uppercase;color:#fff;text-shadow:0 8px 28px rgb(0 0 0 / .55)}
.mk-hero p{max-width:34ch;font-size:13px;line-height:1.45;color:rgb(245 245 247 / .82);text-shadow:0 2px 10px #000}
.mk-hero-cta{display:inline-flex;align-items:center;gap:7px;margin-top:14px!important;padding:8px 13px;border:1px solid rgb(255 255 255 / .16);border-radius:999px;background:rgb(255 255 255 / .10);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);font-size:11.5px;font-weight:700;letter-spacing:.01em;color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .20)}
.mk-hero-cta::after{content:"›";margin-top:-1px;font-size:17px;line-height:1;color:#ffb4b8}
.mk-label{display:flex;align-items:center;gap:10px;margin:28px 4px 12px;color:rgb(245 245 247 / .64);font-size:11px;font-weight:800;letter-spacing:.16em;line-height:1.2;text-transform:uppercase}
.mk-label::before{content:"";flex:none;width:3px;height:14px;border-radius:99px;background:linear-gradient(180deg,#ff3340,#7e0710);box-shadow:0 0 12px rgb(229 9 20 / .55)}
.mk-label span{white-space:nowrap}
.mk-label em{flex:none;margin-left:auto;padding:3px 8px;border:1px solid rgb(255 255 255 / .10);border-radius:999px;background:rgb(255 255 255 / .04);font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.06em;color:rgb(245 245 247 / .6);text-transform:none}
.mk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.mk-card{position:relative;isolation:isolate;display:flex;flex-direction:column;min-width:0;overflow:hidden;border:1px solid rgb(255 255 255 / .11);border-radius:22px;background:linear-gradient(158deg,rgb(255 255 255 / .10) 0%,rgb(255 255 255 / .035) 44%,rgb(255 255 255 / .02) 100%);box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),inset 0 0 0 .5px rgb(255 255 255 / .06),0 20px 42px -26px rgb(0 0 0 / .95);cursor:pointer;content-visibility:auto;contain-intrinsic-size:auto 304px;transition:transform .18s var(--v-ease-standard,cubic-bezier(.2,.8,.2,1)),border-color .2s ease,box-shadow .2s ease}
.mk-card::before{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;background:radial-gradient(110% 60% at 10% -6%,rgb(255 255 255 / .16),transparent 48%);opacity:.75}
.mk-card::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .04)}
.mk-card:active{transform:scale(.975)}
.mk-card.on{border-color:rgb(255 96 104 / .58);box-shadow:inset 0 1px 0 rgb(255 255 255 / .24),0 0 0 1px rgb(229 9 20 / .30),0 22px 46px -24px rgb(229 9 20 / .55)}
.mk-card.on::after{box-shadow:inset 0 0 24px rgb(229 9 20 / .14)}
.mk-card.lock .mk-art{filter:saturate(.68) brightness(.84)}
.mk-art{position:relative;z-index:0;width:100%;aspect-ratio:1;overflow:hidden;isolation:isolate;background:linear-gradient(168deg,#171c2a 0%,#0b0e17 62%,#080a11 100%)}
.mk-art::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(68% 58% at 50% 32%,var(--tone,#e50914),transparent 72%);opacity:.24;filter:saturate(1.15)}
.mk-art::after{content:"";position:absolute;left:8%;right:8%;bottom:0;height:30%;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgb(6 7 12 / .74))}
.mk-art>.pv{position:absolute;inset:8%;z-index:1;width:84%;height:84%;filter:drop-shadow(0 16px 20px rgb(0 0 0 / .55))}
.mk-art>.mk-fill{position:absolute;inset:10px;z-index:1;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid rgb(255 255 255 / .14);border-radius:16px;background:#090b12;box-shadow:inset 0 1px 0 rgb(255 255 255 / .12),0 10px 24px -12px #000}
.mk-art[data-tab=style]>.mk-fill{inset:0;border:0;border-radius:0;background:transparent;box-shadow:none;overflow:hidden}
.mk .pv svg,.mk .bn svg{display:block;width:100%;height:100%;stroke:none;stroke-width:1}
.mk .pv svg{overflow:visible;fill:#000}
.mk .bn{position:absolute;inset:0;display:block;width:100%;height:100%;overflow:hidden;border-radius:0}
.mk .bn svg{overflow:hidden;fill:#000}
.mk-none{font-size:46px;font-weight:200;line-height:1;color:rgb(245 245 247 / .32)}
.mk-art>.mk-fill.mk-theme{background:radial-gradient(circle at 50% 108%,var(--pc,#8b5cf6) 0%,rgb(0 0 0 / 0) 66%),radial-gradient(70% 60% at 24% 10%,rgb(255 255 255 / .16),transparent 60%),linear-gradient(165deg,#1a1d2c,#090b12)}
html body .mk .mk-name{max-width:90%;margin:0;overflow:hidden;white-space:nowrap;font-size:22px!important;line-height:1.5;text-align:center;text-shadow:0 2px 14px rgb(0 0 0 / .55)}
.mk-mini{position:relative;display:block;width:78%;aspect-ratio:16/11;overflow:hidden;border:1px solid rgb(255 255 255 / .18);border-radius:14px;background:radial-gradient(circle at 62% 112%,var(--pc,#5865f2),transparent 68%),linear-gradient(145deg,#1b2236,#080b13);box-shadow:inset 0 1px 0 rgb(255 255 255 / .20),0 14px 26px -14px #000}
.mk-mini::before{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(125deg,rgb(255 255 255 / .20),transparent 38%)}
.mk-mini u{position:absolute;left:0;right:0;top:0;height:52%;background:linear-gradient(120deg,#ff3340,#e50914 55%,#7a0a2a);opacity:.92}
.mk-mini s{position:absolute;z-index:3;left:10%;bottom:20%;width:40%;height:7%;border-radius:9px;background:#f5f5f7;opacity:.92}
.mk-mini s+s{bottom:9%;width:28%;background:rgb(245 245 247 / .42)}
.mk-mini::after{content:"";position:absolute;z-index:3;left:10%;top:36%;width:25%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 28%,#fff,#c7cbdb 42%,#6c748d 100%);border:2px solid #0a0c13;box-shadow:0 0 0 2px rgb(255 255 255 / .25),0 6px 12px rgb(0 0 0 / .65)}
.mk-mini[data-m=capraz] u{clip-path:polygon(0 0,100% 0,100% 55%,0 100%)}
.mk-mini[data-m=merkez]::after{left:calc(38% - 2px)}.mk-mini[data-m=merkez] s{left:30%}.mk-mini[data-m=merkez] s+s{left:36%}
.mk-mini[data-m=poster] u{height:100%;opacity:.72}
.mk-mini[data-m=sag]::after{left:auto;right:10%}
.mk-mini[data-m=dalga] u{border-radius:0 0 60% 40%/0 0 45% 25%}
.mk-info{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;padding:12px 13px 14px}
.mk-info b{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:1;font-size:14.5px;font-weight:700;line-height:1.25;letter-spacing:-.01em;color:#fff}
.mk-info p{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;min-height:2.8em;margin:5px 0 12px;font-size:11.5px;line-height:1.4;color:rgb(245 245 247 / .56)}
.mk-state{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-top:auto;font-size:10.5px;font-weight:700;letter-spacing:.02em;color:rgb(245 245 247 / .58)}
.mk-state .mk-dot{flex:none;width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
.mk-state.ok{color:#67e8b0}
.mk-state.use{color:#ff8f96}
.mk-state>.mk-req{flex:1 1 100%;line-height:1.35;font-weight:600;letter-spacing:0;color:rgb(245 245 247 / .62)}
.mk-state>.mk-req::before{content:"Kilitli · ";color:rgb(245 245 247 / .40);font-weight:700}
.mk-state .mk-prog{display:flex;align-items:center;gap:8px;flex:1 1 100%}
.mk-state em{margin-left:auto;font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:0;color:#fff}
.mk-bar{display:block;flex:1;height:4px;overflow:hidden;border-radius:99px;background:rgb(255 255 255 / .10);box-shadow:inset 0 1px 2px rgb(0 0 0 / .55)}
.mk-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#ff3340,#ff8b93);box-shadow:0 0 10px rgb(229 9 20 / .65)}
html body .mk .mk-info .mk-go{width:100%;min-height:44px;height:auto;margin-top:12px;padding:0 12px;border:1px solid rgb(255 255 255 / .16);border-radius:14px;background:linear-gradient(180deg,#fff,#e8e9ee);color:#0b0c11;font-size:13px;font-weight:750;letter-spacing:.01em;box-shadow:0 10px 22px -12px #000}
html body .mk .mk-info .mk-go.done{border-color:rgb(255 255 255 / .20);background:linear-gradient(180deg,#ff3340,#cf0711);color:#fff;box-shadow:0 12px 24px -12px rgb(229 9 20 / .7)}
html body .mk .mk-info .mk-go:disabled{border-color:rgb(255 255 255 / .08);background:rgb(255 255 255 / .07);color:rgb(245 245 247 / .42);box-shadow:none;cursor:default;opacity:1}
.mk-back{position:absolute;inset:0;z-index:5;display:flex;align-items:flex-end;justify-content:center;background:rgb(2 3 6 / .64);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);animation:mk-fade .2s ease-out both}
.mk-sheet{position:relative;width:100%;max-width:520px;max-height:92%;overflow-x:hidden;overflow-y:auto;box-sizing:border-box;padding:46px 16px calc(env(safe-area-inset-bottom,0px) + 18px);border:1px solid rgb(255 255 255 / .14);border-bottom:0;border-radius:32px 32px 0 0;background:linear-gradient(170deg,rgb(25 29 42 / .95),rgb(9 10 16 / .97) 56%,rgb(12 13 20 / .96));-webkit-backdrop-filter:blur(30px) saturate(160%);backdrop-filter:blur(30px) saturate(160%);box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 -24px 70px -24px #000;animation:mk-up .28s var(--v-ease-out,cubic-bezier(.22,1,.36,1)) both}
.mk-sheet::before{content:"";position:absolute;left:50%;top:12px;width:38px;height:5px;margin:0;border-radius:999px;background:rgb(255 255 255 / .24);transform:translateX(-50%)}
html body .mk .mk-sheet>.mk-x{position:absolute;z-index:4;top:12px;right:14px}
.mk-stage{position:relative;overflow:hidden;box-sizing:border-box;margin:4px 0 2px;padding:7px;border:1px solid rgb(255 255 255 / .12);border-radius:24px;background:linear-gradient(165deg,rgb(255 255 255 / .08),rgb(255 255 255 / .025));box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),0 18px 40px -24px #000;pointer-events:none}
html body #vyra-profile-layer .mk .mk-stage>.vp-current.dc.pk.pk.pk{width:100%!important;max-width:none;margin:0!important;zoom:1;overflow:hidden!important;border-radius:18px!important}
html body .mk .mk-stage :is(.pk-pen,.pk-plus){display:none!important}
.mk-detail-tag{display:block;margin:16px 2px 4px;font-size:10px;font-weight:800;letter-spacing:.2em;line-height:1.3;text-transform:uppercase;color:#ff8a90}
.mk-sheet h3{margin:0 2px 5px;font-family:var(--v-font-sans,-apple-system,BlinkMacSystemFont,system-ui,sans-serif);font-size:23px;font-weight:800;line-height:1.16;letter-spacing:-.025em;color:#fff}
.mk-sheet>p{margin:0 2px 14px;font-size:13px;line-height:1.5;color:rgb(245 245 247 / .62)}
.mk-sheet>.mk-state{margin-top:0;padding:11px 12px;border:1px solid rgb(255 255 255 / .08);border-radius:14px;background:rgb(255 255 255 / .035);font-size:12px}
.mk-acts{display:flex;gap:10px;margin-top:14px}
html body .mk .mk-acts .mk-btn{flex:1;min-height:52px;height:auto;padding:0 16px;border:1px solid rgb(255 255 255 / .18);border-radius:16px;background:linear-gradient(180deg,#ff3340,#d40712);color:#fff;font-size:14px;font-weight:750;letter-spacing:.01em;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 14px 28px -14px rgb(229 9 20 / .75)}
html body .mk .mk-acts .mk-btn.alt{border-color:rgb(255 255 255 / .14);background:linear-gradient(180deg,rgb(255 255 255 / .14),rgb(255 255 255 / .06));color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),0 12px 24px -16px #000;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
html body .mk .mk-acts .mk-btn:disabled{border-color:rgb(255 255 255 / .08);background:rgb(255 255 255 / .07);color:rgb(245 245 247 / .42);box-shadow:none;cursor:default;opacity:1}
.mk-ed{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:260px;padding:32px 20px;box-sizing:border-box;border:1px solid rgb(233 196 106 / .32);border-radius:28px;background:linear-gradient(165deg,rgb(24 20 13 / .82),rgb(7 8 12 / .94));text-align:center;box-shadow:inset 0 1px 0 rgb(255 244 200 / .22),0 28px 60px -30px #000,0 0 0 1px rgb(233 196 106 / .08)}
.mk-ed>i{position:absolute;inset:0;z-index:-2;background:center 32%/cover no-repeat;opacity:0;animation:mk-slide 28s linear infinite;transform-origin:center}
.mk-ed::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(80% 70% at 50% 18%,rgb(233 196 106 / .18),transparent 62%),linear-gradient(180deg,rgb(3 4 8 / .55),rgb(4 5 9 / .82) 55%,rgb(4 5 9 / .96))}
.mk-ed::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 90px rgb(0 0 0 / .55)}
.mk-ed>small{display:inline-flex;align-items:center;gap:9px;font-size:10px;font-weight:800;letter-spacing:.28em;line-height:1.2;color:#f6dc97}
.mk-ed>small::before,.mk-ed>small::after{content:"✦";font-size:10px;opacity:.8}
.mk-ed h2{margin:9px 0;padding:0 4px;font:800 clamp(38px,13vw,76px)/.94 "Cinzel",Georgia,serif;letter-spacing:.01em;text-transform:uppercase;text-shadow:none;background:linear-gradient(100deg,#c9962f 18%,#fff6cf 38%,#e9c46a 54%,#fff6cf 70%,#c9962f 86%) 0 0/260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 16px rgb(0 0 0 / .65));animation:mk-shine 5.5s linear infinite,mk-float 4.5s ease-in-out infinite}
.mk-ed p{max-width:34ch;font-size:13px;line-height:1.5;color:rgb(245 245 247 / .72)}
.mk-ed .mk-done{margin-top:16px;padding:7px 13px;border:1px solid rgb(233 196 106 / .32);border-radius:999px;background:rgb(8 8 10 / .55);color:#f6dc97;font-size:11px;font-weight:700;letter-spacing:.02em;box-shadow:inset 0 1px 0 rgb(255 240 190 / .14)}
html body .mk .mk-missions{grid-template-columns:minmax(0,1fr)}
.mk-missions .mk-card{contain-intrinsic-size:auto 360px}
.mk-missions .mk-art{aspect-ratio:2/1}
.mk-missions .mk-art>.mk-fill{inset:8px;border-radius:14px}
@keyframes mk-fade{from{opacity:0}to{opacity:1}}
@keyframes mk-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
@keyframes mk-slide{0%{opacity:0;transform:scale(1)}3.5%,14%{opacity:1}18%,100%{opacity:0;transform:scale(1.14)}}
@keyframes mk-shine{to{background-position:-260% 0}}
@keyframes mk-float{50%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.mk-ed>i,.mk-ed h2,.mk-back,.mk-sheet{animation:none}.mk-ed>i:first-child{opacity:1}.mk-hero>.bn{transition:none}}
@media (min-width:700px){
 .mk-top{padding:calc(env(safe-area-inset-top,0px) + 18px) 22px 14px}
 .mk-chips{margin-top:14px}
 .mk-wrap{padding:20px 22px calc(env(safe-area-inset-bottom,0px) + 52px)}
 .mk-title{font-size:27px}
 .mk-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
 .mk-hero{min-height:300px;padding:28px 28px 26px;border-radius:34px}
 .mk-hero h2{font-size:52px}
 .mk-hero p{font-size:15px}
 .mk-hero-tag{font-size:10px}
 .mk-info{padding:16px 17px 18px}
 .mk-info b{font-size:16px}
 .mk-info p{font-size:12.5px}
 .mk-label{margin-top:34px;font-size:12px}
 .mk-ed{min-height:330px;border-radius:34px}
 .mk-ed p{font-size:15px}
 .mk-back{align-items:center}
 .mk-sheet{border-bottom:1px solid rgb(255 255 255 / .14);border-radius:32px;padding:46px 24px 24px}
 .mk-sheet h3{font-size:28px}
 .mk-sheet>p{font-size:14px}
 .mk-stage{padding:9px;border-radius:28px}
 html body #vyra-profile-layer .mk .mk-stage>.vp-current.dc.pk.pk.pk{border-radius:21px!important}
}
@media (min-width:1000px){
 .mk-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
 html body .mk .mk-missions{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
 .mk-ed{min-height:340px}
}
`}));

document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body :is(#vyra-profile-layer,.dc-full) .pk.pk.pk .pk-plan{display:inline-flex!important;align-items:center;gap:1.3cqw;width:max-content;top:35.6cqw;padding:.5cqw 2.4cqw;border:1px solid #ffffff26;border-radius:99px;background:#ffffff14;color:#e8e8ee!important;font:600 3cqw/4.2cqw -apple-system,system-ui!important;letter-spacing:.02em!important}
html body .pk.pk.pk .pk-plan::before{content:'✦';font-size:2.8cqw}
html body :is(#vyra-profile-layer,.dc-full) .pk.pk.pk[data-plan=sinirsiz] .pk-plan{border-color:#e9c46a66;background:linear-gradient(100deg,#e9c46a33,#e9c46a0d);color:#f6dc97!important}
html body .pk.pk.pk[data-plan=sinirsiz] .pk-plan::before{content:'∞';font-size:4.2cqw}
html body .pk.pk.pk .dc-stats{top:44cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk.pk{overflow:visible!important}
html body .vp-current.pk.pk>.pk-glow{display:block;position:absolute!important;z-index:0!important;left:0;right:0;top:22cqw;height:62cqw;overflow:hidden;pointer-events:none;filter:blur(9cqw) saturate(1.6);opacity:.42;-webkit-mask-image:linear-gradient(#0000,#000 30%,#000 50%,#0000);mask-image:linear-gradient(#0000,#000 30%,#000 50%,#0000)}
.pk-glow svg{display:block;width:100%;height:100%}
html body .vp-current.pk.pk>.bn{height:54cqw;-webkit-mask-image:linear-gradient(#000 35%,#000c 62%,#0000);mask-image:linear-gradient(#000 35%,#000c 62%,#0000)}
html body #vyra-profile-card>:not(.vp-current):not(.vp-head){position:relative;z-index:1}
html body .pk.pk.pk .pk-av>.pk-plus{left:21.6cqw;top:21.4cqw;width:5.8cqw;height:5.8cqw;background:#1b1b1f;border:.5cqw solid #000}
html body .pk.pk.pk .pk-plus::before,html body .pk.pk.pk .pk-plus::after{width:2.5cqw;height:.35cqw;background:#d8d8de}`}));
/* Profil kartı düzenleri: Çapraz, Merkez, Poster, Sağ Köşe, Dalga */
document.head.append(Object.assign(document.createElement('style'),{textContent:`
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=merkez] .pk-av{left:50%;transform:translateX(-50%);top:5.5cqw;width:26cqw;height:26cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=merkez] .pk-av>.pk-plus{left:19.2cqw;top:19cqw;width:5.6cqw;height:5.6cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=merkez] .pk-name{left:0;right:0;top:33.5cqw;width:auto;padding:0 5cqw;justify-content:center;text-align:center}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=merkez] .pk-plan{left:50%;transform:translateX(-50%);top:42.5cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=merkez] .dc-stats{left:50%;transform:translateX(-50%);top:49.2cqw;width:58cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag]>.bn{clip-path:polygon(0 0,100% 0,100% 80%,0 100%)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag] .pk-av{left:auto;right:4.5cqw;top:5cqw;width:22cqw;height:22cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag] .pk-av>.pk-plus{left:15.8cqw;top:15.6cqw;width:5.2cqw;height:5.2cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag] .pk-name{top:32.5cqw;width:60cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag] .pk-plan{top:41.4cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=sag] .dc-stats{top:47.4cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz]>.bn{clip-path:polygon(0 0,100% 0,100% 58%,0 100%)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz] .pk-av{left:66cqw;top:20cqw;width:28cqw;height:28cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz] .pk-av>.pk-plus{left:20.8cqw;top:20.6cqw;width:5.8cqw;height:5.8cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz] .pk-name{top:33.5cqw;width:58cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz] .pk-plan{top:42.4cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=capraz] .dc-stats{top:48.2cqw;width:56cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster]>.bn{inset:0;height:100%;border-radius:0;-webkit-mask-image:linear-gradient(#000 30%,#000b 62%,#000 92%);mask-image:linear-gradient(#000 30%,#000b 62%,#000 92%)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster]>.dc-body{background:linear-gradient(180deg,transparent 38%,#000000a6 66%,#000000e6 100%);border-radius:0}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster] .pk-av{left:auto;right:4.5cqw;top:29cqw;width:22cqw;height:22cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster] .pk-av>.pk-plus{left:15.8cqw;top:15.6cqw;width:5.2cqw;height:5.2cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster] .pk-name{top:31.5cqw;width:62cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster] .pk-plan{top:40.2cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=poster] .dc-stats{top:46.2cqw;width:56cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga]>.bn{inset:0 0 auto;height:40cqw;border-radius:0 0 55% 45%/0 0 22cqw 14cqw;-webkit-mask-image:linear-gradient(#000 55%,#000b 84%,#0000);mask-image:linear-gradient(#000 55%,#000b 84%,#0000)}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga] .pk-av{left:50%;transform:translateX(-50%);top:9cqw;width:25cqw;height:25cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga] .pk-av>.pk-plus{left:18.4cqw;top:18.2cqw;width:5.4cqw;height:5.4cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga] .pk-name{left:0;right:0;top:35.5cqw;width:auto;padding:0 5cqw;justify-content:center;text-align:center}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga] .pk-plan{left:50%;transform:translateX(-50%);top:44cqw}
html body :is(#vyra-profile-layer,.dc-full) .vp-current.dc.pk.pk[data-lay=dalga] .dc-stats{left:50%;transform:translateX(-50%);top:50cqw;width:58cqw}`}));
