"use strict";

let manualSpell=false,zoneDie=null;
const checkMoves=["slide-edge","blocked-edge","pinned-edge","stagger","ignore-barrier","burst"];
let origin=null, aim=null, attacker=null, enemy=null;
const spellArmy=()=>DATA.ejercitos.find(a=>a.slug===$("spell-army").value);
const activeSpell=()=>spellArmy().hechizos[+$("spell-name").value];
// Nombre en español con el original entre paréntesis. En inglés, el original de la ficha.
const spellName=s=>{const es=SPELLS[s.id]?.es;return locale==="pt"&&es?tr(es):english||!es||es===s.nombre?s.nombre:es+" ("+s.nombre+")"};
// Un dispersor rival: herrero rúnico enano o shugenja de Nippon en el bando contrario.
const canDispel=side=>board.pieces.some(p=>battle.allied(p.side,side)&&(p.army==="dwarfs"&&/Runesmith|Herrero/i.test(p.label+" "+(p.stats?.en||""))||
  p.army==="nippon"&&/Shugenja/i.test(p.label+" "+(p.stats?.en||""))));
const dispeller=side=>battle.sides.some(s=>s!==side&&canDispel(s));
let castStart=null;
// Cada hechicero lanza un hechizo por fase de disparo. Tras Teletransporte con éxito puede lanzar
// otro distinto. Los objetos mágicos quedan a criterio de los jugadores.
function castAgain(){
  if(!origin?.label||!battle.started(board))return false;
  if(board.turn.casts){
    const own=board.turn.casts.filter(c=>c.caster===origin.id&&c.phase===board.turn.phase);
    return own.length>0&&!(own.length===1&&own[0].id==="teleport"&&own[0].success&&!own[0].dispelled&&activeSpell().id!=="teleport");
  }
  const own=board.rolls.filter(d=>d.spell&&d.context===currentContext()&&
    (d.spell.caster?d.spell.caster===origin.id:d.spell.from.startsWith(origin.label+" (")));
  if(!own.length)return false;
  return !(own.length===1&&own[0].spell.id==="teleport"&&own[0].success&&activeSpell().id!=="teleport");
}
const currentContext=()=>battle.rollContext(board.turn);
// Una unidad solo puede verse afectada una vez por turno por el mismo hechizo.
function repeatedSpell(){
  if(!battle.started(board))return false;
  if(board.turn.casts){
    const s=activeSpell();
    return castReady(s)&&assists.repeated(board.turn,s.id,assists.affected(geometry,board,s,castRequest()));
  }
  if(!aim?.label)return false;
  const round="R"+board.turn.round+" ";
  return board.rolls.some(d=>d.spell?.id===activeSpell().id&&d.success&&d.context?.startsWith(round)&&
    d.context.includes(battle.names[board.turn.active])&&d.spell.to.startsWith(aim.label+" ("));
}
// Último lanzamiento propio de este hechizo desde que se abrió la plantilla. Una dispersión
// con éxito posterior lo anula. En la sala solo cuentan los lanzamientos del propio bando.
function lastCast(){
  for(const d of board.rolls){
    if(castStart!==null&&!(d.n>castStart))return null;
    if(d.topic==="dispel"&&d.dados[0]>=4)return null;
    if(d.spell&&d.context&&d.context!==currentContext())return null;
    if(d.spell?.army===spellArmy().slug&&d.spell.id===activeSpell().id&&
      (!online?.active||String(d.context).includes(battle.names[battle.team(online.side)])))return d;
  }
  return null;
}
const cm=n=>n.toFixed(1)+" cm";
const point=p=>p.x+","+p.y;
const polygon=(points,color)=>`<polygon points="${points.map(point).join(" ")}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width=".34"/>`;
const line=(a,b,color,width=.32)=>`<path d="M${point(a)} L${point(b)}" stroke="${color}" stroke-width="${width}"/>`;
const dot=p=>`<circle cx="${p.x}" cy="${p.y}" r=".85" stroke="white" fill="#6a4282" stroke-width=".3"/>`;
const ring=(o,r,filled=false)=>`<circle cx="${o.x}" cy="${o.y}" r="${r}" fill="#74f2c0" fill-opacity="${filled?.23:0}" stroke="${filled?"#74f2c0":"#ecd5ff"}" stroke-dasharray="${filled?"none":"1.5 .8"}" stroke-width=".4" stroke-dasharray="${filled?"none":"1.4 1"}"/>`;

