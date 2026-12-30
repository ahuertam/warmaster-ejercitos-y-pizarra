const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const {cast,scouting,shooting,variableAttacks,driveBack,driveDice}=require("../js/assist");
const geo=require("../js/geometry");
const battle=require("../js/battle");
const archive=require("../js/archive")(data);
test("magia, tirada natural y lectura con dificultad del catálogo",()=>{
  const spells=data.ejercitos[0].hechizos;
  const roll=(n,modifier,goal=5)=>cast(data,{army:"empire",id:spells.find(s=>s.tirada===goal+"+").id,modifier,from:"A",to:"B"},n);
  assert.equal(roll(4,0).success,false);
  assert.equal(roll(4,0,4).success,true);
  assert.equal(roll(1,10).success,false);
  assert.equal(roll(6,-10).success,true);
  const copy=archive.read(JSON.parse(archive.write({nombre:"",w:180,h:120,turn:battle.firstTurn(),pieces:[],fallen:[],rolls:[{...roll(4,1),cuando:"",objetivo:2}]})));
  assert.equal(copy.rolls[0].objetivo,5);
  assert.equal(copy.rolls[0].success,true);
  assert.throws(()=>roll(4,13));
});
test("filas, frentes distintos y borde de mesa",()=>{
  const troops=[0,1,2,3].map(i=>({x:20+i*10,y:15,kind:"unit",rot:0,front:i===2?2:4,stands:3,formation:"line"}));
  for(const n of [4,2,1]){
    const next=geo.ranks(troops,troops[1],n);
    assert.deepEqual(next[1],troops[1]);
    assert.ok(battle.inContact(geo,next));
    assert.equal(new Set(next.map(p=>p.x)).size===1,n===1);
  }
  troops[0].x=174;
  assert.ok(geo.ranks(troops.slice(0,3),troops[0],4).some(p=>!geo.fits(p,{w:180,h:120},true)));
});
test("exploradores y reservas",()=>{
  assert.equal(scouting({character:true,tipo:"General"}),2);
  assert.equal(scouting({tipo:"Caballería"},{armadura:"5+"}),1);
  assert.equal(scouting({pace:100}),3);
  assert.equal(battle.score({pieces:[],reserves:[{side:"a",kind:"unit"}]},"a").threshold,1);
});
const {volley,combat,incident,incidentResult}=require("../js/assist");
test("alcance exacto por peana, pantalla y disparo hacia atrás",()=>{
  const p={kind:"unit",formation:"line",front:4,x:40,y:42,rot:0,stands:3};
  const target={...p,y:10,rot:180,stands:1};
  const board={pieces:[p,target]};
  const count=(r=30,omni=false)=>volley(geo,board,p,target,r,omni).filter(s=>s.line).length;
  assert.equal(count(29),0);
  assert.equal(count(),3);
  target.x=44;
  assert.equal(count(),2);
  target.x=40;
  p.rot=180;
  assert.equal(count(),0);
  assert.equal(count(30,true),3);
  p.rot=0;
  board.pieces.push({...p,y:25});
  assert.equal(count(),0);
});
test("ataques, salvaciones, retirada y resultados de incidencias",()=>{
  assert.deepEqual(combat({stands:2,attacks:3,bonus:1,hits:6,saves:2,health:3,difference:5,losers:2}),
    {dice:8,unblocked:4,lost:1,left:1,retreat:3});
  const p={kind:"unit",stands:1,initial:3,id:"f",label:"Ave"};
  assert.equal(incidentResult(incident(p,"home"),5)[1],"50 cm");
  assert.equal(incidentResult(incident(p,"exit"),2).at(-1),"Baja");
  assert.match(incidentResult(incident(p,"blunder"),6)[1],/carga/);
  assert.throws(()=>incident(p,"desconocido"));
});
test("distancia por orden, deshacer y reinicio al pasar turno",()=>{
  const actions=require("../js/actions")(battle,geo),moves=battle.movements();
  const p={id:"p",kind:"unit",side:"a",formation:"line",x:40,y:30,rot:0,spent:0};
  const board={w:180,h:120,turn:battle.firstTurn(),pieces:[p],fallen:[]};
  for(const dx of [7,-4]){
    const before=moves.pose(p);
    assert.ok(actions.apply(board,actions.event(board,"move",{id:"p",dx,dy:0})));
    moves.record(p,before);
  }
  assert.equal(p.spent,11);
  moves.apply(board);assert.equal(p.spent,7);
  moves.apply(board,true);assert.equal(p.spent,11);
  assert.ok(actions.apply(board,actions.event(board,"pass")));
  assert.equal(p.spent,undefined);
});

