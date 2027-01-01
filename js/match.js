"use strict";

const moves=battle.movements();
const sideName=side=>tr(battle.names[side]||"Neutral");
// Nombre de un equipo: «Azul», o «Azul + Verde» cuando juega su aliado.
const teamName=side=>typeof playerSides==="function"?playerSides().filter(s=>battle.team(s)===side).map(sideName).join(" + ")||sideName(side):sideName(side);
const numeric=(id,low,high)=>Math.max(low,Math.min(high,Math.trunc(+$(id).value)||0));
const opponent=side=>side==="a"?"b":"a";
const scoringUnit=p=>p?.kind==="unit" && battle.players.includes(p.side);

function initMatch(startup=false) {
  moves.clear();
  board.turn??=battle.firstTurn();
  board.fallen??=[];
  board.rolls??=store.get("wm-dice",[]).slice(0,50);
  for(const p of board.pieces){
    if(p.kind==="terrain"&&p.label==="Unidad")p.label=p.terrain;
    if(p.kind!=="unit")continue;
    p.initial??=p.stands||3;
    if(p.character && !["General","Héroe","Hechicero"].includes(p.tipo))p.tipo="Héroe";
  }
  hideRoll();
  // El historial de disparos necesita las etiquetas y las distancias de session.js y tools.js.
  if(!startup)renderDice();
}
function resetMatch(starter="a") {
  moves.clear();
  for(const p of [...board.pieces,...board.fallen,...(board.reserves||[])]){delete p.road;delete p.offRoad;delete p.stream;delete p.maneuver;delete p.spent}
  for(const n of board.notes||[])if(n.due!==null)n.due=Math.max(1,n.due-board.turn.passed*battle.phases.length);
  board.turn=battle.firstTurn(starter);
  if(board.cost)board.cost.history=[];
  delete board.checkpoint;
  if(board.terms)delete board.terms.concede;
}
// Giros, reformas y maniobras asistidas consumen el mismo saldo que el arrastre.
// Se mide la peana que más se desplaza. Solo cuentan las unidades con orden este turno.
function spend(entries){
  for(const {p,before} of entries){
    if(p.spent===undefined||!battle.eligible(p))continue;
    if(p.road||p.formation!==before.formation&&before.formation){delete p.road;p.offRoad=true}
    p.spent+=Math.max(0,...geometry.stride({...p,...before},p).map(s=>s.cm));
  }
}
// Calcular sobre copias evita gastar movimiento o publicar un giro provisional.
function rotationPlan(p,angle){
  const entries=captureGroup(p);
  const copies=entries.map(e=>({...e.p}));
  if(copies.length>1){
    if(!geometry.rotateGroup(board,copies,angle-p.rot))return null;
  }else{
    copies[0].rot=angle%360;
    if(p.kind==="terrain"&&!geometry.fits(copies[0],board))return null;
    geometry.constrain(copies[0],board);
  }
  return {entries,copies};
}
function turnPiece(p,angle) {
  const plan=rotationPlan(p,angle);
  if(!plan){
    renderPiecePanel();
    return notify(p.kind==="terrain"?"El terreno no cabe con ese giro.":"La brigada no cabe con ese giro.");
  }
  const {entries,copies}=plan;
  copies.forEach(({x,y,rot},i)=>Object.assign(entries[i].p,{x,y,rot}));
  spend(entries);
  moves.recordGroup(entries);
  renderBoard();
}
function undo(redo=false) {
  if(drag)return;
  const piece=moves.apply(board,redo);
  if(piece&&!online?.active&&!redo)journal?.undo();
  if(piece&&online?.active)online.reason=redo?"redo":"undo";
  if(piece){
    resetSelection();
    selected=piece.id;
    openPanel("piece",false);
  }
  renderBoard();
}
$("undo").onclick=()=>undo();
$("redo").onclick=()=>undo(true);
document.addEventListener("keydown",ev=>{
  if($("view-board").hidden||document.querySelector("dialog[open]")||ev.target.matches("input,textarea,select"))return;
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){
    ev.preventDefault();undo(ev.shiftKey);
  }
});

const phaseOptions=[...battle.steps,...battle.phases.slice(1)];
const phaseKeys=["0","home","orders","characters","1","2"];
$("phase").replaceChildren(...phaseOptions.map((name,i)=>new Option(name,phaseKeys[i])));
function phaseIndex(t){return t.phase?t.phase+3:battle.commandStep(t)}
function brigadeWarning(){
  if(board.turn.phase!==0)return "";
  const rest=battle.players.flatMap(seat=>battle.looseBrigade(board,seat));
  return rest.length?tr(battle.brigadeReminder)+" "+rest.map(p=>pieceLabel(p)).join(" / "):"";
}
$("phase").onchange=()=>{
  const step=phaseKeys.indexOf($("phase").value),prev=phaseIndex(board.turn);
  const warning=step>=3?brigadeWarning():"";
  if(Math.max(0,step-3)!==board.turn.phase&&coach&&!coach.beforeChange()){renderMatch();return}
  if(!dispatch("phase",step<4?{phase:0,step}:{phase:step-3}))return;
  renderBoard();reviewEffects();
  if(warning)notify(warning);
  else if(step<prev)notify("Paso anterior. Se conservan las tiradas y órdenes realizadas.");
};
$("handoff").onclick=()=>{
  if(dispatch("handoff")){resetSelection();renderBoard()}
};
$("pass-turn").onclick=()=>{
  if(coach&&!coach.beforeChange())return;
  const next=battle.nextTurn(board.turn);
  const warning=[brigadeWarning(),tableExtras?.summary()].filter(Boolean).join("\n");
  if(!confirm((warning?warning+"\n\n":"")+(locale==="pt"?`Passar o turno para ${teamName(next.active)} na ronda ${next.round}?`:english?`Pass the turn to ${teamName(next.active)} in round ${next.round}?`:`¿Pasar el turno al bando ${teamName(next.active)} en la ronda ${next.round}?`)))return;
  if(!dispatch("pass"))return;
  moves.clear();
  resetSelection();
  renderBoard();reviewEffects();
};
$("restore-turn").onclick=()=>{
  if(!confirm(tr("¿Restaurar las piezas y las bajas del inicio de este turno? Se conservarán las tiradas y órdenes.")))return;
  const copy=structuredClone(board.checkpoint);
  if(board.terrainLocked){
    if(copy.w!==board.w||copy.h!==board.h)return notify("Desbloquea la escenografía para recuperar una mesa de otro tamaño.");
    copy.pieces=copy.pieces.filter(p=>p.kind!=="terrain").concat(board.pieces.filter(p=>p.kind==="terrain"));
    copy.sceneRef=board.sceneRef;copy.sceneName=board.sceneName;copy.sceneNotes=board.sceneNotes;copy.showGrid=board.showGrid;copy.landscape=board.landscape;copy.groundColor=board.groundColor;
  }
  delete board.reserves;delete board.sceneRef;delete board.sceneName;delete board.sceneNotes;delete board.showGrid;delete board.landscape;delete board.groundColor;delete board.bonus;
  Object.assign(board,copy);
  syncSize();
  moves.clear();resetSelection();renderBoard();setZoom(1);
  $("score-dialog").close();
};

