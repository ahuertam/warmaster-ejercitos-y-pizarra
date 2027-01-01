"use strict";
/* Warmaster: ejércitos + pizarra. Sin dependencias. Estado en localStorage. */
const $=id=>document.getElementById(id);
let toastTimer,online=null,journal=null,hud=null,coach=null,tableExtras=null;
// En la pestaña Solo la mesa se guarda aparte: la partida contra la máquina no pisa la de Pizarra.
let soloMode=false;
const boardKey=k=>k==="wm-board-current"&&soloMode?"wm-board-solo":k;
const flipped=()=>$("board").classList.contains("flipped");
const viewRatio=n=>flipped()?1-n:n;
document.addEventListener("pointerdown",()=>{$("toast").hidden=true});
function notify(msg) {
  msg=tr(msg);
  const toast=$("toast");
  if(document.querySelector("dialog[open]")){alert(msg);return}
  toast.textContent=msg;toast.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4200);
}
// Las vistas de práctica y espectador nunca toman el autoguardado ni la sesión de juego.
const detachedTable=/^#(practice|watch)=/.test(location.hash);
const temporary=new Map();
const store={
  get(k,d){k=boardKey(k);
    if(detachedTable&&(temporary.has(k)||/^wm-(board|report|solo|dice|room)/.test(k)))return structuredClone(temporary.get(k)??d);
    try{const v=JSON.parse(localStorage.getItem(k))??d;return Array.isArray(d)&&!Array.isArray(v)?d:v}catch{return d}},
  set(k,v){if(detachedTable){temporary.set(boardKey(k),structuredClone(v));return true}
    if(online?.active&&k==="wm-board-current"&&!soloMode)return online.save(v);
    try{localStorage.setItem(boardKey(k),JSON.stringify(v))}
    catch{notify("No se pudo guardar. Comprueba el espacio o los permisos de almacenamiento.");return false}
    if(k==="wm-board-current")journal?.observe(v);
    return true}
};
for(const btn of document.querySelectorAll("[data-close]"))btn.onclick=()=>btn.closest("dialog").close();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// Ataques a distancia con regla especial («1/2+bounce»): número y regla traducida por separado.
const attackParts=s=>{const m=String(s??"").match(/^(.*?)\+(bounce|skewer)$/);return m?[m[1],tr(m[2]==="bounce"?"Rebote":"Ensarte")]:[s,null]};
const attackText=s=>{const [n,rule]=attackParts(s);return rule?n+" + "+rule:s};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- pestañas ---------- */
// Pestañas: Ejércitos, Pizarra y Solo. Solo usa la misma mesa con su propia partida guardada.
function show(view){
  if(detachedTable&&view!=="board")return;
  // Al entrar o salir de Solo se cambia de mesa antes de dibujar.
  // También al ir a Ejércitos: desde allí se despliega en la mesa de Pizarra.
  if((view==="solo")!==soloMode&&typeof soloUI!=="undefined"&&!soloUI.swap(view==="solo"))return;
  const table=view==="board"||view==="solo";
  if(!table&&document.body.classList.contains("wide-table"))leaveWideTable();
  const enter=table&&$("view-board").hidden;
  document.body.classList.toggle("playing",table);
  for(const tab of document.querySelectorAll(".tab"))tab.setAttribute("aria-pressed",tab.id==="tab-"+view);
  if(!table)hideRoll();
  window.scrollTo(0,0);
  $("dock").classList.remove("open");
  $("view-armies").hidden=view!=="armies";$("view-board").hidden=!table;
  for(const name of ["armies","board","solo"])$("tab-"+name).classList.toggle("active",view===name);
  if(enter&&compactBoard.matches&&board.pieces.some(battle.eligible))focusTroops(board.turn.active);
  if(view==="solo")soloUI.entered();
}
$("tab-armies").onclick=()=>show("armies");$("tab-board").onclick=()=>show("board");$("tab-solo").onclick=()=>show("solo");

/* ---------- pizarra (SVG, unidades = cm) ---------- */
let board=store.get("wm-board-current",null)||{id:null,nombre:"",w:180,h:120,pieces:[]};
const actions=createActions(battle,geometry);
function dispatch(type,data){
  const ok=actions.apply(board,actions.event(board,type,data));
  if(ok&&online?.active&&["phase","pass","move","handoff","home"].includes(type))online.intent={type,...data};
  if(!ok)notify("No se pudo aplicar la acción. Revisa la mesa.");
  return ok;
}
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
  for(let dy=geometry.standDepth(p);dy<h;dy+=geometry.standDepth(p))marks+=`M${-w/2} ${dy-h/2}h${w}`;
  return `<path d="${marks}" stroke="#111a" stroke-width=".2"/>
    <path d="M-.8 ${-h/2}l.8 -1 .8 1z" fill="#ffe1a1"/>`;
}
const sideColor=s=>({a:"#3b6ea5",b:"#a53b3b",c:"#3f8a4c",d:"#7d4aa8"})[s]||"#777";
// Jugadores de la partida: 2 por defecto; con 3 entra Verde (aliado de Azul) y con 4 también Morado (aliado de Rojo).
const playerCount=()=>board.players||2;
const playerSides=()=>battle.players.slice(0,playerCount());
const terrainColor=t=>terrainDefaults[t]?.color||"#7a5a8a";
/* valores de partida al crear cada tipo de escenografía */
const terrainDefaults={
  "Bosque":{shape:"ellipse",w:20,h:14,color:"#3f6b35"},
  "Colina":{shape:"ellipse",w:24,h:16,color:"#8a7a4a"},
  "Río":{shape:"rect",w:40,h:6,color:"#377ba1",linear:true},
  "Carretera":{shape:"rect",w:35,h:4,color:"#c69d69",linear:true},
  "Muro":{shape:"rect",w:20,h:3,color:"#77726e",linear:true},
  "Puente":{shape:"rect",w:12,h:5,color:"#946444"},
  "Edificio":{shape:"rect",w:14,h:10,color:"#9a8f7d"},
  "Casa":{shape:"rect",w:9,h:7,color:"#b8603c"},
  "Granja":{shape:"rect",w:19,h:14,color:"#9d8053"},
  "Huerto":{shape:"rect",w:16,h:12,color:"#719348"},
  "Trigal":{shape:"rect",w:20,h:14,color:"#d9ad47"},
  "Rocas":{shape:"blob",w:13,h:10,color:"#7a7571"},
  "Seto":{shape:"rect",w:20,h:3,color:"#3d6a30",linear:true},
  "Empalizada":{shape:"rect",w:20,h:3,color:"#7b5733",linear:true},
  "Ruinas":{shape:"blob",w:16,h:12,color:"#8a8174"},
  "Viñedo":{shape:"rect",w:16,h:12,color:"#6c7a3c"},
  "Pantano":{shape:"blob",w:22,h:14,color:"#4f6a52"},
  "Lago":{shape:"blob",w:22,h:15,color:"#2f6f95"},
  "Duna":{shape:"ellipse",w:24,h:12,color:"#d0a865"},
  "Monolito":{shape:"ellipse",w:7,h:7,color:"#6d6a78"},
  "Torre":{shape:"ellipse",w:8,h:8,color:"#8d8478"},
  "Molino":{shape:"rect",w:10,h:10,color:"#b98a55"},
  "Tienda":{shape:"rect",w:8,h:6,color:"#d4c294"},
  "Bosque muerto":{shape:"blob",w:18,h:13,color:"#5b5040"},
  "Cementerio":{shape:"rect",w:16,h:12,color:"#5f6b4c"},
  "Cráter":{shape:"ellipse",w:12,h:10,color:"#5a4c42"},
  "Barranco":{shape:"rect",w:30,h:5,color:"#3b302a",linear:true},
  "Otro":{shape:"blob",w:18,h:12,color:"#7a5a8a"}};
