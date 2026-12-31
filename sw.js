// The production build replaces this version with a content fingerprint.
const CACHE='ironlog-shell-179833fbd9a1f07c';
const PUBLIC_ASSETS=[
  '/manifest.webmanifest','/icon.svg','/icon-180.png','/icon-192.png','/icon-512.png',
  '/assets/branding/ring-button.png','/assets/branding/dumbbell-loader.png',
  '/assets/branding/gym-floor-texture.png','/assets/branding/secondary-texture.png',
  '/assets/branding/equipment-detail.png'
];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const response=await fetch('/',{cache:'reload'});
  if(!response.ok)throw Error('Unable to cache app shell');
  const html=await response.clone().text();
  const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1]);
  await cache.put('/',response);
  await cache.addAll([...new Set([...assets,...PUBLIC_ASSETS])]);
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')void self.skipWaiting();
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('ironlog-shell-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match('/'))??fetch(event.request);})());
    return;
  }
  // Only public build assets are eligible. Workspace and API responses never enter this cache.
  if(!url.pathname.startsWith('/assets/')&&!PUBLIC_ASSETS.includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),hit=await cache.match(event.request);
    if(hit)return hit;
    const response=await fetch(event.request);
    if(response.ok)await cache.put(event.request,response.clone());
    return response;
  })());
});
