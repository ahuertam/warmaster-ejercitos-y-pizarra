"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const training=require("../js/missions"),text=require("../js/mission-text");
const G=require("../js/geometry"),B=require("../js/battle"),A=require("../js/assist");
const archive=require("../js/archive")(require("../data/armies.json"));

test("Las misiones son independientes, repetibles y se pueden abrir como partidas",()=>{
  const ids=new Set();
  for(const {id} of training.catalog){
    const {steps}=training.build(id);
    const start=steps[0].before;
    for(const piece of start.pieces){
      assert.ok(!ids.has(piece.id),"Una personalización gráfica afectaría a otra misión · "+piece.id);
      ids.add(piece.id);
    }
    for(const {before,after,marks} of steps){
      for(const state of [before,after]){
        const game=archive.read(JSON.parse(archive.write(state)));
        assert.deepEqual(game.pieces.map(p=>p.id),state.pieces.map(p=>p.id));
        assert.deepEqual(game.turn.orders,state.turn.orders);
      }
      for(const {a,b,text,style} of marks){
        if(style!=="measure"||!text.endsWith(" cm"))continue;
        assert.equal(Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(1)+" cm",text,id);
      }
    }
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
  assert.deepEqual([a.spent,b.spent],[5,5]);
  assert.deepEqual(repeat.after.turn.orders.map(o=>o.success),[true,false]);
  assert.equal(B.paces(repeat.after.pieces[1],repeat.after.turn,repeat.after).move,0);
  const flank=mission("flank").at(-1).after;
  assert.equal(G.separation(...flank.pieces.slice(0,2)),0);
  const home=mission("flyers").at(-1).after;
  assert.ok(B.commandDistance(G,home.pieces[1],home.pieces[0])<20);
  assert.ok(B.homeStatus(home,home.pieces[0]).used);
  assert.equal(B.rollHome(home,home.pieces[0],6),false);
  assert.deepEqual(B.order(G,home,home.pieces[1],[home.pieces[0]],{base:10,dense:false,adjustment:0}).warnings,[]);
});
test("Las consecuencias de disparo, magia, apoyo y bajas corresponden a las posiciones mostradas",()=>{
  const final=id=>training.build(id).steps.at(-1).after;
  const target=final("shooting").pieces[1];
  assert.ok(B.confused(target));assert.equal(target.y,24);
  assert.equal(target.hits,2);
  const magic=final("magic");
  assert.deepEqual(magic.turn.casts[0].targets,magic.pieces.slice(3,5).map(p=>p.id));
  const combat=training.build("support").steps[1].before;
  assert.deepEqual(A.supports(G,combat,combat.pieces[0]),{a:3,b:0});
  const [front,,enemy]=final("support").pieces;
  assert.equal(front.stands,2);
  assert.deepEqual(G.stands(front),G.stands(combat.pieces[0]).slice(0,2));
  assert.equal(enemy.hits,2);
  assert.equal(G.separation(front,enemy),2);
  const end=training.build("break").steps.at(-1);
  assert.equal(B.score(end.before,"a").lost,2);
  assert.equal(B.score(end.after,"a").lost,3);
  assert.ok(B.score(end.after,"a").withdraw);
});
test("Todos los ángulos mantienen la referencia de carga y dejan libre la caballería",()=>{
  const flank=training.build("flank");
  assert.deepEqual(training.explore(flank,0,0).state,flank.steps[0].before);
  for(let angle=-90;angle<=90;angle++){
    const {state}=training.explore(flank,0,angle);
    const [enemy,horse,...terrain]=state.pieces;
    const plan=G.charge(horse,enemy,state.pieces);
    assert.ok(plan.visible);
    assert.equal(plan.b.x,40);
    assert.ok(!terrain.some(p=>G.overlap(horse,p)),String(angle));
    assert.ok(G.corners(horse).every(p=>p.x>=11&&p.x<=79&&p.y>=15&&p.y<=58));
  }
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
