"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {WebSocketServer}=require("ws");
const {clean,play}=require("./game.cjs");
const token=()=>crypto.randomBytes(24).toString("base64url");
const {codes}=require("../js/assist");
function send(s,data){
  if(s?.readyState!==1)return;
  const code=codes.get(data.message||data.reason);
  s.send(JSON.stringify(code?{...data,code}:data));
}
function serve(req,res){
  const file=req.url.split("?")[0].slice(1)||"index.html";
  if(/^assets\/tutorial\/warmaster(?:-en|-pt)?\.mp4$/.test(file))return serveVideo(req,res,path.join(__dirname,"..",file));
  const mime={html:"text/html",js:"text/javascript",css:"text/css",webmanifest:"application/manifest+json",svg:"image/svg+xml",jpg:"image/jpeg",png:"image/png",mp3:"audio/mpeg",srt:"application/x-subrip"};
  if(!/^(index\.html|sw\.js|manifest\.webmanifest|(css|js|assets)\/[\w-]+\.\w+|assets\/tutorial\/([\w-]+\.jpg|warmaster(?:-en|-pt)?\.srt))$/.test(file)){
    res.writeHead(404);res.end();return;
  }
  fs.readFile(path.join(__dirname,"..",file),(err,data)=>{
    res.writeHead(err?404:200,{"Content-Type":mime[file.split(".").pop()]||"application/octet-stream"});
    res.end(err?"":data);
  });
}
// Safari solicita fragmentos incluso para iniciar el vídeo. No cargar el MP4 entero en memoria.
function serveVideo(req,res,file){
  fs.stat(file,(error,stat)=>{
    if(error){res.writeHead(404);res.end();return}
    const size=stat.size,headers={"Content-Type":"video/mp4","Accept-Ranges":"bytes"};
    const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||"");
    let start=0,end=size-1;
    if(range){
      start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
      if(range[1]&&range[2])end=Math.min(end,Number(range[2]));
      if(start>end){res.writeHead(416,{"Content-Range":"bytes */"+size});res.end();return}
      headers["Content-Range"]="bytes "+start+"-"+end+"/"+size;
    }
    res.writeHead(range?206:200,{...headers,"Content-Length":end-start+1});
    if(req.method==="HEAD")return res.end();
    const stream=fs.createReadStream(file,{start,end});
    res.on("close",()=>stream.destroy());
    stream.on("error",()=>res.destroy()).pipe(res);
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
    const r={data,seats:{},locks:new Map(),queue:[],viewers:new Set()};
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
  // Hasta cuatro plazas: Azul y Rojo, más Verde y Morado si la mesa admite 3 o 4 jugadores.
  const battle=require("../js/battle");
  const sidesOf=board=>battle.players.slice(0,board.players||2);
  const others=(r,s)=>all(r).filter(p=>p!==s);
  // Siguiente plaza libre: primero el jefe rival, después los aliados.
  function freeSide(m){
    const free=sidesOf(m.board).filter(x=>!m.keys[x]);
    const rank=x=>(battle.allied(x,m.host)?2:0)+(["a","b"].includes(x)?0:1);
    return free.sort((x,y)=>rank(x)-rank(y))[0]||null;
  }
  const seatsLeft=m=>sidesOf(m.board).some(x=>!m.keys[x]);
  // El enlace principal se conserva para clientes de dos plazas anteriores.
  function invitations(m,renew=false){
    const first=freeSide(m),legacy=!m.invites&&m.invite;
    const free=sidesOf(m.board).filter(x=>!m.keys[x]);
    if(renew){m.invites={};m.expires=now()+900000}
    m.invites=Object.fromEntries(free.map(x=>[x,m.invites?.[x]||(x===first&&legacy)||token()]));
    m.invite=m.invites[first]||null;
    return {invite:m.invite,invites:m.invites,expires:m.expires};
  }
  function notifyLinks(r){
    const m=r.data;
    send(r.seats[m.host],{kind:"invite",...invitations(m)});
  }
  function nextRequest(r){
    if(r.waiting)return;
    const s=r.waiting=r.queue.shift();
    if(s)send(r.seats[r.data.host],{kind:"request",name:s.alias,side:s.slot,request:s.request});
  }
  function clearRequests(r,reason){
    for(const s of [r.waiting,...r.queue].filter(Boolean)){s.wait=null;reject(s,reason)}
    r.queue=[];r.waiting=null;
    send(r.seats[r.data.host],{kind:"withdrawn"});
  }
  function prepared(m,side){
    const rest=sidesOf(m.board).filter(x=>x!==side);
    return rest.every(x=>m.keys[x]&&m.plans[x].ready);
  }
  function status(r){
    broadcast(r,{kind:"status",online:Object.keys(r.seats),names:r.data.names});
  }
  // Antes de la revelación la mesa pública solo contiene terreno.
  // El plan privado se reconstruye únicamente para el dueño de la plaza.
  function privateView(data,side){
    const plan=data.plans[side];
    return {...data.board,pieces:[...data.board.pieces,...plan.units],reserves:plan.reserves};
  }
  // Solo sale la mesa confirmada. Durante el despliegue secreto no se publica ninguna pieza.
  const visibleFields=["id","kind","x","y","rot","label","side","army","artId","tipo","character","formation","layout","poses","front","depth","stands","brigade","hits","status","confused","token","length","terrain","shape","section","w","h","color","blob","breadth","path","sceneryAlt","treatment","impassable"];
  function publicState(r){
    const {board,rev,plans}=r.data;
    if(plans)return {kind:"view",secret:true,rev};
    const {w,h,landscape,groundColor,showGrid,turn}=board;
    const pieces=board.pieces.map(p=>Object.fromEntries(visibleFields.filter(k=>p[k]!==undefined).map(k=>[k,p[k]])));
    return {kind:"view",rev,board:{w,h,landscape,groundColor,showGrid,pieces,nombre:"",fallen:[],rolls:[],
      turn:{starter:turn.starter,passed:turn.passed,round:turn.round,active:turn.active,phase:turn.phase,orders:[]}}};
  }
  function viewStatus(r){
    send(r.seats[r.data.host],{kind:"viewers",count:r.viewers.size,link:r.link||null,until:r.until});
  }
  function revoke(r){
    r.link=null;
    for(const s of r.viewers)reject(s,"Acceso de espectador finalizado");
    r.viewers.clear();
  }
  function state(r,s,extra={}){
    const {board,rev,last}=r.data;
    const plans=r.data.plans;
    if(!plans)return send(s,{kind:"state",board,rev,last,action:r.data.action,...extra});
    const own=plans[s.side];
    // «peer»: todos los demás jugadores con plaza han confirmado su plan.
    send(s,{kind:"state",board:privateView(r.data,s.side),rev,last,...extra,
      secret:{version:own.version,ready:own.ready,peer:prepared(r.data,s.side)}});
  }
  function seat(r,s,side){
    const old=r.seats[side];
    s.room=r;s.side=side;r.seats[side]=s;
    if(old&&old!==s){send(old,{kind:"end",message:"Plaza abierta en otra pestaña"});old.close()}
    const {id,keys,host}=r.data;
    state(r,s,{welcome:{assistant:true,watch:true,id,key:keys[side],side,host:host===side,...(host===side?invitations(r.data):{invite:null})}});
    while(r.viewers.size&&r.viewers.size+Object.keys(r.data.keys).length>4){
      const guest=r.viewers.values().next().value;
      r.viewers.delete(guest);reject(guest,"Plaza reservada para un jugador");
    }
    if(r.link||r.viewers.size)viewStatus(r);
    status(r);
  }
  function reject(s,message){
    send(s,{kind:"end",message});s.close();
  }
  function drop(r){
    if(dir)fs.rmSync(file(r.data.id),{force:true});
    rooms.delete(r.data.id);revoke(r);
    for(const s of [...all(r),r.waiting,...r.queue].filter(Boolean))reject(s,"Sala cerrada");
  }
  function expire(){
    for(const r of rooms.values()){
      if(now()-r.data.updated>7*86400000){drop(r);continue}
      if(r.waiting&&now()>r.data.expires){
        clearRequests(r,"Invitación caducada");
      }
      if(r.proposal&&now()>r.proposal.until)cancel(r);
    }
  }
  function cancel(r){
    clearTimeout(r.proposal?.timer);
    r.proposal=null;
    for(const s of all(r))state(r,s,{message:"Cambio cancelado",cancelled:true});
  }
  function enter(s,d){
    const alias=String(d.name||"").trim().slice(0,32)||"Jugador";
    if(d.type==="create"||d.type==="createPrivate"){
      if(rooms.size>=maxRooms)return reject(s,"Servidor lleno");
      const board=clean(d.board),side=d.side||"a";
      if(!sidesOf(board).includes(side))return reject(s,"Plaza no válida");
      const r=load({id:token(),host:side,keys:{[side]:token()},names:{[side]:alias},invite:token(),expires:now()+900000,
        board,updated:now(),rev:0,barrier:0,changed:{},seen:[],last:"Mesa creada"});
      if(d.type==="createPrivate"){
        const b=r.data.board;
        const plan=()=>({units:[],reserves:[],version:0,ready:false});
        r.data.plans={a:plan(),b:plan(),c:plan(),d:plan()};
        r.data.plans[side].units=b.pieces.filter(p=>p.kind==="unit"&&p.side===side);
        r.data.plans[side].reserves=(b.reserves||[]).filter(p=>p.side===side);
        r.data.board=clean({w:b.w,h:b.h,nombre:b.nombre,landscape:b.landscape,groundColor:b.groundColor,
          alliedLayout:b.alliedLayout,sceneRef:b.sceneRef,sceneName:b.sceneName,sceneNotes:b.sceneNotes,terrainLocked:b.terrainLocked,showGrid:b.showGrid,players:b.players,sharedCommand:b.sharedCommand,battlePlans:b.battlePlans,variants:b.variants,terms:b.terms,sequential:b.sequential,
          cost:b.cost?{...b.cost,history:[]}:undefined,pieces:b.pieces.filter(p=>p.kind==="terrain"||b.cost?.ids.includes(p.id)&&p.kind==="marker"),fallen:[],rolls:[],turn:require("../js/battle").firstTurn()});
      }
      invitations(r.data);save(r);seat(r,s,side);return;
    }
    const r=rooms.get(d.room);
    if(!r)return reject(s,"Sala no disponible");
    if(d.type==="watch"){
      if(!r.link||d.link!==r.link||now()>=r.until||!r.seats[r.data.host]||
         r.viewers.size+Object.keys(r.data.keys).length>=4)return reject(s,"Enlace caducado o sala llena");
      s.viewing=r;r.viewers.add(s);send(s,publicState(r));viewStatus(r);return;
    }
    if(d.type==="resume"){
      const side=Object.keys(r.data.keys).find(k=>r.data.keys[k]===d.key);
      if(!side)return reject(s,"Plaza no válida");
      seat(r,s,side);return;
    }
    const slot=Object.entries(invitations(r.data).invites).find(([,link])=>link===d.invite)?.[0];
    if(d.type!=="join"||!slot||now()>=r.data.expires||!r.seats[r.data.host]||
       [r.waiting,...r.queue].some(p=>p?.slot===slot))
      return reject(s,"Invitación caducada, usada o anfitrión ausente");
    s.wait=r;s.alias=alias;s.slot=slot;s.request=token();
    send(s,{kind:"waiting"});
    r.queue.push(s);nextRequest(r);
  }
  function commit(r,s,d,result){
    const prev=r.data;
    if(Buffer.byteLength(JSON.stringify(result.board))>1999900)throw new Error("Mesa demasiado grande");
    const rev=prev.rev+1;
    const labels={settle:"resolución manual",home:"regreso",move:"movimiento",patch:"edición",dice:"dados",spell:"hechizo",order:"mando",phase:"fase",pass:"paso de turno",handoff:"mando aliado",replace:"mesa",setup:"despliegue"};
    const next={...prev,rev,updated:now(),board:result.board,last:prev.names[s.side]+" · "+labels[d.type],
      seen:[...prev.seen,d.op].slice(-256),changed:{...prev.changed}};
    next.action={player:prev.names[s.side],verb:labels[d.type]};
    // Jugadas propias desde la última acción del rival, para deshacer sin aprobación.
    const mine={streak:0,undone:0,...prev.streak?.[s.side]};
    if(d.reason==="undo")Object.assign(mine,{streak:Math.max(0,mine.streak-1),undone:mine.undone+1});
    else if(d.reason==="redo")Object.assign(mine,{streak:mine.streak+1,undone:Math.max(0,mine.undone-1)});
    // Solo las jugadas que dejan una entrada en deshacer alargan la racha.
    else if(d.type==="move"||d.type==="patch"&&d.recorded===true)Object.assign(mine,{streak:mine.streak+1,undone:0});
    // Cualquier jugada de otro jugador corta la racha de los demás.
    next.streak={[s.side]:mine};
    if(result.reveal){delete next.action;delete next.plans;next.last="Despliegue revelado"}
    // Si el anfitrión amplía la mesa a más jugadores, se abre una invitación para la plaza nueva.
    const resized=(result.board.players||2)!==(prev.board.players||2);
    if(resized)invitations(next,now()>=next.expires);
    if(d.type==="move"){
      const p=next.board.pieces.find(p=>p.id===d.id);
      for(const q of next.board.pieces)if(p===q||p.brigade&&p.brigade===q.brigade)next.changed[q.id]=rev;
    }else{next.barrier=rev;next.changed={}}
    r.data=next;
    try{save(r)}catch{r.data=prev;throw new Error("Fallo al guardar la sala")}
    for(const peer of all(r))state(r,peer,{op:d.op,actor:s.side,...(d.reason==="undo"?{undo:true}:{}),roll:["dice","order","spell"].includes(d.type)});
    if(r.viewers.size){
      const frame=publicState(r);
      for(const viewer of r.viewers){
        if(viewer.bufferedAmount>4000000)viewer.terminate();
        else send(viewer,frame);
      }
    }
    if(resized){if(r.waiting)clearRequests(r,"Invitación revocada");notifyLinks(r)}
  }
  function updatePlan(r,s,d){
    const m=r.data,side=s.side,old=m.plans[side];
    if(d.type!=="plan"||d.rev!==m.rev||d.version!==old.version||typeof d.ready!=="boolean")throw new Error("Plan no válido");
    const plan={...old,ready:d.ready,version:old.version+1};
    if(old.ready){
      if(d.ready)throw new Error("Plan no válido");
    }else{
      if(!Array.isArray(d.units)||!Array.isArray(d.reserves)||
        ![...d.units,...d.reserves].every(p=>p.kind==="unit"&&p.side===side)||
        d.ready&&!d.units.length)throw new Error("Plan no válido");
      const b=clean({...m.board,pieces:[...m.board.pieces,...d.units],reserves:d.reserves});
      plan.units=b.pieces.filter(p=>p.kind==="unit");plan.reserves=b.reserves||[];
      if(Buffer.byteLength(JSON.stringify(b))>1999900)throw new Error("Mesa demasiado grande");
    }
    const next={...m,updated:now(),plans:{...m.plans,[side]:plan},seen:[...m.seen,d.op].slice(-256)};
    // Se revela cuando todos los jugadores con plaza están listos y hay tropas de los dos equipos.
    // Con 3 o 4 jugadores se espera a que todas las plazas estén ocupadas.
    const seated=sidesOf(m.board).map(x=>m.keys[x]&&next.plans[x]);
    if(seated.every(p=>p&&p.ready)&&battle.sides.every(t=>Object.keys(m.keys).some(x=>battle.allied(x,t)&&next.plans[x].units.length))){
      const plans=Object.keys(m.keys).map(x=>next.plans[x]);
      const board=clean({...m.board,pieces:[...m.board.pieces,...plans.flatMap(p=>p.units)],reserves:plans.flatMap(p=>p.reserves)});
      return commit(r,s,d,{board,reveal:true});
    }
    r.data=next;
    try{save(r)}catch{r.data=m;throw new Error("Fallo al guardar la sala")}
    state(r,s,{op:d.op});
    // Cada jugador sabe si los demás (todos menos él) ya han confirmado.
    if(plan.ready!==old.ready)for(const peer of others(r,s)){
      send(peer,{kind:"prepared",ready:prepared(next,peer.side)});
    }
  }
  function processMessage(s,d){
    if(s.viewing)return reject(s,"Solo lectura");
    if(!s.room){if(!s.wait)enter(s,d);return}
    const r=s.room,m=r.data,host=m.host===s.side;
    if(r.seats[s.side]!==s||!rooms.has(m.id))return;
    const peers=others(r,s);
    if(d.type==="close"&&host)return drop(r);
    if(host&&d.type==="audience"){
      if(d.enable===true){r.link=token();r.until=now()+900000}
      else revoke(r);
      viewStatus(r);return;
    }
    // El anfitrión retira una plaza: la indicada o, si solo hay un invitado, la suya.
    const guests=Object.keys(m.keys).filter(x=>x!==s.side);
    const target=guests.includes(d.side)?d.side:guests.length===1?guests[0]:null;
    if(d.type==="remove"&&host&&target){
      if(r.proposal)cancel(r);
      const side=target,peer=r.seats[side];
      if(m.plans){
        m.plans[side]={units:[],reserves:[],ready:false,version:0};

      }
      delete m.keys[side];delete m.names[side];
      if(peer){
        delete r.seats[side];
        reject(peer,"El anfitrión ha retirado tu plaza");
      }
      r.locks.clear();
      if(m.plans){
        for(const player of all(r))send(player,{kind:"prepared",ready:false});
        const remaining=Object.keys(m.keys).map(x=>m.plans[x]);
        if(d.reveal===true&&remaining.every(p=>p.ready)&&battle.sides.every(t=>Object.keys(m.keys).some(x=>battle.allied(x,t)))){
          const board=clean({...m.board,pieces:[...m.board.pieces,...remaining.flatMap(p=>p.units)],reserves:remaining.flatMap(p=>p.reserves)});
          commit(r,s,{type:"plan",op:token()},{board,reveal:true});
        }
      }
      invitations(r.data,now()>=r.data.expires);
      save(r);status(r);notifyLinks(r);return;
    }
    if(d.type==="renew"&&host&&seatsLeft(m)){
      if(r.waiting)clearRequests(r,"Invitación revocada");
      invitations(m,true);save(r);notifyLinks(r);return;
    }
    if(d.type==="admit"&&host&&r.waiting&&d.request===r.waiting.request){
      const guest=r.waiting,side=guest.slot;r.waiting=null;guest.wait=null;
      if(!d.yes||now()>=m.expires||guest.readyState!==1||!m.invites[side]||m.keys[side])
        reject(guest,"Solicitud no aceptada");
      else{
        m.names[side]=guest.alias;m.keys[side]=token();
        invitations(m);save(r);seat(r,guest,side);notifyLinks(r);
      }
      nextRequest(r);return;
    }
    if(m.plans){
      if(["release","drag","signal"].includes(d.type))return;
      if(typeof d.op!=="string"||!/^[a-zA-Z0-9_-]{8,80}$/.test(d.op))throw new Error("Operación inválida");
      if(m.seen.includes(d.op))return state(r,s,{op:d.op});
      return updatePlan(r,s,d);
    }
    if(d.type==="decide"){
      const p=r.proposal;
      if(!p||d.op!==p.d.op)return;
      // Quien propone puede retirar su propuesta, pero no aprobarla; tampoco su aliado.
      if(s===p.s){if(!d.yes)cancel(r);return}
      const rivals=Object.keys(m.keys).some(x=>!battle.allied(x,p.s.side));
      if(battle.allied(s.side,p.s.side)&&(rivals||!host)){if(!d.yes)cancel(r);return}
      if(!d.yes||now()>p.until)return cancel(r);
      clearTimeout(p.timer);r.proposal=null;return commit(r,p.s,p.d,p.result);
    }
    if(d.type==="signal"){
      if(typeof d.path==="string"&&d.path.length<=20000&&/^[MLZmlz0-9., e+-]*$/.test(d.path))for(const peer of peers)send(peer,{kind:"signal",path:d.path});
      return;
    }
    const pieces=m.board.pieces;
    const unit=pieces.find(p=>p.id===d.id);
    const group=unit?pieces.filter(p=>p===unit||unit.brigade&&p.brigade===unit.brigade):[];
    const busy=id=>{const lock=r.locks.get(id);return lock&&lock.until>now()&&lock.s!==s};
    if(d.type==="release"){
      for(const [id,l] of r.locks)if(l.s===s)r.locks.delete(id);
      for(const peer of peers)send(peer,{kind:"ghost"});return;
    }
    if(d.type==="drag"){
      if(!unit||unit.kind==="unit"&&unit.side!==s.side||unit.kind==="terrain"&&m.board.terrainLocked||
         group.some(p=>busy(p.id))||![d.dx,d.dy].every(v=>Number.isFinite(v)&&Math.abs(v)<500))return;
      for(const p of group)r.locks.set(p.id,{s,until:now()+3000});
      for(const peer of peers)send(peer,{kind:"ghost",ids:group.map(p=>p.id),dx:d.dx,dy:d.dy});return;
    }
    if(!/^[a-zA-Z0-9_-]{8,80}$/.test(d.op||"")||typeof d.op!=="string")throw new Error("Operación inválida");
    if(m.seen.includes(d.op))return state(r,s,{op:d.op});
    if(r.proposal)throw new Error("Hay un cambio pendiente");
    if(["move","home"].includes(d.type)&&group.some(p=>busy(p.id))||d.type==="patch"&&[...d.remove,...d.put.map(p=>p.id)].some(busy))
      throw new Error("Pieza reservada");
    const result=play(m,s.side,d);
    // Las propuestas las aprueba un jugador del equipo rival; si solo hay aliados sentados,
    // las del invitado las aprueba el anfitrión.
    const rivals=Object.keys(m.keys).some(x=>!battle.allied(x,s.side));
    const judges=rivals?peers.filter(p=>!battle.allied(p.side,s.side)):peers.filter(p=>p.side===m.host);
    if(result.agreement&&(rivals||!host)){
      if(!judges.length)throw new Error("Espera a que vuelva el rival");
      const proposal=r.proposal={s,d,result,until:now()+30000};
      proposal.timer=setTimeout(()=>{if(r.proposal===proposal)cancel(r)},30000);
      proposal.timer.unref?.();
      for(const peer of judges)send(peer,{kind:"proposal",op:d.op,reason:result.agreement});
      send(s,{kind:"waiting",op:d.op,reason:result.agreement,left:30000});return;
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
      if(s.viewing){
        if(s.viewing.viewers.delete(s))viewStatus(s.viewing);
        return;
      }
      // El anfitrión retira el aviso de solicitud si el invitado se marcha.
      if(s.wait?.waiting===s){
        s.wait.waiting=null;
        const host=s.wait.seats[s.wait.data.host];
        if(host)send(host,{kind:"withdrawn"});
        nextRequest(s.wait);
      }else if(s.wait)s.wait.queue=s.wait.queue.filter(other=>other!==s);
      const r=s.room;
      if(!r||r.seats[s.side]!==s)return;
      delete r.seats[s.side];
      for(const [id,l] of r.locks)if(l.s===s)r.locks.delete(id);
      if(r.proposal)cancel(r);
      if(s.side===r.data.host&&r.waiting)clearRequests(r,"Anfitrión desconectado");
      status(r);
    });
  });
  expire();
  const timer=setInterval(()=>{
    expire();
    for(const s of ws.clients){
      if(!s.alive||!s.room&&!s.wait&&!s.viewing)s.terminate();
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
