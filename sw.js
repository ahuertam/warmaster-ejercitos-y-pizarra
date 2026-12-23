const prefix="warmaster-"+self.registration.scope+"-";
const version=prefix+"2.26-11";
const assets=["index.html","css/styles.css","js/data.js","js/rules.js","js/icons.js","js/geometry.js","js/formation.js","js/deployment.js","js/setup.js","js/miniatures.js","js/art.js",
  "js/app.js","js/terrain.js","js/actions.js","js/battle.js","js/archive.js","js/match.js","js/armies.js","js/tools.js","js/brigades.js","js/scenarios.js","js/scenes.js","js/online.js","js/install.js","assets/crest.svg","assets/campana.jpg",
  "assets/icon-192.png","assets/icon-512.png","manifest.webmanifest"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:"reload"})))));
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET"||!req.url.startsWith(self.registration.scope))return;
  const path=req.url.slice(self.registration.scope.length).split("?")[0]||"index.html";
  if(assets.includes(path))event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(path))||fetch(req)));
});
