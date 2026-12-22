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
