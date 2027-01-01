"use strict";

function applySize(w,h,scene=null) {
  if(soloMode&&scene?.sceneRef?.startsWith("AS"))return false;
  if(board.terrainLocked&&(scene||board.pieces.some(p=>p.kind==="terrain")))return false;
  const next=structuredClone(board);
  if(scene?.cost&&soloMode)return false;
  if(scene){
    next.pieces=next.pieces.filter(p=>p.kind!=="terrain"&&!next.cost?.ids.includes(p.id));
    delete next.cost;
  }
  if((w!==board.w||h!==board.h)&&!geometry.resize(next,w,h)){
    notify("Una brigada no cabe en esa mesa. Acerca las tropas o desagrúpalas antes de cambiar el tamaño.");
    return false;
  }
  next.w=w;next.h=h;
  if(scene){
    next.pieces.push(...scene.pieces.map(p=>({...p,id:uid()})));
    if(scene.cost){
      const markers=scene.cost.positions.map((pos,i)=>mkPiece({...pos,id:uid(),kind:"marker",token:"Objetivo",label:"⚑ "+(i+1),side:"n",reward:0}));
      next.cost={small:scene.cost.small,ids:markers.map(p=>p.id),history:[]};
      next.pieces.push(...markers);
    }
    if(next.pieces.length>1000){notify("La mesa admite hasta 1000 piezas.");return false}
    if(scene.alliedLayout){next.players=4;next.alliedLayout=scene.alliedLayout}
    else delete next.alliedLayout;
    if(scene.sceneRef)next.sceneRef=scene.sceneRef;
    else delete next.sceneRef;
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
  if(scene&&!backupTable())return false;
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
function legendaryChallenge(scene){
  if(!scene?.sceneRef?.startsWith("LF")||!SCENARIOS.includes(scene)||soloMode||online?.active)return null;
  return CHALLENGES.find(c=>c.id===scene.sceneRef.toLowerCase());
}
$("scene-battle").onclick=()=>{
  const scene=sceneChoice,ch=legendaryChallenge(scene);
  if(!ch||board.terrainLocked)return;
  if(!confirm(tr("¿Empezar una partida nueva con ambos ejércitos? Se reemplazará la mesa actual, incluidas las tropas y las tiradas.")))return;
  const next={id:null,nombre:tr(scene.nombre),w:scene.w,h:scene.h,sceneRef:scene.sceneRef,sceneName:scene.nombre,
    sceneNotes:scene.notes,landscape:scene.landscape,showGrid:scene.showGrid,pieces:structuredClone(scene.pieces),
    fallen:[],rolls:[],turn:battle.firstTurn(ch.empieza),terms:{limit:ch.rondas}};
  for(const [side,army] of [["a",ch.tu],["b",ch.rival]]){
    const list=fixedList(army.ejercito,army.unidades,ch.puntos);
    const units=solo.arrange(solo.armyUnits(rules,list,miniatures.key),ch.rival.nivel);
    const placed=solo.place(next,units,side,{make:mkPiece,id:uid,tight:true});
    if(!placed)return notify("No hay espacio en esa mitad de la mesa. Amplía la mesa o reduce la lista.");
    next.pieces.push(...solo.settle(next,placed));
  }
  battle.freezeBreak(next);
  if(!backupTable())return;
  journal?.pause();
  if(!store.set("wm-board-current",next))return;
  $("scenes-dialog").close();
  loadBoard(next);
};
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
    '<defs><clipPath id="scene-bounds"><rect width="'+w+'" height="'+h+'"/></clipPath></defs><g clip-path="url(#scene-bounds)">'+
    landscapeSvg(scene,"sample")+gridSvg(scene)+
    zonesSvg(scene)+(scene.cost?.positions.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="5" stroke="#ffe597" fill="#3c3028"/>').join("")||"")+
    [...pieces].sort((a,b)=>layer(a)-layer(b)).map(p=>'<g transform="translate('+p.x+' '+p.y+') rotate('+p.rot+')">'+
      shapeSvg(p,p.w,p.h,terrainFill(p),"sample")+'</g>').join("")+"</g>";
  $("scene-title").textContent=scenarioText(scene.nombre,"nombre")+" · "+w+" × "+h+" cm";
  $("scene-notes").textContent=scenarioText(scene.notes,"notes")||pieces.length+tr(" elementos de escenografía");
  const hostOnly=online?.active&&!online.host&&((scene.landscape||"pradera")!==(board.landscape||"pradera")||
    (scene.groundColor||null)!==(board.groundColor||null));
  $("scene-impact").textContent=hostOnly?tr("Pide al anfitrión que aplique el escenario para cambiar el paisaje."):board.terrainLocked?
    tr("Desbloquea la escenografía en Mesa para poder sustituirla."):
    scene.sceneRef?tr("Mapa editable. Conservas tus tropas. Ajusta el despliegue y resuelve las reglas especiales a mano.")+
      (board.setup?tr(" La guía activa sustituye las zonas del mapa."):""):
    tr("Se sustituirán el terreno y el tamaño de la mesa. Las tropas se adaptarán al espacio. Se conservan el turno y las tiradas.");
  const unsupported=soloMode&&scene.sceneRef?.startsWith("AS");
  if(unsupported)$("scene-impact").textContent=english?"Open sieges in Board.":tr("Abre los asedios en Pizarra.");
  $("scene-apply").disabled=!!(scene.cost&&(soloMode||online?.active&&!online.host))||!!board.terrainLocked||!!hostOnly||!!unsupported;
  $("scene-battle").hidden=!legendaryChallenge(scene);
  $("scene-battle").disabled=!!board.terrainLocked;
}
const collection=scene=>scene.sceneRef?.startsWith("LF")?"legend":scene.sceneRef?.startsWith("AS")?"siege":scene.sceneRef?"wm":"original";
function sceneGroup(group,initial=null){
  const list=SCENARIOS.filter(scene=>collection(scene)===group);
  for(const name of ["original","wm","siege","legend"])$("scene-"+name).setAttribute("aria-pressed",group===name);
  $("scene-list").replaceChildren(...list.map((scene,i)=>{
    const b=document.createElement("button");
    b.textContent=scenarioText(scene.nombre,"nombre");b.onclick=()=>scenePreview(scene,i);
    return b;
  }));
  const i=Math.max(0,list.findIndex(scene=>scene.sceneRef?scene.sceneRef===initial?.sceneRef:scene.nombre===initial?.sceneName));
  scenePreview(list[i],i);
}
$("scene-original").onclick=()=>sceneGroup("original");
$("scene-wm").onclick=()=>sceneGroup("wm");
$("scene-siege").onclick=()=>sceneGroup("siege");
$("scene-legend").onclick=()=>sceneGroup("legend");
$("scenes-open").onclick=()=>{
  $("scene-siege").hidden=soloMode;
  $("cost-option").hidden=soloMode||!!(online?.active&&(!online.host||online.secret));
  sceneGroup(collection(board),board);
  $("scene-name").value=board.sceneName||board.nombre||tr("Mi escenario");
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
  if(board.pieces.length&&!confirm(tr("¿Sustituir la escenografía actual y ajustar la mesa? Se perderá el historial de movimientos reversibles.")))return;
  applySize(sceneChoice.w,sceneChoice.h,sceneChoice);
};
$("scene-export").onclick=()=>{
  try{
    const name=$("scene-name").value.trim()||tr("Mi escenario");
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
  sceneChoice=null;$("scene-apply").disabled=true;
  $("scene-battle").hidden=true;
  $("scene-title").textContent=tr("Leyendo escenario…");
  try{
    if(file.size>archive.maxBytes)throw new Error();
    const scene=archive.readScene(JSON.parse(await file.text()));
    scenePreview(scene);
    $("scene-title").scrollIntoView({block:"nearest"});
  }catch{
    $("scene-title").textContent=tr("Archivo no válido");
    notify("Escenario no válido. Elige un JSON de escenario de hasta 2 MB.");
  }
};
