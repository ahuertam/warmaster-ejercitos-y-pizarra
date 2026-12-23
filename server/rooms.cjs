"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {WebSocketServer}=require("ws");
const {clean,play}=require("./game.cjs");
const token=()=>crypto.randomBytes(24).toString("base64url");
const send=(s,data)=>{if(s?.readyState===1)s.send(JSON.stringify(data))};
function serve(req,res){
  const file=req.url.split("?")[0].slice(1)||"index.html";
  const mime={html:"text/html",js:"text/javascript",css:"text/css",webmanifest:"application/manifest+json",svg:"image/svg+xml",jpg:"image/jpeg",png:"image/png",mp3:"audio/mpeg"};
  if(!/^(index\.html|sw\.js|manifest\.webmanifest|(css|js|assets)\/[\w-]+\.\w+)$/.test(file)){
    res.writeHead(404);res.end();return;
  }
  fs.readFile(path.join(__dirname,"..",file),(err,data)=>{
    res.writeHead(err?404:200,{"Content-Type":mime[file.split(".").pop()]||"application/octet-stream"});
    res.end(err?"":data);
  });
}
function createServer({origins=[],dir=null,now=Date.now,maxRooms=100}={}){
  const server=http.createServer(serve);
  const ws=new WebSocketServer({noServer:true,maxPayload:2200000,perMessageDeflate:false});
  const rooms=new Map();
  const file=id=>path.join(dir,id+".json");
  function save(r){
    if(!dir)return;
    const dest=file(r.data.id);
    fs.writeFileSync(dest+".tmp",JSON.stringify(r.data),{mode:0o600});
    fs.renameSync(dest+".tmp",dest);
  }
  function load(data){
    const r={data,seats:{},locks:new Map()};
    rooms.set(data.id,r);return r;
  }
  if(dir){
    fs.mkdirSync(dir,{recursive:true,mode:0o700});
    for(const name of fs.readdirSync(dir))if(/^[\w-]{32}\.json$/.test(name)){
      const data=JSON.parse(fs.readFileSync(path.join(dir,name),"utf8"));
      if(data.id+".json"===name)load(data);
    }
  }
  server.on("upgrade",(req,socket,head)=>{
    const origin=req.headers.origin;
    const local=["localhost","127.0.0.1"].map(h=>"http://"+h+":"+server.address().port);
    if(req.url!=="/rooms"||![...local,...origins].includes(origin)||ws.clients.size>=300)return socket.destroy();
    ws.handleUpgrade(req,socket,head,s=>ws.emit("connection",s));
  });
  const all=r=>Object.values(r.seats);
  const broadcast=(r,msg)=>all(r).forEach(s=>send(s,msg));
  function status(r){
    broadcast(r,{kind:"status",online:Object.keys(r.seats),names:r.data.names});
  }
  function state(r,s,extra={}){
    const {board,rev,last}=r.data;
    send(s,{kind:"state",board,rev,last,...extra});
  }
  function seat(r,s,side){
    const old=r.seats[side];
    s.room=r;s.side=side;r.seats[side]=s;
    if(old&&old!==s){send(old,{kind:"end",message:"Plaza abierta en otra pestaña"});old.close()}
    const {id,keys,host,invite,expires}=r.data;
    state(r,s,{welcome:{id,key:keys[side],side,host:host===side,invite:host===side?invite:null,expires}});
    status(r);
  }
  function reject(s,message){
    send(s,{kind:"end",message});s.close();
  }
  function drop(r){
    if(dir)fs.rmSync(file(r.data.id),{force:true});
    rooms.delete(r.data.id);
    for(const s of [...all(r),r.waiting].filter(Boolean))reject(s,"Sala cerrada");
  }
  function expire(){
    for(const r of rooms.values()){
      if(now()-r.data.updated>7*86400000){drop(r);continue}
      if(r.waiting&&now()>r.data.expires){reject(r.waiting,"Invitación caducada");r.waiting=null}
      if(r.proposal&&now()>r.proposal.until)cancel(r);
    }
  }
  function cancel(r){
    r.proposal=null;
    for(const s of all(r))state(r,s,{message:"Cambio cancelado"});
  }
  function enter(s,d){
    const alias=String(d.name||"").trim().slice(0,32)||"Jugador";
    if(d.type==="create"){
      if(rooms.size>=maxRooms)return reject(s,"Servidor lleno");
      const side=d.side==="b"?"b":"a";
      const r=load({id:token(),host:side,keys:{[side]:token()},names:{[side]:alias},invite:token(),expires:now()+900000,
        board:clean(d.board),updated:now(),rev:0,barrier:0,changed:{},seen:[],last:"Mesa creada"});
      save(r);seat(r,s,side);return;
    }
    const r=rooms.get(d.room);
    if(!r)return reject(s,"Sala no disponible");
    if(d.type==="resume"){
      const side=Object.keys(r.data.keys).find(k=>r.data.keys[k]===d.key);
      if(!side)return reject(s,"Plaza no válida");
      seat(r,s,side);return;
    }
    if(d.type!=="join"||!d.invite||d.invite!==r.data.invite||now()>=r.data.expires||r.waiting||!r.seats[r.data.host])
      return reject(s,"Invitación caducada, usada o anfitrión ausente");
    s.wait=r;s.alias=alias;r.waiting=s;s.request=token();
    send(s,{kind:"waiting"});
    send(r.seats[r.data.host],{kind:"request",name:alias,request:s.request});
  }
  function commit(r,s,d,result){
    const prev=r.data;
    if(Buffer.byteLength(JSON.stringify(result.board))>1999900)throw new Error("Mesa demasiado grande");
    const rev=prev.rev+1;
    const labels={move:"movimiento",patch:"edición",dice:"dados",order:"mando",phase:"fase",pass:"paso de turno",replace:"mesa",setup:"despliegue"};
    const next={...prev,rev,updated:now(),board:result.board,last:prev.names[s.side]+" · "+labels[d.type],
      seen:[...prev.seen,d.op].slice(-256),changed:{...prev.changed}};
    if(d.type==="move"){
      const p=next.board.pieces.find(p=>p.id===d.id);
      for(const q of next.board.pieces)if(p===q||p.brigade&&p.brigade===q.brigade)next.changed[q.id]=rev;
    }else{next.barrier=rev;next.changed={}}
    r.data=next;
    try{save(r)}catch{r.data=prev;throw new Error("Fallo al guardar la sala")}
    for(const peer of all(r))state(r,peer,{op:d.op,actor:s.side,roll:["dice","order"].includes(d.type)});
  }
  function processMessage(s,d){
    if(!s.room){if(!s.wait)enter(s,d);return}
    const r=s.room,m=r.data,host=m.host===s.side;
    if(r.seats[s.side]!==s||!rooms.has(m.id))return;
    const peer=all(r).find(p=>p!==s);
    if(d.type==="close"&&host)return drop(r);
    if(d.type==="remove"&&host&&Object.keys(m.keys).length===2){
      if(r.proposal)cancel(r);
      const side=s.side==="a"?"b":"a";
      delete m.keys[side];delete m.names[side];
      if(peer){
        delete r.seats[side];
        reject(peer,"El anfitrión ha retirado tu plaza");
      }
      r.locks.clear();status(r);d.type="renew";
    }
    if(d.type==="renew"&&host&&Object.keys(m.keys).length===1){
      if(r.waiting)reject(r.waiting,"Invitación revocada");
      r.waiting=null;m.invite=token();m.expires=now()+900000;save(r);
      send(s,{kind:"invite",invite:m.invite,expires:m.expires});return;
    }
    if(d.type==="admit"&&host&&r.waiting&&d.request===r.waiting.request){
      const guest=r.waiting;r.waiting=null;
      if(!d.yes||now()>=m.expires||guest.readyState!==1)return reject(guest,"Solicitud no aceptada");
      const side=s.side==="a"?"b":"a";
      guest.wait=null;m.invite=null;m.names[side]=guest.alias;m.keys[side]=token();save(r);
      seat(r,guest,side);send(s,{kind:"invite",invite:null});return;
    }
    if(d.type==="decide"){
      const p=r.proposal;
      if(!p||s===p.s||d.op!==p.d.op)return;
      if(!d.yes||now()>p.until)return cancel(r);
      r.proposal=null;return commit(r,p.s,p.d,p.result);
    }
    if(d.type==="signal"){
      if(typeof d.path==="string"&&d.path.length<=20000&&/^[MLZmlz0-9., e+-]*$/.test(d.path))send(peer,{kind:"signal",path:d.path});
      return;
    }
    const pieces=m.board.pieces;
    const unit=pieces.find(p=>p.id===d.id);
    const group=unit?pieces.filter(p=>p===unit||unit.brigade&&p.brigade===unit.brigade):[];
    const busy=id=>{const lock=r.locks.get(id);return lock&&lock.until>now()&&lock.s!==s};
    if(d.type==="release"){
      for(const [id,l] of r.locks)if(l.s===s)r.locks.delete(id);
      send(peer,{kind:"ghost"});return;
    }
    if(d.type==="drag"){
      if(!unit||unit.kind==="unit"&&unit.side!==s.side||unit.kind==="terrain"&&m.board.terrainLocked||
         group.some(p=>busy(p.id))||![d.dx,d.dy].every(v=>Number.isFinite(v)&&Math.abs(v)<500))return;
      for(const p of group)r.locks.set(p.id,{s,until:now()+3000});
      send(peer,{kind:"ghost",ids:group.map(p=>p.id),dx:d.dx,dy:d.dy});return;
    }
    if(!/^[a-zA-Z0-9_-]{8,80}$/.test(d.op||"")||typeof d.op!=="string")throw new Error("Operación inválida");
    if(m.seen.includes(d.op))return state(r,s,{op:d.op});
    if(r.proposal)throw new Error("Hay un cambio pendiente");
    if(d.type==="move"&&group.some(p=>busy(p.id))||d.type==="patch"&&[...d.remove,...d.put.map(p=>p.id)].some(busy))
      throw new Error("Pieza reservada");
    const result=play(m,s.side,d);
    if(result.agreement&&Object.keys(m.keys).length===2){
      if(!peer)throw new Error("Espera a que vuelva el rival");
      r.proposal={s,d,result,until:now()+30000};
      send(peer,{kind:"proposal",op:d.op,reason:result.agreement});
      send(s,{kind:"waiting"});return;
    }
    commit(r,s,d,result);
  }
  ws.on("connection",s=>{
    s.alive=true;s.on("pong",()=>s.alive=true);
    let start=now(),count=0;
    s.on("error",()=>s.terminate());
    s.on("message",raw=>{
      if(now()-start>=1000){count=0;start=now()}
      if(++count>60)return s.terminate();
      try{processMessage(s,JSON.parse(raw.toString()))}catch(err){
        if(!s.room)return reject(s,"No se pudo abrir la sala");
        state(s.room,s,{message:err instanceof TypeError?"Acción inválida":err.message.slice(0,120)});
      }
    });
    s.on("close",()=>{
      if(s.wait?.waiting===s)s.wait.waiting=null;
      const r=s.room;
      if(!r||r.seats[s.side]!==s)return;
      delete r.seats[s.side];
      for(const [id,l] of r.locks)if(l.s===s)r.locks.delete(id);
      if(r.proposal)cancel(r);
      if(s.side===r.data.host&&r.waiting){reject(r.waiting,"Anfitrión desconectado");r.waiting=null}
      status(r);
    });
  });
  expire();
  const timer=setInterval(()=>{
    expire();
    for(const s of ws.clients){
      if(!s.alive||!s.room&&!s.wait)s.terminate();
      else{s.alive=false;s.ping()}
    }
  },15000);
  server.on("close",()=>clearInterval(timer));
  server.stop=()=>{for(const s of ws.clients)s.terminate();server.close()};
  server.expire=expire;
  return server;
}
module.exports=createServer;
if(require.main===module){
  const port=Number(process.env.PORT||8787);
  createServer({origins:(process.env.ORIGINS||"").split(",").filter(Boolean),dir:process.env.ROOM_DIR||path.join(__dirname,".rooms")})
    .listen(port,process.env.HOST||"127.0.0.1",()=>console.log("Warmaster · puerto",port));
}
