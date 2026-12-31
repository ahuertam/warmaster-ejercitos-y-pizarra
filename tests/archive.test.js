const test=require("node:test");
const assert=require("node:assert/strict");
const archive=require("../js/archive")(require("../data/armies.json"));
const battle=require("../js/battle");
const common={x:10,y:15,rot:45,formation:"line",side:"a",label:"Pieza"};
const unit={...common,id:"a1",kind:"unit",army:"empire",points:45,initial:3,stands:1};
const table={w:180,h:120,fallen:[{...unit,id:"a2"}],pieces:[
  unit,{...common,id:"t",kind:"terrain",terrain:"Bosque",shape:"blob",blob:[.7,.8,.9,1,.76],w:12,h:6},
  {...common,id:"b1",kind:"marker",token:"Carga"},
  {...common,id:"b2",kind:"ruler",length:30}
]};
const board={...table,id:"original",nombre:"Prueba",turn:battle.nextTurn(battle.firstTurn()),checkpoint:table,
  rolls:[{dados:[2,4,6],objetivo:4,cuando:"14:30"}]};
const file=()=>JSON.parse(archive.write(board));

test("guarda una copia portable con mesa, bajas, terreno, turno y tiradas",()=>{
  const copy=archive.read(file());
  assert.equal(copy.id,null);
  assert.equal(copy.rolls[0].exitos,2);
  assert.deepEqual(copy.turn,board.turn);
  assert.deepEqual(copy.pieces[1].blob,table.pieces[1].blob);
  assert.equal(copy.fallen[0].points,45);
  assert.equal(copy.checkpoint.pieces[3].length,30);
  assert.equal(archive.write(copy),archive.write(board));
});
test("el lector rechaza archivos ajenos, distancias, identificadores y tiradas incoherentes",()=>{
  assert.throws(()=>archive.read({ejercito:"Imperio",unidades:[]}));
  for(const alter of [
    f=>f.version=2,
    f=>f.board.pieces.push(unit),
    f=>f.board.pieces[0].front=0,
    f=>f.board.pieces[1].blob=[0],
    f=>f.board.pieces[2].token="otro",
    f=>f.board.pieces[3].length=-5,
    f=>f.board.rolls[0].dados=[7],
    f=>f.board.turn.round=9,
    f=>f.board.checkpoint.w=1200
  ]){
    const value=file();
    alter(value);
    assert.throws(()=>archive.read(value));
  }
});

test("guarda bloqueo, brigada y referencia inicial sin admitir grupos inválidos",()=>{
  const f=file();
  f.board.terrainLocked=true;
  f.board.pieces[0].brigade="b";
  assert.throws(()=>archive.read(f));
  f.board.pieces.push({...unit,id:"a3",brigade:"b"});
  f.board.turn.start=battle.orderStart(f.board);
  const copy=archive.read(f);
  assert.equal(copy.terrainLocked,true);
  assert.equal(copy.turn.start.length,2);
  assert.equal(battle.members(copy,copy.pieces[0]).length,2);
  f.board.pieces.at(-1).side="b";
  assert.throws(()=>archive.read(f));
  f.board.pieces.at(-1).side="a";
  for(let i=0;i<3;i++)f.board.pieces.push({...unit,id:"add"+i,brigade:"b"});
  assert.throws(()=>archive.read(f));
});

test("una maniobra y un doble seis se conservan al recuperar la partida",()=>{
  const f=file();
  Object.assign(f.board.pieces[0],{maneuver:"evade",fortified:true});
  f.board.turn.orders.push({units:["a1"],leader:"general",side:"a",general:true,success:false,doubleSix:true});
  const saved=archive.read(JSON.parse(archive.write(f.board)));
  assert.equal(saved.pieces[0].maneuver,"evade");
  assert.equal(saved.turn.orders[0].doubleSix,true);
  f.board.turn.orders[0].success=true;
  assert.throws(()=>archive.read(f));
});

test("los escenarios exportan solo terreno y permiten dimensiones personalizadas",()=>{
  const game={...board,w:275,h:150,terrainLocked:true,showGrid:false};
  const scene=archive.scenario(game,"El bosque");
  assert.deepEqual(scene.pieces.map(p=>p.kind),["terrain"]);
  assert.equal(scene.pieces[0].id,"t0");
  assert.equal(scene.turn,undefined);
  assert.equal(scene.rolls,undefined);
  assert.equal(scene.terrainLocked,undefined);
  assert.equal(scene.showGrid,false);
  assert.equal(archive.read(JSON.parse(archive.write(game))).showGrid,false);
  assert.equal(archive.readScene({...scene,showGrid:undefined}).showGrid,true);
  assert.throws(()=>archive.readScene({...scene,showGrid:"false"}));
  assert.deepEqual(archive.readScene(JSON.parse(JSON.stringify(scene))),scene);
  assert.equal(archive.read(JSON.parse(archive.write(game))).w,275);
  for(const change of [{w:361},{h:0},{w:88},{h:90.2},{version:2},{pieces:[unit]},{pieces:[{...scene.pieces[0],x:276}]}]){
    assert.throws(()=>archive.readScene({...scene,...change}));
  }
  assert.throws(()=>archive.readScene(file()));
  assert.throws(()=>archive.read(scene));
});

