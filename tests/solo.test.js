const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const solo=require("../js/solo");
const battle=require("../js/battle");
const geo=require("../js/geometry");
const archive=require("../js/archive")(data);
const rules=require("../js/rules")(data);

function game(seed,levels,armies=["Imperio","Orcos y Goblins"],{players=2,cpu=["a","b"],points=1000,rounds=6}={}){
  const board={w:180,h:120,nombre:"",pieces:[],fallen:[],rolls:[],turn:battle.firstTurn("a"),solo:{cpu,level:"veterano",seed,state:seed,rounds}};
  if(players===4)board.players=4;
  const seats=battle.players.slice(0,players);
  seats.forEach((side,i)=>{
    const list=solo.generateList(rules,armies[battle.team(side)==="a"?0:1],players===4?points/2:points,seed+i);
    const units=solo.arrange(solo.armyUnits(rules,list),levels[side]||levels[battle.team(side)]);
    board.pieces.push(...solo.settle(board,solo.place(board,units,side,{tight:true})));
  });
  solo.deployBrigades(board);
  return board;
}
function play(board,levels,check=()=>{}){
  let pending=0,turns=0;
  while(!board.solo.over&&turns<30){
    const team=board.turn.active;
    const r=solo.playTurn(board,board.solo.cpu,{level:levels[team]});
    pending+=r.pending;turns++;
    check(board);
  }
  return {pending,turns};
}

test("los dados con semilla repiten la partida entera",()=>{
  const levels={a:"veterano",b:"recluta"};
  const one=game(5,levels,undefined,{rounds:3}),two=game(5,levels,undefined,{rounds:3});
  play(one,levels);play(two,levels);
  assert.deepEqual(one.pieces,two.pieces);
  assert.deepEqual(one.solo.log,two.solo.log);
  assert.notDeepEqual(game(6,levels).pieces.map(p=>p.label),[]);
});

test("la lista generada respeta mínimos, máximos, general y puntos",()=>{
  for(const army of data.ejercitos.slice(0,12)){
    const list=solo.generateList(rules,army.nombre,2000,3);
    assert.ok(rules.total(list)<=2000,army.nombre+" "+rules.total(list));
    assert.ok(rules.total(list)>=1500,army.nombre+" usa casi todos los puntos");
    assert.deepEqual(rules.review(list).missing,[],army.nombre);
    assert.ok(!rules.review(list).warnings.some(w=>/máximo|Exceso/.test(w)),army.nombre+" "+rules.review(list).warnings);
    assert.ok(list.unidades.some(r=>r.tipo==="General"),army.nombre+" lleva general");
  }
});

test("máquina contra máquina: jugadas legales, archivo válido en cada turno y final por ruptura o rondas",()=>{
  for(const seed of [11]){
    const levels={a:"veterano",b:"general"};
    const board=game(seed,levels,undefined,{rounds:4});
    const {turns}=play(board,levels,b=>{
      archive.read(JSON.parse(archive.write(b)));
      // Ninguna tropa se solapa con otra ni sale de la mesa.
      const troops=b.pieces.filter(p=>p.kind==="unit"&&!p.character);
      for(const p of troops)assert.ok(geo.fits(p,b,true),p.label+" dentro de la mesa");
      for(let i=0;i<troops.length;i++)for(let j=i+1;j<troops.length;j++)
        assert.ok(!geo.overlap(troops[i],troops[j]),troops[i].label+" / "+troops[j].label);
    });
    assert.ok(board.solo.over,"la partida termina");
    assert.ok(turns<=10);
    assert.ok(board.rolls.length>0&&board.solo.log.some(l=>/ordena/.test(l.text)));
  }
});

test("la retirada va recta hacia atrás y, si no cabe, pide colocarla a mano",()=>{
  const unit={id:"u",kind:"unit",x:50,y:50,rot:0,stands:3,front:4,formation:"line",side:"a",tipo:"Infantería",label:"A"};
  const enemy={id:"e",kind:"unit",x:50,y:46,rot:180,stands:3,front:4,formation:"line",side:"b",tipo:"Infantería",label:"B"};
  const board={w:180,h:120,pieces:[unit,enemy]};
  const plan=solo.retreatPlan(board,unit,enemy,5);
  assert.ok(Math.abs(plan.pose.y-55)<1e-6&&Math.abs(plan.pose.x-50)<1e-6);
  // Pegada al borde propio: no hay sitio.
  const edge={...unit,y:119};
  assert.ok(solo.retreatPlan({w:180,h:120,pieces:[edge,{...enemy,y:115}]},edge,{...enemy,y:115},5).blocked);
});