test("disparo por ejército: alcance, 360°, armadura, impacto, ataques variables y retroceso",()=>{
  const r=(army,name,attacks="3/1")=>shooting(army,name,attacks);
  assert.equal(r("tomb-kings","Bone Thrower","1/2").range,40);
  assert.equal(r("chaos-dwarfs","Earthshaker Cannon","1/3").range,60);
  assert.equal(r("orcs","Goblins","2/1").range,15);
  assert.equal(r("beastmen","Ungor").range,15);
  assert.equal(r("albion","Slingers","2/1").range,30);
  assert.equal(r("bretonnia","Trebuchet","1/4").range,80);
  assert.equal(r("dwarfs","Gyrocopter","1/3").omni,true);
  assert.equal(r("kislev","War Wagon","4/4").omni,true);
  assert.equal(r("empire","Crossbowmen").omni,false);
  assert.equal(r("dwarfs","Handgunners").armour,1);
  assert.equal(r("empire","Cannon","1/2+bounce").armour,"ignore");
  assert.equal(r("goblins","Doom Diver","1/3").armour,0);
  assert.equal(r("high-elves","Archers").hit,-1);
  assert.equal(r("empire","Archers").hit,0,"solo arqueros élficos");
  const helblaster=r("empire","Helblaster","1/8–4–2");
  assert.deepEqual([5,15,25].map(helblaster.per),[8,4,2]);
  const repeating=r("dark-elves","Crossbowmen","3/2");
  assert.deepEqual([10,15,20].map(repeating.per),[2,2,1]);
  assert.equal(r("dwarfs","Flame Cannon","1/2D6").variable,"2D6");
  assert.equal(r("cathay","Rocket Launcher","1/1D6").variable,"D6");
  const rolls=[3,5,2,6];let i=0;
  assert.deepEqual(variableAttacks("2D6",()=>rolls[i++],2),{faces:[3,5,2,6],count:16});
  assert.deepEqual(driveDice(3,{defended:true}),{ignored:1,count:2});
  assert.deepEqual(driveDice(1,{fortified:true}),{ignored:1,count:0});
  assert.deepEqual(driveBack([6,4],15),{total:10,confused:true,rout:false});
  assert.equal(driveBack([5,6,6],15).rout,true);
});

test("resultado del combate con apoyos y efectos de todos los hechizos",()=>{
  const assist=require("../js/assist.js"),SPELLS=require("../js/spells.js"),data=require("../data/armies.json");
  assert.deepEqual(assist.outcome({dealt:4,taken:3,ours:2,theirs:0,losers:2}),{mine:6,rival:3,difference:3,winner:"ours",retreat:2});
  assert.equal(assist.outcome({dealt:2,taken:2}).winner,"draw");
  assert.equal(assist.outcome({dealt:2,taken:2}).retreat,0);
  assert.equal(assist.outcome({dealt:1,taken:4,losers:5}).retreat,1);
  for(const army of data.ejercitos)for(const s of army.hechizos||[]){
    const fx=SPELLS[s.id];
    assert.ok(fx?.es&&fx.fx,s.id);
    assert.ok(fx.until===undefined||["turn","next","note"].includes(fx.until),s.id);
    assert.ok(fx.attacks===undefined||fx.attacks>0&&fx.attacks<=6,s.id);
  }
  assert.equal(SPELLS["death-bolt"].armour,"ignore");
  assert.equal(SPELLS["weird-enchantment"].until,"next");
});

