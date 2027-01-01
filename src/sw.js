import {PrecacheController,PrecacheRoute} from 'workbox-precaching';
import {registerRoute} from 'workbox-routing';

// A worker serves one complete release. Fresh HTML must not reference assets
// absent from the installed worker when a deployment or connection changes.
function precacheAndRoute(manifest){
const revision=manifest.find(entry=>entry.url==='index.html')?.revision;
const cacheName='animetrack-shell-'+revision;
const precache=new PrecacheController({cacheName});
precache.precache(manifest);
registerRoute(
  ({request,url})=>request.mode==='navigate' && url.origin===self.location.origin && ['/', '/index.html'].includes(url.pathname),
  precache.createHandlerBoundToURL('/index.html')
);
registerRoute(new PrecacheRoute(precache,{ignoreURLParametersMatching:[/^utm_/,/^fbclid$/]}));

return cacheName;
}
const cacheName=precacheAndRoute(self.__WB_MANIFEST);

// Public catalogue artwork only. Let the browser reuse its HTTP cache on
// normal visits, without storing opaque responses or signed links in the app.
registerRoute(
  ({request,url})=>request.destination==='image' && request.cache==='default' &&
    url.protocol==='https:' && !url.search && !url.port &&
    /^(?:s4\.anilist\.co\/file\/anilistcdn\/media\/manga\/cover\/|uploads\.mangadex\.org\/covers\/|temp\.compsci88\.com\/cover\/|cdn\.myanimelist\.net\/images\/manga\/)/.test(url.hostname+url.pathname),
  ({request})=>fetch(request,{cache:'force-cache'})
);

// Keep public hashed assets for older open tabs after another tab updates.
registerRoute(
  ({request,url})=>url.origin===self.location.origin && ['script','style'].includes(request.destination) && /^\/assets\/[^/]+\.[\w-]+\.(?:js|css)$/.test(url.pathname),
  async ({request,url})=>{
    // Only the optional build modules can be recovered from a retry URL.
    // Preserve the original request headers for responses with Vary: Origin.
    const recovered=!url.search&&/^\/assets\/(reading|news)\.[\w-]+\.js$/.test(url.pathname);
    for(const name of (await caches.keys()).reverse()) {
      if(!name.startsWith('animetrack-shell-')&&!name.startsWith('workbox-precache-'))continue;
      const response=await (await caches.open(name)).match(request,{ignoreSearch:recovered});
      if(response)return response;
    }
    const response=await fetch(request);
    // On-demand feature chunks become available offline after their first use.
    if(response.ok&&(!url.search||url.search==='?retry=1')){
      const cache=await caches.open(cacheName);
      try{await cache.put(request,response.clone())}catch{/* Storage pressure must not block the feature. */}
    }
    return response;
  }
);
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const previous=(await caches.keys()).filter(name=>name.startsWith('animetrack-shell-')&&name!==cacheName);
  await Promise.all(previous.slice(0,-2).map(name=>caches.delete(name)));
  await caches.delete('animetrack-navigation-v143');
  await caches.delete('animetrack-supabase-sdk');
})()));

self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});

/* Visible Web Push only: Safari does not allow silent push notifications. */
self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?.json()||{}}catch{data={}}
  const title=String(data.title||'AnimeTrack').slice(0,100);
  const body=String(data.body||'Ke një përditësim anime.').slice(0,180);
  const tag=String(data.tag||'animetrack').slice(0,180);
  const url=typeof data.url==='string'&&data.url.startsWith('/')&&!data.url.startsWith('//')?data.url:'/';
  event.waitUntil(self.registration.showNotification(title,{
    body,tag,icon:'/icon-192.png',badge:'/icon-192.png',data:{url},renotify:false
  }));
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const path=event.notification.data?.url||'/';
  const target=new URL(path,self.location.origin);
  if(target.origin!==self.location.origin)return;
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
    const match=windows.find(x=>new URL(x.url).origin===target.origin);
    if(match){
      await match.focus();
      if('navigate' in match)await match.navigate(target.href);
      return;
    }
    await self.clients.openWindow(target.href);
  }));
});
