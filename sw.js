const V='redline-1.2.0';
const FILES=['./','index.html','styles.css','manifest.webmanifest','fonts/instrument-sans.woff2','fonts/instrument-sans-italic.woff2','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','js/app.js','js/store.js','js/ui.js','js/moves.js','js/plan.js','js/player.js'];
let upgrading=false;
self.addEventListener('install',e=>e.waitUntil((upgrading=!!self.registration.active,caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('redline-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(async()=>{
  // One-off for 1.2.0: the updater in 1.0 and 1.1 could reload stale files, so refresh open pages once. Remove in the next release.
  if(upgrading)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(u.href,{cache:'no-cache'}).then(n=>{if(n.ok){const c=n.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)))}return n})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./')))});
