const test=require("node:test");
const assert=require("node:assert/strict");
const battle=require("../js/battle");
const geo=require("../js/geometry");
function unit(id,x=30,y=20,side="a"){
  return {id,x,y,side,kind:"unit",rot:0,stands:3,initial:3,points:45};
}
const leader={...unit("general",10,20),character:true,tipo:"General",points:125};
const settings={base:9,dense:false,adjustment:0};

test("iniciativa antes de las órdenes, sin doble movimiento ni carga tras un fallo",()=>{
  const p=unit("a"),board={pieces:[p],turn:battle.firstTurn()};
  const issue=(mode,patch)=>battle.maneuverIssue(board,{...p,...patch},mode);
  assert.equal(issue("initiative"),"");
  assert.match(issue("evade",{status:"Confundida"}),/confundida/);
  assert.match(issue("initiative",{tipo:"Artillería"}),/artillería/);
  assert.equal(issue("evade",{tipo:"Artillería"}),"");
  assert.match(issue("evade",{pace:100}),/voladores/);
  assert.match(issue("initiative",{reaction:"undead"}),/muertos/);
  assert.match(issue("evade",{reaction:"frenzy"}),/flagelantes/);
  assert.match(issue("initiative",{side:"b"}),/bando/);
  assert.match(issue("order",{maneuver:"evade"}),/evadió/);
  assert.match(battle.order(geo,board,leader,[{...p,maneuver:"initiative"}],settings).warnings.join(),/cargado/);
  board.turn.orders.push({units:["a"],side:"a",success:false});
  assert.match(issue("order"),/fallida/);
  assert.match(issue("evade",{id:"otra"}),/órdenes/);
  assert.equal(battle.paces(p,board.turn).move,10);
  board.turn.orders[0].doubleSix=true;
  assert.equal(battle.paces(p,board.turn).move,0);
  board.turn.orders[0].doubleSix=false;
  board.turn.orders.unshift({units:["a"],side:"a",success:true});
  assert.equal(battle.paces(p,board.turn).move,0);
});

test("paso ordinario, fortificación y límites de vuelo",()=>{
  const turn=battle.firstTurn(),p=unit("a",65);
  const limits=patch=>battle.paces({...p,...patch},turn);
  assert.equal(limits({character:true}).move,60);
  assert.equal(limits({formation:"custom",layout:[1,5,9]}).move,20);
  assert.equal(limits({pace:30,fortified:true}).move,15);
  assert.equal(limits({pace:30,fortified:true}).charge,30);
  assert.equal(limits({pace:100}).charge,60);
  const irregular=limits({formation:"custom",layout:[0,1,4],pace:100});
  assert.equal(irregular.charge,10);
  assert.equal(irregular.move,10);
  const flyer={...p,pace:100};
  assert.match(battle.order(geo,{turn,pieces:[flyer]},leader,[flyer],settings).warnings.join(),/voladores/);
});

test("los dos bandos completan una sola ronda con independencia del primer jugador",()=>{
  for(const first of battle.sides){
    const t=battle.firstTurn(first);
    t.orders.push({});t.phase=2;
    const next=battle.nextTurn(t),back=battle.nextTurn(next);
    assert.notEqual(next.active,first);
    assert.equal(next.round,1);
    assert.equal(next.phase,0);
    assert.deepEqual(next.orders,[]);
    assert.equal(back.round,2);assert.equal(back.active,first);
  }
  assert.equal(battle.started({pieces:[unit(1),{kind:"marker",side:"b"}]}),false);
  assert.equal(battle.started({pieces:[unit(1)],fallen:[unit(2,10,10,"b")]}),true);
});

