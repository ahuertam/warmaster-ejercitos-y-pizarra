"use strict";

// La selección aún sin confirmar solo existe en esta vista. La brigada se guarda en cada tropa.
let draft=[];
function captureGroup(p) {
  return [p,...battle.members(board,p).filter(q=>q!==p)].map(unit=>({p:unit,before:moves.pose(unit)}));
}

function toggleDraft(p) {
  if(!p)return renderBoard(false);
  if(!battle.eligible(p))return notify("Solo puedes seleccionar tropas de un jugador, no personajes ni piezas neutrales.");
  const others=draft.filter(t=>t!==p);
  if(others.length!==draft.length)draft=others;
  else if(draft.length===4)return notify("La brigada admite cuatro unidades como máximo.");
  else if(draft.length&&draft[0].side!==p.side)return notify("Elige tropas del mismo bando.");
  else draft.push(p);
  renderBoard(false);
}

function setLock(locked) {
  if(drag)return;
  board.terrainLocked=locked;
  if(locked){
    moves.forget(board.pieces.filter(p=>p.kind==="terrain"));
    if(tool==="route"||selPiece()?.kind==="terrain")resetSelection();
  }
  renderBoard();
  notify(locked?"Escenografía bloqueada. Puedes seguir midiendo y lanzando hechizos.":"Escenografía desbloqueada.");
}
$("terrain-lock").onclick=()=>setLock(!board.terrainLocked);
$("lock-check").onchange=e=>setLock(e.target.checked);

function renderBrigades() {
  const locked=!!board.terrainLocked;
  $("lock-check").checked=locked;
  $("terrain-lock").setAttribute("aria-pressed",locked);
  $("terrain-lock").classList.toggle("active",locked);
  $("terrain-lock").innerHTML=icon(locked?"locked":"unlocked");
  $("terrain-lock").title=tr(locked?"Desbloquear escenografía":"Bloquear escenografía");
  $("terrain-lock").setAttribute("aria-label",$("terrain-lock").title);
  $("new-terrain").disabled=$("add-terrain").disabled=locked;
  $("size-open").disabled=$("board-size").disabled=locked&&board.pieces.some(p=>p.kind==="terrain");

  const editing=tool==="brigade",p=selPiece();
  $("brigade-bar").hidden=!editing&&!p?.brigade;
  if($("brigade-bar").hidden)return;
  $("guide").hidden=true;
  const units=editing?draft:battle.members(board,p);
  const n=units.length;
  const contact=n>=2&&battle.inContact(geometry,units);
  $("brigade-title").textContent=editing?`${english?"Selection":tr("Selección")} · ${n}/4`:`${tr("Brigada")} · ${n} · ${sideName(p.side)}`;
  $("form-brigade").hidden=$("cancel-brigade").hidden=!editing;
  $("form-brigade").disabled=n<2;
  $("group-order").hidden=$("disband").hidden=editing;
  $("line-up").hidden=editing||contact;
  $("ranks-open").hidden=editing;
  $("detach").hidden=editing||n<3;
  const hint=$("brigade-hint");
  if(editing){
    hint.textContent=n?units.map(t=>pieceLabel(t)).join(" · "):tr("Toca de dos a cuatro tropas del mismo bando. Vuelve a tocar una para retirarla.");
    return;
  }
  const last=board.turn.orders.filter(o=>units.some(t=>o.units.includes(t.id))).at(-1);
  let action="Arrastra una unidad para mover el grupo.";
  if(!contact)action="Deben tocarse sin solaparse. «En línea» las coloca juntas para el despliegue.";
  else if(last&&units.every(t=>last.units.includes(t.id))){
    action=last.success?"Orden recibida. Separa a quienes carguen. Para otro movimiento, da una nueva orden.":
      "Orden fallida. Consulta el resultado en Dados antes de mover.";
  }
  hint.textContent=pieceLabel(p)+" · "+tr(action);
}
$("cancel-brigade").onclick=()=>{resetSelection();renderBoard(false)};
$("form-brigade").onclick=()=>{
  const units=draft;
  if(units.some(p=>p.brigade)&&!confirm(tr("¿Reagrupar las tropas seleccionadas y separarlas de sus brigadas anteriores?")))return;
  if(!battle.group(board,units,uid()))return;
  resetSelection();selected=units[0].id;
  renderBoard();
};
$("line-up").onclick=()=>{
  const entries=captureGroup(selPiece());
  if(!geometry.lineUp(board,entries.map(e=>e.p)))return notify("La fila no cabe en la mesa.");
  spend(entries);moves.recordGroup(entries);renderBoard();
};
$("detach").onclick=()=>{
  const p=selPiece();
  battle.detach(board,p);
  renderBoard();
  notify(pieceLabel(p)+tr(" se mueve por separado."));
};
$("disband").onclick=()=>{
  for(const p of battle.members(board,selPiece()))delete p.brigade;
  renderBoard();
  notify("Brigada separada. Cada unidad conserva su historial de órdenes.");
};
$("group-order").onclick=()=>openOrder(battle.members(board,selPiece()));