test("infiltración, emboscada y tablas de pifia y salida según las reglas",()=>{
  const assist=require("../js/assist.js");
  assert.equal(assist.infiltrates({en:"Rangers"},"dwarfs"),"infiltrate");
  assert.equal(assist.infiltrates({en:"Gor"},"beastmen"),"ambush");
  assert.equal(assist.infiltrates({en:"Gor"},"chaos"),null);
  assert.match(assist.incidentResult({kind:"blunder"},1)[1],/unidad elegida sufre −1/);
  assert.match(assist.incidentResult({kind:"exit",lost:1},6)[2],/puede mover con normalidad/);
  assert.equal(assist.incidentResult({kind:"exit",lost:2},2)[2],"Baja");
});

test("tablas especiales: gigante, tanque de vapor y cohete de muerte",()=>{
  const assist=require("../js/assist.js"),archive=require("../js/archive.js")(data);
  const giant={kind:"unit",id:"g",label:"Gigante"};
  for(const kind of ["giant","steam","rocket"]){
    const event=assist.incident(giant,kind);
    for(let face=1;face<=6;face++)assert.ok(assist.incidentResult(event,face)[1],kind+face);
  }
  assert.match(assist.incidentResult({kind:"steam"},6)[1],/6 ataques/);
  const board={nombre:"P",w:180,h:120,fallen:[],turn:{starter:"a",active:"a",round:1,phase:0,orders:[],passed:0},pieces:[],rolls:[{cuando:"1",dados:[3],objetivo:4,incident:{kind:"giant",unit:"g",actor:"G",lost:0}},
    {cuando:"2",dados:[5],objetivo:4,topic:"dispel"}]};
  const read=archive.read({format:"warmaster-battle",version:1,board});
  assert.equal(read.rolls[0].incident.kind,"giant");assert.equal(read.rolls[1].topic,"dispel");
});

test("apoyos por contacto: infantería detrás o al lado, sin confusión ni contacto enemigo",()=>{
  const assist=require("../js/assist.js");
  const u=(id,side,x,y,rot,extra={})=>({kind:"unit",id,side,x,y,rot,tipo:"Infantería",stands:3,front:4,formation:"line",...extra});
  const a1=u("a1","a",60,50,0),b1=u("b1","b",60,48,180),a2=u("a2","a",60,52,0);
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,a2]},a1),{a:3,b:0});
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,{...a2,status:"Confundida"}]},a1),{a:0,b:0});
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,{...a2,tipo:"Caballería"}]},a1),{a:0,b:0});
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,{...a2,rot:90}]},a1),{a:0,b:0},"misma orientación");
  // Una peana al lado del extremo de la línea también apoya si no toca al enemigo, ni por la esquina.
  const narrow=u("b1","b",60,48,180,{stands:2});
  assert.deepEqual(assist.supports(geo,{pieces:[a1,narrow,u("a3","a",68,50,0,{stands:1})]},a1),{a:1,b:0});
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,u("a3","a",68,50,0,{stands:1})]},a1),{a:0,b:0},"esquina con el enemigo");
  // Apoyo del defensor desde detrás.
  assert.deepEqual(assist.supports(geo,{pieces:[a1,b1,u("b2","b",60,46,180)]},a1),{a:0,b:3});
});