test("alcances y penalizaciones de mando en los bordes de 20, 40 y 60 cm",()=>{
  assert.equal(battle.range("General"),Infinity);
  assert.equal(battle.range("Héroe"),60);
  assert.equal(battle.range("Hechicero"),20);
  assert.deepEqual([0,20,20.01,40,40.01,60,65].map(battle.distancePenalty),[0,0,1,1,2,2,3]);
  const t=unit("a",37.25);
  assert.equal(battle.commandDistance(geo,leader,t),20);
  const wizard={...leader,tipo:"Hechicero"};
  const board={pieces:[wizard,t],turn:battle.firstTurn()};
  assert.deepEqual(battle.order(geo,board,wizard,[t],settings).warnings,[]);
  t.x+=0.1;
  assert.match(battle.order(geo,board,wizard,[t],settings).warnings.join(" "),/alcance/);
});

test("una brigada usa la mayor distancia y la peor baja, sin duplicar penalizaciones",()=>{
  const a={...unit("a",32),stands:1},b={...unit("b",38),stands:2};
  const foe=unit("foe",38,30,"b");
  const board={pieces:[leader,a,b,foe],turn:battle.firstTurn()};
  const spec=battle.order(geo,board,leader,[a,b],{...settings,dense:true});
  assert.equal(spec.distance,22.75);
  assert.equal(spec.casualties,2);
  assert.equal(spec.total,4);
  assert.deepEqual(spec.warnings,[]);
  foe.character=true;b.x+=3;
  const separated=battle.order(geo,board,leader,[a,b],settings);
  assert.equal(separated.nearby,false);
  assert.match(separated.warnings.join(" "),/contacto/);
});

test("Planes de batalla es opcional, por personaje y solo en el primer turno de cada bando",()=>{
  const a=unit("a",22),b=unit("b",28),other=unit("other",32);
  const hero={...leader,tipo:"Héroe",id:"h"};
  const wizard={...leader,tipo:"Hechicero",id:"w"};
  const board={pieces:[leader,hero,wizard,a,b,other],turn:battle.firstTurn()};
  const order=(p,targets=[other],extra={})=>battle.order(geo,board,p,targets,{...settings,...extra});
  assert.equal(order(leader).total,9);
  board.battlePlans=true;
  assert.equal(order(leader,[a,b]).total,10);
  assert.equal(order(leader,[a,b],{base:10,dense:true}).total,9);
  assert.equal(order(leader,[a,b],{base:8,dense:true,adjustment:-1}).total,7);
  assert.equal(board.turn.orders.length,0);
  board.turn.orders.push({leader:leader.id,side:"a",units:[a.id,b.id],success:true,general:true});
  assert.equal(order(leader).total,9);
  assert.equal(order(leader,[a]).total,8);
  assert.equal(order(hero).total,10);
  board.turn.orders.push({leader:hero.id,side:"a",units:[other.id],success:false});
  assert.equal(order(hero,[a]).planBonus,0);
  assert.equal(order(wizard,[b]).planBonus,1);
  const red={...leader,id:"red",side:"b",y:90},r=unit("r",24,90,"b");
  board.pieces.push(red,r);
  assert.equal(order(red,[r]).planBonus,0);
  board.turn=battle.nextTurn(board.turn);
  assert.equal(order(red,[r]).total,10);
  board.turn=battle.nextTurn(board.turn);
  assert.equal(order(leader).total,9);
  board.turn=battle.nextTurn(board.turn);
  assert.equal(order(red,[r]).total,9);
});

test("órdenes sucesivas y fallo del general",()=>{
  const t=unit("t",82.25);
  const board={pieces:[leader,t],turn:battle.firstTurn()};
  const order={leader:leader.id,side:"a",units:[t.id],success:true,general:true};
  board.turn.orders.push(order);
  assert.equal(battle.order(geo,board,leader,[t],settings).total,5);
  board.turn.orders.push(order,{...order,success:false});
  assert.match(battle.order(geo,board,leader,[t],settings).warnings.join(" "),/tres órdenes.*general/);
  assert.equal(battle.resolve([3,5],8,"Héroe",0).success,true);
  assert.match(battle.resolve([6,6],9,"General",0).result,/sin movimiento/);
  assert.match(battle.resolve([6,6],8,"Héroe",0).result,/Pifia/);
  assert.match(battle.resolve([6,6],7,"Hechicero",0).result,/Pifia/);
  assert.match(battle.resolve([4,5],8,"Héroe",0).result,/medio paso/);
  assert.match(battle.resolve([4,5],8,"Héroe",1).result,/sin movimiento/);
});