/* contorno irregular: radios relativos (0..1) guardados en la pieza para que no cambie al redibujar */
function newBlob(){const n=9;return Array.from({length:n},()=>0.68+Math.random()*0.32)}
/* compatibilidad con pizarras guardadas antes de forma/tamaño/color */
function normalizePiece(p){
  if(p.kind==="unit"&&p.formation==="single")p.formation="line";
  if(p.kind!=="terrain")return p;
  if(p.label==null)p.label=p.terrain;
  if(!["ellipse","rect","blob","route"].includes(p.shape))p.shape=(terrainDefaults[p.terrain]||{}).shape||"ellipse";
  if(!(p.w>0))p.w=18;if(!(p.h>0))p.h=10;
  if(p.color!==null&&!/^#[0-9a-f]{6}$/i.test(p.color||""))p.color=null;
  if(p.shape==="blob"&&!(Array.isArray(p.blob)&&p.blob.length>=5))p.blob=newBlob();
  return p;
}
const terrainFill=p=>p.color||terrainColor(Object.hasOwn(terrainDefaults,p.terrain)?p.terrain:"Otro");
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
    const [sign,base]=tokenTypes[p.token];
    const color=p.token==="Objetivo"&&p.side!=="n"?sideColor(battle.team(p.side)):base;
    return `<circle class="body" r="2" fill="${color}" stroke="#ffe0a2" stroke-width=".28"/>
      <text fill="white" text-anchor="middle" font-size="3.1" font-weight="bold" y="1">${sign}</text>
      ${p.reward?`<text fill="#fff1bc" text-anchor="middle" font-size="2" y="4">${p.reward} PV</text>`:""}`;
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
const terrainLayer=new Map([["Colina",-3],["Duna",-3],["Cráter",-2],["Barranco",-2],["Lago",-2],["Pantano",-2],["Río",-2],["Carretera",-1]]);
const layer=p=>p.kind==="terrain"?(terrainLayer.get(p.terrain)??0):p.kind==="unit"?1:2;
function terrainPatterns(scope){
  return `<defs>
    <pattern id="${scope}-trees" width="6" height="5" patternUnits="userSpaceOnUse">
      <path d="M1.5 0 0 3h3zM4.6 1.8 3.1 4.9h3z" fill="#162e23" stroke="#90b269" stroke-width=".28"/>
    </pattern>
    <pattern id="${scope}-waves" width="7" height="2.8" patternUnits="userSpaceOnUse">
      <path d="M0 1.4q1.75 -1.6 3.5 0t3.5 0" fill="none" stroke="#bce9e8" stroke-width=".35"/>
    </pattern>
    <pattern id="${scope}-stone" width="4" height="3" patternUnits="userSpaceOnUse">
      <path d="M0 0H4M0 1.5H4M2 0v1.5M0 1.5V3" stroke="#392518" stroke-width=".35"/>
    </pattern>
  </defs>`;
}
function shapeSvg(p,w,h,fill,scope="table"){
  const common=`class="body" fill="${fill}" fill-opacity="${p.kind==="terrain"?.78:.92}" stroke="#111" stroke-width=".25"`;
  if(p.character)return `<circle ${common} r="1.25" stroke="#ffe0a2"/>`;
  const rect=`rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx=".45"`;
  if(p.kind!=="terrain")return `<${rect} ${common}/>`;
  if(p.shape==="route")return pathArt(p,fill);
  const shape=p.shape==="ellipse"?`ellipse rx="${w/2}" ry="${h/2}"`:
    p.shape==="blob"?`polygon points="${blobPoints(p,w,h)}" stroke-linejoin="round"`:rect;
  const base=`<${shape} ${common}/>`;
  if(p.section==="gate"||p.section==="gate-tower")return base+
    '<path d="M-1.6 0H1.6M-1.35 -.8V.8M1.35 -.8V.8" stroke="#422815" stroke-width=".52"/>'+
    '<path d="M-1.1 0H1.1" stroke="#ffd47e" stroke-width=".29"/>';
  if($("terrain-art").checked){
    const detail=sceneryArt(p,shape,scope);
    if(detail)return base+detail;
  }
  const texture=new Map([["Bosque","trees"],["Muro","stone"],["Edificio","stone"],["Ruinas","stone"],["Torre","stone"],["Bosque muerto","trees"],["Río","waves"],["Lago","waves"],["Pantano","waves"]]).get(p.terrain);
  if(texture)return base+`<${shape} fill="url(#${scope}-${texture})" opacity=".8" pointer-events="none"/>`;
  if(p.terrain==="Colina"||p.terrain==="Duna")return base+[.8,.58,.36].map(s=>`<${shape} transform="scale(${s})" fill="#efcb7b" fill-opacity=".12" stroke="#6b4d25" stroke-width=".55"/>`).join("");
  return base;
}

function gridSvg({w,h,showGrid,groundColor,landscape}){
  if(showGrid===false)return "";
  const rgb=(groundColor||landscapes[landscape||"pradera"][1]).slice(1).match(/../g).map(v=>parseInt(v,16));
  const ink=rgb[0]*.3+rgb[1]*.6+rgb[2]*.1>145?"rgba(18,30,44,.38)":"rgba(255,255,255,.3)";
  let g='<g class="grid-lines" stroke="'+ink+'" stroke-width=".15" pointer-events="none">';
  for(let x=0;x<=w;x+=10)g+=`<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
  for(let y=0;y<=h;y+=10)g+=`<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  return g+"</g>";
}
// Las zonas impresas son orientativas. La guía opcional tiene sus propias franjas.
function lengthwise(table){
  return !table.setup&&["WM04","WM10","AS01","AS02"].includes(table.sceneRef);
}
function zonesSvg(table){
  const {w,h,pieces,sceneRef,setup}=table;
  const rect=(x,y,width,height,side)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${sideColor(side)}" opacity=".22"/>`;
  // Con aliado, la franja del equipo se parte en dos mitades como en el despliegue automático.
  const ally={a:"c",b:"d"},seats=battle.players.slice(0,table.players||(table.alliedLayout?4:2));
  const band=(x,y,width,height,side)=>{
    if(!seats.includes(ally[side]))return rect(x,y,width,height,side);
    if(lengthwise(table))return rect(x,y,width,height/2,side)+rect(x,y+height/2,width,height/2,ally[side]);
    const size=width*(table.alliedLayout==="corners"&&!setup?0.38:0.5);
    return rect(x,y,size,height,side)+rect(x+width-size,y,size,height,ally[side]);
  };
  let zones;
  if(!setup&&sceneRef==="AS01"){
    // Las bandas solo describen la plantilla inicial.
    zones=w===120&&h===120?band(0,0,56,h,"a")+band(96,36,24,48,"b"):"";
  }else if(!setup&&sceneRef==="AS02"){
    const tower=pieces.find(p=>p.section==="tower");
    zones=tower?band(0,0,Math.max(0,tower.x-62),h,"a")+
      `<rect x="${tower.x-22}" y="${tower.y-22}" width="44" height="44" rx="20" fill="#e18250" fill-opacity=".12" stroke="#ffd484" stroke-width=".34" stroke-dasharray="1 .6"/>`:"";
  }else if(lengthwise(table)){
    const montfort=sceneRef==="WM04";
    const left=montfort?20:w/2-30,right=montfort?w-35:w/2+30;
    zones=band(0,0,left,h,"a")+band(right,0,w-right,h,"b");
  }else if(!setup&&sceneRef==="WM06"){
    const tower=pieces.find(p=>p.kind==="terrain"&&p.label==="Totsmann");
    zones=tower?`<circle cx="${tower.x}" cy="${tower.y}" r="20" fill="#648ecf" fill-opacity=".12" stroke="#bfd9ff" stroke-width=".34" stroke-dasharray="1 .6"/>`:"";
  }else{
    const depth=!setup&&table.alliedLayout?30:!setup&&sceneRef?20:deployment.depth(table),bottom=setup?.bottom||"a";
    zones=band(0,h-depth,w,depth,bottom)+band(0,0,w,depth,opponent(bottom));
  }
  return '<g class="deployment-zones" pointer-events="none">'+zones+'</g>';
}
function setGrid(visible){
  board.showGrid=visible;
  renderBoard();
}
$("show-grid").onchange=()=>setGrid($("show-grid").checked);
for(const key of ["sharedCommand","sequential","battlePlans"])$(key).onchange=e=>{
  if(e.target.checked)board[key]=true;
  else delete board[key];
  renderBoard();
};
for(const key of battle.variants)$("opt-"+key).onchange=e=>{
  if(e.target.checked)(board.variants??={})[key]=true;
  else if(board.variants){
    delete board.variants[key];
    if(!Object.keys(board.variants).length)delete board.variants;
  }
  renderBoard();
};
$("players").onchange=e=>{
  const grow=+e.target.value>playerCount();
  const n=+e.target.value,gone=battle.players.slice(n);
  // Reducir jugadores no borra tropas: avisa si quedan piezas de un aliado retirado.
  if(board.pieces.some(p=>p.kind==="unit"&&gone.includes(p.side)))notify("Quedan tropas de un aliado retirado. Cámbialas de bando en Pieza o retíralas.");
  if(n===2){delete board.players;delete board.sharedCommand;delete board.sequential}
  else board.players=n;
  $("ally-options").open=grow;
  renderBoard();
};
$("grid-toggle").onclick=()=>setGrid(board.showGrid===false);

// Solo los títulos y notas originales de la colección tienen traducción.
function scenarioText(text,field,lang=locale){
  return lang!=="es"&&SCENARIOS.some(scene=>scene[field]===text)?translate(text,lang):text;
}
// Misma geometría para la mesa y las láminas. La versión limpia lee una revisión congelada.
function pieceLayer(board,{clean=false,lang=locale,focusPiece=null,highlighted=[],groupIds=new Map()}){
  let g="";
  const pending=new Set(!clean&&board.setup?deployment.next(board):[]);
  const illustrations=unitIllustrations(clean,lang);
  for(const p of [...board.pieces].sort((a,b)=>layer(a)-layer(b))){
    if(!clean&&tool==="route"&&tracing?.id===p.id)continue;
    if(!clean){normalizePiece(p);geometry.constrain(p,board)}
    const[w,h]=dims(p);
    const fill=p.kind==="terrain"?terrainFill(p):sideColor(p.side);
    const label=pieceLabel(p,lang);
    const short=p.character?({General:"G",Héroe:"H",Hechicero:"M"}[p.tipo]||label[0]||"P"):
      label.length>Math.max(4,w)?label.slice(0,Math.max(3,w-1))+"…":label;
    const marker=[p.impassable?"⛔":null,translate(p.status,lang),p.confused&&p.status!=="Confundida"?translate("Confundida",lang):"",p.hits?`💥${p.hits}`:""].filter(Boolean).join(" ");
    if(p.brigade&&!groupIds.has(p.brigade))groupIds.set(p.brigade,groupIds.size+1);
    const focus=highlighted.includes(p);
    const locked=!clean&&board.terrainLocked&&p.kind==="terrain"&&tool==="move";
    const art=illustrations.draw(p);
    g+=`<g class="piece ${p===focusPiece?"selected":""}${focus?" highlighted":""}${locked?" locked":""}" data-id="${esc(p.id)}"
        transform="translate(${p.x} ${p.y}) rotate(${p.rot})">
      ${accessory(p)?accessorySvg(p):["custom","posed"].includes(p.formation)?formationSvg(p,fill,!!art):shapeSvg(p,w,h,fill)}
      ${art}
      ${p.kind==="unit"&&!p.character&&!["custom","posed"].includes(p.formation)?standMarks(p,w,h):""}
      <title>${esc(label)}${p.brigade?" · "+translate("Brigada",lang)+" "+groupIds.get(p.brigade):""}</title>
      ${p.brigade?`<text class="group-id" x="${-w/2}" y="${h/2+1.9}" fill="#ffdd94" stroke="#181710" stroke-width=".34" paint-order="stroke" font-size="1.85">B${groupIds.get(p.brigade)}</text>`:""}
      <text text-anchor="middle" transform="rotate(${Math.cos(p.rot*Math.PI/180)<0?180:0})" dy=".66" font-size="2" font-weight="600" stroke="#151b21" stroke-width=".28" paint-order="stroke" fill="#fff" style="pointer-events:none"
        ${!p.character&&short.length*1.14>w-.7?`textLength="${w-.7}" lengthAdjust="spacingAndGlyphs"`:""}>${art||accessory(p)||["custom","posed"].includes(p.formation)||hideTerrainLabel(p)?"":esc(short)}</text>
      ${art?illustrations.label(p,h):""}
      ${marker?`<text text-anchor="middle" y="${-h/2-1}" font-size="2.4" fill="#ffe27a" stroke="#000" stroke-width=".12" style="pointer-events:none">${esc(marker)}</text>`:""}
    </g>`;
    if(pending.has(p))g+=`<g pointer-events="none" stroke="#ffe093" fill="none" stroke-width=".27" stroke-dasharray=".65 .35">${geometry.parts(p).map(part=>`<polygon points="${geometry.contour(part).map(point).join(" ")}"/>`).join("")}</g>`;
  }
  return illustrations.defs()+g;
}
function renderBoard(persist=true){
  const wrap=$("board-wrap");
  const followBottom=compactBoard.matches&&wrap.scrollTop>0&&wrap.scrollHeight-wrap.scrollTop-wrap.clientHeight<8;
  const svg=$("board");svg.setAttribute("viewBox",`0 0 ${board.w} ${board.h}`);
  const focusPiece=drag?.touch?drag.p:selPiece();
  const highlighted=tool==="brigade"?draft:battle.members(board,focusPiece);
  $("show-grid").checked=board.showGrid!==false;
  for(const key of battle.variants){
    $("opt-"+key).checked=!!board.variants?.[key];
    $("opt-"+key).disabled=!!(online?.active&&(!online.host||online.secret));
  }
  $("players").value=String(playerCount());
  $("players-hint").hidden=playerCount()===2;
  $("ally-options").hidden=playerCount()===2||soloMode;
  for(const key of ["sharedCommand","sequential","battlePlans"]){
    $(key).checked=!!board[key];
    $(key).disabled=!!(online?.active&&(!online.host||online.secret));
  }
  $("grid-toggle").setAttribute("aria-pressed",board.showGrid!==false);
  $("grid-toggle").title=tr(board.showGrid===false?"Mostrar rejilla":"Ocultar rejilla");
  renderTerrainControls();
  let g=terrainPatterns("table")+landscapeSvg(board,"table")+gridSvg(board);
  g+=zonesSvg(board);
  $("battle-brief").hidden=!board.sceneRef;
  $("section-tools").hidden=!board.sceneRef?.startsWith("AS");
  $("section-add").disabled=!!board.terrainLocked;
  $("battle-title").textContent=scenarioText(board.sceneName,"nombre")||tr("Batalla");
  $("battle-notes").textContent=scenarioText(board.sceneNotes,"notes")||"";
  const groupIds=new Map();
  g+=pieceLayer(board,{focusPiece,highlighted,groupIds});
  if(measurePts.length){
    g+=measurePts.map(pt=>`<circle cx="${pt.x}" cy="${pt.y}" r="1" fill="#ffe27a"/>`).join("");
    if(measurePts.length===2){
      const[a,b]=measurePts,d=Math.hypot(b.x-a.x,b.y-a.y);
      g+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#ffe27a" stroke-width=".4" stroke-dasharray="1.4 1"/>
          <text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-1.5}" text-anchor="middle" font-size="3.4" fill="#ffe27a" stroke="#000" stroke-width=".15">${d.toFixed(1)} cm</text>`;
    }
  }
  svg.innerHTML=g+overlay();
  renderMatch();
  if(persist)store.set("wm-board-current",board);
  renderPieceIndex();
  renderPiecePanel();
  renderProfile();
  renderArtControls();
  renderBrigades();
  renderSetup();
  renderReserves();
  combatOptions();
  if(typeof soloUI!=="undefined")soloUI.render();
  hud?.render(groupIds);
  if($("facing-dialog").open)facing.refresh();
  if(followBottom)wrap.scrollTop=wrap.scrollHeight;
}
function svgPoint(ev){
  const r=$("board").getBoundingClientRect();
  return{x:viewRatio((ev.clientX-r.left)/r.width)*board.w,y:viewRatio((ev.clientY-r.top)/r.height)*board.h};
}
let drag=null,pan=null;
function pieceAt(ev,pt){
  const exact=ev.target.closest(".piece:not(.locked)");
  if(exact||ev.pointerType!=="touch"||!["move","brigade","charge","spell","shoot"].includes(tool))return exact;
  // Ampliar la zona táctil en pantalla, sin cambiar las peanas ni las mediciones.
  let best=10*board.w/$("board").getBoundingClientRect().width,match;
  for(const p of board.pieces){
    if(p.kind!=="unit"||(!["move","spell"].includes(tool)&&p.character))continue;
    const gap=p.character?geometry.distance(p,pt)-1.25:geometry.edgeDistance(pt,p);
    if(gap<best){best=gap;match=p}
  }
  if(match)return Array.from($("board").querySelectorAll(".piece")).find(el=>el.dataset.id===match.id);
}
function tapBoard(pt,id){
  if(tool==="route")return tracePoint(pt);
  if(tool==="shoot"||tool==="spell"||tool==="charge"||tool==="brigade"){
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
  if(hud?.picking()){
    pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY,start:{x:ev.clientX,y:ev.clientY},destination:pt};
    $("board").setPointerCapture(ev.pointerId);
    return;
  }
  const g=pieceAt(ev,pt);
  if(tool==="move"&&g&&online?.active){
    const p=board.pieces.find(x=>x.id===g.dataset.id);
    if(p?.kind==="unit"&&p.side!==online.side){
      if(ev.pointerType!=="touch")return openProfile(p);
      pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY,start:{x:ev.clientX,y:ev.clientY},profile:p};
      $("board").setPointerCapture(ev.pointerId);
      return;
    }
  }
  if(tool==="move"&&ev.shiftKey&&g){
    const p=selPiece();
    resetSelection("brigade");
    if(battle.eligible(p))draft=battle.members(board,p);
  }
  if(tool==="route"&&ev.target.hasAttribute("data-node")){
    const node=+ev.target.dataset.node;
    pan={node,original:tracing.points[node]};
    $("board").setPointerCapture(ev.pointerId);
    return;
  }
  if(tool!=="move"){
    pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY,
      start:{x:ev.clientX,y:ev.clientY},pt,id:g?.dataset.id};
    $("board").setPointerCapture(ev.pointerId);
    return;
  }
  // En táctil, mostrar la ficha antes de soltar cambia el alto del marco. El
  // ResizeObserver reajustaría la escala, desplazando la pieza bajo el dedo.
  const touch=ev.pointerType==="touch";
  if(touch&&!g){
    pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY,start:{x:ev.clientX,y:ev.clientY},background:true};
    $("board").setPointerCapture(ev.pointerId);
    return;
  }
  if(!touch)selected=g?g.dataset.id:null;
  if(!g){
    openPanel("table",false);
    if(zoom>1||wrap.scrollHeight>wrap.clientHeight){
      pan={x:wrap.scrollLeft+ev.clientX,y:wrap.scrollTop+ev.clientY};
      $("board").setPointerCapture(ev.pointerId);
    }
  }
  if(g){
    const p=board.pieces.find(q=>q.id===g.dataset.id);
    drag={p,start:{x:ev.clientX,y:ev.clientY},entries:captureGroup(p),dx:p.x-pt.x,dy:p.y-pt.y,pointer:ev.pointerId,touch};
    $("board").setPointerCapture(ev.pointerId);
    if(touch){
      const ids=new Set(drag.entries.map(e=>e.p.id));
      for(const el of $("board").querySelectorAll(".piece")){
        el.classList.toggle("selected",el===g);
        el.classList.toggle("highlighted",ids.has(el.dataset.id));
      }
      $("overlay").replaceChildren();
      return;
    }
    openPanel("piece",false);
  }
  renderBoard(false);
  if(drag){
    const corrected=svgPoint(ev);
    drag.dx=drag.p.x-corrected.x;drag.dy=drag.p.y-corrected.y;
  }
});
$("board").addEventListener("pointermove",ev=>{
  if(pan&&ev.isPrimary){
    if(pan.node!==undefined&&tracing)return dragNode(pan.node,svgPoint(ev));
    if(pan.start&&geometry.distance(pan.start,{x:ev.clientX,y:ev.clientY})>5)pan.moved=true;
    if(!pan.start||pan.moved)$("board-wrap").scrollTo(pan.x-ev.clientX,pan.y-ev.clientY);
    return;
  }
  if(!drag||!ev.isPrimary)return;
  // Una pequeña oscilación al tocar debe seleccionar, sin gastar movimiento ni crear una orden.
  if(!drag.intent&&Math.hypot(ev.clientX-drag.start.x,ev.clientY-drag.start.y)<=(drag.touch?3:2))return;
  const pt=svgPoint(ev);
  const {entries,dx,dy}=drag;
  const deltaX=pt.x+dx-entries[0].before.x;
  const deltaY=pt.y+dy-entries[0].before.y;
  drag.intent={id:drag.p.id,dx:deltaX,dy:deltaY};
  const preview=actions.preview(board,drag.intent);
  if(!preview)return;
  online?.ghost(drag.intent);
  for(const el of $("board").querySelectorAll(".highlighted")){
    const piece=preview.find(p=>p.id===el.dataset.id);
    if(piece)el.setAttribute("transform",`translate(${piece.x} ${piece.y}) rotate(${piece.rot})`);
  }
  if(drag.p.kind==="unit"){
    const d=geometry.distance(drag.p,preview.find(p=>p.id===drag.p.id));
    const remaining=entries.map(({p})=>Math.max(0,battle.paces(p,board.turn,board).move-(p.spent||0)));
    const limit=Math.min(...remaining);
    const out=$($("brigade-bar").hidden?"tool-help":"brigade-hint");
    // Una segunda línea del aviso tampoco debe redimensionar la mesa.
    if(drag.touch&&!drag.hint){
      drag.hint=out;
      out.style.height=out.getBoundingClientRect().height+"px";
    }
    const over=d>limit+1e-7;
    out.textContent=cm(d)+" / "+cm(limit)+(english?(over?" · Beyond normal move":" · Normal move"):tr(over?" · Supera el paso ordinario":" · Movimiento ordinario"));
    if(coach?.enabled()&&remaining.some(n=>n>limit+1e-7)){
      const slow=entries[remaining.indexOf(limit)].p;
      out.textContent+=" · "+pieceLabel(slow)+(over?" −"+cm(d-limit):"");
    }
    hud?.distance(out.textContent,over,ev);
    $("overlay").innerHTML=preview.map(p=>movementSvg(entries.find(e=>e.p.id===p.id).p,p,over)).join("");
  }
});
$("board").addEventListener("pointerup",ev=>{
  if(!ev.isPrimary)return;
  if(pan?.start&&!pan.moved){
    if(pan.destination)hud.place(pan.destination);
    else if(pan.background){selected=null;openPanel("table",false);renderBoard(false)}
    else if(pan.profile)openProfile(pan.profile);
    else tapBoard(pan.pt,pan.id);
  }
  pan=null;
  if(drag&&ev.pointerId===drag.pointer){
    if(drag.touch&&!drag.intent&&hud?.chooseNear(svgPoint(ev),drag.p)){cancelDrag();return}
    if(drag.touch){selected=drag.p.id;openPanel("piece",false)}
    if(drag.hint)drag.hint.style.removeProperty("height");
    online?.release();
    if(!drag.intent){
      const piece=drag.p,point=svgPoint(ev);
      cancelDrag();
      if(ev.pointerType==="touch"&&piece.kind==="unit"){
        // En modo clásico la ficha cambia el alto de la mesa al soltar.
        // Mantener el punto tocado bajo el dedo para el segundo toque.
        layoutZoom();
        const rect=$("board").getBoundingClientRect();
        $("board-wrap").scrollBy(rect.left+rect.width*viewRatio(point.x/board.w)-ev.clientX,
          rect.top+rect.height*viewRatio(point.y/board.h)-ev.clientY);
      }
      facing.tap(piece,ev);
      return;
    }
    if(!movePieces(drag.entries,drag.intent)){cancelDrag();return}
    drag=null;renderBoard();
  }
});
function movePieces(entries,intent){
  if(!dispatch("move",intent))return false;
  const hazard=board.pieces.find(t=>t.kind==="terrain"&&entries.some(({p,before})=>{
    if(!battle.eligible(p))return false;
    if(p.pace===100)return (geometry.ruleFor(t).flyOver===false||!geometry.crossable(t,{tipo:"Infantería"}))&&
      geometry.stands(p).some(s=>geometry.overlap(s,t)&&!geometry.bridged(board,{from:s,to:s},t));
    return !geometry.crossable(t,p)&&geometry.travel({...p,...before},p).some(path=>
      geometry.sweeps(path,t)&&!geometry.bridged(board,path,t));
  }));
  if(hazard)notify(tr("Revisa el paso por ")+hazard.label+tr(" · infranqueable. Puedes deshacer el movimiento."));
  else if(entries.some(({p})=>geometry.descentIssue(board,p)))notify("Descenso cauteloso · termina a más de 1 cm del enemigo. Puedes deshacer.");
  moves.recordGroup(entries);
  return true;
}
function cancelDrag(ev){
  if(ev?.isPrimary===false)return;
  if(pan?.node!==undefined&&tracing){tracing.points[pan.node]=pan.original;renderBoard(false)}
  pan=null;
  if(!drag)return;
  if(drag.hint)drag.hint.style.removeProperty("height");
  online?.release();
  drag=null;renderBoard(false);
}
for(const name of ["pointercancel","lostpointercapture"])$("board").addEventListener(name,cancelDrag);
document.addEventListener("keydown",ev=>{
  if(ev.key==="Escape")cancelDrag();
});
function syncSize() {
  const size=board.w+"x"+board.h;
  const select=$("board-size");
  select.querySelector("[data-custom]")?.remove();
  if(!Array.from(select.options).some(option=>option.value===size)){
    const option=new Option(board.w+" × "+board.h+" cm",size);
    option.dataset.custom="";select.add(option,0);
  }
  select.value=size;
}
$("board-name").onchange=e=>{board.nombre=e.target.value;store.set("wm-board-current",board)};
$("add-unit").onclick=()=>{resetSelection();const p=mkPiece({side:online?.side||"a",x:20+Math.random()*30,y:battle.team(online?.side||"a")==="b"?15:board.h-15});board.pieces.push(p);selected=p.id;openPanel("piece");renderBoard();centerPiece(p)};
$("add-terrain").onclick=()=>{
  resetSelection();
  const tipo=$("new-terrain").value;
  const d=terrainDefaults[tipo]||terrainDefaults.Otro;
  const p=mkPiece({kind:"terrain",terrain:tipo,label:tipo,side:"n",x:board.w/2,y:board.h/2,
    shape:d.shape,w:d.w,h:d.h,color:null,blob:d.shape==="blob"?newBlob():null});
  board.pieces.push(p);selected=p.id;openPanel("piece");renderBoard();centerPiece(p);
};
$("board-clear").onclick=()=>{
  if(!confirm(board.terrainLocked?tr("¿Vaciar la mesa conservando la escenografía bloqueada?"):tr("¿Vaciar la pizarra?")))return;
  if(!backupTable())return;
  journal?.pause();if(soloMode)soloUI.forget();
  board.pieces=board.pieces.filter(p=>board.terrainLocked&&p.kind==="terrain");
  if(!board.terrainLocked){delete board.sceneRef;delete board.sceneName;delete board.sceneNotes}
  board.fallen=[];delete board.cost;delete board.reserves;delete board.bonus;delete board.notes;delete board.setup;resetMatch();resetSelection();renderBoard();
};
$("board-save").onclick=()=>{
  board.nombre=$("board-name").value.trim()||"Batalla";board.id=board.id||uid();
  const all=store.get("wm-boards",[]).filter(b=>b.id!==board.id);
  all.push(JSON.parse(JSON.stringify(board)));if(!store.set("wm-boards",all))return;renderSavedBoards();renderBoard();
  notify("Pizarra guardada en este navegador.");
};
function loadBoard(next) {
  // En Solo, el acta de Pizarra sigue intacta y el deshacer de la máquina ya no aplica.
  journal?.pause();if(soloMode)soloUI.forget();
  board=next;
  initMatch();
  $("board-name").value=board.nombre;
  syncSize();
  resetSelection();renderBoard();setZoom(1);
}
function renderSavedBoards(){
  const all=store.get("wm-boards",[]);
  $("saved-boards").innerHTML=all.map(b=>`<li><span><strong>${esc(b.nombre||tr("Batalla"))}</strong> · ${b.w}×${b.h} cm · ${b.pieces.length} ${english?"pieces":tr("piezas")}</span>
    <span><button data-loadboard="${esc(b.id)}">${tr("Abrir")}</button> <button data-delboard="${esc(b.id)}">${tr("Borrar")}</button></span></li>`).join("")
    ||"<li>"+tr("Ninguna pizarra guardada.")+"</li>";
  document.querySelectorAll("[data-loadboard]").forEach(btn=>btn.onclick=()=>{
    if(backupTable())loadBoard(structuredClone(all.find(b=>b.id===btn.dataset.loadboard)));
  });
  document.querySelectorAll("[data-delboard]").forEach(btn=>btn.onclick=()=>{
    if(!confirm(tr("¿Borrar la pizarra guardada?")))return;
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
  if(document.activeElement!==$("piece-label"))$("piece-label").value=pieceLabel(p);
  for(const o of $("piece-side").options)o.hidden=["c","d"].includes(o.value)&&!playerSides().includes(o.value)&&p.side!==o.value;
  $("piece-side").value=p.side;$("piece-formation").value=p.formation;$("piece-status").value=p.status;
  $("piece-confused").checked=battle.confused(p);
  $("piece-blunders").value=p.blunders||0;
  for(const id of ["piece-confused","piece-blunders"])$(id).parentElement.hidden=!battle.eligible(p);
  $("hits-value").textContent=`${p.hits} ${tr("impactos")}`;
  const isTerrain=p.kind==="terrain";
  $("objective-fields").hidden=p.kind!=="marker"||p.token!=="Objetivo";
  // Los objetivos son del equipo: un marcador de Verde o Morado cuenta para Azul o Rojo.
  $("objective-side").value=p.side==="n"?"n":battle.team(p.side);
  $("objective-points").value=p.reward||0;
  $("impassable").checked=!!p.impassable;
  $("fortified").checked=!!p.fortified;
  $("fortified").parentElement.hidden=!!p.character;
  $("defended").checked=!!p.defended;
  $("defended").parentElement.hidden=!!p.character;
  renderPieceMount(p);
  $("terrain-controls").hidden=!isTerrain;
  $("quick-label").textContent=pieceLabel(p);
  $("piece-kind").parentElement.hidden=p.kind!=="unit";
  $("piece-label").parentElement.hidden=p.kind==="ruler";
  for(const id of ["piece-side","piece-status"])$(id).parentElement.hidden=accessory(p);
  for(const id of ["hits-minus","hits-plus","hits-value"])$(id).hidden=accessory(p);
  $("piece-kind").value=p.character?"character":"unit";
  for(const id of ["piece-front","piece-count","piece-formation"])$(id).parentElement.hidden=p.kind!=="unit"||!!p.character;
  $("piece-front").value=p.depth===6?"large":p.front||4;
  $("piece-count").value=p.stands||3;
  $("reform-open").hidden=p.character||(p.stands||3)<2;
  $("piece-envelop").hidden=p.kind!=="unit"||!["order","initiative"].includes(p.maneuver)||p.formation==="posed"||!geometry.envelop(board,p).unit;
  $("piece-wheel").hidden=p.kind!=="unit"||tool!=="move";
  $("rotation").value=p.rot;
  $("piece-coords").textContent=`X ${p.x.toFixed(1)} · Y ${p.y.toFixed(1)} cm · ${p.character?"Ø 2,5 cm · "+tr("Mando")+" "+(p.mando||"–"):dims(p).join(" × ")+" cm"}`;
  if(isTerrain){
    $("terrain-treatment").value=p.treatment||"";
    const rule=geometry.ruleFor(p);
    const marsh=["Pantano","Pantano (tabla)"].includes(geometry.terrainAs(p));
    $("terrain-effects").textContent=[
      tr(p.impassable||rule.enter==="none"?"Infranqueable":rule.enter==="all"?"Todos los tipos":rule.enter==="infantry"?"Solo infantería":"Infantería, caballería y monstruos"),
      rule.dense?tr("Mando")+" −1":null,rule.rough?tr("Sin bono de carga"):null,rule.broken?tr("Formación irregular"):null,
      rule.sight==="dense"?tr("Visión limitada a 2 cm"):rule.sight?tr("Bloquea la visión"):null,
      marsh?tr("Pantano usa la FAQ. Pantano (tabla) admite también caballería y monstruos."):null,
      tr("El dibujo se mantiene.")
    ].filter(Boolean).join(" · ");
    $("terrain-type").value=Object.hasOwn(terrainDefaults,p.terrain)?p.terrain:"Otro";
    const path=p.shape==="route";
    $("terrain-type").parentElement.hidden=!!p.section;
    const variant=$("terrain-variant");
    variant.parentElement.hidden=!geometry.hasVariant(p)||!$("terrain-art").checked;
    if(!variant.parentElement.hidden){
      variant.replaceChildren(new Option(tr("Diseño original"),"base"),new Option(tr(geometry.sceneryVariants[p.terrain]),"alt"));
      variant.value=p.sceneryAlt?"alt":"base";
      variant.disabled=!!board.terrainLocked;
    }
    $("terrain-shape").parentElement.hidden=$("object-size").hidden=path||!!p.section;
    $("route-properties").hidden=!path;
    $("route-width").value=p.breadth||4;
    for(const o of $("terrain-type").options)o.disabled=path&&!terrainDefaults[o.value].linear;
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
$("objective-side").onchange=$("objective-points").onchange=()=>{
  dispatch("objective",{id:selected,side:$("objective-side").value,reward:numeric("objective-points",0,99999)});
  renderBoard();
};
$("terrain-treatment").replaceChildren(new Option("Según el dibujo",""),...geometry.treatmentNames.map(name=>new Option(name,name)));
$("terrain-treatment").onchange=e=>{
  const p=selPiece();if(!p||p.kind!=="terrain"||board.terrainLocked)return;
  if(e.target.value)p.treatment=e.target.value;else delete p.treatment;
  renderBoard();
};
$("impassable").onchange=e=>{selPiece().impassable=e.target.checked;renderBoard()};
$("terrain-variant").onchange=e=>{
  const p=selPiece();
  if(board.terrainLocked||!geometry.hasVariant(p)||!$("terrain-art").checked)return;
  if(e.target.value==="alt")p.sceneryAlt=true;else delete p.sceneryAlt;
  renderBoard();
};
$("terrain-type").onchange=e=>{const p=selPiece();if(!p||p.kind!=="terrain"||p.section||board.terrainLocked)return;
  delete p.sceneryAlt;
  if(p.terrain===p.label)p.label=e.target.value;
  p.terrain=e.target.value;p.color=null;renderBoard()};
$("terrain-shape").onchange=e=>{const p=selPiece();if(!p||p.kind!=="terrain")return;
  p.shape=e.target.value;if(p.shape==="blob"&&!p.blob)p.blob=newBlob();renderBoard()};
$("terrain-blob-new").onclick=()=>{const p=selPiece();if(p&&p.kind==="terrain"){p.blob=newBlob();renderBoard()}};
const setTerrainSize=(key,v)=>{const p=selPiece();if(!p||p.kind!=="terrain"||p.section)return;
  const size=Math.max(key==="w"?4:3,Math.min(key==="w"?80:60,Math.round(v)||p[key]));
  if(!geometry.fits({...p,[key]:size},board)){
    renderPiecePanel();return notify("El terreno no cabe con esas medidas.");
  }
  p[key]=size;moves.forget([p]);renderBoard()};
for(const key of ["w","h"]){
  const field=$("terrain-"+key);
  field.oninput=e=>{
    if(!online?.active)setTerrainSize(key,+e.target.value);
    else $("terrain-"+key+"-value").textContent=e.target.value+" cm";
  };
  field.onchange=e=>{if(online?.active)setTerrainSize(key,+e.target.value)};
}
$("terrain-w-minus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("w",p.w-1)};
$("terrain-w-plus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("w",p.w+1)};
$("terrain-h-minus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("h",p.h-1)};
$("terrain-h-plus").onclick=()=>{const p=selPiece();if(p)setTerrainSize("h",p.h+1)};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
  const p=selPiece();if(p&&p.kind==="terrain"){p.color=b.dataset.color;renderBoard()}});
$("terrain-color-custom").onchange=e=>{const p=selPiece();
  if(p&&p.kind==="terrain"){p.color=e.target.value;renderBoard()}};
$("piece-label").oninput=e=>{if(online?.active)return;const p=selPiece();if(!p)return;
  p.label=e.target.value;renderBoard()};
$("piece-label").onchange=e=>{const p=selPiece();if(p&&online?.active){p.label=e.target.value;renderBoard()}};
$("piece-kind").onchange=e=>{const p=selPiece();if(p){battle.detach(board,p);regularize(p);p.character=e.target.value==="character";if(p.character)delete p.depth;if(p.character&&!["General","Héroe","Hechicero"].includes(p.tipo))p.tipo="Héroe";renderBoard()}};
$("piece-side").onchange=e=>{const p=selPiece();if(p){battle.detach(board,p);p.side=e.target.value;renderBoard()}};
$("piece-formation").onchange=e=>{
  const p=selPiece();
  if(e.target.value==="custom"){e.target.value=p.formation;openReform();return}
  reformPiece(p,q=>{regularize(q);q.formation=e.target.value});renderBoard();
};
$("fortified").onchange=e=>{const p=selPiece();if(p){p.fortified=e.target.checked;renderBoard()}};
// Montura de un personaje en la mesa: sustituye la anterior y actualiza coste y dibujo.
function pieceMounts(p){
  const army=DATA.ejercitos.find(a=>a.slug===p.army),rider=profileOf(p).unit;
  // Los personajes de renombre ya traen su montura; en sala solo se editan las tropas propias.
  if(!p.character||!army||!army.unidades.includes(rider))return [];
  if(online?.active&&p.side!==online.side)return [];
  return army.unidades.filter(u=>rules.isMount(u)&&rules.canRide(army.slug,rider,u));
}
// Una montura está completa si su bando ya tiene tantas como permite su máximo para los puntos del bando.
function mountFull(p,m){
  const side=board.pieces.filter(q=>q.kind==="unit"&&q.side===p.side);
  const points=side.reduce((s,q)=>s+battle.cost(q),0);
  const max=rules.limits(m,Math.max(1000,points))[1];
  return max>0&&side.filter(q=>q.id!==p.id&&q.gear?.some(g=>g.mount&&g.name===m.nombre)).length>=max;
}
function renderPieceMount(p){
  const options=pieceMounts(p),now=p.gear?.find(g=>g.mount);
  // Una montura que ya no figura entre las válidas se sigue mostrando para poder quitarla.
  if(now&&!options.some(m=>m.nombre===now.name)&&p.kind==="unit")options.push({nombre:now.name,en:now.name,puntos:now.points,stale:true});
  $("mount-field").hidden=!options.length||online?.active&&p.side!==online.side;
  if($("mount-field").hidden)return;
  $("piece-mount").innerHTML=`<option value="">${tr("Sin montura")}</option>`+
    options.map(m=>{const full=!m.stale&&m.nombre!==now?.name&&mountFull(p,m);
      return `<option value="${esc(m.nombre)}" ${full?"disabled":""}>${esc(unitName(m))} · ${m.puntos} pts${full?" · "+tr("máximo alcanzado"):""}</option>`}).join("");
  $("piece-mount").value=now?.name||"";
}
$("piece-mount").onchange=e=>{
  const p=selPiece();if(!p)return;
  const mount=pieceMounts(p).find(m=>m.nombre===e.target.value&&!mountFull(p,m));
  if(e.target.value&&!mount){renderBoard();return notify("Esa montura no está disponible para este personaje.")}
  p.gear=(p.gear||[]).filter(g=>!g.mount);
  if(mount)p.gear.push({name:mount.nombre,points:mount.puntos,mount:true});
  if(!p.gear.length)delete p.gear;
  renderBoard();
};
$("defended").onchange=e=>{const p=selPiece();if(p){p.defended=e.target.checked;renderBoard()}};
$("piece-confused").onchange=e=>{
  const p=selPiece();if(!battle.eligible(p))return;
  if(e.target.checked)p.confused=true;
  else{delete p.confused;if(p.status==="Confundida")p.status=""}
  renderBoard();
};
$("piece-blunders").onchange=()=>{const p=selPiece();if(battle.eligible(p)){p.blunders=Math.round(numeric("piece-blunders",0,99));renderBoard()}};
$("piece-status").onchange=e=>{const p=selPiece();if(p){if(p.status==="Confundida"&&e.target.value)p.confused=true;
  if(e.target.value==="Confundida"&&p.status==="En combate")p.confused=true;
  else p.status=e.target.value;renderBoard()}};
$("rotation").onchange=e=>{const p=selPiece();if(p){turnPiece(p,+e.target.value||0)}};
$("piece-front").onchange=e=>{const p=selPiece();if(p){if(p.formation==="posed"){moves.forget([p]);regularize(p)}if(e.target.value==="large"){p.front=4;p.depth=6}else{p.front=+e.target.value;delete p.depth}geometry.constrain(p,board);renderBoard()}};
$("piece-count").onchange=e=>{const p=selPiece();if(p){moves.forget([p]);regularize(p);delete p.supportLost;p.stands=p.initial=+e.target.value;renderBoard()}};
const rotate=d=>{const p=selPiece();if(p){turnPiece(p,p.rot+d)}};
$("piece-rot-l").onclick=()=>rotate(-15);$("piece-rot-r").onclick=()=>rotate(15);$("piece-rot-45").onclick=()=>rotate(45);
$("hits-plus").onclick=()=>{const p=selPiece();if(p){p.hits++;renderBoard()}};
$("hits-minus").onclick=()=>{const p=selPiece();if(p){p.hits=Math.max(0,p.hits-1);renderBoard()}};
$("piece-dup").onclick=()=>{const p=selPiece();if(!p)return;
  const c={...p,id:uid(),x:Math.min(board.w,p.x+6),y:Math.min(board.h,p.y+6)};
  delete c.brigade;delete c.maneuver;board.pieces.push(c);selected=c.id;renderBoard()};
$("piece-del").onclick=()=>{battle.detach(board,selPiece());board.pieces=board.pieces.filter(p=>p.id!==selected);selected=null;openPanel("table",false);renderBoard()};

/* El dibujo queda autocontenido, con las miniaturas y sin depender de la cámara. */
function boardImage(){
  const svg=$("board").cloneNode(true);
  svg.removeAttribute("style");
  svg.querySelector("#path-preview")?.remove();
  svg.setAttribute("font-family","sans-serif");
  const bg=document.createElementNS(svg.namespaceURI,"rect");
  bg.setAttribute("width","100%");bg.setAttribute("height","100%");bg.setAttribute("fill","#46553e");
  svg.prepend(bg);
  return svg;
}
$("board-svg").onclick=()=>{
  if(tool==="route")return notify("Termina o cancela el trazado antes de exportar la imagen.");
  const svg=boardImage();
  svg.setAttribute("width",board.w+"cm");svg.setAttribute("height",board.h+"cm");
  const link=document.createElement("a");
  link.download=(board.nombre||"pizarra-warmaster")+".svg";
  link.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
async function captureBoard(instant=false){
  if(tool==="route")return notify("Termina o cancela el trazado antes de exportar la imagen.");
  const svg=boardImage();
  const c=document.createElement("canvas");
  for(const [key,value] of [["width",board.w],["height",board.h]]){
    c[key]=10*value;svg.setAttribute(key,c[key]);
  }
  const reverse=instant&&flipped(),name=board.nombre||board.sceneName||"pizarra-warmaster";
  const img=new Image();
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));
  try{
    img.src=url;await img.decode();
    const ctx=c.getContext("2d");
    ctx.fillStyle="#46553e";ctx.fillRect(0,0,c.width,c.height);
    if(reverse){ctx.translate(c.width,c.height);ctx.rotate(Math.PI)}
    ctx.drawImage(img,0,0);
    const a=document.createElement("a");a.download=name+(instant?"-"+new Date().toISOString().slice(0,19).replaceAll(":","-"):"")+".png";
    a.href=c.toDataURL("image/png");a.click();
  }catch{notify("No se pudo exportar la mesa.")}
  finally{URL.revokeObjectURL(url)}
};

$("board-png").onclick=()=>captureBoard();
$("capture").onclick=()=>captureBoard(true);

/* ---------- arranque ---------- */
syncSize();$("board-name").value=board.nombre||"";
renderSavedBoards();
