"use strict";
/* Warmaster: ejércitos + pizarra. Sin dependencias. Estado en localStorage. */
const $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- pestañas ---------- */
function show(view){
  $("view-armies").hidden=view!=="armies";$("view-board").hidden=view!=="board";
  $("tab-armies").classList.toggle("active",view==="armies");$("tab-board").classList.toggle("active",view==="board");
}
$("tab-armies").onclick=()=>show("armies");$("tab-board").onclick=()=>show("board");

/* ---------- ejércitos ---------- */
const DATA=window.WARMASTER_DATA;
let current={id:null,nombre:"",ejercito:DATA.ejercitos[0].nombre,objetivo:2000,unidades:[]}; // unidades: {nombre,tipo,puntos,cantidad}
let customUnits=[];
const armyData=()=>DATA.ejercitos.find(a=>a.nombre===current.ejercito)||DATA.ejercitos[0];
const catalog=()=>[...armyData().unidades,...customUnits];
const inList=n=>current.unidades.find(u=>u.nombre===n);
const total=()=>current.unidades.reduce((s,u)=>s+u.puntos*u.cantidad,0);

$("list-army").innerHTML=DATA.ejercitos.map(a=>`<option>${esc(a.nombre)}</option>`).join("");
$("list-army").onchange=e=>{current.ejercito=e.target.value;customUnits=[];renderCatalog();renderList()};
$("list-name").oninput=e=>current.nombre=e.target.value;
$("list-target").oninput=e=>{current.objetivo=+e.target.value||0;renderList()};