test("ruptura, media baja, redondeo de PV, mejoras y pérdida del general",()=>{
  const troops=Array.from({length:9},(_,i)=>unit(i));
  troops[0].stands=1;
  troops[1].initial=2;troops[1].stands=1;
  const board={pieces:troops,fallen:[]};
  const score=()=>battle.score(board,"a");
  assert.deepEqual(score(),{lost:.5,threshold:5,conceded:25,general:false,withdraw:false});
  board.fallen.push({...leader,extras:80});
  assert.equal(score().conceded,230);assert.equal(score().withdraw,true);
  board.fallen=[];board.fallen.push(...troops.splice(4,5));
  assert.equal(score().lost,5.5);assert.equal(score().withdraw,true);
  troops.push(board.fallen.pop());
  assert.equal(score().withdraw,false);
});

test("el movimiento se registra al soltar, sin restaurar impactos ni tiradas",()=>{
  const piece=unit("x");
  const board={pieces:[piece],rolls:[1,6]};
  const history=battle.movements();
  const start=history.pose(piece);
  history.record(piece,start);
  assert.equal(history.canUndo,false);
  for(let i=0;i<200;i++)piece.x+=0.25;
  history.record(piece,start);piece.hits=2;
  history.apply(board);
  assert.equal(piece.x,30);assert.equal(history.canUndo,false);
  assert.equal(piece.hits,2);assert.deepEqual(board.rolls,[1,6]);
  history.apply(board,true);assert.equal(piece.x,80);
  history.apply(board);piece.y+=1;history.record(piece,start);
  assert.equal(history.canRedo,false);
});

test("una brigada se limita a cuatro tropas aliadas sin personajes ni fichas",()=>{
  const units=[1,2,3,4,5].map(i=>unit(String(i),15*i));
  const enemy=unit("foe",60,20,"b"),terrain={...unit("wood"),kind:"terrain"};
  const board={pieces:[...units,leader,terrain,enemy]};
  for(const selection of [units,[units[0]],[units[0],leader],[enemy,units[0]],[terrain,units[0]]]){
    assert.equal(battle.group(board,selection,"g"),false);
  }
  assert.equal(battle.group(board,units.slice(0,4),"g"),true);
  assert.equal(battle.members(board,units[1]).length,4);
  battle.detach(board,units[0]);battle.detach(board,units[1]);
  assert.equal(battle.members(board,units[2]).length,2);
  battle.detach(board,units[2]);
  assert.equal(units.some(p=>p.brigade),false);
});

test("la brigada conserva las distancias al girar y al llegar al borde, con un único deshacer",()=>{
  const pieces=[unit("u1",12),unit("u2",37),unit("u3",56),unit("u4",72)];
  const board={w:120,h:90,pieces};
  assert.ok(geo.lineUp(board,pieces));
  assert.ok(battle.inContact(geo,pieces));
  const history=battle.movements();
  const entries=pieces.map(p=>({p,before:history.pose(p)}));
  assert.ok(geo.rotateGroup(board,pieces,45));
  assert.ok(geo.fitGroup(board,pieces,pieces.map(p=>({...p,x:p.x-100,y:p.y+120}))));
  history.recordGroup(entries);
  assert.ok(battle.inContact(geo,pieces));
  for(const p of pieces)assert.ok(geo.corners(p).every(pt=>pt.x>=-1e-6&&pt.y<=90.000001));
  assert.ok(Math.abs(geo.distance(pieces[0],pieces[3])-36)<1e-6);
  history.apply(board);
  assert.equal(history.canUndo,false);
  assert.deepEqual(pieces.map(history.pose),entries.map(e=>e.before));
  history.apply(board,true);
  assert.ok(pieces.every(p=>p.rot===45));
});

