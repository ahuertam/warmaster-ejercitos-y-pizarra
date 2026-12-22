"use strict";
/* Warmaster: ejércitos + pizarra. Sin dependencias. Estado en localStorage. */
const $=id=>document.getElementById(id);
let toastTimer;
function notify(msg) {
  const toast=$("toast");
  if(document.querySelector("dialog[open]")){alert(msg);return}
  toast.textContent=msg;toast.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4200);
}
const store={
  get(k,d){try{const v=JSON.parse(localStorage.getItem(k))??d;return Array.isArray(d)&&!Array.isArray(v)?d:v}catch{return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}
    catch{notify("No se pudo guardar. Comprueba el espacio o los permisos de almacenamiento.");return false}}
};
for(const btn of document.querySelectorAll("[data-close]"))btn.onclick=()=>btn.closest("dialog").close();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- pestañas ---------- */
function show(view){
  for(const tab of document.querySelectorAll(".tab"))tab.setAttribute("aria-pressed",tab.id==="tab-"+view);
  window.scrollTo(0,0);
  $("dock").classList.remove("open");
  $("view-armies").hidden=view!=="armies";$("view-board").hidden=view!=="board";
  $("tab-armies").classList.toggle("active",view==="armies");$("tab-board").classList.toggle("active",view==="board");
}
$("tab-armies").onclick=()=>show("armies");$("tab-board").onclick=()=>show("board");

/* ---------- pizarra (SVG, unidades = cm) ---------- */
let board=store.get("wm-board-current",null)||{id:null,nombre:"",w:180,h:120,pieces:[]};
let selected=null,tool="move",measurePts=[];
function mkPiece(o={}){
  return Object.assign({id:uid(),kind:"unit",label:"Unidad",side:"a",x:20,y:20,rot:0,
    formation:"line",status:"",hits:0,w:18,h:10,terrain:"Bosque",
    shape:"ellipse",color:null,blob:null},o);
}
const dims=geometry.dims;
function standMarks(p,w,h) {
  const front=p.front||4;
  let marks="";
  for(let dx=front;dx<w;dx+=front)marks+=`M${dx-w/2} ${-h/2}v${h}`;
  for(let dy=8/front;dy<h;dy+=8/front)marks+=`M${-w/2} ${dy-h/2}h${w}`;
  return `<path d="${marks}" stroke="#111a" stroke-width=".2"/>
    <path d="M-.8 ${-h/2}l.8 -1 .8 1z" fill="#ffe1a1"/>`;
}
const sideColor=s=>s==="a"?"#3b6ea5":s==="b"?"#a53b3b":"#777";
const terrainColor=t=>({"Bosque":"#3f6b35","Colina":"#8a7a4a","Edificio":"#9a8f7d","Río":"#3b6ea5","Muro":"#666666","Otro":"#7a5a8a"}[t]||"#3f6b35");
/* valores de partida al crear cada tipo de escenografía */
const terrainDefaults={
  "Bosque":{shape:"ellipse",w:20,h:14},"Colina":{shape:"ellipse",w:24,h:16},
  "Edificio":{shape:"rect",w:14,h:10},"Río":{shape:"rect",w:40,h:6},
  "Muro":{shape:"rect",w:20,h:3},"Otro":{shape:"blob",w:18,h:12}};
