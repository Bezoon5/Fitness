const V='fitlife-2.9.0';
const FILES=['./','index.html','styles.css','manifest.webmanifest','fonts/instrument-sans.woff2','fonts/instrument-sans-italic.woff2','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','js/app.js','js/store.js','js/ui.js','js/brand.js','js/moves.js','js/plan.js','js/player.js','js/coach.js','js/cook.js','js/camera.js','js/film.js','js/train.js','js/kcal.js','js/macros.js','js/ocr.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^(redline|fitlife)-\d/.test(x)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(u.href,{cache:'no-cache'}).then(n=>{if(n.ok){const c=n.clone();e.waitUntil(caches.open(u.pathname.includes('/ocr/')?'ocr-1':V).then(x=>x.put(e.request,c)))}return n})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():self.clients.openWindow('./')))});
