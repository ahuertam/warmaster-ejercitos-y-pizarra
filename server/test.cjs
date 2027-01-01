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
  const cancelled=await b.read("state");
  assert.equal(cancelled.rev,5);assert.equal(cancelled.cancelled,true);
  server.stop();await once(server,"close");
  server=await launch(opts);
  const resumed=await connect(server);
  resumed.send({type:"resume",room:welcome.id,key:guest.key});
  const restored=await resumed.read("state");
  assert.equal(restored.rev,5);assert.equal(restored.board.pieces.length,101);
  time+=7*86400000+1;server.expire();
  await resumed.read("end");assert.deepEqual(fs.readdirSync(dir),[]);
});
test("Planes de batalla requiere acuerdo y el servidor lo calcula una vez por personaje",()=>{
  const board=clean(start());
  Object.assign(board.pieces[0],{character:true,tipo:"General",mando:"9"});
  const room={board,host:"a",rev:0};
  const patch={type:"patch",rev:0,put:[],remove:[],meta:{battlePlans:true}};
  assert.throws(()=>play(room,"b",patch));
  const proposal=play(room,"a",patch);
  assert.match(proposal.agreement,/Planes de batalla/);
  const d={type:"order",rev:0,leader:"u0",ids:["u1"],base:9,adjustment:0};
  const first=play({...room,board:proposal.board},"a",d).board;
  assert.equal(first.rolls[0].objetivo,10);
  assert.equal(first.rolls[0].command.planBonus,1);
  assert.equal(first.pieces[0].mando,"9");
  const second=play({...room,board:clean(first)},"a",{...d,override:true}).board;
  assert.equal(second.rolls[0].objetivo,8);
  assert.equal(second.rolls[0].command.planBonus,undefined);
  assert.equal(second.rolls[1].command.planBonus,1);
  assert.equal(play({...room,board:second},"a",{...patch,meta:{battlePlans:false}}).board.battlePlans,undefined);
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
test("orden de infiltración: alcance a toda la mesa y vuelta a reservas si falla",()=>{
  const board=clean(start());
  Object.assign(board.pieces[0],{character:true,tipo:"Héroe",mando:"8"});
  // u49 queda lejos del héroe: fuera del alcance normal, válido para infiltrar.
  Object.assign(board.pieces[49],{infiltrating:true,x:170,y:110});
  const d={type:"order",rev:0,leader:"u0",ids:["u49"],base:2,adjustment:0};
  let game;
  for(let i=0;i<20&&!(game&&!game.turn.orders[0].success);i++)game=play({board:clean(board),rev:0},"a",d).board;
  assert.equal(game.turn.orders[0].success,false);
  assert.ok(!game.pieces.some(p=>p.id==="u49"));
  assert.equal(game.reserves.at(-1).id,"u49");assert.equal(game.reserves.at(-1).infiltrating,undefined);
  // Sin la marca, la misma orden exige confirmar el aviso de alcance.
  const plain=clean(board);delete plain.pieces[49].infiltrating;
  assert.throws(()=>play({board:plain,rev:0},"a",{...d,base:9}),/avisos/);
});
test("la marca de infiltración no se falsifica y la orden múltiple con un infiltrado se rechaza",()=>{
  const board=clean(start());
  Object.assign(board.pieces[0],{character:true,tipo:"Héroe",mando:"8"});
  // Un parche que marca como infiltrada una unidad ya desplegada se rechaza.
  const forged={...board.pieces[49],infiltrating:true};
  assert.throws(()=>play({board,rev:0},"a",{type:"patch",rev:0,put:[forged],remove:[]}),/Infiltración/);
  // Desde las propias reservas, unos Montaraces enanos sí pueden llegar marcados.
  const ranger={id:"rg",kind:"unit",x:100,y:100,rot:0,formation:"line",label:"Montaraces",tipo:"Infantería",army:"dwarfs",side:"a",stands:3,initial:3,points:110};
  const withReserve=clean({...board,reserves:[ranger]});
  const deployed=play({board:withReserve,rev:0},"a",{type:"patch",rev:0,put:[{...ranger,infiltrating:true}],remove:[],meta:{reserves:[]}});
  assert.equal(deployed.board.pieces.find(p=>p.id==="rg").infiltrating,true);
  // Fuera de turno o con una unidad que no infiltra, no.
  assert.throws(()=>play({board:withReserve,rev:0},"b",{type:"patch",rev:0,put:[{...ranger,side:"b",infiltrating:true}],remove:[],meta:{reserves:[ranger]}}));
  // La orden a dos unidades con un infiltrado se rechaza aunque se confirmen los avisos.
  const two=deployed.board;
  assert.throws(()=>play({board:two,rev:0},"a",{type:"order",rev:0,leader:"u0",ids:["rg","u1"],base:8,adjustment:0,override:true}),/sola unidad/);
  // Tras fallar la infiltración, no se vuelve a intentar en el mismo turno.
  const failed=clean({...withReserve,turn:{...withReserve.turn,orders:[{leader:"u0",units:["rg"],side:"a",general:false,success:false,doubleSix:false}]}});
  assert.throws(()=>play({board:failed,rev:0},"a",{type:"patch",rev:0,put:[{...ranger,infiltrating:true}],remove:[],meta:{reserves:[]}}),/Infiltración/);
  // Al pasar el turno la marca desaparece.
  const passed=play({board:two,rev:0},"a",{type:"pass",rev:0}).board;
  assert.equal(passed.pieces.find(p=>p.id==="rg").infiltrating,undefined);
});
test("cambiar la formación o las peanas fuera de turno requiere aprobación",()=>{
  const board=clean(start());
  const unit=board.pieces[50];
  const posed={...unit,formation:"posed",poses:[{x:-4,y:0,r:0},{x:0,y:0,r:0},{x:4,y:0,r:90}]};
  assert.equal(play({board,rev:0},"b",{type:"patch",rev:0,put:[posed],remove:[]}).agreement,"Mover tropas fuera de turno");
  assert.throws(()=>play({board,rev:0},"b",{type:"patch",rev:0,put:[{...posed,poses:[{x:-150,y:0,r:0},{x:0,y:0,r:0},{x:4,y:0,r:90}]}],remove:[]}));
});
test("cambiar la montura con la batalla empezada requiere aprobación",()=>{
  const board=clean(start());
  const hero=board.pieces.find(p=>p.kind==="unit"&&p.side==="a");
  const mounted={...hero,gear:[{name:"Grifo",points:80,mount:true}]};
  assert.equal(play({board,rev:0},"a",{type:"patch",rev:0,put:[mounted],remove:[]}).agreement,"Cambiar montura u objetos");
  assert.equal(play({board,rev:0},"a",{type:"patch",rev:0,put:[{...hero}],remove:[]}).agreement,"");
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

test("planes privados, desconexión, confirmación y revelación atómica",async t=>{
  const server=await launch({});
  t.after(()=>server.stop());
  const a=await connect(server),b=await connect(server);
  a.send({type:"createPrivate",board:start()});
  const first=await a.read("state"),{welcome}=first;
  assert.equal(first.board.pieces.length,50);
  b.send({type:"join",room:welcome.id,invite:welcome.invite});
  a.send({type:"admit",request:(await a.read("request")).request,yes:true});
  const guest=await b.read("state");
  assert.deepEqual(guest.board.pieces,[]);
  const plan={type:"plan",rev:0,version:0,units:first.board.pieces,reserves:[],op:"privado1",ready:false};
  plan.units[0].label="OCULTO";plan.units[0].x=83;
  a.send(plan);assert.equal((await a.read("state")).secret.version,1);
  b.send({type:"move",id:"u0",rev:0,op:"consulta"});
  assert.ok(!JSON.stringify(await b.read("state")).includes("OCULTO"));
  a.send({...plan,op:"privado2",ready:true,version:1});
  assert.equal((await a.read("state")).secret.ready,true);
  assert.deepEqual(await b.read("prepared"),{kind:"prepared",ready:true});
  b.s.close();await once(b.s,"close");
  const c=await connect(server);
  c.send({type:"resume",room:welcome.id,key:guest.welcome.key});
  const resumed=await c.read("state");
  assert.deepEqual(resumed.board.pieces,[]);
  assert.equal(resumed.secret.peer,true);
  c.send({...plan,units:start().pieces.slice(50),ready:true,op:"privado3"});
  const [left,right]=await Promise.all([a.read("state"),c.read("state")]);
  assert.deepEqual(left,right);
  assert.equal(left.secret,undefined);
  assert.equal(left.board.pieces.length,100);
  assert.equal(left.board.pieces[0].x,83);
  const spell={type:"spell",rev:1,op:"spell123",spell:{army:"empire",id:"ball-of-flame",modifier:1,from:"A",to:"B"}};
  a.send(spell);
  const roll=await a.read("state");
  assert.deepEqual(await c.read("state"),roll);
  assert.equal(roll.board.rolls[0].objetivo,5);
  a.send(spell);
  assert.deepEqual((await a.read("state")).board.rolls,roll.board.rolls);
});
test("sala de tres jugadores: plazas por equipo, tropas propias, turno compartido y aprobación del rival",async t=>{
  const server=await launch({});
  t.after(()=>server.stop());
  const board={...start(),players:3};
  board.pieces[10].side="c";
  const a=await connect(server),b=await connect(server),c=await connect(server);
  a.send({type:"create",name:"A",board});
  const {welcome}=await a.read("state");
  // El primer invitado ocupa el bando rival; la invitación se renueva para la plaza aliada.
  b.send({type:"join",room:welcome.id,invite:welcome.invite,name:"B"});
  a.send({type:"admit",request:(await a.read("request")).request,yes:true});
  assert.equal((await b.read("state")).welcome.side,"b");
  const next=await a.read("invite");
  assert.ok(next.invite&&next.invite!==welcome.invite);
  c.send({type:"join",room:welcome.id,invite:next.invite,name:"C"});
  a.send({type:"admit",request:(await a.read("request")).request,yes:true});
  assert.equal((await c.read("state")).welcome.side,"c");
  assert.equal((await a.read("invite")).invite,null,"no quedan plazas");
  // Verde mueve sus tropas en el turno de su equipo sin pedir permiso, pero no las de Azul.
  c.send({type:"move",id:"u10",dx:1,dy:0,rev:0,op:"verde001"});
  const moved=await c.read("state");
  assert.equal(moved.board.pieces.find(p=>p.id==="u10").x,13);
  for(const x of [a,b])await x.read("state");
  c.send({type:"move",id:"u1",dx:1,dy:0,rev:1,op:"verde002"});
  assert.match((await c.read("state")).message,/tus tropas/);
  // Un cambio que exige acuerdo lo aprueba Rojo; el aliado no recibe la propuesta.
  const terrain={id:"t1",kind:"terrain",terrain:"Bosque",label:"Bosque",side:"n",x:90,y:60,w:20,h:14,rot:0,shape:"ellipse"};
  c.send({type:"patch",put:[terrain],remove:[],rev:1,op:"verde003"});
  assert.equal((await b.read("proposal")).reason,"Cambiar la escenografía");
  await c.read("waiting");
  a.send({type:"decide",op:"verde003",yes:true});
  b.send({type:"decide",op:"verde003",yes:true});
  const agreed=await c.read("state");
  assert.ok(agreed.board.pieces.some(p=>p.id==="t1"));
  for(const x of [a,b])await x.read("state");
  // El turno es del equipo: Verde puede pasarlo, y después ya no puede mover sin acuerdo.
  c.send({type:"pass",rev:2,op:"verde004"});
  assert.equal((await c.read("state")).board.turn.active,"b");
});
test("con aliados: cada jugador mueve y ordena solo lo suyo y el número de jugadores lo fija el anfitrión",()=>{
  const board=clean({...start(),players:4});
  board.pieces[0].side="c";board.pieces[60].side="d";
  board.pieces.push({id:"lc",kind:"unit",character:true,tipo:"General",x:12,y:20,rot:0,formation:"line",label:"Jefe",side:"c"});
  const room={board,rev:0,barrier:0,changed:{},host:"a",keys:{a:1,b:1,c:1}};
  const move=(side,id)=>play(room,side,{type:"move",id,dx:1,dy:0,rev:0});
  assert.equal(battle.eligible(board.pieces[0]),true);
  assert.equal(move("c","u0").agreement,"");
  for(const side of ["a","b","d"])assert.throws(()=>move(side,"u0"),/tus tropas/);
  assert.throws(()=>move("c","u1"),/tus tropas/);
  // Verde da órdenes a su tropa en el turno de su equipo; no a las de Azul.
  const order={type:"order",leader:"lc",base:9,adjustment:0,ids:["u0"],rev:0,override:true};
  assert.equal(play(room,"c",order).board.turn.orders.length,1);
  assert.throws(()=>play(room,"c",{...order,ids:["u1"]}));
  // Reducir jugadores con la plaza de Verde ocupada se rechaza; solo el anfitrión lo cambia.
  const players=n=>({type:"patch",put:[],remove:[],meta:{players:n},rev:0});
  assert.throws(()=>play(room,"a",players(2)),/plaza del aliado/);
  assert.equal(play(room,"a",players(3)).agreement,"Cambiar el número de jugadores");
  assert.throws(()=>play(room,"b",players(3)),/anfitrión/);
  assert.throws(()=>play(room,"c",{type:"replace",board:{...board,players:undefined},rev:0}),/anfitrión/);
});
test("disparo e incidencias identifican a la unidad del jugador",()=>{
  const room={board:clean(start()),rev:0};
  const action={type:"dice",count:3,target:4,shot:{source:"u0",target:"u51",range:30,distance:23,armour:5,save:false,from:"Falso"},rev:0};
  const roll=play(room,"a",action).board.rolls[0];
  assert.equal(roll.shot.from,"Tropa");
  assert.equal(roll.dados.length,3);
  assert.throws(()=>play(room,"b",action));
  assert.throws(()=>play(room,"a",{...action,shot:{...action.shot,target:"u1"}}));
  const incident={type:"dice",count:1,target:4,incident:{unit:"u1",kind:"exit",actor:"Falso",lost:4},rev:0};
  assert.deepEqual(play(room,"a",incident).board.rolls[0].incident,{unit:"u1",kind:"exit",actor:"Tropa",lost:0});
  assert.throws(()=>play(room,"b",incident));
  // Ataques variables: el servidor tira la cantidad (2D6 por peana) y luego los ataques.
  const flame={...action,count:1,shot:{...action.shot,variable:"2D6",attacks:[6,6]}};
  const variable=play(room,"a",flame).board.rolls[0];
  assert.equal(variable.shot.attacks.length,2);
  assert.equal(variable.dados.length,variable.shot.attacks[0]+variable.shot.attacks[1]);
  assert.throws(()=>play(room,"a",{...flame,shot:{...flame.shot,variable:"3D6"}}));
  // Retroceso: solo contra una unidad rival, con 6 como objetivo.
  const drive={type:"dice",count:2,target:6,drive:{unit:"u51",actor:"Falso",ignored:1,full:20},rev:0};
  const back=play(room,"a",drive).board.rolls[0];
  assert.deepEqual(back.drive,{unit:"u51",actor:"Tropa",ignored:1,full:20});
  assert.throws(()=>play(room,"a",{...drive,drive:{...drive.drive,unit:"u1"}}));
  assert.throws(()=>play(room,"a",{...drive,target:4}));
  // Armadura: la tira el dueño del blanco, una sola vez y con los impactos del último disparo.
  const shotRoom={...room,board:play(room,"a",{...action,count:12,target:2}).board},fired=shotRoom.board.rolls[0];
  const save={type:"dice",count:fired.exitos,target:5,shot:{...fired.shot,save:true,armour:2},rev:0};
  assert.throws(()=>play(shotRoom,"b",{...save,count:fired.exitos+1}));
  assert.throws(()=>play(shotRoom,"b",{...save,target:4}));
  const savedRoom={...room,board:play(shotRoom,"b",save).board},saved=savedRoom.board.rolls[0];
  assert.equal(saved.shot.save,true);assert.equal(saved.shot.armour,5);assert.equal(saved.dados.length,fired.exitos);
  assert.throws(()=>play(savedRoom,"a",save),"una sola armadura por disparo");
});
test("deshacer la jugada propia solo pide aprobación si el rival actuó después",()=>{
  const board=clean(start()),piece={...board.pieces.find(p=>p.id==="u0")};
  piece.x+=1;
  const undo={type:"patch",put:[piece],remove:[],reason:"undo",rev:0};
  const ask="Deshacer o rehacer un movimiento";
  assert.equal(play({board,rev:0,streak:{a:{streak:1,undone:0}}},"a",undo).agreement,"");
  assert.equal(play({board,rev:0,streak:{a:{streak:0,undone:2}}},"a",undo).agreement,ask);
  assert.equal(play({board,rev:0},"a",undo).agreement,ask);
  assert.equal(play({board,rev:0,streak:{a:{streak:0,undone:1}}},"a",{...undo,reason:"redo"}).agreement,"");
  assert.equal(play({board,rev:0,streak:{a:{streak:3,undone:0}}},"a",{...undo,reason:"redo"}).agreement,ask);
  assert.throws(()=>play({board,rev:0},"a",{...undo,reason:"otro"}));
});
test("armadura de ataques variables, dispersión validada y número de tirada acotado",()=>{
  const base=clean(start());
  const room={board:base,rev:0};
  // Tres peanas con 2D6 a 2+: los impactos pueden pasar de 10 y la armadura debe admitirse.
  const shot={type:"dice",count:3,target:2,shot:{source:"u0",target:"u51",range:30,distance:23,armour:5,save:false,variable:"2D6"},rev:0};
  // Conservar también el registro de fase que identifica la salva real.
  let fired,after;
  for(let i=0;i<50&&!(fired?.exitos>10);i++){
    after=play(room,"a",shot).board;fired=after.rolls[0];
  }
  const shotRoom={...room,board:after};
  const saved=play(shotRoom,"b",{type:"dice",count:fired.exitos,target:5,shot:{...fired.shot,save:true},rev:0}).board.rolls[0];
  assert.equal(saved.dados.length,fired.exitos);
  // Dispersión: solo tras un hechizo con éxito del rival, a 4+ y una vez.
  const cast={cuando:"1",context:"R1 · Azul · Mando e iniciativa",dados:[6],objetivo:5,exitos:1,success:true,spell:{army:"empire",id:"ball-of-flame",modifier:0,from:"A",to:"B"}};
  // Sin herrero rúnico ni shugenja en el bando rojo no se puede dispersar.
  assert.throws(()=>play({...room,board:{...base,rolls:[cast]}},"b",{type:"dice",count:1,target:4,topic:"dispel",rev:0}));
  const pieces=base.pieces.map(p=>p.id==="u60"?{...p,army:"dwarfs",label:"Herrero rúnico"}:p);
  const castRoom={...room,board:{...base,pieces,rolls:[cast]}};
  const dispel={type:"dice",count:1,target:4,topic:"dispel",rev:0};
  const done=play(castRoom,"b",dispel).board;
  assert.equal(done.rolls[0].topic,"dispel");
  assert.throws(()=>play(castRoom,"a",dispel),"el lanzador no dispersa");
  assert.throws(()=>play(castRoom,"b",{...dispel,target:2}));
  assert.throws(()=>play({...room,board:done},"b",dispel),"una vez por hechizo");
  assert.throws(()=>play({...room,board:{...base,pieces}},"b",dispel),"sin hechizo previo");
  // Un número de tirada enorme en una mesa importada no bloquea las tiradas.
  const huge={...room,board:{...base,rolls:[{...cast,n:Number.MAX_SAFE_INTEGER-1}]}};
  assert.ok(play(huge,"a",{type:"dice",count:1,target:4,rev:0}).board.rolls[0].n<Number.MAX_SAFE_INTEGER);
});
test("ataques de un hechizo como disparo: cantidad fija y lanzamiento propio previo",()=>{
  const base=clean(start());
  const cast={cuando:"1",context:"R1 · Azul · Mando e iniciativa",dados:[6],objetivo:4,exitos:1,success:true,spell:{army:"tomb-kings",id:"death-bolt",modifier:0,from:"A",to:"B",caster:"u0",target:"u51"}};
  const room={board:{...base,rolls:[cast]},rev:0};
  const bolt={type:"dice",count:3,target:4,shot:{source:"u0",target:"u51",range:30,distance:20,armour:0,save:false,spell:"death-bolt"},rev:0};
  const roll=play(room,"a",bolt).board.rolls[0];
  assert.equal(roll.shot.spell,"death-bolt");assert.equal(roll.dados.length,3);
  assert.throws(()=>play(room,"a",{...bolt,count:6}),"la ficha fija 3 ataques");
  assert.throws(()=>play({...room,board:play(room,"a",bolt).board},"a",bolt),"un solo ataque por blanco y lanzamiento");
  assert.throws(()=>play({board:base,rev:0},"a",bolt),"sin lanzamiento previo");
  assert.throws(()=>play(room,"a",{...bolt,shot:{...bolt.shot,spell:"foot-of-gork"}}));
  // Un hechizo de un solo blanco no se aplica a otra unidad, ni desde otro lanzador, ni a 2+.
  assert.throws(()=>play(room,"a",{...bolt,shot:{...bolt.shot,target:"u52"}}),/blanco/);
  assert.throws(()=>play(room,"a",{...bolt,shot:{...bolt.shot,source:"u1"}}));
  assert.throws(()=>play(room,"a",{...bolt,target:2}));
  // Tras una dispersión con éxito o en otra fase, los ataques ya no valen.
  const dispelled={cuando:"2",context:cast.context,dados:[5],objetivo:4,exitos:1,topic:"dispel"};
  assert.throws(()=>play({...room,board:{...base,rolls:[dispelled,cast]}},"a",bolt));
  assert.throws(()=>play({...room,board:{...base,rolls:[{...cast,context:"R1 · Azul · Combate"}]}},"a",bolt));
  // Rayo de muerte ignora la armadura: no se acepta otra. Bola de fuego usa la del perfil.
  const listed=base.pieces.map(p=>p.id==="u51"?{...p,army:"empire",label:"Caballeros",tipo:"Caballería"}:p);
  const knights={...room,board:{...base,pieces:listed,rolls:[cast]}};
  assert.throws(()=>play(knights,"a",{...bolt,shot:{...bolt.shot,armour:4}}),/Armadura/);
  const flame={...cast,spell:{...cast.spell,army:"empire",id:"ball-of-flame",end:{x:36,y:83}}};
  const ball={...bolt,shot:{...bolt.shot,spell:"ball-of-flame"}};
  const burning={...room,board:{...base,pieces:listed,rolls:[flame]}};
  assert.throws(()=>play(burning,"a",{...ball,shot:{...ball.shot,armour:0}}),/Armadura/);
  assert.equal(play(burning,"a",{...ball,shot:{...ball.shot,armour:4}}).board.rolls[0].shot.armour,4);
  assert.throws(()=>play(burning,"a",{...ball,shot:{...ball.shot,armour:4,target:"u59"}}),/rayo/);
  // La armadura del primer blanco se puede tirar aunque el lanzador ya haya disparado a otro.
});

test("el modo de red privada admite la wifi y las VPN como Tailscale, pero no direcciones públicas",()=>{
  const {privateAddress}=require("./lan.cjs");
  assert.equal(privateAddress("192.168.1.20"),"lan");
  assert.equal(privateAddress("10.0.0.5"),"lan");
  assert.equal(privateAddress("172.20.3.4"),"lan");
  assert.equal(privateAddress("100.101.102.103"),"vpn");
  assert.equal(privateAddress("100.64.0.1"),"vpn");
  for(const ip of ["100.63.0.1","100.128.0.1","8.8.8.8","172.32.0.1","127.0.0.1"])assert.equal(privateAddress(ip),null,ip);
});
test("reinicio tras confirmar, sustitución privada y revelación opcional al retirar plaza",async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"wm-plans-"));
  let server=await launch({dir});
  t.after(()=>{server.stop();fs.rmSync(dir,{recursive:true,force:true})});
  const board={...start(),players:3};
  let host=await connect(server);
  host.send({type:"createPrivate",side:"c",board});
  const {welcome}=await host.read("state");
  const join=async invite=>{
    const guest=await connect(server);
    guest.send({type:"join",room:welcome.id,invite});
    host.send({type:"admit",request:(await host.read("request")).request,yes:true});
    await host.read("invite");
    const state=await guest.read("state");
    assert.equal(state.board.pieces.length,0);
    assert.equal(state.welcome.invites,undefined);
    return {guest,key:state.welcome.key};
  };
  const old=await join(welcome.invites.a);
  const plan=side=>({type:"plan",rev:0,version:0,ready:true,op:"plan000"+side,reserves:[],
    units:[{...board.pieces[0],side,id:side,label:"Privado-"+side}]});
  old.guest.send(plan("a"));await old.guest.read("state");
  host.send(plan("c"));await host.read("state");
  server.stop();await once(server,"close");server=await launch({dir});
  host=await connect(server);
  host.send({type:"resume",room:welcome.id,key:welcome.key});
  const restored=await host.read("state");
  assert.ok(restored.secret.ready);
  assert.ok(!JSON.stringify(restored).includes("Privado-a"));
  host.send({type:"remove",side:"a"});
  const fresh=await host.read("invite");
  assert.notEqual(fresh.invites.a,welcome.invites.a);
  const rejected=await connect(server);
  rejected.send({type:"resume",room:welcome.id,key:old.key});
  await rejected.read("end");
  const replacement=await join(fresh.invites.a);
  const red=await join(fresh.invites.b);
  red.guest.send(plan("b"));await red.guest.read("state");
  host.send({type:"remove",side:"a",reveal:true});
  await replacement.guest.read("end");
  const reveal=await host.read("state");
  assert.equal(reveal.secret,undefined);
  assert.deepEqual(reveal.board.pieces.map(p=>p.id).sort(),["b","c"]);
  assert.deepEqual((await red.guest.read("state")).board,reveal.board);
});
test("mando aliado voluntario, sin prestar el personaje ni el movimiento",()=>{
  const board=clean({...start(),players:3,sequential:true});
  board.pieces[0].character=true;board.pieces[0].tipo="General";
  board.pieces[2].side="c";
  const room={board,rev:0,barrier:0,changed:{}};
  const order={type:"order",rev:0,leader:"u0",ids:["u2"],base:9,adjustment:0,override:true};
  assert.throws(()=>play(room,"a",order));
  board.sharedCommand=true;
  assert.throws(()=>play(room,"c",order));
  assert.throws(()=>play(room,"a",{...order,ids:["u2","u3"]}));
  assert.throws(()=>play(room,"a",{type:"move",rev:0,id:"u2",dx:1,dy:0}));
  assert.equal(play(room,"a",order).board.turn.orders.length,1);
  room.board=play(room,"a",{type:"handoff",rev:0}).board;
  assert.throws(()=>play(room,"a",order));
});

test("reglas de mesa y condiciones de victoria requieren anfitrión y acuerdo",()=>{
  const room={board:clean(start()),rev:0,host:"a"};
  for(const meta of [{variants:{descent:true,heavy:true}},{terms:{limit:6,thresholds:{a:25,b:25}}}]){
    const patch={type:"patch",rev:0,put:[],remove:[],meta};
    assert.throws(()=>play(room,"b",patch));
    const {board,agreement}=play(room,"a",patch);
    assert.ok(agreement);
    for(const key of Object.keys(meta))assert.deepEqual(board[key],meta[key]);
  }
});
test("la sala guarda peana grande, confusión y objetivos fijados al lanzar",()=>{
  const board=start();
  Object.assign(board.pieces[0],{depth:6,front:4,stands:1,confused:true,status:"En combate"});
  const room={board:clean(board),rev:0,host:"a"};
  const next=play(room,"a",{type:"phase",phase:1,rev:0}).board;
  assert.equal(next.pieces[0].depth,6);assert.ok(!next.pieces[0].confused);
  assert.equal(next.pieces[0].status,"En combate");
  const cast=play({...room,board:next},"a",{type:"spell",rev:0,
    spell:{army:"empire",id:"ball-of-flame",modifier:1,from:"A",to:"B",caster:"u0",end:{x:12,y:68}}}).board;
  assert.equal(cast.turn.casts[0].caster,"u0");
  assert.ok(cast.turn.casts[0].targets.includes("u50"));
  assert.ok(!cast.turn.casts[0].targets.includes("u51"));
});

test("regreso: la sala valida dueño, tirada única y aterrizaje sin aceptar coordenadas del cliente",()=>{
  const b=start();
  b.pieces=[
    {...b.pieces[0],id:"fly",pace:100,x:40,y:20,stands:1},
    {...b.pieces[1],id:"hero",character:true,tipo:"Héroe",x:40,y:80},
    {...b.pieces[50],id:"foe",character:true,tipo:"General",x:120,y:80}
  ];
  const room={board:clean(b),host:"a",rev:0,barrier:0,changed:{}};
  const roll={type:"dice",count:1,target:4,incident:{unit:"fly",kind:"home"},rev:0};
  const move={type:"home",id:"fly",leader:"hero",x:101,y:77,rev:0};
  assert.throws(()=>play(room,"b",roll));
  assert.throws(()=>play(room,"a",move));
  room.board=play(room,"a",roll).board;
  const die=room.board.rolls[0].dados[0];
  assert.throws(()=>play(room,"a",roll));
  assert.throws(()=>play(room,"b",move));
  assert.throws(()=>play(room,"a",{...move,leader:"foe"}));
  room.board=play(room,"a",move).board;
  assert.equal(room.board.pieces[0].x,40);
  assert.equal(room.board.pieces[0].y,Math.min(20+10*die,77.75));
  assert.throws(()=>play(room,"a",move));
  const result=play(room,"a",{type:"move",id:"fly",dx:7,dy:0,rev:0});
  assert.equal(result.board.pieces[0].x,47);
});

test("tutorial: vídeo por rangos, descarga y capturas sin exponer el montaje local",async t=>{
  const server=await launch();
  t.after(()=>server.close());
  const url="http://127.0.0.1:"+server.address().port+"/";
  const video=url+"assets/tutorial/warmaster.mp4";
  const head=await fetch(video,{method:"HEAD"});
  const size=Number(head.headers.get("content-length"));
  assert.ok(size>1000000);
  assert.equal(head.headers.get("content-type"),"video/mp4");
  for(const [range,start,end] of [["0-1",0,1],["-12",size-12,size-1],[(size-5)+"-",size-5,size-1]]){
    const res=await fetch(video,{headers:{Range:"bytes="+range}});
    assert.equal(res.status,206);
    assert.equal(res.headers.get("content-range"),"bytes "+start+"-"+end+"/"+size);
    assert.equal((await res.arrayBuffer()).byteLength,end-start+1);
  }
  assert.equal((await fetch(video,{headers:{Range:"bytes="+size+"-"}})).status,416);
  for(const lang of ["","-en","-pt"]){
    for(const file of ["hero"+lang+".jpg","warmaster"+lang+".srt"])assert.equal((await fetch(url+"assets/tutorial/"+file)).status,200);
    const fragment=await fetch(url+"assets/tutorial/warmaster"+lang+".mp4",{headers:{Range:"bytes=4-7"}});
    assert.equal(fragment.status,206);
    assert.equal(await fragment.text(),"ftyp");
  }
  assert.equal((await fetch(url+"assets/tutorial/warmaster-other.mp4")).status,404);
  assert.equal((await fetch(url+"tutorial-local/Guion.md")).status,404);
});

test("armadura por salva sin historial, validación de dificultad y resolución única",()=>{
  const room={rev:0,board:clean(start())};
  room.board.turn.fire=[5,6].map((armour,i)=>({salvo:i+1,source:"u0",target:"u51",pending:true,phase:0,hits:2,armour,range:30,distance:22}));
  const save={type:"dice",count:2,target:5,rev:0,shot:{source:"u0",target:"u51",save:true,salvo:1}};
  assert.throws(()=>play(room,"b",{...save,target:6}));
  room.board=play(room,"b",save).board;
  assert.throws(()=>play(room,"a",save));
  assert.ok(room.board.turn.fire[1].pending);
  const next=play(room,"a",{...save,target:6,shot:{...save.shot,salvo:2}}).board;
  assert.ok(!next.turn.fire.some(r=>r.pending));
  assert.equal(next.rolls[0].shot.distance,22);
});
test("espectadores sin plaza ni datos privados, expulsión y despliegue secreto",async t=>{
  const server=await launch();t.after(()=>server.stop());
  for(const secret of [false,true]){
    const a=await connect(server),board=start();
    board.notes=[{text:"NO PUBLICAR",round:1,side:"a",due:null}];
    a.send({type:secret?"createPrivate":"create",board});
    const {welcome}=await a.read("state");
    a.send({type:"audience",enable:true});
    const {link}=await a.read("viewers");
    const invite={type:"watch",room:welcome.id,link};
    const watcher=await connect(server);watcher.send(invite);
    const view=await watcher.read("view");
    if(secret)assert.deepEqual(view,{kind:"view",secret:true,rev:0});
    else{
      assert.equal(view.board.pieces.length,100);
      assert.ok(!view.board.notes&&!view.welcome&&!view.board.checkpoint);
      a.send({type:"move",op:"examplemove",id:"u0",dx:1,dy:0,rev:0});
      assert.equal((await watcher.read("view")).board.pieces[0].x,13);
    }
    await a.read("viewers");
    const bad=await connect(server);bad.send(invite);await bad.read("view");
    bad.send({type:"move",op:"cantmove",id:"u0",dx:1,dy:0,rev:1});
    await bad.read("end");
    a.send({type:"audience",enable:false});await watcher.read("end");
    const late=await connect(server);late.send(invite);await late.read("end");
    a.send({type:"close"});await a.read("end");
  }
});
