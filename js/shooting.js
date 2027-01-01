"use strict";
// Los perfiles describen ataques cuerpo a cuerpo / a distancia. Las excepciones
// de arma y escenario siempre se pueden corregir antes de tirar.
function shootingProfile(p){
  const {army,unit}=profileOf(p),u=unit||p.stats;
  return {...assists.shooting(army?.slug||p.army,u?.en,u?.ataques),attacks:u?.ataques?.split("/")[1],name:u?.en};
}
// Marca la tirada más reciente al empezar. Solo cuentan los disparos posteriores,
// aunque el rival tire entre los impactos y la armadura.
let shotStart=null;
const shotMark=()=>rollMark();
function beginShot(){
  const shooter=selPiece();
  if(shooter?.kind!=="unit")return;
  const profile=shootingProfile(shooter);
  resetSelection("shoot");
  origin=shooter;
  shotStart=shotMark();
  resumeShot(shooter);
  $("shot-range").value=profile.range;
  $("shot-omni").checked=profile.omni;
  renderBoard(false);
}
// Al reabrir Disparar se recupera el último disparo de la unidad si le falta la armadura
// o el retroceso. Si no queda nada pendiente, se empieza de cero.
function resumeShot(shooter){
  const i=board.rolls.findIndex(d=>d.shot?.source===shooter.id);
  const d=board.rolls[i],target=d&&board.pieces.find(p=>p.id===d.shot.target);
  if(!target||d.context&&d.context!==currentContext())return;
  const first=d.shot.save?board.rolls.slice(i+1).find(x=>x.shot?.source===shooter.id&&!x.shot.save):d;
  if(!first?.n||first.shot.target!==target.id)return;
  aim=target;shotStart=first.n-1;
  const last=lastShot();
  if(last&&(!last.shot.save&&last.exitos&&last.shot.armour||drivePlan(last)?.count))return;
  aim=null;shotStart=shotMark();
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
  if(!origin||p?.kind!=="unit"||battle.allied(p.side,origin.side))return notify("Elige una unidad del bando contrario.");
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
  let usable=stands.filter(s=>s.line);
  const profile=shootingProfile(origin),{name,attacks}=profile;
  // Rebote y ensarte: el recorrido de cada proyectil fija los ataques contra el blanco.
  const reaction=!!aim.maneuver&&aim.maneuver!=="evade"&&geometry.separation(origin,aim)<1e-6;
  if(reaction){
    // Cuando las peanas ya se tocan, la franja se comprueba sobre la trayectoria previa.
    usable=stands.filter(s=>s.line||s.gap<1e-6&&geometry.local(s.a,s.b).y<0);
    if(profile.stone)usable=[];
  }
  const grape=reaction&&/bounce/.test(profile.ranged||"");
  const indirect=profile.stone&&!usable.length&&!reaction&&gap<=range;
  if(indirect)usable=stands.filter(s=>s.gap<=range);
  const kind=grape?null:assists.projectile(name,profile.ranged);
  const paths=kind?usable.map(s=>assists.trajectory(geometry,board,s.a,s.b,aim,kind)):[];
  const dice=grape?2*usable.length:profile.variable?usable.length:kind?paths.reduce((n,t)=>n+t.attacks,0):usable.reduce((n,s)=>n+profile.per(s.gap),0);
  const u=profileOf(aim).unit||aim.stats;
  let armour=parseInt(u?.armadura,10)||0;
  if(armour&&profile.armour===1)armour++;
  if(armour>6||!grape&&profile.armour==="ignore")armour=0;
  // Solo la infantería y la artillería se benefician de una posición defendida o fortificada.
  const hit=indirect?6:reaction?4+profile.hit:assists.shootThreshold(geometry.protectedUnit(board,aim),name,profile.hit);
  const warnings=[];
  const used=new Set((board.turn.fire||[]).filter(r=>r.phase===board.turn.phase&&!r.spell&&r.source===origin.id).flatMap(r=>r.stands||[]));
  const repeats=usable.filter(s=>used.has(s.a.i));
  if(repeats.length)warnings.push((english?"Already fired · ":tr("Ya dispararon · "))+repeats.map(s=>s.a.i+1).join(", "));
  if(name==="Skull Chukka")warnings.push(english?"Drive back · first dice cause confusion on 4+":tr("Retroceso · los primeros dados confunden a 4+"));
  if(!attacks)warnings.push(tr("Sin ataque a distancia en el perfil. Revisa la excepción."));
  else if(profile.variable)warnings.push(tr("Ataques variables")+" · "+profile.variable+" "+tr("por peana"));
  else if(!/^\d+$/.test(attacks)&&name!=="Helblaster")warnings.push(tr("Ataque especial")+" · "+attacks);
  if(grape)warnings.push(tr("Contra una carga, metralla: 2 ataques con armadura."));
  else if(profile.armour==="ignore")warnings.push(tr("Sin tirada de armadura"));
  else if(profile.armour===1)warnings.push(tr("Armadura del blanco −1"));
  if(profile.hit)warnings.push(tr("+1 al impactar"));
  // Armas especiales: el cálculo cubre el blanco; los jugadores aplican el resto.
  if(kind){
    warnings.push(tr(kind==="bounce"?"Rebote":"Ensarte")+" · "+paths.map(t=>t.attacks).join(" + ")+" "+tr("ataques al blanco"));
    const others={};
    for(const t of paths)for(const [id,n] of Object.entries(t.others))others[id]=(others[id]||0)+n;
    for(const [id,n] of Object.entries(others))warnings.push(tr("También")+" "+n+" "+tr(n===1?"ataque a":"ataques a")+" "+pieceLabel(board.pieces.find(p=>p.id===id))+" · "+tr("tíralos aparte"));

  }
  if(/Dragon/.test(name||""))warnings.push(tr("Aliento: solo si el personaje está unido a una unidad que no combate."));
  if(profile.stone&&reaction)warnings.push(tr("Los lanzapiedras no disparan contra cargas."));
  if(!usable.length)warnings.push(gap>range?tr("Fuera de alcance"):tr("Sin visión frontal detectada"));
  if(aim.character||[origin,aim].some(p=>p.status==="En combate"))warnings.push(tr("Comprueba si se puede disparar en combate o contra personajes."));
  // Las unidades en combate no son blancos válidos. Con dos igual de cerca, elige el jugador.
  const closer=board.pieces.find(p=>p!==aim&&battle.eligible(p)&&!battle.allied(p.side,origin.side)&&p.status!=="En combate"&&
    geometry.separation(origin,p)<gap-1e-6&&assists.volley(geometry,board,origin,p,range,omni).some(s=>s.line));
  if(indirect){
    const enemies=board.pieces.filter(p=>battle.eligible(p)&&!battle.allied(p.side,origin.side)&&p.status!=="En combate");
    const visible=enemies.find(p=>assists.volley(geometry,board,origin,p,range,omni).some(s=>s.line));
    const nearer=enemies.find(p=>geometry.separation(origin,p)<gap-1e-6);
    if(visible||nearer){
      usable=[];warnings.push(tr("Tiro indirecto no disponible. Revisa el blanco.")+" "+pieceLabel(visible||nearer));
    }else warnings.push(tr("Tiro indirecto al blanco oculto más cercano · 6+"));
  }
  if(closer&&!reaction)warnings.push(tr("Enemigo visible más cercano")+" · "+pieceLabel(closer));
  return {gap,range,stands,usable,dice:usable.length?dice:0,armour,warnings,paths,variable:profile.variable,hit};
}
// Los disparos de otras unidades, también del rival, no cierran la secuencia. Un nuevo
// disparo de la misma unidad contra otro blanco sí la cierra.
// Impactos que quedan tras la armadura y dados de retroceso pendientes. No hay retroceso
// contra una unidad que carga ni si ya se ha tirado para este disparo.
// El retroceso se calcula una vez por blanco con los impactos de todos los tiradores de la fase,
// tras la armadura. Se detiene en el último retroceso ya tirado contra ese blanco.
function driveTotal(target,ref){
  if(board.turn.fire){
    const rows=board.turn.fire.filter(r=>r.phase===board.turn.phase&&r.target===target&&!r.closed&&(!r.spell||SPELLS[r.spell]?.drive!==false));
    const skulls=rows.filter(r=>!r.spell&&board.pieces.some(p=>p.id===r.source&&shootingProfile(p).name==="Skull Chukka"))
      .reduce((n,r)=>n+r.hits,0);
    return {hits:rows.reduce((n,r)=>n+r.hits,0),pending:rows.some(r=>r.pending),sources:new Set(rows.map(r=>r.source)).size,skulls};
  }
  const newest=new Map();let pending=0;
  for(const d of board.rolls){
    if(d.drive?.unit===target||d.context!==ref.context)break;
    if(d.shot?.target===target&&!newest.has(d.shot.source))newest.set(d.shot.source,d);
  }
  let hits=0;
  for(const d of newest.values()){
    if(d.shot.spell&&SPELLS[d.shot.spell]?.drive===false)continue;
    if(!d.shot.save&&d.shot.armour&&d.exitos)pending++;
    else hits+=d.shot.save?d.dados.length-d.exitos:d.exitos;
  }
  return {hits,pending,sources:newest.size};
}
function drivePlan(last,target=aim){
  if(!target||target.maneuver&&target.maneuver!=="evade")return null;
  const {hits,pending,sources,skulls=0}=driveTotal(target.id,last);
  if(!hits||pending)return null;
  const {count,ignored}=assists.driveDice(hits,geometry.protectedUnit(board,target));
  return {hits,sources,ignored,count:Math.min(count,100),skulls:Math.min(skulls,count,100)};
}
function lastShot(){
  for(const d of board.rolls){
    if(shotStart!==null&&!(d.n>shotStart))return null;
    if(d.shot?.source===origin?.id){
      if(d.shot.target!==aim?.id)return null;
      if(d.shot.salvo&&!d.shot.save&&d.shot.armour&&d.exitos&&!assists.pendingShot(board,d.shot))return null;
      return d;
    }
  }
  return null;
}
function shotOverlay(help){
  const field=$("shot-target");
  const targets=board.pieces.filter(p=>p.kind==="unit"&&!battle.allied(p.side,origin?.side));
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
  for(const t of plan.paths)svg+=line(t.from,t.to,"#ffd36e",.5)+t.crossed.map(s=>polygon(geometry.corners(s),"#ffd36e")).join("");
  $("shot-summary").textContent+=" · "+cm(plan.gap)+" · "+plan.usable.length+"/"+plan.stands.length+" "+tr("Peanas")+" · "+
    (plan.variable?plan.dice+"×"+plan.variable:plan.dice+"D6");
  const last=lastShot(),save=last&&!last.shot.save&&last.exitos>0&&last.shot.armour;
  $("shot-review").textContent=save?tr("Armadura")+" "+save+"+":tr("Disparar");
  $("shot-again").hidden=!save;
  const drive=last&&!save?drivePlan(last):null;
  $("shot-drive").hidden=!drive?.count;
  if(drive?.count)$("shot-drive").textContent=tr("Retroceso")+" "+drive.count+"D6"+(drive.sources>1?" · "+drive.sources+" "+tr("tiradores"):"");
  if(last){
    const hits=last.shot.save?last.dados.length-last.exitos:last.exitos;
    const health=parseInt((profileOf(aim).unit||aim.stats)?.impactos,10);
    help.textContent=[...misfire(last),hits+" "+tr("impactos")].join(" · ")+(save?" · "+tr("Pendiente de armadura"):
      health?" · "+tr("Peanas")+" −"+Math.min(aim.stands||3,Math.floor(hits/health))+" · "+tr("Restantes")+" "+hits%health:"");
  }else help.textContent=plan.warnings.join(" · ")||tr("Verde indica alcance y visión. Revisa las excepciones antes de tirar.");
  return svg;
}
// Fallos según las fichas: Helblaster por unos al impactar, cañón de llamas por dobles,
// cohete de muerte por un 1 en la cantidad y cañón de disformidad por dobles unos.
function misfire(last){
  if(last.shot.save)return [];
  const name=shootingProfile(origin).name,ones=last.dados.filter(n=>n===1).length,a=last.shot.attacks||[];
  if(name==="Helblaster"&&ones>=4)return [tr("¡Bum! Retira la peana. Sin impactos, salvo 6 contra una carga.")];
  if(name==="Helblaster"&&ones===3)return [tr("Encasquillado: sin impactos este turno.")];
  if(name==="Flame Cannon"&&a.length===2&&a[0]===a[1])return [tr(["Explota y queda destruido. Sin ataques.","2D6+4 ataques y queda destruido.",
    "6 ataques. En adelante dispara con 1D6.","No dispara este turno.","10 ataques.","1D6+12 ataques."][a[0]-1])];
  if(name==="Death Rocket"&&a.includes(1))return [tr("Fallo: tira en Incidencias · Fallo del cohete de muerte.")];
  if(name==="Warp Lightning-Cannon"&&ones>=2)return [tr("Dobles unos: la unidad queda confundida.")];
  return [];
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
$("shot-drive").onclick=()=>{
  const last=lastShot(),plan=last&&drivePlan(last);
  if(!plan?.count)return;
  rollDrive(aim,plan);
};
function rollDrive(target,plan){
  const salvos=board.turn.fire?.filter(r=>r.phase===board.turn.phase&&r.target===target.id&&!r.closed&&(!r.spell||SPELLS[r.spell]?.drive!==false)).map(r=>r.salvo||0);
  const drive={unit:target.id,actor:target.label,ignored:plan.ignored,full:battle.paces(target,board.turn).full||0,...(plan.skulls?{skulls:plan.skulls}:{})};
  if(online?.active)return online.send({type:"dice",count:plan.count,target:6,drive:{...drive,...(salvos?.length?{salvos}:{})}});
  const dados=dice(plan.count);
  recordRoll({dados,objetivo:6,exitos:dados.filter(n=>n===6).length,drive});
  renderBoard(false);
};
$("shot-fire").onclick=()=>{
  if(!$("shot-dice").reportValidity()||!$("shot-hit").reportValidity())return;
  $("shot-dialog").close();
  const plan=shotPlan();
  if(!plan||shotPreview!==JSON.stringify([origin,aim,plan]))return notify("La pieza ha cambiado.");
  shoot(+$("shot-dice").value,+$("shot-hit").value,{source:origin.id,target:aim.id,from:origin.label,to:aim.label,
    range:plan.range,distance:plan.gap,stands:plan.usable.map(s=>s.a.i),armour:+$("shot-armour").value,save:false,...(plan.variable?{variable:plan.variable}:{})});
};
// Con ataques variables, count indica las peanas que disparan y se tira antes la cantidad.
function shoot(count,target,shot){
  if(shot.save&&shot.salvo&&!assists.pendingShot(board,shot))return;
  shotStart=null;
  if(online?.active)return online.send({type:"dice",count,target,shot});
  if(shot.variable&&!shot.save){
    const amount=assists.variableAttacks(shot.variable,()=>dice(1)[0],count);
    shot={...shot,attacks:amount.faces};count=amount.count;
  }
  const dados=dice(count);
  recordRoll({dados,objetivo:target,exitos:dados.filter(n=>n>=target).length,shot});
}
