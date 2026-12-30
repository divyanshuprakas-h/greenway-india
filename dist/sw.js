// Cache only the versioned application shell, never cases or API replies.
const cacheName='greenway-practice-v1-fe95239b7eef'
const shell=['./','./manifest.webmanifest','./assets/192.png','./assets/512.png']
const paths=new Set(shell.map(s=>new URL(s,self.registration.scope).href))
self.addEventListener('install', e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell))))
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>
 Promise.all(keys.filter(k=>k.startsWith('greenway-practice-')&&k!==cacheName).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!paths.has(e.request.url))return
 e.respondWith(fetch(e.request).catch(async()=> (await caches.open(cacheName)).match(e.request)))
})
