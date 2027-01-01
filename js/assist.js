"use strict";
// Cálculos compartidos por el navegador, el lector de partidas y las salas.
const assists=(()=>{
  function cast(data,request,die){
    const {army,id,modifier,from,to,caster,target,end}=request;
    const spell=data.ejercitos.find(a=>a.slug===army)?.hechizos.find(s=>s.id===id);
    const key=v=>v===undefined||typeof v==="string"&&/^[\w-]{1,80}$/.test(v);
    const spot=v=>v===undefined||v&&typeof v==="object"&&[v.x,v.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1000);
    if(!spell||!Number.isInteger(modifier)||Math.abs(modifier)>12||
      ![from,to].every(v=>typeof v==="string"&&v.length<=220&&v.trim())||!key(caster)||!key(target)||!spot(end)||
      !Number.isInteger(die)||die<1||die>6)throw new Error("Hechizo no válido");
    const objetivo=parseInt(spell.tirada,10);
    const success=die===6||die!==1&&die+modifier>=objetivo;
    // Lanzador, blanco y final del rayo quedan fijados: los ataques del hechizo no pueden cambiar de blanco.
    const fixed={...(caster?{caster}:{}),...(target?{target}:{}),...(end?{end:{x:+end.x.toFixed(3),y:+end.y.toFixed(3)}}:{})};
    return {spell:{army,id,modifier,from,to,...fixed},dados:[die],objetivo,exitos:Number(success),success};
  }
  // Congelar las unidades al lanzar. Un cambio de nombre o de posición no altera el efecto.
  function affected(geo,board,s,cast){
    const caster=board.pieces.find(p=>p.id===cast.caster);
    if(!caster||!["Rayo","Área"].includes(s.forma))return cast.target?[cast.target]:[];
    const friendly=["light-of-battle","daemonic-rage","power-of-herd","tranquility-of-heaven"].includes(s.id);
    return board.pieces.filter(p=>{
      if(p.kind!=="unit"||p===caster)return false;
      if(s.forma==="Rayo")return !p.character&&cast.end&&geo.crosses(caster,cast.end,p,1e-6);
      if(geo.edgeDistance(caster,p)>s.alcance+1e-6)return false;
      if(s.id==="spite-of-lowkey")return p.character&&p.tipo!=="General"&&!geo.allied(p.side,caster.side);
      if(s.id==="power-of-herd"&&!/gor|centigor/i.test([p.artId,p.label,p.stats?.en].join(" ")))return false;
      return !p.character&&geo.allied(p.side,caster.side)===friendly;
    }).map(p=>p.id);
  }
  function trackCast(geo,data,board,d){
    const t=board.turn;
    if(d.topic==="dispel"){
      const last=t.casts?.at(-1);
      if(last?.success&&d.dados[0]>=d.objetivo)last.dispelled=true;
    }
    if(!d.spell)return;
    const {army,id,caster}=d.spell;
    const s=data.ejercitos.find(a=>a.slug===army)?.hechizos.find(s=>s.id===id);
    if(!s)return;
    const entry={id,phase:t.phase,success:d.success,targets:affected(geo,board,s,d.spell),...(caster?{caster}:{})};
    (t.casts??=[]).push(entry);
    if(t.casts.length>1000)t.casts.shift();
    return entry;
  }
  function repeated(turn,id,targets){
    const ids=new Set(targets);
    return !!turn.casts?.some(c=>c.id===id&&c.success&&!c.dispelled&&c.targets.some(t=>ids.has(t)));
  }
  function scouting(p,profile,army){
    const type=profile?.en;
    const flying=p.gear?.some(g=>{
      const mount=army?.unidades.find(u=>u.nombre===g.name);
      return g.mount&&/Dragon|Griffon|Pegasus|Flying Carpet|Hippogriff|Wyvern|Great Eagle|Manticore/.test(mount?.en);
    });
    if(p.pace===100||flying||["Rangers","Ninja","Gutter Runners","Gorgers","Waywatchers"].includes(type))return 3;
    if(p.tipo==="General"||p.tipo==="Caballería"&&profile?.armadura==="6+"||
       ["Ethereal Host","Warhounds","Huntsmen","Skirmishers"].includes(type)||p.gear?.some(g=>g.support))return 2;
    if(p.character&&+p.mando===8||["Rat Swarms","Skinks"].includes(type)||
       p.tipo==="Caballería"&&["–","5+"].includes(profile?.armadura))return 1;
    return 0;
  }
  // Unidades que no se colocan al explorar: infiltradores (Rangers y equivalentes) y emboscados
  // de los hombres bestia. Siguen sumando sus puntos de exploración.
  function infiltrates(profile,army){
    const type=profile?.en;
    if(["Rangers","Gutter Runners","Gorgers","Waywatchers","Ninja"].includes(type))return "infiltrate";
    if(army==="beastmen"&&["Gor","Ungor"].includes(type))return "ambush";
    return null;
  }
  // Disparo según Warmaster Revolution: reglas de Disparo, Artillería y máquinas y las
  // reglas especiales de cada ejército (2.26). Los jugadores pueden corregir cada valor.
  const SKIRMISH=["Pistoliers","Light Cavalry","Hobgoblins","Hobgoblin Wolf Riders","Gutter Runners","Ninja",
    "Desert Riders","Magic Carpets","Horse Archers","Cossacks","Skinks","Salamanders","Terradons","Stegadon",
    "Centigors","Chaos Spawn","Hu Cavalry","Wolf Riders","Warhawk Riders"];
  const SHORT=["Blunderbusses","Leadbelchers","Gnoblars","Goblins","Ungor"];
  const BOLT=["Bone Thrower","Elven Bolt Thrower","Warp Lightning-Cannon","Spear Chukka","Bolt Thrower","Triple Bows","Galloper Guns"];
  const SIXTY=["Cannon","Skull Chukka","Rock Lobber","Doom Diver","Earthshaker Cannon","Death Rocket","Rocket Launcher","Scrap Launcher"];
  const PIERCING=["Handgunners","Helblaster","Steam Tank","Gyrocopter","Jezzails","Red Guard","War Wagon","Blunderbusses",
    "Waywatchers","Handguns","Ashigaru Teppo","Leadbelchers","Death Rocket","Rocket Launcher"];
  const NO_SAVE=["Cannon","Galloper Guns","Skull Chukka","Rock Lobber","Earthshaker Cannon","Scrap Launcher","Trebuchet",
    "Bone Thrower","Spear Chukka","Bolt Thrower","Triple Bows"];
  const STEADY=["Archers","Glade Guard","Waywatchers"];
  function projectile(name,ranged){
    if(name==="Elven Bolt Thrower")return null;
    if(/bounce/.test(ranged||""))return "bounce";
    if(/skewer/.test(ranged||"")||["Bolt Thrower","Bone Thrower","Spear Chukka","Triple Bows"].includes(name))return "skewer";
    return null;
  }
  function shootThreshold(target,weapon,modifier=0){
    const cover=["Infantería","Artillería"].includes(target.tipo)?target.fortified?2:target.defended?1:0:0;
    const cannon=["Cannon","Galloper Guns"].includes(weapon);
    return Math.max(2,Math.min(6,4+Math.max(0,cover-Number(cannon))+modifier));
  }
  function shooting(army,name,attacks=""){
    const ranged=String(attacks).split("/")[1];
    const variable=/^(2?)D6$/i.exec(String(ranged||"").replace(/^1(?=D6)/i,""))?.[0].toUpperCase()||null;
    const range=SKIRMISH.includes(name)||SHORT.includes(name)?15:/Dragon|War Hydra/.test(name)?20:
      BOLT.includes(name)?40:SIXTY.includes(name)?60:name==="Trebuchet"?80:30;
    const repeating=army==="dark-elves"&&["Crossbowmen","Dark Riders"].includes(name);
    const steady=STEADY.includes(name)&&["high-elves","wood-elves"].includes(army);
    // Ataques por peana a una distancia dada.
    const per=gap=>name==="Helblaster"?(gap<=10?8:gap<=20?4:2):repeating?(gap<=15?2:1):variable?0:parseInt(ranged,10)||1;
    return {range,stone:["Rock Lobber","Skull Chukka"].includes(name),omni:SKIRMISH.includes(name)||["Steam Tank","Gyrocopter","War Wagon"].includes(name),
      armour:NO_SAVE.includes(name)?"ignore":PIERCING.includes(name)?1:0,hit:steady?-1:0,variable,repeating,per,ranged};
  }
  // Ataques variables: se tiran primero los dados de cantidad y después los ataques.
  function variableAttacks(variable,random,groups=1){
    const faces=Array.from({length:(variable==="2D6"?2:1)*Math.max(1,Math.min(10,groups))},random);
    return {faces,count:Math.max(1,Math.min(100,faces.reduce((a,b)=>a+b,0)))};
  }
  // Retroceso: 1D6 por impacto. Defendida ignora el primero y fortificada los dos primeros,
  // así que se tiran solo los impactos restantes. Un 6 confunde. Superar el paso completo desbanda.
  // Cada ataque queda separado de su salvación y del siguiente disparo del mismo origen.
  // Identidad de la salva independiente del historial visible de dados.
  function legacyShot(board,row){
    if(row.salvo||!row.pending)return null;
    const matches=r=>r.source===row.source&&r.target===row.target;
    if(board.turn.fire.filter(r=>r.phase===board.turn.phase&&matches(r)).length!==1)return null;
    const d=board.rolls.find(d=>d.shot&&matches(d.shot));
    const B=typeof module==="undefined"?battle:require("./battle");
    return d&&d.context===B.rollContext(board.turn)&&!d.shot.save&&!d.shot.salvo&&d.exitos===row.hits&&d.shot.spell===row.spell?d:null;
  }
  function pendingShot(board,shot){
    return board.turn.fire?.find(r=>r.salvo===shot.salvo&&r.phase===board.turn.phase&&
      r.source===shot.source&&r.target===shot.target&&r.pending&&!r.closed);
  }
  function trackShot(board,d){
    const t=board.turn;
    if(d.drive&&t.fire){
      for(const row of t.fire)if(!row.closed&&row.target===d.drive.unit&&row.phase===t.phase)row.closed=true;
    }
    if(!d.shot)return;
    const {source,target,spell,save,armour,stands}=d.shot;
    const hits=d.dados.filter(n=>n>=d.objetivo).length;
    const fire=t.fire??=[];
    if(save){
      const row=d.shot.salvo?pendingShot(board,d.shot):fire.slice().reverse().find(r=>r.phase===t.phase&&r.pending&&r.source===source&&r.target===target&&r.spell===spell);
      if(row){row.pending=false;row.hits=Math.max(0,row.hits-hits)}
      return;
    }
    let next=1+fire.reduce((n,r)=>Math.max(n,r.salvo||0),0);
    if(next>1e9){const ids=new Set(fire.map(r=>r.salvo));next=1;while(ids.has(next))next++}
    d.shot={...d.shot,salvo:next};
    fire.push({source,target,salvo:next,armour:armour||0,range:d.shot.range,distance:d.shot.distance,phase:t.phase,hits,pending:!!(armour&&hits),...(spell?{spell}:{}),...(stands?{stands}:{})});
    if(fire.length>1000)fire.shift();
  }
  function driveBack(faces,full=0,skulls=0){
    const total=faces.reduce((a,b)=>a+b,0);
    return {total,confused:faces.some((n,i)=>n>=(i<skulls?4:6)),rout:full>0&&total>full};
  }
  function driveDice(hits,target){
    const ignored=target?.fortified?2:target?.defended?1:0;
    return {ignored:Math.min(ignored,hits),count:Math.max(0,hits-ignored)};
  }
  function combatBonus(board,p,target,mode,cm){
    if(mode==="pursuit")return 1+Math.floor(Math.max(0,cm)/3);
    if(mode!=="charge"&&!(mode==="advance"&&board.variants?.forceful))return 0;
    if(target?.fortified||target?.defended||p?.stream)return 0;
    return ["Monstruo","Carro"].includes(p?.tipo)?2:1;
  }
  function combat({stands,attacks,bonus,hits,saves,health,difference,losers}){
    const unblocked=Math.max(0,hits-saves);
    return {dice:Math.min(100,Math.max(1,stands*(attacks+bonus))),unblocked,
      lost:Math.floor(unblocked/health),left:unblocked%health,retreat:Math.ceil(difference/losers)};
  }
  // Resultado de un asalto: impactos causados más apoyos de cada bando. La retirada se reparte
  // entre las unidades derrotadas, redondeando hacia arriba y con un mínimo de 1 cm.
  function outcome({dealt,taken,ours=0,theirs=0,losers=1}){
    const mine=dealt+ours,rival=taken+theirs,difference=Math.abs(mine-rival);
    return {mine,rival,difference,winner:mine>rival?"ours":mine<rival?"theirs":"draw",
      retreat:difference?Math.max(1,Math.ceil(difference/Math.max(1,losers))):0};
  }
  // Apoyos de un combate según la regla de Combate: solo infantería, peana exactamente detrás o
  // al lado de una peana que combate por su frente, con la misma orientación, sin tocar enemigos
  // y de una unidad no confundida. Cada peana de apoyo suma +1 una sola vez.
  function supports(geo,board,start,participants=new Set()){
    const units=board.pieces.filter(p=>p.kind==="unit"&&!p.character&&p.side&&p.side!=="n");
    const all=units.flatMap(u=>geo.stands(u).map(s=>({...s,unit:u})));
    const links=new Map(units.map(u=>[u,new Set()]));
    function link(a,b){links.get(a).add(b);links.get(b).add(a)}
    const fighting=new Set(),busy=new Set();
    function contact(a,b){
      busy.add(a);
      const l=geo.local(a,b);
      if(a.unit.tipo==="Infantería"&&l.y<0&&Math.abs(l.x)<(a.w+b.w)/2-1e-6)fighting.add(a);
    }
    for(const [i,a] of all.entries())for(let j=i+1;j<all.length;j++){
      const b=all[j];
      if(geo.allied(a.unit.side,b.unit.side)||Math.abs(a.x-b.x)>8||Math.abs(a.y-b.y)>8||geo.separation(a,b)>=1e-6)continue;
      link(a.unit,b.unit);contact(a,b);contact(b,a);
    }
    // Una unidad que apoya dos frentes enlaza ambos combates. Cada peana suma a lo sumo una vez.
    const used=new Set(),near=(v,t)=>Math.abs(v-t)<.01;
    for(const t of all){
      if(t.unit.tipo!=="Infantería"||t.unit.confused||t.unit.status==="Confundida"||busy.has(t))continue;
      for(const s of fighting){
        if(!geo.allied(s.unit.side,t.unit.side)||Math.abs(((t.rot-s.rot)%360+540)%360-180)>=1)continue;
        const l=geo.local(s,t);
        if(near(l.x,0)&&near(l.y,(s.h+t.h)/2)||near(l.y,0)&&near(Math.abs(l.x),(s.w+t.w)/2)){
          link(t.unit,s.unit);used.add(t);
        }
      }
    }
    participants.add(start);
    for(const u of participants)for(const e of links.get(u)||[])participants.add(e);
    const count={a:0,b:0};
    for(const t of used)if(participants.has(t.unit))count[geo.team(t.unit.side)]++;
    return count;
  }
  // Rebote del cañón y ensarte del lanzavirotes (Artillería y máquinas). El proyectil golpea el
  // punto más cercano de la peana blanco, la atraviesa y, en el rebote, sigue 5 cm más. Ataques:
  // 2 al blanco, +1 por cada otra peana suya en el recorrido y 1 por peana de otra unidad.
  // El ensarte alcanza como mucho una peana más, en contacto con la primera.
  function trajectory(geo,board,a,b,target,kind){
    const c=geo.local(b,a),clamp=(v,r)=>Math.max(-r,Math.min(r,v));
    const hit=geo.world(b,clamp(c.x,b.w/2),clamp(c.y,b.h/2));
    let dx=hit.x-a.x,dy=hit.y-a.y;const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    const inside=p=>{const l=geo.local(b,p);return Math.abs(l.x)<=b.w/2+1e-9&&Math.abs(l.y)<=b.h/2+1e-9};
    let t=0;
    while(t<20&&inside({x:hit.x+dx*(t+.02),y:hit.y+dy*(t+.02)}))t+=.02;
    const exit={x:hit.x+dx*t,y:hit.y+dy*t};
    const reach=kind==="bounce"?5:Math.hypot(b.w,b.h)*2;
    const end={x:exit.x+dx*reach,y:exit.y+dy*reach};
    const along=s=>(s.x-exit.x)*dx+(s.y-exit.y)*dy;
    let crossed=board.pieces.filter(p=>p.kind==="unit"&&!p.character).flatMap(u=>geo.stands(u).map(s=>({...s,unit:u})))
      .filter(s=>!(s.unit.id===target.id&&s.i===b.i)&&geo.crosses(exit,end,s)).sort((x,y)=>along(x)-along(y));
    if(kind==="skewer")crossed=crossed.filter(s=>geo.separation(s,b)<1e-6).slice(0,1);
    const others={};
    for(const s of crossed)if(s.unit.id!==target.id)others[s.unit.id]=(others[s.unit.id]||0)+1;
    return {from:hit,to:kind==="bounce"?end:crossed[0]?{x:crossed[0].x,y:crossed[0].y}:exit,
      attacks:2+crossed.filter(s=>s.unit.id===target.id).length,others,crossed};
  }
  function volley(geo,board,shooter,target,range,omni){
    const from=geo.stands(shooter),to=geo.stands(target);
    const obstacles=board.pieces.filter(p=>p!==shooter&&p!==target&&(
      p.kind==="unit"&&!p.character||geo.screens(p)));
    return from.map(a=>{
      const choices=to.map(b=>{
        const gap=geo.separation(a,b);
        const line=gap<=range+1e-7&&geo.shootingSight(a,b,omni,[...obstacles,...from.filter(q=>q!==a),...to.filter(q=>q!==b)]);
        return {a,b,gap,line};
      });
      return choices.sort((x,y)=>Number(!!y.line)-Number(!!x.line)||x.gap-y.gap)[0];
    });
  }
  // Códigos estables para que cada cliente traduzca la misma respuesta.
  const messages={
    "full": "Servidor lleno",
    "gone": "Sala no disponible",
    "badSeat": "Plaza no válida",
    "busy": "Pieza reservada",
    "expired": "Invitación caducada",
    "closed": "Sala cerrada",
    "tab": "Plaza abierta en otra pestaña",
    "declined": "Solicitud no aceptada",
    "invalidInvite": "Invitación caducada, usada o anfitrión ausente",
    "removed": "El anfitrión ha retirado tu plaza",
    "revoked": "Invitación revocada",
    "hostOffline": "Anfitrión desconectado",
    "pending": "Hay un cambio pendiente",
    "cancelled": "Cambio cancelado",
    "tooBig": "Mesa demasiado grande",
    "save": "Fallo al guardar la sala",
    "invalidPlan": "Plan no válido",
    "invalidCast": "Hechizo no válido",
    "invalidOp": "Operación inválida",
    "invalid": "Acción inválida",
    "action": "Acción no válida",
    "rejoin": "Espera a que vuelva el rival",
    "open": "No se pudo abrir la sala",
    "order": "Revisa los avisos de mando",
    "undo": "Deshacer o rehacer un movimiento",
    "edit": "Solo puedes editar tus tropas",
    "unlock": "Desbloquea la escenografía",
    "terrain": "Cambiar la escenografía",
    "turn": "Mover tropas fuera de turno",
    "troops": "Solo puedes retirar tus tropas",
    "remove": "Retirar terreno",
    "host": "El anfitrión elige el paisaje",
    "land": "Cambiar el paisaje",
    "reserves": "Reservas del otro bando",
    "loss": "Bajas del otro bando",
    "release": "Desbloquear el terreno",
    "points": "Puntos del otro bando",
    "revision": "Revisión no válida",
    "own": "Solo puedes mover tus tropas",
    "changed": "La pieza ha cambiado",
    "moveTerrain": "Mover escenografía",
    "denied": "Movimiento no permitido",
    "stale": "Mesa actualizada. Repite la acción",
    "mark": "Marca solo tus propias piezas",
    "guide": "Activar la guía de despliegue. Antes de empezar, ambos bandos podrán mover sus piezas libremente",
    "opponent": "Es el turno del rival",
    "landscape": "El anfitrión elige el paisaje con la escenografía desbloqueada",
    "history": "Conserva las tiradas de la sala",
    "replace": "Sustituir la mesa, incluidas las piezas y el turno",
    "archive": "Datos de partida incompatibles.",
    "setup": "Revisa los datos del despliegue.",
    "startA": "Comenzar la batalla con el bando Azul",
    "startB": "Comenzar la batalla con el bando Rojo",
    "players": "Número de jugadores no válido",
    "playersHost": "El anfitrión elige el número de jugadores",
    "playersChange": "Cambiar el número de jugadores",
    "playersSeat": "Retira antes la plaza del aliado",
    "noSeat": "No quedan plazas"
  };
  const codes=new Map(Object.entries(messages).map(([code,text])=>[text,code]));
  function command(targets,spec){
    return {targets:targets.map(p=>p.label),base:spec.base,ordinal:spec.repeats+1,distance:spec.distance,
      ...(spec.road?{road:true}:{}),...(spec.heavy?{heavy:true}:{}),...(spec.blunders?{blunders:spec.blunders}:{}),...(spec.planBonus?{planBonus:spec.planBonus}:{}),penalty:spec.penalty,adjustment:spec.adjustment,casualties:spec.casualties,
      nearby:spec.nearby,dense:spec.dense,warnings:spec.warnings};
  }
  function incident(p,kind){
    if(!p||p.kind!=="unit"||!["home","blunder","exit","giant","steam","rocket"].includes(kind))throw new Error("Acción inválida");
    return {kind,unit:p.id,actor:p.label,lost:p.character?0:(p.initial||p.stands||3)-(p.stands||3)};
  }
  function incidentResult(event,face){
    if(event.kind==="home")return ["Regreso de voladores",face*10+" cm"];
    // Tablas especiales de las fichas de ejército (2.26).
    if(event.kind==="giant")return ["Gigante descontrolado",[
      "Se queda quieto. No mueve ni combate.",
      "Avanza en línea recta hacia el borde más cercano y carga contra lo que encuentre. Mantiene la posición si gana.",
      "Lanza algo a la unidad visible más cercana a 1D6×5 cm: 3 ataques.",
      "Avanza recto a paso completo. Carga al enemigo, atraviesa a los aliados y los confunde. Se detiene si no puede pasar.",
      "Avanza hacia el enemigo visible más cercano, atravesando y confundiendo a los aliados. Sin enemigo visible, no hace nada.",
      "Carga a doble movimiento al enemigo visible más cercano y dobla sus ataques en el primer asalto. Sin enemigo visible, no hace nada."][face-1]];
    if(event.kind==="steam")return ["Avería del tanque de vapor",[
      "Destruido. Retíralo como baja.",
      "Averiado. No vuelve a mover; si se le obliga, queda destruido. Puede disparar y combatir.",
      "Atascado. Este turno no mueve ni dispara.",
      "Comandante abatido. No mueve este turno y sufre −1 al mando el resto de la partida.",
      "Parada momentánea. No mueve este turno.",
      "Sobrepresión. No mueve este turno y dispara con 6 ataques."][face-1]];
    if(event.kind==="rocket")return ["Fallo del cohete de muerte",
      face===1?"¡Bum! El cohete explota.":face<=3?"Fallido. Un solo ataque.":
      face<=5?"Se pasa: 1D6 ataques contra la primera unidad más allá del blanco. Un 1 ya no repite el fallo.":"2D6 ataques en lugar de 1D6."];
    if(event.kind==="blunder")return ["Pifia de héroe o hechicero",
      face===1?"La unidad elegida sufre −1 al mando el resto de la batalla. La unidad no mueve más esta fase.":
      face<=3?"Si hay un enemigo visible a un paso completo, la unidad se aleja fuera de su alcance. En otro caso, alto.":
      face<=5?"Alto. Sin más órdenes esta fase.":"Avanza hacia el enemigo visible más cercano y carga si es posible."];
    const score=face-event.lost;
    return ["Salida de mesa",face+" − "+event.lost+" = "+score,score<=0?"Baja":
      score<=2?"Reserva. Repite al inicio del próximo turno propio.":
      score<=4?"Regresa al mismo punto del borde sin mover más este turno.":"Regresa al mismo punto del borde. Al inicio del turno puede mover con normalidad."];
  }
  return {cast,legacyShot,pendingShot,trackShot,trackCast,affected,repeated,scouting,infiltrates,projectile,shootThreshold,shooting,variableAttacks,driveBack,driveDice,combatBonus,combat,outcome,supports,trajectory,volley,messages,codes,command,incident,incidentResult};
})();
if(typeof module!=="undefined")module.exports=assists;
