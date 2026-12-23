const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const rules=require("../js/rules")(data);
const g=require("../js/geometry");
const list=(objetivo,ejercito="Imperio")=>rules.read({ejercito,objetivo,unidades:[]});
const profile=(l,en)=>rules.catalog(l,true).find(u=>u.en===en);
const add=(l,en,cantidad)=>l.unidades.push({...profile(l,en),cantidad});

test("el catálogo local coincide con el JSON y las alianzas son coherentes",()=>{
  const context={window:{}};
  require("node:vm").runInNewContext(require("node:fs").readFileSync(require.resolve("../js/data.js"),"utf8"),context);
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.WARMASTER_DATA)),data);
  assert.equal(data.ejercitos.length,25);
  assert.equal(data.renombre.length,24);
  assert.equal(data.ejercitos.flatMap(a=>a.unidades).length,369);
  for(const a of data.ejercitos){
    const l=list(2000,a.nombre);
    assert.equal(a.unidades.filter(u=>u.tipo==="General").length,1);
    const all=rules.catalog(l,true);
    assert.equal(new Set(all.map(u=>u.nombre)).size,all.length);
    assert.ok(all.every(u=>Number.isSafeInteger(u.puntos)&&(u.puntos>0||u.en==="Fenbeast"&&u.puntos===0)));
    const {missing}=rules.review(l);
    for(const {unit,amount} of missing)add(l,unit.en,amount);
    assert.deepEqual(rules.review(l),{missing:[],warnings:[]});
  }
});
test("hechizos, antimagia y alcance frente a área de efecto",()=>{
  for(const a of data.ejercitos){
    assert.equal(a.hechizos.length,["nippon","dwarfs"].includes(a.slug)?2:4);
    for(const s of a.hechizos){
      assert.ok(s.nombre&&s.id&&s.tirada);
      if(s.forma==="Rayo")assert.equal(s.alcance,30);
      if(s.forma==="Área")assert.ok(s.alcance>0);
    }
  }
  assert.equal(data.ejercitos[0].hechizos[0].forma,"Rayo");
  assert.equal(data.ejercitos.find(a=>a.slug==="wood-elves").hechizos[3].alcance,60);
});
test("límites por millar, mínimos bajo 1000 y límites absolutos",()=>{
  const l=list(2000);
  assert.deepEqual(rules.limits(profile(l,"General"),3000),[1,1]);
  assert.deepEqual(rules.limits(profile(l,"War Altar"),3000),[0,1]);
  assert.deepEqual(rules.limits(profile(l,"Halberdiers"),2250),[4,0]);
  assert.deepEqual(rules.limits(profile(l,"Handgunners"),1500),[0,3]);
  assert.deepEqual(rules.limits(profile(l,"Handgunners"),750),[0,3]);
  assert.equal(rules.review(list(750)).missing.length,1);
  add(l,"Handgunners",3);
  assert.equal(rules.review(l).missing.find(x=>x.unit.en==="Crossbowmen").amount,2);
  add(l,"General",2);
  assert.match(rules.review(l).warnings.join(" "),/General/);
  assert.equal(rules.total(l),445);
});
test("importar conserva valores antiguos y rechaza cantidades incoherentes",()=>{
  const l=list(0);
  add(l,"General",1);
  l.unidades[0].puntos=110;
  assert.equal(rules.read(l).objetivo,0);
  assert.equal(rules.total(rules.read(l)),110);
  assert.equal(rules.review(l).warnings.length,1);
  for(const value of [-1,0,1.1,501,Infinity,"3",null]) {
    l.unidades[0].cantidad=value;
    assert.throws(()=>rules.read(l));
  }
  assert.throws(()=>rules.read({...l,ejercito:"No existe",unidades:[]}));
});
const unit=(x,y,rot=0)=>({kind:"unit",x,y,rot});
test("frentes, columnas y zonas por superficie a ambos lados de la diagonal",()=>{
  const target={x:0,y:0,w:4,h:2,rot:0};
  assert.deepEqual(g.dims({...unit(0,0),front:2}),[6,4]);
  assert.deepEqual(g.dims({...unit(0,0),front:2,formation:"column"}),[2,12]);
  assert.deepEqual(g.dims({...unit(0,0),character:true}),[2.5,2.5]);
  assert.equal(g.sector(unit(0,-12),target).name,"Frente");
  assert.equal(g.sector(unit(0,12),target).name,"Retaguardia");
  assert.equal(g.sector(unit(11,-10),target).tie,"Flanco derecho");
  assert.equal(g.sector(unit(10.9,-10),target).name,"Frente");
  assert.equal(g.sector(unit(11.1,-10),target).name,"Flanco derecho");
  assert.equal(g.sector(unit(-10,0),{...target,rot:90}).name,"Retaguardia");
});
test("carga frontal exacta, visibilidad, giro y obstáculos",()=>{
  const a=unit(20,40),b=unit(20,18,180),c=unit(20,30);
  const x=g.charge(a,b,[]);
  assert.equal(x.travel,20);assert.equal(x.gap,20);assert.equal(x.visible,true);
  assert.equal(g.charge(a,b,[c]).visible,false);
  assert.equal(g.charge(a,b,[{...c,character:true}]).visible,true);
  assert.equal(g.charge({...a,rot:180},b,[]).visible,false);
  assert.equal(g.charge({...a,rot:180},b,[],true).visible,true);
  const rotated=g.charge({...a,formation:"single",rot:20},b,[]);
  assert.ok(rotated.travel>20);
  assert.ok(rotated.gap<20);
  assert.equal(g.charge(a,b,[],false,2).b.i,2);
});
test("Cargar conserva el punto de contacto, la orientación y el alcance de toda la unidad",()=>{
  const plan=(a,b,pace=20,manual=-1,extra=[])=>g.chargePlan({w:180,h:120,pieces:[a,b,...extra]},a,b,pace,manual);
  const a=unit(20,40),b=unit(20,18,180);
  for(const p of [a,{...a,formation:"column"},{...a,formation:"custom",layout:[0,1,4]}]){
    const q=plan(p,b,25,2);
    assert.equal(q.reason,"");
    const end={...p,...q.pose};
    assert.equal(end.formation,"line");
    assert.ok(g.distance(q.paths.find(path=>path.from.i===q.a.i).to,q.dest)<1e-7);
    assert.equal(q.b.i,2);
    assert.ok(g.separation(end,b)<1e-7&&!g.overlap(end,b));
    assert.match(plan(end,b).reason,/contacto/);
  }
  const turned=plan({...a,rot:20},b);
  assert.ok(turned.travel<20&&turned.longest>22);
  assert.match(turned.reason,/alcance/);
  const edge=plan(unit(6,40),{...unit(5,18,180),stands:1},30);
  assert.equal(edge.reason,"");assert.ok(edge.pose.x>=6);
  assert.match(plan(a,b,20,-1,[{...unit(25,20),stands:1}]).reason,/interfiere/);
  assert.match(plan(a,b,20,-1,[{kind:"terrain",x:20,y:30,w:4,h:3,rot:0}]).reason,/terreno/);
  assert.match(plan(a,b,20,-1,[unit(20,30)]).reason,/visión/);
  assert.equal(plan(a,b,20,-1,[{...unit(20,30),character:true}]).reason,"");
});
test("iniciativa a 20 cm, empate, nueva visual, giro de 360° y evasión a 5 cm",()=>{
  const a={...unit(30,40),stands:1,side:"a"};
  const b={...unit(28,18,180),stands:1,side:"b"},c={...b,x:32};
  const board={w:180,h:120,pieces:[a,b,c]};
  assert.deepEqual(g.initiativeTargets(board,a),[b,c]);
  b.y-=.01;
  assert.deepEqual(g.initiativeTargets(board,a),[c]);
  const back={...c,x:30,y:49};
  board.pieces.push(back);
  assert.deepEqual(g.initiativeTargets(board,a),[c]);
  assert.deepEqual(g.initiativeTargets(board,a,true),[back]);
  back.fortified=true;back.tipo="Infantería";
  assert.deepEqual(g.initiativeTargets(board,a,true,true),[c]);
  assert.match(g.chargePlan(board,a,back,20).reason,/frontal/);
  assert.match(g.evadePlan(board,a,c,4).reason,/5 cm/);
  const ok=g.evadePlan(board,a,c,2);
  assert.equal(ok.reason,"");assert.deepEqual(ok.pose,{x:30,y:42,rot:0});
  board.pieces.push({...a,y:30,stands:3});
  assert.deepEqual(g.initiativeTargets(board,a),[]);
});
test("rayos y distancias a contornos y personajes",()=>{
  const p=unit(10,10);
  assert.equal(g.pointDistance({x:10,y:15},g.contour(p)),4);
  assert.equal(g.pointDistance({x:10,y:15},g.contour({...p,character:true})),3.75);
  assert.equal(g.crosses({x:0,y:10},{x:30,y:10},p),true);
  assert.equal(g.crosses({x:0,y:10},{x:3,y:10},p),false);
  assert.equal(g.crosses({x:0,y:11.5},{x:30,y:11.5},{...p,character:true}),false);
  const piece=unit(-10,120,45);
  g.constrain(piece,{w:120,h:90});
  assert.ok(g.corners(piece).every(v=>v.x>=-1e-8&&v.y<=90+1e-8));
});
test("las reglas mantienen su longitud y las fichas no tapan la visión",()=>{
  for(const length of [1,5,10,15,20,30]){
    const p={kind:"ruler",length,x:20,y:30,rot:57};
    const [a,b]=g.corners(p);
    assert.ok(Math.abs(g.distance(a,b)-length)<1e-8);
    assert.equal(g.charge(unit(20,40),unit(20,18,180),[p,{kind:"marker",x:20,y:27}]).visible,true);
  }
});

