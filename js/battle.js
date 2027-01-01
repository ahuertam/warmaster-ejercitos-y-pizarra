"use strict";

// Reglas locales sin dependencias de la interfaz. Las distancias están en centímetros.
const battle = (() => {
  const geo = typeof module==="undefined"?geometry:require("./geometry");
  // sides son los equipos que se alternan el turno; players, los jugadores posibles.
  const sides = ["a","b"];
  const players = ["a","b","c","d"];
  const names = {a:"Azul",b:"Rojo",c:"Verde",d:"Morado"};
  const {team,allied} = geo;
  const variants=["heavy","lightHorse","lightFoot","descent","forceful"];
  const phases = ["Mando e iniciativa","Disparo y magia","Combate"];
  // Tropas de un equipo (con su aliado). Para las de un solo jugador, filtra por p.side.
  const troops = (board,side) => board.pieces.filter(p => p.kind==="unit" && allied(p.side,side));
  const started = board => sides.every(side => troops(board,side).length ||
    board.fallen?.some(p=>allied(p.side,side)));

  function firstTurn(starter="a") {
    return {starter,active:starter,round:1,phase:0,orders:[],passed:0};
  }
  function commander(board){
    if(!board.sequential||board.turn.phase!==0)return null;
    const side=board.turn.active,ally=side==="a"?"c":"d";
    return players.indexOf(ally)<(board.players||2)?board.turn.ally?ally:side:null;
  }
  function canCommand(board,leader,troop){
    return eligible(troop)&&!!leader?.character&&(troop.side===leader.side||
      !!board.sharedCommand&&leader.tipo==="General"&&allied(troop.side,leader.side));
  }
  const steps=["Iniciativa","Regreso de voladores","Órdenes","Mover personajes"];
  const commandStep=t=>Math.max(t.step||0,t.orders.length?2:0);
  const phaseName=t=>t.phase===0?steps[commandStep(t)]:phases[t.phase];
  // Las tiradas antiguas enlazan lanzamiento, dispersión y disparo por fase completa.
  const rollContext=t=>"R"+t.round+" · "+names[t.active]+" · "+phases[t.phase];
  const flyingTroop=p=>eligible(p)&&p.pace===100;
  const carrion=p=>p.artId==="tomb-kings/carrion"||p.army==="tomb-kings"&&["Buitres","Carrion"].includes(p.label);
  const engaged=(board,p)=>p.status==="En combate"||board.pieces.some(q=>eligible(q)&&!allied(q.side,p.side)&&geo.separation(p,q)<1e-6);
  function flightStart(board,p){
    const characters=troops(board,p.side).filter(q=>q.character);
    const gap=Math.min(500,...characters.map(q=>commandDistance(geo,q,p)));
    return {id:p.id,gap,engaged:engaged(board,p)};
  }
  function rememberFlyers(board){
    const t=board.turn;
    if(!t||t.flights||t.phase!==0||board.setup||board.solo?.preparing)return;
    const flyers=troops(board,t.active).filter(flyingTroop);
    if(flyers.length)t.flights=flyers.map(p=>flightStart(board,p));
  }
  function homeStatus(board,p){
    const t=board.turn;
    if(!flyingTroop(p))return {reason:"Comprueba que la unidad vuela."};
    const start=t.flights?.find(f=>f.id===p.id)||flightStart(board,p);
    let reason="";
    if(t.phase!==0||team(p.side)!==t.active||board.setup||board.solo?.preparing)reason="Espera al mando de tu bando.";
    else if(start.used)reason="La unidad ya ha regresado.";
    else if(commandStep(t)>1||board.pieces.some(u=>u.maneuver==="order"))reason="El regreso se hace antes de las órdenes.";
    else if(p.maneuver||start.engaged||engaged(board,p))reason="No puede regresar tras una maniobra o en combate.";
    else if(!carrion(p)&&start.gap<=20+1e-7)reason="Al inicio había un personaje aliado a 20 cm o menos.";
    else if(!troops(board,p.side).some(q=>q.character))reason="Falta un personaje aliado en la mesa.";
    return {...start,reason};
  }
  function rollHome(board,p,face){
    const state=homeStatus(board,p);
    if(state.reason||state.roll||!Number.isInteger(face)||face<1||face>6)return false;
    rememberFlyers(board);
    const t=board.turn;
    if(!t.flights.some(row=>row.id===p.id)){
      if(t.flights.length>=1000)return false;
      t.flights.push(flightStart(board,p));
    }
    Object.assign(t.flights.find(row=>row.id===p.id),{roll:face,x:p.x,y:p.y,rot:p.rot});
    t.step=1;
    return true;
  }
  function homePlan(board,p,leader){
    const state=homeStatus(board,p);
    if(state.reason||!state.roll)return {reason:state.reason||"Tira primero la distancia de regreso."};
    if(leader?.kind!=="unit"||!leader.character||!board.pieces.includes(leader)||!allied(leader.side,p.side))return {reason:"Elige un personaje aliado."};
    if(p.x!==state.x||p.y!==state.y||p.rot!==state.rot)return {reason:"La pieza ha cambiado."};
    return geo.homePlan(board,p,leader,state.roll*10);
  }
  function nextTurn(turn) {
    const active=turn.active==="a"?"b":"a";
    return {...firstTurn(turn.starter),active,round:turn.round+Number(active===turn.starter),
      passed:turn.passed+1};
  }

  const cost=p=>(p.points||0)+(p.extras||0)+(p.gear||[]).reduce((sum,g)=>sum+g.points,0);
  // A toda costa. Las dos posiciones se comprueban antes de cambiar de turno.
  function control(board){
    return board.cost.ids.map(id=>{
      const marker=board.pieces.find(p=>p.id===id&&p.token==="Objetivo");
      if(!marker)return "n";
      const near=board.pieces.filter(p=>eligible(p)&&geo.edgeDistance(marker,p)<=5+1e-7);
      return sides.find(side=>near.some(p=>allied(side,p.side)&&!flyingTroop(p))&&near.every(p=>allied(side,p.side)))||"n";
    });
  }
  function award(cost,owners,side){
    return [0,50,200][owners.filter(s=>s===side).length]/(cost.small?2:1);
  }
  const accumulated=(b,side)=>b.cost?.history.reduce((n,row)=>n+award(b.cost,row.owners,side),0)||0;
  function objectives(board,side){
    return accumulated(board,side)+board.pieces.filter(p=>!board.cost?.ids.includes(p.id)&&p.kind==="marker"&&p.token==="Objetivo"&&p.side!=="n"&&allied(p.side,side))
      .reduce((sum,p)=>sum+(p.reward||0),0);
  }
  const phaseIndex=t=>t.passed*phases.length+t.phase;
  function note(t,text,until){
    const end=(t.passed+1)*phases.length;
    const due={note:null,phase:phaseIndex(t)+1,turn:end,next:end+phases.length}[until];
    return {text,round:t.round,side:t.active,due};
  }
  const due=(turn,n)=>n.due!=null&&phaseIndex(turn)>=n.due;
  function excluded(p){
    if(p.noBreak!==undefined)return p.noBreak;
    if(p.army!=="bretonnia")return false;
    return p.artId?!["bretonnia/knights","bretonnia/grail-knights","bretonnia/pegasus-knights"].includes(p.artId):
      !["Caballeros","Caballeros del Grial","Caballeros de pegaso"].includes(p.label);
  }
  function breakInfo(pieces){
    const counted=pieces.filter(p=>!p.character&&!excluded(p)).length;
    const bonus=counted&&pieces.some(p=>p.army==="nippon")?1:0;
    return {counted,threshold:Math.ceil(counted/2)+bonus};
  }
  function score(board,side) {
    const alive=[...troops(board,side),...(board.reserves||[]).filter(p=>allied(p.side,side))];
    const dead=(board.fallen||[]).filter(p=>allied(p.side,side));
    const counts=p=>!p.character&&!excluded(p);
    const value=p=>p.noVP?0:cost(p);
    const reduced=alive.filter(p=>!p.character && p.initial>=3 && p.stands===1);
    const lost=dead.filter(counts).length+reduced.filter(counts).length/2;
    const threshold=board.terms?.thresholds?.[team(side)]??breakInfo([...alive,...dead]).threshold;
    const conceded=dead.reduce((sum,p)=>sum+value(p),0)
      +reduced.reduce((sum,p)=>sum+5*Math.ceil(value(p)/10),0);
    // Con aliados hay un general por ejército: el equipo se retira cuando caen todos.
    const general=dead.some(p=>p.character && p.tipo==="General")&&!alive.some(p=>p.character && p.tipo==="General");
    const captured=!!board.cost&&accumulated(board,team(side)==="a"?"b":"a")>=(board.cost.small?250:500);
    return {lost,threshold,conceded,general,...(captured?{captured}:{}),withdraw:captured || general || (threshold>0 && lost>=threshold)};
  }

  function freezeBreak(board){
    const unpinned={...board,terms:null};
    (board.terms??={}).thresholds=Object.fromEntries(sides.map(s=>[s,score(unpinned,s).threshold]));
  }
  const manualSiege=board=>!board.solo&&["AS01","AS02"].includes(board.sceneRef);
  function victory(board){
    if(manualSiege(board)&&!board.terms?.concede)return null;
    const a=score(board,"a"),b=score(board,"b");
    const limit=board.solo?.rounds??board.terms?.limit,concede=board.terms?.concede;
    if(!concede&&!a.withdraw&&!b.withdraw&&!(limit&&board.turn.round>limit))return null;
    const points={a:b.conceded+objectives(board,"a")+(board.bonus?.a||0),
      b:a.conceded+objectives(board,"b")+(board.bonus?.b||0)};
    if(concede){
      points[concede]=0;
      return {winner:concede==="a"?"b":"a",points,withdraw:[],concede};
    }
    const winner=points.a>points.b&&!a.withdraw?"a":points.b>points.a&&!b.withdraw?"b":null;
    return {winner,points,withdraw:sides.filter(s=>s==="a"?a.withdraw:b.withdraw)};
  }
  const confused=p=>!!p.confused||p.status==="Confundida";
  function recover(board,seats=players.filter(s=>team(s)===board.turn.active)){
    for(const p of board.pieces)if(p.kind==="unit"&&seats.includes(p.side)){
      if(p.status==="Confundida")p.status="";
      delete p.confused;
    }
  }
  function applyBlunder(p,face){
    if(face===1&&eligible(p))p.blunders=Math.min(99,(p.blunders||0)+1);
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
    return p?.kind==="unit" && !p.character && players.includes(p.side);
  }
  function paces(p,turn,board){
    const full=p.character&&p.pace!==100?60:p.pace||20,flying=full===100;
    const half=p.character?60:flying?10:full/2;
    const irregular=!!geo.ground(board,p).broken||p.formation==="custom"&&p.layout.some(i=>i%4!==p.layout[0]%4)&&
      p.layout.some(i=>Math.floor(i/4)!==Math.floor(p.layout[0]/4));
    const orders=turn.orders.filter(o=>o.units.includes(p.id));
    const failed=orders.at(-1)?.success===false;
    const normal=irregular||p.fortified||failed?half:full+(p.road?half:0);
    const halted=failed&&(orders.length>1||orders.at(-1).doubleSix);
    return {full,half,flying,failed,irregular,charge:flying?(irregular?10:60):full,
      move:p.maneuver||confused(p)||p.status==="En combate"||halted?0:normal};
  }
  function maneuverIssue(board,p,mode){
    const t=board.turn,init=mode!=="order";
    if(t.phase!==0)return "Fuera de la fase de mando e iniciativa";
    if(t.active!==team(p.side))return "Es el turno del otro bando";
    if(p.maneuver)return "La unidad ya cargó o evadió este turno";
    if(confused(p))return "Unidad confundida";
    if(p.status==="En combate")return "Unidad "+p.status.toLowerCase();
    if(init&&(t.orders.length||board.pieces.some(u=>u.maneuver==="order")))return "Ya se han dado órdenes este turno";
    if(init&&commandStep(t)>0)return "La iniciativa se resuelve antes del regreso y las órdenes.";
    if(!init&&commandStep(t)===3)return "Las órdenes van antes de mover personajes.";
    if(init&&p.reaction==="undead")return "Los no muertos no usan iniciativa";
    if(init&&p.tipo==="Artillería"&&mode!=="evade")return "La artillería solo puede evadir por iniciativa";
    if(mode==="evade"&&p.pace===100)return "Los voladores regresan al mando en lugar de evadir";
    if(mode==="evade"&&p.reaction==="frenzy")return "Los flagelantes no pueden evadir";
    if(!init&&paces(p,t).failed)return "Una orden fallida no permite cargar";
    return "";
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
  // Solo la última orden de cada puesto. Una orden posterior puede dividir la brigada.
  function looseBrigade(board,seat){
    const last=board.turn.orders.filter(o=>o.side===seat).at(-1);
    if(!last||last.units.length<2)return [];
    const rest=board.pieces.filter(p=>eligible(p)&&last.units.includes(p.id)&&p.maneuver!=="order");
    return rest.length>1&&!inContact(geo,rest)?rest:[];
  }
  const brigadeReminder="Las unidades de la última brigada que no cargaron deben acabar en contacto sin solaparse.";
  // Guardar al abrir Órdenes o, si se omite el selector, al emitir la primera orden.
  function orderStart(board) {
    return board.pieces.filter(eligible).map(({id,x,y,rot,formation,stands,front,depth,side,layout,poses})=>
      ({kind:"unit",id,x,y,rot,formation,stands:stands||3,front:front||4,...(depth?{depth}:{}),side,...(layout?{layout:[...layout]}:{}),
        ...(formation==="posed"&&poses?{poses:structuredClone(poses)}:{})}));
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

  // Orden de infiltración (Rangers y equivalentes): cualquier personaje, con alcance a toda la
  // mesa. Se aplican la distancia y el enemigo cercano, pero no el terreno denso.
  function order(geo,board,leader,targets,{base,dense,adjustment}) {
    // Solo cuenta como infiltración la orden a una única unidad infiltrada.
    const infiltrating=targets.length===1&&!!targets[0].infiltrating;
    dense=!infiltrating&&!!(dense||targets.some(t=>t.stream||geo.ground(board,t).dense));
    const log=board.turn.orders;
    const side=leader.side;
    const previous=log.filter(o=>o.side===side);
    const last=previous[previous.length-1];
    const distance=Math.max(...targets.map(t=>commandDistance(geo,leader,t)));
    const opponents=troops(board,team(side)==="a"?"b":"a").filter(p=>!p.character);
    const nearby=targets.some(t=>t.reaction!=="undead"&&opponents.some(p=>geo.separation(t,p)<=20+1e-8));
    const casualties=Math.max(0,...targets.map(t=>(t.initial||t.stands||3)-(t.stands||3)-Number(!!t.supportLost)));
    const attempts=targets.map(t=>log.filter(o=>o.units.includes(t.id)));
    const repeats=Math.max(...attempts.map(list=>list.length));
    const penalty=distancePenalty(distance);
    // Planes de batalla (opcional). Cada personaje gasta el bono al tirar, incluso si falla.
    const planBonus=board.battlePlans && board.turn.round===1 && board.turn.active===team(side) &&
      base<10 && !previous.some(o=>o.leader===leader.id) ? 1 : 0;
    const blunders=Math.max(0,...targets.map(t=>t.blunders||0));
    const heavy=!!board.variants?.heavy&&targets.some((t,i)=>attempts[i].length&&t.tipo==="Caballería"&&parseInt(t.armour??t.stats?.armadura,10)===4);
    const road=targets.every(t=>t.road);
    const total=base+planBonus+Number(road)-blunders-Number(heavy)-penalty-repeats-Number(nearby)-Number(dense)-casualties+adjustment;
    const warnings=[];
    if(started(board) && board.turn.active!==team(side))warnings.push("Es el turno del otro bando.");
    if(board.turn.phase!==0)warnings.push("Fuera de la fase de mando.");
    else if(commandStep(board.turn)===3)warnings.push("Las órdenes van antes de mover personajes.");
    if(targets.length>1&&targets.some(t=>t.infiltrating))warnings.push("La infiltración se ordena a una sola unidad.");
    if(!infiltrating&&distance>range(leader.tipo)+1e-8)warnings.push("Fuera del alcance de mando.");
    if(!infiltrating&&targets.some(t=>t.pace===100&&commandDistance(geo,leader,t)>20+1e-8))
      warnings.push("El mando de voladores exige estar a 20 cm o menos.");
    if(targets.some(t=>t.maneuver))warnings.push("Una tropa ya ha cargado o evadido este turno.");
    if(targets.some(t=>t.reaction==="frenzy"))warnings.push("Si pueden cargar por iniciativa, los flagelantes deben hacerlo.");
    if(repeats>=3)warnings.push("Una unidad ya recibió tres órdenes.");
    if(previous.some(o=>o.general && !o.success))warnings.push("El general falló una orden.");
    else if(previous.some(o=>o.leader===leader.id && !o.success))warnings.push("Este personaje ya falló una orden.");
    if(last && last.leader!==leader.id && previous.some(o=>o.leader===leader.id))
      warnings.push("Este personaje ya terminó de dar órdenes.");
    if(looseBrigade(board,side).length)warnings.push(brigadeReminder);
    if(!followsSequence(previous,leader,targets)||targets.some(t=>log.some(o=>o.side!==side&&o.units.includes(t.id))))
      warnings.push("Revisa la secuencia de órdenes de estas tropas.");
    if(targets.some(t=>confused(t)||t.status==="En combate"))
      warnings.push("Revisa si el estado de la unidad permite recibir órdenes.");
    if(targets.length>1){
      if(!inContact(geo,targets))warnings.push("La brigada debe estar en contacto sin solaparse.");
      if(board.turn.start){
        const initial=targets.map(t=>board.turn.start.find(p=>p.id===t.id && p.side===t.side));
        if(initial.includes(undefined)||!inContact(geo,initial))
          warnings.push("Las unidades no estaban en contacto al inicio de las órdenes.");
      }
    }
    return {base,planBonus,blunders,heavy,road,distance,penalty,nearby,dense,casualties,repeats,adjustment,total,warnings,infiltrating};
  }
  // Tras la orden: con éxito la unidad queda desplegada; si falla, vuelve a Reservas.
  function infiltrate(board,targets,success){
    const back=[];
    const alone=targets.length===1;
    for(const t of targets){
      if(!t.infiltrating)continue;
      delete t.infiltrating;
      if(success||!alone)continue;
      detach(board,t);
      board.pieces=board.pieces.filter(p=>p!==t);
      (board.reserves??=[]).push(t);back.push(t);
    }
    return back;
  }

  function resolve(dice,total,role,repeats) {
    const sum=dice[0]+dice[1];
    if(sum===12)return {sum,success:false,result:role==="General"?"Fallo del general · sin movimiento":"Pifia · consulta la tabla"};
    if(sum<=total)return {sum,success:true,result:"Orden recibida"};
    return {sum,success:false,result:repeats?"Fallo · sin movimiento":"Fallo · medio paso, sin carga"};
  }

  // Las maniobras incluyen formación y brigada. Rehacer nunca repite tiradas.
  function movements() {
    const past=[],future=[];
    function pose(p){return {x:p.x,y:p.y,rot:p.rot,...(p.kind==="unit"?{road:p.road,stream:p.stream,offRoad:p.offRoad}:{}),...(p.spent!==undefined?{spent:p.spent}:{})}}
    function record(p,before) {
      recordGroup([{p,before}]);
    }
    function recordGroup(entries,brigade) {
      const changes=entries.map(({p,before,extra})=>({id:p.id,before,after:{...pose(p),
        ...("confused" in before?{confused:p.confused}:{}),
        ...("status" in before?{status:p.status}:{}),
        ...("maneuver" in before?{maneuver:p.maneuver,formation:p.formation,layout:p.layout}:{}),
        ...("poses" in before?{formation:p.formation,poses:p.poses}:{})},
        ...(brigade&&!extra?{brigade,remaining:p.brigade}:{})}));
      if(!changes.some(({before,after})=>before.maneuver!==after.maneuver||before.spent!==after.spent||
        JSON.stringify(before.poses)!==JSON.stringify(after.poses)||
        before.formation!==after.formation||JSON.stringify(before.layout)!==JSON.stringify(after.layout)||
        ["x","y","rot"].some(k=>Math.abs(before[k]-after[k])>=1e-8)))return;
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
        // Una carga separa al atacante. No sobrescribir una reagrupación posterior.
        const brigade=changes[0].brigade;
        if(brigade){
          if(pieces.some((p,i)=>changes[i].brigade&&(!eligible(p)||p.side!==pieces[0].side||
              p.brigade!==(redo?brigade:changes[i].remaining)))||
              board.pieces.some(p=>p.brigade===brigade&&!pieces.includes(p)))continue;
          pieces.forEach((p,i)=>{
            if(!changes[i].brigade)return;
            if(redo&&!changes[i].remaining)delete p.brigade;
            else p.brigade=brigade;
          });
        }
        pieces.forEach((p,i)=>{
          Object.assign(p,redo?changes[i].after:changes[i].before);
          if(!p.maneuver)delete p.maneuver;
          if(!p.layout)delete p.layout;
          if(!p.poses)delete p.poses;
        });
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
    // Copia del historial para recuperarlo si el rival rechaza un cambio.
    const snapshot=()=>structuredClone({past,future});
    function restore(s){past.splice(0,past.length,...structuredClone(s.past));future.splice(0,future.length,...structuredClone(s.future))}
    // Último cambio de una pieza si su posición actual es la que dejó ese cambio.
    function last(p){
      for(let i=past.length-1;i>=0;i--){
        const change=past[i].find(c=>c.id===p.id);
        if(change)return ["x","y","rot"].every(k=>Math.abs(change.after[k]-p[k])<1e-6)?change:null;
      }
      return null;
    }
    return {pose,record,recordGroup,apply,forget,snapshot,restore,last,clear(){past.length=future.length=0},
      get size(){return past.length},get canUndo(){return past.length>0},get canRedo(){return future.length>0}};
  }

  return {control,award,accumulated,rollContext,looseBrigade,brigadeReminder,steps,commandStep,phaseName,rememberFlyers,homeStatus,rollHome,homePlan,carrion,flyingTroop,sides,players,variants,commander,canCommand,names,team,allied,phases,breakInfo,excluded,started,firstTurn,nextTurn,score,freezeBreak,manualSiege,victory,confused,recover,applyBlunder,cost,objectives,note,due,order,resolve,
    distancePenalty,commandDistance,range,movements,infiltrate,troops,eligible,members,group,detach,inContact,orderStart,paces,maneuverIssue};
})();
if(typeof module!=="undefined")module.exports=battle;