function renderCatalog(){
  $("catalog").innerHTML=catalog().map((u,i)=>`
    <div class="catalog-row"><span><strong>${esc(u.nombre)}</strong> · ${esc(u.tipo)} · ${u.puntos} pts
    <small>${u.min?`mín. ${u.min} `:""}${u.max?`máx. ${u.max}`:""}</small></span>
    <button data-add="${i}">Añadir</button></div>`).join("");
  document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{
    const u=catalog()[+b.dataset.add];const ex=inList(u.nombre);
    if(ex)ex.cantidad++;else current.unidades.push({nombre:u.nombre,tipo:u.tipo,puntos:u.puntos,cantidad:1});
    renderList();
  });
}
function warnings(){
  const w=[];const t=total();
  if(current.objetivo&&t>current.objetivo)w.push(`⚠ Te pasas del objetivo: ${t}/${current.objetivo} pts.`);
  for(const u of catalog()){
    const n=inList(u.nombre)?.cantidad||0;
    if(u.min&&n<u.min)w.push(`⚠ ${u.nombre}: mínimo ${u.min}, llevas ${n}.`);
    if(u.max&&n>u.max)w.push(`⚠ ${u.nombre}: máximo ${u.max}, llevas ${n}.`);
  }
  return w;
}
function renderList(){
  $("list-total").textContent=`${total()} / ${current.objetivo||"∞"} pts`;
  $("list-warnings").textContent=warnings().join("\n");
  $("list-units").innerHTML=current.unidades.map((u,i)=>`<li>
    <span><strong>${esc(u.nombre)}</strong> ×${u.cantidad} — ${u.puntos*u.cantidad} pts</span>
    <span><button data-dec="${i}">−</button> <button data-inc="${i}">+</button> <button data-del="${i}">Quitar</button></span></li>`).join("")
    ||"<li>Sin unidades todavía.</li>";
  const bind=(attr,fn)=>document.querySelectorAll(`[data-${attr}]`).forEach(b=>b.onclick=()=>fn(+b.dataset[attr]));
  bind("inc",i=>{current.unidades[i].cantidad++;renderList()});
  bind("dec",i=>{if(--current.unidades[i].cantidad<1)current.unidades.splice(i,1);renderList()});
  bind("del",i=>{current.unidades.splice(i,1);renderList()});
}
$("custom-add").onclick=()=>{
  const nombre=$("custom-name").value.trim();if(!nombre)return alert("Pon un nombre.");
  customUnits.push({nombre,tipo:$("custom-type").value.trim()||"Unidad",puntos:+$("custom-points").value||0,
    min:+$("custom-min").value||0,max:+$("custom-max").value||0});
  renderCatalog();renderList();
};
function savedLists(){return store.get("wm-lists",[])}
function renderSavedLists(){
  $("saved-lists").innerHTML=savedLists().map(l=>`<li><span><strong>${esc(l.nombre||"Sin nombre")}</strong>
    · ${esc(l.ejercito)} · ${l.unidades.reduce((s,u)=>s+u.puntos*u.cantidad,0)} pts</span>
    <span><button data-load="${l.id}">Cargar</button> <button data-dellist="${l.id}">Borrar</button></span></li>`).join("")
    ||"<li>Ninguna lista guardada.</li>";
  document.querySelectorAll("[data-load]").forEach(b=>b.onclick=()=>{
    const l=savedLists().find(x=>x.id===b.dataset.load);if(!l)return;
    current=JSON.parse(JSON.stringify(l));customUnits=[];
    $("list-name").value=current.nombre;$("list-army").value=current.ejercito;$("list-target").value=current.objetivo;
    renderCatalog();renderList();
  });
  document.querySelectorAll("[data-dellist]").forEach(b=>b.onclick=()=>{
    store.set("wm-lists",savedLists().filter(x=>x.id!==b.dataset.dellist));renderSavedLists();
  });
}
$("list-save").onclick=()=>{
  current.nombre=$("list-name").value.trim()||"Sin nombre";current.id=current.id||uid();
  const lists=savedLists().filter(l=>l.id!==current.id);lists.push(JSON.parse(JSON.stringify(current)));
  store.set("wm-lists",lists);renderSavedLists();alert("Lista guardada en este navegador.");
};
$("list-export").onclick=()=>{
  const blob=new Blob([JSON.stringify({...current,nombre:$("list-name").value},null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download=($("list-name").value.trim()||"lista-warmaster")+".json";a.click();URL.revokeObjectURL(a.href);
};
$("list-import").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const l=JSON.parse(await f.text());
    if(!Array.isArray(l.unidades))throw new Error("formato");
    current={id:null,nombre:l.nombre||"",ejercito:DATA.ejercitos.some(a=>a.nombre===l.ejercito)?l.ejercito:DATA.ejercitos[0].nombre,
      objetivo:l.objetivo||2000,unidades:l.unidades};customUnits=[];
    $("list-name").value=current.nombre;$("list-army").value=current.ejercito;$("list-target").value=current.objetivo;
    renderCatalog();renderList();
  }catch{alert("Ese archivo no parece una lista exportada de aquí.")}
};
$("list-to-board").onclick=()=>{
  let x=10;board.pieces=board.pieces.filter(p=>p.kind!=="unit"||p.side!=="a");
  for(const u of current.unidades)for(let i=0;i<u.cantidad;i++){
    board.pieces.push(mkPiece({kind:"unit",label:u.nombre,side:"a",x:x%160+8,y:100+Math.floor(x/160)*8}));
    x+=14;
  }
  show("board");renderBoard();
};

/* ---------- pizarra (SVG, unidades = cm) ---------- */
let board=store.get("wm-board-current",null)||{id:null,nombre:"",w:180,h:120,pieces:[]};
let selected=null,tool="move",measurePts=[];
function mkPiece(o={}){
  return Object.assign({id:uid(),kind:"unit",label:"Unidad",side:"a",x:20,y:20,rot:0,
    formation:"line",status:"",hits:0,w:18,h:10,terrain:"Bosque",
    shape:"ellipse",color:null,blob:null},o);
}
const dims=p=>p.kind==="terrain"?[p.w,p.h]:
  p.formation==="column"?[4,6]:p.formation==="single"?[4,2]:[12,2]; // peana 40×20 mm = 4×2 cm; línea = 3 peanas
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
function shapeSvg(p,w,h,fill){
  const common=`class="body" fill="${fill}" fill-opacity="${p.kind==="terrain"?.78:.92}" stroke="#111" stroke-width=".25"`;
  if(p.kind==="terrain"&&p.shape==="ellipse")
    return `<ellipse ${common} cx="0" cy="0" rx="${w/2}" ry="${h/2}"/>`;
  if(p.kind==="terrain"&&p.shape==="blob")
    return `<polygon ${common} points="${blobPoints(p,w,h)}" stroke-linejoin="round"/>`;
  return `<rect ${common} x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx=".6"/>`;
}

function renderBoard(){
  const svg=$("board");svg.setAttribute("viewBox",`0 0 ${board.w} ${board.h}`);
  let g="";
  for(let x=0;x<=board.w;x+=10)g+=`<line x1="${x}" y1="0" x2="${x}" y2="${board.h}" stroke="rgba(255,255,255,.25)" stroke-width=".15"/>`;
  for(let y=0;y<=board.h;y+=10)g+=`<line x1="0" y1="${y}" x2="${board.w}" y2="${y}" stroke="rgba(255,255,255,.25)" stroke-width=".15"/>`;
  g+=`<rect x="0" y="${board.h-30}" width="${board.w}" height="30" fill="rgba(59,110,165,.18)"/>
      <rect x="0" y="0" width="${board.w}" height="30" fill="rgba(165,59,59,.18)"/>`;
  for(const p of board.pieces){
    normalizePiece(p);
    const[w,h]=dims(p);
    const fill=p.kind==="terrain"?terrainFill(p):sideColor(p.side);
    const label=p.kind==="terrain"?p.terrain:p.label;
    const marker=[p.status,p.hits?`💥${p.hits}`:""].filter(Boolean).join(" ");
    g+=`<g class="piece ${p.id===selected?"selected":""}" data-id="${p.id}"
        transform="translate(${p.x} ${p.y}) rotate(${p.rot})">
      ${shapeSvg(p,w,h,fill)}
      ${p.kind==="unit"&&p.formation==="line"?`<line x1="-2" y1="-1" x2="-2" y2="1" stroke="rgba(0,0,0,.5)" stroke-width=".2"/><line x1="2" y1="-1" x2="2" y2="1" stroke="rgba(0,0,0,.5)" stroke-width=".2"/>`:""}
      <text text-anchor="middle" dy=".7" font-size="2.1" fill="#fff" style="pointer-events:none">${esc(label)}</text>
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
  svg.innerHTML=g;
  store.set("wm-board-current",board);
  renderPiecePanel();
}
function svgPoint(ev){
  const r=$("board").getBoundingClientRect();
  return{x:(ev.clientX-r.left)/r.width*board.w,y:(ev.clientY-r.top)/r.height*board.h};
}
let drag=null;
$("board").addEventListener("pointerdown",ev=>{
  ev.preventDefault();const pt=svgPoint(ev);
  if(tool==="measure"){
    measurePts.push(pt);if(measurePts.length>2)measurePts=[pt];
    const out=$("measure-readout");
    if(measurePts.length===2){const[a,b]=measurePts;out.hidden=false;
      out.textContent=`📏 ${Math.hypot(b.x-a.x,b.y-a.y).toFixed(1)} cm`;}
    else out.hidden=true;
    renderBoard();return;
  }
  const g=ev.target.closest(".piece");
  selected=g?g.dataset.id:null;
  if(g){const p=board.pieces.find(x=>x.id===selected);drag={p,dx:p.x-pt.x,dy:p.y-pt.y};
    $("board").setPointerCapture(ev.pointerId);}
  renderBoard();
});
$("board").addEventListener("pointermove",ev=>{
  if(!drag)return;const pt=svgPoint(ev);
  drag.p.x=Math.max(0,Math.min(board.w,pt.x+drag.dx));
  drag.p.y=Math.max(0,Math.min(board.h,pt.y+drag.dy));
  renderBoard();
});
$("board").addEventListener("pointerup",()=>drag=null);
$("board").addEventListener("pointercancel",()=>drag=null);

document.querySelectorAll(".tool").forEach(b=>b.onclick=()=>{
  tool=b.dataset.tool;measurePts=[];$("measure-readout").hidden=true;
  document.querySelectorAll(".tool").forEach(x=>x.classList.toggle("active",x===b));renderBoard();
});
$("board-size").onchange=e=>{const[w,h]=e.target.value.split("x").map(Number);board.w=w;board.h=h;renderBoard()};
$("board-name").oninput=e=>board.nombre=e.target.value;
$("add-unit").onclick=()=>{const p=mkPiece({x:20+Math.random()*30,y:board.h-15});board.pieces.push(p);selected=p.id;renderBoard()};
$("add-terrain").onclick=()=>{
  const t=prompt("Tipo de escenografía: Bosque, Colina, Edificio, Río, Muro u Otro","Bosque");if(t===null)return;
  const tipo=t.trim()||"Bosque";
  const d=terrainDefaults[tipo]||terrainDefaults.Otro;
  const p=mkPiece({kind:"terrain",terrain:tipo,side:"n",x:board.w/2,y:board.h/2,
    shape:d.shape,w:d.w,h:d.h,color:null,blob:d.shape==="blob"?newBlob():null});
  board.pieces.push(p);selected=p.id;renderBoard();
};
$("board-clear").onclick=()=>{if(confirm("¿Vaciar la pizarra?")){board.pieces=[];selected=null;measurePts=[];renderBoard()}};
$("board-save").onclick=()=>{
  board.nombre=$("board-name").value.trim()||"Batalla";board.id=board.id||uid();
  const all=store.get("wm-boards",[]).filter(b=>b.id!==board.id);
  all.push(JSON.parse(JSON.stringify(board)));store.set("wm-boards",all);renderSavedBoards();
  alert("Pizarra guardada en este navegador.");
};
function renderSavedBoards(){
  const all=store.get("wm-boards",[]);
  $("saved-boards").innerHTML=all.map(b=>`<li><span><strong>${esc(b.nombre||"Batalla")}</strong> · ${b.w}×${b.h} cm · ${b.pieces.length} piezas</span>
    <span><button data-loadboard="${b.id}">Cargar</button> <button data-delboard="${b.id}">Borrar</button></span></li>`).join("")
    ||"<li>Ninguna pizarra guardada.</li>";
  document.querySelectorAll("[data-loadboard]").forEach(btn=>btn.onclick=()=>{
    board=JSON.parse(JSON.stringify(all.find(b=>b.id===btn.dataset.loadboard)));
    $("board-name").value=board.nombre;$("board-size").value=`${board.w}x${board.h}`;selected=null;renderBoard();
  });
  document.querySelectorAll("[data-delboard]").forEach(btn=>btn.onclick=()=>{
    store.set("wm-boards",all.filter(b=>b.id!==btn.dataset.delboard));renderSavedBoards();
  });
}
/* panel de pieza */
const selPiece=()=>board.pieces.find(p=>p.id===selected);
const TERRAIN_PALETTE=["#3f6b35","#2e5230","#6b8f3f","#8a7a4a","#b09a5e","#9a8f7d","#6e6257","#3b6ea5","#4a90b8","#666666","#8a4a3b","#7a5a8a"];
$("terrain-colors").innerHTML=TERRAIN_PALETTE.map(c=>
  `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join("");
function renderPiecePanel(){
  const p=selPiece();$("piece-panel").hidden=!p;if(!p)return;
  normalizePiece(p);
  $("piece-label").value=p.kind==="terrain"?p.terrain:p.label;
  $("piece-side").value=p.side;$("piece-formation").value=p.formation;$("piece-status").value=p.status;
  $("hits-value").textContent=`${p.hits} impactos`;
  const isTerrain=p.kind==="terrain";
  $("terrain-controls").hidden=!isTerrain;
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
$("piece-side").onchange=e=>{const p=selPiece();if(p){p.side=e.target.value;renderBoard()}};
$("piece-formation").onchange=e=>{const p=selPiece();if(p){p.formation=e.target.value;renderBoard()}};
$("piece-status").onchange=e=>{const p=selPiece();if(p){p.status=e.target.value;renderBoard()}};
const rotate=d=>{const p=selPiece();if(p){p.rot=(p.rot+d)%360;renderBoard()}};
$("piece-rot-l").onclick=()=>rotate(-15);$("piece-rot-r").onclick=()=>rotate(15);$("piece-rot-45").onclick=()=>rotate(45);
$("hits-plus").onclick=()=>{const p=selPiece();if(p){p.hits++;renderBoard()}};
$("hits-minus").onclick=()=>{const p=selPiece();if(p){p.hits=Math.max(0,p.hits-1);renderBoard()}};
$("piece-dup").onclick=()=>{const p=selPiece();if(!p)return;
  const c={...p,id:uid(),x:Math.min(board.w,p.x+6),y:Math.min(board.h,p.y+6)};
  board.pieces.push(c);selected=c.id;renderBoard()};
$("piece-del").onclick=()=>{board.pieces=board.pieces.filter(p=>p.id!==selected);selected=null;renderBoard()};

/* PNG: dibuja el estado en un canvas (sin librerías) */
$("board-png").onclick=()=>{
  const scale=8,c=document.createElement("canvas");c.width=board.w*scale;c.height=board.h*scale;
  const x=c.getContext("2d");x.scale(scale,scale);
  x.fillStyle="#5a6b43";x.fillRect(0,0,board.w,board.h);
  x.strokeStyle="rgba(255,255,255,.25)";x.lineWidth=.15;
  for(let i=0;i<=board.w;i+=10){x.beginPath();x.moveTo(i,0);x.lineTo(i,board.h);x.stroke()}
  for(let i=0;i<=board.h;i+=10){x.beginPath();x.moveTo(0,i);x.lineTo(board.w,i);x.stroke()}
  for(const p of board.pieces){
    normalizePiece(p);
    const[w,h]=dims(p);x.save();x.translate(p.x,p.y);x.rotate(p.rot*Math.PI/180);
    x.fillStyle=p.kind==="terrain"?terrainFill(p):sideColor(p.side);
    x.strokeStyle="#111";x.lineWidth=.25;x.beginPath();
    if(p.kind==="terrain"&&p.shape==="ellipse")x.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
    else if(p.kind==="terrain"&&p.shape==="blob"){
      blobPoints(p,w,h).split(" ").forEach((pt,i)=>{const[px,py]=pt.split(",").map(Number);
        i?x.lineTo(px,py):x.moveTo(px,py)});x.closePath();
    }else x.rect(-w/2,-h/2,w,h);
    x.globalAlpha=p.kind==="terrain"?.78:.92;x.fill();x.globalAlpha=1;x.stroke();
    x.fillStyle="#fff";x.font="2.1px sans-serif";x.textAlign="center";
    x.fillText(p.kind==="terrain"?p.terrain:p.label,0,.7);
    const marker=[p.status,p.hits?`💥${p.hits}`:""].filter(Boolean).join(" ");
    if(marker){x.fillStyle="#ffe27a";x.font="2.4px sans-serif";x.fillText(marker,0,-h/2-1)}
    x.restore();
  }
  const a=document.createElement("a");a.download=(board.nombre||"pizarra-warmaster")+".png";
  a.href=c.toDataURL("image/png");a.click();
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
renderCatalog();renderList();renderSavedLists();renderBoard();renderSavedBoards();renderDice();