/* contorno irregular: radios relativos (0..1) guardados en la pieza para que no cambie al redibujar */
function newBlob(){const n=9;return Array.from({length:n},()=>0.68+Math.random()*0.32)}
/* compatibilidad con pizarras guardadas antes de forma/tamaño/color */
function normalizePiece(p){
  if(p.kind!=="terrain")return p;
  if(!["ellipse","rect","blob"].includes(p.shape))p.shape=(terrainDefaults[p.terrain]||{}).shape||"ellipse";
  if(!(p.w>0))p.w=18;if(!(p.h>0))p.h=10;
  if(p.color!==null&&!/^#[0-9a-f]{6}$/i.test(p.color||""))p.color=null;
  if(p.shape==="blob"&&!(Array.isArray(p.blob)&&p.blob.length>=5))p.blob=newBlob();
  return p;
}
const terrainFill=p=>p.color||terrainColor(p.terrain);
function blobPoints(p,w,h){
  const radii=(Array.isArray(p.blob)&&p.blob.length>=5)?p.blob:newBlob();
  return radii.map((r,i)=>{const a=i/radii.length*Math.PI*2;
    return `${(Math.cos(a)*w/2*r).toFixed(2)},${(Math.sin(a)*h/2*r).toFixed(2)}`}).join(" ");
}
function accessory(p) {
  return p?.kind==="marker"||p?.kind==="ruler";
}
const tokenTypes={
  "Carga":["➜","#aa5330"], "Herida":["✚","#ae3546"], "Confusión":["?","#744394"],
  "Desorden":["!","#8e5c27"], "Huida":["↯","#45577e"], "Combate":["×","#6c3e3a"], "Objetivo":["◎","#21695a"]
};
function accessorySvg(p) {
  if(p.kind==="marker"){
    const [sign,color]=tokenTypes[p.token];
    return `<circle class="body" r="2" fill="${color}" stroke="#ffe0a2" stroke-width=".28"/>
      <text fill="white" text-anchor="middle" font-size="3.1" font-weight="bold" y="1">${sign}</text>`;
  }
  const half=p.length/2;
  let ticks="";
  for(let i=1;i<p.length;i++){
    ticks+=`M${i-half} -.8v${i%5===0?1.15:.6}`;
  }
  return `<rect class="body" x="${-half}" y="-.8" width="${p.length}" height="1.6" fill="#ffda87" stroke="#38240f" stroke-width=".1"/>
    <path d="${ticks}" stroke="#38240f" stroke-width=".14"/>
    <text y="-1.35" font-size="1.9" fill="#ffda87" paint-order="stroke" stroke="#191512" stroke-width=".44" text-anchor="middle">${p.length} cm</text>`;
}
const layer=p=>p.kind==="terrain"?0:p.kind==="unit"?1:2;
function shapeSvg(p,w,h,fill){
  const common=`class="body" fill="${fill}" fill-opacity="${p.kind==="terrain"?.78:.92}" stroke="#111" stroke-width=".25"`;
  if(p.character)return `<circle ${common} r="1.25" stroke="#ffe0a2"/>`;
  if(p.kind==="terrain"&&p.shape==="ellipse")
    return `<ellipse ${common} cx="0" cy="0" rx="${w/2}" ry="${h/2}"/>`;
  if(p.kind==="terrain"&&p.shape==="blob")
    return `<polygon ${common} points="${blobPoints(p,w,h)}" stroke-linejoin="round"/>`;
  return `<rect ${common} x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx=".6"/>`;
}

function renderBoard(persist=true){
  const svg=$("board");svg.setAttribute("viewBox",`0 0 ${board.w} ${board.h}`);
  let g="";
  for(let x=0;x<=board.w;x+=10)g+=`<line x1="${x}" y1="0" x2="${x}" y2="${board.h}" stroke="rgba(255,255,255,.25)" stroke-width=".15"/>`;
  for(let y=0;y<=board.h;y+=10)g+=`<line x1="0" y1="${y}" x2="${board.w}" y2="${y}" stroke="rgba(255,255,255,.25)" stroke-width=".15"/>`;
  g+=`<rect x="0" y="${board.h-30}" width="${board.w}" height="30" fill="rgba(59,110,165,.18)"/>
      <rect x="0" y="0" width="${board.w}" height="30" fill="rgba(165,59,59,.18)"/>`;
  for(const p of [...board.pieces].sort((a,b)=>layer(a)-layer(b))){
    normalizePiece(p);geometry.constrain(p,board);
    const[w,h]=dims(p);
    const fill=p.kind==="terrain"?terrainFill(p):sideColor(p.side);
    const label=p.kind==="terrain"?p.terrain:p.label;
    const short=p.character?({General:"G",Héroe:"H",Hechicero:"M"}[p.tipo]||label[0]||"P"):
      label.length>Math.max(4,w)?label.slice(0,Math.max(3,w-1))+"…":label;
    const marker=[p.status,p.hits?`💥${p.hits}`:""].filter(Boolean).join(" ");
    g+=`<g class="piece ${p.id===selected?"selected":""}" data-id="${esc(p.id)}"
        transform="translate(${p.x} ${p.y}) rotate(${p.rot})">
      ${accessory(p)?accessorySvg(p):shapeSvg(p,w,h,fill)}
      ${p.kind==="unit"&&!p.character?standMarks(p,w,h):""}
      <title>${esc(label)}</title>
      <text text-anchor="middle" transform="rotate(${Math.cos(p.rot*Math.PI/180)<0?180:0})" dy=".62" font-size="1.85" fill="#fff" style="pointer-events:none">${accessory(p)?"":esc(short)}</text>
      ${marker?`<text text-anchor="middle" y="${-h/2-1}" font-size="2.4" fill="#ffe27a" stroke="#000" stroke-width=".12" style="pointer-events:none">${esc(marker)}</text>`:""}
    </g>`;
  }
  if(measurePts.length){
    g+=measurePts.map(pt=>`<circle cx="${pt.x}" cy="${pt.y}" r="1" fill="#ffe27a"/>`).join("");
    if(measurePts.length===2){
      const[a,b]=measurePts,d=Math.hypot(b.x-a.x,b.y-a.y);
      g+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#ffe27a" stroke-width=".4" stroke-dasharray="1.4 1"/>
          <text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-1.5}" text-anchor="middle" font-size="3.4" fill="#ffe27a" stroke="#000" stroke-width=".15">${d.toFixed(1)} cm</text>`;
    }
  }
  svg.innerHTML=g+overlay();
  if(persist)store.set("wm-board-current",board);
  renderPieceIndex();
  renderPiecePanel();
}
function svgPoint(ev){
  const r=$("board").getBoundingClientRect();
  return{x:(ev.clientX-r.left)/r.width*board.w,y:(ev.clientY-r.top)/r.height*board.h};
}
let drag=null,pan=null;
function tapBoard(pt,id){
  if(tool==="spell"||tool==="charge"){
    useTool(pt,board.pieces.find(p=>p.id===id));return;
  }
  measurePts.push(pt);if(measurePts.length>2)measurePts=[pt];
  const out=$("measure-readout");
  if(measurePts.length===2){
    out.hidden=false;out.textContent=cm(geometry.distance(...measurePts));
  }else out.hidden=true;
  renderBoard(false);
}
$("board").addEventListener("pointerdown",ev=>{
  if(!ev.isPrimary||ev.button!==0)return;
  ev.preventDefault();const pt=svgPoint(ev);
  const wrap=$("board-wrap");
  if(tool!=="move"){
    pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY,
      start:{x:ev.clientX,y:ev.clientY},pt,id:ev.target.closest(".piece")?.dataset.id};
    $("board").setPointerCapture(ev.pointerId);
    return;
  }
  const g=ev.target.closest(".piece");
  selected=g?g.dataset.id:null;
  if(!g){
    openPanel("table",false);
    if(zoom>1||wrap.scrollHeight>wrap.clientHeight){
      pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY};
      $("board").setPointerCapture(ev.pointerId);
    }
  }
  if(g){openPanel("piece",false);const p=board.pieces.find(x=>x.id===selected);drag={p,dx:p.x-pt.x,dy:p.y-pt.y};
    $("board").setPointerCapture(ev.pointerId);}
  renderBoard(false);
  if(drag){
    const corrected=svgPoint(ev);
    drag.dx=drag.p.x-corrected.x;drag.dy=drag.p.y-corrected.y;
  }
});
$("board").addEventListener("pointermove",ev=>{
  if(pan&&ev.isPrimary){
    if(pan.start&&geometry.distance(pan.start,{x:ev.clientX,y:ev.clientY})>5)pan.moved=true;
    if(!pan.start||pan.moved)$("board-wrap").scrollTo(pan.x-ev.clientX,pan.y-ev.clientY);
    return;
  }
  if(!drag||!ev.isPrimary)return;const pt=svgPoint(ev);
  drag.p.x=Math.max(0,Math.min(board.w,pt.x+drag.dx));
  drag.p.y=Math.max(0,Math.min(board.h,pt.y+drag.dy));
  geometry.constrain(drag.p,board);
  const el=$("board").querySelector(".selected");
  el?.setAttribute("transform",`translate(${drag.p.x} ${drag.p.y}) rotate(${drag.p.rot})`);
});
$("board").addEventListener("pointerup",ev=>{
  if(ev.isPrimary&&pan?.start&&!pan.moved)tapBoard(pan.pt,pan.id);
});
$("board").addEventListener("lostpointercapture",()=>{
  pan=null;
  if(drag){drag=null;renderBoard()}
});
$("board-size").onchange=e=>{const[w,h]=e.target.value.split("x").map(Number);for(const p of board.pieces){p.x*=w/board.w;p.y*=h/board.h}
  board.w=w;board.h=h;resetSelection();renderBoard();setZoom(1);
  const units=board.pieces.filter(p=>p.kind==="unit"&&!p.character);
  if(units.some((p,i)=>units.slice(i+1).some(q=>geometry.separation(p,q)<1e-6)))
    notify("Hay unidades en contacto tras cambiar la mesa. Revisa sus posiciones.");
};
$("board-name").oninput=e=>{board.nombre=e.target.value;store.set("wm-board-current",board)};
$("add-unit").onclick=()=>{resetSelection();const p=mkPiece({x:20+Math.random()*30,y:board.h-15});board.pieces.push(p);selected=p.id;openPanel("piece");renderBoard()};
$("add-terrain").onclick=()=>{
  resetSelection();
  const tipo=$("new-terrain").value;
  const d=terrainDefaults[tipo]||terrainDefaults.Otro;
  const p=mkPiece({kind:"terrain",terrain:tipo,side:"n",x:board.w/2,y:board.h/2,
    shape:d.shape,w:d.w,h:d.h,color:null,blob:d.shape==="blob"?newBlob():null});
  board.pieces.push(p);selected=p.id;openPanel("piece");renderBoard();
};
$("board-clear").onclick=()=>{if(confirm("¿Vaciar la pizarra?")){board.pieces=[];resetSelection();renderBoard()}};
$("board-save").onclick=()=>{
  board.nombre=$("board-name").value.trim()||"Batalla";board.id=board.id||uid();
  const all=store.get("wm-boards",[]).filter(b=>b.id!==board.id);
  all.push(JSON.parse(JSON.stringify(board)));if(!store.set("wm-boards",all))return;renderSavedBoards();renderBoard();
  notify("Pizarra guardada en este navegador.");
};
function renderSavedBoards(){
  const all=store.get("wm-boards",[]);
  $("saved-boards").innerHTML=all.map(b=>`<li><span><strong>${esc(b.nombre||"Batalla")}</strong> · ${b.w}×${b.h} cm · ${b.pieces.length} piezas</span>
    <span><button data-loadboard="${esc(b.id)}">Cargar</button> <button data-delboard="${esc(b.id)}">Borrar</button></span></li>`).join("")
    ||"<li>Ninguna pizarra guardada.</li>";
  document.querySelectorAll("[data-loadboard]").forEach(btn=>btn.onclick=()=>{
    board=JSON.parse(JSON.stringify(all.find(b=>b.id===btn.dataset.loadboard)));
    $("board-name").value=board.nombre;$("board-size").value=`${board.w}x${board.h}`;resetSelection();renderBoard();setZoom(1);
  });
  document.querySelectorAll("[data-delboard]").forEach(btn=>btn.onclick=()=>{
    if(!confirm("¿Borrar la pizarra guardada?"))return;
    store.set("wm-boards",all.filter(b=>b.id!==btn.dataset.delboard));renderSavedBoards();
  });
}
/* panel de pieza */
const selPiece=()=>board.pieces.find(p=>p.id===selected);
const TERRAIN_PALETTE=["#3f6b35","#2e5230","#6b8f3f","#8a7a4a","#b09a5e","#9a8f7d","#6e6257","#3b6ea5","#4a90b8","#666666","#8a4a3b","#7a5a8a"];
$("terrain-colors").innerHTML=TERRAIN_PALETTE.map(c=>
  `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join("");
function renderPiecePanel(){
  const p=selPiece();
  $("quick").hidden=!accessory(p);
  $("guide").hidden=accessory(p);
  $("piece-panel").hidden=!p;$("no-piece").hidden=!!p;if(!p)return;
  normalizePiece(p);
  $("piece-label").value=p.kind==="terrain"?p.terrain:p.label;
  $("piece-side").value=p.side;$("piece-formation").value=p.formation;$("piece-status").value=p.status;
  $("hits-value").textContent=`${p.hits} impactos`;
  const isTerrain=p.kind==="terrain";
  $("terrain-controls").hidden=!isTerrain;
  $("quick-label").textContent=p.label;
  $("piece-kind").parentElement.hidden=p.kind!=="unit";
  $("piece-label").parentElement.hidden=p.kind==="ruler";
  for(const id of ["piece-side","piece-status"])$(id).parentElement.hidden=accessory(p);
  for(const id of ["hits-minus","hits-plus","hits-value"])$(id).hidden=accessory(p);
  $("piece-kind").value=p.character?"character":"unit";
  for(const id of ["piece-front","piece-count","piece-formation"])$(id).parentElement.hidden=p.kind!=="unit"||!!p.character;
  $("piece-front").value=p.front||4;
  $("piece-count").value=p.stands||3;
  $("piece-count").disabled=p.formation==="single";
  $("rotation").value=p.rot;
  $("piece-coords").textContent=`X ${p.x.toFixed(1)} · Y ${p.y.toFixed(1)} cm · ${p.character?"Ø 2,5 cm · Mando "+(p.mando||"–"):dims(p).join(" × ")+" cm"}`;
  if(isTerrain){
    $("terrain-type").value=terrainDefaults[p.terrain]?p.terrain:"Otro";
    $("terrain-shape").value=p.shape;
    $("terrain-blob-new").hidden=p.shape!=="blob";
    $("terrain-w").value=p.w;$("terrain-h").value=p.h;
    $("terrain-w-value").textContent=`${p.w} cm`;$("terrain-h-value").textContent=`${p.h} cm`;
    const fill=terrainFill(p).toLowerCase();
    document.querySelectorAll(".swatch").forEach(b=>b.classList.toggle("active",b.dataset.color===fill));
    if(document.activeElement!==$("terrain-color-custom"))$("terrain-color-custom").value=fill;
  }
}
/* controles de escenografía: forma, tamaño en cm y color */
$("terrain-type").onchange=e=>{const p=selPiece();if(!p||p.kind!=="terrain")return;
  p.terrain=e.target.value;p.color=null;renderBoard()};
$("terrain-shape").onchange=e=>{const p=selPiece();if(!p||p.kind!=="terrain")return;
  p.shape=e.target.value;if(p.shape==="blob"&&!p.blob)p.blob=newBlob();renderBoard()};
$("terrain-blob-new").onclick=()=>{const p=selPiece();if(p&&p.kind==="terrain"){p.blob=newBlob();renderBoard()}};
const setTerrainSize=(key,v)=>{const p=selPiece();if(!p||p.kind!=="terrain")return;
  p[key]=Math.max(key==="w"?4:3,Math.min(key==="w"?80:60,Math.round(v)||p[key]));renderBoard()};
$("terrain-w").oninput=e=>setTerrainSize("w",+e.target.value);
$("terrain-h").oninput=e=>setTerrainSize("h",+e.target.value);
$("terrain-w-minus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("w",p.w-1)};
$("terrain-w-plus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("w",p.w+1)};
$("terrain-h-minus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("h",p.h-1)};
$("terrain-h-plus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("h",p.h+1)};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
  const p=selPiece();if(p&&p.kind==="terrain"){p.color=b.dataset.color;renderBoard()}});
$("terrain-color-custom").oninput=e=>{const p=selPiece();
  if(p&&p.kind==="terrain"){p.color=e.target.value;renderBoard()}};
$("piece-label").oninput=e=>{const p=selPiece();if(!p)return;
  if(p.kind==="terrain")p.terrain=e.target.value;else p.label=e.target.value;renderBoard()};
$("piece-kind").onchange=e=>{const p=selPiece();if(p){p.character=e.target.value==="character";renderBoard()}};
$("piece-side").onchange=e=>{const p=selPiece();if(p){p.side=e.target.value;renderBoard()}};
$("piece-formation").onchange=e=>{const p=selPiece();if(p){p.formation=e.target.value;renderBoard()}};
$("piece-status").onchange=e=>{const p=selPiece();if(p){p.status=e.target.value;renderBoard()}};
$("rotation").onchange=e=>{const p=selPiece();if(p){p.rot=(+e.target.value||0)%360;renderBoard()}};
$("piece-front").onchange=e=>{const p=selPiece();if(p){p.front=+e.target.value;renderBoard()}};
$("piece-count").onchange=e=>{const p=selPiece();if(p){p.stands=+e.target.value;renderBoard()}};
const rotate=d=>{const p=selPiece();if(p){p.rot=(p.rot+d)%360;renderBoard()}};
$("piece-rot-l").onclick=()=>rotate(-15);$("piece-rot-r").onclick=()=>rotate(15);$("piece-rot-45").onclick=()=>rotate(45);
$("hits-plus").onclick=()=>{const p=selPiece();if(p){p.hits++;renderBoard()}};
$("hits-minus").onclick=()=>{const p=selPiece();if(p){p.hits=Math.max(0,p.hits-1);renderBoard()}};
$("piece-dup").onclick=()=>{const p=selPiece();if(!p)return;
  const c={...p,id:uid(),x:Math.min(board.w,p.x+6),y:Math.min(board.h,p.y+6)};
  board.pieces.push(c);selected=c.id;renderBoard()};
$("piece-del").onclick=()=>{board.pieces=board.pieces.filter(p=>p.id!==selected);selected=null;openPanel("table",false);renderBoard()};

/* El PNG comparte la geometría y los marcadores visibles de la pizarra. */
$("board-png").onclick=async()=>{
  const svg=$("board").cloneNode(true);
  const c=document.createElement("canvas");
  for(const [key,value] of [["width",board.w],["height",board.h]]){
    c[key]=10*value;svg.setAttribute(key,c[key]);
  }
  svg.setAttribute("font-family","sans-serif");
  const img=new Image();
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));
  try{
    img.src=url;await img.decode();
    const ctx=c.getContext("2d");
    ctx.fillStyle="#46553e";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);
    const a=document.createElement("a");a.download=(board.nombre||"pizarra-warmaster")+".png";
    a.href=c.toDataURL("image/png");a.click();
  }catch{notify("No se pudo exportar la mesa.")}
  finally{URL.revokeObjectURL(url)}
};

/* ---------- dados ---------- */
let diceHistory=store.get("wm-dice",[]);
function renderDice(){
  $("dice-history").innerHTML=diceHistory.slice(0,20).map(d=>
    `<li><span>${esc(d.cuando)} — ${d.dados.join(" ")} · <strong>${d.exitos} éxitos</strong> (≥${d.objetivo})</span></li>`).join("")
    ||"<li>Sin tiradas todavía.</li>";
}
function roll(n){
  const target=Math.min(6,Math.max(2,+$("dice-target").value||4));
  const dados=Array.from({length:n},()=>1+Math.floor(Math.random()*6));
  const exitos=dados.filter(d=>d>=target).length;
  const faces=["⚀","⚁","⚂","⚃","⚄","⚅"];
  $("dice-result").textContent=dados.map(d=>faces[d-1]).join(" ")+`  → ${exitos}/${n} éxitos (≥${target})`;
  diceHistory.unshift({cuando:new Date().toLocaleTimeString("es-ES"),dados,objetivo:target,exitos});
  diceHistory=diceHistory.slice(0,50);store.set("wm-dice",diceHistory);renderDice();
}
$("dice-clear").onclick=()=>{
  if(!diceHistory.length)return;
  if(!confirm("¿Limpiar todo el historial de dados?"))return;
  diceHistory=[];store.set("wm-dice",diceHistory);
  $("dice-result").textContent="";renderDice();
};
$("dice-roll").onclick=()=>roll(Math.min(100,Math.max(1,+$("dice-count").value||1)));
document.querySelectorAll("[data-dice]").forEach(b=>b.onclick=()=>{$("dice-count").value=b.dataset.dice;roll(+b.dataset.dice)});

/* ---------- arranque ---------- */
$("board-size").value=`${board.w}x${board.h}`;$("board-name").value=board.nombre||"";
renderSavedBoards();renderDice();
