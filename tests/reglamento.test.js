"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const G=require("../js/geometry"),B=require("../js/battle"),A=require("../js/assist"),S=require("../js/solo");
const archive=require("../js/archive")(data),actions=require("../js/actions")(B,G);
const unit=(id,side="a",y=50,x=50)=>({id,label:"Tropa",kind:"unit",tipo:"Infantería",side,x,y,rot:side==="a"?0:180,
  stands:1,initial:1,front:4,formation:"line",points:50});
const table=(...pieces)=>({pieces,nombre:"Mesa",w:180,h:120,turn:B.firstTurn("a"),fallen:[],rolls:[]});
const copy=b=>archive.read(JSON.parse(archive.write(b)));
const act=(b,type,d)=>assert.ok(actions.apply(b,actions.event(b,type,d)));

test("peanas del catálogo, giro y archivo sin cambiar las medidas de las partidas antiguas",()=>{
  const sizes=new Map();
  for(const a of data.ejercitos)for(const u of a.unidades){
    if(!u.peanas||!["Stegadon","War Mammoth","Screaming Bell","Trebuchet","Ulfwerener"].includes(u.en)&&!/(^| )Giant$/.test(u.en))continue;
    const p={...unit("p"),...S.boardProfile(u),initial:u.peanas,army:a.slug};
    const big=["Stegadon","War Mammoth","Screaming Bell","Trebuchet"].includes(u.en);
    const [stand]=G.stands(p);
    assert.deepEqual([stand.w,stand.h],big?[4,6]:[2,4],u.en);
    const b=table(p);
    b.turn.start=B.orderStart(b);
    const saved=copy(b);
    for(const q of [saved.pieces[0],saved.turn.start[0]])assert.deepEqual(G.dims(q),G.dims(p));
    sizes.set(u.en,big);
  }
  assert.equal([...sizes.values()].filter(Boolean).length,4);
  assert.equal(sizes.get("Storm Giant"),false);
  assert.deepEqual(G.dims(copy(table({...unit("old"),front:2,label:"War Mammoth"})).pieces[0]),[2,4]);
  const gun={...unit("gun"),tipo:"Artillería",front:2};
  assert.equal(G.stride(gun,{...gun,rot:180})[0].cm,Math.hypot(2,4));
  assert.ok(G.stride(gun,{...gun,x:55,rot:180})[0].cm>5);
});
test("la retirada impide la victoria propia, sin regalarla al rival",()=>{
  const b=table(unit("a"),unit("b","b"));b.fallen.push(unit("dead"));
  for(const [a,winner] of [[200,null],[50,null],[0,"b"]]){
    b.bonus={a,b:0};
    assert.equal(B.victory(b).winner,winner);
    assert.equal(S.result(b).winner,winner);
  }
  b.fallen.push(unit("other","b"));assert.equal(B.victory(b).winner,null);
});
test("pifia acumulativa en una tropa incluso con nuevo mando, brigada y separación",()=>{
  const hero={...unit("h","a",55),character:true,tipo:"Héroe",mando:"8"};
  const a=unit("a"),c=unit("c","a",50,54),b=table(a,c,hero);
  B.applyBlunder(hero,1);B.applyBlunder(a,2);B.applyBlunder(a,1);B.applyBlunder(a,1);
  assert.equal(hero.blunders,undefined);assert.equal(hero.mando,"8");
  const order=(...targets)=>B.order(G,b,{...hero,id:"new"},targets,{base:8,adjustment:0,dense:false}).total;
  assert.equal(order(a,c),6);assert.equal(order(c),8);assert.equal(order(a),6);
  assert.equal(copy(b).pieces[0].blunders,2);
});
test("confusión y combate coexisten hasta terminar el propio mando, incluso con aliados",()=>{
  const a={...unit("a"),status:"En combate",confused:true},c={...unit("c","c"),status:"Confundida"},e=unit("e","b");
  const b=table(a,c,e);
  assert.match(B.maneuverIssue(b,a,"initiative"),/confundida/);
  act(b,"phase",{phase:1});
  assert.equal(a.status,"En combate");assert.ok(!B.confused(a)&&!B.confused(c));
  a.confused=true;act(b,"pass");act(b,"pass");assert.ok(B.confused(a));
  act(b,"pass");assert.ok(!B.confused(a));
});
test("la franja de tiro de 1 cm no restringe la visión de iniciativa",()=>{
  const a=unit("a"),b=unit("b","b",30);
  for(const gap of [.5,.9,1,1.1]){
    const woods=[-1,1].map(m=>({kind:"terrain",terrain:"Bosque",w:16,h:5,x:50+m*(8+gap/2),y:40,rot:0}));
    assert.equal(!!A.volley(G,table(a,b,...woods),a,b,30,false)[0].line,gap>=1);
    assert.ok(G.sight(G.stands(a)[0],G.stands(b)[0],false,woods));
  }
  for(const [defended,fortified,need] of [[true,false,4],[false,true,5]])
    assert.equal(A.shootThreshold({...a,defended,fortified},"Cannon"),need);
  assert.equal(A.shooting("high-elves","Elven Bolt Thrower","1/3").per(20)*2,6);
});
test("volar sobre un lago o bosque, sin terminar en ellos, y contactar fortificaciones",()=>{
  const a={...unit("a"),tipo:"Caballería"},b={...unit("b","b",35),fortified:true};
  const board=table(a,b);
  assert.match(G.chargePlan(board,a,b,30).reason,/fortificados/);
  assert.equal(G.canContact({...a,pace:100},b),true);
  assert.equal(G.canContact({...a,tipo:"Monstruo",artId:"orcs/giant"},b),true);
  for(const terrain of ["Bosque","Lago"]){
    const t={kind:"terrain",terrain,x:50,y:42,w:8,h:4,rot:0};
    const route=(y,fly)=>G.routeIssue(board,{...a,y},G.travel(a,{...a,y}),[t],fly);
    assert.equal(route(35,true),"");assert.ok(route(42,true));assert.ok(route(35,false));
  }
});
test("un rayo conserva los ID alcanzados sin historial y la dispersión libera sus objetivos",()=>{
  const h={...unit("h"),character:true,tipo:"Hechicero"},a=unit("a","b",38),b=unit("b","b",38,60);
  const board=table(h,a,b);
  const cast={spell:{army:"empire",id:"ball-of-flame",caster:h.id,end:{x:50,y:20}},success:true};
  const entry=A.trackCast(G,data,board,cast);
  assert.deepEqual(entry.targets,["a"]);a.label="Nueva";a.x=90;
  assert.ok(A.repeated(copy(board).turn,entry.id,["a"]));
  assert.ok(!A.repeated(board.turn,entry.id,["b"]));
  A.trackCast(G,data,board,{topic:"dispel",dados:[4],objetivo:4});
  assert.ok(!A.repeated(copy(board).turn,entry.id,["a"]));
  act(board,"pass");assert.equal(board.turn.casts,undefined);
});
test("un apoyo enlaza combates y no cuenta dos veces, incluso al quedar a cero ataques",()=>{
  const a=unit("a"),b=unit("b","b",48,49),c=unit("c","a",50,58),d=unit("d","b",48,59),s=unit("s","a",50,54);
  const board=table(a,b,c,d,s),participants=new Set();
  assert.deepEqual(A.supports(G,board,a,participants),{a:1,b:0});assert.equal(participants.size,5);
  assert.equal(S.engagements(board).length,1);s.confused=true;assert.equal(S.engagements(board).length,2);
  a.confused=true;a.stats={ataques:"1"};
  assert.equal(S.attackGroups(board,a,{}).get(b),1);
  assert.equal(A.outcome({dealt:5,taken:0,losers:3}).retreat,2);
});