test("las subbrigadas heredan órdenes y solo pueden actuar de forma consecutiva",()=>{
  const troops=[unit("A",30),unit("B",42),unit("C",54),unit("D",66)];
  const board={pieces:[leader,...troops],turn:battle.firstTurn()};
  board.turn.start=battle.orderStart(board);
  const issue=units=>board.turn.orders.push({leader:leader.id,side:"a",units,success:true});
  issue(["A","B","C","D"]);
  battle.group(board,troops,"g");
  battle.detach(board,troops[0]);
  issue(["A"]);
  const spec=battle.order(geo,board,leader,troops.slice(1),settings);
  assert.equal(spec.repeats,1);
  assert.deepEqual(spec.warnings,[]);
  issue(["B","C","D"]);
  const back=battle.order(geo,board,leader,[troops[0]],settings);
  assert.equal(back.repeats,2);
  assert.match(back.warnings.join(" "),/secuencia/);
  const mixed=battle.order(geo,board,leader,troops.slice(0,2),settings);
  assert.match(mixed.warnings.join(" "),/secuencia/);
});

test("una brigada requiere contacto sin superposición, incluso con peanas giradas",()=>{
  const a=unit("a",30),b=unit("b",42),c=unit("c",42);
  assert.ok(battle.inContact(geo,[a,b]));
  assert.equal(battle.inContact(geo,[a,b,c]),false);
  b.x=37;b.rot=45;
  assert.ok(geo.overlap(a,b));
  assert.equal(battle.inContact(geo,[a,b]),false);
});

test("cambiar el tamaño de mesa conserva el contacto o cancela el cambio completo",()=>{
  const a=unit("a",160),b=unit("b",172),c=unit("c",50);
  const board={w:180,h:120,pieces:[a,b,c]};
  battle.group(board,[a,b],"g");
  assert.ok(geo.resize(board,120,90));
  assert.ok(battle.inContact(geo,[a,b]));
  assert.ok(b.x<=114);
  a.x=8;b.x=170;
  const before=structuredClone(board);
  assert.equal(geo.resize(board,120,90),false);
  assert.deepEqual(board,before);
});

test("aproximarse durante las órdenes no habilita una brigada en ese turno",()=>{
  const a=unit("a",30),b=unit("b",60);
  const board={pieces:[leader,a,b],turn:battle.firstTurn()};
  board.turn.start=battle.orderStart(board);
  b.x=42;
  assert.match(battle.order(geo,board,leader,[a,b],settings).warnings.join(" "),/inicio/);
  board.turn=battle.nextTurn(battle.nextTurn(board.turn));
  assert.deepEqual(battle.order(geo,board,leader,[a,b],settings).warnings,[]);
});

test("ruptura y PV son independientes, con equipo también en unidades reducidas",()=>{
  const a=unit("a"),b={...unit("b"),noBreak:true},c={...unit("c"),noVP:true};
  const board={pieces:[a],fallen:[b,c]};
  assert.equal(battle.score(board,"a").lost,1);
  assert.equal(battle.score(board,"a").threshold,1);
  assert.equal(battle.score(board,"a").conceded,45);
  a.gear=[{name:"Objeto",points:20}];a.stands=1;
  assert.equal(battle.score(board,"a").conceded,80);
  a.noBreak=true;
  assert.equal(battle.score(board,"a").lost,1);
  assert.equal(battle.score(board,"a").conceded,80);
});

