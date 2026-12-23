// Cambia VERSION a ogni rilascio: il telefono vede il file diverso, installa la nuova versione e l'app si ricarica da sola.
const VERSION='2.2';
const CACHE='allenamenti-v13';
const FILES=['./','index.html','widget-scriptable.js','manifest.json','icon-180.png','icon-192.png','icon-512.png','fonts/poppins-latin-900-italic.woff2','fonts/poppins-latin-800-italic.woff2','fonts/poppins-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!=='rest-info').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='version'&&e.source)e.source.postMessage({version:VERSION})});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // rete prima, saltando la cache HTTP (così arrivano subito gli aggiornamenti); cache se offline
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
// Fine recupero: il push non contiene dati, il testo lo ha lasciato l'app in 'rest-info'. iOS pretende che ogni push mostri una notifica.
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let d={};try{d=e.data.json()}catch(x){}
  if(d.event==='subscription_expiring')return self.registration.showNotification('Avvisi in scadenza',{body:'Apri Allenamenti e fai una serie, oppure prova l’avviso da Altro, per tenerli attivi.',icon:'icon-192.png',tag:'exp'});
  let i={};try{const c=await caches.open('rest-info'),r=await c.match('rest-info');if(r)i=await r.json()}catch(x){}
  return self.registration.showNotification('Recupero finito',{body:i.body||'Inizia la prossima serie',icon:'icon-192.png',tag:'rest',renotify:true});
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')))});