test("la variante pesada penaliza desde la segunda orden y vuelve a cero en el turno siguiente",()=>{
  const hero={...unit("h","a",55),tipo:"General",character:true,mando:"9"};
  const a={...unit("a"),tipo:"Caballería",armour:4},b=table(a,hero);
  b.variants={heavy:true,lightFoot:true,lightHorse:true,forceful:true,descent:true};
  const order=()=>B.order(G,b,hero,[a],{base:9,adjustment:0,dense:false});
  assert.equal(order().total,9);
  b.turn.orders.push({leader:"h",side:"a",success:true,units:["a"],general:true});
  assert.equal(order().total,7);assert.deepEqual(copy(b).variants,b.variants);
  a.armour=5;assert.equal(order().total,8);a.armour=4;
  act(b,"pass");act(b,"pass");assert.equal(order().total,9);
  assert.equal(A.combatBonus(b,a,{},"advance",0),1);
  assert.equal(A.combatBonus({},a,{},"advance",0),0);
  assert.equal(A.combatBonus(b,a,{},"pursuit",6),3);
  assert.equal(A.combatBonus(b,a,{fortified:true},"charge",0),0);
});
test("descenso cauteloso, evasión lateral y desplazamiento libre aunque sea excesivo",()=>{
  const a={...unit("a"),pace:100},e=unit("e","b",47),b=table(a,e);
  b.variants={descent:true};assert.ok(G.descentIssue(b,a));
  assert.ok(!G.descentIssue(b,{...a,y:50.1}));
  const plan=G.evadePlan(b,a,e,10,false,90);
  assert.equal(plan.reason,"");assert.equal(plan.pose.x,60);assert.equal(plan.pose.y,50);
  a.confused=true;a.pace=10;act(b,"move",{id:"a",dx:45,dy:0});assert.equal(a.x,95);
});
test("carretera en columna y terreno parcial, sin bonificar una fila ni un vuelo",()=>{
  const a={...unit("a"),stands:3,initial:3,formation:"column",spent:0};
  const road={kind:"terrain",terrain:"Carretera",w:5,h:50,x:50,y:35,rot:0,shape:"rect",side:"n",label:"Vía",id:"via"};
  const b=table(a,road);
  b.turn.orders.push({leader:"h",side:"a",success:true,units:["a"],general:true});
  assert.equal(G.onRoad(b,[{...a,formation:"line"}],[{...a,y:30}]),false);
  assert.equal(G.onRoad(b,[{...a,pace:100}],[{...a,y:30}]),false);
  act(b,"move",{id:"a",dx:0,dy:-20});
  assert.equal(B.paces(a,b.turn,b).move,30);
  assert.equal(copy(b).pieces[0].road,true);
  const spec=()=>B.order(G,b,{...unit("h","a",33),tipo:"General"},[a],{base:9,adjustment:0,dense:false});
  assert.equal(spec().total,9);act(b,"move",{id:"a",dx:2,dy:0});assert.equal(spec().total,8);
  b.pieces.push({...road,x:56.4,y:30,terrain:"Casa",id:"casa"});
  assert.equal(spec().total,7);assert.equal(B.paces(a,b.turn,b).move,10);
  assert.equal(G.protectedUnit(b,a).defended,true);
  act(b,"pass");assert.ok(!a.road&&!a.offRoad);
});
test("la ruptura fijada incluye reservas, resiste cambios y la rendición anula los puntos",()=>{
  const a=unit("a"),b=table(a,unit("b","b"));b.reserves=[unit("r"),unit("s")];
  B.freezeBreak(b);b.reserves=[];assert.equal(B.score(copy(b),"a").threshold,2);
  b.terms.limit=1;b.bonus={a:120,b:20};act(b,"pass");assert.equal(B.victory(b),null);
  act(b,"pass");assert.equal(B.victory(b).winner,"a");b.terms.concede="a";
  const v=B.victory(copy(b));assert.equal(v.winner,"b");assert.equal(v.points.a,0);
});
test("abrir paso en cadena exige una prueba a B, dos a C y una a D, sin aplicar a medias",()=>{
  const a=unit("a","b",48),b=unit("b"),c=unit("c","a",52),d=unit("d","a",54),board=table(a,b,c,d);
  const plan=S.retreatPlan(board,b,a,2);
  assert.deepEqual(plan.checks.map(p=>p.id),["b","c","c","d"]);
  assert.deepEqual(plan.shifts.map(p=>p.y),[54,56]);
  assert.deepEqual([b.y,c.y,d.y],[50,52,54]);
});
test("salvas, armadura y dados especiales se conservan al vaciar el historial",()=>{
  const b=table(unit("a"),unit("b","b"));
  const shot={source:"a",target:"b",armour:5,stands:[0]};
  A.trackShot(b,{shot,dados:[6,5,4],objetivo:4});
  A.trackShot(b,{shot:{...shot,save:true},dados:[1,6,2],objetivo:5});
  A.trackShot(b,{shot:{...shot,armour:0,spell:"ball-of-flame"},dados:[5],objetivo:4});
  b.rolls=[];
  assert.deepEqual(copy(b).turn.fire.map(r=>r.hits),[2,1]);
  assert.ok(A.driveBack([4,1],20,1).confused);assert.ok(!A.driveBack([1,4],20,1).confused);
  assert.equal(A.projectile("Elven Bolt Thrower","3"),null);
  A.trackShot(b,{drive:{unit:"b"}});assert.ok(copy(b).turn.fire.every(r=>r.closed));
  act(b,"pass");assert.equal(b.turn.fire,undefined);
});