$("spell-army").innerHTML=DATA.ejercitos.map(a=>`<option value="${a.slug}">${esc(a.nombre)}</option>`).join("");
function loadSpells(slug) {
  $("spell-army").value=slug;
  $("spell-name").innerHTML=spellArmy().hechizos.map((s,i)=>`<option value="${i}">${esc(spellName(s))} · ${s.tirada}</option>`).join("");
}
$("spell-army").onchange=()=>{manualSpell=true;loadSpells($("spell-army").value);aim=null;castStart=rollMark();renderBoard(false)};
$("spell-name").onchange=()=>{manualSpell=true;aim=null;castStart=rollMark();renderBoard(false)};
// Final del rayo: su longitud desde el lanzador hacia el punto elegido.
function beamEnd(s){
  const dir=aim||geometry.world({...origin,rot:origin.rot||0},0,-s.alcance);
  const d=geometry.distance(origin,dir);
  return d?{x:origin.x+(dir.x-origin.x)*s.alcance/d,y:origin.y+(dir.y-origin.y)*s.alcance/d}:null;
}
// Unidades que alcanza un hechizo de daño: las que cruza el rayo, los enemigos del área o el blanco.
// Con un lanzamiento hecho se usan el lanzador, el blanco y el rayo fijados en él; los personajes no cuentan.
function spellTargets(s,cast=null){
  const fixed=cast?.spell,caster=fixed?.caster?board.pieces.find(p=>p.id===fixed.caster):origin;
  if(!caster)return [];
  const record=board.turn.casts?.at(-1);
  if(fixed&&record?.id===s.id&&record.caster===caster.id){
    return board.pieces.filter(p=>record.targets.includes(p.id)&&(s.forma!=="Área"||!battle.allied(p.side,caster.side)));
  }
  const troop=p=>p.kind==="unit"&&!p.character&&p!==caster;
  if(s.forma==="Rayo"){
    const end=fixed?.end||(caster===origin?beamEnd(s):null);
    return end?board.pieces.filter(p=>troop(p)&&geometry.crosses(caster,end,p,1e-6)):[];
  }
  if(s.forma==="Área")return board.pieces.filter(p=>troop(p)&&!battle.allied(p.side,caster.side)&&geometry.edgeDistance(caster,p)<=s.alcance);
  const target=fixed?.target?board.pieces.find(p=>p.id===fixed.target):fixed?null:aim;
  return target?.kind==="unit"&&!target.character?[target]:[];
}
// Unidades enemigas aún sin tirar tras el último lanzamiento con éxito, y aliadas alcanzadas.
function spellQueue(){
  const s=activeSpell(),cast=lastCast();
  if(!SPELLS[s.id]?.attacks||!cast?.success)return null;
  const since=board.rolls.slice(0,board.rolls.indexOf(cast));
  const done=new Set(since.filter(d=>d.shot?.spell===s.id&&!d.shot.save).map(d=>d.shot.target));
  // Armadura pendiente del último blanco: hay que tirarla antes de pasar al siguiente.
  const last=since.find(d=>d.shot?.spell===s.id);
  const waiting=!!(last&&!last.shot.save&&last.shot.armour&&last.exitos&&(!last.shot.salvo||assists.pendingShot(board,last.shot)));
  const caster=cast.spell.caster?board.pieces.find(p=>p.id===cast.spell.caster):origin;
  const prior={casts:board.turn.casts?.slice(0,-1)};
  const hit=spellTargets(s,cast).filter(p=>!done.has(p.id)&&!assists.repeated(prior,s.id,[p.id]));
  const enemy=p=>p.side&&caster?.side&&!battle.allied(p.side,caster.side)&&caster.kind==="unit";
  return {enemies:hit.filter(enemy),friends:hit.filter(p=>!enemy(p)),done:done.size,waiting,caster};
}
// Contra unidades enemigas, los ataques del hechizo siguen el flujo del disparo: impactos,
// armadura (salvo los que la ignoran) y retroceso si la ficha lo admite. Rayos y áreas se
// resuelven unidad a unidad. Sin blanco enemigo, se tiran como dados sueltos.
$("spell-attacks").onclick=()=>{
  const s=activeSpell(),fx=SPELLS[s.id],queue=spellQueue();
  if(!queue||queue.waiting)return;
  const target=queue.enemies[0],caster=queue.caster;
  if(target&&caster){
    const u=profileOf(target).unit||target.stats,save=parseInt(u?.armadura,10)||0;
    const cover=s.id==="hail-of-destruction"||!["Infantería","Artillería"].includes(target.tipo)?4:target.fortified?6:target.defended?5:4;
    shoot(fx.attacks,cover,{source:caster.id,target:target.id,from:caster.label,to:target.label,range:Math.max(1,Math.min(360,s.alcance||1)),
      distance:Math.min(500,geometry.separation(caster,target)),armour:fx.armour==="ignore"||save>6?0:save,save:false,spell:s.id});
  }else{castStart=rollMark();$("dice-target").value=4;roll(fx.attacks)}
  renderBoard(false);
};
$("spell-note").onclick=()=>{
  const s=activeSpell(),fx=SPELLS[s.id],cast=lastCast();
  if(!fx?.until||!cast?.success)return;
  const target=aim?.label?" → "+aim.label:"";
  dispatch("note",{text:(spellName(s)+target+" · "+(fx.remind||fx.fx)).slice(0,240),until:fx.until});
  castStart=rollMark();
  renderBoard(false);renderScore();notify("Efecto anotado en Partida.");
};
for(const id of ["pace","sight","defender","ignore-fort"])$(id).oninput=()=>renderBoard(false);
$("pace").onchange=()=>{$("pace").value=pace();renderBoard(false)};
const pace=()=>Math.min(200,Math.max(1,+$("pace").value||1));
const mode=()=>$("charge-mode").value;
function renderManeuverLabels(){
  const evade=mode()==="evade";
  $("pace-label").textContent=tr(evade?"Evadir (cm)":"Paso (cm)");
  $("charge-go").textContent=tr(evade?"Evadir":"Cargar");
  for(const opt of $("defender").options)opt.textContent=opt.value==="-1"?tr("Automática"):(english?"Stand ":tr("Peana "))+(+opt.value+1);
}
function maneuverOptions(){
  const evade=mode()==="evade";
  $("sight").parentElement.hidden=mode()==="order";
  $("defender").parentElement.hidden=evade;
  renderManeuverLabels();
  $("charge-rule").href="https://warmaster.info/en/revolution/rules/"+(mode()==="order"?"movement#the-charge":
    evade?"movement#the-evade":"command#initiative-movement");
  if(attacker){
    const limits=battle.paces(attacker,board.turn,board);
    $("pace").value=evade?limits.full:limits.charge;
  }
}
$("charge-mode").onchange=()=>{maneuverOptions();renderBoard(false)};
const compactBoard=matchMedia("(max-width:980px)");
let zoom=1,focusedSide;
function layoutZoom(){
  const wrap=$("board-wrap");
  if(!wrap.clientWidth)return;
  const base=compactBoard.matches||document.body.classList.contains("hud")?Math.min(wrap.clientWidth,wrap.clientHeight*board.w/board.h):wrap.clientWidth;
  $("board").style.width=base*zoom+"px";
}
new ResizeObserver(layoutZoom).observe($("board-wrap"));
function setZoom(next,focus=selPiece()) {
  const wrap=$("board-wrap"),svg=$("board");
  const x=focus?viewRatio(focus.x/board.w):wrap.scrollWidth<=wrap.clientWidth ? .5 : (wrap.scrollLeft+wrap.clientWidth/2)/svg.clientWidth;
  const y=focus?viewRatio(focus.y/board.h):wrap.scrollHeight<=wrap.clientHeight ? .5 : (wrap.scrollTop+wrap.clientHeight/2)/svg.clientHeight;
  resizeTable(next);
  if(tool==="move")renderBoard(false);
  wrap.scrollTo(svg.clientWidth*x-wrap.clientWidth/2,svg.clientHeight*y-wrap.clientHeight/2);
}
function resizeTable(next){
  zoom=Math.min(6,Math.max(1,next));
  layoutZoom();
  $("zoom-out").disabled=zoom===1;
  $("zoom-in").disabled=zoom===6;
  $("fit").textContent=Math.round(zoom*100)+" %";
}
// Trabajar en coordenadas de pantalla también con la mesa girada. El SVG puede
// estar centrado dentro del marco en móvil, con márgenes que varían al ampliar.
(()=>{
  const wrap=$("board-wrap"),svg=$("board"),touches=new Map();
  let gesture,previous;
  function anchor(x,y){
    const box=svg.getBoundingClientRect();
    return {u:(x-box.left)/box.width,v:(y-box.top)/box.height};
  }
  function focus(next,{u,v},x,y){
    resizeTable(next);
    const box=svg.getBoundingClientRect();
    wrap.scrollBy(box.left+box.width*u-x,box.top+box.height*v-y);
  }
  wrap.addEventListener("wheel",e=>{
    if(!e.deltaY||e.altKey||e.shiftKey)return;
    e.preventDefault();
    if(drag||pan||touches.size)return;
    const px=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?wrap.clientHeight:1);
    focus(zoom*Math.exp(-Math.max(-200,Math.min(200,px))*.0025),
      anchor(e.clientX,e.clientY),e.clientX,e.clientY);
  },{passive:false});
  function pair(){
    const [a,b]=touches.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,geometry.distance(a,b))};
  }
  function track(e){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  }
  wrap.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="touch")return;
    if(!touches.size)previous=selected;
    track(e);
    if(!svg.contains(e.target)||touches.size>1)wrap.setPointerCapture(e.pointerId);
    if(touches.size<2&&!gesture)return;
    e.preventDefault();e.stopPropagation();
    if(touches.size!==2)return;
    cancelDrag();
    if(tool==="move"&&previous!==selected){
      selected=previous;renderBoard(false);
    }
    const {x,y,d}=pair();
    gesture={start:anchor(x,y),scale:zoom/d};
  },true);
  wrap.addEventListener("pointermove",e=>{
    if(!touches.has(e.pointerId))return;
    track(e);
    if(!gesture)return;
    e.preventDefault();e.stopPropagation();
    if(touches.size!==2)return;
    const {x,y,d}=pair();
    focus(gesture.scale*d,gesture.start,x,y);
  },true);
  function finish(e){
    if(!touches.delete(e.pointerId)||!gesture)return;
    e.stopPropagation();
    if(touches.size===2){
      const {x,y,d}=pair();
      gesture={start:anchor(x,y),scale:zoom/d};
    }
    if(!touches.size)gesture=null;
  }
  for(const name of ["pointerup","pointercancel","lostpointercapture"])wrap.addEventListener(name,finish,true);
  window.addEventListener("blur",()=>{touches.clear();gesture=null;cancelDrag()});
})();
function focusTroops(side) {
  const troops=battle.troops(board,side);
  if(!troops.length){
    if(battle.troops(board,opponent(side)).length)return focusTroops(opponent(side));
    return setZoom(1);
  }
  focusedSide=side;
  const center=key=>troops.reduce((sum,p)=>sum+p[key],0)/troops.length;
  const wrap=$("board-wrap");
  const ratio=Math.max(board.w/wrap.clientWidth,board.h/wrap.clientHeight);
  setZoom(Math.max(1.5,Math.round(ratio*12)/2),{x:center("x"),y:center("y")});
}
function centerPiece(p) {
  const wrap=$("board-wrap"),svg=$("board");
  wrap.scrollTo(svg.clientWidth*viewRatio(p.x/board.w)-wrap.clientWidth/2,svg.clientHeight*viewRatio(p.y/board.h)-wrap.clientHeight/2);
}
$("focus-side").onclick=()=>focusTroops(focusedSide?opponent(focusedSide):board.turn.active);
$("zoom-out").disabled=true;
$("zoom-in").onclick=()=>setZoom(zoom+.5);
$("zoom-out").onclick=()=>setZoom(zoom-.5);
$("fit").onclick=()=>setZoom(1);
function addAccessory(options) {
  const wrap=$("board-wrap"),svg=$("board");
  const x=wrap.scrollWidth<=wrap.clientWidth?board.w/2:(wrap.scrollLeft+wrap.clientWidth/2)*board.w/svg.clientWidth;
  const y=wrap.scrollHeight<=wrap.clientHeight?board.h/2:(wrap.scrollTop+wrap.clientHeight/2)*board.h/svg.clientHeight;
  resetSelection();
  const p=mkPiece({x:viewRatio(x/board.w)*board.w,y:viewRatio(y/board.h)*board.h,side:"n",...options});
  while(board.pieces.some(old=>accessory(old)&&geometry.distance(old,p)<3)&&p.y<board.h-6)p.y+=5;
  board.pieces.push(p);selected=p.id;renderBoard();
}
for(const btn of $("tokens").children){
  const token=btn.textContent;
  const [glyph,color]=tokenTypes[token];
  btn.innerHTML=`<span aria-hidden="true" style="background:${color}">${glyph}</span>${token}`;
  btn.onclick=()=>addAccessory({kind:"marker",label:token,token});
}
for(const btn of $("rulers").children){
  btn.onclick=()=>addAccessory({kind:"ruler",label:btn.textContent,length:parseInt(btn.textContent,10)});
}
$("quick-left").onclick=()=>rotate(-15);
$("quick-right").onclick=()=>rotate(15);
$("quick-delete").onclick=()=>$("piece-del").click();
document.addEventListener("keydown",ev=>{
  if($("view-board").hidden||!accessory(selPiece())||document.querySelector("dialog[open]"))return;
  if(ev.target.matches("input,select,textarea"))return;
  if(ev.key==="Delete"||ev.key==="Backspace"){ev.preventDefault();$("quick-delete").click()}
});
function resetSelection(next="move") {
  if(next==="charge"&&tool!=="charge"){$("charge-mode").value="order";$("evade-heading").value="";$("support-edge").value="0"}
  openPanel("table",false);
  tracing=null;
  draft=[];tool=next;selected=null;measurePts=[];origin=aim=attacker=enemy=null;
  $("measure-readout").hidden=true;
  $("shot-options").hidden=tool!=="shoot";
  $("spell-options").hidden=tool!=="spell";
  // Los botones de un hechizo solo responden a lanzamientos posteriores a abrir la plantilla.
  castStart=rollMark();
  $("charge-options").hidden=tool!=="charge";
  if(tool==="charge")maneuverOptions();
  $("reset-tool").hidden=tool==="move"||tool==="route"||tool==="shoot";
  $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>';
  for(const btn of document.querySelectorAll(".tool")){
    btn.classList.toggle("active",btn.dataset.tool===tool);
    btn.setAttribute("aria-pressed",btn.dataset.tool===tool);
  }
}
function selectAttacker(p) {
  attacker=p;enemy=null;zoneDie=null;
  $("evade-pair").replaceChildren();$("evade-turn").value="0";$("evade-shape").value=$("evade-heading").value="";
  for(const id of checkMoves)$(id).checked=false;
  $("first-stand").replaceChildren(new Option(tr("Automática"),"-1"),...geometry.stands(p).map(s=>new Option(tr("Peana ") + (s.i+1),s.i)));
  $("support-charge").replaceChildren(new Option("—",""));
  maneuverOptions();
  $("sight").value="front";
  $("ignore-fort").checked=false;
  $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>';
}
for(const btn of document.querySelectorAll(".tool"))btn.onclick=()=>{
  const sourcePiece=tool==="charge"?attacker:tool==="shoot"||tool==="spell"?origin:null;
  const manual=btn.dataset.tool==="move"&&sourcePiece&&board.pieces.includes(sourcePiece)?sourcePiece:null;
  const p=selPiece();
  resetSelection(btn.dataset.tool);
  if(manual){
    selected=manual.id;
    openPanel("piece",false);
  }
  if(tool==="spell"){
    manualSpell=false;
    loadSpells(p?.army||rules.army(current)?.slug||"empire");
    if(p?.kind==="unit")origin=p;
  }
  if(tool==="charge"&&p?.kind==="unit"&&!p.character)selectAttacker(p);
  if(tool==="brigade"&&battle.eligible(p))draft=battle.members(board,p);
  renderBoard(false);
};
$("reset-tool").onclick=()=>{resetSelection(tool);renderBoard(false)};
function useTool(pt,p) {
  if(tool==="shoot")return chooseShotTarget(p);
  if(tool==="brigade"){toggleDraft(p);return}
  if(accessory(p))p=null;
  if(tool==="spell"){
    if(!origin){
      origin=p?.kind==="unit"?p:pt;
      if(!manualSpell&&origin.character&&origin.army&&origin.army!==spellArmy().slug)loadSpells(origin.army);
    }else aim=p?.shape==="route"?pt:p||pt;
  }else{
    if(!p||p.kind!=="unit"||p.character)return notify("Selecciona una unidad de tropas.");
    // Tocar otra unidad propia cambia el atacante en lugar de bloquear la herramienta.
    if(!attacker||enemy||battle.allied(p.side,attacker.side)&&p.side!=="n")selectAttacker(p);
    else if(p.side==="n"||attacker.side==="n")return notify("Elige una unidad del bando contrario.");
    else {
      enemy=p;zoneDie=null;
      $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>'+geometry.stands(p).map(s=>`<option value="${s.i}">${english?"Stand":tr("Peana")} ${s.i+1}</option>`).join("");
    }
  }
  renderBoard(false);
}
const outline=(p,color)=>geometry.parts(p).map(part=>polygon(geometry.contour(part),color)).join("");
function castReady(s){
  if(s.forma==="Sin plantilla")return true;
  if(!origin)return false;
  if(["Contacto","Área","Libre"].includes(s.forma))return true;
  if(s.forma==="Bosque")return aim?.kind==="terrain"&&geometry.terrainAs(aim)==="Bosque";
  return !!aim&&(s.forma!=="Rayo"||geometry.distance(origin,aim)>0);
}
$("spell-back").onclick=()=>{
  if(aim)aim=null;else origin=null;
  renderBoard(false);
};
$("spell-cancel").onclick=()=>document.querySelector('[data-tool="move"]').click();
const castPoint=p=>p?(p.label?p.label+" ":"")+"("+p.x.toFixed(1)+", "+p.y.toFixed(1)+") cm":"—";
function castRequest(){
  const s=activeSpell(),end=s.forma==="Rayo"&&origin?beamEnd(s):null;
  return {army:spellArmy().slug,id:s.id,from:castPoint(origin),to:castPoint(aim),modifier:$("cast-mod").valueAsNumber,
    ...(origin?.id?{caster:origin.id}:{}),...(aim?.kind==="unit"?{target:aim.id}:{}),...(end?{end}:{})};
}
let pendingCast;
$("spell-cast").onclick=()=>{
  if(!castReady(activeSpell()))return;
  $("cast-mod").value=0;
  pendingCast=castRequest();
  $("cast-title").textContent=spellName(activeSpell())+" · "+activeSpell().tirada;
  $("cast-route").textContent=spellRoute(pendingCast);
  $("cast-check").textContent=(origin?.kind==="unit"&&origin.tipo!=="Hechicero"?tr("Verifica que puede lanzar este hechizo.")+" ":"")+$("tool-help").textContent+
    (dispeller(origin?.side)?" · "+tr("El rival puede disipar con 4+ si el lanzador está a 50 cm o menos."):"")+
    (repeatedSpell()?" · "+tr("Esta unidad ya ha recibido este hechizo en el turno."):"")+
    (castAgain()?" · "+tr("Este hechicero ya ha lanzado un hechizo en la fase. Solo Teletransporte u objetos mágicos permiten otro."):"");
  $("cast-dialog").showModal();
};
$("cast-confirm").onclick=()=>{
  if(!$("cast-mod").reportValidity())return;
  $("cast-dialog").close();
  const spell=castRequest();
  if(tool!=="spell"||!castReady(activeSpell())||spell.from!==pendingCast.from||spell.to!==pendingCast.to||
    spell.caster!==pendingCast.caster||spell.target!==pendingCast.target)return notify("La pieza ha cambiado.");
  castStart=rollMark();
  if(online?.active)return online.send({type:"spell",spell});
  recordRoll(assists.cast(DATA,spell,dice(1)[0]));
  renderBoard(false);
};
function spellOverlay(help) {
  const s=activeSpell(),r=s.alcance;
  $("spell-link").href=source(spellArmy().slug)+"#"+s.id;
  const details=[(locale==="pt"?spellName(s):s.nombre)+" ("+s.tirada+")",s.forma==="Objetivo"&&english?"Target":tr(s.forma),r?(s.forma==="Área"?tr("Radio")+" ":s.forma==="Rayo"?tr("Longitud")+" ":"")+r+" cm":null,tr(s.nota),s.forma==="Bosque"?tr("10 cm desde el borde"):null,
    s.forma==="Ilusión"?tr("Más de 20 cm de los enemigos"):null].filter(Boolean);
  const ready=castReady(s);
  const step=ready?"Revisa la plantilla":!origin?"Elige al lanzador":"Señala el objetivo";
  $("spell-info").textContent=tr(step)+" · "+details.join(" · ");
  $("spell-back").hidden=!origin;
  $("spell-cast").textContent=tr("Lanzar")+" · 1D6 · "+s.tirada;
  $("spell-cast").disabled=!ready;
  const fx=SPELLS[s.id],cast=lastCast();
  $("spell-effect").textContent=(english?fx?.en:tr(fx?.fx))||"";
  const queue=spellQueue(),next=queue?.enemies[0];
  // Tras resolver todos los blancos enemigos ya no queda nada que tirar.
  $("spell-attacks").hidden=!queue||queue.waiting||!next&&queue.done>0;
  if(fx?.attacks)$("spell-attacks").textContent=tr("Ataques")+" "+fx.attacks+"D6 · 4+"+(next&&queue.enemies.length+queue.done>1?" · "+pieceLabel(next):"");
  if(queue?.friends.length)$("spell-effect").textContent+=" "+tr("También alcanza a")+" "+queue.friends.map(p=>pieceLabel(p)).join(", ")+". "+tr("Tira sus ataques con Dados.");
  $("spell-note").hidden=!(fx?.until&&cast?.success);
  $("reset-tool").hidden=true;
  if(s.forma==="Sin plantilla"){help.textContent=tr("Este efecto no requiere medir distancias.");return ""}
  if(!origin){help.textContent=tr("Toca al lanzador o el punto de origen de la plantilla.");return ""}
  let svg=dot(origin);
  const prefix=origin.label?pieceLabel(origin)+" · ":"";
  if(s.forma==="Contacto"){
    help.textContent=prefix+tr("Sin alcance a distancia. Comprueba la unión a la unidad y el contacto según la regla.");
    return svg+(origin.kind?outline(origin,"#dfbcff"):"");
  }
  if(r)svg+=ring(origin,r,s.forma==="Área");
  if(s.forma==="Rayo"){
    const end=beamEnd(s);
    if(!end){help.textContent=tr("Elige otra dirección.");return svg}
    svg+=line(origin,end,"#fcdda2",.7)+dot(end);
    const crossed=board.pieces.filter(p=>p.kind==="unit"&&p!==origin&&geometry.crosses(origin,end,p,1e-6));
    for(const p of crossed)svg+=outline(p,"#ffda88");
    help.textContent=prefix+(locale==="pt"?`Toque para apontar o raio de ${r} cm. Atravessa ${countText(crossed.length)}. Verifique onde o terreno o bloqueia.`:english?`Tap to aim the ${r} cm beam. Crosses ${countText(crossed.length)}. Check where terrain stops it.`:`Toca para apuntar el rayo de ${r} cm. Cruza ${countText(crossed.length)}. Comprueba dónde lo detiene el terreno.`);
    return svg;
  }
  if(s.forma==="Área"){
    help.textContent=(english?"Affected units highlighted within ":tr("Unidades resaltadas en un radio de "))+r+" cm.";
    for(const p of board.pieces){
      if(p.kind==="unit"&&p!==origin&&geometry.edgeDistance(origin,p)<=r)
        svg+=outline(p,"#e2cbff");
    }
  }
  if(s.forma==="Área"&&!aim)return svg;
  if(!aim||s.forma==="Bosque"&&(aim.kind!=="terrain"||geometry.terrainAs(aim)!=="Bosque")){
    help.textContent=prefix+(s.forma==="Bosque"?tr("Toca el bosque objetivo."):tr("Toca un objetivo para medir desde el centro del lanzador hasta el borde más cercano."));
    return svg;
  }
  const contour=aim.kind?geometry.contour(aim):[aim];
  const d=aim.kind?geometry.edgeDistance(origin,aim):geometry.distance(origin,aim);
  const ok=!r||d<=r;
  if(s.forma==="Bosque")svg+=`<polygon points="${contour.map(point).join(" ")}" stroke="#e0b0ff" stroke-linejoin="round" stroke-width="20" fill="#e0b0ff" opacity=".34"/>`;
  svg+=line(origin,aim,ok?"#caf2cf":"#ff8b79")+dot(aim);
  help.textContent=prefix+(aim.label&&aim.kind==="unit"?pieceLabel(aim)+" · ":"")+cm(d)+(ok?tr(" · En alcance"):tr(" · Fuera de alcance"))+tr(" · Medido desde el origen al borde. Comprueba las condiciones del hechizo.");
  return svg;
}
function reactions(){
  return geometry.initiativeTargets(board,attacker,$("sight").value==="all",$("ignore-fort").checked,$("ignore-barrier").checked);
}
function canChooseHeading(){
  return attacker?.tipo==="Caballería"&&board.variants?.lightHorse&&
    parseInt(attacker.armour??profileOf(attacker).unit?.armadura??attacker.stats?.armadura,10)===6;
}
$("evade-heading").oninput=()=>{renderBoard(false);maneuverAdvice()};
function currentCharge(){
  if(tool!=="charge"||!battle.eligible(attacker)||!battle.eligible(enemy)||
     battle.allied(attacker.side,enemy.side)||!board.pieces.includes(attacker)||!board.pieces.includes(enemy))return null;
  const manual=+$("defender").value,evade=mode()==="evade";
  const plan=evade?geometry.evadePlan(board,attacker,enemy,pace(),$("burst").checked,canChooseHeading()?$("evade-heading").valueAsNumber:null,
    {pair:$("evade-pair").value,turn:$("evade-turn").valueAsNumber,formation:$("evade-shape").value}):
    geometry.chargePlan(board,attacker,enemy,pace(),manual,{
      first:+$("first-stand").value,pinned:$("pinned-edge").checked,stagger:$("stagger").checked,slide:$("slide-edge").checked,blocked:$("blocked-edge").checked,die:zoneDie
    });
  const limits=battle.paces(attacker,board.turn,board);
  let issue=battle.maneuverIssue(board,attacker,mode());
  if(online?.active&&attacker.side!==online.side)issue=tr("Solo puedes mover tus tropas");
  if(!issue&&!evade&&manual!==-1&&manual!==plan.b.i)issue=tr("Elige otra peana objetivo");
  if(!issue&&board.pieces.some(p=>battle.eligible(p)&&!battle.allied(p.side,attacker.side)&&geometry.separation(attacker,p)<1e-7))
    issue=tr("La unidad ya está en contacto con el enemigo");
  if(!issue&&mode()!=="order"){
    const targets=reactions();
    if(!targets.includes(enemy))issue=targets.length?tr("Reacciona al más cercano · ")+targets.map(p=>pieceLabel(p)).join(" / "):
      tr("Sin enemigos visibles a 20 cm o menos");
  }
  if(evade&&!issue&&!$("evade-turn").validity.valid)issue=tr("Gira entre −180° y 180°.");
  const max=evade?limits.full:limits.charge;
  if(!issue&&(evade||limits.flying)&&pace()>max)issue=tr("Máximo ")+max+" cm";
  if(!issue&&(!$("pace").validity.valid||!$("pace").value))issue=tr("Indica un paso válido");
  const support=board.pieces.find(p=>p.id===$("support-charge").value);
  if(!evade&&support){
    const end={...attacker,...plan.pose};
    const back=geometry.dims(end)[1]/2+geometry.dims(support)[1]/2;
    const side=+$("support-edge").value;
    const dx=side*(geometry.dims(end)[0]+geometry.dims(support)[0])/2;
    const dest={...support,...geometry.world(end,dx,side?0:back),rot:end.rot};
    const paths=geometry.travel(support,dest);
    const length=Math.max(...paths.map(p=>p.cm));
    const others=board.pieces.filter(p=>p!==attacker&&p!==support&&(battle.eligible(p)||p.kind==="terrain"));
    plan.support={unit:support,dest,paths,length};
    if(!possibleSupports().includes(support)||geometry.separation(end,dest)>1e-6||geometry.overlap(end,dest)||
      others.some(p=>battle.eligible(p)&&!battle.allied(p.side,dest.side)&&geometry.separation(p,dest)<1e-6)||
      length>battle.paces(support,board.turn,board).move+1e-6||geometry.routeIssue(board,dest,paths,others))
      issue=tr("Revisa el apoyo de infantería");
  }
  plan.reason=[issue,plan.reason].filter(Boolean).map(tr).join(" · ");
  return plan;
}
$("charge-go").onclick=()=>{
  const plan=currentCharge();
  if(!plan||plan.reason||drag)return renderBoard(false);
  if(!online?.active)battle.rememberFlyers(board);
  const entries=captureGroup(attacker),brigade=attacker.brigade,id=attacker.id;
  Object.assign(entries[0].before,{maneuver:attacker.maneuver,formation:attacker.formation,layout:attacker.layout,poses:attacker.poses});
  const stats=profileOf(attacker).unit||attacker.stats;
  const light=board.variants?.lightFoot&&attacker.tipo==="Infantería"&&[0,6].includes(parseInt(stats?.armadura,10)||0)&&!!stats?.ataques?.split("/")[1];
  const checks=light&&plan.through?.length&&!online?.active?dice(plan.through.length):[];
  if(light&&online?.active&&plan.through?.length)notify("Revisa la confusión de cada unidad atravesada con 1D6 a 6+.");
  for(const [i,p] of (plan.through||[]).entries()){
    if(light&&checks[i]!==6)continue;
    let entry=entries.find(e=>e.p===p);
    if(!entry){entry={p,before:moves.pose(p),extra:true};entries.push(entry)}
    entry.before.confused=p.confused;p.confused=true;
  }
  if(plan.support){
    const {unit,dest}=plan.support;
    if(!entries.some(e=>e.p===unit))entries.push({p:unit,before:{...moves.pose(unit),maneuver:unit.maneuver,formation:unit.formation,layout:unit.layout,poses:unit.poses},extra:true});
    else Object.assign(entries.find(e=>e.p===unit).before,{maneuver:unit.maneuver,formation:unit.formation,layout:unit.layout,poses:unit.poses});
    Object.assign(unit,moves.pose(dest));unit.maneuver=mode();
  }
  battle.detach(board,attacker);
  if(mode()!=="evade")regularize(attacker);
  Object.assign(attacker,plan.pose);
  attacker.maneuver=mode();
  moves.recordGroup(entries,brigade);
  if(checks.length)recordRoll({dados:checks,objetivo:6,exitos:checks.filter(d=>d===6).length});
  resetSelection();
  selected=id;
  openPanel("piece",false);
  renderBoard();
};
// Si la carga no es posible, prueba cada opción del diálogo sin activarla y sugiere
// las que la resolverían. El jugador decide; Mover sigue disponible.
const chargeOptions=[["stagger","Filas escalonadas"],["slide","Contacto desplazado"],["pinned","Objetivo fijado"],["blocked","Borde más próximo bloqueado"]];
function chargeAlternatives(){
  if(mode()==="evade"||!attacker||!enemy)return [];
  const base={first:+$("first-stand").value,pinned:$("pinned-edge").checked,stagger:$("stagger").checked,slide:$("slide-edge").checked,blocked:$("blocked-edge").checked,die:zoneDie};
  const plan=opt=>geometry.chargePlan(board,attacker,enemy,pace(),+$("defender").value,opt);
  if(!plan(base).reason)return [];
  return chargeOptions.filter(([key])=>!base[key]&&!plan({...base,[key]:true}).reason).map(([,label])=>tr(label));
}
function chargeOverlay(help) {
  $("charge-detail").disabled=!attacker;
  $("ignore-fort").parentElement.hidden=mode()==="order"||!attacker||!board.pieces.some(p=>
    !battle.allied(p.side,attacker.side)&&p.fortified&&["Infantería","Artillería"].includes(p.tipo));
  if(!attacker||!enemy)coach?.resetPath();
  if(!attacker){help.textContent=tr("Elige la maniobra y toca tu unidad. El triángulo indica el frente.");return ""}
  const a=attacker;
  let svg=outline(a,"#abf7ff");
  if(!enemy){
    if(mode()!=="order"){
      const targets=reactions();
      for(const p of targets)svg+=outline(p,"#ffcc7e");
      help.textContent=tr(battle.maneuverIssue(board,a,mode()))||(targets.length?
        tr("Toca el enemigo resaltado · ")+targets.map(p=>pieceLabel(p)+tr(" a ")+cm(geometry.separation(a,p))).join(" / "):
        tr("Sin enemigos visibles a 20 cm o menos. Revisa la visión."));
    }else help.textContent=pieceLabel(a)+tr(" · Selecciona una unidad enemiga. Hace falta visión frontal.");
    return svg;
  }
  const result=currentCharge();
  if(!result){help.textContent=tr("Reinicia y selecciona dos tropas de bandos opuestos.");return svg}
  const {b,zone,dest,angle,line:los,longest,gap,reason,paths}=result;
  $("charge-go").hidden=!!reason;
  svg+=coach?.highlight(result)||"";
  const color=reason?"#ffbe82":"#aefaca";
  if(mode()==="evade"){
    help.textContent=[reason||tr("Evasión posible"),result.through.length?tr("Confusión")+" · "+result.through.map(p=>pieceLabel(p)).join(", "):null,cm(longest),a.brigade?tr("Se separará de la brigada"):null,
      tr("Ajusta los cm para alejarte de ")+pieceLabel(enemy)+tr(" en línea recta.")].filter(Boolean).join(" · ");
    for(const path of paths)svg+=polygon(geometry.corners(path.to),color)+line(path.from,path.to,color,path.from.i===result.first ? .45 : .14);
    return svg+outline(enemy,"#ffcc7e")+polygon(geometry.corners(geometry.stands(enemy)[result.target]),"#ffcc7e");
  }
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const pt=geometry.world(b,sx*b.w/2,sy*b.h/2);
    svg+=line(pt,geometry.world({...pt,rot:b.rot},sx*320,sy*320),"#fce5ac",.23);
  }
  svg+=polygon(geometry.corners(b),"#ffcc7e");
  for(const path of paths)svg+=polygon(geometry.corners(path.to),color)+(path.via?
    polygon(geometry.corners(path.via),color)+line(path.from,path.via,color,.14)+line(path.via,path.to,color,.14):line(path.from,path.to,color,.14));
  if(result.support)svg+=outline(result.support.dest,"#afcfff")+line(result.support.unit,result.support.dest,"#afcfff");
  const shooters=result.contacts.filter(p=>(profileOf(p).unit?.ataques||p.stats?.ataques||"").includes("/"));
  const extra=result.contacts.filter(t=>t!==enemy);
  const alternatives=reason?chargeAlternatives():[];
  svg+=`<g stroke-dasharray="1 .6">${line(result.a,dest,color,.45)}</g>`;
  if(los)svg+=line(los.from,los.to,"#bcf7ff",.2);
  help.textContent=[reason||tr("Carga en alcance"),`${cm(longest)} / ${pace()} cm`,
    !reason&&mode()==="order"&&!board.turn.orders.some(o=>o.units.includes(a.id))?tr("Confirma la orden en mesa"):null,
    !reason&&a.brigade?tr("Se separará de la brigada"):null,pieceLabel(a)+" → "+pieceLabel(enemy),`${english?"stand":tr("peana")} ${result.a.i+1} → ${b.i+1}`,
    tr(zone.name)+(zone.tie?" / "+tr(zone.tie):""),`${english?"angle":tr("ángulo")} ${Math.round(angle)}°`,`${english?"gap":tr("separación")} ${cm(gap)}`,
    extra.length?tr("Contactos adicionales")+": "+extra.map(p=>pieceLabel(p)).join(", "):null,
    shooters.length?tr("Revisar disparo defensivo")+": "+shooters.map(p=>pieceLabel(p)).join(", "):null,
    zone.i%4?tr("Revisar envolvente tras los disparos"):null,
    result.offset?tr("Desplazamiento")+" "+cm(result.offset):null,
    result.bent?tr("Rodeo")+" · "+result.bent+" "+tr("Peanas"):null,
    result.support?tr("Apoyo de infantería")+" "+cm(result.support.length):null,
    reason&&alternatives.length?tr("Prueba en Opciones")+": "+alternatives.join(", "):null,
    reason?tr("Usa Mover para resolverlo a mano."):tr("Verifica la visión y el paso de las peanas.")].filter(Boolean).join(" · ");
  return svg;
}
function overlay() {
  const help=$("tool-help");
  $("charge-go").hidden=true;
  let svg="";
  if(tool==="route")svg=tracePreview(help);
  else if(tool==="shoot")svg=shotOverlay(help);
  else if(tool==="spell")svg=spellOverlay(help);
  else if(tool==="charge")svg=chargeOverlay(help);
  else if(tool==="move"){
    const p=selPiece();
    if(p?.kind==="unit")svg=turnArcs(p)+standGaps(p);
    const info=p?.kind==="unit"?battle.paces(p,board.turn,board):null;
    help.textContent=info?[pieceLabel(p),p.maneuver?(p.maneuver==="evade"?tr("Ha evadido"):tr("Ha cargado")):
      tr("Paso ordinario ")+cm(info.move)+(p.spent!==undefined?" · "+tr("Disponible")+" "+cm(Math.max(0,info.move-p.spent)):""),p.road?(english?"Road +1 · extra half move":tr("Carretera +1 · medio paso extra")):null,p.stream?(english?"Stream −1":tr("Arroyo −1")):null,p.character?tr("Mueve al final del mando"):null].filter(Boolean).join(" · "):
      p?pieceLabel(p)+tr(" · Abre Pieza para editar."):
      (zoom>1?tr("Arrastra el fondo para desplazarte. Pulsa el porcentaje para encajar."):
        board.showGrid===false?tr("Arrastra para mover. Usa Medir para ver distancias."):tr("Arrastra para mover. Cada cuadro mide 10 cm."));
  }else help.textContent=tr("Toca dos puntos para medir la distancia.");
  return `<g pointer-events="none" id="overlay">${svg}</g>`;
}
// Arco que recorre la esquina más alejada de cada peana en el último giro de la unidad.
function turnArcs(p){
  const change=moves.last(p);
  if(!change||Math.abs(((change.after.rot-change.before.rot)%360+540)%360-180)<1e-6)return "";
  return geometry.stride({...p,...change.before},p).map(s=>{
    if(!s.pivot)return "";
    const from=geometry.corners(s.from),to=geometry.corners(s.to);
    const i=from.reduce((best,pt,j)=>geometry.distance(pt,s.pivot)>geometry.distance(from[best],s.pivot)?j:best,0);
    const r=geometry.distance(from[i],s.pivot);
    return `<path d="M${point(from[i])} A${r} ${r} 0 ${Math.abs(s.turn)>180?1:0} ${s.turn>0?1:0} ${point(to[i])}" fill="none" stroke="#ffd36e" stroke-width=".35" stroke-dasharray="1 .6"/>`+dot(to[i]);
  }).join("");
}
// Peanas separadas del resto de su unidad: se marca la distancia a la peana más cercana.
// El orden de las peanas no importa, porque la reforma permite colocarlas en cualquier casilla.
function standGaps(p){
  const list=geometry.stands(p);
  if(list.length<2)return "";
  return list.map((s,i)=>{
    const near=list.filter((_,j)=>j!==i).reduce((a,b)=>geometry.separation(s,a)<=geometry.separation(s,b)?a:b);
    const gap=geometry.separation(s,near);
    return gap>.05?line(s,near,"#ff7666",.4)+`<text x="${(s.x+near.x)/2}" y="${(s.y+near.y)/2-1}" font-size="2.2" fill="#ff7666" text-anchor="middle">${gap.toFixed(1)}</text>`:"";
  }).join("");
}
function openPanel(name,open=true) {
  $("dock").classList.toggle("open",open);
  for(const btn of $("panels").children){
    const active=btn.dataset.panel===name;
    btn.classList.toggle("active",active);
    btn.setAttribute("aria-pressed",active);
    $("panel-"+btn.dataset.panel).hidden=!active;
  }
  $("drawer").scrollTop=0;
}
for(const btn of $("panels").children)btn.onclick=()=>{
  const hide=btn.classList.contains("active")&&$("dock").classList.contains("open");
  openPanel(btn.dataset.panel,!hide);
};
$("close-drawer").onclick=()=>$("dock").classList.remove("open");
document.addEventListener("keydown",ev=>{if(ev.key==="Escape")$("dock").classList.remove("open")});
document.addEventListener("pointerdown",ev=>{
  if(!ev.target.closest("#dock,#roll-overlay"))$("dock").classList.remove("open");
});
function renderPieceIndex() {
  const selectedPiece=selPiece();
  $("panels").querySelector('[data-panel="piece"]').title=selectedPiece?pieceLabel(selectedPiece):tr("Editar pieza");
  const index=$("piece-index");
  const names=board.pieces.map(p=>pieceLabel(p)+" · "+sideName(p.side));
  const key=locale+JSON.stringify(names);
  if(index.dataset.key===key)return;
  index.dataset.key=key;
  index.innerHTML=names.length?`<label>${tr("Localizar pieza")}<select id="find-piece"><option value="">${names.length} ${tr("en mesa")}</option>${names.map((name,i)=>`<option value="${i}">${i+1}. ${esc(name)}</option>`).join("")}</select></label>`:"";
  if(names.length)$("find-piece").onchange=e=>{
    if(!e.target.value)return;
    const p=board.pieces[+e.target.value];
    e.target.value="";
    if(tool==="brigade"){toggleDraft(p);return}
    if(board.terrainLocked&&p.kind==="terrain")return notify("Desbloquea la escenografía para editarla.");
    if(online?.active&&p.kind==="unit"&&p.side!==online.side)return openProfile(p);
    resetSelection();selected=p.id;openPanel("piece");renderBoard(false);
    $("board").querySelector(".selected")?.scrollIntoView({block:"nearest",inline:"nearest"});
  };
}
resetSelection();renderBoard(false);renderDice();

