const C="rate-v23";const F=["./","index.html","dividi.js","dividi.css","tema.css","lib/jspdf.umd.min.js","manifest.json","icon-180.png","icon-192.png","icon-512.png","font/inter-Regular.woff","font/inter-SemiBold.woff","font/inter-Bold.woff","font/inter-ExtraBold.woff","font/inter-Black.woff"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith(".ics"))return;
  e.respondWith(fetch(u.href,{cache:"no-cache",credentials:"same-origin"}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
