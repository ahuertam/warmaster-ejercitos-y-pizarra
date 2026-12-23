"use strict";
// Los perfiles describen ataques cuerpo a cuerpo / a distancia. Las excepciones
// de arma y escenario siempre se pueden corregir antes de tirar.
function shootingProfile(p){
  const u=profileOf(p).unit||p.stats;
  const name=u?.en,attacks=u?.ataques?.split("/")[1];
  const skirmish=["Pistoliers","Light Cavalry","Hobgoblins","Hobgoblin Wolf Riders","Gutter Runners","Ninja",
    "Desert Riders","Magic Carpets","Horse Archers","Cossacks","Skinks","Salamanders","Terradons","Stegadon",
    "Centigors","Chaos Spawn","Hu Cavalry","Wolf Riders","Warhawk Riders"].includes(name);
  const range=skirmish||["Blunderbusses","Leadbelchers","Gnoblars","Slingers"].includes(name)?15:
    /Dragon|War Hydra/.test(name)?20:/Galloper Guns/.test(name)?40:
    ["Cannon","Skull Chukka","Rock Lobber","Doom Diver"].includes(name)?60:name==="Trebuchet"?80:30;
  return {range,attacks,name,omni:skirmish||name==="Steam Tank"};
}
// Marca la tirada más reciente al empezar. Solo cuentan los disparos posteriores,
// aunque el rival tire entre los impactos y la armadura.
let shotStart=null;
const shotMark=()=>JSON.stringify(board.rolls[0]??null);
function beginShot(){
  const shooter=selPiece();
  if(shooter?.kind!=="unit")return;
  const profile=shootingProfile(shooter);
  resetSelection("shoot");
  origin=shooter;
  shotStart=shotMark();
  $("shot-range").value=profile.range;
  $("shot-omni").checked=profile.omni;
  renderBoard(false);
}
$("shoot-open").onclick=$("piece-shot").onclick=beginShot;
$("magic-open").onclick=$("piece-cast").onclick=()=>document.querySelector('[data-tool="spell"]').click();
$("shot-close").onclick=()=>{
  const id=origin?.id;
  resetSelection();
  selected=id;
  renderBoard(false);
};
function chooseShotTarget(p){
  if(!origin||p?.kind!=="unit"||p.side===origin.side)return notify("Elige una unidad del bando contrario.");
  aim=p;shotStart=shotMark();
  renderBoard(false);
}
$("shot-target").onchange=e=>chooseShotTarget(board.pieces.find(p=>p.id===e.target.value));
for(const key of ["shot-range","shot-omni"])$(key).oninput=()=>renderBoard(false);

