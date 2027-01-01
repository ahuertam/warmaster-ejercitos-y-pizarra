"use strict";
const crypto=require("node:crypto");
const data=require("../data/armies.json");
const archive=require("../js/archive")(data);
const assists=require("../js/assist");
const SPELLS=require("../js/spells");
const battle=require("../js/battle");
const geo=require("../js/geometry");
const deployment=require("../js/deployment");
const actions=require("../js/actions")(battle,geo);
const clean=board=>archive.read({format:"warmaster-battle",version:1,board});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function check(ok,msg="Acción no válida"){if(!ok)throw new Error(msg)}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const random=()=>crypto.randomInt(1,7);
const preparing=b=>b.setup&&!b.turn.passed&&!b.turn.phase&&!b.turn.orders.length;
// El contexto es el del turno (bando activo), igual que en el cliente, tire quien tire.
const context=battle.rollContext;
// Armadura de catálogo de una pieza, o null si es una pieza manual.
function armourOf(p){
  const army=data.ejercitos.find(a=>a.slug===p.army);
  const u=army?.unidades.find(u=>u.nombre===p.label&&u.tipo===p.tipo)||(army&&data.renombre.find(u=>u.nombre===p.label&&u.tipo===p.tipo));
  if(!u)return null;
  const n=parseInt(u.armadura,10);
  return n>=1&&n<=6?n:0;
}
// Dispersores: herrero rúnico enano o shugenja de Nippon.
const canDispel=(board,side)=>board.pieces.some(p=>battle.allied(p.side,side)&&(p.army==="dwarfs"&&/Runesmith|Herrero/i.test(p.label)||
  p.army==="nippon"&&/Shugenja/i.test(p.label)));
