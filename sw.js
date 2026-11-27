const prefix='studio-yuemin-'+self.registration.scope+'-';
const cacheName=prefix+'v2';
const files=['./','index.html','style.css','config.js','queue.js','app.js','manifest.webmanifest','kampus.jpg','ikon-192.png','ikon-512.png',...['biru','merah'].flatMap(c=>['potret','landskap'].map(s=>'frames/'+c+'-'+s+'.png'))];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(url.pathname.endsWith('/config.js')){
      try{const res=await fetch(e.request,{cache:'no-store'});if(res.ok){await cache.put(e.request,res.clone());return res}}catch{}
    }
    const hit=await cache.match(e.request);
    if(hit)return hit;
    try{return await fetch(e.request)}catch(error){
      if(e.request.mode==='navigate')return cache.match(new URL('index.html',self.registration.scope));
      throw error;
    }
  })());
});
