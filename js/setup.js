"use strict";

const setupDialog=$("setup-dialog");
const setupText={
  alternate:"Empieza el bando con más unidades. En empate se tira 1D6 por bando. Alternad tropas y dejad los personajes para el final.",
  army:"Tirad 1D6 por bando. Quien gane elige qué ejército despliega entero primero. Ese ejército decide quién juega el primer turno.",
  scouts:"El ganador elige borde y coloca sus exploradores. Después se coloca todo el ejército rival y por último el resto del ganador. El rival juega primero.",
  maps:"Preparad los mapas o pantallas fuera de la aplicación. Tras revelarlos, colocad las piezas en cualquier orden. La pizarra es visible para ambos."
};
const setupList=()=>deployment.troops(board);
function setupAction(action,fields={}){
  const data={type:"setup",action,...fields};
  if(online?.active)return online.send(data);
  try{deployment.apply(board,data,()=>dice(1)[0])}
  catch(err){notify(err.message);return false}
  if(soloMode&&board.solo&&action==="start"){
    if(board.solo.preparing){soloUI.finishDeployment();return true}
    setTimeout(()=>soloUI.maybeRun(),0);
  }
  renderBoard();return true;
}
function scoutsSelected(){
  return Array.from($("scout-roster").querySelectorAll("select")).filter(el=>+el.value)
    .map(el=>({id:el.dataset.unit,side:el.dataset.side,points:+el.value}));
}
function setupOptions(){
  const kind=$("setup-mode").value;
  $("setup-description").textContent=tr(setupText[kind])+(board.sceneRef?
    tr(" Esta guía usa franjas superior e inferior. Para seguir el plano de la batalla, usa el despliegue manual."):"");
  $("setup-scouts").hidden=kind!=="scouts";
  const gap=$("setup-gap").valueAsNumber,depth=(board.h-gap)/2;
  const valid=$("setup-gap").validity.valid&&Number.isInteger(gap);
  $("setup-area").textContent=!valid?tr("Indica una distancia entera de 0 a 240 cm."):depth<=0?
    tr("No queda espacio para ambas zonas. Ajusta la separación según el escenario o amplía la mesa."):
    tr("Franja por bando de ")+cm(depth)+tr(" en una mesa de ")+board.w+" × "+board.h+" cm.";
  $("setup-begin").disabled=!valid||depth<=0||!battle.sides.every(s=>battle.troops(board,s).length);
  $("setup-begin").textContent=kind==="scouts"?tr("Tirar 2D6 e iniciar"):kind==="army"?tr("Tirar 1D6 e iniciar"):tr("Iniciar guía");
}
function scoutTotals(){
  const chosen=scoutsSelected();
  $("scout-totals").textContent=battle.sides.map(s=>teamName(s)+" · "+chosen.filter(p=>battle.allied(p.side,s))
    .reduce((n,p)=>n+p.points,0)+" pts").join("  /  ");
}
function openSetup(){
  $("score-dialog").close();
  if(!board.setup){
    $("setup-gap").value=80;
    $("scout-roster").replaceChildren();
    for(const s of battle.sides){
      const title=document.createElement("h3");title.textContent=teamName(s);
      $("scout-roster").append(title);
      for(const [i,p] of battle.troops(board,s).entries()){
        const label=document.createElement("label");
        const {unit,army}=profileOf(p),late=assists.infiltrates(unit,army?.slug||p.army);
        label.textContent=(i+1)+". "+pieceLabel(p)+(late?" · "+tr(late==="ambush"?"Emboscada opcional: se declara y no se coloca ahora":"Infiltra: no se coloca ahora"):"");
        const select=document.createElement("select");
        select.dataset.unit=p.id;select.dataset.side=p.side;
        [tr("Sin asignar"),tr("1 · Patrulla"),tr("2 · Explorador"),tr("3 · Volador o especial")].forEach((text,n)=>select.add(new Option(text,n)));
        if(soloMode&&board.solo?.cpu.includes(p.side)&&!late)select.value=String(assists.scouting(p,unit,army));
        label.append(select);$("scout-roster").append(label);
      }
    }
    setupOptions();scoutTotals();
  }
  setupDialog.showModal();renderSetup();setupDialog.scrollTop=0;
}
$("setup-score").onclick=$("setup-open").onclick=$("setup-badge").onclick=openSetup;
$("setup-mode").onchange=$("setup-gap").oninput=setupOptions;
$("scout-roster").onchange=scoutTotals;
$("setup-begin").onclick=()=>setupAction("open",{mode:$("setup-mode").value,gap:$("setup-gap").valueAsNumber,scouts:scoutsSelected()});
$("ready-unit").onclick=()=>{if(selPiece())setupAction("ready",{id:selected})};
$("setup-stop").onclick=()=>{if(setupAction("close"))setupDialog.close()};
$("setup-reroll").onclick=()=>setupAction("reroll");
$("setup-turn-roll").onclick=()=>setupAction("turnRoll");
for(const field of ["bottom","first"])$("setup-"+field).onchange=e=>setupAction("choice",{field,side:e.target.value});
for(const side of battle.sides)$("setup-start-"+side).onclick=()=>{
  if(setupAction("start",{side}))setupDialog.close();
};
$("setup-focus").onclick=()=>{
  const p=setupList().find(p=>p.id===$("setup-unit").value);
  if(!p)return;
  setupDialog.close();resetSelection();selected=p.id;openPanel("piece",false);renderBoard(false);
  if(compactBoard.matches&&zoom===1)setZoom(2,p);
  centerPiece(p);
};
function setupRoll(g,roll){
  const score=deployment.scores(g,roll);
  const totals=battle.sides.map(s=>{
    const bonus=score[s]-roll[s].reduce((n,d)=>n+d,0);
    return teamName(s)+" "+roll[s].join(" + ")+(bonus?" + "+bonus+" pts":"")+" = "+score[s];
  });
  return totals.join("  /  ")+" · "+(score.winner?tr("Gana ")+teamName(score.winner):tr("Empate"));
}
function renderSetup(){
  const g=board.setup,p=selPiece(),all=setupList();
  const canMark=g&&tool==="move"&&scoringUnit(p)&&(!online?.active||p.side===online.side);
  $("setup-badge").hidden=!g||tool!=="move";
  $("ready-unit").hidden=!canMark;
  const bar=p?.brigade&&tool==="move"?$("brigade-title").parentElement:$("guide");
  if($("setup-badge").parentElement!==bar)bar.append($("setup-badge"),$("ready-unit"));
  if(!g&&!setupDialog.open)return;
  const todo=g?deployment.next(board):[];
  const completed=g?new Set(g.ready):new Set();
  const outside=unit=>!deployment.inside(board,unit,geometry);
  const total=all.length,ready=all.filter(u=>completed.has(u.id)).length;
  const side=todo[0]&&g.mode!=="maps"?sideName(todo[0].side):"";
  const step=ready===total?tr("Despliegue completo"):side?side+" · "+(todo[0].character&&g.mode==="alternate"?tr("personajes"):tr("despliegue")):tr("Despliegue libre");
  if(g){
    $("setup-badge").textContent=tr("Guía ")+ready+"/"+total;
    if(canMark)$("ready-unit").textContent=completed.has(p.id)?tr("Reabrir"):tr("Lista");
    if(tool==="move"&&(!p||canMark))$("tool-help").textContent=canMark?
      pieceLabel(p)+" · "+(outside(p)?tr("Fuera de zona"):todo.includes(p)?tr("En zona"):completed.has(p.id)?tr("Lista"):tr("Sugerido · ")+step):step;
  }
  if(!setupDialog.open)return;
  if($("setup-options").hidden!==!!g)setupDialog.scrollTop=0;
  $("setup-options").hidden=!!g;
  $("setup-live").hidden=!g;
  if(!g){
    $("setup-summary").textContent=battle.sides.every(s=>battle.troops(board,s).length)?
      tr("Usa las posiciones actuales como punto de partida. La guía no recoloca piezas."):tr("Añade ambos bandos a la pizarra para iniciar la guía.");
    setupOptions();return;
  }
  $("setup-summary").textContent=tr(deployment.names[g.mode])+" · "+ready+"/"+total+tr(" listas · ")+g.gap+tr(" cm entre zonas");
  $("setup-rolls").textContent=g.roll?setupRoll(g,g.roll):"";
  $("setup-reroll").hidden=!g.roll||!!deployment.scores(g).winner;
  $("setup-first").parentElement.hidden=g.mode==="maps";
  $("setup-first").value=g.first;$("setup-bottom").value=g.bottom;
  $("setup-advice").textContent=(g.roll&&!deployment.scores(g).winner?tr("Orden provisional hasta desempatar. "):step+". ")+tr(setupText[g.mode]);
  const unit=$("setup-unit"),previous=unit.value;
  const pool=[...todo,...all.filter(u=>!completed.has(u.id)&&!todo.includes(u))];
  unit.replaceChildren(...pool.map(u=>new Option((todo.includes(u)?"★ ":"")+sideName(u.side)+" · "+pieceLabel(u)+
    (u.copy?" "+u.copy:"")+(outside(u)?tr(" · fuera de zona"):""),u.id)));
  if(pool.some(u=>u.id===previous))unit.value=previous;
  unit.parentElement.hidden=!pool.length;
  const misplaced=all.filter(outside);
  $("setup-review").textContent=tr("Cada franja mide ")+cm(deployment.depth(board))+". "+misplaced.length+tr(" piezas fuera de zona. ")+
    tr("Las estrellas señalan el grupo sugerido. Mueve cualquier pieza y pulsa Lista para marcarla.");
  const fresh=!board.turn.passed&&!board.turn.phase&&!board.turn.orders.length;
  $("setup-start-rule").textContent=!fresh?tr("La partida ya está en curso. Puedes quitar la guía y conservar el turno."):
    g.mode==="scouts"?tr("Empieza ")+teamName(deployment.other(g.first))+tr(" según exploración."):
    g.mode==="army"?teamName(g.first)+tr(" decide quién juega primero."):
    g.turnRoll?setupRoll(g,g.turnRoll):tr("Tira por el primer turno o elige el bando acordado.");
  $("setup-starters").hidden=!fresh;
  $("setup-turn-roll").hidden=!fresh||["scouts","army"].includes(g.mode)||!!(g.turnRoll&&deployment.scores(g,g.turnRoll).winner);
  const starter=g.mode==="scouts"?deployment.other(g.first):g.turnRoll?deployment.scores(g,g.turnRoll).winner:null;
  for(const s of battle.sides)$("setup-start-"+s).classList.toggle("primary",starter===s);
}

