"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {once}=require("node:events");
const WebSocket=require("ws");
const createServer=require("./rooms.cjs");
const battle=require("../js/battle");
const {play,clean}=require("./game.cjs");
const start=()=>({w:180,h:120,nombre:"Mesa",fallen:[],rolls:[],turn:battle.firstTurn(),
  pieces:Array.from({length:100},(_,i)=>({id:"u"+i,kind:"unit",x:12+i%10*16,y:8+Math.floor(i/10)*10,rot:0,formation:"line",label:"Tropa",side:i<50?"a":"b"}))});
async function launch(options){
  const server=createServer(options);
  server.listen(0,"127.0.0.1");await once(server,"listening");
  return server;
}
async function connect(server){
  const origin="http://127.0.0.1:"+server.address().port;
  const s=new WebSocket(origin.replace("http","ws")+"/rooms",{origin});
  const messages=[];
  let waiting;
  s.on("message",raw=>{
    const d=JSON.parse(raw);
    if(waiting?.kind===d.kind){waiting.resolve(d);waiting=null}
    else if(!["status","ghost"].includes(d.kind))messages.push(d);
  });
  await once(s,"open");
  const read=kind=>{
    const i=messages.findIndex(m=>m.kind===kind);
    if(i>=0)return Promise.resolve(messages.splice(i,1)[0]);
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error("Sin respuesta "+kind)),3000);
      waiting={kind,resolve:d=>{clearTimeout(timer);resolve(d)}};
    });
  };
  return {s,read,send:d=>s.send(JSON.stringify(d))};
}
test("salas persistentes, invitaciones de un uso, reserva, concurrencia, acciones repetidas y caducidad",async t=>{
  let time=Date.now();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"wm-test-"));
  const opts={dir,now:()=>time};
  let server=await launch(opts);
  t.after(()=>{server.stop();fs.rmSync(dir,{recursive:true,force:true})});
  const a=await connect(server);
  a.send({type:"create",name:"A",board:start()});
  const {welcome}=await a.read("state");
  const join={type:"join",room:welcome.id,invite:welcome.invite,name:"B"};
  const denied=async()=>{
    const s=await connect(server);s.send(join);await s.read("end");
  };
  time+=900001;await denied();
  a.send({type:"renew"});join.invite=(await a.read("invite")).invite;
  a.send({type:"renew"});const fresh=await a.read("invite");await denied();
  join.invite=fresh.invite;
  const b=await connect(server);b.send(join);
  const req=await a.read("request");
  a.send({type:"admit",request:req.request,yes:true});
  const guest=(await b.read("state")).welcome;
  assert.equal(guest.side,"b");await denied();
  const move={type:"move",id:"u1",dx:2,dy:3,rev:0,op:"aaaaaaaa"};
  b.send(move);assert.match((await b.read("state")).message,/tropas/);
  b.send({type:"pass",rev:0,op:"notMyTurn"});assert.equal((await b.read("state")).rev,0);
  a.send(move);assert.equal((await a.read("state")).rev,1);
  a.send({...move,id:"u2",op:"bbbbbbbb"});assert.equal((await a.read("state")).rev,2);
  a.send({...move,op:"cccccccc"});assert.match((await a.read("state")).message,/cambiado/);
  for(let i=0;i<2;i++)await b.read("state");
  const dice={type:"dice",count:6,target:4,rev:2,op:"dddddddd"};
  a.send(dice);const rolled=await a.read("state");await b.read("state");
  a.send(dice);assert.deepEqual((await a.read("state")).board.rolls,rolled.board.rolls);
  const pass={type:"pass",rev:3,op:"eeeeeeee"};
  a.send(pass);await a.read("state");await b.read("state");
  a.send(pass);assert.equal((await a.read("state")).board.turn.passed,1);
  const board=rolled.board;
  board.pieces.push({kind:"marker",label:"Ficha",token:"Carga",id:"token",x:20,y:30,rot:0,side:"n"});
  b.send({type:"patch",rev:4,op:"ffffffff",put:[board.pieces.at(-1)],remove:[]});
  await a.read("state");await b.read("state");
  const drag={type:"drag",id:"token",dx:2,dy:0};
  const seen=once(b.s,"message");a.send(drag);await seen;
  b.send({...drag,type:"move",rev:5,op:"gggggggg"});
  assert.match((await b.read("state")).message,/reservada/);
  b.send({type:"replace",rev:5,op:"hhhhhhhh",board});
  const proposal=await a.read("proposal");
  a.send({type:"decide",op:proposal.op,yes:false});
  assert.equal((await b.read("state")).rev,5);
  server.stop();await once(server,"close");
  server=await launch(opts);
  const resumed=await connect(server);
  resumed.send({type:"resume",room:welcome.id,key:guest.key});
  const restored=await resumed.read("state");
  assert.equal(restored.rev,5);assert.equal(restored.board.pieces.length,101);
  time+=7*86400000+1;server.expire();
  await resumed.read("end");assert.deepEqual(fs.readdirSync(dir),[]);
});
test("el servidor resuelve la orden con el mando del jugador y una sola tirada",()=>{
  const board=clean(start());
  Object.assign(board.pieces[0],{character:true,tipo:"General",mando:"9"});
  const d={type:"order",rev:0,leader:"u0",ids:["u1"],base:9,adjustment:0};
  const game=play({board,rev:0},"a",d).board;
  assert.equal(game.turn.orders.length,1);assert.equal(game.rolls.length,1);
  assert.equal(game.rolls[0].dados.length,2);
  assert.throws(()=>play({board,rev:0},"b",d));
  assert.throws(()=>play({board,rev:0},"a",{...d,ids:["u51"]}));
});
const real=process.env.WM_SOAK==="1";
test("100 piezas, dos clientes y 30 minutos "+(real?"reales":"simulados"),async t=>{
  let time=Date.now();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"wm-soak-"));
  const server=await launch({now:real?Date.now:()=>time,dir});
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  t.after(()=>server.stop());
  const a=await connect(server),b=await connect(server);
  a.send({type:"create",board:start()});
  const {welcome}=await a.read("state");
  b.send({type:"join",room:welcome.id,invite:welcome.invite});
  a.send({type:"admit",request:(await a.read("request")).request,yes:true});
  await b.read("state");
  let bytes=0;
  const latencies=[];
  for(let i=0;i<180;i++){
    if(real)await new Promise(resolve=>setTimeout(resolve,10000));
    time+=10000;
    const then=performance.now();
    a.send({type:"move",id:"u"+i%50,dx:i%2?1:-1,dy:0,rev:i,op:"operacion"+i});
    const [first,second]=await Promise.all([a.read("state"),b.read("state")]);
    latencies.push(performance.now()-then);
    assert.deepEqual(first,second);assert.equal(first.rev,i+1);
    bytes+=Buffer.byteLength(JSON.stringify(second));
    if(real&&(i+1)%30===0)console.log("Acciones confirmadas",i+1);
  }
  console.log("180 acciones, p95 local (ms)",latencies.sort((x,y)=>x-y)[170].toFixed(2),"bytes de estado por cliente",bytes);
});

test("paisaje del anfitrión, acuerdo del rival y bloqueo de terreno",()=>{
  const scene=require("../escenarios/vega.json");
  const board=clean({...start(),pieces:scene.pieces});
  const room={board,host:"b",rev:0};
  const patch={type:"patch",rev:0,put:[],remove:[],meta:{landscape:"nieve",groundColor:"#bbccee"}};
  assert.throws(()=>play(room,"a",patch));
  const result=play(room,"b",patch);
  assert.ok(result.agreement);
  assert.equal(result.board.landscape,"nieve");
  board.terrainLocked=true;
  assert.throws(()=>play(room,"b",patch));
  assert.throws(()=>play(room,"b",{...patch,meta:{},remove:[board.pieces[0].id]}));
  assert.throws(()=>play(room,"a",{...patch,meta:{},put:[board.pieces[0]]}));
  assert.throws(()=>play(room,"b",{type:"replace",rev:0,board:{...board,pieces:[]}}));
  assert.equal(play(room,"b",{...patch,meta:{showGrid:false}}).board.showGrid,false);
});
