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
  // Voladores que regresan sin orden a cualquier distancia de un personaje.
  const HOMING=["Carrion","Fell Bats"];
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
  function shooting(army,name,attacks=""){
    const ranged=String(attacks).split("/")[1];
    const variable=/^(2?)D6$/i.exec(String(ranged||"").replace(/^1(?=D6)/i,""))?.[0].toUpperCase()||null;
    const range=SKIRMISH.includes(name)||SHORT.includes(name)?15:/Dragon|War Hydra/.test(name)?20:
      BOLT.includes(name)?40:SIXTY.includes(name)?60:name==="Trebuchet"?80:30;
    const repeating=army==="dark-elves"&&["Crossbowmen","Dark Riders"].includes(name);
    const steady=STEADY.includes(name)&&["high-elves","wood-elves"].includes(army);
    // Ataques por peana a una distancia dada.
    const per=gap=>name==="Helblaster"?(gap<=10?8:gap<=20?4:2):repeating?(gap<=15?2:1):variable?0:parseInt(ranged,10)||1;
    return {range,omni:SKIRMISH.includes(name)||["Steam Tank","Gyrocopter","War Wagon"].includes(name),
      armour:NO_SAVE.includes(name)?"ignore":PIERCING.includes(name)?1:0,hit:steady?-1:0,variable,repeating,per,ranged};
  }
  // Ataques variables: se tiran primero los dados de cantidad y después los ataques.
  function variableAttacks(variable,random,groups=1){
    const faces=Array.from({length:(variable==="2D6"?2:1)*Math.max(1,Math.min(10,groups))},random);
    return {faces,count:Math.max(1,Math.min(100,faces.reduce((a,b)=>a+b,0)))};
  }
  // Retroceso: 1D6 por impacto. Defendida ignora el primero y fortificada los dos primeros,
  // así que se tiran solo los impactos restantes. Un 6 confunde. Superar el paso completo desbanda.
  function driveBack(faces,full=0){
    const total=faces.reduce((a,b)=>a+b,0);
    return {total,confused:faces.includes(6),rout:full>0&&total>full};
  }
  function driveDice(hits,target){
    const ignored=target?.fortified?2:target?.defended?1:0;
    return {ignored:Math.min(ignored,hits),count:Math.max(0,hits-ignored)};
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
  function supports(geo,board,start){
    const units=board.pieces.filter(p=>p.kind==="unit"&&!p.character&&p.side);
    const all=units.flatMap(u=>geo.stands(u).map(s=>({...s,unit:u})));
    const touch=(a,b)=>geo.separation(a,b)<1e-6;
    const enemies=s=>all.filter(e=>!geo.allied(e.unit.side,s.unit.side)&&touch(s,e));
    // Combate: unidades enlazadas por contactos con el enemigo desde la unidad elegida.
    const engaged=new Set([start]);
    for(const u of engaged)for(const s of all.filter(s=>s.unit===u))for(const e of enemies(s))engaged.add(e.unit);
    const near=(v,t)=>Math.abs(v-t)<.5;
    const fighting=all.filter(s=>engaged.has(s.unit)&&s.unit.tipo==="Infantería"&&enemies(s).some(e=>{
      const l=geo.local(s,e);
      return l.y<0&&Math.abs(l.x)<(s.w+e.w)/2-1e-6;
    }));
    const count={a:0,b:0},used=new Set();
    for(const t of all){
      if(t.unit.tipo!=="Infantería"||t.unit.status==="Confundida"||used.has(t)||enemies(t).length)continue;
      if(fighting.some(s=>s!==t&&geo.allied(s.unit.side,t.unit.side)&&Math.abs(((t.rot-s.rot)%360+540)%360-180)<1&&(()=>{
        const l=geo.local(s,t);
        return near(l.x,0)&&near(l.y,(s.h+t.h)/2)||near(l.y,0)&&near(Math.abs(l.x),(s.w+t.w)/2);
      })())){used.add(t);count[geo.team(t.unit.side)]++}
    }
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
        const line=gap<=range+1e-7&&geo.sight(a,b,omni,[...obstacles,...from.filter(q=>q!==a),...to.filter(q=>q!==b)]);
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
      ...(spec.planBonus?{planBonus:spec.planBonus}:{}),penalty:spec.penalty,adjustment:spec.adjustment,casualties:spec.casualties,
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
      face===1?"El personaje sufre −1 al mando el resto de la batalla. La unidad no mueve más esta fase.":
      face<=3?"Si hay un enemigo visible a un paso completo, la unidad se aleja fuera de su alcance. En otro caso, alto.":
      face<=5?"Alto. Sin más órdenes esta fase.":"Avanza hacia el enemigo visible más cercano y carga si es posible."];
    const score=face-event.lost;
    return ["Salida de mesa",face+" − "+event.lost+" = "+score,score<=0?"Baja":
      score<=2?"Reserva. Repite al inicio del próximo turno propio.":
      score<=4?"Regresa al mismo punto del borde sin mover más este turno.":"Regresa al mismo punto del borde. Al inicio del turno puede mover con normalidad."];
  }
  return {cast,scouting,infiltrates,HOMING,shooting,variableAttacks,driveBack,driveDice,combat,outcome,supports,trajectory,volley,messages,codes,command,incident,incidentResult};
})();
if(typeof module!=="undefined")module.exports=assists;