$("ranks-open").onclick=()=>{
  const units=battle.members(board,selPiece());
  for(const id of ["ranks-first","ranks-anchor"]){
    $(id).replaceChildren(...units.map((p,i)=>new Option((i+1)+". "+pieceLabel(p),p.id)));
    $(id).value=selected;
  }
  $("ranks-fit").checked=false;
  $("ranks-dialog").showModal();
  previewRanks();
};
function previewRanks(){
  const group=battle.members(board,selPiece());
  const anchor=group.find(p=>p.id===$("ranks-anchor").value);
  if(!anchor||group.length<2){$("ranks-dialog").close();return}
  const first=$("ranks-first").value;
  const units=[...group].sort((a,b)=>Number(b.id===first)-Number(a.id===first));
  const next=geometry.ranks(units,anchor,+$("ranks-kind").value);
  if($("ranks-fit").checked)geometry.fitGroup(board,next,next);
  const others=board.pieces.filter(p=>!group.includes(p)&&(p.kind==="terrain"||battle.eligible(p)));
  const blocked=others.filter(t=>next.some(q=>geometry.overlap(q,t))&&(t.kind==="unit"||t.impassable));
  const trips=units.map((p,i)=>geometry.travel(p,next[i]));
  const terrain=others.filter(t=>t.kind==="terrain"&&trips.some(paths=>paths.some(path=>geometry.sweeps(path,t))));
  const reason=next.some(p=>!geometry.fits(p,board,true))?tr("Fuera de la mesa"):
    !battle.inContact(geometry,next)?tr("Sin contacto o con solapamiento"):
    blocked.length?tr("Obstáculo en destino")+" · "+blocked.map(p=>pieceLabel(p)).join(", "):"";
  $("ranks-warning").textContent=reason||(terrain.length?tr("Comprueba el paso por el terreno")+" · "+terrain.map(t=>pieceLabel(t)).join(", "):"");
  $("ranks-apply").disabled=!!reason;
  $("ranks-paths").textContent=units.map((p,i)=>(i+1)+". "+pieceLabel(p)+" · "+cm(Math.max(...geometry.stride(p,next[i]).map(s=>s.cm)))+available(p,next[i])).join(" / ");
  const map=$("ranks-map");
  const points=[...units,...next].flatMap(geometry.corners);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const x=Math.min(...xs)-3,y=Math.min(...ys)-3;
  map.setAttribute("viewBox",[x,y,Math.max(...xs)-x+3,Math.max(...ys)-y+3].join(" "));
  map.innerHTML=units.map(p=>polygon(geometry.corners(p),"#92adc2")).join("")+
    [...new Set([...terrain,...blocked])].map(p=>polygon(geometry.corners(p),"#ffac72")).join("")+
    next.map((p,i)=>line(units[i],p,"#d4dfef",.15)+geometry.stands(p).map(s=>polygon(geometry.corners(s),reason?"#ff8877":"#92e2b9")).join("")+
      '<text font-size="1.8" text-anchor="middle" fill="white" x="'+p.x+'" y="'+(p.y+.6)+'">'+(i+1)+'</text>').join("");
  return reason?null:{units,next};
}
$("ranks-dialog").onchange=previewRanks;
$("ranks-apply").onclick=()=>{
  const change=previewRanks();
  if(!change)return;
  const entries=change.units.map(p=>({p,before:moves.pose(p)}));
  entries.forEach(({p},i)=>Object.assign(p,moves.pose(change.next[i]),{spent:p.spent}));
  spend(entries);moves.recordGroup(entries);
  $("ranks-dialog").close();
  renderBoard();
};
