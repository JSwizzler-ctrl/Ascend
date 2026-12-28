/* Offline support. Online: always fetch the newest version. Offline: use the saved copy. */
const CACHE="ascend-shell-v4";
const FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))))});
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k.startsWith("ascend-shell-")&&k!==CACHE);
  await Promise.all(old.map(k=>caches.delete(k)));
  await self.clients.claim();
  /* version 1 could not refresh itself, so reload it once */
  if(old.includes("ascend-shell-v1"))for(const c of await self.clients.matchAll({type:"window"}))c.navigate(c.url).catch(()=>{});
})()));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE),saved=()=>cache.match(e.request,{ignoreSearch:true});
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),4000);
    try{
      const r=await fetch(e.request.url,{cache:"no-cache",signal:stop.signal});
      if(r.ok){await cache.put(e.request,r.clone());return r}
      return (await saved())||r;
    }catch(err){
      return (await saved())||(e.request.mode==="navigate"&&await cache.match("./index.html"))||Response.error();
    }finally{clearTimeout(timer)}
  })());
});
