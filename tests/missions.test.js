"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const training=require("../js/missions"),text=require("../js/mission-text");
const G=require("../js/geometry"),B=require("../js/battle"),A=require("../js/assist");
const archive=require("../js/archive")(require("../data/armies.json"));

test("Las misiones son independientes, repetibles y se pueden abrir como partidas",()=>{
  for(const {id} of training.catalog){
    const {steps}=training.build(id);
    const start=steps[0].before;
    const game=archive.read(JSON.parse(archive.write(start)));
    assert.deepEqual(game.pieces.map(p=>p.id),start.pieces.map(p=>p.id));
    for(const lang of ["es","en","pt"]){
      const copy=text(lang)[id];
      assert.equal(copy.steps.length,steps.length);
      steps.forEach((s,i)=>{
        const lesson=copy.steps[i];
        assert.ok(lesson.options[s.answer],id+" "+i);
        if(s.pins.length)assert.equal(lesson.options.length,s.pins.length);
        for(const str of [lesson.question,lesson.hint,lesson.why,...lesson.options])assert.ok(str.trim());
        if(i)assert.deepEqual(steps[i-1].after,s.before);
      });
    }
    start.pieces[0].x=0;
    assert.notEqual(training.build(id).steps[0].before.pieces[0].x,0);
  }
});
test("Iniciativa, mando, flanco y regreso resuelven maniobras con la geometría de mesa",()=>{
  const mission=id=>training.build(id).steps;
  const [init,evade]=mission("initiative");
  const [gun,nearest,,rear]=init.before.pieces;
  assert.ok(G.separation(gun,rear)<G.separation(gun,nearest));
  assert.deepEqual(G.initiativeTargets(init.before,gun),[nearest]);
  assert.equal(G.distance(gun,evade.after.pieces[0]),8);
  const [group,order,repeat]=mission("orders");
  assert.equal(B.members(group.after,group.after.pieces[1]).length,2);
  assert.equal(order.after.pieces[1].y,35);
  const [leader,a,b]=repeat.before.pieces;
  const spec=B.order(G,repeat.before,leader,[a,b],{base:9,dense:false,adjustment:0});
  assert.equal(spec.total,6);assert.deepEqual(spec.warnings,[]);
  const flank=mission("flank").at(-1).after;
  assert.equal(G.separation(...flank.pieces.slice(0,2)),0);
  const home=mission("flyers").at(-1).after;
  assert.ok(B.commandDistance(G,home.pieces[1],home.pieces[0])<20);
});
test("Las consecuencias de disparo, magia, apoyo y bajas corresponden a las posiciones mostradas",()=>{
  const final=id=>training.build(id).steps.at(-1).after;
  const target=final("shooting").pieces[1];
  assert.ok(B.confused(target));assert.equal(target.y,24);
  assert.deepEqual(final("magic").turn.casts[0].targets,["lesson-4","lesson-5"]);
  const combat=training.build("support").steps[1].before;
  assert.deepEqual(A.supports(G,combat,combat.pieces[0]),{a:3,b:0});
  const end=training.build("break").steps.at(-1);
  assert.equal(B.score(end.before,"a").lost,2);
  assert.equal(B.score(end.after,"a").lost,3);
  assert.ok(B.score(end.after,"a").withdraw);
});
test("Explorar el ángulo, el alcance, los apoyos y el fuego amigo no altera la solución",()=>{
  for(const [id,n,inputs,read,expected] of [
    ["flank",0,[-90,0,90],s=>s.zone.i,[2,3,0]],
    ["orders",1,[18,32],s=>s.total,[8,9]],
    ["magic",0,[-37,0,37],s=>s.hits.map(p=>p.side),[["a","b"],[],["b","b"]]],
    ["support",0,[0,1],s=>s.count,[3,0]]
  ]){
    const lesson=training.build(id),copy=structuredClone(lesson);
    assert.deepEqual(inputs.map(x=>read(training.explore(lesson,n,x))),expected);
    assert.deepEqual(lesson,copy);
  }
});