// El modo ampliado es local. Incluir el documento mantiene accesibles los diálogos.
function screenLabel(){
  const wide=document.body.classList.contains("wide-table");
  const button=$("fullscreen");
  button.title=tr(wide?"Salir de pantalla completa":"Pantalla completa");
  button.setAttribute("aria-label",button.title);
  button.setAttribute("aria-pressed",wide);
  button.textContent=wide?"↙":"⛶";
}
function wideTable(on){
  const wrap=$("board-wrap"),svg=$("board");
  const x=(wrap.scrollLeft+wrap.clientWidth/2)/svg.clientWidth;
  const y=(wrap.scrollTop+wrap.clientHeight/2)/svg.clientHeight;
  document.body.classList.toggle("wide-table",on);
  // En pantalla completa la barra de Solo se pliega para dejar sitio a la mesa.
  if(on&&soloMode&&typeof soloUI!=="undefined")soloUI.fold(true);
  screenLabel();
  layoutZoom();
  if(Number.isFinite(x+y))wrap.scrollTo(x*svg.clientWidth-wrap.clientWidth/2,y*svg.clientHeight-wrap.clientHeight/2);
}
function leaveWideTable(){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>wideTable(false));
  wideTable(false);
}
$("fullscreen").onclick=async()=>{
  if(document.body.classList.contains("wide-table"))return leaveWideTable();
  wideTable(true);
  try{await document.documentElement.requestFullscreen?.()}catch{/* La vista ampliada sigue disponible. */}
};
document.addEventListener("fullscreenchange",()=>wideTable(!!document.fullscreenElement));
document.addEventListener("keydown",ev=>{
  if(ev.key==="Escape"&&document.body.classList.contains("wide-table")&&!document.querySelector("dialog[open]"))leaveWideTable();
});