test("la mayoría de las retiradas se colocan solas",()=>{
  let retreats=0,pending=0;
  for(const seed of [21,22,23,24,25,26]){
    const levels={a:"veterano",b:"veterano"};
    const board=game(seed,levels);
    pending+=play(board,levels).pending;
    retreats+=board.solo.log.filter(l=>/se retira/.test(l.text)).length;
  }
  assert.ok(retreats>3,"hay combates: "+retreats);
  assert.ok(pending/retreats<.15,pending+" de "+retreats);
});

test("niveles: el veterano gana al recluta (muestra corta; la completa en npm run solo-balance)",()=>{
  let wins=0,losses=0;
  // Partidas con semilla fija: el resultado es siempre el mismo.
  const pairs=[["Imperio","Orcos y Goblins"],["Enanos","Altos Elfos"],["Guerreros del Caos","Imperio"]];
  for(let g=0;g<6;g++){
    const levels=g%2?{a:"recluta",b:"veterano"}:{a:"veterano",b:"recluta"};
    const board=game(1000+g,levels,pairs[Math.floor(g/2)],{rounds:5});
    play(board,levels);
    const w=board.solo.over?.winner;
    if(w&&levels[w]==="veterano")wins++;else if(w)losses++;
  }
  assert.ok(wins>losses,wins+" / "+losses);
});

test("2 contra 2: la máquina juega su aliado y los dos rivales sin mover tropas ajenas",()=>{
  const levels={a:"veterano",b:"veterano"};
  const board=game(31,levels,["Imperio","Orcos y Goblins"],{players:4,cpu:["c","b","d"],points:2000});
  const human=board.pieces.filter(p=>p.side==="a").map(p=>JSON.stringify([p.id,p.x,p.y]));
  // Turno de Azul + Verde: la máquina solo juega a Verde y no pasa el turno.
  const r=solo.playTurn(board,["c"],{level:"veterano",pass:false});
  assert.equal(board.turn.active,"a");
  assert.deepEqual(board.pieces.filter(p=>p.side==="a").map(p=>JSON.stringify([p.id,p.x,p.y])),human);
  assert.ok(board.turn.orders.every(o=>o.side==="c"));
  board.turn=battle.nextTurn(board.turn);
  solo.playTurn(board,["c","b","d"],{level:"veterano"});
  assert.equal(board.turn.active,"a","Rojo y Morado juegan y pasan el turno");
  assert.ok(board.solo.log.some(l=>l.side==="b"));
  assert.ok(r.steps);
});

test("ajustes de Solo en el archivo: se validan y rechazan valores ajenos",()=>{
  const check=c=>{if(!c)throw new Error("x")};
  assert.deepEqual(solo.read({cpu:["b"],level:"general",seed:5,state:9,rounds:8},check),{cpu:["b"],level:"general",seed:5,state:9,rounds:8});
  for(const bad of [{cpu:["e"],level:"general",seed:1,state:1},{cpu:["b"],level:"dios",seed:1,state:1},{cpu:["b"],level:"general",seed:1.5,state:1},{cpu:[],level:"general",seed:1,state:1}])
    assert.throws(()=>solo.read(bad,check));
});

test("desafíos: listas válidas, escenarios existentes, ids únicos y partida jugable",()=>{
  const CHALLENGES=require("../js/challenges.js");
  const fs=require("node:fs"),vm=require("node:vm");
  const ctx={};vm.runInNewContext(fs.readFileSync(__dirname+"/../js/scenarios.js","utf8")+";this.S=SCENARIOS",ctx);
  assert.equal(new Set(CHALLENGES.map(c=>c.id)).size,CHALLENGES.length);
  const build=(army,rows,points)=>{
    const source=data.ejercitos.find(a=>a.nombre===army);
    assert.ok(source,army);
    return {id:null,nombre:"",ejercito:army,objetivo:points,propias:[],equipment:[],unidades:rows.map(([n,c])=>{
      const u=source.unidades.find(x=>x.nombre===n);assert.ok(u,army+": "+n);return {nombre:u.nombre,tipo:u.tipo,puntos:u.puntos,cantidad:c}})};
  };
  for(const c of CHALLENGES){
    assert.match(c.id,/^[a-z0-9-]{1,40}$/);
    assert.ok(solo.LEVELS.includes(c.rival.nivel)&&["a","b","random"].includes(c.empieza)&&Number.isInteger(c.semilla));
    if(c.escenario)assert.ok(ctx.S.some(s=>s.nombre===c.escenario),c.escenario);
    for(const side of [c.rival,c.tu].filter(s=>s?.unidades)){
      const list=build(side.ejercito,side.unidades,c.puntos);
      if(c.id.startsWith("lf")){
        assert.equal(rules.total(list),1000);
        assert.deepEqual(rules.review(list).warnings,[]);
      }
      assert.ok(rules.total(list)<=c.puntos&&rules.total(list)>=c.puntos*.9,c.id+" "+rules.total(list));
      const review=rules.review(list);
      assert.deepEqual(review.missing,[],c.id);
      assert.ok(!review.warnings.some(w=>/máximo/.test(w)),c.id+" "+review.warnings);
    }
    if(c.tu&&!c.tu.unidades)assert.ok(data.ejercitos.some(a=>a.nombre===c.tu.ejercito));
  }
  // El primer desafío se despliega y la máquina juega un turno legal.
  const c=CHALLENGES[0];
  const board={w:180,h:120,nombre:"",pieces:[],fallen:[],rolls:[],turn:battle.firstTurn("b"),solo:{cpu:["b"],level:c.rival.nivel,seed:c.semilla,state:c.semilla,rounds:c.rondas,challenge:c.id}};
  board.pieces.push(...solo.settle(board,solo.place(board,solo.armyUnits(rules,build(c.rival.ejercito,c.rival.unidades,c.puntos)),"b",{})));
  board.pieces.push(...solo.settle(board,solo.place(board,solo.armyUnits(rules,solo.generateList(rules,"Imperio",c.puntos,1)),"a",{})));
  solo.playTurn(board,["b"],{level:c.rival.nivel});
  assert.equal(archive.read(JSON.parse(archive.write(board))).solo.challenge,c.id);
});

