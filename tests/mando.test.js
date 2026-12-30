"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const G=require("../js/geometry"),B=require("../js/battle"),S=require("../js/solo");
const archive=require("../js/archive")(data),actions=require("../js/actions")(B,G);
const unit=(id,side="a",y=50,x=50)=>({id,label:"Tropa",kind:"unit",tipo:"Infantería",side,x,y,rot:side==="a"?0:180,
  stands:1,initial:1,front:4,formation:"line",points:50});
const table=(...pieces)=>({pieces,nombre:"Mesa",w:180,h:120,turn:B.firstTurn("a"),fallen:[],rolls:[]});
const copy=b=>archive.read(JSON.parse(archive.write(b)));
const act=(b,type,d)=>assert.ok(actions.apply(b,actions.event(b,type,d)));

const flyer=(y=15)=>({...unit("bird","a",y),tipo:"Monstruo",pace:100});
const hero=(id="leader",side="a",x=50)=>({...unit(id,side,50,x),tipo:"Héroe",character:true,mando:"8"});
const ground=(terrain,w=40,h=4)=>({id:"ground",label:terrain,kind:"terrain",side:"n",terrain,shape:"rect",x:50,y:35,w,h,rot:0});
test("regreso: límite por bordes, todos los aliados y distancia de inicio inmutable",()=>{
  const p=flyer(27.75),c=hero("ally","c"),b=table(p,hero("far","a",100),c,unit("enemy","b",90));
  assert.equal(B.homeStatus(b,p).gap,20);
  assert.equal(B.rollHome(b,p,3),false);
  c.y+=.01;
  act(b,"move",{id:c.id,dx:0,dy:-8});
  assert.equal(B.homeStatus(b,p).reason,"");
  assert.ok(B.rollHome(b,p,3));
  assert.equal(B.phaseName(b.turn),"Regreso de voladores");
  assert.equal(B.rollContext(b.turn),"R1 · Azul · Mando e iniciativa");
  assert.match(B.maneuverIssue(b,p,"initiative"),/iniciativa/);
  assert.equal(B.rollHome(b,p,6),false);
  assert.ok(B.homePlan(b,p,c).gap<1e-6);
  assert.equal(B.homePlan(b,p,b.pieces[1]).cm,30);
});
test("Buitres, murciélagos, confusión y contacto enemigo",()=>{
  const p=flyer(30),b=table(p,hero());
  Object.assign(p,{army:"vampire-counts",label:"Murciélagos Vampiro",reaction:"undead",confused:true});
  assert.equal(B.rollHome(b,p,3),false);
  Object.assign(p,{army:"tomb-kings",label:"Buitres"});
  b.pieces.push(unit("other","b",28));
  assert.equal(B.rollHome(b,p,3),false);
  b.pieces.pop();assert.ok(B.rollHome(b,p,3));
  const loaded=copy(b),bird=loaded.pieces[0];
  assert.ok(!B.rollHome(loaded,bird,6));
  act(loaded,"home",{id:"bird",leader:"leader"});
  assert.equal(bird.y,47.75);assert.equal(bird.rot,0);
  assert.equal(B.confused(bird),true);
  assert.ok(!actions.apply(loaded,actions.event(loaded,"home",{id:"bird",leader:"leader"})));
  act(loaded,"move",{id:"bird",dx:7,dy:8});
  assert.equal(bird.x,57);
  assert.equal(copy(loaded).turn.flights[0].used,true);
});
test("aterrizaje acortado, destino inválido, orden posterior y corrección manual",()=>{
  const p=flyer(),q=hero(),b=table(p,q,hero("foe","b"),unit("enemy","b",46),ground("Bosque",12,5));
  assert.ok(B.rollHome(b,p,6));
  assert.ok(B.homePlan(b,p,b.pieces[2]).reason);
  const plan=B.homePlan(b,p,q);
  assert.ok(plan.short&&plan.pose.y<44&&plan.pose.y>43);
  act(b,"phase",{phase:0,step:2});
  assert.match(B.homePlan(b,p,q).reason,/órdenes/);
  act(b,"phase",{phase:0,step:1});
  assert.equal(B.rollHome(b,p,1),false);
  act(b,"move",{id:p.id,dx:10,dy:0});
  assert.match(B.homePlan(b,p,q).reason,/cambiado/);
  assert.throws(()=>copy({...b,turn:{...b.turn,flights:b.turn.flights.concat(b.turn.flights)}}));
  act(b,"pass",{});assert.equal(B.phaseName(b.turn),"Iniciativa");
});
test("iniciativa: no se descarta un rival que puede rodear o cruzar",()=>{
  const a=unit("a","a",40),b=unit("b","b",30),wall=ground("Barranco"),board=table(a,b,wall);
  assert.ok(G.separatedByBarrier(board,a,b));
  assert.deepEqual(G.initiativeTargets(board,a,false,false,true),[]);
  wall.w=8;assert.equal(G.separatedByBarrier(board,a,b),false);
  wall.w=40;b.pace=100;assert.equal(G.separatedByBarrier(board,a,b),false);
  b.pace=20;wall.treatment="Bosque";a.tipo="Caballería";assert.equal(G.separatedByBarrier(board,a,b),false);
});
test("escenario: cambia el acuerdo de juego, conserva el gráfico, distingue vado y pantano",()=>{
  const t=ground("Granja"),p={...unit("cab","a",35),tipo:"Caballería"},b=table(p,t);
  t.treatment="Pantano";assert.equal(G.crossable(t,p),false);
  t.treatment="Pantano (tabla)";assert.equal(G.crossable(t,p),true);
  assert.ok(G.ground(b,p).rough);
  assert.equal(archive.scenario(b,"Marisma").pieces[0].treatment,t.treatment);
  assert.equal(copy(b).pieces[1].terrain,"Granja");
  t.treatment="Terreno abierto";assert.deepEqual(G.ground(b,p),{});
  t.treatment="Río";
  const ford={...ground("Puente",6,10),id:"ford",treatment:"Vado"};
  b.pieces.push(ford);
  assert.deepEqual(G.ground(b,p),{});
  ford.w=3;assert.equal(G.ground(b,p).broken,true);
  t.treatment="constructor";assert.throws(()=>copy(b));
});

