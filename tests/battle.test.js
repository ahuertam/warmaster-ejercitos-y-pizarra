const test=require("node:test");
const assert=require("node:assert/strict");
const battle=require("../js/battle");
const geo=require("../js/geometry");
function unit(id,x=30,y=20,side="a"){
  return {id,x,y,side,kind:"unit",rot:0,stands:3,initial:3,points:45};
}
const leader={...unit("general",10,20),character:true,tipo:"General",points:125};
const settings={base:9,dense:false,adjustment:0};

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
