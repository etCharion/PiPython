const prefix='bmake-pie-'+self.registration.scope+'-'
const cache=prefix+'__VERSION__'
const assets=__ASSETS__
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cache)await caches.delete(key)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(cache)
 const cached=await c.match(e.request,{ignoreSearch:true,ignoreVary:true})
 if(e.request.mode==='navigate'){
 try{return await fetch(e.request)}catch{return cached||await c.match('./',{ignoreVary:true})}
 }
 return cached||fetch(e.request)
 })())
})