test("la partida acaba al cumplirse las rondas y la máquina no repite órdenes prohibidas",()=>{
  const levels={a:"veterano",b:"veterano"};
  const board=game(41,levels,undefined,{rounds:2});
  const played=[];
  while(!board.solo.over&&played.length<10){
    played.push(board.turn.round+board.turn.active);
    solo.playTurn(board,["a","b"],{level:"veterano"});
  }
  assert.deepEqual(played,["1a","1b","2a","2b"]);
  assert.ok(board.solo.over);
  // Ya terminada, otro turno no hace nada.
  const snapshot=JSON.stringify(board.pieces);
  solo.playTurn(board,["a","b"],{level:"veterano"});
  assert.equal(JSON.stringify(board.pieces),snapshot);
});

test("órdenes: la tropa que falla no vuelve a recibir orden y cada orden da movimiento completo",()=>{
  for(const seed of [51,52,53,54]){
    const levels={a:"veterano",b:"veterano"};
    const board=game(seed,levels,undefined,{rounds:3});
    for(let t=0;t<4&&!board.solo.over;t++){
      solo.playTurn(board,["a","b"],{level:"veterano"});
    }
    // turn.orders del turno en curso se reinicia al pasar; se revisa en uno nuevo.
    solo.playTurn(board,["a","b"],{level:"veterano",pass:false,phases:[0]});
    const orders=board.turn.orders||[];
    const failed=new Set();
    const count=new Map();
    for(const o of orders){
      for(const id of o.units){
        assert.ok(!failed.has(id),"orden tras fallo · semilla "+seed);
        count.set(id,(count.get(id)||0)+1);
        assert.ok(count.get(id)<=3);
      }
      if(!o.success)for(const id of o.units)failed.add(id);
    }
  }
});
test("retirada frontal desplazada y ataques por peana en dos frentes",()=>{
  const u={id:"a",kind:"unit",side:"a",tipo:"Infantería",rot:0,stands:2,x:72,y:52,front:4,formation:"line",label:"Tropa"};
  const e={...u,id:"b",side:"b",rot:180,x:77.4,y:50};
  const board={w:180,h:120,turn:battle.firstTurn(),pieces:[u,e]};
  assert.equal(solo.retreatPlan(board,u,e,1).pose.y,53);
  const other={...e,x:66,id:"d"};
  board.pieces.push(other);
  const groups=solo.attackGroups(board,u,{terror:new Set(["d"])});
  assert.equal(groups.get(e),3);
  assert.equal(groups.get(other),2);
  u.gear=[{magic:"sword-of-might"}];
  assert.equal([...solo.attackGroups(board,u,{}).values()].reduce((a,b)=>a+b),7);
});
test("la dispersión opcional conserva la tirada inicial al elegir",()=>{
  const u={kind:"unit",side:"a",x:60,y:40,rot:0,stands:3,front:4,formation:"line",tipo:"Infantería",label:"Tropa"};
  const board={w:180,h:120,turn:battle.firstTurn("b"),fallen:[],rolls:[],solo:{cpu:["b"],react:true,level:"veterano",state:4,seed:4},
    pieces:[{...u,id:"a"},{...u,id:"b",side:"b",x:100},{...u,id:"r",x:50,character:true,army:"dwarfs",label:"Herrero rúnico"},
      {...u,id:"w",side:"b",y:20,rot:180,character:true,tipo:"Hechicero",army:"empire",label:"Mago"}]};
  const run=answers=>{
    const copy=structuredClone(board);
    const result=solo.playTurn(copy,["b"],{phases:[1],pass:false,answers});
    return {copy,result};
  };
  assert.ok(run([]).result.question);
  const yes=run([true]),no=run([false]);
  assert.deepEqual(yes.copy.rolls.at(-1),no.copy.rolls.at(-1));
  assert.ok(yes.copy.rolls.some(r=>r.topic==="dispel"));
  assert.ok(!no.copy.rolls.some(r=>r.topic==="dispel"));
});
test("una reserva infiltrada de la máquina conserva una sola identidad aunque falle",()=>{
  const base={kind:"unit",side:"b",x:60,y:40,rot:180,stands:3,front:4,formation:"line",tipo:"Infantería",label:"Tropa",initial:3};
  const board={w:180,h:120,nombre:"Test",turn:battle.firstTurn("b"),fallen:[],rolls:[],solo:{cpu:["b"],level:"veterano",state:17,seed:17},
    pieces:[{...base,id:"a",side:"a",y:99},{...base,id:"b",status:"Confundida"},
      {...base,id:"g",x:30,character:true,tipo:"General",mando:"9",label:"General"}],
    reserves:[{...base,id:"r",army:"dwarfs",label:"Montaraces"}]};
  solo.playTurn(board,["b"],{phases:[0],pass:false});
  assert.ok(board.turn.orders.some(o=>o.units.includes("r")));
  const copy=archive.read(JSON.parse(archive.write(board)));
  assert.equal([...copy.pieces,...(copy.reserves||[])].filter(p=>p.id==="r").length,1);
  assert.equal(copy.pieces.some(p=>p.id==="r"),board.turn.orders[0].success);
});
test("Solo conserva el efecto de Marchitar entre fases y lo retira tras combatir",()=>{
  const base={kind:"unit",x:60,y:40,rot:0,stands:3,initial:3,front:4,formation:"line",tipo:"Infantería",label:"Tropa"};
  const board={w:180,h:120,nombre:"Test",turn:battle.firstTurn("b"),fallen:[],rolls:[],solo:{cpu:["b"],level:"veterano",state:4,seed:4},
    pieces:[{...base,id:"a",side:"a"},{...base,id:"b",side:"b",y:38,rot:180},
      {...base,id:"w",side:"b",x:76,y:40,rot:180,character:true,tipo:"Hechicero",army:"skaven",label:"Mago"}]};
  solo.playTurn(board,["b"],{phases:[1],pass:false});
  const copy=archive.read(JSON.parse(archive.write(board)));
  assert.deepEqual(copy.solo.effects?.weaken,["a"]);
  solo.playTurn(copy,["b"],{phases:[2],pass:false});
  assert.equal(copy.solo.effects,undefined);
});
test("las brigadas iniciales de la máquina respetan contacto, función, color y el límite de cuatro",()=>{
  const base={kind:"unit",x:0,y:20,rot:180,stands:3,initial:3,front:4,formation:"line",tipo:"Infantería",label:"Tropa"};
  const row=(side,n,y)=>Array.from({length:n},(_,i)=>({...base,side,id:side+i,x:15+i*12,y}));
  const board={w:180,h:120,nombre:"Test",players:4,turn:battle.firstTurn("b"),fallen:[],rolls:[],solo:{cpu:["b","c","d"],level:"general",state:4,seed:4},
    pieces:[...row("a",3,100),...row("b",5,20),...row("c",2,90),...row("d",2,15),
      {...base,side:"b",x:75,id:"mage",tipo:"Hechicero",character:true},{...base,side:"b",x:120,id:"alone"}]};
  assert.equal(solo.deployBrigades(board),4);
  assert.equal(solo.deployBrigades(board),0);
  assert.equal(battle.members(board,board.pieces[3]).length,3);
  assert.equal(battle.members(board,board.pieces[7]).length,2);
  assert.ok(board.pieces.filter(p=>p.side==="a"||p.id==="mage"||p.id==="alone").every(p=>!p.brigade));
  const copy=archive.read(JSON.parse(archive.write(board)));
  for(const p of copy.pieces.filter(p=>p.brigade)){
    const group=battle.members(copy,p);
    assert.ok(group.length>=2&&group.length<=4&&group.every(q=>q.side===p.side)&&battle.inContact(geo,group));
  }
});

test("Solo conserva el motivo de la orden sin cambiar la partida al pedir el desglose",()=>{
  const a=game(1000,{a:"general",b:"veterano"}),b=structuredClone(a),steps=[];
  solo.playTurn(a,["a","b"],{level:"general",phases:[0],pass:false,steps});
  solo.playTurn(b,["a","b"],{level:"general",phases:[0],pass:false});
  assert.deepEqual(a,b);
  const explained=steps.find(s=>!s.phase&&s.board.solo.log.at(-1)?.why?.chance!==undefined);
  assert.ok(explained);
  const saved=archive.read(JSON.parse(archive.write(a)));
  assert.deepEqual(saved.solo.log,a.solo.log);
});
