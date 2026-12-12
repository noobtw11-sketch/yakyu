// 熱血棒球：離線用的 Service Worker。第一次開啟時把整個遊戲存到裝置上，之後沒網路也能玩。
// 遊戲更新時，把下面的版本號改掉，玩家下次連上網路就會拿到新版。
const VER='v1.1-20261212';
const CORE='core-'+VER, FONTS='fonts-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CORE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  // Google 字型：第一次有網路時存起來，之後離線也能用同樣的字型
  if(url.host==='fonts.googleapis.com'||url.host==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONTS).then(c=>c.match(req).then(hit=>hit||fetch(req).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone());return res;}).catch(()=>new Response('',{status:503})))));
    return;
  }
  if(url.origin!==location.origin)return;
  // 遊戲本體：先用存在裝置上的版本（離線也能開），有網路時在背景更新
  e.respondWith(caches.open(CORE).then(c=>c.match(req,{ignoreSearch:true}).then(hit=>{
    const net=fetch(req).then(res=>{if(res&&res.ok)c.put(req,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    return net.then(res=>res||(req.mode==='navigate'?c.match('./index.html'):new Response('',{status:504})));
  })));
});