function renderMatch() {
  coach?.badge();tableExtras?.render();
  const turn=board.turn;
  $("focus-side").hidden=!board.pieces.some(p=>p.kind==="unit"&&battle.players.includes(p.side));
  $("turn-controls").hidden=!battle.started(board)||!!(soloMode&&board.solo?.preparing);
  $("score-open").classList.toggle("withdraw",battle.sides.some(side=>battle.score(board,side).withdraw));
  $("score-open").classList.toggle("pending",board.notes?.some(n=>battle.due(turn,n))||false);
  const actor=battle.commander(board);
  $("active-side").textContent=`R${turn.round} · ${actor?sideName(actor):teamName(turn.active)}`;
  $("handoff").hidden=actor!==turn.active;
  $("handoff").disabled=!!online?.active&&online.side!==actor;
  $("pass-turn").hidden=!$("handoff").hidden;
  $("active-side").dataset.side=turn.active;
  $("phase").value=phaseKeys[phaseIndex(turn)];
  $("piece-home").hidden=!battle.flyingTroop(selPiece())||!!online?.active&&online.side!==selPiece()?.side;
  $("undo").disabled=!moves.canUndo;
  $("redo").disabled=!moves.canRedo;
  const p=selPiece();
  $("unit-record").hidden=!scoringUnit(p);
  $("order-open").hidden=!(scoringUnit(p)&&p.character);
  if(!scoringUnit(p))return;
  p.initial??=p.stands||3;
  $("unit-points").value=p.points||0;
  $("unit-extras").value=p.extras||0;
  $("unit-gear").textContent=[p.copy?tr("Copia")+" "+p.copy:"",...(p.gear||[]).map(g=>(g.magic&&MAGIC.byId[g.magic]?magicName(MAGIC.byId[g.magic]):g.name)+" (+"+g.points+")"),
    "Total "+battle.cost(p)+" pts"].filter(Boolean).join(" · ");
  $("break-field").hidden=!!p.character;
  $("no-break").checked=battle.excluded(p);
  $("no-vp").checked=!!p.noVP;
  $("support-field").hidden=!p.gear?.some(g=>g.support)||p.initial<=(p.stands||3)||!!p.character;
  $("support-lost").checked=!!p.supportLost;
  $("role-field").hidden=$("order-piece").hidden=!p.character;
  $("role").value=p.tipo;
  $("lose-stand").hidden=$("restore-stand").hidden=!!p.character;
  $("stand-loss").hidden=!!p.character;
  $("stand-loss").textContent=(p.stands||3)+(english?" of ":tr(" de "))+p.initial+(english?" stands":tr(" peanas"));
  $("lose-stand").disabled=(p.stands||3)<2;
  $("restore-stand").disabled=(p.stands||3)>=p.initial;
}
$("role").onchange=e=>{selPiece().tipo=e.target.value;renderBoard()};
$("no-break").onchange=e=>{selPiece().noBreak=e.target.checked;renderBoard()};
$("no-vp").onchange=e=>{selPiece().noVP=e.target.checked;renderBoard()};
$("support-lost").onchange=e=>{selPiece().supportLost=e.target.checked;renderBoard()};
for(const key of ["points","extras"]){
  $("unit-"+key).onchange=()=>{
    selPiece()[key]=numeric("unit-"+key,0,99999);
    renderBoard();
  };
}
function changeStands(delta) {
  const p=selPiece();
  moves.forget([p]);
  p.stands=Math.min(p.initial,Math.max(1,(p.stands||3)+delta));
  if(p.stands===p.initial)delete p.supportLost;
  regularize(p);
  renderBoard();
  warnLoss(p.side);
}
$("lose-stand").onclick=()=>changeStands(-1);
$("restore-stand").onclick=()=>changeStands(1);
$("casualty").onclick=()=>{
  const p=selPiece();
  battle.detach(board,p);
  board.fallen.push(p);
  board.pieces=board.pieces.filter(x=>x!==p);
  resetSelection();renderBoard();
  if(!warnLoss(p.side))notify(`${pieceLabel(p)} · ${english?"Casualty recorded. Restore it under Game.":tr("Baja registrada. Puedes recuperarla en Partida.")}`);
};
function warnLoss(side) {
  const score=battle.score(board,side);
  if(score.withdraw)notify(teamName(side)+(score.general?tr(" · General caído"):tr(" · Punto de ruptura alcanzado"))+tr(" · Revisa Partida."));
  return score.withdraw;
}
function renderScore() {
  coach?.panel();tableExtras?.score();
  const turn=board.turn;
  $("starter").value=turn.starter;
  $("starter").disabled=!!(turn.passed||turn.orders.length);
  $("restore-turn").hidden=!board.checkpoint;
  const end=battle.victory(board);
  const scores=Object.fromEntries(battle.sides.map(s=>[s,battle.score(board,s)]));
  $("score-results").innerHTML=battle.sides.map(side=>{
    const s=scores[side];
    const bonus=board.bonus?.[side]||0,base=scores[opponent(side)].conceded,goals=battle.objectives(board,side);
    $("bonus-"+side).value=bonus;
    $("bonus-"+side+"-name").textContent=tr("PV de escenario")+" · "+teamName(side);
    $("starter").options[side==="a"?0:1].textContent=teamName(side);
    return `<div data-side="${side}"><strong>${teamName(side)}</strong>
      <span>${tr("Ruptura")} · ${s.lost} / ${s.threshold||"–"} ${english?"losses":tr("bajas")}</span>
      <b>${end?.points[side]??(base+bonus+goals)} ${english?"VP":tr("PV")}</b>
      <span>${locale==="pt"?`${base} por baixas · ${goals} por objetivos · ${bonus} do cenário`:english?`${base} casualties · ${goals} objectives · ${bonus} scenario`:`${base} por bajas · ${goals} por objetivos · ${bonus} de escenario`}</span>
      ${s.withdraw?`<small>${tr(s.general?"General caído":s.captured?"Objetivos":"Ruptura")} · ${english?"check withdrawal":tr("revisar retirada")}</small>`:""}</div>`;
  }).join("");
  const edit=!online?.active||online.host&&!online.secret;
  $("round-limit").value=board.solo?.rounds??board.terms?.limit??0;
  $("round-limit").disabled=!edit||!!board.solo;
  $("freeze-break").checked=!!board.terms?.thresholds;
  $("freeze-break").disabled=!edit;
  $("concede").disabled=!edit||!!board.solo?.over;
  $("concede").value=board.terms?.concede||"";
  for(const [i,s] of battle.sides.entries())$("concede").options[i+1].textContent=teamName(s);
  $("battle-outcome").textContent=end?(end.winner?(english?"Victory · ":tr("Victoria · "))+teamName(end.winner):english?"Draw":tr("Empate"))+
    (end.concede?" · "+tr("Rendición")+" · "+teamName(end.concede):end.withdraw.length?(english?" · Withdrawal · ":tr(" · Retirada · "))+end.withdraw.map(s=>teamName(s)).join(", "):""):"";
  if(!end&&battle.manualSiege(board))$("battle-outcome").textContent=tr("Asedio · Resolved la victoria según el escenario.");
  $("player-results").hidden=playerCount()<3;
  $("player-results").textContent=playerSides().map(s=>sideName(s)+" · "+
    tr("Bajas causadas")+" "+board.fallen.filter(p=>p.killedBy===s).length+" · "+
    tr("Bajas sufridas")+" "+board.fallen.filter(p=>p.side===s).length).join("\n");
  $("fallen").innerHTML=board.fallen.map((p,i)=>`<li><span>${esc(pieceLabel(p))} · ${sideName(p.side)}</span>
    ${playerCount()>2?`<select aria-label="${tr("Baja causada por")}" data-killer="${i}" ${online?.active&&online.side!==p.side?"disabled":""}><option value="">—</option>${playerSides().filter(s=>!battle.allied(p.side,s)).map(s=>`<option value="${s}" ${s===p.killedBy?"selected":""}>${sideName(s)}</option>`).join("")}</select>`:""}
    <button data-restore="${i}">${tr("Recuperar")}</button></li>`).join("")||"<li>"+tr("Sin bajas completas.")+"</li>";
  $("notes").innerHTML=(board.notes||[]).map((n,i)=>{
    const due=battle.due(turn,n);
    const when=n.due===null?tr("Nota"):due?tr("Revisar ahora"):(english?"Until end of ":tr("Hasta el fin de "))+tr(battle.phases[(n.due-1)%3])+(english?" · turn ":tr(" · turno "))+Math.ceil(n.due/3);
    return `<li><span class="${due?"warn":""}">R${n.round} · ${sideName(n.side)} · ${esc(n.text)}<small>${when}</small></span>
      <button data-note="${i}">${tr(due?"Resolver":"Quitar")}</button></li>`;
  }).reverse().join("");
}
function reviewEffects(){
  const pending=(board.notes||[]).filter(n=>battle.due(board.turn,n));
  if(pending.length)notify(tr("Revisa en Partida · ")+pending.map(n=>n.text).join(" · ").slice(0,120));
}
$("note-form").onsubmit=e=>{
  e.preventDefault();
  const text=$("note-text").value.trim();
  if(!text)return;
  if(board.notes?.length>=200)return notify("Hay 200 notas. Retira alguna para añadir otra.");
  dispatch("note",{text,until:$("note-until").value});
  e.target.reset();renderBoard();renderScore();
};
$("notes").onclick=e=>{
  const i=e.target.dataset.note;
  if(i===undefined)return;
  dispatch("removeNote",{index:+i});renderBoard();renderScore();
};
for(const side of battle.sides){
  $("bonus-"+side).onchange=()=>{
    dispatch("bonus",{side,value:numeric("bonus-"+side,-99999,99999)});
    renderBoard();renderScore();
  };
}
$("battle-terms").onchange=e=>{
  const terms=board.terms??={};
  if(e.target.id==="round-limit")terms.limit=numeric("round-limit",0,99);
  if(e.target.id==="freeze-break"){
    if(e.target.checked)battle.freezeBreak(board);else delete terms.thresholds;
  }
  if(e.target.id==="concede"){
    if(e.target.value)terms.concede=e.target.value;else delete terms.concede;
  }
  if(!Object.keys(terms).length)delete board.terms;
  renderBoard();renderScore();
};
$("score-open").onclick=()=>{renderScore();$("score-dialog").showModal()};
$("starter").onchange=e=>{
  resetMatch(e.target.value);renderBoard();renderScore();
};
$("restart").onclick=()=>{
  if(!confirm(tr("¿Reiniciar los turnos y las órdenes? Las bajas y las tiradas se conservarán.")))return;
  resetMatch(board.turn.starter);renderBoard();renderScore();
};
$("fallen").onchange=e=>{
  const p=board.fallen[e.target.dataset.killer];
  if(!p)return;
  if(e.target.value)p.killedBy=e.target.value;else delete p.killedBy;
  renderBoard();renderScore();
};
$("fallen").onclick=e=>{
  const i=e.target.dataset.restore;if(i===undefined)return;
  delete board.fallen[i].killedBy;
  board.pieces.push(...board.fallen.splice(+i,1));renderScore();renderBoard();
};