test("plazos de revisión y objetivos independientes del historial de bajas",()=>{
  const t=battle.firstTurn("b");
  t.phase=1;
  const [note,phase,turn,next]=["note","phase","turn","next"].map(x=>battle.note(t,"Niebla",x));
  assert.equal(battle.due(t,phase),false);
  t.phase=2;
  assert.equal(battle.due(t,phase),true);
  assert.equal(battle.due(t,turn),false);
  const a=battle.nextTurn(t),b=battle.nextTurn(a);
  assert.equal(battle.due(a,turn),true);
  assert.equal(battle.due(a,next),false);
  assert.equal(battle.due(b,next),true);
  assert.equal(battle.due(b,note),false);
  const objective={kind:"marker",side:"n",token:"Objetivo",reward:25};
  const board={pieces:[objective,unit("a")]};
  assert.equal(battle.objectives(board,"a"),0);
  objective.side="a";
  assert.equal(battle.objectives(board,"a"),25);
  objective.side="b";
  assert.equal(battle.objectives(board,"a"),0);
  assert.equal(battle.objectives(board,"b"),25);
  assert.equal(battle.score(board,"a").conceded,0);
});

test("ruptura del editor y la mesa con caballeros, apoyos y la excepción de Nippon",()=>{
  const units=["knights","grail-knights","pegasus-knights","bowmen","peasants"].map(id=>
    ({...unit(id),army:"bretonnia",artId:"bretonnia/"+id,gear:[{name:"Objeto",points:5}]}));
  assert.deepEqual(battle.breakInfo([...units,leader]),{counted:3,threshold:2});
  const board={pieces:units.slice(1),fallen:[units[0]]};
  board.pieces[0].stands=1;
  board.pieces[2].stands=1;
  const score=battle.score(board,"a");
  assert.equal(score.lost,1.5);assert.equal(score.withdraw,false);
  board.pieces[1].stands=1;
  assert.equal(battle.score(board,"a").withdraw,true);
  board.pieces[2].noBreak=false;
  assert.equal(battle.score(board,"a").lost,2.5);
  assert.deepEqual(battle.breakInfo(Array.from({length:16},(_,i)=>({...unit(i),army:"nippon"}))),{counted:16,threshold:9});
  assert.equal(battle.breakInfo([{...leader,army:"nippon"}]).threshold,0);
});

test("el recorrido por peana mide arcos al girar y rectas al desplazar",()=>{
  const unit={kind:"unit",x:50,y:50,rot:0,stands:3,front:4,formation:"line"};
  const longest=(a,b)=>Math.max(...geo.stride(a,b).map(s=>s.cm));
  const radius=Math.hypot(6,1);
  assert.ok(Math.abs(longest(unit,{...unit,rot:90})-radius*Math.PI/2)<1e-9);
  assert.ok(Math.abs(longest(unit,{...unit,rot:270})-radius*Math.PI/2)<1e-9,"giro más corto");
  assert.ok(Math.abs(longest(unit,{...unit,x:60})-10)<1e-9);
  // Pivotar sobre la esquina delantera izquierda: la esquina opuesta recorre el arco mayor.
  const pivot=geo.world(unit,-6,-1),turned={...unit,rot:30};
  const shift=geo.world(turned,-6,-1);
  Object.assign(turned,{x:turned.x+pivot.x-shift.x,y:turned.y+pivot.y-shift.y});
  assert.ok(Math.abs(longest(unit,turned)-Math.hypot(12,2)*Math.PI/6)<1e-9);
  // De línea a columna: la peana del extremo recorre más que la central.
  const paths=geo.stride(unit,{...unit,formation:"column"});
  assert.ok(Math.abs(paths[1].cm)<1e-9&&paths[0].cm>paths[1].cm);
});

