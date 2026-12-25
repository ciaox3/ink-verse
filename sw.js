const CACHE='ink-verse-v1.3';
const CORE=['./','./index.html','./texts.js','./app.js?v=1.3','./manifest.webmanifest','./icon-192.png','./icon-512.png','./kai.woff','./sans.woff','./serif.woff'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ink-verse-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put('./index.html',r.clone())}return r}).catch(()=>caches.match('./index.html')));return}
 e.respondWith(caches.match(req).then(r=>r||fetch(req)));
});
