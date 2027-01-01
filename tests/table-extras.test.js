"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const training=require("../js/missions"),A=require("../js/assist"),B=require("../js/battle");
const archive=require("../js/archive")(require("../data/armies.json"));
const actions=require("../js/actions")(B,require("../js/geometry"));
const copy=b=>archive.read(JSON.parse(archive.write(b)));
const act=(b,type,data)=>actions.apply(b,actions.event(b,type,data));
test("Dos salvas idénticas conservan sus armaduras tras 51 tiradas y una importación",()=>{
  let b=training.build("shooting").steps[0].before;
  const [shooter,target]=b.pieces;
  const shot={source:shooter.id,target:target.id,from:shooter.label,to:target.label,save:false,range:30,distance:14};
  for(const armour of [5,6]){
    const d={shot:{...shot,armour},dados:[6,5,1],objetivo:5,cuando:"12:00"};
    A.trackShot(b,d);b.rolls.unshift(d);
  }
  assert.equal(copy(b).rolls[1].shot.salvo,1);
  for(let i=0;i<51;i++){
    b.rolls.unshift({dados:[1],objetivo:4,cuando:"12:01"});
    b.rolls=b.rolls.slice(0,50);
  }
  b=copy(b);b.rolls=[];b=copy(b);
  const [one,two]=b.turn.fire;
  assert.deepEqual([one.armour,two.armour],[5,6]);
  A.trackShot(b,{shot:{...shot,salvo:one.salvo,save:true},dados:[6,2],objetivo:5});
  assert.equal(one.hits,1);assert.equal(two.hits,2);
  assert.ok(!A.pendingShot(b,one));assert.ok(A.pendingShot(b,two));
  assert.ok(act(b,"settle",{unit:target.id,text:"Mesa"}));
  assert.ok(!act(b,"settle",{unit:target.id,text:"Mesa"}));
  assert.ok(copy(b).turn.fire.every(r=>r.closed&&!r.pending));
  assert.equal(b.notes.length,1);
  two.salvo=one.salvo;assert.throws(()=>copy(b));
});
test("A toda costa puntúa una vez por turno, incluso al rival. Voladores disputan",()=>{
  const b=training.build("break").steps[0].before;
  const [g,a,c,,,,red]=b.pieces;
  b.pieces=[g,a,c,red];a.x=25;c.x=65;c.y=a.y=37;red.x=45;red.y=20;
  b.cost={ids:["o1","o2"],small:false,history:[]};
  for(const [i,id] of b.cost.ids.entries())b.pieces.push({kind:"marker",id,token:"Objetivo",side:"n",x:i?65:25,y:37,rot:0,label:id});
  for(let i=0;i<4;i++)assert.ok(act(b,"pass"));
  assert.deepEqual(b.cost.history,[]);
  assert.deepEqual(B.control(b),["a","a"]);
  a.pace=100;assert.deepEqual(B.control(b),["n","a"]);
  a.pace=20;red.pace=100;red.x=25;red.y=31;
  assert.deepEqual(B.control(b),["n","a"]);
  red.y=30.9;assert.deepEqual(B.control(b),["a","a"]);
  for(let i=0;i<3;i++)assert.ok(act(b,"pass"));
  const next=copy(b);
  assert.equal(B.objectives(next,"a"),600);
  assert.equal(next.cost.history.length,3);
  assert.ok(B.score(next,"b").withdraw);
  next.cost.small=true;
  assert.equal(B.objectives(next,"a"),300);
  assert.ok(B.score(next,"b").withdraw);
  const file=archive.scenario(next,"Test");
  assert.deepEqual(file.cost.positions,[{x:25,y:37},{x:65,y:37}]);
  assert.equal(file.cost.history,undefined);
  next.cost.history.push(next.cost.history[0]);assert.throws(()=>copy(next));
});
test("Las salvas antiguas solo recuperan una armadura inequívoca de la misma fase",()=>{
  const b=training.build("shooting").steps[0].before;
  const row={target:"b",source:"a",phase:1,hits:2,pending:true};
  b.turn.fire=[row];
  b.rolls=[{context:B.rollContext(b.turn),exitos:2,shot:{source:"a",target:"b",armour:5}}];
  assert.equal(A.legacyShot(b,row).shot.armour,5);
  b.turn.fire.push({...row});assert.equal(A.legacyShot(b,row),null);
  b.turn.fire.pop();b.rolls[0].context="R0";assert.equal(A.legacyShot(b,row),null);
});
