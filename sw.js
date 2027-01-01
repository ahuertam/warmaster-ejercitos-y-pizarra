// recursos: 696111b1084d7f0b
const prefix="warmaster-"+self.registration.scope+"-";
const version=prefix+"2.26-152";
const assets=["index.html","css/styles.css","css/hud.css","css/atlas.css","css/missions.css","js/data.js","js/items.js","js/help.js","js/siege-data.js","js/siege.js","js/siege-ui.js","js/rules.js","js/icons.js","js/geometry.js","js/formation.js","js/deployment.js","js/setup.js","js/bestiary.js","js/miniatures.js","js/art.js",
  "js/pt.js","js/i18n.js","js/app.js","js/session.js","js/illustrated.js","js/atlas.js","js/atlas-ui.js","js/report.js","js/scenery.js","js/terrain.js","js/actions.js","js/solo.js","js/challenges.js","js/solo-ui.js","js/missions.js","js/mission-text.js","js/mission-ui.js","js/coach.js","js/table-extras.js","js/watch.js","js/hud.js","js/facing.js","js/solo-worker.js","js/battle.js","js/assist.js","js/spells.js","js/archive.js","js/match.js","js/armies.js","js/shooting.js","js/tools.js","js/brigades.js","js/scenarios.js","js/scenes.js","js/online.js","js/install.js","js/tutorial.js","assets/crest.svg","assets/campana.jpg",
  "assets/icon-192.png","assets/icon-512.png","manifest.webmanifest"];
self.addEventListener("install",event=>{
  // La versión nueva entra en cuanto está descargada, sin esperar a cerrar todas las pestañas
  // (en una app instalada en el móvil eso casi nunca ocurre); la página se recarga sola.
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()));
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
  const path=req.url.slice(self.registration.scope.length).split(/[?#]/)[0]||"index.html";
  if(["assets/fortis.mp3","assets/fortis-v2.mp3"].includes(path))return event.respondWith(musicResponse(req));
  if(assets.includes(path))event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(path))||fetch(req)));
});

// Guardar cada pista únicamente cuando el jugador la pide. Los reproductores
// pueden solicitar solo una parte del MP3 al iniciar o reanudar la música.
async function musicResponse(request){
  const cache=await caches.open(version);
  let response=await cache.match(request.url);
  if(!response){
    response=await fetch(request.url);
    if(response.status!==200)return response;
    try{await cache.put(request.url,response.clone())}catch{}
  }
  const range=request.headers.get("Range")?.match(/^bytes=(\d+)-(\d*)$/);
  if(!range)return response;
  const bytes=await response.blob();
  const start=Number(range[1]),end=range[2]?Math.min(+range[2],bytes.size-1):bytes.size-1;
  if(start>end)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.size}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    "Content-Type":"audio/mpeg","Accept-Ranges":"bytes","Content-Length":String(end-start+1),
    "Content-Range":"bytes "+start+"-"+end+"/"+bytes.size
  }});
}
