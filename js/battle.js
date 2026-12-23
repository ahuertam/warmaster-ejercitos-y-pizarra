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
    return {...firstTurn(turn.starter),active,round:turn.round+Number(active===turn.starter),
      passed:turn.passed+1};
  }

  const cost=p=>(p.points||0)+(p.extras||0)+(p.gear||[]).reduce((sum,g)=>sum+g.points,0);
  function objectives(board,side){
    return board.pieces.filter(p=>p.kind==="marker"&&p.token==="Objetivo"&&p.side===side)
      .reduce((sum,p)=>sum+(p.reward||0),0);
  }
  const phaseIndex=t=>t.passed*phases.length+t.phase;
  function note(t,text,until){
    const end=(t.passed+1)*phases.length;
    const due={note:null,phase:phaseIndex(t)+1,turn:end,next:end+phases.length}[until];
    return {text,round:t.round,side:t.active,due};
  }
  const due=(turn,n)=>n.due!=null&&phaseIndex(turn)>=n.due;
  function score(board,side) {
    const alive=troops(board,side);
    const dead=(board.fallen||[]).filter(p=>p.side===side);
    const counts=p=>!p.character&&!p.noBreak;
    const units=[...alive,...dead].filter(counts);
    const value=p=>p.noVP?0:cost(p);
    const reduced=alive.filter(p=>!p.character && p.initial>=3 && p.stands===1);
    const lost=dead.filter(counts).length+reduced.filter(counts).length/2;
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
    return Math.max(0,geo.edgeDistance(leader,target)-1.25);
  }

  function eligible(p) {
    return p?.kind==="unit" && !p.character && sides.includes(p.side);
  }
  function members(board,p) {
    if(!p)return [];
    return p.brigade?board.pieces.filter(q=>q.brigade===p.brigade):[p];
  }
  function detach(board,p) {
    if(!p?.brigade)return;
    const group=members(board,p);
    delete p.brigade;
    if(group.length<=2)for(const unit of group)delete unit.brigade;
  }
  function group(board,units,id) {
    if(units.length<2||units.length>4||new Set(units).size!==units.length||
       !units.every(p=>eligible(p)&&p.side===units[0].side&&board.pieces.includes(p)))return false;
    for(const p of units)detach(board,p);
    for(const p of units)p.brigade=id;
    return true;
  }
  function inContact(geo,units) {
    if(!units.length)return false;
    if(units.some((p,i)=>units.slice(i+1).some(q=>geo.overlap(p,q))))return false;
    const linked=new Set([units[0]]);
    for(const p of linked){
      for(const q of units)if(!linked.has(q)&&geo.separation(p,q)<1e-6)linked.add(q);
    }
    return linked.size===units.length;
  }
  // Tomar la posición inicial al emitir la primera orden permite preparar la mesa antes.
  function orderStart(board) {
    return board.pieces.filter(eligible).map(({id,x,y,rot,formation,stands,front,side,layout})=>
      ({kind:"unit",id,x,y,rot,formation,stands:stands||3,front:front||4,side,...(layout?{layout:[...layout]}:{})}));
  }
  // Tras dividir ABCD, se puede terminar A y pasar a BCD, pero no volver a A.
  function followsSequence(previous,leader,targets) {
    const ids=targets.map(p=>p.id);
    for(const id of ids){
      const lastIndex=previous.map(o=>o.units.includes(id)).lastIndexOf(true);
      if(lastIndex<0)continue;
      const parent=previous[lastIndex];
      if(parent.leader!==leader.id || !ids.every(k=>parent.units.includes(k)))return false;
      for(const later of previous.slice(lastIndex+1)){
        if(later.leader!==leader.id || later.units.some(k=>!parent.units.includes(k)||ids.includes(k)))return false;
      }
    }
    return true;
  }

  function order(geo,board,leader,targets,{base,dense,adjustment}) {
    const log=board.turn.orders;
    const side=leader.side;
    const previous=log.filter(o=>o.side===side);
    const last=previous[previous.length-1];
    const distance=Math.max(...targets.map(t=>commandDistance(geo,leader,t)));
    const opponents=troops(board,side==="a"?"b":"a").filter(p=>!p.character);
    const nearby=targets.some(t=>opponents.some(p=>geo.separation(t,p)<=20+1e-8));
    const casualties=Math.max(0,...targets.map(t=>(t.initial||t.stands||3)-(t.stands||3)-Number(!!t.supportLost)));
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
    if(!followsSequence(previous,leader,targets))
      warnings.push("Revisa la secuencia de órdenes de estas tropas.");
    if(targets.some(t=>["En combate","Confundida"].includes(t.status)))
      warnings.push("Revisa si el estado de la unidad permite recibir órdenes.");
    if(targets.length>1){
      if(!inContact(geo,targets))warnings.push("La brigada debe estar en contacto sin solaparse.");
      if(board.turn.start){
        const initial=targets.map(t=>board.turn.start.find(p=>p.id===t.id && p.side===t.side));
        if(initial.includes(undefined)||!inContact(geo,initial))
          warnings.push("Las unidades no estaban en contacto al inicio de las órdenes.");
      }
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
      recordGroup([{p,before}]);
    }
    function recordGroup(entries) {
      const changes=entries.map(({p,before})=>({id:p.id,before,after:pose(p)}));
      if(!changes.some(({before,after})=>Object.keys(after).some(k=>Math.abs(before[k]-after[k])>=1e-8)))return;
      past.push(changes);
      if(past.length>100)past.shift();
      future.length=0;
    }
    function apply(board,redo=false) {
      const from=redo?future:past,to=redo?past:future;
      while(from.length){
        const changes=from.pop();
        const pieces=changes.map(event=>board.pieces.find(p=>p.id===event.id));
        if(pieces.some(p=>!p || (board.terrainLocked&&p.kind==="terrain")))continue;
        pieces.forEach((p,i)=>Object.assign(p,redo?changes[i].after:changes[i].before));
        to.push(changes);
        return pieces[0];
      }
    }
    function forget(pieces) {
      const ids=new Set(pieces.map(p=>p.id));
      for(const stack of [past,future]){
        for(let i=stack.length-1;i>=0;i--)
          if(stack[i].some(change=>ids.has(change.id)))stack.splice(i,1);
      }
    }
    return {pose,record,recordGroup,apply,forget,clear(){past.length=future.length=0},
      get canUndo(){return past.length>0},get canRedo(){return future.length>0}};
  }

  return {sides,names,phases,started,firstTurn,nextTurn,score,cost,objectives,note,due,order,resolve,
    distancePenalty,commandDistance,range,movements,troops,eligible,members,group,detach,inContact,orderStart};
})();
if(typeof module!=="undefined")module.exports=battle;
