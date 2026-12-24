"use strict";

// Los trazados y el paisaje son parte del escenario. El nivel de detalle es local.
const landscapes={
  pradera:["Pradera","#46553e","#acc66d","#293b27","M0 0l-.4 -1 .9 .8 .6 -1.6 -.2 1.8z"],
  nieve:["Nieve","#a4bcc8","#f5ffff","#56758a","M-3 0Q-1 -1 2 -.8L-1 -.5z"],
  tierra:["Tierra","#956a4e","#dfac72","#543527","M-1 0l.6 -.6 1 .2 .3 .4z"],
  caverna:["Caverna","#414450","#aba1be","#161825","M-2 0l1 -1.5 2 .3 .6 1.3 -2 -.8z"],
  volcan:["Volcánico","#493937","#ff8036","#221c22","M-4 0l2 1 1 -2 2 2.2 3 -1.2 -3 1.7 -2 -1.9 -1 1.5z"],
  desierto:["Desierto","#c99e65","#ffdfa3","#916033","M-4 0q5 -2 8 0q-4 -1 -8 .4z"],
  pantano:["Pantano","#3e5a51","#b0bd65","#192d31","M-2 0q2 -1 4 0l-2 .4z"]
};
for(const [id,[name]] of Object.entries(landscapes))$("landscape").add(new Option(name,id));
for(const type of Object.keys(terrainDefaults)){
  for(const id of ["new-terrain","terrain-type"])$(id).add(new Option(type,type));
}
for(let n=2;n<=12;n++)$("route-width").add(new Option(n+" cm",n));
$("terrain-art").checked=store.get("wm-terrain-art",false)===true;
$("terrain-art").onchange=()=>{
  store.set("wm-terrain-art",$("terrain-art").checked);
  renderBoard(false);
};
$("landscape").onchange=()=>{
  board.landscape=$("landscape").value;delete board.groundColor;renderBoard();
};
$("ground-color").onchange=e=>{board.groundColor=e.target.value;renderBoard()};
$("ground-reset").onclick=()=>{delete board.groundColor;renderBoard()};
function renderTerrainControls(){
  const key=board.landscape||"pradera";
  $("landscape").value=key;
  $("ground-color").value=board.groundColor||landscapes[key][1];
  for(const id of ["ground-color","landscape","trace-terrain","ground-reset"])$(id).disabled=!!board.terrainLocked;
  if(online?.active&&!online.host){
    for(const id of ["ground-color","ground-reset","landscape"])$(id).disabled=true;
  }
  $("ground-reset").disabled||=!board.groundColor;
  $("route-bar").hidden=tool!=="route";
}
function renderTerrainButton(){
  const linear=terrainDefaults[$("new-terrain").value].linear;
  $("trace-terrain").hidden=!linear;
  $("add-terrain").textContent=tr(linear?"＋ Tramo recto":"＋ Escenografía");
}
$("new-terrain").onchange=renderTerrainButton;
let tracing=null;
function beginTrace(p){
  if(board.terrainLocked)return;
  resetSelection("route");
  const type=p?.terrain||$("new-terrain").value;
  tracing={type,breadth:p?.breadth||terrainDefaults[type].h,id:p?.id,
    original:p&&JSON.stringify(p),points:p?p.path.map(a=>geometry.world(p,a.x,a.y)):[]};
  renderBoard(false);
}
$("trace-terrain").onclick=()=>beginTrace();
$("route-edit").onclick=()=>beginTrace(selPiece());
$("route-back").onclick=()=>{tracing.points.pop();renderBoard(false)};
$("route-cancel").onclick=()=>{resetSelection();renderBoard(false)};
document.addEventListener("keydown",ev=>{
  if(ev.key==="Escape"&&tool==="route"&&!document.querySelector("dialog[open]"))$("route-cancel").click();
});
$("route-snap").onclick=()=>{
  const btn=$("route-snap"),enabled=btn.getAttribute("aria-pressed")!=="true";
  btn.setAttribute("aria-pressed",enabled);btn.classList.toggle("active",enabled);
};
function routePosition(pt,endpoint){
  const half=tracing.breadth/2;
  const clamp=(a,b)=>Math.max(half,Math.min(b-half,Math.round(a*10)/10));
  let next={x:clamp(pt.x,board.w),y:clamp(pt.y,board.h)};
  if(!endpoint||$("route-snap").getAttribute("aria-pressed")!=="true")return next;
  let best=3;
  for(const p of board.pieces){
    if(p.shape!=="route"||p.id===tracing.id)continue;
    const points=p.path.map(v=>geometry.world(p,v.x,v.y));
    for(let i=1;i<points.length;i++){
      const a=points[i-1],dx=points[i].x-a.x,dy=points[i].y-a.y;
      const t=Math.max(0,Math.min(1,((pt.x-a.x)*dx+(pt.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      const candidate={x:a.x+dx*t,y:a.y+dy*t},d=geometry.distance(candidate,pt);
      if(d<best&&candidate.x>=half&&candidate.x<=board.w-half&&candidate.y>=half&&candidate.y<=board.h-half){
        best=d;next=candidate;
      }
    }
  }
  return next;
}
function dragNode(i,pt){
  const points=tracing.points,next=routePosition(pt,i===0||i===points.length-1);
  if([points[i-1],points[i+1]].some(p=>p&&geometry.distance(p,next)<.5))return;
  points[i]=next;
  $("overlay").innerHTML=tracePreview($("tool-help"));
}
function tracePoint(pt){
  const {points,breadth}=tracing;
  if(points.length>=120)return notify("Máximo de 120 puntos por trazado.");
  const next=routePosition(pt,true);
  if(points.length&&geometry.distance(points.at(-1),next)<.5)return notify("Separa los puntos al menos medio centímetro.");
  points.push(next);
  renderBoard(false);
}
function tracePreview(help){
  const {type,breadth,points}=tracing;
  $("route-save").disabled=points.length<2;
  $("route-back").disabled=!points.length;
  help.textContent=tr(type)+" · "+(points.length<2?
    (english?(points.length?"Tap another point":"Tap the start"):"Toca "+(points.length?"otro punto":"el inicio")):
    points.length+tr(" puntos · Toca para seguir"));
  return '<g id="path-preview">'+(points.length>1?pathArt({path:points,terrain:type,breadth},terrainColor(type)):"")+
    points.map((a,i)=>`<circle cx="${a.x}" cy="${a.y}" r=".95" fill="#ffda91" stroke="#382616" stroke-width=".28"/><circle data-node="${i}" cx="${a.x}" cy="${a.y}" r="${Math.max(1.15,10*board.w/($("board").clientWidth||900))}" fill="transparent" pointer-events="all" style="cursor:grab"/>`).join("")+'</g>';
}
$("route-save").onclick=()=>{
  const {points,type,breadth,id,original}=tracing;
  if(points.length<2||board.terrainLocked)return;
  let p=board.pieces.find(p=>p.id===id);
  if(id&&JSON.stringify(p)!==original){
    resetSelection();renderBoard(false);return notify("El trazado cambió en la sala. Vuelve a abrirlo.");
  }
  if(!p){
    if(board.pieces.length>=1000)return notify("La mesa admite hasta 1000 piezas.");
    p=mkPiece({kind:"terrain",side:"n",terrain:type,label:type});
    board.pieces.push(p);
  }
  Object.assign(p,geometry.trace(points,breadth));
  moves.forget([p]);resetSelection();selected=p.id;openPanel("piece",false);renderBoard();
};
$("route-width").onchange=e=>{
  const p=selPiece();
  if(p?.shape!=="route"||board.terrainLocked)return;
  const breadth=+e.target.value,delta=breadth-p.breadth;
  const size={w:p.w+delta,h:p.h+delta,breadth};
  if(!geometry.fits({...p,...size},board)){
    renderPiecePanel();return notify("El trazado no cabe con ese grosor.");
  }
  Object.assign(p,size);moves.forget([p]);renderBoard();
};
function hideTerrainLabel(p){
  if(p.kind!=="terrain")return false;
  // Con el dibujo detallado, las piezas pequeñas (menhires, estatuas) no caben su nombre: se ve al tocarlas.
  if($("terrain-art").checked&&p.shape!=="route"&&Math.min(p.w,p.h)<8)return true;
  return (p.shape==="route"||$("terrain-art").checked)&&p.label===p.terrain&&p.terrain!=="Otro";
}
function pathArt(p,fill){
  const d="M"+p.path.map(a=>a.x+","+a.y).join(" ");
  const b=p.breadth,river=p.terrain==="Río",road=p.terrain==="Carretera";
  const edge={"Barranco":"#120d0b","Seto":"#1f3d1c","Empalizada":"#3a2414"}[p.terrain];
  const line=(color,w,attr="")=>`<path d="${d}" stroke="${color}" stroke-width="${w}" ${attr}/>`;
  let svg=line(river?"#243f45":road?"#60472e":edge||"#2d2925",b)+line(fill,b-.5);
  if($("terrain-art").checked){
    if(river)svg+=line("#76c3c4",b*.8,'opacity=".83"')+line("#347b9e",b*.62)+
      line("#225779",b*.35,'opacity=".66"')+line("#c7fff2",.18,'stroke-dasharray="2 4 .5 7 3 8"');
    else if(road)svg+=line("#62432d",b*.62,'opacity=".56"')+line(fill,b*.45)+
      line("#ffe1a1",.22,'stroke-dasharray="1 2 .2 3"');
    else if(p.terrain==="Barranco")svg+=line("#1b1512",b*.7)+line("#0b0807",b*.35)+line("#8a7560",.25,'stroke-dasharray="1.5 2.5"');
    else if(p.terrain==="Seto")svg+=line("#1f3d1c",b*.75,'stroke-dasharray=".9 .4"')+line("#7fae54",b*.35,'stroke-dasharray=".5 .8"');
    else if(p.terrain==="Empalizada")svg+=line("#3a2414",b*.7)+line("#c79a62",b*.45,'stroke-linecap="butt" stroke-dasharray=".55 .25"');
    else svg+=line("#bcb3a1",b*.6,'stroke-linecap="butt" stroke-dasharray="2 .3"');
  }
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${svg}`+
    line("transparent",b,'class="route-hit"')+'</g>';
}

// Los motivos se repiten con coordenadas fijas para no parpadear al desplazar la cámara.
const tileCache=new Map();
function groundTile(key){
  if(tileCache.has(key))return tileCache.get(key);
  const [,,light,dark,mark]=landscapes[key];
  let seed=301,s="";
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<100;i++){
    const large=i<24,r=large?3+rand()*5:.35+rand()*.65;
    const x=(r+rand()*(60-2*r)).toFixed(2),y=(r+rand()*(60-2*r)).toFixed(2);
    const color=i%3?dark:light;
    const angle=Math.round(rand()*50-25);
    s+=`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${r.toFixed(2)})" fill="${color}">`+
      (large?'<path opacity=".075" d="M-.9 0Q-.3 -.7 .4 -.4L1 -.1 .5 .4 -.5 .5Z"/>':
      `<path opacity="${key==="volcan"&&color===light ? .42 : .32}" d="${mark}"/>`)+'</g>';
  }
  // Accidentes discretos, sin bordes físicos ni reglas de cobertura.
  const accents={
    nieve:'<path fill="#f3ffff" opacity=".27" d="M1 4Q6 -4 17 1Q7 -1 4 5L0 6ZM5 8Q10 1 19 4Q12 3 8 8Z"/><path d="M1 4L4 2 6 3M5 8L10 5 13 5" fill="none" stroke="#698a9d" stroke-width=".27"/>',
    tierra:'<path d="M0 4L4 3 8 5 9 2 12 1M9 2L5 0M8 5L11 7 15 6 17 8M15 6L17 2 19 1" stroke="#553322" opacity=".46" stroke-width=".23" fill="none"/>',
    caverna:'<path d="M0 3L6 0 11 2 18 2 15 7 9 6 5 8Z" fill="#141728" opacity=".32"/><path d="M2 3L6 1 8 2 7 5ZM11 3L17 2 15 6 12 5Z" fill="#897f94" opacity=".31"/><path d="M8 4L8 1 9 3 10 0 10 4 13 3 10 5Z" fill="#84c2c7" opacity=".48"/>',
    volcan:'<path d="M0 4L3 1 8 1 12 4 17 3 19 6 13 8 9 6 4 8Z" fill="#231e26"/><path d="M1 4L5 2 8 4 10 3 13 6 16 4 19 5 15 5 13 7 10 4 8 5 5 3Z" fill="#d95222"/><path d="M5 2.6L8 4.5 10 3.4 13 6.5 16 4.5" stroke="#ffc654" stroke-width=".24" fill="none"/>',
    desierto:'<path d="M0 8Q4 -2 19 3Q9 2 5 8Z" fill="#955429" opacity=".26"/><path d="M0 8Q4 -2 19 3Q6 -4 0 8" fill="#fff1ba" opacity=".54"/><path d="M7 8Q9 4 18 5" stroke="#fddc94" stroke-width=".31" fill="none"/>',
    pantano:'<path d="M0 3Q2 0 9 2T18 4Q14 9 4 6Z" fill="#182f39" opacity=".58"/><path d="M3 4H10M8 5H15" stroke="#74a2a3" stroke-width=".34"/><path d="M13 3l-1 -2 1.6 1.3L15 0l-.4 3Z" fill="#a2bc55"/>'
  };
  const tile={texture:s,accent:accents[key]};
  tileCache.set(key,tile);return tile;
}
function landscapeSvg(scene,scope){
  const key=scene.landscape||"pradera",fill=scene.groundColor||landscapes[key][1];
  const base=`<rect width="${scene.w}" height="${scene.h}" fill="${fill}" pointer-events="none"/>`;
  if(!$("terrain-art").checked)return base;
  const {texture,accent}=groundTile(key);
  let details="";
  if(accent){
    // Variación reproducible, incluso cuando dos clientes abren el mismo escenario.
    let seed=807;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let x=0;x<scene.w;x+=33)for(let y=0;y<scene.h;y+=29){
      if(random()<.28)continue;
      const dx=x+random()*17,dy=y+random()*17;
      const angle=Math.round((random()-.5)*(key==="desierto"?38:134));
      const scale=(.5+random()*.83).toFixed(2);
      details+=`<use href="#${scope}-accent" transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${angle}) scale(${scale} ${(.65+random()*.52).toFixed(2)})"/>`;
    }
  }
  return base+`<defs><pattern id="${scope}-ground" width="60" height="60" patternUnits="userSpaceOnUse">${texture}</pattern>
      <g id="${scope}-accent">${accent||""}</g></defs>
    <rect width="${scene.w}" height="${scene.h}" fill="url(#${scope}-ground)" pointer-events="none"/>
    <g pointer-events="none" opacity=".8">${details}</g>`;
}

// Pequeños edificios vistos desde arriba, con faldones, tejas, cumbrera y chimenea.
function cottage(x,y,s,angle=0){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
    <rect x="-3.6" y="-2.2" width="8" height="5.3" rx=".35" fill="#28190f" opacity=".6"/>
    <rect x="-4" y="-2.6" width="8" height="5.2" fill="#a1412a" stroke="#43291a" stroke-width=".28"/>
    <path d="M-4 -2.6H4L2 0H-2Z" fill="#eb9255"/>
    <path d="M-4 -2.6L-2 0 -4 2.6Z" fill="#d0633a"/>
    <path d="M4 -2.6L2 0 4 2.6Z" fill="#723324"/>
    <path d="M-3.5 -2H3.5M-3 -1.3H3M-2.5 -.65H2.5M-3.5 2H3.5M-3 1.3H3M-2.5 .65H2.5" stroke="#572d1c" stroke-width=".12" opacity=".66"/>
    <path d="M-4 -2.6L-2 0 -4 2.6M-2 0H2L4 -2.6M2 0L4 2.6" fill="none" stroke="#ffbf78" stroke-width=".24"/>
    <rect x=".9" y="-2" width="1" height=".95" fill="#3d322c" stroke="#f1ddba" stroke-width=".25"/>
    <path d="M-.8 2.6V3.4H.8V2.6" fill="#dbc294" stroke="#654532" stroke-width=".18"/>
  </g>`;
}
function crown(x,y,s,fruit=false){
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx=".28" cy=".35" r="1.32" fill="#152a20" opacity=".65"/>
    <path d="M-1.3 .4Q-1.7 -.35 -1 -.7Q-.7 -1.55 .25 -1.25Q1 -1.5 1 -.65Q1.8 .2 1 .8Q.65 1.55 -.14 1.18Q-1 1.45 -1.3 .4" fill="${fruit?"#43763c":"#245437"}" stroke="#152d20" stroke-width=".15"/>
    <path d="M-1 .52Q-1.4 -.36 -.72 -.55Q-.4 -1.52 .41 -.92L1 -.36 .4 -.35 .45 .35 -.38 .1Z" fill="${fruit?"#9fb843":"#68944c"}"/>
    <path d="M-.85 -.3L-.5 -.83 .35 -.85 -.36 -.55Z" fill="#c0cf71"/>
    ${fruit?'<path d="M-.7 .4h.3M.42 .63h.3M.37 -.48h.31" stroke="#ff953b" stroke-width=".41"/>':""}
  </g>`;
}
function motif(type){
  switch(type){
    case "Bosque":return [7,6,crown(1.7,1.8,1.23)+crown(5.2,1.6,.96)+crown(3.2,4.3,1.12)+crown(6,4.3,.57)];
    case "Huerto":return [4,4,'<path d="M0 .2H4" stroke="#5d4c26" stroke-width=".3"/>'+crown(2,2,1,true)];
    case "Trigal":return [3.2,3,`<path d="M.12 0V3M1.72 0V3" stroke="#805222" stroke-width=".26"/>
      <path d="M.6 0V3M2.2 0V3M1 1l.35 -.5M1 2l.35 -.5M2.6 1l.35 -.5M2.6 2l.35 -.5" stroke="#ffe390" stroke-width=".28"/>`];
    case "Rocas":return [6,5,`<path d="M.1 3L1 .7 3 .3 4 1.8 3.2 4 .8 4.4ZM4.3 2.5L5.5 2 6 3.6 5 4.7 3.8 4Z" fill="#626361" stroke="#393632" stroke-width=".2"/>
      <path d="M.4 3L1 .7 3 .3 2 2ZM4 3.6L4.4 2.5 5.4 2 5 3" fill="#bcb5a2"/>`];
    case "Río":return [9,4,'<path d="M0 1Q2 0 4 1T9 1M4 3q2 -1 4 0" fill="none" stroke="#9be3de" stroke-width=".38"/>'];
    case "Carretera":return [6,3,'<path d="M0 .5H6M0 2.5H6" stroke="#714b2d" opacity=".5" stroke-width=".33"/>'];
    case "Muro":return [4,2,'<path d="M0 .5H4M0 1.5H4" stroke="#c3baa6" stroke-width=".75" stroke-dasharray="1.75 .25"/>'];
    case "Bosque muerto":return [7,6,'<path d="M2 5V2.5L.6 1M2 2.5L3.4 .8M2 3.6L3.2 3M5.4 5.5V3.4L4.4 2.2M5.4 3.4L6.6 2.4" fill="none" stroke="#2a211a" stroke-width=".55" stroke-linecap="round"/><path d="M2 5V2.5L.6 1M5.4 5.5V3.4L4.4 2.2" fill="none" stroke="#a08a6c" stroke-width=".2"/>'];
    case "Cementerio":return [4,4,'<path d="M1 1.2h1.2v1.8H1Z" fill="#c9c4b4" stroke="#3a372f" stroke-width=".18"/><path d="M3 2.4v1.4M2.5 2.9h1" stroke="#c9c4b4" stroke-width=".32"/>'];
    case "Cráter":return [5,5,'<path d="M.5 2.5q2 -1.5 4 0" fill="none" stroke="#2b221d" stroke-width=".3"/><circle cx="3.6" cy="4" r=".35" fill="#8a7462"/>'];
    case "Seto":return [3,2,crown(.8,1,.55)+crown(2.3,1,.5)];
    case "Empalizada":return [1.2,3,'<path d="M.6 0V3" stroke="#3b2414" stroke-width=".7"/><path d="M.5 0V3" stroke="#d7a668" stroke-width=".3"/>'];
    case "Viñedo":return [3,3,'<path d="M0 .4H3M0 1.9H3" stroke="#5a3d22" stroke-width=".22"/><circle cx=".7" cy=".9" r=".42" fill="#5c2e5e"/><circle cx="2.2" cy="2.4" r=".42" fill="#5c2e5e"/><path d="M1 .9l.6 -.4M2.5 2.4l.6 -.4" stroke="#8fb24f" stroke-width=".3"/>'];
    case "Pantano":return [6,5,'<path d="M.4 1.2q1.2 -.6 2.4 0M3 3.6q1.2 -.6 2.4 0" fill="none" stroke="#a4c7b6" stroke-width=".26"/><path d="M4.2 .6v1.2M4.6 .4v1.4M5 .7v1.1M1 2.9v1.2M1.4 2.7v1.4" stroke="#b6bd5c" stroke-width=".22"/>'];
    case "Lago":return [8,4,'<path d="M0 1Q2 0 4 1T8 1M2 3q2 -1 4 0" fill="none" stroke="#a7e1ef" stroke-width=".3" opacity=".8"/>'];
    case "Duna":return [7,3,'<path d="M0 2Q2 .4 4 1.6T7 1.4" fill="none" stroke="#fff0c2" stroke-width=".3"/><path d="M0 2.6Q2 1.2 4 2.2T7 2" fill="none" stroke="#9e7238" stroke-width=".22"/>'];
    case "Ruinas":return [6,5,'<path d="M.3 .5H3V1.3H1.1V3.4H.3ZM3.6 2.6H5.7V4.6H4.9V3.3H3.6Z" fill="#b7ad99" stroke="#433b31" stroke-width=".2"/><path d="M2 3.6l.6 .3M5 1l.4 -.3" stroke="#5f584e" stroke-width=".35"/>'];
    case "Puente":return [1.3,4,'<path d="M.15 0V4" stroke="#492d1b" stroke-width=".32"/><path d="M.4 0V4" stroke="#d79e63" stroke-width=".22"/>'];
  }
}
function scenery(p,shape,scope){
  const id=scope+"-detail-"+p.id;
  const tile=motif(p.terrain);
  let s="";
  if(tile){
    const [w,h,content]=tile;
    s=`<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${content}</pattern></defs>
      <${shape} fill="url(#${id})"/>`;
  }
  if(["Granja","Casa","Edificio","Puente","Huerto","Trigal","Viñedo"].includes(p.terrain)){
    const border=p.terrain==="Puente"?"#4a2d17":"#574426";
    s+=`<${shape} fill="none" stroke="${border}" stroke-width=".34" transform="scale(.95 .94)"/>`;
  }
  let building="";
  if(p.terrain==="Casa")building=cottage(0,-.3,1.86);
  if(p.terrain==="Torre")building=`<circle r="7" fill="#9d9488" stroke="#2f2a25" stroke-width=".6"/><circle r="4.6" fill="#6e665c" stroke="#2f2a25" stroke-width=".4"/>
    ${Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return `<rect x="${(Math.cos(a)*5.8-.8).toFixed(2)}" y="${(Math.sin(a)*5.8-.8).toFixed(2)}" width="1.6" height="1.6" fill="#c7bfb2" stroke="#2f2a25" stroke-width=".2"/>`}).join("")}
    <path d="M0 -4.6V4.6M-4.6 0H4.6" stroke="#4d463e" stroke-width=".3"/>`;
  if(p.terrain==="Molino")building=cottage(0,0,1.2)+`<g stroke="#2f2117" stroke-width=".4">${[0,90,180,270].map(a=>`<g transform="rotate(${a+20})"><path d="M0 0V-8" stroke-width=".6"/><rect x="-1.6" y="-8" width="1.6" height="6" fill="#efe3c6"/></g>`).join("")}</g><circle r="1" fill="#5a3a22"/>`;
  if(p.terrain==="Tienda")building=`<path d="M-7 -5H7V5H-7Z" fill="#e2d3a4" stroke="#5a4830" stroke-width=".5"/><path d="M-7 -5L0 0 7 -5M-7 5L0 0 7 5" fill="#c4b07c" stroke="#5a4830" stroke-width=".35"/><path d="M-7 -5L0 0 -7 5Z" fill="#f1e6c2"/><circle r=".7" fill="#7a3b2a"/>`;
  if(p.terrain==="Monolito")building=`<path d="M-4 -5L2 -6 5 0 2 6 -3 5 -6 0Z" fill="#8c889a" stroke="#2b2832" stroke-width=".5"/>
    <path d="M-4 -5L2 -6 1 0 -6 0Z" fill="#b9b5c6"/><path d="M-2 -2l3 1M-1 2l2 -.5" stroke="#4f4a60" stroke-width=".45"/>`;
  if(p.terrain==="Edificio")building=cottage(0,-2,1.9)+cottage(-5,2,1.1,90)+cottage(5,2,1.1,90);
  if(p.terrain==="Granja"){
    building=`<path d="M-8 -6H8V6H3M-1 6H-8Z" fill="none" stroke="#694322" stroke-width=".6"/>
      <path d="M-8 -6H8V6H3M-1 6H-8Z" fill="none" stroke="#edcc87" stroke-width=".42" stroke-dasharray="1 .4"/>
      <path d="M1 7Q1 -2 -3 -1M1 3H4" fill="none" stroke="#e1bb7b" stroke-width="1.4"/>`+
      cottage(-2.8,-2,1.04)+cottage(5,2,.75,90)+crown(4,-3,1,true)+crown(6,-3,.88,true)+
      '<path d="M-7 2H-2M-7 3H-2M-7 4H-2" stroke="#ecd273" stroke-width=".62"/>';
  }
  if(building)s+=`<defs><clipPath id="${id}"><${shape}/></clipPath></defs>
    <g clip-path="url(#${id})"><g transform="scale(${Math.min(p.w/18,p.h/14)})">${building}</g></g>`;
  return s?'<g pointer-events="none">'+s+'</g>':"";
}
