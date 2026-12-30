"use strict";

// Las dos vistas usan los mismos controles, escuchas, permisos y estado de partida.
// Los comentarios indican el lugar exacto al que volver al elegir la interfaz clásica.
hud=(()=>{
  const key="wm-hud",selector=$("hud-style"),wrap=$("board-wrap"),svg=$("board");
  const body=$("hud-body"),card=$("hud-card"),roster=$("hud-roster");
  const nodes=["quick","shot-options","spell-options","charge-options","brigade-bar","unit-strip","guide","charge-go"]
    .map($).concat(document.querySelector(".zoomer"));
  const places=nodes.map(node=>{
    const slot=document.createComment("classic");
    node.before(slot);
    return {node,slot};
  });
  const tactical=()=>document.body.classList.contains("hud");
  let groups=new Map(),modeKey="",rosterKey="",chipKey="";
  const isCompact=()=>compactBoard.matches;
  function expand(on){
    card.classList.toggle("expanded",on);
    const btn=$("hud-expand");
    btn.setAttribute("aria-expanded",String(on));
    btn.title=tr(on?"Recoger acciones":"Ampliar acciones");
    btn.setAttribute("aria-label",btn.title);
    if(!on)body.scrollTop=0;
  }
  $("hud-expand").onclick=()=>expand(!card.classList.contains("expanded"));
  const label=p=>[p.brigade?"B"+groups.get(p.brigade):"",pieceLabel(p)].filter(Boolean).join(" · ");
  const troops=()=>board.pieces.filter(scoringUnit);
  function centre(p){
    if(zoom<2)setZoom(2,p);
    else centerPiece(p);
  }
  function select(id,onlyCamera=false){
    const p=troops().find(t=>t.id===id);
    if(!p)return;
    if(roster.open)roster.close();
    // Consultar una unidad mientras se traza una ruta no debe borrar sus vértices.
    if(onlyCamera||tool==="route"){centre(p);return}
    if(tool==="measure")tapBoard({x:p.x,y:p.y},p.id);
    else if(tool==="brigade")toggleDraft(p);
    else if(["shoot","charge","spell"].includes(tool))useTool({x:p.x,y:p.y},p);
    else if(online?.active&&online.side!==p.side)openProfile(p);
    else{
      resetSelection();selected=p.id;openPanel("piece",false);renderBoard(false);
    }
  }
  function troopButton(p,prefix=""){
    const button=document.createElement("button");
    button.dataset.side=p.side;
    button.className="hud-troop";
    const text=prefix+label(p);
    const stats=[sideName(p.side),p.character?tr(p.tipo):(p.stands||3)+" "+tr("Peanas"),p.hits?"♥ "+p.hits:"",tr(p.status)].filter(Boolean).join(" · ");
    button.innerHTML=icon(p.character?"crown":shootingProfile(p).attacks?"bow":"shield")+
      "<span><b>"+esc(text)+"</b><small>"+esc(stats)+"</small></span>";
    button.title=text+" · "+stats;
    button.onclick=()=>select(p.id);
    return button;
  }
  let candidates=null;
  // Si el dedo cae en el hueco entre dos peanas, el jugador decide. El toque
  // directo sobre la peana, el arrastre y la pinza siguen siendo inmediatos.
  function chooseNear(pt,p){
    if(!tactical()||!scoringUnit(p))return false;
    const px=svg.getBoundingClientRect().width/board.w;
    const gap=q=>(q.character?geometry.distance(q,pt)-1.25:geometry.edgeDistance(pt,q))*px;
    const nearest=gap(p);
    if(nearest<=0)return false;
    const near=troops().filter(q=>gap(q)<=Math.min(nearest+3,10));
    if(near.length<2)return false;
    const sign=flipped()?-1:1;
    candidates=new Map(near.map(q=>{
      const angle=Math.atan2(sign*(q.y-pt.y),sign*(q.x-pt.x));
      return [q.id,"→↘↓↙←↖↑↗"[(Math.round(angle*4/Math.PI)+8)%8]+" "];
    }));
    openList();return true;
  }
  function showList(){
    const query=$("hud-search").value.toLocaleLowerCase().trim();
    const list=$("hud-list"),all=troops();
    const rows=all.filter(p=>(!candidates||candidates.has(p.id))&&(label(p)+" "+sideName(p.side)+" "+tr(p.tipo)).toLocaleLowerCase().includes(query));
    const signature=JSON.stringify([english,query,rows.map(p=>[p.id,label(p),p.side,p.stands,p.hits,p.status,p.tipo,p.character])]);
    if(signature===rosterKey)return;
    rosterKey=signature;
    list.replaceChildren();
    if(!rows.length)list.textContent=tr(all.length?"Sin coincidencias":"Sin unidades en mesa");
    for(const side of battle.players){
      const team=rows.filter(p=>p.side===side).sort((a,b)=>(groups.get(a.brigade)||999)-(groups.get(b.brigade)||999));
      if(!team.length)continue;
      const title=document.createElement("h3");
      title.dataset.side=side;
      title.textContent=sideName(side)+" · "+team.length;
      list.append(title);
      for(const p of team){
        const row=document.createElement("div"),locate=document.createElement("button");
        locate.innerHTML=icon("target");
        locate.title=tr("Centrar unidad")+" · "+label(p);
        locate.setAttribute("aria-label",locate.title);
        locate.onclick=()=>select(p.id,true);
        row.append(troopButton(p,candidates?.get(p.id)),locate);list.append(row);
      }
    }
  }
  $("hud-search").oninput=showList;
  function openList(){
    $("hud-roster-title").textContent=tr(candidates?"¿Qué unidad?":"Unidades en mesa");
    $("hud-search").hidden=!!candidates;
    $("hud-search").value="";rosterKey="";showList();roster.showModal();
  }
  $("hud-army").onclick=()=>{candidates=null;openList()};
  $("hud-share").onclick=()=>{if(online?.active&&!online.secret)$("room-share").click()};
  // Usar el mismo movimiento que al arrastrar, incluida la brigada y el deshacer.
  const dialog=$("hud-place-dialog");
  let pickingId=null,source=null;
  const picking=()=>!!pickingId;
  function canMove(p){
    return tactical()&&tool==="move"&&p?.kind==="unit"&&(!online?.active||p.side===online.side)&&!soloUI.busy();
  }
  function preview(){
    const dx=$("hud-dx").valueAsNumber,dy=$("hud-dy").valueAsNumber;
    const sign=flipped()?-1:1;
    const intent={id:source.id,dx:dx*sign,dy:dy*sign};
    const end=actions.preview(board,intent)?.find(p=>p.id===source.id);
    const valid=end&&Math.abs(end.x-source.x-intent.dx)<1e-6&&Math.abs(end.y-source.y-intent.dy)<1e-6;
    const limit=Math.min(...battle.members(board,source).map(p=>Math.max(0,battle.paces(p,board.turn,board).move-(p.spent||0))));
    const distance=Math.hypot(dx,dy);
    $("hud-trip").textContent=!valid?tr("Fuera de la mesa. Ajusta el desplazamiento."):
      cm(distance)+" / "+cm(limit)+(distance>limit+1e-7?" · "+tr("Supera el paso ordinario"):"");
    $("hud-apply").disabled=!valid||distance<1e-7;
    return $("hud-apply").disabled?null:intent;
  }
  function place(pt){
    const p=selPiece();
    if(!canMove(p))return;
    source=p;pickingId=null;$("hud-point").hidden=true;
    const sign=flipped()?-1:1;
    $("hud-dx").value=pt?((pt.x-p.x)*sign).toFixed(2):0;
    $("hud-dy").value=pt?((pt.y-p.y)*sign).toFixed(2):0;
    $("hud-place-name").textContent=label(p);
    preview();dialog.showModal();
  }
  $("hud-place").onclick=()=>place();
  $("hud-position").oninput=preview;
  $("hud-pick").onclick=()=>{
    if(!canMove(source)||source!==selPiece())return dialog.close();
    dialog.close();expand(false);pickingId=source.id;$("hud-point").hidden=false;
  };
  function stopPicking(){pickingId=null;$("hud-point").hidden=true}
  $("hud-point-cancel").onclick=stopPicking;
  $("hud-position").onsubmit=e=>{
    e.preventDefault();
    if(!canMove(source)||source!==selPiece())return dialog.close();
    const intent=preview();
    if(!intent)return;
    dialog.close();
    if(movePieces(captureGroup(source),intent))renderBoard();
  };
  function jump(id){
    openPanel("table");
    const drawer=$("drawer"),section=$(id);
    drawer.scrollTop+=section.getBoundingClientRect().top-drawer.getBoundingClientRect().top-85;
    section.querySelector("button")?.focus({preventScroll:true});
  }
  $("hud-markers").onclick=()=>jump("tokens");
  $("hud-rulers").onclick=()=>jump("rulers");
  const title={move:"Mover",measure:"Medir",charge:"Cargas",shoot:"Disparar",spell:"Hechizos",brigade:"Brigada",route:"Trazar en la mesa"};
  function render(ids){
    groups=ids;
    $("hud-distance").hidden=true;
    const movable=canMove(selPiece());
    $("hud-wheel").hidden=$("hud-place").hidden=!movable;
    if(!movable||pickingId!==selected)stopPicking();
    if(dialog.open&&(source!==selPiece()||!movable))dialog.close();
    $("hud-share").hidden=!online?.active||!!online.secret||
      !(tool==="measure"&&measurePts.length===2||tool==="spell"&&origin&&castReady(activeSpell()));
    if(!tactical())return;
    if(roster.open)showList();
    if(tool==="spell"){
      const spell=activeSpell();
      $("hud-spell-brief").textContent=[tr(spell.forma),spell.alcance?spell.alcance+" cm":"",!origin?tr("Elige al lanzador"):!aim?tr("Señala el objetivo"):""].filter(Boolean).join(" · ");
    }
    const p=selPiece(),home=tool==="move"&&!p&&!board.setup;
    const mode=english+"/"+tool+"/"+(p?.id||"")+"/"+!!board.setup;
    if(modeKey!==mode){modeKey=mode;expand(false)}
    $("hud-context").dataset.tool=tool;
    $("hud-summary").textContent=tool==="charge"?$("tool-help").textContent.split(" · ").slice(0,2).join(" · "):"";
    $("hud-title").textContent=tr(p?.brigade?"Brigada":home?"Panel táctico":p?"Pieza":title[tool]);
    $("hud-home").hidden=!home;
    if(!home)return;
    const first=troops().filter(p=>p.side===(online?.side||board.turn.active)).slice(0,5);
    const signature=JSON.stringify([english,!!troops().length,first.map(p=>[p.id,label(p),p.side,p.stands,p.hits,p.status,p.tipo,p.character])]);
    if(chipKey===signature)return;
    chipKey=signature;
    const chips=$("hud-chips");
    chips.replaceChildren();
    if(!first.length)chips.textContent=tr(troops().length?"Selecciona o arrastra una unidad":"Coloca la primera unidad desde Mesa o despliega una lista en Ejércitos.");
    for(const p of first)chips.append(troopButton(p));
  }
  function distance(text,over,ev){
    if(!tactical())return;
    const el=$("hud-distance"),box=wrap.getBoundingClientRect();
    el.hidden=false;el.textContent=text;
    el.classList.toggle("over",over);
    el.classList.toggle("below",ev.clientY<box.top+box.height/2);
  }
  function apply(style){
    const on=style!=="classic";
    const box=svg.getBoundingClientRect(),frame=wrap.getBoundingClientRect();
    const x=(frame.left+frame.width/2-box.left)/box.width;
    const y=(frame.top+frame.height/2-box.top)/box.height;
    if(drag||pan)cancelDrag();
    selector.value=on?"tactical":"classic";
    document.body.classList.toggle("hud",on);
    for(const {node,slot} of places){
      if(!on)slot.after(node);
      else if(node.id==="charge-go")card.append(node);
      else if(node.classList.contains("zoomer"))$("moves").before(node);
      else body.append(node);
    }
    expand(false);
    modeKey="";renderBoard(false);layoutZoom();
    if(Number.isFinite(x+y)){
      const rect=svg.getBoundingClientRect();
      wrap.scrollTo(rect.width*x-wrap.clientWidth/2,rect.height*y-wrap.clientHeight/2);
    }
  }
  selector.onchange=()=>{store.set(key,selector.value);apply(selector.value)};
  // Salir del panel o de la herramienta sin ejecutar la acción ni cerrar la pantalla completa.
  document.addEventListener("keydown",ev=>{
    if(!tactical()||!document.body.classList.contains("playing")||ev.key!=="Escape"||
      document.querySelector("dialog[open]")||!$("proposal").hidden||drag||pan)return;
    if(picking())stopPicking();
    else if(card.classList.contains("expanded"))expand(false);
    else if(isCompact()&&$("dock").classList.contains("open"))$("dock").classList.remove("open");
    else if(tool!=="move"&&tool!=="route")document.querySelector('[data-tool="move"]').click();
    else return;
    ev.stopImmediatePropagation();
  },true);
  wrap.addEventListener("pointerdown",()=>{if(card.classList.contains("expanded"))expand(false)},true);
  return {apply,render,distance,chooseNear,picking,place,start:()=>apply(store.get(key,"tactical"))};
})();
hud.start();