test("el puente debe cubrir toda la intersección del cauce con la trayectoria",()=>{
  const a={...unit("a"),tipo:"Artillería",front:2},end={...a,y:30};
  const river={kind:"terrain",terrain:"Río",impassable:true,w:50,h:4,shape:"rect",rot:0,x:50,y:40};
  const bridge={...river,terrain:"Puente",impassable:false,w:4,h:6};
  const board=table(a,river,bridge);
  const check=()=>G.routeIssue(board,end,G.travel(a,end),[river,bridge]);
  assert.equal(check(),"");bridge.x+=1.1;assert.ok(check());
  bridge.x=50;bridge.h=3.9;assert.ok(check());
});
test("la persecución respeta artillería, flanco, fortificación y vuelo",()=>{
  const a={...unit("a"),maneuver:"initiative"},b={...unit("b","b",48),tipo:"Caballería"};
  const board=table(a,b);
  assert.ok(!S.canPursue(board,a,b,true));b.rot=90;assert.ok(S.canPursue(board,a,b,true));
  assert.ok(!S.canPursue(board,{...a,fortified:true},b,true));
  assert.ok(!S.canPursue(board,{...a,tipo:"Artillería"},b,true));
  b.rot=180;b.pace=100;b.tipo="Monstruo";
  assert.ok(!S.canPursue(board,a,b,true));assert.ok(S.canPursue(board,{...a,pace:100},b,true));
});
test("un empate permite mantener posición y la artillería que pierde se destruye",()=>{
  const a={...unit("a"),stats:{ataques:"20",impactos:"10"}};
  const b={...unit("b","b",48),tipo:"Artillería",stats:{ataques:"1",impactos:"20"}};
  const board=table(a,b);board.solo={state:3,cpu:["a","b"]};
  S.combat(board,{emit(){}});
  assert.ok(board.fallen.includes(b));assert.equal(board.pieces[0].hits,0);
  const c={...a,defended:true,stats:{ataques:"1",impactos:"9"}},d={...b,stats:c.stats,defended:true};
  const tie=table(c,d);tie.solo={state:1,cpu:["a","b"]};
  for(let n=1;n<80;n++){
    const draft=structuredClone(tie);draft.solo.state=n;S.combat(draft,{emit(){}});
    if(draft.rolls.filter(r=>r.topic==="fallback").length!==2)continue;
    assert.equal(draft.pieces.length,2);
    assert.deepEqual(draft.pieces.map(p=>p.y),[50,48]);return;
  }
  assert.fail("Sin empate");
});