// Se generan las caras una sola vez. La animación y el registro emplean la misma tirada.
// En Solo los dados usan la semilla de la partida, así se puede repetir.
const dice=n=>Array.from({length:n},()=>soloMode&&board.solo?solo.die(board):1+Math.floor(Math.random()*6));
const pips=["","5","19","159","1379","13579","134679"];
const rotations=["","rotateY(0deg)","rotateX(90deg)","rotateY(90deg)","rotateY(-90deg)","rotateX(-90deg)","rotateY(180deg)"];
function die(value,success,i) {
  const faces=rotations.slice(1).map((rotation,j)=>`<span class="die-face" style="transform:${rotation} translateZ(calc(var(--size)/2))">
    ${[1,2,3,4,5,6,7,8,9].map(n=>pips[j+1].includes(String(n))?"<b></b>":"<i></i>").join("")}</span>`).join("");
  const stop=rotations[value].replace(/(-?\d+)deg/,(_,v)=>-Number(v)+"deg");
  return `<span class="die ${success?"success":""}" data-value="${value}" style="--finish:${stop};--delay:${i%7*34}ms;--drift:${i%2?1:-1}">${faces}</span>`;
}
let rollTimer,settleTimer;
$("animate-roll").checked=store.get("wm-animate",true);
$("animate-roll").onchange=()=>store.set("wm-animate",$("animate-roll").checked);
function hideRoll() {
  clearTimeout(rollTimer);clearTimeout(settleTimer);
  $("roll-overlay").hidden=true;
  $("roll-faces").replaceChildren();
}
function settleRoll() {
  clearTimeout(settleTimer);
  $("roll-overlay").classList.remove("rolling");
  $("finish-roll").textContent=tr("Cerrar");
}
$("finish-roll").onclick=()=>{
  if($("roll-overlay").classList.contains("rolling"))settleRoll();
  else hideRoll();
};
// Algunas órdenes antiguas solo guardan el nombre. Si hay varias
// interpretaciones posibles, mostrar el nombre que quedó en el registro.
function logUnitLabel(label,lang=locale){
  if(lang==="es")return label;
  const names=new Set();
  for(const list of [board.pieces,board.fallen||[]]){
    for(const p of list)if(p.kind==="unit"&&p.label===label)names.add(pieceLabel(p,lang));
  }
  return names.size===1?[...names][0]:label;
}
function orderNote(d,lang=locale){
  const c=d.command;
  if(!c||lang==="es")return d.note||"";
  if(lang==="pt")return [c.targets.map(label=>logUnitLabel(label,lang)).join(", "),"Comando "+c.base,c.planBonus?"Planos de batalha +1":"","Ordem "+c.ordinal,cm(c.distance)+" (−"+c.penalty+")",
    c.road?"Estrada +1":"",c.heavy?"Cavalaria pesada −1":"",c.blunders?"Desastres −"+c.blunders:"",c.casualties?"Baixas −"+c.casualties:"",c.nearby?"Inimigo próximo −1":"",c.dense?"Terreno −1":"",
    c.adjustment?"Ajuste "+c.adjustment:"",...c.warnings.map(w=>translate(w,lang))].filter(Boolean).join(" · ");
  return [c.targets.map(label=>logUnitLabel(label,lang)).join(", "),"Command "+c.base,c.planBonus?"Battle Plans +1":"","Order "+c.ordinal,cm(c.distance)+" (−"+c.penalty+")",
    c.road?"Road +1":"",c.heavy?"Heavy cavalry −1":"",c.blunders?"Blunders −"+c.blunders:"",c.casualties?"Casualties −"+c.casualties:"",c.nearby?"Enemy nearby −1":"",c.dense?"Terrain −1":"",
    c.adjustment?"Modifier "+c.adjustment:"",...c.warnings.map(w=>translate(w,lang))].filter(Boolean).join(" · ");
}
// En la red y en el archivo quedan los nombres originales. Solo se localizan
// perfiles identificables, sin reinterpretar alias ni cambiar el historial.
function rollLabel(id,text,lang,point=false,source=board){
  if(!id||lang==="es")return text;
  const p=source.pieces.find(u=>u.id===id)||source.fallen?.find(u=>u.id===id);
  if(!p?.label)return text;
  if(!point)return text===p.label?pieceLabel(p,lang):text;
  if(!text.startsWith(p.label+" ("))return text;
  return pieceLabel(p,lang)+text.slice(p.label.length);
}
function spellRoute(s,lang=locale){
  return rollLabel(s.caster,s.from,lang,true)+" → "+rollLabel(s.target,s.to,lang,true);
}
function describeRoll(d,lang=locale,source=board) {
  if(d.incident)return [d.incident.actor,"D6 · "+d.dados[0],...assists.incidentResult(d.incident,d.dados[0])]
    .map((text,i)=>i>1?translate(text,lang):text).join(" · ");
  if(d.shot){
    const {save,distance,variable,attacks,spell}=d.shot;
    const from=rollLabel(d.shot.source,d.shot.from,lang,false,source),to=rollLabel(d.shot.target,d.shot.to,lang,false,source);
    const magic=spell&&((lang!=="en"&&translate(SPELLS[spell]?.es,lang))||DATA.ejercitos.flatMap(a=>a.hechizos||[]).find(h=>h.id===spell)?.nombre||spell);
    return translate(save?"Armadura":"Disparo",lang)+(magic?" · "+magic:"")+" · "+from+" → "+to+" · "+cm(distance)+
      (attacks?" · "+variable+" ["+attacks.join(", ")+"] = "+d.dados.length:"")+
      " · "+d.exitos+"/"+d.dados.length+" (≥"+d.objetivo+")";
  }
  if(d.drive){
    const r=assists.driveBack(d.dados,d.drive.full,d.drive.skulls);
    return [translate("Retroceso",lang),d.drive.actor,cm(r.total),
      d.drive.ignored?translate("Impactos ignorados",lang)+" "+d.drive.ignored:null,
      r.confused?translate("Confundida",lang):null,r.rout?translate("Desbandada",lang):null,
      translate("Aleja la unidad del tirador más cercano sin cambiar la formación",lang)].filter(Boolean).join(" · ");
  }
  if(d.topic==="zone")return translate("Desempate de zonas",lang)+" · "+d.dados[0];
  if(d.topic==="dispel")return translate("Dispersión",lang)+" · "+d.dados[0]+" / 4+ · "+translate(d.dados[0]>=4?"Hechizo disipado":"No se disipa",lang);
  if(d.spell){
    const {army,id,modifier}=d.spell;
    const name=(lang!=="en"&&typeof SPELLS!=="undefined"&&translate(SPELLS[id]?.es,lang))||DATA.ejercitos.find(a=>a.slug===army)?.hechizos.find(h=>h.id===id)?.nombre||id;
    const result=d.success?(lang==="pt"?"Lançado · verificar dissipação":lang==="en"?"Cast · check dispel":"Lanzado · revisar dispersión"):(lang==="pt"?"Falhou":lang==="en"?"Failed":"Fallido");
    return name+" · "+d.dados[0]+(modifier>=0?" + ":" − ")+Math.abs(modifier)+" / "+d.objetivo+"+ · "+result;
  }
  if(d.topic==="fallback")return (lang==="pt"?"Recuar até ":lang==="en"?"Fall back up to ":"Repliegue hasta ")+cm(d.dados.reduce((a,b)=>a+b,0));
  if(["attack","save"].includes(d.topic))return translate(d.topic==="attack"?"Ataques":"Armadura",lang)+" · "+
    d.exitos+"/"+d.dados.length+" (≥"+d.objetivo+")";
  if(lang!=="es")return d.order?`${logUnitLabel(d.actor,lang)} · ${d.sum} vs ${d.objetivo} · ${translate(d.result,lang)}`:
    `${d.exitos}/${d.dados.length} ${lang==="pt"?"sucessos":"successes"} (≥${d.objetivo})`;
  if(d.order)return `${d.actor} · ${d.sum} frente a ${d.objetivo} · ${d.result}`;
  return `${d.exitos}/${d.dados.length} éxitos (≥${d.objetivo})`;
}
function displayRoll(d,mine=true) {
  if(d.shot&&mine&&tool==="shoot")renderBoard(false);
  if(mine&&["attack","save"].includes(d.topic))combatResult(d);
  if(mine&&d.topic==="zone"&&tool==="charge"&&currentCharge()?.zone?.tie){
    zoneDie=d.dados[0];renderBoard(false);
  }
  hideRoll();soundDice(d.dados.length);
  const layer=$("roll-overlay");
  if(!(mine&&d.incident?.kind==="home"))$("dock").classList.remove("open");
  const animate=$("animate-roll").checked&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("roll-faces").innerHTML=d.dados.map((value,i)=>die(value,d.order||d.spell?d.success:value>=d.objetivo,i)).join("");
  $("roll-faces").classList.toggle("many",d.dados.length>12);
  $("roll-summary").textContent=describeRoll(d);
  // En una sala, el dueño del blanco puede tirar su armadura desde su propio cliente.
  const target=d.shot&&board.pieces.find(p=>p.id===d.shot.target);
  // Fuera de la sala, los hechizos de daño también tiran aquí su armadura y su retroceso.
  const owner=online?.active&&target?.side===online.side;
  const defend=target&&!d.shot.save&&d.exitos>0&&d.shot.armour&&board.rolls[0]===d&&
    (online?.active?owner||d.shot.spell&&mine:!!d.shot.spell);
  $("defend-save").hidden=!defend;
  if(defend){
    $("defend-save").textContent=tr(owner?"Tirar mi armadura":"Tirar armadura")+" · "+d.exitos+"D6 · "+d.shot.armour+"+";
    $("defend-save").onclick=()=>{hideRoll();shoot(d.exitos,d.shot.armour,{...d.shot,save:true})};
  }
  // Dispersión con 4+ (herrero rúnico o shugenja a 50 cm) tras un hechizo con éxito.
  // Lanzador y dispersor son equipos: con aliados, cualquiera del equipo rival puede dispersar.
  const me=online?.active&&battle.team(online.side);
  const caster=online?.active?(mine?me:battle.sides.find(s=>s!==me)):origin?.side&&battle.team(origin.side);
  const dispelSide=caster&&battle.sides.find(s=>s!==caster);
  const dispel=d.spell&&d.success&&board.rolls[0]===d&&dispelSide&&(!online?.active||dispelSide===me)&&canDispel(dispelSide);
  $("dispel-roll").hidden=!dispel;
  $("dispel-roll").onclick=()=>{
    hideRoll();
    if(online?.active)return online.send({type:"dice",count:1,target:4,topic:"dispel"});
    const dados=dice(1);recordRoll({dados,objetivo:4,exitos:Number(dados[0]>=4),topic:"dispel"});
  };
  // Retroceso de un hechizo de daño, sumado con los disparos de la fase contra el mismo blanco.
  const resolved=d.shot&&(d.shot.save||!d.shot.armour);
  const push=d.shot?.spell&&resolved&&target&&board.rolls[0]===d&&(!online?.active||target.side!==online.side)?drivePlan(d,target):null;
  $("spell-drive").hidden=!push?.count;
  if(push?.count){
    $("spell-drive").textContent=tr("Retroceso")+" "+push.count+"D6";
    $("spell-drive").onclick=()=>{
      hideRoll();
      const current=drivePlan(d,target);
      if(current?.count)rollDrive(target,current);
    };
  }
  layer.classList.toggle("rolling",animate);
  layer.hidden=false;
  $("finish-roll").textContent=tr(animate?"Omitir animación":"Cerrar");
  if(animate)settleTimer=setTimeout(settleRoll,1050);
  rollTimer=setTimeout(hideRoll,animate?5000:4000);
}
function renderDice() {
  coach?.badge();
  const latest=board.rolls[0];
  $("dice-result").textContent=latest?describeRoll(latest):"";
  $("dice-history").innerHTML=board.rolls.slice(0,20).map(d=>`<li><span>${esc(d.cuando)}
    ${d.context?esc(" · "+d.context.split(" · ").map(tr).join(" · ")):""} · ${esc(d.dados.join(" "))}
    <strong>${esc(describeRoll(d))}</strong>${d.spell?`<small>${esc(spellRoute(d.spell))}</small>`:d.note?`<small>${esc(orderNote(d))}</small>`:""}</span></li>`).join("")
    ||"<li>"+tr("Sin tiradas todavía.")+"</li>";
}
// Las tiradas llevan un número creciente aunque se vacíe el historial. Sirve de marca estable.
const rollMark=()=>board.rolls[0]?.n||0;
const nextRoll=rolls=>Math.max(Date.now(),Math.min(rolls[0]?.n||0,Date.now()+864e5)+1);
function recordRoll(roll) {
  const t=board.turn;
  const d={...roll,n:nextRoll(board.rolls),cuando:new Date().toLocaleTimeString("es-ES"),
    context:battle.started(board)?battle.rollContext(t):""};
  assists.trackCast(geometry,DATA,board,d);
  assists.trackShot(board,d);
  board.rolls.unshift(d);
  board.rolls=board.rolls.slice(0,50);
  store.set("wm-board-current",board);
  renderDice();displayRoll(d);
}
function roll(n,topic) {
  const objetivo=numeric("dice-target",2,6);
  $("dice-count").value=n;$("dice-target").value=objetivo;
  if(online?.active)return online.send({type:"dice",count:n,target:objetivo,topic});
  const dados=dice(n);
  recordRoll({dados,objetivo,...(topic?{topic}:{}),exitos:dados.filter(v=>v>=objetivo).length});
}
$("dice-clear").onclick=()=>{
  if(!board.rolls.length||!confirm(tr("¿Limpiar el historial de esta mesa? Las órdenes seguirán contando.")))return;
  board.rolls=[];hideRoll();store.set("wm-board-current",board);renderDice();
};
$("dice-roll").onclick=()=>roll(numeric("dice-count",1,100));
document.querySelectorAll("[data-dice]").forEach(b=>b.onclick=()=>roll(+b.dataset.dice));

