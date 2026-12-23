"use strict";

function applySize(w,h,scene=null) {
  if(board.terrainLocked&&(scene||board.pieces.some(p=>p.kind==="terrain")))return false;
  const next=structuredClone(board);
  if(scene)next.pieces=next.pieces.filter(p=>p.kind!=="terrain");
  if((w!==board.w||h!==board.h)&&!geometry.resize(next,w,h)){
    notify("Una brigada no cabe en esa mesa. Acerca las tropas o desagrúpalas antes de cambiar el tamaño.");
    return false;
  }
  next.w=w;next.h=h;
  if(scene){
    next.pieces.push(...scene.pieces.map(p=>({...p,id:uid()})));
    if(next.pieces.length>1000){notify("La mesa admite hasta 1000 piezas.");return false}
    next.sceneName=scene.nombre;
    next.sceneNotes=scene.notes;
    next.showGrid=scene.showGrid??true;
    next.landscape=scene.landscape||"pradera";
    next.groundColor=scene.groundColor||null;
  }
  if(next.pieces.some(p=>p.kind==="terrain"&&!geometry.fits(p,next))){
    notify("Hay escenografía demasiado grande para esa mesa. Reduce su tamaño o cambia el giro.");
    return false;
  }
  for(const p of next.pieces)geometry.constrain(p,next);
  if(!store.set("wm-board-current",next))return false;
  board=next;
  if(scene)$("scenes-dialog").close();
  else if($("size-dialog").open)$("size-dialog").close();
  syncSize();moves.clear();resetSelection();renderBoard(false);setZoom(1);
  const troops=board.pieces.filter(battle.eligible);
  const collision=troops.some((p,i)=>troops.slice(i+1).some(q=>geometry.overlap(p,q)));
  if(collision||scene&&troops.length)notify("Revisa la posición de las tropas tras el cambio de mesa.");
  return true;
}
$("size-open").onclick=()=>{
  $("size-w").value=board.w;$("size-h").value=board.h;
  $("size-dialog").showModal();
};
$("board-size").onchange=e=>{
  const value=e.target.value;
  syncSize();
  if(value==="custom")return $("size-open").click();
  applySize(...value.split("x").map(Number));
};
$("size-form").onsubmit=e=>{
  e.preventDefault();
  applySize(+$("size-w").value,+$("size-h").value);
};

let sceneChoice;
function scenePreview(scene,index=-1) {
  sceneChoice=scene;
  const {w,h,pieces}=scene;
  for(const [i,b] of Array.from($("scene-list").children).entries()){
    b.setAttribute("aria-pressed",i===index);
    b.classList.toggle("active",i===index);
  }
  const map=$("scene-map");
  map.setAttribute("viewBox","0 0 "+w+" "+h);
  map.innerHTML=terrainPatterns("sample")+
    landscapeSvg(scene,"sample")+gridSvg(scene)+
    '<rect width="100%" height="'+deployment.depth(scene)+'" fill="#ab5946" opacity=".22"/>'+
    '<rect width="100%" height="'+deployment.depth(scene)+'" y="'+(h-deployment.depth(scene))+'" fill="#3c74aa" opacity=".22"/>'+
    [...pieces].sort((a,b)=>layer(a)-layer(b)).map(p=>'<g transform="translate('+p.x+' '+p.y+') rotate('+p.rot+')">'+
      shapeSvg(p,p.w,p.h,terrainFill(p),"sample")+'</g>').join("");
  $("scene-title").textContent=scene.nombre+" · "+w+" × "+h+" cm";
  $("scene-notes").textContent=scene.notes||pieces.length+" elementos de escenografía";
  const hostOnly=online?.active&&!online.host&&((scene.landscape||"pradera")!==(board.landscape||"pradera")||
    (scene.groundColor||null)!==(board.groundColor||null));
  $("scene-impact").textContent=hostOnly?"Pide al anfitrión que aplique el escenario para cambiar el paisaje.":board.terrainLocked?
    "Desbloquea la escenografía en Mesa para poder sustituirla.":
    "Se sustituirán el terreno y el tamaño de la mesa. Las tropas se adaptarán al espacio. Se conservan el turno y las tiradas.";
  $("scene-apply").disabled=!!board.terrainLocked||!!hostOnly;
}
$("scenes-open").onclick=()=>{
  $("scene-list").replaceChildren(...SCENARIOS.map((scene,i)=>{
    const b=document.createElement("button");
    b.textContent=scene.nombre;b.onclick=()=>scenePreview(scene,i);
    return b;
  }));
  scenePreview(SCENARIOS[0],0);
  $("scene-name").value=board.sceneName||board.nombre||"Mi escenario";
  $("scenes-dialog").showModal();
  $("scenes-dialog").scrollTop=0;
};
$("scene-save-btn").onclick=()=>{
  $("scene-name").focus();
  $("scene-name").select();
  $("scene-export").scrollIntoView({block:"end"});
};
$("scene-apply").onclick=()=>{
  if(board.terrainLocked||!sceneChoice)return;
  if(board.pieces.length&&!confirm("¿Sustituir la escenografía actual y ajustar la mesa? Se perderá el historial de movimientos reversibles."))return;
  applySize(sceneChoice.w,sceneChoice.h,sceneChoice);
};
$("scene-export").onclick=()=>{
  try{
    const name=$("scene-name").value.trim()||"Mi escenario";
    const scene=archive.scenario(board,name,board.sceneNotes);
    const blob=new Blob([JSON.stringify(scene,null,2)],{type:"application/json"});
    if(blob.size>archive.maxBytes)throw new Error();
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=name+".escenario.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch{notify("No se pudo exportar el escenario. Comprueba el tamaño y los datos del terreno.")}
};
$("scene-import-btn").onclick=()=>$("scene-import").click();
$("scene-import").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";
  if(!file)return;
  try{
    if(file.size>archive.maxBytes)throw new Error();
    const scene=archive.readScene(JSON.parse(await file.text()));
    scenePreview(scene);
    $("scene-title").scrollIntoView({block:"nearest"});
  }catch{
    sceneChoice=null;$("scene-apply").disabled=true;
    notify("Escenario no válido. Elige un JSON de escenario de hasta 2 MB.");
  }
};
