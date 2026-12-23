"use strict";
// Cálculos compartidos por el navegador, el lector de partidas y las salas.
const assists=(()=>{
  function cast(data,request,die){
    const {army,id,modifier,from,to}=request;
    const spell=data.ejercitos.find(a=>a.slug===army)?.hechizos.find(s=>s.id===id);
    if(!spell||!Number.isInteger(modifier)||Math.abs(modifier)>12||
      ![from,to].every(v=>typeof v==="string"&&v.length<=220&&v.trim())||
      !Number.isInteger(die)||die<1||die>6)throw new Error("Hechizo no válido");
    const objetivo=parseInt(spell.tirada,10);
    const success=die===6||die!==1&&die+modifier>=objetivo;
    return {spell:{army,id,modifier,from,to},dados:[die],objetivo,exitos:Number(success),success};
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
  function combat({stands,attacks,bonus,hits,saves,health,difference,losers}){
    const unblocked=Math.max(0,hits-saves);
    return {dice:Math.min(100,Math.max(1,stands*(attacks+bonus))),unblocked,
      lost:Math.floor(unblocked/health),left:unblocked%health,retreat:Math.ceil(difference/losers)};
  }
  function volley(geo,board,shooter,target,range,omni){
    const from=geo.stands(shooter),to=geo.stands(target);
    const obstacles=board.pieces.filter(p=>p!==shooter&&p!==target&&(
      p.kind==="unit"&&!p.character||p.kind==="terrain"&&["Bosque","Edificio","Colina","Casa","Granja"].includes(p.terrain)));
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
    "startB": "Comenzar la batalla con el bando Rojo"
  };
  const codes=new Map(Object.entries(messages).map(([code,text])=>[text,code]));
  function command(targets,spec){
    return {targets:targets.map(p=>p.label),base:spec.base,ordinal:spec.repeats+1,distance:spec.distance,
      penalty:spec.penalty,adjustment:spec.adjustment,casualties:spec.casualties,
      nearby:spec.nearby,dense:spec.dense,warnings:spec.warnings};
  }
  function incident(p,kind){
    if(!p||p.kind!=="unit"||!["home","blunder","exit"].includes(kind))throw new Error("Acción inválida");
    return {kind,unit:p.id,actor:p.label,lost:p.character?0:(p.initial||p.stands||3)-(p.stands||3)};
  }
  function incidentResult(event,face){
    if(event.kind==="home")return ["Regreso de voladores",face*10+" cm"];
    if(event.kind==="blunder")return ["Pifia de héroe o hechicero",
      face===1?"−1 al mando de una unidad para el resto de la batalla. Alto.":
      face<=3?"Aléjate del enemigo visible a paso completo si está cerca. En otro caso, alto.":
      face<=5?"Alto. Sin más órdenes esta fase.":"Avanza hacia el enemigo visible más cercano y carga si es posible."];
    const score=face-event.lost;
    return ["Salida de mesa",face+" − "+event.lost+" = "+score,score<=0?"Baja":
      score<=2?"Reserva. Repite al inicio del próximo turno propio.":
      score<=4?"Regresa al mismo borde sin mover más este turno.":"Regresa al mismo borde conservando la orientación."];
  }
  return {cast,scouting,combat,volley,messages,codes,command,incident,incidentResult};
})();
if(typeof module!=="undefined")module.exports=assists;