test("el diseño alternativo solo se admite en elementos compatibles y se conserva al exportar",()=>{
  const geo=require("../js/geometry");
  for(const terrain of Object.keys(geo.sceneryVariants)){
    const p={...table.pieces[1],terrain,sceneryAlt:true};
    const scene=archive.scenario({...table,pieces:[p]},"Prueba");
    assert.equal(archive.readScene(scene).pieces[0].sceneryAlt,true);
    for(const patch of [{sceneryAlt:"false"},{terrain:"Muro"},{terrain:"__proto__"}]){
      assert.throws(()=>archive.readScene({...scene,pieces:[{...scene.pieces[0],...patch}]}));
    }
  }
  const siege=structuredClone(require("../escenarios/as02-atalaya.json"));
  siege.pieces.find(p=>p.section).sceneryAlt=true;
  assert.throws(()=>archive.readScene(siege));
});

test("los 29 escenarios incluidos se pueden importar, caben en la mesa y están traducidos",()=>{
  const geometry=require("../js/geometry");
  const names=require("node:fs").readdirSync(require("node:path").join(__dirname,"../escenarios")).map(f=>f.replace(/\.json$/,""));
  assert.equal(names.length,29);
  const i18n=require("node:fs").readFileSync(require("node:path").join(__dirname,"../js/i18n.js"),"utf8");
  for(const name of names){
    const raw=require("../escenarios/"+name+".json");
    assert.ok(i18n.includes(JSON.stringify(raw.nombre)+":"),"falta la traducción de "+raw.nombre);
    for(const p of raw.pieces)assert.ok(Object.hasOwn(geometry.TERRAIN,p.terrain),p.terrain);
  }
  for(const name of names){
    const scene=archive.readScene(require("../escenarios/"+name+".json"));
    assert.ok(scene.pieces.length>=8);
    if(/^(wm|as|lf)/.test(name)){
      assert.equal(scene.sceneRef,name.slice(0,4).toUpperCase());
      const {notes,nombre,...terrain}=scene;
      const game={...board,...terrain,sceneName:nombre,sceneNotes:notes,fallen:[]};
      const saved=archive.read(JSON.parse(archive.write(game)));
      assert.equal(saved.sceneRef,scene.sceneRef);
      assert.deepEqual(archive.scenario(saved,saved.sceneName,saved.sceneNotes),scene);
      assert.throws(()=>archive.readScene({...scene,sceneRef:"desconocido"}));
    }
    for(const p of scene.pieces){
      const copy=structuredClone(p);
      geometry.constrain(copy,scene);
      assert.deepEqual(copy,p);
    }
  }
});

test("una vista previa inválida no puede recolocar ni recortar una torre",()=>{
  const scene=structuredClone(require("../escenarios/ciudadela.json"));
  const tower=scene.pieces[0];
  tower.x=0;
  assert.throws(()=>archive.readScene(scene));
  Object.assign(tower,{x:45,y:37.5,w:80,h:60,rot:45});
  assert.throws(()=>archive.readScene({...scene,w:90,h:75,pieces:[tower]}));
  const game=file();
  game.board.pieces[1].y=0;
  assert.throws(()=>archive.read(game));
});

test("las posiciones de peanas se validan en mesa y al inicio de las órdenes",()=>{
  const f=file();
  Object.assign(f.board.pieces[0],{formation:"custom",stands:3,layout:[0,1,4]});
  f.board.turn.start=battle.orderStart(f.board);
  assert.deepEqual(archive.read(f).turn.start[0].layout,[0,1,4]);
  f.board.turn.start[0].layout=[0,5,6];
  assert.throws(()=>archive.read(f));
  f.board.turn.start=[];
  f.board.pieces[0].layout=[0,1,1];
  assert.throws(()=>archive.read(f));
});