$("scout-suggest").onclick=()=>{
  for(const field of $("scout-roster").querySelectorAll("select")){
    const p=board.pieces.find(t=>t.id===field.dataset.unit);
    if(!p)continue;
    const {unit,army}=profileOf(p);
    field.value=assists.scouting(p,unit,army);
  }
  scoutTotals();
};
$("reserve-unit").onclick=()=>{
  const p=selPiece();
  if(!scoringUnit(p))return;
  moves.forget([p]);
  battle.detach(board,p);
  (board.reserves??=[]).push(p);
  board.pieces=board.pieces.filter(q=>q!==p);
  resetSelection();openPanel("table");renderBoard();
};
function renderReserves(){
  const list=$("reserve-list"),units=board.reserves||[];
  list.hidden=!units.length;
  list.replaceChildren();
  if(!units.length)return;
  const title=document.createElement("h3");
  title.textContent=tr("Reservas");
  list.append(title);
  for(const p of units){
    const button=document.createElement("button");
    const {unit,army}=profileOf(p),late=assists.infiltrates(unit,army?.slug||p.army);
    button.textContent=tr("Desplegar")+" · "+sideName(p.side)+" · "+pieceLabel(p)+(late?" · "+tr(late==="ambush"?"Emboscada":"Infiltración"):"");
    button.disabled=online?.active&&online.side!==p.side;
    button.onclick=()=>{
      if(board.pieces.length>=1000)return notify("La mesa admite hasta 1000 piezas.");
      board.reserves=units.filter(q=>q!==p);
      geometry.constrain(p,board);
      // Un infiltrado queda pendiente de su orden de infiltración.
      if(late==="infiltrate")p.infiltrating=true;
      board.pieces.push(p);
      resetSelection();selected=p.id;openPanel("piece",false);renderBoard();centerPiece(p);
      if(late==="infiltrate"&&board.turn.orders.some(o=>o.units.includes(p.id)&&!o.success))notify("Esta unidad ya falló su infiltración este turno.");
      else if(late)notify(late==="ambush"?"Emboscada: en cualquier fase de mando, en terreno denso o en un borde que no sea el enemigo.":
        "Infiltración: colócala en terreno denso o en un borde que no sea el enemigo, sin tocar al enemigo, y dale una orden desde cualquier personaje en Mando. Si falla, vuelve a Reservas.");
    };
    list.append(button);
  }
}
