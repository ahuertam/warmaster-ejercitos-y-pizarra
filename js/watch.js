"use strict";

// Esta pestaña no obtiene credenciales de jugador. El servidor solo le envía vistas confirmadas.
(()=>{
  if(!detachedTable||!location.hash.startsWith("#watch="))return;
  const params=new URLSearchParams(location.hash.slice(1)),t=tableText;
  const dialog=$("watch-dialog"),svg=$("watch-board"),status=$("watch-status"),enter=$("watch-enter"),camera=$("watch-camera");
  let socket,scale=1,scene;
  $("watch-title").textContent=t("Espectador · Solo lectura","Spectator · Read only","Espectador · Só leitura");
  $("watch-exit").textContent=t("Salir","Leave","Sair");
  enter.textContent=t("Ver partida","Watch game","Ver partida");
  dialog.showModal();
  function leave(){
    socket?.close();history.replaceState(null,"",location.href.split("#")[0]);location.reload();
  }
  dialog.oncancel=e=>{e.preventDefault();leave()};
  $("watch-exit").onclick=leave;
  function size(next){
    if(!scene)return;
    const x=(camera.scrollLeft+camera.clientWidth/2)/camera.scrollWidth,y=(camera.scrollTop+camera.clientHeight/2)/camera.scrollHeight;
    scale=Math.max(1,Math.min(6,next));
    const k=scale*Math.min(camera.clientWidth/scene.w,camera.clientHeight/scene.h);
    svg.style.width=scene.w*k+"px";svg.style.height=scene.h*k+"px";
    camera.scrollTo(x*camera.scrollWidth-camera.clientWidth/2,y*camera.scrollHeight-camera.clientHeight/2);
    $("watch-fit").textContent=Math.round(100*scale)+"%";
  }
  $("watch-minus").onclick=()=>size(scale-.5);
  $("watch-plus").onclick=()=>size(scale+.5);
  $("watch-fit").onclick=()=>size(1);
  camera.onwheel=e=>{if(e.ctrlKey||!scene)return;e.preventDefault();size(scale-Math.sign(e.deltaY)*.5)};
  let drag;
  camera.onpointerdown=e=>{
    if(e.pointerType!=="mouse")return;
    camera.setPointerCapture(e.pointerId);drag=[e.clientX+camera.scrollLeft,e.clientY+camera.scrollTop];
  };
  camera.onpointermove=e=>{if(drag)camera.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
  camera.onlostpointercapture=()=>{drag=null};
  new ResizeObserver(()=>size(scale)).observe(camera);
  let url;
  try{
    url=new URL(params.get("server"));
    if(url.username||url.password||url.search||url.hash||!(url.protocol==="wss:"||location.protocol==="http:"&&url.protocol==="ws:"))throw new Error();
    status.textContent=url.host+" · "+t("Conecta solo si conoces al anfitrión.","Only connect if you trust the host.","Liga-te apenas se confiares no anfitrião.");
  }catch{status.textContent=t("Enlace no válido","Invalid link","Ligação inválida");enter.hidden=true;return}
  enter.onclick=()=>{
    enter.hidden=true;
    const ws=socket=new WebSocket(url);
    ws.onopen=()=>ws.send(JSON.stringify({type:"watch",room:params.get("watch"),link:params.get("link")}));
    let ended=false;
    ws.onmessage=e=>{
      try{
        const m=JSON.parse(e.data);
        if(m.kind==="end"){
          ended=true;svg.replaceChildren();scene=null;
          status.textContent=t("Acceso finalizado, enlace caducado o sala llena.","Access ended, link expired or room full.","Acesso terminado, ligação expirada ou sala cheia.");return;
        }
        if(m.kind!=="view")return;
        if(m.secret){
          scene=null;svg.replaceChildren();status.textContent=tr("Despliegue secreto");return;
        }
        const b=archive.read({format:"warmaster-battle",version:1,board:m.board});
        const resize=b.w!==scene?.w||b.h!==scene?.h;
        scene=b;
        status.textContent="R"+b.turn.round+" · "+sideName(b.turn.active)+" · "+tr(battle.phases[b.turn.phase])+" · #"+Number(m.rev);
        svg.setAttribute("viewBox","0 0 "+b.w+" "+b.h);
        svg.innerHTML=terrainPatterns("table")+landscapeSvg(b,"table")+gridSvg(b)+pieceLayer(b,{clean:true});
        svg.removeAttribute("hidden");
        if(resize)size(scale);
      }catch{ws.close()}
    };
    ws.onclose=()=>{
      if(!ended){svg.replaceChildren();scene=null;status.textContent=t("Sin conexión","Disconnected","Sem ligação");enter.hidden=false}
    };
  };
})();
