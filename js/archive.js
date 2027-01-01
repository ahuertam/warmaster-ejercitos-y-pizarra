"use strict";

// Esquema portable de partida. Tanto la exportación como la importación pasan por el mismo lector.
function createArchive(data) {
  const geo=typeof module==="undefined"?geometry:require("./geometry");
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
  // Posición de cada peana en la unidad (cm) y giro relativo (grados).
  function poses(value,n){
    const out=list(value,4,q=>({x:number(q?.x,-20,20),y:number(q?.y,-20,20),r:number(q?.r,-360,360)}));
    check(out.length===n);
    return out;
  }
  const MAGIC_IDS=(typeof module==="undefined"?MAGIC:require("./items")).list.map(i=>i.id);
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
  // Jugadores: Azul y Rojo, con sus aliados Verde (c) y Morado (d).
  const player=value=>one(value,["a","b","c","d"]);
  function id(value) {
    check(/^[A-Za-z0-9_-]{1,80}$/.test(text(value)));
    return value;
  }
  function piece(p) {
    const out={
      id:id(p.id),kind:one(p.kind,["unit","terrain","marker","ruler"]),label:text(p.label),
      side:one(p.side,["a","b","c","d","n"]),x:number(p.x,0,360),y:number(p.y,0,240),rot:number(p.rot,-360,360),
      ...(p.blunders?{blunders:integer(p.blunders,1,99)}:{}),...(p.confused?{confused:bool(p.confused)}:{}),
      hits:integer(p.hits??0),status:text(p.status??""),formation:"line"
    };
    if(out.kind==="unit"){
      if(p.killedBy!==undefined){out.killedBy=player(p.killedBy);check(!geo.allied(out.killedBy,out.side))}
      if(p.pursuit)out.pursuit={target:id(p.pursuit.target),cm:integer(p.pursuit.cm,1,9999)};
      out.formation=one(p.formation,["line","column","single","custom","posed"]);
      out.front=one(p.front??4,[2,4]);
      if(p.depth!==undefined){check(out.front===4&&!p.character);out.depth=one(p.depth,[6])}
      out.stands=integer(p.stands??3,1,4);
      out.initial=integer(p.initial??out.stands,out.stands,4);
      out.character=bool(p.character??false);
      if(p.stats!==undefined){
        check(p.stats&&typeof p.stats==="object"&&!Array.isArray(p.stats));
        out.stats={};
        for(const key of ["ataques","impactos","armadura"]){
          if(p.stats[key]!==undefined)out.stats[key]=text(p.stats[key],16);
        }
      }
      if(p.artId!==undefined){
        check(/^[a-z0-9-]+\/[a-z0-9-]+$/.test(text(p.artId)));
        out.artId=p.artId;
      }
      if(out.formation==="custom"){
        check(!out.character&&geo.validLayout(p.layout,out.stands));
        out.layout=[...p.layout];
      }
      if(out.formation==="posed"){
        check(!out.character);
        out.poses=poses(p.poses,out.stands);
      }
      if(p.brigade!==undefined){
        check(!out.character&&out.side!=="n");
        out.brigade=id(p.brigade);
      }
      for(const key of ["stream","road","offRoad"])if(p[key])out[key]=bool(p[key]);
      if(p.armour!==undefined)out.armour=integer(p.armour,0,6);
      out.tipo=text(p.tipo??"");
      if(out.character)one(out.tipo,["General","Héroe","Hechicero"]);
      out.mando=text(p.mando??"–",4);
      check(/^(–|[1-9]|1[012])$/.test(out.mando));
      out.points=integer(p.points??0);
      out.extras=integer(p.extras??0);
      if(p.copy!==undefined)out.copy=integer(p.copy,1,500);
      if(p.gear!==undefined)out.gear=list(p.gear,500,g=>({
        name:text(g.name,100),points:integer(g.points),support:bool(g.support??false),mount:bool(g.mount??false),
        ...(g.magic!==undefined?{magic:one(g.magic,MAGIC_IDS)}:{})
      }));
      if(p.noBreak!==undefined)out.noBreak=bool(p.noBreak);
      if(p.noVP!==undefined)out.noVP=bool(p.noVP);
      if(p.supportLost!==undefined){
        out.supportLost=bool(p.supportLost);
        check(!p.supportLost||(out.initial>out.stands&&out.gear?.some(g=>g.support)));
      }
      if(p.spent!==undefined)out.spent=number(p.spent,0,1000000);
      out.pace=integer(p.pace??20,1,200);
      if(p.fortified!==undefined)out.fortified=bool(p.fortified);
      if(p.defended!==undefined)out.defended=bool(p.defended);
      if(p.infiltrating)out.infiltrating=true;
      if(p.maneuver!==undefined)out.maneuver=one(p.maneuver,["order","initiative","evade"]);
      if(p.reaction!==undefined)out.reaction=one(p.reaction,["undead","frenzy"]);
      if(p.army){check(armies.has(p.army));out.army=p.army}
    }
    if(out.kind==="terrain"){
      out.terrain=text(p.terrain);
      if(p.treatment!==undefined)out.treatment=one(p.treatment,geo.treatmentNames);
      if(p.impassable!==undefined)out.impassable=bool(p.impassable);
      const shape=one(p.shape,["blob","ellipse","rect","route"]);
      if(p.sceneryAlt!==undefined){
        check(geo.hasVariant(p));
        out.sceneryAlt=bool(p.sceneryAlt);
      }
      if(p.section!==undefined){
        const id=one(p.section,Object.keys(geo.sections)),spec=geo.section(id);
        check(shape===spec.shape&&out.terrain===spec.terrain&&p.w===spec.w&&p.h===spec.h);
        out.section=id;out.w=p.w;out.h=p.h;
      }else if(shape==="route"){
        check(geo.terrainRule(p.terrain).route&&Object.hasOwn(geo.TERRAIN,p.terrain));
        out.breadth=integer(p.breadth,2,12);
        out.path=list(p.path,120,a=>({x:number(a.x,-180,180),y:number(a.y,-120,120)}));
        check(out.path.length>=2&&out.path.every((a,i)=>!i||geo.distance(a,out.path[i-1])>=.49));
        const bounds=geo.trace(out.path,out.breadth);
        check(Math.abs(bounds.x)<1e-6&&Math.abs(bounds.y)<1e-6);
        out.w=bounds.w;out.h=bounds.h;
      }else{
        out.w=number(p.w,4,80);out.h=number(p.h,3,60);
      }
      out.shape=shape;
      out.color=p.color==null?null:text(p.color);
      check(out.color===null||/^#[a-f0-9]{6}$/i.test(out.color));
      if(p.blob)out.blob=list(p.blob,32,r=>number(r,0,1));
      if(out.shape==="blob")check(out.blob?.length>=5);
    }
    if(out.kind==="ruler")out.length=one(p.length,[1,5,10,15,20,30]);
    if(out.kind==="marker")out.token=one(p.token,["Carga","Herida","Confusión","Desorden","Huida","Combate","Objetivo"]);
    if(out.token==="Objetivo"&&out.side!=="n")out.side=geo.team(out.side);
    if(out.token==="Objetivo"&&p.reward!==undefined)out.reward=integer(p.reward);
    return out;
  }

  function table(raw) {
    const w=integer(raw.w,90,360),h=integer(raw.h,75,240);
    const pieces=list(raw.pieces,1000,piece),fallen=list(raw.fallen,1000,piece);
    check(fallen.every(p=>p.kind==="unit"&&p.side!=="n"));
    check(pieces.every(p=>p.x<=w&&p.y<=h));
    // Formación envolvente: cada peana dentro de la mesa y sin solaparse con las demás.
    check(pieces.every(p=>{
      if(p.formation!=="posed")return true;
      const parts=geo.stands(p);
      return parts.every((s,i)=>geo.fits(s,{w,h},true)&&parts.slice(i+1).every(q=>!geo.overlap(s,q)));
    }));
    check(pieces.every(p=>p.kind!=="terrain"||geo.fits(p,{w,h},true)));
    const reserves=list(raw.reserves??[],1000,piece);
    check(reserves.every(p=>p.kind==="unit"&&p.side!=="n"&&!p.brigade));
    const ids=[...pieces,...fallen,...reserves].map(p=>p.id);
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
    const result={w,h,pieces,fallen,...(reserves.length?{reserves}:{})};
    if(raw.landscape!==undefined)result.landscape=one(raw.landscape,["pradera","nieve","tierra","caverna","volcan","desierto","pantano"]);
    if(raw.groundColor!=null){
      check(/^#[a-f0-9]{6}$/i.test(text(raw.groundColor)));
      result.groundColor=raw.groundColor;
    }
    if(raw.cost){
      const ids=list(raw.cost.ids,2,id);
      check(ids.length===2&&ids[0]!==ids[1]);
      const history=list(raw.cost.history,1000,r=>{
        const owners=list(r.owners,2,v=>one(v,["a","b","n"]));
        check(owners.length===2);
        return {turn:integer(r.turn,4,99999),owners,...(r.corrected?{corrected:bool(r.corrected)}:{})};
      });
      check(new Set(history.map(r=>r.turn)).size===history.length);
      result.cost={ids,history,small:bool(raw.cost.small)};
    }
    if(raw.terms!=null){
      const {limit,thresholds,concede}=raw.terms;
      result.terms={};
      if(limit!==undefined)result.terms.limit=integer(limit,0,99);
      if(thresholds)result.terms.thresholds={a:integer(thresholds.a,0,1501),b:integer(thresholds.b,0,1501)};
      if(concede)result.terms.concede=side(concede);
    }
    if(raw.variants!=null){
      const rules=typeof module==="undefined"?battle:require("./battle");
      const opts={};
      for(const key of rules.variants)if(raw.variants[key]!==undefined&&bool(raw.variants[key]))opts[key]=true;
      if(Object.keys(opts).length)result.variants=opts;
    }
    if(raw.battlePlans!==undefined&&bool(raw.battlePlans))result.battlePlans=true;
    if(raw.showGrid!==undefined)result.showGrid=bool(raw.showGrid);
    if(raw.players!==undefined&&raw.players!==2)result.players=integer(raw.players,3,4);
    if(result.players)for(const k of ["sequential","sharedCommand"])if(raw[k]!==undefined&&bool(raw[k]))result[k]=true;
    if(raw.bonus!==undefined)result.bonus={a:integer(raw.bonus.a,-99999),b:integer(raw.bonus.b,-99999)};
    if(raw.alliedLayout!==undefined)result.alliedLayout=one(raw.alliedLayout,["flanks","corners"]);
    if(raw.sceneRef!==undefined)result.sceneRef=one(raw.sceneRef,["WM02","WM04","WM06","WM10","WM11","AS01","AS02","LF01","LF02","LF03","LF04"]);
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
      const order={units,leader:id(o.leader),side:player(o.side),general:bool(o.general),success:bool(o.success)};
      if(o.doubleSix!==undefined){
        order.doubleSix=bool(o.doubleSix);
        check(!order.doubleSix||!order.success);
      }
      return order;
    });
    const state={starter,active,passed,round,phase:integer(t.phase,0,2),orders};
    if(t.step!==undefined)state.step=integer(t.step,0,3);
    if(t.flights!==undefined){
      state.flights=list(t.flights,1000,f=>{
        const row={id:id(f.id),gap:number(f.gap,0,500),engaged:bool(f.engaged)};
        if(f.roll!==undefined)Object.assign(row,{roll:integer(f.roll,1,6),x:number(f.x,0,360),y:number(f.y,0,240),rot:number(f.rot,-360,360)});
        if(f.used!==undefined){check(row.roll);row.used=bool(f.used)}
        return row;
      });
      check(new Set(state.flights.map(f=>f.id)).size===state.flights.length);
    }
    if(t.fire!==undefined)state.fire=list(t.fire,1000,r=>({
      source:id(r.source),target:id(r.target),phase:integer(r.phase,0,2),hits:integer(r.hits,0,100),pending:bool(r.pending),
      ...(r.salvo!==undefined?{salvo:integer(r.salvo,1,1e9),armour:one(r.armour,[0,2,3,4,5,6]),
        ...(r.range!==undefined?{range:integer(r.range,1,360),distance:number(r.distance,0,500)}:{})}:{}),
      ...(r.closed?{closed:bool(r.closed)}:{}),...(r.spell?{spell:id(r.spell)}:{}),
      ...(r.stands?{stands:list(r.stands,4,i=>integer(i,0,3))}:{})
    }));
    if(state.fire){
      const ids=state.fire.map(r=>r.salvo).filter(Boolean);
      check(new Set(ids).size===ids.length);
    }
    if(t.casts!==undefined)state.casts=list(t.casts,1000,c=>({
      id:id(c.id),phase:integer(c.phase,0,2),success:bool(c.success),targets:list(c.targets,1000,id),
      ...(c.caster?{caster:id(c.caster)}:{}),...(c.dispelled?{dispelled:bool(c.dispelled)}:{})
    }));
    if(t.ally!==undefined&&bool(t.ally))state.ally=true;
    if(t.start!==undefined){
      state.start=list(t.start,1000,p=>({
        kind:"unit",id:id(p.id),x:number(p.x,0,360),y:number(p.y,0,240),rot:number(p.rot,-360,360),
        side:player(p.side),formation:one(p.formation,["line","column","single","custom","posed"]),
        ...(p.formation==="custom"?{layout:list(p.layout,4,v=>integer(v,0,15))}:{}),
        ...(p.formation==="posed"?{poses:poses(p.poses,integer(p.stands??3,1,4))}:{}),
        ...(p.depth!==undefined?{depth:one(p.depth,[6])}:{}),front:one(p.front??4,[2,4]),stands:integer(p.stands??3,1,4)
      }));
      check(new Set(state.start.map(p=>p.id)).size===state.start.length);
      check(state.start.every(p=>p.formation!=="custom"||geo.validLayout(p.layout,p.stands)));
    }
    return state;
  }
  function roll(d) {
    const dados=list(d.dados,100,n=>integer(n,1,6));
    check(dados.length);
    const info={dados,cuando:text(d.cuando),context:text(d.context??"")};
    // Número de tirada creciente: marca estable para disparos y hechizos en curso.
    if(d.n!==undefined)info.n=integer(d.n,1,Number.MAX_SAFE_INTEGER);
    if(d.spell){
      check(!d.order&&dados.length===1);
      const helper=typeof module==="undefined"?assists:require("./assist");
      return {...info,...helper.cast(data,d.spell,dados[0])};
    }
    if(d.order===true){
      check(dados.length===2 && d.sum===dados[0]+dados[1]);
      if(d.command){
        const c=d.command;
        info.command={...(c.road?{road:bool(c.road)}:{}),...(c.heavy?{heavy:bool(c.heavy)}:{}),...(c.blunders?{blunders:integer(c.blunders,1,99)}:{}),...(c.planBonus!==undefined?{planBonus:integer(c.planBonus,1,1)}:{}),targets:list(c.targets,4,v=>text(v)),base:integer(c.base,1,12),ordinal:integer(c.ordinal,1,1001),
          distance:number(c.distance,0,500),penalty:integer(c.penalty),adjustment:integer(c.adjustment,-12,12),
          casualties:integer(c.casualties),nearby:bool(c.nearby),dense:bool(c.dense),warnings:list(c.warnings,25,v=>text(v))};
      }
      return {...info,order:true,actor:text(d.actor),note:text(d.note,1800),sum:d.sum,
        result:text(d.result),objetivo:integer(d.objetivo,-2000,24),success:bool(d.success)};
    }
    if(d.incident){
      const {kind,unit,actor,lost}=d.incident;
      check(dados.length===1&&!d.shot&&!d.topic);
      info.incident={kind:one(kind,["home","blunder","exit","giant","steam","rocket"]),unit:id(unit),actor:text(actor),lost:integer(lost,0,3)};
    }
    if(d.shot){
      const {source,target,from,to,range,distance,armour,save,variable,attacks}=d.shot;
      info.shot={source:id(source),target:id(target),from:text(from),to:text(to),range:integer(range,1,360),
        distance:number(distance,0,500),armour:one(armour,[0,2,3,4,5,6]),save:bool(save),
        ...(variable!==undefined?{variable:one(variable,["D6","2D6"])}:{}),
        ...(attacks!==undefined?{attacks:list(attacks,20,v=>integer(v,1,6))}:{}),
        ...(d.shot.salvo!==undefined?{salvo:integer(d.shot.salvo,1,1e9)}:{}),
        ...(d.shot.stands?{stands:list(d.shot.stands,4,i=>integer(i,0,3))}:{}),
        ...(d.shot.spell!==undefined?{spell:id(d.shot.spell)}:{})};
    }
    if(d.drive){
      const {unit,actor,ignored,full}=d.drive;
      check(!d.shot&&!d.topic&&!d.incident);
      info.drive={...(d.drive.skulls?{skulls:integer(d.drive.skulls,1,dados.length)}:{}),unit:id(unit),actor:text(actor),ignored:integer(ignored,0,2),full:integer(full,0,1000)};
    }
    if(d.topic==="fallback"&&dados.length===3)info.topic=d.topic;
    if(["attack","save"].includes(d.topic))info.topic=d.topic;
    if(["zone","dispel"].includes(d.topic)&&dados.length===1)info.topic=d.topic;
    const objetivo=integer(d.objetivo,2,6);
    return {...info,objetivo,exitos:dados.filter(n=>n>=objetivo).length};
  }
  function read(file) {
    check(file.format===format&&file.version===version);
    const raw=file.board;
    const board={...table(raw),nombre:text(raw.nombre),id:null,
      turn:turn(raw.turn),rolls:list(raw.rolls,50,roll)};
    if(raw.sequence!==undefined)board.sequence=integer(raw.sequence,0,Number.MAX_SAFE_INTEGER-1);
    board.terrainLocked=bool(raw.terrainLocked??false);
    if(raw.setup!==undefined){
      const guide=typeof module==="undefined"?deployment:require("./deployment");
      board.setup=guide.read(raw.setup);
    }
    if(raw.notes!==undefined)board.notes=list(raw.notes,200,n=>({
      text:text(n.text,240),round:integer(n.round,1),side:side(n.side),due:n.due===null?null:integer(n.due,1,300003)
    }));
    if(raw.checkpoint)board.checkpoint=table(raw.checkpoint);
    // Partida Solo: plazas de la máquina, nivel, semilla, estado de los dados y registro.
    if(raw.solo!==undefined){
      const engine=typeof module==="undefined"?solo:require("./solo");
      board.solo=engine.read(raw.solo,check);
    }
    return board;
  }
  function write(board) {
    return JSON.stringify({format,version,board:read({format,version,board})});
  }
  function readScene(file) {
    check(file.format==="warmaster-scenario"&&file.version===1);
    const {w,h,pieces,showGrid,landscape,groundColor,sceneRef,alliedLayout}=table({alliedLayout:file.alliedLayout,sceneRef:file.sceneRef,w:file.w,h:file.h,pieces:file.pieces,fallen:[],showGrid:file.showGrid,landscape:file.landscape,groundColor:file.groundColor});
    check(pieces.every(p=>p.kind==="terrain"));
    let cost;
    if(file.cost){
      const positions=list(file.cost.positions,2,p=>({x:number(p.x,2,w-2),y:number(p.y,2,h-2)}));
      check(positions.length===2);
      cost={small:bool(file.cost.small),positions};
    }
    return {format:file.format,version:1,...(cost?{cost}:{}),nombre:text(file.nombre),notes:text(file.notes??"",400),w,h,pieces,showGrid:showGrid??true,...(alliedLayout&&{alliedLayout}),...(sceneRef&&{sceneRef}),...(landscape&&{landscape}),...(groundColor&&{groundColor})};
  }
  function scenario(board,nombre,notes="") {
    const pieces=board.pieces.filter(p=>p.kind==="terrain").map((p,i)=>({
      id:"t"+i,kind:"terrain",side:"n",label:p.label||p.terrain,terrain:p.terrain,treatment:p.treatment,section:p.section,sceneryAlt:p.sceneryAlt,
      x:p.x,y:p.y,w:p.w,h:p.h,rot:p.rot,shape:p.shape,color:p.color,blob:p.blob,impassable:p.impassable,path:p.path,breadth:p.breadth
    }));
    return readScene({format:"warmaster-scenario",version:1,nombre,notes,cost:board.cost&&{small:board.cost.small,positions:board.cost.ids.map(id=>board.pieces.find(p=>p.id===id))},w:board.w,h:board.h,pieces,alliedLayout:board.alliedLayout,sceneRef:board.sceneRef,showGrid:board.showGrid,landscape:board.landscape,groundColor:board.groundColor});
  }
  return {read,write,maxBytes,scenario,readScene};
}
if(typeof module!=="undefined")module.exports=createArchive;
