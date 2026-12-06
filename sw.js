// Boyle Family Hub service worker: lets the hub open and show last-known data offline.
// The page is always fetched fresh when online (so HUB_BUILD updates land); the cache is only a fallback.
const SHELL='hub-shell-v2',LIBS='hub-libs-v1';
const SCOPE=new URL('./',self.location).href;
const PRECACHE=['./','manifest.json','favicon.png','icon-192.png','icon-512.png','apple-touch-icon.png','news.json','css/hub.css',...['core','tasks','calendar','daily-office','settings','workouts','input','glance','groceries-meals','smart','push','flyer','boot'].map(n=>`js/${n}.js`)];
const LIBS_PRE=['app','auth','database'].map(n=>`https://www.gstatic.com/firebasejs/10.8.0/firebase-${n}-compat.js`);
const LIB_HOSTS=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>Promise.all(PRECACHE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>caches.open(LIBS)).then(c=>Promise.all(LIBS_PRE.map(u=>c.match(u).then(h=>h||fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r))).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==LIBS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
function withTimeout(p,ms){return new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);res(r);},e=>{clearTimeout(t);rej(e);});});}
async function networkFirst(req,key,ms){
  const c=await caches.open(SHELL);
  try{const r=await withTimeout(fetch(req),ms);if(r&&r.ok)c.put(key,r.clone());return r;}
  catch(e){const hit=await c.match(key,{ignoreSearch:true});if(hit)return hit;throw e;}
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===self.location.origin){
    if(!url.href.startsWith(SCOPE)||url.pathname.includes('/remodel/')||url.search.includes('build-check'))return;
    const path=url.pathname.replace(/index\.html$/,'');
    if(req.mode==='navigate'||path===new URL(SCOPE).pathname){
      e.respondWith(networkFirst(new Request(url.href,{cache:'no-cache',credentials:'same-origin'}),SCOPE,6000));return;
    }
    // js/ and css/ are loaded as file?v=HUB_BUILD: an exact match is current, otherwise fetch it and drop older copies; any copy will do offline.
    if(/\/(js|css)\//.test(url.pathname)){e.respondWith(caches.open(SHELL).then(c=>c.match(req).then(hit=>hit||fetch(req).then(r=>{if(r&&r.ok){c.put(req,r.clone());c.keys().then(ks=>ks.forEach(k=>{const u=new URL(k.url);if(u.pathname===url.pathname&&u.href!==url.href)c.delete(k);}));}return r;}).catch(err=>c.match(req,{ignoreSearch:true}).then(h=>{if(h)return h;throw err;})))));return;}
    if(url.pathname.endsWith('/news.json')){e.respondWith(networkFirst(req,url.origin+url.pathname,8000));return;}
    e.respondWith(caches.open(SHELL).then(c=>c.match(req,{ignoreSearch:true}).then(hit=>{const net=fetch(req).then(r=>{if(r&&r.ok)c.put(req,r.clone());return r;});return hit?(net.catch(()=>{}),hit):net;})));
    return;
  }
  if(LIB_HOSTS.includes(url.hostname)){
    e.respondWith(caches.open(LIBS).then(c=>c.match(req).then(hit=>hit||fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r;}))));
  }
});
// Phone reminders: the bot (.github/push-reminders.mjs) sends data-only Firebase Cloud Messaging pushes; show them and open the hub on tap.
self.addEventListener('push',e=>{let j={};try{j=e.data?e.data.json():{};}catch(_){j={body:e.data?e.data.text():''};}const d=j.data||j.notification||j;e.waitUntil(self.registration.showNotification(d.title||'Boyle Family Hub',{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',SCOPE).href;e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>c.url.startsWith(SCOPE));return c?c.focus():self.clients.openWindow(url);}));});
