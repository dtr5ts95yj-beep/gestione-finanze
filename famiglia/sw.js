const C="famiglia-v11";
const FILE=["./","index.html","base.css","manifest.json","icon-192.png","icon-512.png","../dividi.js","../dividi.css","../tema.css","../lib/jspdf.umd.min.js","../font/inter-Regular.woff","../font/inter-SemiBold.woff","../font/inter-Bold.woff","../font/inter-ExtraBold.woff","../font/inter-Black.woff"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(FILE.map(f=>c.add(f).catch(()=>{})))));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("famiglia-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith(fetch(u.href,{cache:"no-cache"}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));});