test("rebote del cañón y ensarte del lanzavirotes según el recorrido",()=>{
  const assist=require("../js/assist.js");
  const u=(id,side,x,y,rot,extra={})=>({kind:"unit",id,side,x,y,rot,tipo:"Infantería",stands:3,front:4,formation:"line",...extra});
  const gun=u("g","a",60,80,0,{tipo:"Artillería",stands:1}),a=geo.stands(gun)[0];
  const col=u("t","b",60,40,0,{formation:"column"}),first=geo.stands(col).find(s=>s.y===42);
  assert.equal(assist.trajectory(geo,{pieces:[gun,col]},a,first,col,"bounce").attacks,4,"atraviesa dos peanas más");
  assert.equal(assist.trajectory(geo,{pieces:[gun,col]},a,first,col,"skewer").attacks,3,"ensarte: una peana más");
  const line=u("t","b",60,40,0);
  assert.equal(assist.trajectory(geo,{pieces:[gun,line]},a,geo.stands(line)[1],line,"bounce").attacks,2);
  // Una unidad detrás del blanco recibe 1 ataque por peana atravesada.
  const back=u("r","b",60,37,0);
  const hit=assist.trajectory(geo,{pieces:[gun,line,back]},a,geo.stands(line)[1],line,"bounce");
  assert.deepEqual(hit.others,{r:1});
});

test("envolvente: las peanas sueltas giran y tocan frente y retaguardia; se guarda y se reforma",()=>{
  const geo=require("../js/geometry.js"),archive=require("../js/archive.js")(require("../data/armies.json"));
  const u=(id,side,x,y,rot)=>({kind:"unit",id,side,x,y,rot,tipo:"Infantería",stands:3,initial:3,front:4,formation:"line",label:id,army:"empire",points:45});
  const enemy=u("e","b",60,50,0),att=u("a","a",53,50,90);
  const r=geo.envelop({w:120,h:90,pieces:[enemy,att]},att);
  assert.equal(r.moved,2);
  for(const s of geo.stands(r.unit))assert.ok(geo.separation(s,enemy)<1e-6,"cada peana toca");
  assert.equal(geo.overlap(r.unit,enemy),false);
  assert.deepEqual(geo.stands(r.unit).map(s=>((s.rot%360)+360)%360),[180,90,0]);
  // Sin contacto no hay envolvente; si ya tocan todas, tampoco.
  assert.ok(geo.envelop({w:120,h:90,pieces:[enemy,{...att,x:40}]},{...att,x:40}).reason);
  assert.ok(geo.envelop({w:120,h:90,pieces:[enemy,r.unit]},r.unit).reason);
  // Contacto frontal con una peana que sobresale de la esquina: no hay envolvente.
  const foe=u("f","b",90,60,0),front={...u("c","a",97,58,180)};
  assert.match(geo.envelop({w:180,h:120,pieces:[foe,front]},front).reason||"",/flanco o la retaguardia/);
  // Junto al borde de la mesa, constrain no desplaza la unidad envolvente contra el enemigo.
  const edge=u("g","b",170,100,0),side=u("s","a",177,100,-90),table={w:180,h:120,pieces:[edge,side]};
  const wrapped=geo.envelop(table,side).unit;
  if(wrapped){const moved={...wrapped};geo.constrain(moved,table);
    assert.deepEqual([moved.x,moved.y],[wrapped.x,wrapped.y]);assert.equal(geo.overlap(moved,edge),false)}
  assert.throws(()=>archive.read(JSON.parse(archive.write({w:120,h:90,nombre:"E",fallen:[],rolls:[],turn:require("../js/battle.js").firstTurn(),
    pieces:[enemy,{...r.unit,poses:r.unit.poses.map((q,i)=>i?q:{...q,x:-150})}]}))),"una peana lejos del centro");
  const board={w:120,h:90,nombre:"E",fallen:[],rolls:[],turn:require("../js/battle.js").firstTurn(),pieces:[enemy,r.unit]};
  const back=archive.read(JSON.parse(archive.write(board))).pieces.find(p=>p.id==="a");
  assert.equal(back.formation,"posed");assert.deepEqual(back.poses,r.unit.poses);
  assert.throws(()=>archive.read(JSON.parse(archive.write({...board,pieces:[{...r.unit,poses:r.unit.poses.slice(1)}]}))));
});

