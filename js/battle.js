"use strict";

// Reglas locales sin dependencias de la interfaz. Las distancias están en centímetros.
const battle = (() => {
  const sides = ["a","b"];
  const names = {a:"Azul",b:"Rojo"};
  const phases = ["Mando e iniciativa","Disparo y magia","Combate"];
  const troops = (board,side) => board.pieces.filter(p => p.kind==="unit" && p.side===side);
  const started = board => sides.every(side => troops(board,side).length ||
    board.fallen?.some(p=>p.side===side));

  function firstTurn(starter="a") {
    return {starter,active:starter,round:1,phase:0,orders:[],passed:0};
  }
  function nextTurn(turn) {
    const active=turn.active==="a"?"b":"a";
    return {...turn,active,round:turn.round+Number(active===turn.starter),
      phase:0,orders:[],passed:turn.passed+1};
  }

  function score(board,side) {
    const alive=troops(board,side);
    const dead=(board.fallen||[]).filter(p=>p.side===side);
    const units=[...alive,...dead].filter(p=>!p.character);
    const value=p=>(p.points||0)+(p.extras||0);
    const reduced=alive.filter(p=>!p.character && p.initial>=3 && p.stands===1);
    const lost=dead.filter(p=>!p.character).length+reduced.length/2;
    const threshold=Math.ceil(units.length/2);
    const conceded=dead.reduce((sum,p)=>sum+value(p),0)
      +reduced.reduce((sum,p)=>sum+5*Math.ceil(value(p)/10),0);
    const general=dead.some(p=>p.character && p.tipo==="General");
    return {lost,threshold,conceded,general,withdraw:general || (threshold>0 && lost>=threshold)};
  }

  function distancePenalty(distance) {
    return Math.max(0,Math.ceil((distance-1e-8)/20)-1);
  }
  function range(role) {
    return {General:Infinity,"Héroe":60,Hechicero:20}[role] ?? 20;
  }
  function commandDistance(geo,leader,target) {
    return Math.max(0,geo.pointDistance(leader,geo.corners(target))-1.25);
  }

  function order(geo,board,leader,targets,{base,dense,adjustment}) {
    const log=board.turn.orders;
    const side=leader.side;
    const previous=log.filter(o=>o.side===side);
    const last=previous[previous.length-1];
    const distance=Math.max(...targets.map(t=>commandDistance(geo,leader,t)));
    const opponents=troops(board,side==="a"?"b":"a").filter(p=>!p.character);
    const nearby=targets.some(t=>opponents.some(p=>geo.separation(t,p)<=20+1e-8));
    const casualties=Math.max(0,...targets.map(t=>(t.initial||t.stands||3)-(t.stands||3)));
    const attempts=targets.map(t=>previous.filter(o=>o.units.includes(t.id)));
    const repeats=Math.max(...attempts.map(list=>list.length));
    const penalty=distancePenalty(distance);
    const total=base-penalty-repeats-Number(nearby)-Number(dense)-casualties+adjustment;
    const warnings=[];
    if(started(board) && board.turn.active!==side)warnings.push("Es el turno del otro bando.");
    if(board.turn.phase!==0)warnings.push("Fuera de la fase de mando.");
    if(distance>range(leader.tipo)+1e-8)warnings.push("Fuera del alcance de mando.");
    if(repeats>=3)warnings.push("Una unidad ya recibió tres órdenes.");
    if(previous.some(o=>o.general && !o.success))warnings.push("El general falló una orden.");
    else if(previous.some(o=>o.leader===leader.id && !o.success))warnings.push("Este personaje ya falló una orden.");
    if(last && last.leader!==leader.id && previous.some(o=>o.leader===leader.id))
      warnings.push("Este personaje ya terminó de dar órdenes.");
    if(attempts.some((list,i)=>list.length && (last.leader!==leader.id || !last.units.includes(targets[i].id))))
      warnings.push("Revisa la secuencia de órdenes de estas tropas.");
    if(targets.some(t=>["En combate","Confundida"].includes(t.status)))
      warnings.push("Revisa si el estado de la unidad permite recibir órdenes.");
    if(targets.length>1){
      const linked=new Set([targets[0]]);
      for(const unit of linked){
        for(const other of targets)if(geo.separation(unit,other)<1e-6)linked.add(other);
      }
      if(linked.size!==targets.length)warnings.push("La brigada no está en contacto.");
      if(repeats && !targets.every(t=>last.units.includes(t.id)))warnings.push("Comprueba la composición inicial de la brigada.");
    }
    return {base,distance,penalty,nearby,dense,casualties,repeats,adjustment,total,warnings};
  }

  function resolve(dice,total,role,repeats) {
    const sum=dice[0]+dice[1];
    if(sum===12)return {sum,success:false,result:role==="General"?"Fallo del general · sin movimiento":"Pifia · consulta la tabla"};
    if(sum<=total)return {sum,success:true,result:"Orden recibida"};
    return {sum,success:false,result:repeats?"Fallo · sin movimiento":"Fallo · medio paso, sin carga"};
  }

  // Solo se registran coordenadas y giro. Repetir un movimiento nunca repite una tirada.
  function movements() {
    const past=[],future=[];
    function pose(p){return {x:p.x,y:p.y,rot:p.rot}}
    function record(p,before) {
      const after=pose(p);
      if(Object.keys(after).every(k=>Math.abs(before[k]-after[k])<1e-8))return;
      past.push({id:p.id,before,after});
      if(past.length>100)past.shift();
      future.length=0;
    }
    function apply(board,redo=false) {
      const from=redo?future:past,to=redo?past:future;
      while(from.length){
        const event=from.pop();
        const p=board.pieces.find(p=>p.id===event.id);
        if(!p)continue;
        Object.assign(p,redo?event.after:event.before);
        to.push(event);
        return p;
      }
    }
    return {pose,record,apply,clear(){past.length=future.length=0},
      get canUndo(){return past.length>0},get canRedo(){return future.length>0}};
  }

  return {sides,names,phases,started,firstTurn,nextTurn,score,order,resolve,
    distancePenalty,commandDistance,range,movements,troops};
})();
if(typeof module!=="undefined")module.exports=battle;
