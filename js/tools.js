"use strict";

let origin=null, aim=null, attacker=null, enemy=null;
const spellArmy=()=>DATA.ejercitos.find(a=>a.slug===$("spell-army").value);
const activeSpell=()=>spellArmy().hechizos[+$("spell-name").value];
const cm=n=>n.toFixed(1)+" cm";
const point=p=>p.x+","+p.y;
const polygon=(points,color)=>`<polygon points="${points.map(point).join(" ")}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width=".34"/>`;
const line=(a,b,color,width=.32)=>`<path d="M${point(a)} L${point(b)}" stroke="${color}" stroke-width="${width}"/>`;
const dot=p=>`<circle cx="${p.x}" cy="${p.y}" r=".85" stroke="white" fill="#6a4282" stroke-width=".3"/>`;
const ring=(o,r,filled=false)=>`<circle cx="${o.x}" cy="${o.y}" r="${r}" fill="#bba0ff" fill-opacity="${filled?.23:0}" stroke="#ecd5ff" stroke-width=".4" stroke-dasharray="${filled?"none":"1.4 1"}"/>`;

$("spell-army").innerHTML=DATA.ejercitos.map(a=>`<option value="${a.slug}">${esc(a.nombre)}</option>`).join("");
function loadSpells(slug) {
  $("spell-army").value=slug;
  $("spell-name").innerHTML=spellArmy().hechizos.map((s,i)=>`<option value="${i}">${esc(s.nombre)} · ${s.tirada}</option>`).join("");
}
$("spell-army").onchange=()=>{loadSpells($("spell-army").value);resetSelection("spell");renderBoard(false)};
$("spell-name").onchange=()=>{aim=null;renderBoard(false)};
for(const id of ["pace","sight","defender","ignore-fort"])$(id).oninput=()=>renderBoard(false);
$("pace").onchange=()=>{$("pace").value=pace();renderBoard(false)};
const pace=()=>Math.min(200,Math.max(1,+$("pace").value||1));
const mode=()=>$("charge-mode").value;
function renderManeuverLabels(){
  const evade=mode()==="evade";
  $("pace-label").textContent=tr(evade?"Evadir (cm)":"Paso (cm)");
  $("charge-go").textContent=tr(evade?"Evadir":"Cargar");
  for(const opt of $("defender").options)opt.textContent=opt.value==="-1"?tr("Automática"):(english?"Stand ":"Peana ")+(+opt.value+1);
}
function maneuverOptions(){
  const evade=mode()==="evade";
  $("sight").parentElement.hidden=mode()==="order";
  $("defender").parentElement.hidden=evade;
  renderManeuverLabels();
  $("charge-rule").href="https://warmaster.info/en/revolution/rules/"+(mode()==="order"?"movement#the-charge":
    evade?"movement#the-evade":"command#initiative-movement");
  if(attacker){
    const limits=battle.paces(attacker,board.turn);
    $("pace").value=evade?limits.full:limits.charge;
  }
}
$("charge-mode").onchange=()=>{maneuverOptions();renderBoard(false)};
const compactBoard=matchMedia("(max-width:980px)");
let zoom=1,focusedSide;
function layoutZoom(){
  const wrap=$("board-wrap");
  if(!wrap.clientWidth)return;
  const base=compactBoard.matches?Math.min(wrap.clientWidth,wrap.clientHeight*board.w/board.h):wrap.clientWidth;
  $("board").style.width=base*zoom+"px";
}
new ResizeObserver(layoutZoom).observe($("board-wrap"));
function setZoom(next,focus=selPiece()) {
  const wrap=$("board-wrap"),svg=$("board");
  const x=focus?viewRatio(focus.x/board.w):wrap.scrollWidth<=wrap.clientWidth ? .5 : (wrap.scrollLeft+wrap.clientWidth/2)/svg.clientWidth;
  const y=focus?viewRatio(focus.y/board.h):wrap.scrollHeight<=wrap.clientHeight ? .5 : (wrap.scrollTop+wrap.clientHeight/2)/svg.clientHeight;
  zoom=Math.min(6,Math.max(1,next));
  layoutZoom();
  $("zoom-out").disabled=zoom===1;
  $("zoom-in").disabled=zoom===6;
  $("fit").textContent=zoom*100+" %";
  if(tool==="move")renderBoard(false);
  wrap.scrollTo(svg.clientWidth*x-wrap.clientWidth/2,svg.clientHeight*y-wrap.clientHeight/2);
}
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
  if(next==="charge"&&tool!=="charge")$("charge-mode").value="order";
  openPanel("table",false);
  tracing=null;
  draft=[];tool=next;selected=null;measurePts=[];origin=aim=attacker=enemy=null;
  $("measure-readout").hidden=true;
  $("spell-options").hidden=tool!=="spell";
  $("charge-options").hidden=tool!=="charge";
  if(tool==="charge")maneuverOptions();
  $("reset-tool").hidden=tool==="move"||tool==="route";
  $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>';
  for(const btn of document.querySelectorAll(".tool")){
    btn.classList.toggle("active",btn.dataset.tool===tool);
    btn.setAttribute("aria-pressed",btn.dataset.tool===tool);
  }
}
function selectAttacker(p) {
  attacker=p;enemy=null;
  maneuverOptions();
  $("sight").value="front";
  $("ignore-fort").checked=false;
  $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>';
}
for(const btn of document.querySelectorAll(".tool"))btn.onclick=()=>{
  const manual=tool==="charge"&&btn.dataset.tool==="move"&&attacker&&board.pieces.includes(attacker)?attacker:null;
  const p=selPiece();
  resetSelection(btn.dataset.tool);
  if(manual){
    selected=manual.id;
    openPanel("piece",false);
  }
  if(tool==="spell"){
    loadSpells(p?.army||rules.army(current)?.slug||"empire");
    if(p?.kind==="unit")origin=p;
  }
  if(tool==="charge"&&p?.kind==="unit"&&!p.character)selectAttacker(p);
  if(tool==="brigade"&&battle.eligible(p))draft=battle.members(board,p);
  renderBoard(false);
};
$("reset-tool").onclick=()=>{resetSelection(tool);renderBoard(false)};
function useTool(pt,p) {
  if(tool==="brigade"){toggleDraft(p);return}
  if(accessory(p))p=null;
  if(tool==="spell"){
    if(!origin){
      origin=p?.kind==="unit"?p:pt;
    }else aim=p?.shape==="route"?pt:p||pt;
  }else{
    if(!p||p.kind!=="unit"||p.character)return notify("Selecciona una unidad de tropas.");
    if(!attacker||enemy)selectAttacker(p);
    else if(p.side===attacker.side||p.side==="n"||attacker.side==="n")return notify("Elige una unidad del bando contrario.");
    else {
      enemy=p;
      $("defender").innerHTML='<option value="-1">'+tr("Automática")+'</option>'+geometry.stands(p).map(s=>`<option value="${s.i}">${english?"Stand":"Peana"} ${s.i+1}</option>`).join("");
    }
  }
  renderBoard(false);
}
const outline=(p,color)=>geometry.parts(p).map(part=>polygon(geometry.contour(part),color)).join("");
function spellOverlay(help) {
  const s=activeSpell(),r=s.alcance;
  $("spell-link").href=source(spellArmy().slug)+"#"+s.id;
  const details=[s.nombre+" ("+s.tirada+")",s.forma==="Objetivo"&&english?"Target":tr(s.forma),r?r+" cm":null,tr(s.nota),s.forma==="Bosque"?tr("10 cm desde el borde"):null,
    s.forma==="Ilusión"?tr("Más de 20 cm de los enemigos"):null].filter(Boolean);
  $("spell-info").textContent=details.join(" · ");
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
    const dir=aim||geometry.world({...origin,rot:origin.rot||0},0,-r);
    const d=geometry.distance(origin,dir);
    if(!d){help.textContent=tr("Elige otra dirección.");return svg}
    const end={x:origin.x+(dir.x-origin.x)*r/d,y:origin.y+(dir.y-origin.y)*r/d};
    svg+=line(origin,end,"#fcdda2",.7)+dot(end);
    const crossed=board.pieces.filter(p=>p.kind==="unit"&&p!==origin&&geometry.crosses(origin,end,p,1e-6));
    for(const p of crossed)svg+=outline(p,"#ffda88");
    help.textContent=prefix+(english?`Tap to aim the ${r} cm beam. Crosses ${countText(crossed.length)}. Check where terrain stops it.`:`Toca para apuntar el rayo de ${r} cm. Cruza ${countText(crossed.length)}. Comprueba dónde lo detiene el terreno.`);
    return svg;
  }
  if(s.forma==="Área"){
    for(const p of board.pieces){
      if(p.kind==="unit"&&p!==origin&&geometry.edgeDistance(origin,p)<=r)
        svg+=outline(p,"#e2cbff");
    }
  }
  if(!aim||s.forma==="Bosque"&&(aim.kind!=="terrain"||aim.terrain!=="Bosque")){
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
  return geometry.initiativeTargets(board,attacker,$("sight").value==="all",$("ignore-fort").checked);
}
function currentCharge(){
  if(tool!=="charge"||!battle.eligible(attacker)||!battle.eligible(enemy)||
     attacker.side===enemy.side||!board.pieces.includes(attacker)||!board.pieces.includes(enemy))return null;
  const manual=+$("defender").value,evade=mode()==="evade";
  const plan=evade?geometry.evadePlan(board,attacker,enemy,pace()):
    geometry.chargePlan(board,attacker,enemy,pace(),manual);
  const limits=battle.paces(attacker,board.turn);
  let issue=battle.maneuverIssue(board,attacker,mode());
  if(online?.active&&attacker.side!==online.side)issue=tr("Solo puedes mover tus tropas");
  if(!issue&&!evade&&manual!==-1&&manual!==plan.b.i)issue=tr("Elige otra peana objetivo");
  if(!issue&&board.pieces.some(p=>battle.eligible(p)&&p.side!==attacker.side&&geometry.separation(attacker,p)<1e-7))
    issue=tr("La unidad ya está en contacto con el enemigo");
  if(!issue&&mode()!=="order"){
    const targets=reactions();
    if(!targets.includes(enemy))issue=targets.length?tr("Reacciona al más cercano · ")+targets.map(p=>pieceLabel(p)).join(" / "):
      tr("Sin enemigos visibles a 20 cm o menos");
  }
  const max=evade?limits.full:limits.charge;
  if(!issue&&(evade||limits.flying)&&pace()>max)issue=tr("Máximo ")+max+" cm";
  if(!issue&&(!$("pace").validity.valid||!$("pace").value))issue=tr("Indica un paso válido");
  plan.reason=[issue,plan.reason].filter(Boolean).map(tr).join(" · ");
  return plan;
}
$("charge-go").onclick=()=>{
  const plan=currentCharge();
  if(!plan||plan.reason||drag)return renderBoard(false);
  const entries=captureGroup(attacker),brigade=attacker.brigade,id=attacker.id;
  Object.assign(entries[0].before,{maneuver:attacker.maneuver,formation:attacker.formation,layout:attacker.layout});
  battle.detach(board,attacker);
  if(mode()!=="evade")regularize(attacker);
  Object.assign(attacker,plan.pose);
  attacker.maneuver=mode();
  moves.recordGroup(entries,brigade);
  resetSelection();
  selected=id;
  openPanel("piece",false);
  renderBoard();
};
function chargeOverlay(help) {
  $("ignore-fort").parentElement.hidden=mode()==="order"||!attacker||!board.pieces.some(p=>
    p.side!==attacker.side&&p.fortified&&["Infantería","Artillería"].includes(p.tipo));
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
  const color=reason?"#ffbe82":"#aefaca";
  if(mode()==="evade"){
    help.textContent=[reason||tr("Evasión posible"),cm(longest),a.brigade?tr("Se separará de la brigada"):null,
      tr("Ajusta los cm para alejarte de ")+pieceLabel(enemy)+tr(" en línea recta.")].filter(Boolean).join(" · ");
    return svg+outline(enemy,"#ffcc7e")+line(a,result.pose,color,.45)+outline({...a,...result.pose},color);
  }
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const pt=geometry.world(b,sx*b.w/2,sy*b.h/2);
    svg+=line(pt,geometry.world({...pt,rot:b.rot},sx*320,sy*320),"#fce5ac",.23);
  }
  svg+=polygon(geometry.corners(b),"#ffcc7e");
  for(const path of paths)svg+=polygon(geometry.corners(path.to),color);
  svg+=`<g stroke-dasharray="1 .6">${line(result.a,dest,color,.45)}</g>`;
  if(los)svg+=line(los.from,los.to,"#bcf7ff",.2);
  help.textContent=[reason||tr("Carga en alcance"),`${cm(longest)} / ${pace()} cm`,
    !reason&&mode()==="order"&&!board.turn.orders.some(o=>o.units.includes(a.id))?tr("Confirma la orden en mesa"):null,
    !reason&&a.brigade?tr("Se separará de la brigada"):null,pieceLabel(a)+" → "+pieceLabel(enemy),`${english?"stand":"peana"} ${result.a.i+1} → ${b.i+1}`,
    tr(zone.name)+(zone.tie?" / "+tr(zone.tie):""),`${english?"angle":"ángulo"} ${Math.round(angle)}°`,`${english?"gap":"separación"} ${cm(gap)}`,
    reason?tr("Usa Mover para resolverlo a mano."):tr("Verifica la visión y el paso de las peanas.")].filter(Boolean).join(" · ");
  return svg;
}
function overlay() {
  const help=$("tool-help");
  $("charge-go").hidden=true;
  let svg="";
  if(tool==="route")svg=tracePreview(help);
  else if(tool==="spell")svg=spellOverlay(help);
  else if(tool==="charge")svg=chargeOverlay(help);
  else if(tool==="move"){
    const p=selPiece();
    const info=p?.kind==="unit"?battle.paces(p,board.turn):null;
    help.textContent=info?[pieceLabel(p),p.maneuver?(p.maneuver==="evade"?tr("Ha evadido"):tr("Ha cargado")):
      tr("Paso ordinario ")+cm(info.move),p.character?tr("Mueve al final del mando"):null].filter(Boolean).join(" · "):
      p?pieceLabel(p)+tr(" · Abre Pieza para editar."):
      (zoom>1?tr("Arrastra el fondo para desplazarte. Pulsa el porcentaje para encajar."):
        board.showGrid===false?tr("Arrastra para mover. Usa Medir para ver distancias."):tr("Arrastra para mover. Cada cuadro mide 10 cm."));
  }else help.textContent=tr("Toca dos puntos para medir la distancia.");
  return `<g pointer-events="none" id="overlay">${svg}</g>`;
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
  if(!ev.target.closest("#dock"))$("dock").classList.remove("open");
});
function renderPieceIndex() {
  const selectedPiece=selPiece();
  $("panels").querySelector('[data-panel="piece"]').title=selectedPiece?pieceLabel(selectedPiece):tr("Editar pieza");
  const index=$("piece-index");
  const names=board.pieces.map(p=>pieceLabel(p)+" · "+sideName(p.side));
  const key=english+JSON.stringify(names);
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
resetSelection();renderBoard(false);