test("carga por un hueco estrecho: las peanas laterales entran con un rodeo dentro del paso",()=>{
  const geo=require("../js/geometry.js");
  const u=(id,side,x,y,rot,extra={})=>({kind:"unit",id,side,x,y,rot,tipo:"Caballería",stands:3,front:4,formation:"line",...extra});
  const rock=(id,x)=>({kind:"terrain",id,terrain:"Rocas",shape:"rect",x,y:40,w:20,h:6,rot:0,side:"n"});
  const enemy=u("e","b",60,28,180,{tipo:"Infantería"}),att=u("a","a",60,50,0);
  const board={w:120,h:90,pieces:[enemy,att,rock("r1",47.5),rock("r2",72.5)]};
  assert.ok(geo.chargePlan(board,att,enemy,30,-1,{}).reason,"en línea no cabe");
  const plan=geo.chargePlan(board,att,enemy,30,-1,{stagger:true});
  assert.equal(plan.reason,"");assert.equal(plan.bent,2);
  for(const p of plan.paths.filter(q=>q.via)){
    assert.ok(p.cm<=30);
    assert.ok(board.pieces.slice(2).every(r=>!geo.overlap(p.via,r)),"el punto de paso no pisa las rocas");
  }
  // El rodeo nunca mide menos que la recta de esa peana.
  for(const p of plan.paths.filter(q=>q.via)){
    const B=geo.corners(p.to);
    assert.ok(p.cm>=Math.max(...geo.corners(p.from).map((pt,j)=>geo.distance(pt,B[j])))-1e-9);
  }
});

test("escenografía ampliada: quién cruza cada terreno, qué tapa la visión y qué admite trazado",()=>{
  const geo=require("../js/geometry");
  const archive=require("../js/archive")(require("../data/armies.json"));
  const t=terrain=>({kind:"terrain",terrain,x:50,y:50,w:10,h:10,rot:0,shape:"rect"});
  const foot={tipo:"Infantería"},horse={tipo:"Caballería"},cart={tipo:"Carro"};
  const may=(terrain,unit)=>geo.crossable(t(terrain),unit);
  for(const x of ["Ruinas","Viñedo","Pantano"])assert.deepEqual([may(x,foot),may(x,horse)],[true,false],x);
  for(const x of ["Seto","Empalizada"])assert.deepEqual([may(x,foot),may(x,horse),may(x,cart)],[true,true,false],x);
  for(const x of ["Lago","Monolito"])assert.equal(may(x,foot),false,x);
  for(const x of ["Torre","Molino","Tienda"])assert.deepEqual([may(x,cart),geo.screens(t(x))],[true,true],x);
  for(const x of ["Cementerio","Cráter","Bosque muerto"])assert.deepEqual([may(x,foot),may(x,horse)],[true,false],x);
  assert.equal(may("Barranco",foot),false);
  assert.ok(geo.terrainRule("Barranco").route);
  assert.equal(may("Duna",cart),false);
  assert.deepEqual(["Ruinas","Duna","Monolito","Lago","Seto","Pantano"].map(x=>geo.screens(t(x))),[true,true,true,false,false,false]);
  // Las ruinas son densas: se ve 2 cm dentro, no a través.
  const ruins={...t("Ruinas"),w:20,h:20};
  assert.equal(geo.blocksSight({x:30,y:50},{x:70,y:50},ruins),true);
  assert.equal(geo.blocksSight({x:41,y:50},{x:42.5,y:50},ruins),false);
  // Setos y empalizadas se pueden trazar; un bosque no.
  const route=terrain=>({w:120,h:90,pieces:[{id:"r",kind:"terrain",side:"n",label:terrain,terrain,
    ...geo.trace([{x:20,y:20},{x:40,y:20}],2)}]});
  assert.ok(archive.scenario(route("Seto"),"s"));
  assert.throws(()=>archive.scenario(route("Bosque"),"s"));
});