// Órdenes individuales o de brigada. Las excepciones requieren intervención explícita.
function orderLeader() {
  return board.pieces.find(p=>p.id===$("leader-select").value);
}
function openOrder(group=null) {
  const leaders=group?battle.troops(board,group[0].side).filter(p=>battle.canCommand(board,p,group[0])&&(!online?.active||p.side===online.side)):[selPiece()];
  if(!leaders.length)return notify("Necesitas un personaje del mismo bando para dar la orden.");
  $("leader-field").hidden=!group;
  $("leader-select").innerHTML=leaders.map(p=>`<option value="${esc(p.id)}">${esc(pieceLabel(p))} · ${tr("Mando")} ${esc(p.mando||"–")} · X ${Math.round(p.x)} Y ${Math.round(p.y)}</option>`).join("");
  $("leader-select").onchange=()=>prepareOrder(group);
  prepareOrder(group);
  $("order-dialog").showModal();
}
function prepareOrder(group) {
  const p=orderLeader();
  const limit=battle.range(p.tipo);
  $("leader-info").textContent=`${pieceLabel(p)} · ${sideName(p.side)} · ${limit===Infinity?tr("Toda la mesa"):limit+" cm"}`;
  $("command-base").value=Number(p.mando)||"";
  $("modifier").value=0;
  $("dense").checked=$("override").checked=false;
  $("targets").innerHTML=(group||battle.troops(board,p.side).filter(t=>battle.canCommand(board,p,t))).map((t,i)=>{
    const d=battle.commandDistance(geometry,p,t);
    return `<label class="inline"><input type="checkbox" ${group?"checked disabled":""} value="${esc(t.id)}">${i+1}. ${playerCount()>2?sideName(t.side)+" · ":""}${esc(pieceLabel(t))}
      <small class="right">X ${Math.round(t.x)} · Y ${Math.round(t.y)} · ${cm(d)}</small></label>`;
  }).join("")||"<p>"+tr("No hay tropas de este bando en la mesa.")+"</p>";
  updateOrder();
}
$("order-piece").onclick=$("order-open").onclick=()=>openOrder();
function updateOrder() {
  const leader=orderLeader();
  const ids=Array.from($("targets").querySelectorAll(":checked"),el=>el.value);
  const targets=board.pieces.filter(t=>ids.includes(t.id));
  if($("leader-field").hidden){
    for(const box of $("targets").querySelectorAll("input"))box.disabled=!box.checked&&ids.length>=4;
  }
  $("command-roll").disabled=true;
  $("override-label").hidden=true;
  if(!targets.length||targets.length>4||!$("command-base").validity.valid||!$("modifier").validity.valid){
    $("calculation").textContent=tr("Indica un mando válido y selecciona de una a cuatro unidades.");
    return;
  }
  if(battle.commander(board)&&battle.commander(board)!==leader?.side){
    $("calculation").textContent=tr("Es el turno de mando del aliado");return;
  }
  if(!targets.every(t=>t.side===targets[0].side&&battle.canCommand(board,leader,t))){
    $("calculation").textContent=tr("Elige tropas de un solo ejército.");return;
  }
  const spec=battle.order(geometry,board,leader,targets,{
    base:+$("command-base").value,adjustment:+$("modifier").value,dense:$("dense").checked
  });
  const penalty=n=>n?" (−"+n+")":"";
  const breakdown=[`Distancia ${cm(spec.distance)}${penalty(spec.penalty)}`,`Orden ${spec.repeats+1}${penalty(spec.repeats)}`,
    spec.planBonus?"Planes de batalla +1":"",spec.infiltrating?"Infiltración":"",spec.road?"Carretera +1":"",spec.heavy?"Caballería pesada −1":"",spec.blunders?"Pifias −"+spec.blunders:"",spec.casualties?"Bajas −"+spec.casualties:"",spec.nearby?"Enemigo cercano −1":"",spec.dense?"Terreno −1":"",
    spec.adjustment?"Ajuste "+spec.adjustment:""].filter(Boolean).join(" · ");
  $("calculation").innerHTML=`<strong>2D6 ≤ ${spec.total}</strong><p>${english?[`Distance ${cm(spec.distance)}${penalty(spec.penalty)}`,`Order ${spec.repeats+1}${penalty(spec.repeats)}`,
    spec.planBonus?"Battle Plans +1":"",spec.infiltrating?"Infiltration":"",spec.road?"Road +1":"",spec.heavy?"Heavy cavalry −1":"",spec.blunders?"Blunders −"+spec.blunders:"",spec.casualties?"Losses −"+spec.casualties:"",spec.nearby?"Enemy nearby −1":"",spec.dense?"Terrain −1":"",
    spec.adjustment?"Modifier "+spec.adjustment:""].filter(Boolean).join(" · "):locale==="pt"?breakdown.replace("Distancia","Distância").replace("Orden","Ordem").replace("Planes de batalla","Planos de batalha").replace("Infiltración","Infiltração").replace("Carretera","Estrada").replace("Caballería","Cavalaria").replace("Pifias","Desastres").replace("Bajas","Baixas").replace("Enemigo cercano","Inimigo próximo"):breakdown}</p>
    <span class="warn">${esc(spec.warnings.map(tr).join(" "))}</span>
    ${targets.length>1?"<p>"+tr("Al tirar, estas tropas quedarán agrupadas. Podrás separarlas sin perder la orden.")+"</p>":targets[0].brigade?"<p>"+tr("Al tirar, esta unidad saldrá de la brigada.")+"</p>":""}`;
  $("override-label").hidden=!spec.warnings.length;
  $("command-roll").disabled=!!spec.warnings.length&&!$("override").checked;
  return {leader,targets,spec,breakdown};
}
$("order-dialog").oninput=e=>{
  if(e.target!==$("override"))$("override").checked=false;
  updateOrder();
};
$("command-roll").onclick=()=>{
  const request=updateOrder();
  if(!request||$("command-roll").disabled)return;
  const {leader,targets,spec,breakdown}=request;
  if(online?.active){
    $("order-dialog").close();
    return online.send({type:"order",leader:leader.id,ids:targets.map(p=>p.id),base:spec.base,
      adjustment:spec.adjustment,dense:spec.dense,override:$("override").checked});
  }
  const dados=dice(2);
  const outcome=battle.resolve(dados,spec.total,leader.tipo,spec.repeats);
  board.turn.start??=battle.orderStart(board);
  const old=targets[0].brigade;
  const sameGroup=old && targets.every(t=>t.brigade===old) && battle.members(board,targets[0]).length===targets.length;
  if(targets.length>1&&!sameGroup)battle.group(board,targets,uid());
  if(targets.length===1)battle.detach(board,targets[0]);
  board.turn.orders.push({leader:leader.id,units:targets.map(t=>t.id),side:leader.side,
    general:leader.tipo==="General",success:outcome.success,doubleSix:outcome.sum===12});
  for(const p of targets){p.spent=0;delete p.road;delete p.offRoad}
  leader.mando=String(spec.base);
  const back=battle.infiltrate(board,targets,outcome.success);
  if(back.length)moves.forget(back);
  const note=[targets.map(t=>t.label+" ("+Math.round(t.x)+", "+Math.round(t.y)+")").join(", "),"Mando "+spec.base,breakdown,
    spec.warnings.length?"Excepción · "+spec.warnings.join(" "):""].filter(Boolean).join(" · ");
  $("order-dialog").close();
  if(targets.length>1){
    resetSelection();
    selected=targets[0].id;
  }
  renderBoard(false);
  recordRoll({order:true,actor:leader.label,command:assists.command(targets,spec),note,dados,objetivo:spec.total,...outcome});
  if(back.length){renderBoard();notify("La infiltración ha fallado: la unidad vuelve a Reservas.")}
};
initMatch(true);