test("una montura incluida y un objeto personalizado siguen a una copia concreta",()=>{
  const l=list(2000);
  add(l,"Hero",2);add(l,"Griffon",1);add(l,"Halberdiers",1);
  const target={unit:"Héroe",copy:2};
  l.equipment=[{...target,upgrade:"Grifo"},{...target,item:"Anillo",points:15}];
  const roster=rules.roster(rules.read(l));
  assert.equal(roster.pending,0);
  assert.equal(rules.total(l),160+80+45+15);
  assert.equal(roster.units[0].gear.length,0);
  assert.equal(roster.units[1].gear.length,2);
  for(const entry of [{...target,upgrade:"Grifo"},{...target,copy:3,item:"X",points:10},
    {...target,item:"X",points:-1},{...target,unit:"Alabarderos",copy:1,upgrade:"Grifo"}]){
    assert.throws(()=>rules.read({...l,equipment:[...l.equipment,entry]}));
  }
  assert.throws(()=>rules.read({...l,equipment:[{unit:"Alabarderos",copy:1,upgrade:"Grifo"}]}));
});

test("una formación en L mantiene libre el hueco para medir, atravesar y contactar",()=>{
  const p={...unit(20,20),stands:3,formation:"custom",layout:[0,1,4]};
  assert.ok(g.validLayout(p.layout,3));
  assert.equal(g.validLayout([0,5,6],3),false);
  assert.equal(g.validLayout([0,1,1],3),false);
  assert.equal(g.validLayout([3,4],2),false);
  const gap={...unit(22,21),stands:1};
  assert.equal(g.edgeDistance(gap,p),1);
  assert.equal(g.overlap(gap,p),false);
  assert.equal(g.separation(p,gap),0);
  assert.equal(g.crosses(gap,{x:25,y:21},p),false);
  assert.equal(g.crosses(gap,{x:17,y:21},p),true);
  assert.deepEqual(g.travel(p,{...p,y:30}).map(t=>t.cm),[10,10,10]);
  assert.equal(g.parts({...p,rot:45}).length,3);
});
