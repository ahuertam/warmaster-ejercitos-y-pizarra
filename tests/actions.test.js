const test=require("node:test");
const assert=require("node:assert/strict");
const battle=require("../js/battle");
const actions=require("../js/actions")(battle,require("../js/geometry"));
const archive=require("../js/archive")(require("../data/armies.json"));
test("dos copias reproducen la misma secuencia sin adelantos ni repeticiones",()=>{
  const a={w:180,h:120,nombre:"Sesión",id:null,pieces:[10,22].map((x,i)=>({
    id:"p"+i,kind:"unit",x,y:40,rot:0,formation:"line",label:"Unidad",side:"a",brigade:"g"
  })),fallen:[],rolls:[],turn:battle.firstTurn()};
  const b=archive.read(JSON.parse(archive.write(a)));
  const before=structuredClone(a);
  const data={id:"p0",dx:7,dy:3};
  assert.equal(actions.preview(a,data)[1].x,29);
  assert.deepEqual(a,before);
  for(const [type,params] of [["move",data],["bonus",{side:"b",value:25}],["note",{text:"Lluvia",until:"turn"}],["phase",{phase:2}],["pass"]]){
    const op=actions.event(a,type,params);
    assert.equal(actions.apply(b,{...op,sequence:op.sequence+1}),false);
    assert.ok(actions.apply(a,op));
    assert.ok(actions.apply(b,JSON.parse(JSON.stringify(op))));
    assert.equal(actions.apply(b,op),false);
    assert.equal(archive.write(a),archive.write(b));
  }
  assert.equal(b.pieces[1].x,29);
  assert.equal(b.turn.active,"b");
});
