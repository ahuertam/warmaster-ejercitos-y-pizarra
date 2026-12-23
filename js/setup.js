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
  renderBoard();return true;
}
function scoutsSelected(){
  return Array.from($("scout-roster").querySelectorAll("select")).filter(el=>+el.value)
    .map(el=>({id:el.dataset.unit,side:el.dataset.side,points:+el.value}));
}
function setupOptions(){
  const kind=$("setup-mode").value;
  $("setup-description").textContent=setupText[kind]+(board.sceneRef?
    " Esta guía usa franjas superior e inferior. Para seguir el plano de la batalla, usa el despliegue manual.":"");
  $("setup-scouts").hidden=kind!=="scouts";
  const gap=$("setup-gap").valueAsNumber,depth=(board.h-gap)/2;
  const valid=$("setup-gap").validity.valid&&Number.isInteger(gap);
  $("setup-area").textContent=!valid?"Indica una distancia entera de 0 a 240 cm.":depth<=0?
    "No queda espacio para ambas zonas. Ajusta la separación según el escenario o amplía la mesa.":
    "Franja por bando de "+cm(depth)+" en una mesa de "+board.w+" × "+board.h+" cm.";
  $("setup-begin").disabled=!valid||depth<=0||!battle.sides.every(s=>battle.troops(board,s).length);
  $("setup-begin").textContent=kind==="scouts"?"Tirar 2D6 e iniciar":kind==="army"?"Tirar 1D6 e iniciar":"Iniciar guía";
}
function scoutTotals(){
  const chosen=scoutsSelected();
  $("scout-totals").textContent=battle.sides.map(s=>sideName(s)+" · "+chosen.filter(p=>p.side===s)
    .reduce((n,p)=>n+p.points,0)+" pts").join("  /  ");
}
function openSetup(){
  $("score-dialog").close();
  if(!board.setup){
    $("setup-gap").value=80;
    $("scout-roster").replaceChildren();
    for(const s of battle.sides){
      const title=document.createElement("h3");title.textContent=sideName(s);
      $("scout-roster").append(title);
      for(const [i,p] of battle.troops(board,s).entries()){
        const label=document.createElement("label");
        label.textContent=(i+1)+". "+p.label;
        const select=document.createElement("select");
        select.dataset.unit=p.id;select.dataset.side=s;
        ["Sin asignar","1 · Patrulla","2 · Explorador","3 · Volador o especial"].forEach((text,n)=>select.add(new Option(text,n)));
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
    return sideName(s)+" "+roll[s].join(" + ")+(bonus?" + "+bonus+" pts":"")+" = "+score[s];
  });
  return totals.join("  /  ")+" · "+(score.winner?"Gana "+sideName(score.winner):"Empate");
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
  const step=ready===total?"Despliegue completo":side?side+" · "+(todo[0].character&&g.mode==="alternate"?"personajes":"despliegue"):"Despliegue libre";
  if(g){
    $("setup-badge").textContent="Guía "+ready+"/"+total;
    if(canMark)$("ready-unit").textContent=completed.has(p.id)?"Reabrir":"Lista";
    if(tool==="move"&&(!p||canMark))$("tool-help").textContent=canMark?
      p.label+" · "+(outside(p)?"Fuera de zona":todo.includes(p)?"En zona":completed.has(p.id)?"Lista":"Sugerido · "+step):step;
  }
  if(!setupDialog.open)return;
  if($("setup-options").hidden!==!!g)setupDialog.scrollTop=0;
  $("setup-options").hidden=!!g;
  $("setup-live").hidden=!g;
  if(!g){
    $("setup-summary").textContent=battle.sides.every(s=>battle.troops(board,s).length)?
      "Usa las posiciones actuales como punto de partida. La guía no recoloca piezas.":"Añade ambos bandos a la pizarra para iniciar la guía.";
    setupOptions();return;
  }
  $("setup-summary").textContent=deployment.names[g.mode]+" · "+ready+"/"+total+" listas · "+g.gap+" cm entre zonas";
  $("setup-rolls").textContent=g.roll?setupRoll(g,g.roll):"";
  $("setup-reroll").hidden=!g.roll||!!deployment.scores(g).winner;
  $("setup-first").parentElement.hidden=g.mode==="maps";
  $("setup-first").value=g.first;$("setup-bottom").value=g.bottom;
  $("setup-advice").textContent=(g.roll&&!deployment.scores(g).winner?"Orden provisional hasta desempatar. ":step+". ")+setupText[g.mode];
  const unit=$("setup-unit"),previous=unit.value;
  const pool=[...todo,...all.filter(u=>!completed.has(u.id)&&!todo.includes(u))];
  unit.replaceChildren(...pool.map(u=>new Option((todo.includes(u)?"★ ":"")+sideName(u.side)+" · "+u.label+
    (u.copy?" "+u.copy:"")+(outside(u)?" · fuera de zona":""),u.id)));
  if(pool.some(u=>u.id===previous))unit.value=previous;
  unit.parentElement.hidden=!pool.length;
  const misplaced=all.filter(outside);
  $("setup-review").textContent="Cada franja mide "+cm(deployment.depth(board))+". "+misplaced.length+" piezas fuera de zona. "+
    "Las estrellas señalan el grupo sugerido. Mueve cualquier pieza y pulsa Lista para marcarla.";
  const fresh=!board.turn.passed&&!board.turn.phase&&!board.turn.orders.length;
  $("setup-start-rule").textContent=!fresh?"La partida ya está en curso. Puedes quitar la guía y conservar el turno.":
    g.mode==="scouts"?"Empieza "+sideName(deployment.other(g.first))+" según exploración.":
    g.mode==="army"?sideName(g.first)+" decide quién juega primero.":
    g.turnRoll?setupRoll(g,g.turnRoll):"Tira por el primer turno o elige el bando acordado.";
  $("setup-starters").hidden=!fresh;
  $("setup-turn-roll").hidden=!fresh||["scouts","army"].includes(g.mode)||!!(g.turnRoll&&deployment.scores(g,g.turnRoll).winner);
  const starter=g.mode==="scouts"?deployment.other(g.first):g.turnRoll?deployment.scores(g,g.turnRoll).winner:null;
  for(const s of battle.sides)$("setup-start-"+s).classList.toggle("primary",starter===s);
}