// Apertura en dos pasos para conservar el estado actual si se cancela la vista previa.
const archive=createArchive(window.WARMASTER_DATA);
let preview=null;
$("board-export").onclick=()=>{
  try{
    const blob=new Blob([archive.write(board)],{type:"application/json"});
    if(blob.size>archive.maxBytes)throw new Error();
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=(board.nombre.trim()||"batalla")+".warmaster.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch{notify("No se pudo exportar. Revisa los datos de las piezas y el límite de 2 MB.")}
};
$("board-import-btn").onclick=()=>$("board-import").click();
$("board-import").onchange=async e=>{
  const file=e.target.files[0];
  e.target.value="";
  if(!file)return;
  try{
    if(file.size>archive.maxBytes)throw new Error();
    preview=archive.read(JSON.parse(await file.text()));
    const {w,h,nombre,pieces,fallen,turn,rolls}=preview;
    $("archive-preview").textContent=[
      nombre||tr("Sin nombre"),w+" × "+h+" cm · "+pieces.length+(english?" pieces":tr(" piezas")),
      tr("Ronda ")+turn.round+" · "+teamName(turn.active)+" · "+tr(battle.phases[turn.phase]),
      fallen.length+tr(" bajas completas · ")+rolls.length+tr(" tiradas")
    ].join("\n");
    $("archive-dialog").showModal();
  }catch{
    preview=null;notify("Partida no válida. Usa un archivo de batalla de hasta 2 MB.");
  }
};
$("archive-dialog").onclose=()=>{preview=null};
$("archive-accept").onclick=()=>{
  if(!preview||!backupTable())return;
  journal?.pause();
  if(!store.set("wm-board-current",preview))return;
  loadBoard(preview);
  $("archive-dialog").close();
  notify("Partida abierta como copia. Usa Guardar para añadirla al archivo.");
};

// El calculador solo propone valores. Nunca retira peanas ni mueve al vencido.
function combatOptions(){
  if($("event-helper").open)eventOptions();
  if(!$("combat-helper").open)return;
  const troops=board.pieces.filter(battle.eligible);
  for(const id of ["fight-unit","fight-target"]){
    const select=$(id),before=select.value;
    const pool=troops.filter(p=>id==="fight-unit"||!battle.allied(p.side,troops.find(q=>q.id===$("fight-unit").value)?.side??"n"));
    select.replaceChildren(...pool.map((p,i)=>new Option((i+1)+". "+pieceLabel(p)+" · "+sideName(p.side),p.id)));
    if(pool.some(p=>p.id===before))select.value=before;
    if(before!==select.value)loadFighter(id);
  }
  combatSummary();
}
function loadFighter(id){
  const p=board.pieces.find(p=>p.id===$(id).value);
  if(!p)return;
  const profile=profileOf(p).unit||p.stats;
  if(id==="fight-unit"){
    $("fight-attacks").value=parseInt(profile?.ataques,10)||3;
    $("fight-count").value=p.stands||3;
  }else{
    $("fight-health").value=parseInt(profile?.impactos,10)||3;
    $("fight-save").value=parseInt(profile?.armadura,10)||0;
  }
}
function combatSummary(){
  const fighter=board.pieces.find(p=>p.id===$("fight-unit").value);
  const target=board.pieces.find(p=>p.id===$("fight-target").value);
  const mode=$("fight-mode").value;
  $("fight-chase").parentElement.hidden=mode!=="pursuit";
  const extra=geometry.ground(board,target).rough&&mode!=="pursuit"?0:assists.combatBonus(board,fighter,target&&geometry.protectedUnit(board,target),mode,numeric("fight-chase",0,360));
  const confused=fighter&&battle.confused(fighter);
  $("fight-modifiers").textContent=[extra?"+"+extra+" "+tr("por peana"):"",confused?tr("Confundida")+" −1":""].filter(Boolean).join(" · ");
  const calc=assists.combat({stands:numeric("fight-count",1,4),attacks:numeric("fight-attacks",0,20),
    bonus:numeric("fight-bonus",-12,12)+extra-Number(!!confused),hits:numeric("fight-hits",0,100),saves:numeric("fight-stopped",0,100),
    health:numeric("fight-health",1,99),difference:numeric("fight-diff",0,999),losers:numeric("fight-losers",1,100)});
  $("fight-roll").textContent=tr("Tirar ataques")+" · "+calc.dice+"D6";
  $("save-roll").disabled=!+$("fight-save").value||!+$("fight-hits").value;
  $("fight-loss").textContent=calc.unblocked+" "+tr("impactos")+" · "+calc.lost+" "+tr("Peanas")+" · "+tr("Restantes")+" "+calc.left;
  $("fight-retreat").textContent=tr("Retirada")+" · "+calc.retreat+" cm";
  const result=assists.outcome({dealt:numeric("fight-dealt",0,100),taken:numeric("fight-taken",0,100),
    ours:numeric("fight-support",0,40),theirs:numeric("fight-rival-support",0,40),losers:numeric("fight-losers",1,100)});
  $("fallback-roll").hidden=result.winner!=="draw";
  $("fight-outcome").textContent=result.mine+" − "+result.rival+" · "+tr(result.winner==="draw"?"Empate. Tirad 3D6 por bando para el repliegue máximo. Alternad unidades empezando por quien juega después. Defendidas y fortificadas pueden quedarse.":
    result.winner==="ours"?"Gana el atacante.":"Gana el defensor.")+(result.difference?" "+tr("El vencedor puede perseguir a paso completo con +1 ataque, retroceder hasta 3D6 cm o mantenerse. Si destruye al enemigo, puede avanzar 20 cm. La infantería no persigue a caballería ni carros; la artillería y las unidades fortificadas no persiguen."):"");
  return calc;
}
$("fallback-roll").onclick=()=>roll(3,"fallback");
$("combat-helper").ontoggle=combatOptions;
// Cuenta las peanas de apoyo del combate del atacante elegido. Los valores se pueden corregir.
$("fight-supports").onclick=()=>{
  const p=board.pieces.find(q=>q.id===$("fight-unit").value);
  if(!p)return;
  const participants=new Set(),count=assists.supports(geometry,board,p,participants);
  const margin=numeric("fight-dealt",0,100)+count[battle.team(p.side)]-numeric("fight-taken",0,100)-count[opponent(battle.team(p.side))];
  if(margin)$("fight-losers").value=Math.max(1,[...participants].filter(t=>battle.allied(t.side,p.side)===(margin<0)).length);
  $("fight-support").value=count[battle.team(p.side)];
  $("fight-rival-support").value=count[battle.team(p.side)==="a"?"b":"a"];
  $("fight-support").dispatchEvent(new Event("input",{bubbles:true}));
};
$("combat-helper").oninput=e=>{
  if(["fight-unit","fight-target"].includes(e.target.id)){
    loadFighter(e.target.id);combatOptions();
  }
  if(["fight-save","fight-hits"].includes(e.target.id))$("fight-stopped").value=0;
  if(["fight-save","fight-hits","fight-stopped"].includes(e.target.id))$("fight-dealt").value=combatSummary().unblocked;
  // La diferencia con apoyos se calcula sola, aunque se puede corregir a mano.
  if(["fight-dealt","fight-taken","fight-support","fight-rival-support","fight-save","fight-hits","fight-stopped"].includes(e.target.id))
    $("fight-diff").value=assists.outcome({dealt:numeric("fight-dealt",0,100),taken:numeric("fight-taken",0,100),
      ours:numeric("fight-support",0,40),theirs:numeric("fight-rival-support",0,40)}).difference;
  combatSummary();
};
function combatResult(d){
  if(d.topic==="attack"){
    $("fight-hits").value=d.exitos;
    $("fight-stopped").value=0;
  }else $("fight-stopped").value=d.exitos;
  $("fight-dealt").value=combatSummary().unblocked;
  $("fight-dealt").dispatchEvent(new Event("input",{bubbles:true}));
}
$("fight-roll").onclick=()=>{
  $("dice-target").value=numeric("fight-threshold",2,6);
  roll(combatSummary().dice,"attack");
};
$("save-roll").onclick=()=>{
  $("dice-target").value=$("fight-save").value;
  roll(numeric("fight-hits",1,100),"save");
};

$("piece-home").onclick=()=>{
  const id=selPiece()?.id;
  $("event-kind").value="home";$("event-helper").open=true;
  openPanel("dice");eventOptions();$("event-unit").value=id;eventOptions();
  $("event-helper").scrollIntoView({block:"nearest"});
};
$("home-leader").onchange=eventOptions;
$("home-go").onclick=()=>{
  const id=$("event-unit").value,leader=$("home-leader").value;
  const unit=board.pieces.find(p=>p.id===id);
  if(!unit||!dispatch("home",{id,leader}))return eventOptions();
  moves.forget([unit]);resetSelection();selected=id;
  openPanel("piece",false);renderBoard();
};
function eventOptions(){
  const field=$("event-unit"),before=field.value;
  const blunder=$("event-kind").value==="blunder";
  let pool=board.pieces.filter(p=>p.kind==="unit"&&(!blunder||battle.eligible(p))&&(!online?.active||online.side===p.side));
  const last=board.turn.orders.at(-1);
  if(blunder&&last?.doubleSix&&!last.general&&pool.some(p=>last.units.includes(p.id)))pool=pool.filter(p=>last.units.includes(p.id));
  field.replaceChildren(...pool.map((p,i)=>new Option((i+1)+". "+pieceLabel(p),p.id)));
  if(pool.some(p=>p.id===before))field.value=before;
  $("event-roll").disabled=!field.value;
  const p=pool.find(p=>p.id===field.value),kind=$("event-kind").value;
  $("home-options").hidden=true;
  if(kind==="home"){
    const state=battle.homeStatus(board,p);
    $("event-roll").disabled=!!state.reason||!!state.roll;
    const hint=battle.flyingTroop(p)?[
      tr(battle.carrion(p)?"Regresa siempre al inicio de la fase de mando, sin orden.":"Antes de las órdenes, sin combate y a más de 20 cm de todo personaje aliado."),
      state.gap<500?tr("Distancia inicial")+" · "+cm(state.gap)+".":"",
      battle.confused(p)?tr("Puede regresar, pero no recibir órdenes mientras siga confundida."):"",
      tr("No puede terminar en contacto con el enemigo.")
    ]:[];
    if(state.reason)hint.push(tr(state.reason));
    $("event-advice").textContent=hint.filter(Boolean).join(" ");
    if(state.reason||!state.roll)return;
    const field=$("home-leader"),previous=field.value;
    const leaders=battle.troops(board,p.side).filter(q=>q.character);
    field.replaceChildren(...leaders.map((q,i)=>new Option((i+1)+". "+pieceLabel(q)+" · "+cm(battle.commandDistance(geometry,q,p)),q.id)));
    if(leaders.some(q=>q.id===previous))field.value=previous;
    const plan=battle.homePlan(board,p,leaders.find(q=>q.id===field.value));
    $("home-options").hidden=false;
    $("home-go").disabled=!plan.pose;
    $("home-path").textContent=cm(state.roll*10)+" → "+(plan.pose?
      cm(plan.cm)+" · "+tr("Distancia final")+" "+cm(plan.gap)+(plan.short?" · "+tr("Aterrizaje acortado"):""):tr(plan.reason));
    return;
  }
  $("event-advice").textContent=kind==="exit"?tr("Si se retira de un combate es baja directa. En otro caso resta las peanas perdidas.")+
      (p?.tipo==="General"?" "+tr("Si el general sale y no regresa de inmediato, la batalla termina."):p?.character?" "+tr("Un personaje unido corre la suerte de su unidad."):""):
    kind==="blunder"?tr("Elige una unidad de la orden fallida del héroe o hechicero. Con un 1 acumula −1 al mando. El general no tira."):
    kind==="giant"?tr("Tras una orden fallida al gigante. En una brigada, cada gigante tira por separado."):
    kind==="steam"?tr("Tras un doble seis en la orden: falla, no mueve y no se tira la pifia. También con el general."):
    tr("Si la tirada de cantidad del cohete de muerte es un 1.");
}
$("event-helper").ontoggle=()=>{
  if(!$("event-helper").open)return;
  eventOptions();
  if(selPiece()?.kind==="unit"){$("event-unit").value=selected;eventOptions()}
};
$("event-kind").onchange=$("event-unit").onchange=eventOptions;
$("event-roll").onclick=()=>{
  const p=board.pieces.find(p=>p.id===$("event-unit").value);
  if(!p)return;
  const incident=assists.incident(p,$("event-kind").value);
  if(online?.active)return online.send({type:"dice",count:1,target:4,incident});
  const dados=dice(1);
  if(incident.kind==="home"&&!battle.rollHome(board,p,dados[0]))return eventOptions();
  if(incident.kind==="blunder")battle.applyBlunder(p,dados[0]);
  recordRoll({dados,objetivo:4,exitos:Number(dados[0]>=4),incident});
  if(["blunder","home"].includes(incident.kind))renderBoard(false);
};
