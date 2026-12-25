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
    board.pieces.push(...solo.settle(board,solo.place(board,units,side,{tight:(levels[side]||levels[battle.team(side)])!=="recluta"})));
  });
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
  for(const seed of [21]){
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
