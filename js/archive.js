"use strict";

// Esquema portable de partida. Tanto la exportación como la importación pasan por el mismo lector.
function createArchive(data) {
  const format="warmaster-battle",version=1,maxBytes=2000000;
  const armies=new Set(data.ejercitos.map(a=>a.slug));
  function check(condition) {
    if(!condition)throw new Error("Datos de partida incompatibles.");
  }
  function text(value,max=160) {
    check(typeof value==="string" && value.length<=max);
    return value;
  }
  function number(value,min,max) {
    check(Number.isFinite(value)&&value>=min&&value<=max);
    return value;
  }
  function integer(value,min=0,max=99999) {
    check(Number.isSafeInteger(value));
    return number(value,min,max);
  }
  function one(value,choices) {
    check(choices.includes(value));
    return value;
  }
  function list(value,max,read) {
    check(Array.isArray(value)&&value.length<=max);
    return value.map(item=>read(item));
  }
  const bool=value=>one(value,[true,false]);
  const side=value=>one(value,["a","b"]);
  function id(value) {
    check(/^[A-Za-z0-9_-]{1,80}$/.test(text(value)));
    return value;
  }
  function piece(p) {
    const out={
      id:id(p.id),kind:one(p.kind,["unit","terrain","marker","ruler"]),label:text(p.label),
      side:one(p.side,["a","b","n"]),x:number(p.x,0,360),y:number(p.y,0,240),rot:number(p.rot,-360,360),
      hits:integer(p.hits??0),status:text(p.status??""),formation:"line"
    };
    if(out.kind==="unit"){
      out.formation=one(p.formation,["line","column","single"]);
      out.front=one(p.front??4,[2,4]);
      out.stands=integer(p.stands??3,1,4);
      out.initial=integer(p.initial??out.stands,out.stands,4);
      out.character=bool(p.character??false);
      if(p.brigade!==undefined){
        check(!out.character&&out.side!=="n");
        out.brigade=id(p.brigade);
      }
      out.tipo=text(p.tipo??"");
      if(out.character)one(out.tipo,["General","Héroe","Hechicero"]);
      out.mando=text(p.mando??"–",4);
      check(/^(–|[1-9]|1[012])$/.test(out.mando));
      out.points=integer(p.points??0);
      out.extras=integer(p.extras??0);
      out.pace=integer(p.pace??20,1,200);
      if(p.army){check(armies.has(p.army));out.army=p.army}
    }
    if(out.kind==="terrain"){
      out.terrain=text(p.terrain);
      out.w=number(p.w,4,80);out.h=number(p.h,3,60);
      out.shape=one(p.shape,["blob","ellipse","rect"]);
      out.color=p.color==null?null:text(p.color);
      check(out.color===null||/^#[a-f0-9]{6}$/i.test(out.color));
      if(p.blob)out.blob=list(p.blob,32,r=>number(r,0,1));
      if(out.shape==="blob")check(out.blob?.length>=5);
    }
    if(out.kind==="ruler")out.length=one(p.length,[1,5,10,15,20,30]);
    if(out.kind==="marker")out.token=one(p.token,["Carga","Herida","Confusión","Desorden","Huida","Combate","Objetivo"]);
    return out;
  }

  function table(raw) {
    const w=integer(raw.w,90,360),h=integer(raw.h,75,240);
    const pieces=list(raw.pieces,1000,piece),fallen=list(raw.fallen,1000,piece);
    check(fallen.every(p=>p.kind==="unit"&&p.side!=="n"));
    check(pieces.every(p=>p.x<=w&&p.y<=h));
    const ids=[...pieces,...fallen].map(p=>p.id);
    check(ids.length===new Set(ids).size);
    const groups=new Map();
    for(const p of pieces){
      if(!p.brigade)continue;
      if(!groups.has(p.brigade))groups.set(p.brigade,[]);
      groups.get(p.brigade).push(p);
    }
    for(const group of groups.values()){
      check(group.length>=2&&group.length<=4&&group.every(p=>p.side===group[0].side));
    }
    check(!fallen.some(p=>p.brigade));
    const result={w,h,pieces,fallen};
    if(raw.sceneName!==undefined)result.sceneName=text(raw.sceneName);
    if(raw.sceneNotes!==undefined)result.sceneNotes=text(raw.sceneNotes,400);
    return result;
  }
  function turn(t) {
    const starter=side(t.starter),passed=integer(t.passed);
    const active=passed%2===0?starter:starter==="a"?"b":"a";
    const round=1+Math.floor(passed/2);
    check(t.active===active&&t.round===round);
    const orders=list(t.orders,1000,o=>{
      const units=list(o.units,4,id);
      check(units.length>0&&units.length===new Set(units).size);
      return {units,leader:id(o.leader),side:side(o.side),general:bool(o.general),success:bool(o.success)};
    });
    const state={starter,active,passed,round,phase:integer(t.phase,0,2),orders};
    if(t.start!==undefined){
      state.start=list(t.start,1000,p=>({
        kind:"unit",id:id(p.id),x:number(p.x,0,360),y:number(p.y,0,240),rot:number(p.rot,-360,360),
        side:side(p.side),formation:one(p.formation,["line","column","single"]),
        front:one(p.front??4,[2,4]),stands:integer(p.stands??3,1,4)
      }));
      check(new Set(state.start.map(p=>p.id)).size===state.start.length);
    }
    return state;
  }
  function roll(d) {
    const dados=list(d.dados,100,n=>integer(n,1,6));
    check(dados.length);
    const info={dados,cuando:text(d.cuando),context:text(d.context??"")};
    if(d.order===true){
      check(dados.length===2 && d.sum===dados[0]+dados[1]);
      return {...info,order:true,actor:text(d.actor),note:text(d.note,1800),sum:d.sum,
        result:text(d.result),objetivo:integer(d.objetivo,-2000,24),success:bool(d.success)};
    }
    const objetivo=integer(d.objetivo,2,6);
    return {...info,objetivo,exitos:dados.filter(n=>n>=objetivo).length};
  }
  function read(file) {
    check(file.format===format&&file.version===version);
    const raw=file.board;
    const board={...table(raw),nombre:text(raw.nombre),id:null,
      turn:turn(raw.turn),rolls:list(raw.rolls,50,roll)};
    board.terrainLocked=bool(raw.terrainLocked??false);
    if(raw.checkpoint)board.checkpoint=table(raw.checkpoint);
    return board;
  }
  function write(board) {
    return JSON.stringify({format,version,board:read({format,version,board})});
  }
  function readScene(file) {
    check(file.format==="warmaster-scenario"&&file.version===1);
    const {w,h,pieces}=table({w:file.w,h:file.h,pieces:file.pieces,fallen:[]});
    check(pieces.every(p=>p.kind==="terrain"));
    return {format:file.format,version:1,nombre:text(file.nombre),notes:text(file.notes??"",400),w,h,pieces};
  }
  function scenario(board,nombre,notes="") {
    const pieces=board.pieces.filter(p=>p.kind==="terrain").map((p,i)=>({
      id:"t"+i,kind:"terrain",side:"n",label:p.terrain,terrain:p.terrain,
      x:p.x,y:p.y,w:p.w,h:p.h,rot:p.rot,shape:p.shape,color:p.color,blob:p.blob
    }));
    return readScene({format:"warmaster-scenario",version:1,nombre,notes,w:board.w,h:board.h,pieces});
  }
  return {read,write,maxBytes,scenario,readScene};
}
if(typeof module!=="undefined")module.exports=createArchive;