test("orden de infiltración: sin límite de alcance ni terreno denso; si falla vuelve a reservas",()=>{
  const battle=require("../js/battle.js"),geo=require("../js/geometry.js");
  const hero={kind:"unit",id:"h",side:"a",x:10,y:110,rot:0,tipo:"Héroe",character:true,mando:"8"};
  const ranger={kind:"unit",id:"r",side:"a",x:170,y:10,rot:0,tipo:"Infantería",stands:3,infiltrating:true};
  const board={w:180,h:120,pieces:[hero,ranger],turn:{starter:"a",active:"a",round:1,phase:0,orders:[],passed:0}};
  const spec=battle.order(geo,board,hero,[ranger],{base:8,dense:true,adjustment:0});
  assert.equal(spec.infiltrating,true);assert.equal(spec.dense,false);
  assert.ok(!spec.warnings.includes("Fuera del alcance de mando."));
  assert.equal(spec.penalty,battle.distancePenalty(spec.distance),"se aplica la distancia");
  const normal=battle.order(geo,board,hero,[{...ranger,infiltrating:undefined}],{base:8,dense:true,adjustment:0});
  assert.ok(normal.warnings.includes("Fuera del alcance de mando."));
  const back=battle.infiltrate(board,[ranger],false);
  assert.deepEqual(back,[ranger]);assert.deepEqual(board.reserves,[ranger]);
  assert.ok(!board.pieces.includes(ranger));assert.equal(ranger.infiltrating,undefined);
  const placed={...ranger,infiltrating:true};board.pieces.push(placed);
  battle.infiltrate(board,[placed],true);
  assert.ok(board.pieces.includes(placed));assert.equal(placed.infiltrating,undefined);
});

test("hasta cuatro jugadores en dos equipos: aliados, turno compartido, puntuación y generales",()=>{
  assert.deepEqual(["a","b","c","d"].map(battle.team),["a","b","a","b"]);
  assert.ok(battle.allied("a","c")&&battle.allied("b","d")&&!battle.allied("c","d"));
  const blue=unit("blue",30,20,"a"),green=unit("green",60,20,"c"),red=unit("red",30,80,"b");
  const allyLeader={...leader,id:"verde-general",side:"c",x:60,y:30};
  const board={pieces:[leader,allyLeader,blue,green,red],fallen:[],turn:battle.firstTurn()};
  // Las tropas de un equipo incluyen a su aliado; Verde ordena en el turno de Azul sin aviso de turno.
  assert.deepEqual(battle.troops(board,"a").map(p=>p.id).sort(),["blue","general","green","verde-general"]);
  const spec=battle.order(geo,board,allyLeader,[green],settings);
  assert.ok(!spec.warnings.some(w=>/turno/.test(w)),spec.warnings.join());
  // La retirada por general caído llega cuando caen todos los generales del equipo.
  board.fallen.push({...leader});board.pieces=board.pieces.filter(p=>p.id!=="general");
  assert.equal(battle.score(board,"a").general,false);
  board.fallen.push({...allyLeader});board.pieces=board.pieces.filter(p=>p.id!=="verde-general");
  assert.equal(battle.score(board,"a").general,true);
  // Las bajas de Verde puntúan para Rojo.
  board.fallen.push({...green});
  assert.ok(battle.score(board,"a").conceded>=45);
});

test("las tropas de los aliados son elegibles, cargan en el turno de su equipo y forman brigada solo entre ellas",()=>{
  const g1=unit("g1",30,20,"c"),g2=unit("g2",30,24,"c"),b1=unit("b1",60,20,"a");
  const board={pieces:[g1,g2,b1],turn:battle.firstTurn()};
  assert.ok(battle.eligible(g1));
  assert.equal(battle.maneuverIssue(board,g1,"charge"),"");
  assert.equal(battle.group(board,[g1,b1],"x"),false);
  assert.equal(battle.group(board,[g1,g2],"x"),true);
  assert.equal(battle.maneuverIssue({...board,turn:battle.nextTurn(board.turn)},g1,"charge"),"Es el turno del otro bando");
});

test("Asedios · el cierre campal no suplanta al escenario y la rendición explícita sigue disponible",()=>{
  const board={pieces:[unit("b",60,20,"b")],fallen:[leader],turn:battle.firstTurn()};
  assert.equal(battle.victory(board).winner,"b");
  for(const sceneRef of ["AS01","AS02"]){
    const siege={...board,sceneRef};
    assert.equal(battle.victory(siege),null);
    assert.equal(battle.victory({...siege,terms:{concede:"b"}}).winner,"a");
  }
});