function shotPlan(){
  if(!origin||!aim)return null;
  const range=numeric("shot-range",1,360),omni=$("shot-omni").checked;
  const stands=assists.volley(geometry,board,origin,aim,range,omni);
  const gap=Math.min(...stands.map(s=>s.gap));
  const usable=stands.filter(s=>s.line);
  const {name,attacks}=shootingProfile(origin);
  const dice=usable.reduce((n,s)=>n+(name==="Helblaster"?(s.gap<=10?8:s.gap<=20?4:2):parseInt(attacks,10)||1),0);
  const u=profileOf(aim).unit||aim.stats;
  let armour=parseInt(u?.armadura,10)||0;
  if(armour&&["Handgunners","Helblaster","Steam Tank"].includes(name))armour++;
  if(armour>6||["Cannon","Skull Chukka","Rock Lobber"].includes(name))armour=0;
  const warnings=[];
  if(!attacks)warnings.push(tr("Sin ataque a distancia en el perfil. Revisa la excepción."));
  else if(!/^\d+$/.test(attacks))warnings.push(tr("Ataque especial")+" · "+attacks);
  if(!usable.length)warnings.push(gap>range?tr("Fuera de alcance"):tr("Sin visión frontal detectada"));
  if(aim.character||[origin,aim].some(p=>p.status==="En combate"))warnings.push(tr("Comprueba si se puede disparar en combate o contra personajes."));
  const closer=board.pieces.find(p=>p!==aim&&battle.eligible(p)&&p.side!==origin.side&&
    geometry.separation(origin,p)<gap-1e-6&&assists.volley(geometry,board,origin,p,range,omni).some(s=>s.line));
  if(closer)warnings.push(tr("Enemigo visible más cercano")+" · "+pieceLabel(closer));
  return {gap,range,stands,usable,dice,armour,warnings,hit:aim.fortified?(name==="Cannon"?5:6):4};
}
// Los disparos de otras unidades, también del rival, no cierran la secuencia. Un nuevo
// disparo de la misma unidad contra otro blanco sí la cierra.
function lastShot(){
  for(const d of board.rolls){
    if(JSON.stringify(d)===shotStart)return null;
    if(d.shot?.source===origin?.id)return d.shot.target===aim?.id?d:null;
  }
  return null;
}
function shotOverlay(help){
  const field=$("shot-target");
  const targets=board.pieces.filter(p=>p.kind==="unit"&&p.side!==origin?.side);
  field.replaceChildren(new Option(tr("Elegir objetivo"),""),...targets.map((p,i)=>
    new Option((i+1)+". "+pieceLabel(p)+(origin?" · "+cm(geometry.separation(origin,p)):""),p.id)));
  field.value=aim?.id||"";
  $("shot-review").disabled=!aim||!origin;
  $("shot-summary").textContent=origin?pieceLabel(origin):tr("La pieza ha cambiado.");
  help.textContent=tr("Toca al enemigo o selecciónalo en Objetivo.");
  if(!origin)return "";
  let svg=outline(origin,"#b2ecff");
  const plan=shotPlan();
  if(!plan)return svg;
  svg+=outline(aim,"#ffcf84");
  for(const s of plan.stands){
    const color=s.line?"#72edb1":"#ff7666";
    svg+=line(s.line?.from||s.a,s.line?.to||s.b,color,.35)+polygon(geometry.corners(s.a),color);
  }
  $("shot-summary").textContent+=" · "+cm(plan.gap)+" · "+plan.usable.length+"/"+plan.stands.length+" "+tr("Peanas")+" · "+plan.dice+"D6";
  const last=lastShot(),save=last&&!last.shot.save&&last.exitos>0&&last.shot.armour;
  $("shot-review").textContent=save?tr("Armadura")+" "+save+"+":tr("Disparar");
  $("shot-again").hidden=!save;
  if(last){
    const hits=last.shot.save?last.dados.length-last.exitos:last.exitos;
    const health=parseInt((profileOf(aim).unit||aim.stats)?.impactos,10);
    help.textContent=hits+" "+tr("impactos")+(save?" · "+tr("Pendiente de armadura"):
      health?" · "+tr("Peanas")+" −"+Math.min(aim.stands||3,Math.floor(hits/health))+" · "+tr("Restantes")+" "+hits%health:"");
  }else help.textContent=plan.warnings.join(" · ")||tr("Verde indica alcance y visión. Revisa las excepciones antes de tirar.");
  return svg;
}
let shotPreview;
$("shot-review").onclick=()=>{
  const plan=shotPlan();
  if(!plan||!$("shot-range").reportValidity())return;
  const last=lastShot();
  if(last&&!last.shot.save&&last.exitos&&last.shot.armour)return shoot(last.exitos,last.shot.armour,{...last.shot,save:true});
  shotPreview=JSON.stringify([origin,aim,plan]);
  $("shot-names").textContent=pieceLabel(origin)+" → "+pieceLabel(aim);
  $("shot-stands").textContent=plan.stands.map((s,i)=>(i+1)+". "+cm(s.gap)+(s.line?" ✓":" ×")).join(" · ");
  $("shot-advice").textContent=plan.warnings.join(" · ");
  $("shot-dice").value=plan.dice||"";
  $("shot-hit").value=plan.hit;
  $("shot-armour").value=plan.armour;
  $("shot-dialog").showModal();
};
$("shot-again").onclick=()=>{shotStart=shotMark();renderBoard(false)};
$("shot-fire").onclick=()=>{
  if(!$("shot-dice").reportValidity()||!$("shot-hit").reportValidity())return;
  $("shot-dialog").close();
  const plan=shotPlan();
  if(!plan||shotPreview!==JSON.stringify([origin,aim,plan]))return notify("La pieza ha cambiado.");
  shoot(+$("shot-dice").value,+$("shot-hit").value,{source:origin.id,target:aim.id,from:origin.label,to:aim.label,
    range:plan.range,distance:plan.gap,armour:+$("shot-armour").value,save:false});
};
function shoot(count,target,shot){
  shotStart=null;
  if(online?.active)return online.send({type:"dice",count,target,shot});
  const dados=dice(count);
  recordRoll({dados,objetivo:target,exitos:dados.filter(n=>n>=target).length,shot});
}