test("los efectos, objetivos y el terreno infranqueable sobreviven al intercambio",()=>{
  const f=file();
  f.board.notes=[battle.note(f.board.turn,"Niebla","next")];
  f.board.pieces[1].impassable=true;
  Object.assign(f.board.pieces[2],{token:"Objetivo",reward:20,side:"a"});
  const copy=archive.read(JSON.parse(archive.write(f.board)));
  assert.equal(battle.objectives(copy,"a"),20);
  assert.deepEqual(copy.notes,f.board.notes);
  assert.equal(archive.scenario(copy,"Río").pieces[0].impassable,true);
  f.board.notes[0].due=-1;
  assert.throws(()=>archive.read(f));
  f.board.notes=[];
  f.board.pieces[2].reward=0.25;
  assert.throws(()=>archive.read(f));
});

test("trazado continuo, color y paisaje sobreviven a los dos archivos y se validan",()=>{
  const geometry=require("../js/geometry");
  const path=geometry.trace([{x:3,y:3},{x:175,y:3},{x:175,y:110}],6);
  const road={...common,id:"road",kind:"terrain",side:"n",terrain:"Carretera",...path};
  const source={...board,pieces:[road],landscape:"volcan",groundColor:"#552244"};
  const scene=archive.scenario(source,"Calzada");
  const copy=archive.read(JSON.parse(archive.write(source)));
  for(const game of [scene,copy]){
    assert.equal(game.groundColor,source.groundColor);
    assert.equal(game.landscape,source.landscape);
    assert.deepEqual(game.pieces[0].path,path.path);
    assert.equal(game.pieces[0].w,178);
  }
  assert.equal(geometry.overlap({...unit,x:60,y:40},road),false);
  assert.equal(geometry.overlap({...unit,x:60,y:4},road),true);
  assert.equal(geometry.crosses({x:60,y:75},{x:120,y:25},road),false);
  assert.equal(geometry.crosses({x:60,y:75},{x:180,y:75},road),true);
  for(const change of [{path:[]},{path:[...path.path,{x:999,y:0}]},{breadth:20},{path:Array(121).fill(path.path[0])},
    {path:[path.path[0],...path.path]},{x:0},{terrain:"Casa"}]){
    assert.throws(()=>archive.readScene({...scene,pieces:[{...road,...change}]}));
  }
  assert.throws(()=>archive.readScene({...scene,groundColor:"red"}));
  assert.throws(()=>archive.readScene({...scene,landscape:"desconocido"}));
});

test("conserva posición defendida, ataques variables y retroceso",()=>{
  const board={nombre:"Prueba",w:180,h:120,fallen:[],turn:{starter:"a",active:"a",round:1,phase:0,orders:[],passed:0},
    pieces:[{kind:"unit",id:"u1",label:"A",side:"a",x:20,y:20,rot:0,formation:"line",status:"",hits:0,defended:true}],
    rolls:[{cuando:"10:00",dados:[3,4],objetivo:6,drive:{unit:"u1",actor:"A",ignored:1,full:20}},
      {cuando:"09:59",dados:[4,4,5],objetivo:4,shot:{source:"u1",target:"u1",from:"A",to:"A",range:30,distance:10,armour:0,save:false,variable:"D6",attacks:[3]}}]};
  const read=archive.read({format:"warmaster-battle",version:1,board});
  assert.equal(read.pieces[0].defended,true);
  assert.deepEqual(read.rolls[0].drive,board.rolls[0].drive);
  assert.deepEqual(read.rolls[1].shot.attacks,[3]);
  assert.throws(()=>archive.read({format:"warmaster-battle",version:1,board:{...board,rolls:[{...board.rolls[0],drive:{...board.rolls[0].drive,ignored:3}}]}}));
});

test("la partida guarda jugadores aliados y su número; dos jugadores no añaden campo",()=>{
  const game=file();
  assert.equal(archive.read(game).players,undefined);
  game.board.players=4;game.board.pieces[0].side="d";
  const read=archive.read(game);
  assert.equal(read.players,4);assert.equal(read.pieces[0].side,"d");
  const many=file();many.board.players=5;
  assert.throws(()=>archive.read(many));
  const bad=file();bad.board.pieces[0].side="e";
  assert.throws(()=>archive.read(bad));
});

test("Asedios · terreno a escala sin ampliar los permisos de importación de otras piezas",()=>{
  const geo=require("../js/geometry");
  for(const type of Object.keys(geo.sections)){
    const p={...common,id:"fort",kind:"terrain",side:"n",...geo.section(type)};
    const scene=archive.scenario({...table,pieces:[p]},"Prueba");
    assert.equal(scene.pieces[0].section,type);
    assert.deepEqual(geo.dims(scene.pieces[0]),[4,p.h]);
    for(const delta of [{w:5},{h:6},{shape:"ellipse"},{section:"unknown"},{terrain:"Bosque"}])
      assert.throws(()=>archive.readScene({...scene,pieces:[{...p,...delta}]}));
    if(p.h<3)assert.throws(()=>archive.readScene({...scene,pieces:[{...p,section:undefined}]}));
  }
});