test("evasión: en un empate se mide desde la peana elegida, incluido el giro y la reforma",()=>{
  const a={...unit("a"),stands:3},e={...unit("b","b",36),stands:3},b=table(a,e);
  const pairs=G.evadePairs(a,e);
  assert.ok(pairs.length>=3);
  assert.ok(pairs.every(pair=>pair.gap===12));
  const plan=G.evadePlan(b,a,e,8,false,null,{pair:"1-1",formation:"column",turn:90});
  assert.equal(plan.reason,"");
  assert.equal(plan.first,1);assert.equal(plan.target,1);
  assert.equal(plan.paths[1].to.x,50);assert.equal(plan.paths[1].to.y,58);
  assert.equal(plan.pose.rot,90);assert.equal(plan.pose.formation,"column");
  assert.ok(plan.longest>8);
  assert.match(G.evadePlan(b,a,e,20,false,null,{turn:90}).reason,/paso completo/);
  const side=G.evadePlan(b,a,e,8,false,null,{pair:"0-2",formation:"column"});
  assert.equal(side.paths[0].to.x,46);assert.equal(side.paths[0].to.y,58);
});
test("el rincón vacío de una caja de terreno irregular no bloquea vista, cobertura ni paso",()=>{
  const p=unit("a","a",26.5,59),b=table(p);
  for(const shape of ["ellipse","blob"]){
    const t={...ground("Bosque",20,20),shape,blob:Array(12).fill(1)};
    b.pieces=[p,t];
    assert.deepEqual(G.ground(b,p),{});
    assert.equal(G.blocksSight(p,{...p,x:64},t),false);
    assert.equal(G.sweeps({from:G.stands(p)[0],to:G.stands({...p,x:63})[0]},t),false);
    assert.equal(G.sweeps({from:G.stands(p)[0],to:G.stands({...p,x:50})[0]},t),true);
    assert.equal(G.blocksSight(p,{...p,x:36},t),true);
    assert.equal(G.ground(b,{...p,x:50}).defended,true);
  }
});

test("una orden común conserva el contacto de los que no cargan, incluso desagrupados",()=>{
  const units=[46,50,54].map((x,i)=>unit("u"+i,"a",40,x)),leader=hero(),b=table(...units,leader);
  act(b,"phase",{phase:0,step:2});
  assert.equal(copy(b).turn.start.length,3);
  b.turn.orders.push({leader:leader.id,side:"a",success:true,general:false,units:units.map(u=>u.id)});
  assert.equal(B.looseBrigade(b,"a").length,0);
  units[1].maneuver="order";
  assert.deepEqual(B.looseBrigade(b,"a"),[units[0],units[2]]);
  const warnings=()=>B.order(G,b,leader,[units[0]],{base:8,adjustment:0}).warnings;
  assert.ok(warnings().includes(B.brigadeReminder));
  units[2].maneuver="order";
  assert.ok(!warnings().includes(B.brigadeReminder));
  act(b,"phase",{phase:0,step:3});
  assert.ok(warnings().some(w=>w.includes("personajes")));
  act(b,"move",{id:"u0",dx:18,dy:5});
  assert.equal(units[0].x,64);
});
test("Solo usa la tirada de regreso una sola vez y permite guardar la batalla",()=>{
  const p=flyer(),b=table(p,hero(),unit("e","b",105,140));
  b.solo={cpu:["a"],level:"veterano",seed:2,state:2,rounds:6,log:[]};
  S.playTurn(b,["a"],{phases:[0],pass:false});
  assert.equal(b.rolls.filter(r=>r.incident?.kind==="home").length,1);
  assert.equal(copy(b).turn.flights[0].used,true);
});
