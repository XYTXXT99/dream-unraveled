const version='1.10.0',base='dream-unraveled-',cacheId=base+version;
const files=["boss.mp3","city.mp3","class.mp3","dream.woff2","OFL.txt","room1.webp","room2.webp","room3.webp","room4.webp","room5.webp","room6.webp","title.mp3","title.webp","film-paper.webp","film-reel.webp","film-souvenir.webp","film-clock.webp","film-first.webp","film-traces.webp","film-drawer.webp","film-evening.webp","film-morning.webp","film-minute.webp"].map(name=>'./assets/'+name+'?v='+version);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 let c=await caches.open(cacheId);await c.addAll(['./','./index.html','./dream.webmanifest','./icon.png',...files].map(path=>new Request(path,{cache:'reload'})));await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(let k of await caches.keys())if(k.startsWith(base)&&k!==cacheId)await caches.delete(k);await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 let url=new URL(e.request.url);
 if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
 let c=await caches.open(cacheId);
 if(e.request.mode==='navigate'){
  try{
   const page=await fetch(e.request,{cache:'no-cache'});
   if(page.ok&&page.headers.get('content-type')?.includes('text/html')){
    await c.put(e.request,page.clone()).catch(()=>{});
    return page
   }
  }catch{}
 }
 let cached=await c.match(e.request,{ignoreSearch:e.request.mode==='navigate'});
 if(cached){
 let range=e.request.headers.get('range');
 if(range&&/^bytes=\d+-\d*$/.test(range)){
 let [s,end]=range.slice(6).split('-'),all=await cached.arrayBuffer(),start=Number(s),last=end?Math.min(+end,all.byteLength-1):all.byteLength-1;
 if(start>last)return new Response(null,{status:416});
 return new Response(all.slice(start,last+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+last+'/'+all.byteLength,'Content-Length':String(last-start+1),'Accept-Ranges':'bytes'}})
 }
 return cached
 }
 return fetch(e.request)
 })())
});
