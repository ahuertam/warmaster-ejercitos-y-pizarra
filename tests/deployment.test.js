const test=require("node:test");
const assert=require("node:assert/strict");
const d=require("../js/deployment");
const geo=require("../js/geometry");
const battle=require("../js/battle");
const archive=require("../js/archive")(require("../data/armies.json"));
const piece=(id,character=false)=>({id,side:id[0],x:20,y:id[0]==="a"?101:19,rot:0,
  label:id,kind:"unit",character,tipo:character?"General":"Infantería",formation:"line"});
const game=()=>({w:180,h:120,nombre:"Test",pieces:[piece("a1"),piece("a2"),piece("b1"),piece("ac",true),piece("bc",true)],
  turn:battle.firstTurn(),rolls:[],fallen:[]});
const ids=b=>d.next(b).map(p=>p.id);
function open(b,mode,values=[],scouts=[]){
  d.apply(b,{action:"open",mode,gap:80,scouts},()=>values.shift());
}
test("alterno usa tropas, después personajes y admite excepciones sin mover piezas",()=>{
  const b=game(),original=structuredClone(b.pieces);
  open(b,"alternate");
  assert.equal(d.depth(b),20);
  assert.deepEqual(ids(b),["a1","a2"]);
  assert.ok(d.inside(b,b.pieces[0],geo));
  assert.ok(!d.inside(b,{...b.pieces[0],rot:90},geo));
  const ready=id=>d.apply(b,{action:"ready",id});
  ready("a2");assert.deepEqual(ids(b),["b1"]);
  ready("a1");ready("b1");assert.deepEqual(ids(b),["ac"]);
  ready("ac");ready("bc");assert.deepEqual(ids(b),[]);
  ready("a2");assert.deepEqual(ids(b),["a2"]);
  d.apply(b,{action:"close"});
  assert.deepEqual(b.pieces,original);
  assert.equal(b.setup,undefined);
});
test("desempate, un ejército primero y elección independiente del primer turno",()=>{
  const b=game();
  open(b,"army",[4,4]);
  assert.equal(d.scores(b.setup).winner,null);
  const values=[1,6];
  d.apply(b,{action:"reroll"},()=>values.shift());
  assert.deepEqual(ids(b),["b1","bc"]);
  d.apply(b,{action:"choice",field:"first",side:"a"});
  assert.deepEqual(ids(b),["a1","a2","ac"]);
  d.apply(b,{action:"start",side:"b"});
  assert.equal(b.turn.active,"b");
  assert.equal(b.turn.starter,"b");
  assert.equal(b.setup,undefined);
});
test("exploración persiste con puntos, dos dados, borde y tres etapas",()=>{
  const b=game();
  open(b,"scouts",[3,3,4,4],[{side:"a",id:"a1",points:3}]);
  assert.deepEqual(d.scores(b.setup),{a:9,b:8,winner:"a"});
  d.apply(b,{action:"choice",field:"bottom",side:"b"});
  assert.ok(!d.inside(b,b.pieces[0],geo));
  assert.deepEqual(ids(b),["a1"]);
  d.apply(b,{action:"ready",id:"a1"});
  assert.deepEqual(ids(b),["b1","bc"]);
  const copy=archive.read(JSON.parse(archive.write(b)));
  assert.deepEqual(copy.setup,b.setup);
  for(const id of ["b1","bc"])d.apply(copy,{action:"ready",id});
  assert.deepEqual(ids(copy),["a2","ac"]);
  assert.throws(()=>d.read({...b.setup,roll:{a:[7,2],b:[2,3]}}));
  assert.throws(()=>d.read({...b.setup,ready:["a1","a1"]}));
  assert.throws(()=>d.read({...b.setup,scouts:[{id:"a1",side:"a",points:4}]}));
});
test("el inicio guiado nunca borra órdenes y los mapas permiten cualquier orden",()=>{
  const b=game();open(b,"maps");
  assert.equal(ids(b).length,5);
  b.turn.orders.push({units:["a1"]});
  assert.throws(()=>d.apply(b,{action:"start",side:"b"}));
  d.apply(b,{action:"close"});
  assert.equal(b.turn.orders.length,1);
});
