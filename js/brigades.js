"use strict";

// La selección aún sin confirmar solo existe en esta vista. La brigada se guarda en cada tropa.
let draft=[];
function captureGroup(p) {
  return [p,...battle.members(board,p).filter(q=>q!==p)].map(unit=>({p:unit,before:moves.pose(unit)}));
}

function toggleDraft(p) {
  if(!p)return renderBoard(false);
  if(!battle.eligible(p))return notify("Solo puedes seleccionar tropas azules o rojas.");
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
  $("brigade-title").textContent=editing?`${english?"Selection":"Selección"} · ${n}/4`:`${tr("Brigada")} · ${n} · ${sideName(p.side)}`;
  $("form-brigade").hidden=$("cancel-brigade").hidden=!editing;
  $("form-brigade").disabled=n<2;
  $("group-order").hidden=$("disband").hidden=editing;
  $("line-up").hidden=editing||contact;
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
  moves.recordGroup(entries);renderBoard();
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