const dispelled=rolls=>rolls.some(r=>r.topic==="dispel"&&r.dados[0]>=4);
function roll(board,side,d){
  const t=board.turn;
  let result;
  if(d.type==="spell"){
    check(t.active===battle.team(side),"Solo el bando activo lanza hechizos");
    if(d.spell?.caster!==undefined){
      const caster=board.pieces.find(p=>p.id===d.spell.caster);
      check(caster?.side===side);
    }
    result=assists.cast(data,d.spell,random());
  }
  else if(d.type==="dice"){
    check(integer(d.count,1,100)&&integer(d.target,2,6));
    if(d.shot){
      const shooter=board.pieces.find(p=>p.id===d.shot.source);
      const target=board.pieces.find(p=>p.id===d.shot.target);
      check(shooter?.kind==="unit"&&target?.kind==="unit"&&!battle.allied(shooter.side,target.side));
      if(d.shot.save){
        check([shooter.side,target.side].includes(side));
        const prev=board.rolls.find(r=>r.shot?.source===shooter.id&&r.shot.target===target.id);
        const salvo=d.shot.salvo??prev?.shot.salvo;
        if(salvo!==undefined){
          const row=assists.pendingShot(board,{...d.shot,salvo});
          check(row&&row.hits===d.count&&row.armour===d.target);
          d.shot={source:row.source,target:row.target,salvo,armour:row.armour,save:true,
            ...(row.spell?{spell:row.spell}:{}),range:row.range??1,distance:row.distance??0};
        }else{
          check(prev&&!prev.shot.save&&prev.exitos===d.count&&prev.shot.armour===d.target&&
            !t.fire?.some(r=>r.salvo&&r.source===shooter.id&&r.target===target.id));
          d.shot={...prev.shot,save:true};
        }
      }else{
        check(shooter.side===side);
        // Ataques de un hechizo: los fija la ficha y exigen un lanzamiento propio con éxito.
        // El lanzamiento debe ser de esta fase, del mismo lanzador, sin dispersar, y el blanco
        // el fijado (Objetivo), cruzado por el rayo fijado (Rayo) o dentro del área (Área).
        if(d.shot.spell!==undefined){
          const fx=SPELLS[d.shot.spell],cast=board.rolls.find(r=>r.spell);
          const since=board.rolls.slice(0,board.rolls.indexOf(cast));
          const spell=cast&&data.ejercitos.find(a=>a.slug===cast.spell.army)?.hechizos.find(s=>s.id===cast.spell.id);
          check(fx?.attacks&&d.count===fx.attacks&&d.shot.variable===undefined&&cast?.spell.id===d.shot.spell&&cast.success&&
            cast.context===context(t)&&cast.spell.caster===shooter.id&&!dispelled(since)&&
            !target.character&&integer(d.target,4,6)&&
            !since.some(r=>r.shot?.spell===d.shot.spell&&!r.shot.save&&r.shot.target===target.id),"Ataques del hechizo no válidos");
          const fixed=t.casts?.at(-1);
          if(fixed?.id===d.shot.spell&&fixed.caster===shooter.id)check(fixed.targets.includes(target.id)&&fixed.success&&!fixed.dispelled,"El blanco no es el del lanzamiento");
          else if(spell?.forma==="Rayo")check(cast.spell.end&&geo.crosses(shooter,cast.spell.end,target,1e-6),"Fuera del rayo");
          else if(spell?.forma==="Área")check(geo.edgeDistance(shooter,target)<=spell.alcance+1e-6,"Fuera del área");
          else check(cast.spell.target===target.id,"El blanco no es el del lanzamiento");
          const armour=armourOf(target);
          check(d.shot.armour===(fx.armour==="ignore"?0:armour??d.shot.armour),"Armadura no válida");
        }
      }
      d.shot={...d.shot,from:shooter.label,to:target.label};
      delete d.shot.attacks;
      // Ataques variables: count son las peanas que disparan. El servidor tira la cantidad.
      if(d.shot.variable!==undefined){
        // En la armadura, count son los impactos, que pueden superar las 10 peanas.
        check(["D6","2D6"].includes(d.shot.variable)&&(d.shot.save||d.count<=10));
        if(!d.shot.save){
          const amount=assists.variableAttacks(d.shot.variable,random,d.count);
          d.shot.attacks=amount.faces;d.count=amount.count;
        }
      }
    }
    if(d.topic==="dispel"){
      // Dispersión: 1D6 a 4+ del bando contrario al lanzador, una vez por hechizo con éxito.
      const i=board.rolls.findIndex(r=>r.spell||r.topic==="dispel"),cast=board.rolls[i];
      check(d.count===1&&d.target===4&&!d.shot&&!d.drive&&!d.incident&&cast?.spell&&cast.success&&
        cast.context===context(t)&&!String(cast.context).includes(battle.names[battle.team(side)])&&canDispel(board,side)&&
        !board.rolls.slice(0,i).some(r=>r.shot?.spell),"Dispersión no válida");
    }
    if(d.drive){
      const p=board.pieces.find(p=>p.id===d.drive.unit);
      if(d.drive.salvos){
        const rows=(t.fire||[]).filter(r=>r.target===d.drive.unit&&r.phase===t.phase&&!r.closed&&(!r.spell||SPELLS[r.spell]?.drive!==false));
        check(rows.length&&!rows.some(r=>r.pending)&&eq(rows.map(r=>r.salvo||0),d.drive.salvos));
        const dice=assists.driveDice(rows.reduce((n,r)=>n+r.hits,0),geo.protectedUnit(board,p));
        check(Math.min(100,dice.count)===d.count&&dice.ignored===d.drive.ignored);
      }
      check(p?.kind==="unit"&&!battle.allied(p.side,side)&&d.target===6&&!d.shot&&!d.topic&&!d.incident&&
        integer(d.drive.ignored,0,2)&&integer(d.drive.full,0,1000));
    }
    const dados=Array.from({length:d.count},random);
    result={dados,objetivo:d.target,...(d.shot?{shot:d.shot}:{}),
      ...(d.drive?{drive:{...(d.drive.skulls?{skulls:d.drive.skulls}:{}),unit:d.drive.unit,actor:board.pieces.find(p=>p.id===d.drive.unit).label,ignored:d.drive.ignored,full:d.drive.full}}:{}),...(d.topic==="fallback"&&d.count===3?{topic:d.topic}:["attack","save"].includes(d.topic)?{topic:d.topic}:["zone","dispel"].includes(d.topic)&&d.count===1?{topic:d.topic}:{})};
    if(d.incident){
      const p=board.pieces.find(p=>p.id===d.incident.unit);
      check(d.count===1&&!d.shot&&!d.topic&&p?.side===side);
      result.incident=assists.incident(p,d.incident.kind);
      if(result.incident.kind==="home")check(battle.rollHome(board,p,dados[0]));
      if(result.incident.kind==="blunder"){check(battle.eligible(p));battle.applyBlunder(p,dados[0])}
    }
  }else{
    const leader=board.pieces.find(p=>p.id===d.leader);
    check(t.active===battle.team(side)&&leader?.character&&leader.side===side&&integer(d.base,1,12)&&integer(d.adjustment,-12,12));
    check(Array.isArray(d.ids)&&integer(d.ids.length,1,4));
    check(!battle.commander(board)||battle.commander(board)===side,"Es el turno de mando del aliado");
    const targets=board.pieces.filter(p=>d.ids.includes(p.id)&&battle.canCommand(board,leader,p));
    check(new Set(targets.map(p=>p.side)).size===1);
    check(targets.length===d.ids.length&&t.orders.length<1000);
    const spec=battle.order(geo,board,leader,targets,{base:d.base,dense:!!d.dense,adjustment:d.adjustment});
    check(!spec.warnings.length||d.override===true,"Revisa los avisos de mando");
    check(targets.length===1||!targets.some(p=>p.infiltrating),"La infiltración se ordena a una sola unidad.");
    const dados=[random(),random()];
    const outcome=battle.resolve(dados,spec.total,leader.tipo,spec.repeats);
    t.start??=battle.orderStart(board);
    if(targets.length>1)battle.group(board,targets,crypto.randomUUID());
    else battle.detach(board,targets[0]);
    for(const p of targets){p.spent=0;delete p.road;delete p.offRoad}
    leader.mando=String(spec.base);
    t.orders.push({leader:leader.id,units:d.ids,side,general:leader.tipo==="General",success:outcome.success,doubleSix:outcome.sum===12});
    battle.infiltrate(board,targets,outcome.success);
    result={order:true,actor:leader.label,command:assists.command(targets,spec),note:[targets.map(p=>p.label).join(", "),"Mando "+spec.base,
      ...(spec.road?["Carretera +1"]:[]),...(spec.heavy?["Caballería pesada −1"]:[]),...(spec.blunders?["Pifias −"+spec.blunders]:[]),...(spec.planBonus?["Planes de batalla +1"]:[]),"Orden "+(spec.repeats+1),spec.distance.toFixed(1)+" cm",...spec.warnings].join(" · "),dados,objetivo:spec.total,...outcome};
  }
  // Número creciente, acotado para que una mesa importada no lo agote.
  assists.trackCast(geo,data,board,result);
  assists.trackShot(board,result);
  board.rolls.unshift({...result,n:Math.max(Date.now(),Math.min(board.rolls[0]?.n||0,Date.now()+864e5)+1),cuando:new Date().toISOString().slice(11,19)+" UTC",context:context(t)});
  board.rolls.length=Math.min(50,board.rolls.length);
}
// Cambios de edición y despliegue. Una operación especial requiere acuerdo de ambos jugadores.
function patch(board,side,d,host,streak,keys){
  check(Array.isArray(d.put)&&Array.isArray(d.remove)&&d.put.length+d.remove.length<=2000);
  const old=new Map(board.pieces.map(p=>[p.id,p]));
  const ids=new Set([...d.remove,...d.put.map(p=>p.id)]);
  check(ids.size===d.put.length+d.remove.length&&d.remove.every(id=>old.has(id)));
  // Deshacer o rehacer las jugadas propias posteriores a la última acción del rival no requiere
  // aprobación. streak cuenta esas jugadas y undone las deshechas que se pueden rehacer.
  check(d.reason===undefined||d.reason===null||["undo","redo"].includes(d.reason));
  const own=streak?.[side]||{streak:0,undone:0};
  let agreement=d.reason==="undo"&&!own.streak||d.reason==="redo"&&!own.undone?"Deshacer o rehacer un movimiento":"";
  // Cada jugador edita solo sus tropas (tampoco las de su aliado). Los puntos extra son del equipo.
  const enemy=battle.team(side)==="a"?"b":"a";
  const foreign=p=>p?.kind==="unit"&&p.side!==side&&p.side!=="n";
  for(const p of d.put){
    const was=old.get(p.id);
    check(!foreign(was)&&!foreign(p),"Solo puedes editar tus tropas");
    if(was?.kind==="unit"&&!was.maneuver&&p.maneuver)battle.rememberFlyers(board);
    if(was?.kind==="terrain"||p.kind==="terrain"){
      check(!board.terrainLocked,"Desbloquea la escenografía");
      agreement="Cambiar la escenografía";
    }
    const shape=q=>JSON.stringify([q.formation,q.layout,q.poses,q.stands,q.front,q.depth]);
    if(was?.kind==="unit"&&board.turn.active!==battle.team(side)&&!preparing(board)&&(was.x!==p.x||was.y!==p.y||was.rot!==p.rot||shape(was)!==shape(p)))
      agreement="Mover tropas fuera de turno";
    // Cambiar montura u objetos con la batalla en marcha altera coste y puntos de victoria.
    if(was?.kind==="unit"&&!preparing(board)&&JSON.stringify(was.gear||[])!==JSON.stringify(p.gear||[]))
      agreement="Cambiar montura u objetos";
    if(p.infiltrating&&!was?.infiltrating){
      const reserve=(board.reserves||[]).find(q=>q.id===p.id&&q.side===side);
      const army=data.ejercitos.find(a=>a.slug===p.army);
      const profile=army?.unidades.find(u=>u.nombre===p.label&&u.tipo===p.tipo);
      check(!was&&reserve&&board.turn.active===battle.team(side)&&assists.infiltrates(profile,p.army)==="infiltrate"&&
        !board.turn.orders.some(o=>o.units.includes(p.id)&&!o.success),"Infiltración no válida");
    }
  }
  for(const id of d.remove){
    check(!foreign(old.get(id)),"Solo puedes retirar tus tropas");
    if(old.get(id).kind==="terrain"){
      check(!board.terrainLocked,"Desbloquea la escenografía");
      agreement="Retirar terreno";
    }
  }
  const meta=d.meta||{};
  for(const k of Object.keys(meta)){
    check(["fallen","reserves","notes","bonus","terrainLocked","showGrid","landscape","groundColor","nombre","players","sequential","sharedCommand","battlePlans","variants","terms"].includes(k));
    if(k==="terms"){check(host===side);agreement="Cambiar las condiciones de victoria"}
    if(k==="variants"){check(host===side);agreement="Cambiar las reglas opcionales"}
    if(k==="sharedCommand"||k==="sequential"||k==="battlePlans"){
      check(host===side&&typeof meta[k]==="boolean");
      agreement=k==="battlePlans"?"Cambiar la regla Planes de batalla":"Cambiar las reglas de aliados";
    }
    if(k==="players"){
      check([2,3,4].includes(meta[k]),"Número de jugadores no válido");
      check(host===side,"El anfitrión elige el número de jugadores");
      check(battle.players.slice(meta[k]).every(x=>!keys?.[x]),"Retira antes la plaza del aliado");
      agreement="Cambiar el número de jugadores";
      if(meta[k]===2){delete board.players;continue}
    }
    if(k==="landscape"||k==="groundColor"){
      check(host===side,"El anfitrión elige el paisaje");
      check(!board.terrainLocked,"Desbloquea la escenografía");
      agreement="Cambiar el paisaje";
    }
    if(k==="reserves")check(eq((board.reserves||[]).filter(foreign),meta.reserves.filter(foreign)),"Reservas del otro bando");
    if(k==="fallen")check(eq(board.fallen.filter(foreign),meta.fallen.filter(foreign)),"Bajas del otro bando");
    if(k==="terrainLocked"&&!meta[k])agreement="Desbloquear el terreno";
    if(k==="bonus")check((meta[k]?.[enemy]||0)===(board.bonus?.[enemy]||0),"Puntos del otro bando");
    board[k]=meta[k];
  }
  for(const id of d.remove)old.delete(id);
  for(const p of d.put)old.set(p.id,p);
  board.pieces=Array.from(old.values());
  return agreement;
}
function play(room,side,d){
  const b=structuredClone(room.board);
  let agreement="";
  check(integer(d.rev,0,room.rev),"Revisión no válida");
  if(d.type==="move"){
    const p=b.pieces.find(p=>p.id===d.id);
    // Las tropas solo las mueve su dueño (tampoco el aliado); escenografía y marcadores, cualquiera.
    check(p&&(p.kind!=="unit"||p.side===side||p.side==="n"),"Solo puedes mover tus tropas");
    check(d.rev>=room.barrier&&battle.members(b,p).every(q=>(room.changed[q.id]||0)<=d.rev),"La pieza ha cambiado");
    if(p.kind==="terrain")agreement="Mover escenografía";
    else if(p.kind==="unit"&&battle.team(side)!==b.turn.active&&battle.started(b)&&!preparing(b))agreement="Mover tropas fuera de turno";
    check(actions.apply(b,actions.event(b,"move",d)),"Movimiento no permitido");
  }else{
    check(d.rev===room.rev,"Mesa actualizada. Repite la acción");
    if(d.type==="setup"){
      if(d.action==="ready")check(b.pieces.some(p=>p.id===d.id&&p.side===side),"Marca solo tus propias piezas");
      deployment.apply(b,d,random);
      if(d.action==="open")agreement="Activar la guía de despliegue. Antes de empezar, ambos bandos podrán mover sus piezas libremente";
      if(d.action==="start")agreement="Comenzar la batalla con el bando "+battle.names[d.side];
    }
    else if(["dice","order","spell"].includes(d.type))roll(b,side,d);
    else if(d.type==="settle"){
      check(b.pieces.concat(b.fallen).some(p=>p.id===d.unit&&p.side===side)||battle.team(side)===b.turn.active);
      check(actions.apply(b,actions.event(b,"settle",d)));
    }
    else if(d.type==="patch")agreement=patch(b,side,d,room.host,room.streak,room.keys);
    else if(d.type==="home"){
      check(b.pieces.some(p=>p.id===d.id&&p.side===side),"Solo puedes mover tus tropas");
      check(actions.apply(b,actions.event(b,"home",d)),"Movimiento no permitido");
    }
    else if(d.type==="phase"||d.type==="pass"||d.type==="handoff"){
      if(d.type==="handoff")check(side===battle.commander(b),"Es el turno de mando del aliado");
      check(battle.team(side)===b.turn.active,"Es el turno del rival");
      check(actions.apply(b,actions.event(b,d.type,d)));
    }else if(d.type==="replace"){
      const next=clean(d.board);
      if((next.landscape||"pradera")!==(b.landscape||"pradera")||next.groundColor!==b.groundColor)
        check(room.host===side&&!b.terrainLocked,"El anfitrión elige el paisaje con la escenografía desbloqueada");
      if(b.terrainLocked)check(next.terrainLocked&&eq(next.pieces.filter(p=>p.kind==="terrain"),b.pieces.filter(p=>p.kind==="terrain")),"Desbloquea la escenografía");
      check(eq(next.rolls,b.rolls),"Conserva las tiradas de la sala");
      if(!eq(next.cost,b.cost)||!eq(next.terms,b.terms)||!eq(next.variants,b.variants)||next.battlePlans!==b.battlePlans||next.sharedCommand!==b.sharedCommand||next.sequential!==b.sequential)check(room.host===side);
      if((next.players||2)!==(b.players||2)){
        check(room.host===side,"El anfitrión elige el número de jugadores");
        check(battle.players.slice(next.players||2).every(x=>!room.keys?.[x]),"Retira antes la plaza del aliado");
      }
      return {board:next,agreement:"Sustituir la mesa, incluidas las piezas y el turno"};
    }else check(false);
  }
  return {board:clean(b),agreement};
}
module.exports={play,clean};
