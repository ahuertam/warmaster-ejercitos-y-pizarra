"use strict";

// La sala mantiene una copia independiente del autoguardado local.
online=(()=>{
  const dialog=$("room-dialog"),key="wm-room:"+location.pathname;
  const state={get host(){return credentials?.host},active:false,side:null,translate,save,send,ghost,release};
  let socket,credentials,invite,links={},base,rev=0,connected=false,pending,timeout,retry,original,lastDrag=0,guests=[];
  let external=null;
  state.confirmed=()=>base;
  state.revision=()=>rev;
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const clean=b=>archive.read({format:"warmaster-battle",version:1,board:b});
  const message=text=>{$("room-message").textContent=tr(text)};
  function transmit(d){
    if(socket?.readyState!==1)return false;
    socket.send(JSON.stringify(d));return true;
  }
  function warn(text){
    message(text);
    if(!dialog.open&&!document.querySelector("dialog[open]"))notify(text);
  }
  function send(d){
    if(state.secret&&d.type!=="plan"){
      warn("Durante el despliegue secreto solo puedes preparar tus tropas.");
      queueMicrotask(()=>install(base));
      return false;
    }
    if(!connected||pending){
      warn(connected?"Espera la confirmación de la jugada.":"Sin conexión. Mesa en pausa.");
      queueMicrotask(()=>{if(state.active)install(base)});
      return false;
    }
    const op=uid();
    if(!transmit({...d,op,rev})){
      queueMicrotask(()=>{if(state.active)install(base)});
      return false;
    }
    pending=op;
    return true;
  }
  function save(raw){
    const intent=state.intent,reason=state.reason;
    state.intent=state.reason=null;
    if(intent&&!state.secret)return send(intent);
    try{
      const b=clean(raw);
      if(state.secret){
        const own=b.pieces.filter(p=>p.kind==="unit"&&p.side===state.side);
        const fixed=b.pieces.filter(p=>!own.includes(p));
        if(state.secret.ready||!equal(fixed,base.pieces.filter(p=>p.kind!=="unit"))||
          ["fallen","landscape","w","h","terrainLocked","showGrid","groundColor","battlePlans","variants","terms","turn","notes","bonus"].some(k=>!equal(b[k],base[k]))){
          warn("Durante el despliegue secreto solo puedes preparar tus tropas.");
          queueMicrotask(()=>install(base));return false;
        }
        return send({type:"plan",version:state.secret.version,units:own,reserves:b.reserves||[],ready:false});
      }
      const old=new Map(base.pieces.map(p=>[p.id,p]));
      const put=b.pieces.filter(p=>!equal(p,old.get(p.id)));
      const ids=new Set(b.pieces.map(p=>p.id));
      const remove=base.pieces.filter(p=>!ids.has(p.id)).map(p=>p.id);
      const meta={};
      for(const field of ["nombre","terrainLocked","showGrid","landscape","groundColor","fallen","reserves","bonus","notes","players","sequential","sharedCommand","battlePlans","variants","terms"]){
        if(!equal(base[field],b[field]))meta[field]=b[field]??(["variants","terms"].includes(field)?null:field==="bonus"?{a:0,b:0}:field==="groundColor"?null:field==="landscape"?"pradera":field==="players"?2:["sequential","sharedCommand","battlePlans"].includes(field)?false:[]);
      }
      if(["cost","w","h","turn","alliedLayout","sceneRef","sceneName","sceneNotes","checkpoint","rolls","setup"].some(k=>!equal(b[k],base[k]))||
        remove.some(id=>old.get(id).kind==="unit"&&old.get(id).side!==state.side)){
        return send({type:"replace",board:b});
      }
      if(!put.length&&!remove.length&&!Object.keys(meta).length)return true;
      // recorded: el cambio dejó una entrada nueva en deshacer. Cuenta para deshacer sin aprobación.
      return send({type:"patch",put,remove,meta,reason,...(!reason&&stable&&moves.size>stable.past.length?{recorded:true}:{})});
    }catch{
      warn("Cambio no válido para la sesión.");
      queueMicrotask(()=>install(base));return false;
    }
  }
  function install(snapshot){
    if(!snapshot)return;
    const prev=board.turn,resize=board.w!==snapshot.w||board.h!==snapshot.h;
    const moved=drag;
    board=structuredClone(snapshot);
    const lookup=p=>p?.id?board.pieces.find(x=>x.id===p.id):p;
    origin=lookup(origin);aim=lookup(aim);attacker=lookup(attacker);enemy=lookup(enemy);
    draft=draft.map(lookup).filter(Boolean);
    if(moved){
      const changed=moved.entries.some(e=>!equal(e.p,lookup(e.p)));
      if(changed||resize||prev.passed!==board.turn.passed)cancelDrag();
      else{
        moved.p=lookup(moved.p);
        for(const e of moved.entries)e.p=lookup(e.p);
      }
    }
    if(tool==="route"&&(resize||board.terrainLocked))resetSelection();
    if(!selPiece()||board.terrainLocked&&selPiece()?.kind==="terrain")selected=null;
    const editing=document.activeElement;
    const preserve=editing?.id==="piece-label"||editing?.id==="board-name";
    const text=preserve?editing.value:null;
    if(prev.passed!==board.turn.passed||resize)moves.clear();
    syncSize();$("board-name").value=board.nombre;
    renderBoard(false);renderDice();
    if(preserve)editing.value=text;
    if(resize)setZoom(1);
    if($("score-dialog").open)renderScore();
    if(prev.passed!==board.turn.passed||prev.phase!==board.turn.phase)reviewEffects();
  }
  $("room-secret").onchange=e=>$("secret-description").hidden=!e.target.checked;
  $("secret-ready").onclick=()=>{
    if(!state.secret)return;
    send({type:"plan",version:state.secret.version,units:base.pieces.filter(p=>p.kind==="unit"),
      reserves:base.reserves||[],ready:!state.secret.ready});
  };
  function translate(){
    const secret=state.secret;
    $("secret-bar").hidden=!secret;
    if(secret){
      $("secret-status").textContent=tr(secret.ready?"Plan confirmado":"Plan privado")+" · "+tr(secret.peer?"Rival listo":"Rival preparando");
      $("secret-ready").textContent=tr(secret.ready?"Reabrir plan":"Confirmar plan");
      $("secret-ready").disabled=!secret.ready&&!base.pieces.some(p=>p.kind==="unit");
    }
    $("room-open").textContent=tr(state.active?"Gestionar sala":"Jugar en línea");
    $("room-start").textContent=tr(external?"Solicitar plaza":"Crear sesión");
    if(state.active)$("room-status").textContent=connected?sideName(state.side)+" · "+rev:tr("Reconectando");
  }
  function controls(){
    const active=state.active;
    $("watch-controls").hidden=!(active&&credentials?.host&&credentials.watch);
    if(!active||!credentials?.host){$("watch-details").hidden=true;$("watch-link").value=""}
    $("room-entry").hidden=active;$("room-live").hidden=!active;
    $("room-status").hidden=!active;$("room-close").hidden=!credentials?.host;
    translate();
    for(const id of ["board-import-btn","saved-boards","dice-clear","starter","restart"])$(id).hidden=active;
    // En sala, cada jugador solo despliega en su propio bando.
    for(const [id,side] of [["blue","a"],["red","b"],["green","c"],["purple","d"]])$(id).disabled=active&&state.side!==side;
    $("room-start").disabled=false;
    // El anfitrión puede abrir invitación mientras queden plazas (también tras ampliar la mesa).
    const open=credentials?.host&&playerSides().some(x=>x!==state.side&&!guests.some(([k])=>k===x));
    $("room-invite").hidden=!invite&&!open;
    $("room-copy").disabled=!invite;
    // Solo el anfitrión cambia el número de jugadores.
    $("players").disabled=active&&(!credentials?.host||!!state.secret);
    $("room-share").disabled=!!state.secret;
    // Con 3 o 4 jugadores puede haber invitados sentados y aún una invitación pendiente.
    $("room-remove").hidden=!credentials?.host||!guests.length;
    $("room-reveal-field").hidden=!state.secret||guests.length<2||!credentials?.host;
    $("room-remove-field").hidden=$("room-remove").hidden||guests.length<2;
    const chosenGuest=$("room-remove-side").value;
    $("room-remove-side").replaceChildren(...guests.map(([k,name])=>new Option(sideName(k)+" · "+name,k)));
    if(guests.some(([k])=>k===chosenGuest))$("room-remove-side").value=chosenGuest;
    if(active){
      const url=code=>location.href.split("#")[0]+"#"+new URLSearchParams({mesa:credentials.id,invite:code,server:credentials.url});
      const primary=Object.keys(links).find(k=>links[k]===invite);
      $("room-link").value=invite?url(invite):"";
      $("room-color").textContent=primary?sideName(primary):"";
      $("room-link").dataset.slot=primary||"";
      $("room-links").replaceChildren();
      for(const [side,code] of Object.entries(links)){
        if(code===invite)continue;
        const row=document.createElement("div"),label=document.createElement("label");
        const field=document.createElement("input"),copy=document.createElement("button");
        row.className="row";
        field.readOnly=true;field.value=url(code);field.dataset.slot=side;
        label.append(sideName(side),field);
        copy.textContent=tr("Copiar enlace");copy.onclick=()=>copyLink(field);
        row.append(label,copy);$("room-links").append(row);
      }
    }
  }
  function end(local=null){
    clearTimeout(timeout);clearTimeout(retry);
    const old=socket;socket=null;old?.close();
    try{sessionStorage.removeItem(key)}catch{}
    const copy=local||original;
    links={};guests=[];
    $("room-link").value="";$("room-links").replaceChildren();$("room-reveal").checked=false;
    state.active=false;state.secret=null;state.side=null;connected=false;pending=credentials=invite=base=original=null;
    $("board").classList.remove("flipped");
    controls();dialog.close();
    hideProposal();
    if(copy)loadBoard(copy);
    else if(state.resuming)journal?.resume();
    state.resuming=false;
    if(external){
      external=null;history.replaceState(null,"",location.href.split("#")[0]);
      $("room-host").hidden=false;$("room-url").readOnly=false;$("room-start").textContent=tr("Crear sesión");
      $("room-url").value="";
    }
  }
  // Un aviso que no detiene la mesa para tres casos: la propuesta del rival (30 s, Aceptar o
  // Rechazar), la espera de quien propone (cuenta atrás y Retirar) y la solicitud de plaza.
  // Una revisión nueva o la cancelación resuelven las propuestas. Un error por intentar otra
  // acción mientras tanto no las retira. Los textos se traducen en cada segundo.
  let proposal=null,proposalTimer,stable=null;
  function hideProposal(){
    clearInterval(proposalTimer);proposal=null;
    $("proposal").hidden=true;$("proposal-text").textContent="";
    document.body.append($("proposal"));
  }
  // Fuera de un diálogo modal abierto todo queda inerte. El aviso se aloja en el diálogo superior.
  function placeProposal(){
    const open=[...document.querySelectorAll("dialog[open]")].filter(d=>d.matches(":modal")).at(-1);
    const host=open||document.body;
    if($("proposal").parentNode!==host)host.append($("proposal"));
  }
  const setText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
  function banner(p){
    hideProposal();
    proposal=p;
    $("proposal").hidden=false;
    const tick=()=>{
      if(proposal!==p)return;
      const left=p.until?Math.max(0,Math.ceil((p.until-Date.now())/1000)):null;
      if(left===0)return hideProposal();
      placeProposal();
      setText("proposal-title",tr(p.title));
      // Región viva: solo se reescribe si cambia, para no repetir el anuncio cada segundo.
      setText("proposal-text",p.text());
      $("proposal-yes").hidden=!p.yes;
      setText("proposal-no",tr(p.yes?"Rechazar":"Retirar"));
      setText("proposal-yes",tr("Aceptar"));
      $("proposal-time").hidden=left===null;
      if(left!==null)setText("proposal-time",left+" s");
    };
    tick();proposalTimer=setInterval(tick,1000);
  }
  const reasonText=m=>()=>Object.hasOwn(assists.messages,m.code)?tr(assists.messages[m.code]):m.reason;
  function showProposal(m){
    banner({kind:"proposal",title:"Propuesta del rival",text:reasonText(m),until:Date.now()+30000,
      yes:()=>transmit({type:"decide",op:m.op,yes:true}),no:()=>transmit({type:"decide",op:m.op,yes:false})});
  }
  function showWaiting(m){
    banner({kind:"waiting",title:"Tu propuesta",text:()=>(m.reason?reasonText(m)()+" · ":"")+tr("Esperando la aprobación del otro jugador…"),
      until:Date.now()+(m.left||30000),no:()=>transmit({type:"decide",op:m.op,yes:false})});
  }
  function showRequest(m){
    banner({kind:"request",title:"Solicitud de plaza",text:()=>tr("¿Admitir a ")+m.name+(m.side?" · "+sideName(m.side):"")+tr(" en tu mesa?"),
      yes:()=>transmit({type:"admit",request:m.request,yes:true}),no:()=>transmit({type:"admit",request:m.request,yes:false})});
  }
  // El invitado espera sin plazo propio: el anfitrión decide o la invitación caduca.
  function showGuestWait(){
    banner({kind:"guest",title:"Solicitud enviada",text:()=>tr("Esperando a que el anfitrión te admita…"),no:()=>end()});
  }
  function decide(yes){
    const p=proposal;
    if(!p)return;
    hideProposal();
    (yes?p.yes:p.no)?.();
  }
  document.addEventListener("close",()=>{if(proposal)placeProposal()},true);
  // Escape rechaza o retira sin mover el foco. Dentro de un diálogo, no lo cierra.
  document.addEventListener("keydown",e=>{
    // En una solicitud de plaza, Escape sigue cerrando diálogos: hay que responder con los botones.
    if(!proposal||e.key!=="Escape"||["request","guest"].includes(proposal.kind))return;
    e.preventDefault();e.stopImmediatePropagation();decide(false);
  },true);
  $("proposal-yes").onclick=()=>decide(true);
  $("proposal-no").onclick=()=>decide(false);
  // Aviso al defensor: una carga rival acaba de contactar con unidades propias que disparan.
  function defensiveFire(before,next){
    const old=new Map(before.pieces.map(p=>[p.id,p]));
    for(const p of next.pieces){
      // La herramienta de carga marca maneuver con "order" o "initiative"; "evade" es una evasión.
      const charged=q=>!!q?.maneuver&&q.maneuver!=="evade";
      if(battle.allied(p.side,state.side)||!charged(p)||charged(old.get(p.id)))continue;
      const shooters=next.pieces.filter(q=>q.side===state.side&&battle.eligible(q)&&geometry.separation(p,q)<1e-6&&
        (profileOf(q).unit?.ataques||q.stats?.ataques||"").includes("/"));
      if(shooters.length)return notify(tr("Carga de ")+pieceLabel(p)+". "+tr("Puede disparar contra la carga")+": "+shooters.map(q=>pieceLabel(q)).join(", "));
    }
  }
  function showState(m){
    const opening=!!m.welcome;
    if(m.rev<rev&&!opening)return;
    if(proposal?.kind==="guest"&&opening)hideProposal();
    if(!["request","guest"].includes(proposal?.kind)&&(opening||m.rev>rev||m.cancelled||m.message==="Cambio cancelado"))hideProposal();
    const next=clean(m.board);
    if(opening){
      // Una sala siempre usa la mesa de Pizarra: si se entra desde Solo, se cambia antes de copiarla.
      if(soloMode&&typeof soloUI!=="undefined")soloUI.swap(false);
      if(!state.active){journal?.restart("Conexión a la sala");original=structuredClone(board)}
      state.resuming=false;
      state.active=true;connected=true;state.side=m.welcome.side;state.assistant=!!m.welcome.assistant;
      credentials={...m.welcome,url:socket.url};
      invite=credentials.invite;links=credentials.invites||{};
      try{sessionStorage.setItem(key,JSON.stringify(credentials))}catch{}
      external=null;
      history.replaceState(null,"",location.href.split("#")[0]);
      $("room-host").hidden=false;$("room-url").readOnly=false;$("room-start").textContent=tr("Crear sesión");
      if(!credentials.host)dialog.close();
      show("board");resetSelection();moves.clear();
    }
    if(opening||m.op===pending||m.message)pending=null;
    if(state.secret&&!m.secret){moves.clear();resetSelection()}
    state.secret=m.secret||null;
    const before=base;
    rev=m.rev;base=next;
    // Un rechazo o un error devuelve la mesa a la última revisión y el historial de deshacer a
    // su copia de entonces, así se puede repetir la propuesta.
    if(m.message){stable?moves.restore(stable):moves.clear();state.intent=null}
    if(m.actor&&m.actor!==state.side){
      for(const id of ["order-dialog","ranks-dialog","shot-dialog","cast-dialog","reform-dialog","size-dialog","scenes-dialog"])$(id).close();
    }
    if(m.actor===state.side&&m.roll&&base.rolls[0]?.order){
      const last=base.turn.orders.at(-1);
      if(last?.units.length>1){resetSelection();selected=last.units[0]}
    }
    journal?.observe(base,{rev,actor:m.actor,undo:m.undo});
    install(base);controls();
    stable=moves.snapshot();
    if(opening)setZoom(1);
    const last=m.action?m.action.player+" · "+tr(m.action.verb):tr(m.last);
    message(tr("Acción ")+rev+" · "+last);
    $("room-status").title=last;
    if(m.message)warn(m.message);
    else if(m.actor&&m.actor!==state.side&&before)defensiveFire(before,next);
    if(m.roll)displayRoll(board.rolls[0],m.actor===state.side);
  }
  function onMessage(m){
    if(Object.hasOwn(assists.messages,m.code))m[m.kind==="proposal"?"reason":"message"]=tr(assists.messages[m.code]);
    if(m.kind==="state")return showState(m);
    if(m.kind==="viewers"&&credentials?.host){
      $("watch-details").hidden=!m.link;
      $("watch-count").textContent=tableText("Solo lectura · enlace de 15 min","Read only · 15 min link","Só leitura · ligação de 15 min")+" · "+m.count;
      $("watch-link").value=m.link?location.href.split("#")[0]+"#"+new URLSearchParams({watch:credentials.id,link:m.link,server:credentials.url}):"";
      return;
    }
    if(m.kind==="prepared"&&state.secret){state.secret.peer=m.ready;translate();return}
    if(m.kind==="end"){
      end();notify(m.message);return;
    }
    if(m.kind==="waiting")return m.op?showWaiting(m):showGuestWait();
    if(m.kind==="withdrawn"){if(proposal?.kind==="request")hideProposal();return notify("El invitado ha retirado su solicitud.")}
    if(m.kind==="request")return showRequest(m);
    if(m.kind==="proposal")return showProposal(m);
    if(m.kind==="invite"){invite=m.invite;links=m.invites||{};controls()}
    if(m.kind==="status"){
      $("room-players").textContent=Object.entries(m.names).map(([k,name])=>sideName(k)+" · "+name+(m.online.includes(k)?tr(" en línea"):tr(" sin conexión"))).join(" / ");
      $("room-status").classList.toggle("paired",m.online.length>=2);
      guests=Object.entries(m.names).filter(([k])=>k!==state.side);controls();
    }
    if(m.kind==="ghost"||m.kind==="signal")paint(m);
  }
  function connect(url,request){
    clearTimeout(retry);
    const ws=new WebSocket(url);
    socket=ws;
    $("room-start").disabled=true;
    message("Conectando…");
    timeout=setTimeout(()=>{if(ws===socket&&!connected)ws.close()},request.type==="join"?120000:12000);
    ws.onopen=()=>{if(ws===socket)transmit(request)};
    ws.onmessage=e=>{
      if(ws!==socket)return;
      try{onMessage(JSON.parse(e.data))}catch{warn("Respuesta incompatible. Conexión interrumpida.");ws.close()}
    };
    ws.onclose=()=>{
      if(ws!==socket)return;
      clearTimeout(timeout);connected=false;pending=null;controls();
      if(credentials){
        if(state.active){cancelDrag();install(base)}
        message("Sin conexión. Reconectando…");
        retry=setTimeout(resume,1500);
      }else message("No se pudo conectar con el servidor de salas. Comprueba que sigue arrancado, que estáis en la misma red y que la invitación no ha caducado.");
    };
  }
  function resume(){
    if(credentials)connect(credentials.url,{type:"resume",room:credentials.id,key:credentials.key});
  }
  function ghost(intent){
    if(state.secret||!connected||Date.now()-lastDrag<80)return;
    lastDrag=Date.now();transmit({type:"drag",...intent});
  }
  function release(){if(connected)transmit({type:"release"})}
  function paint(m){
    const svg=$("board");
    svg.querySelector(".peer-"+m.kind)?.remove();
    const path=document.createElementNS(svg.namespaceURI,"path");
    let d="";
    if(m.kind==="ghost"){
      if(!m.ids)return;
      for(const p of board.pieces.filter(p=>m.ids.includes(p.id))){
        const moved={...p,x:p.x+m.dx,y:p.y+m.dy};
        if(p.shape==="route")d+="M"+p.path.map(a=>point(geometry.world(moved,a.x,a.y))).join("L");
        else d+="M"+geometry.corners(moved).map(point).join("L")+"Z";
      }
    }else d=m.path;
    path.setAttribute("class","peer-"+m.kind);
    path.setAttribute("d",d);svg.append(path);
    setTimeout(()=>path.remove(),m.kind==="ghost"?3100:8000);
  }
  $("room-share").onclick=()=>{
    let path="";
    if(measurePts.length===2)path="M"+measurePts.map(point).join("L");
    for(const el of $("overlay").children){
      if(el.tagName==="polygon")path+="M"+el.getAttribute("points").replaceAll(" ","L")+"Z";
      if(el.tagName==="path")path+=el.getAttribute("d");
      if(el.tagName==="circle"){
        const x=+el.getAttribute("cx"),y=+el.getAttribute("cy"),r=+el.getAttribute("r");
        path+="M"+Array.from({length:48},(_,i)=>point({x:x+r*Math.cos(i*Math.PI/24),y:y+r*Math.sin(i*Math.PI/24)})).join("L")+"Z";
      }
    }
    if(state.secret||!state.active)return;
    if(!path||path.length>20000)return warn("Selecciona una medida o una plantilla más sencilla.");
    if(!transmit({type:"signal",path}))return warn("Sin conexión. Mesa en pausa.");
    if(dialog.open)dialog.close();else notify("Medida o plantilla compartida.");
  };
  $("room-flip").onclick=()=>{$("board").classList.toggle("flipped");dialog.close();setZoom(1)};
  $("room-copy").onclick=()=>copyLink($("room-link"));
  async function copyLink(field){
    try{await navigator.clipboard.writeText(field.value);message("Enlace copiado.")}
    catch{field.select();message("Copia el enlace seleccionado.")}
  };
  $("watch-enable").onclick=()=>transmit({type:"audience",enable:true});
  $("watch-revoke").onclick=()=>transmit({type:"audience",enable:false});
  $("watch-copy").onclick=()=>copyLink($("watch-link"));
  $("room-renew").onclick=()=>transmit({type:"renew"});
  $("room-remove").onclick=()=>{
    const side=guests.length>1?$("room-remove-side").value:guests[0]?.[0];
    if(confirm(tr("¿Retirar la otra plaza e invalidar su acceso anterior?"))){
      transmit({type:"remove",side,reveal:!$("room-reveal-field").hidden&&$("room-reveal").checked});
      $("room-reveal").checked=false;
    }
  };
  $("room-close").onclick=()=>{if(confirm(tr("¿Cerrar y borrar esta sala para ambos jugadores?")))transmit({type:"close"})};
  $("room-leave").onclick=()=>{if(confirm(tr("¿Dejar la plaza y volver a tu mesa local? Guarda una copia si quieres conservarla.")))end()};
  $("room-local").onclick=()=>{
    if(!confirm(tr("¿Abrir en local la última jugada confirmada? Se guardará una copia independiente y se conservará la mesa anterior en Archivo.")))return;
    const saved=store.get("wm-boards",[]);
    const prior=saved.find(game=>game.id===original.id);
    if(!equal(prior,original)&&(original.pieces.length||original.fallen.length||original.rolls.length||original.notes?.length||original.nombre)){
      saved.push({...original,id:uid(),nombre:original.nombre||"Antes de la sala"});
    }
    const copy={...structuredClone(base),id:uid(),nombre:base.nombre||"Copia de sala"};
    if(!store.set("wm-boards",[...saved,copy]))return;
    renderSavedBoards();end(copy);
  };
  $("room-start").onclick=()=>{
    try{
      const url=new URL($("room-url").value);
      if(!["https:","http:"].includes(location.protocol)||url.username||url.password||url.hash||url.search||
        !(url.protocol==="wss:"||url.protocol==="ws:"&&location.protocol==="http:"))throw new Error();
      const name=$("room-name").value;
      if(external)connect(url.href,{type:"join",...external,name});
      else connect(url.href,{type:$("room-secret").checked?"createPrivate":"create",name,side:$("room-side").value,board:clean($("room-empty").checked?
        {w:board.w,h:board.h,players:board.players,sequential:board.sequential,sharedCommand:board.sharedCommand,battlePlans:board.battlePlans,variants:board.variants,pieces:[],fallen:[],rolls:[],turn:battle.firstTurn(),nombre:"Batalla"}:board)});
    }catch{message("Abre la app mediante HTTP local o HTTPS e indica una dirección de salas válida.")}
  };
  $("room-open").onclick=$("room-status").onclick=()=>{
    const field=$("room-side"),prior=field.value;
    field.replaceChildren(...playerSides().map(k=>new Option(sideName(k),k)));
    if(playerSides().includes(prior))field.value=prior;
    hint();dialog.showModal();
  };
  dialog.addEventListener("close",()=>{if(!state.active&&!credentials){socket?.close();socket=null;controls()}});
  $("room-url").value=location.protocol==="http:"?"ws://"+location.host+"/rooms":"";
  // Pista junto al servidor: servido por el propio servidor de salas, o una web sin él (Pages, archivo).
  const served=location.protocol==="http:";
  const hint=()=>{if(!$("room-url").readOnly)$("room-url-hint").textContent=tr(served?
    "Rellenado con el servidor que sirve esta página. El otro jugador debe estar en la misma red.":
    "Esta web no incluye servidor de salas. Arranca uno en tu ordenador (abre «Cómo conectar a dos jugadores» más abajo) o escribe la dirección wss:// de un servidor en Internet.")};
  hint();
  $("room-guide").open=!served;
  function invitation(){
    const params=new URLSearchParams(location.hash.slice(1));
    if(state.active||!params.get("mesa")||!params.get("invite"))return false;
    external={room:params.get("mesa"),invite:params.get("invite")};
    $("room-url").value=params.get("server")||"";$("room-url").readOnly=true;
    $("room-url-hint").textContent=tr("El servidor viene en la invitación. Ábrela en la misma red que el anfitrión (o en su VPN).");
    $("room-host").hidden=true;$("room-start").textContent=tr("Solicitar plaza");
    message("Confirma que conoces al anfitrión y confías en el servidor antes de unirte.");
    dialog.showModal();
    return true;
  }
  if(detachedTable)return state;
  window.addEventListener("hashchange",invitation);
  if(!invitation()){
    try{credentials=JSON.parse(sessionStorage.getItem(key));if(credentials){state.resuming=true;resume()}}catch{credentials=null}
  }
  return state;
})();