function possibleSupports(){
  if(attacker?.tipo!=="Infantería")return [];
  return battle.troops(board,attacker.side).filter(p=>p!==attacker&&p.tipo==="Infantería"&&
    (!p.brigade||p.brigade===attacker.brigade)&&!battle.maneuverIssue(board,p,mode())&&
    !geometry.overlap(attacker,p)&&geometry.stands(attacker).some(a=>geometry.stands(p).some(b=>{
      const l=geometry.local(a,b);
      return Math.abs(l.x)<.01&&Math.abs(l.y-(a.h+b.h)/2)<.01&&Math.abs(((a.rot-b.rot)%360+540)%360-180)<1;
    })));
}
$("support-edge").onchange=()=>{renderBoard(false);maneuverAdvice()};
$("charge-detail").onclick=()=>{
  const supports=possibleSupports(),field=$("support-charge"),old=field.value;
  field.replaceChildren(new Option(supports.length?"—":tr("Sin unidades disponibles"),""),
    ...supports.map((p,i)=>new Option((i+1)+". "+pieceLabel(p),p.id)));
  if(supports.some(p=>p.id===old))field.value=old;
  field.disabled=!supports.length;
  $("attack-settings").hidden=mode()==="evade";
  $("evade-settings").hidden=mode()!=="evade";
  if(mode()==="evade"){
    const pairs=enemy?geometry.evadePairs(attacker,enemy):[];
    const field=$("evade-pair"),before=field.value;
    field.replaceChildren(...pairs.map(({a,b})=>new Option((a.i+1)+" ↔ "+(b.i+1),a.i+"-"+b.i)));
    if([...field.options].some(o=>o.value===before))field.value=before;
    field.parentElement.hidden=pairs.length<2;
    $("evade-shape").disabled=geometry.stands(attacker).length===1;
  }
  $("evade-heading").parentElement.hidden=mode()!=="evade"||!canChooseHeading();
  $("burst").parentElement.hidden=mode()!=="evade";
  $("ignore-barrier").parentElement.hidden=mode()==="order";
  $("maneuver-dialog").showModal();
  maneuverAdvice();
};
function maneuverAdvice(){
  const plan=currentCharge();
  coach?.paths(plan);
  $("zone-roll").hidden=!plan?.zone?.tie;
  $("maneuver-advice").textContent=[$("tool-help").textContent,
    plan?.paths.map(p=>(p.from.i+1)+(p.via?" ↱ ":" → ")+cm(p.cm)).join(" / "),
    zoneDie?tr("Desempate de zonas")+" · "+zoneDie:null].filter(Boolean).join(" · ");
}
$("maneuver-dialog").onchange=()=>{renderBoard(false);maneuverAdvice()};
$("zone-roll").onclick=()=>{
  if(!currentCharge()?.zone?.tie)return;
  $("maneuver-dialog").close();
  if(online?.active)return online.send({type:"dice",count:1,target:4,topic:"zone"});
  recordRoll({dados:dice(1),objetivo:4,topic:"zone"});
};
