"use strict";
const DATA=window.WARMASTER_DATA;
const rules=createRules(DATA);
const blank=ejercito=>({id:null,nombre:"",ejercito,objetivo:2000,unidades:[],propias:[]});
let current=blank(DATA.ejercitos[0].nombre);
let dirty=false, filter="Todas";
const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const amount=name=>current.unidades.find(u=>u.nombre===name)?.cantidad||0;
const mayReplace=()=>!dirty || confirm("Se perderán los cambios sin guardar de la lista actual. ¿Continuar?");
const savedLists=()=>store.get("wm-lists",[]);
const countText=n=>n===1?"1 unidad":n+" unidades";
const source=slug=>DATA.fuente+slug;

function openList(list) {
  current=list;
  dirty=false;
  $("list-name").value=list.nombre;
  $("list-target").value=list.objetivo;
  const army=rules.army(list);
  const names=DATA.ejercitos.map(a=>a.nombre).sort((a,b)=>a.localeCompare(b,"es"));
  if(!army) names.push(list.ejercito);
  $("list-army").innerHTML=names.map(n=>`<option>${esc(n)}</option>`).join("");
  $("list-army").value=list.ejercito;
  $("army-title").innerHTML=esc(list.ejercito)+icon("down");
  $("rules-link").href=source(army?.slug||"");
  $("query").value="";
  $("custom").open=false;
  filter="Todas";
  show("armies");
  renderEditor();
  window.scrollTo(0,0);
}

$("list-army").onchange=e=>{
  if(!mayReplace()){e.target.value=current.ejercito;return}
  openList({...blank(e.target.value),objetivo:current.objetivo});
};
$("list-new").onclick=()=>{if(mayReplace())openList(blank(current.ejercito))};
$("list-name").oninput=e=>{current.nombre=e.target.value;dirty=true};
$("list-target").oninput=e=>{
  current.objetivo=Math.min(99999,Math.max(0,Math.floor(+e.target.value||0)));
  dirty=true;renderEditor();
};
$("list-target").onchange=e=>e.target.value=current.objetivo;
$("jump").onclick=()=>$("roster").scrollIntoView();
$("query").oninput=renderCatalog;
$("filters").onclick=e=>{
  const btn=e.target.closest("button");
  if(btn){filter=btn.textContent;renderCatalog()}
};

function emblem(u) {
  if(u.renombre) return "flag";
  if(rules.group(u)==="Personajes") return "crown";
  if(rules.group(u)==="Mejoras") return "star";
  if(["Máquina","Artillería"].includes(u.tipo))return "cannon";
  if(["Caballería","Carro"].includes(u.tipo))return "horse";
  if(/gunners|Handguns|Jezzails/.test(u.en))return "gun";
  if(/bow|Archer|Slinger/.test(u.en))return "bow";
  if(/Halberd|Axe|Pike|Spear/.test(u.en))return "axe";
  return u.ataques?.includes("/")?"bow":"swords";
}
function renderCatalog() {
  const query=normalize($("query").value);
  const all=rules.catalog(current,filter==="Renombre");
  const visible=all.filter(u=>(filter==="Todas"||rules.group(u)===filter)
    &&normalize([u.nombre,u.en,u.tipo].join(" ")).includes(query));
  $("count").textContent=visible.length;
  for(const btn of $("filters").children){
    btn.classList.toggle("active",btn.textContent===filter);
    btn.setAttribute("aria-pressed",btn.textContent===filter);
  }
  const header=["Ataques","Impactos","Armadura","Mando","Peanas"];
  const rows=visible.map(u=>{
    const i=all.indexOf(u),[min,max]=rules.limits(u,current.objetivo);
    const stats=[u.ataques,u.impactos,u.armadura,u.mando,u.peanas||null];
    const glyph=emblem(u),n=amount(u.nombre);
    const label=esc(u.nombre);
    const range=[min||"–",max||"–"].join(" / ");
    return `<div class="catalog-row" title="${esc(u.en||u.nombre)}">
      <div class="profile">
        <span class="glyph ${glyph}">${icon(glyph)}</span>
        <span><strong>${label}</strong><small>${esc(u.tipo)}${n?` · ×${n}`:""}</small></span>
      </div>
      ${stats.map((s,j)=>`<span class="stat" title="${header[j]}">${esc(s??"–")}</span>`).join("")}
      <span class="range">${range}</span><b>${u.puntos}</b>
      <button data-add="${i}" aria-label="Añadir ${label}">${icon("plus")}</button>
      <details class="compact"><summary>Perfil</summary>${stats.map((s,j)=>header[j]+" "+esc(s??"–")).join(" · ")}</details>
    </div>`;
  });
  const hires=filter==="Renombre" ? `<p class="hint">Aliados disponibles · máximo ${Math.floor(current.objetivo/1000)} en total. <a target="_blank" rel="noopener" href="${source("regiments-of-renown")}">Reglas de contratación ↗</a></p>`:"";
  $("catalog").innerHTML=hires+(rows.length?`<div class="catalog-row columns"><span>Unidad</span>
    ${["At.","Imp.","Arm.","Mdo.","Pean."].map((s,i)=>`<abbr class="stat" title="${header[i]}">${s}</abbr>`).join("")}
    <span>Mín / Máx</span><span>Pts</span><span></span></div>${rows.join("")}`:"<p class='hint'>No hay unidades que coincidan.</p>");
  $("catalog").onclick=e=>{
    const btn=e.target.closest("[data-add]");
    if(btn)change(all[+btn.dataset.add],1);
  };
}
function change(u,delta) {
  if(rules.count(current)+delta>500)return notify("El editor admite hasta 500 unidades.");
  const row=current.unidades.find(x=>x.nombre===u.nombre);
  if(row && delta>0 && (u.tipo!==row.tipo||u.puntos!==row.puntos))
    return notify("Quita primero el perfil anterior de la misma unidad.");
  if(row&&delta<0&&current.equipment?.length){
    const remaining=row.cantidad+delta;
    let quota=remaining;
    const keep=current.equipment.filter(e=>(e.unit!==row.nombre||e.copy<=remaining)&&
      (e.upgrade!==row.nombre||quota-- > 0));
    if(keep.length<current.equipment.length&&!confirm("Se quitarán las asignaciones de las copias retiradas y sus objetos. ¿Continuar?"))return;
    current.equipment=keep;
  }
  if(row)row.cantidad+=delta;
  else if(delta>0) current.unidades.push({nombre:u.nombre,tipo:u.tipo,puntos:u.puntos,cantidad:delta});
  current.unidades=current.unidades.filter(x=>x.cantidad>0);
  dirty=true;renderEditor();
}
function renderEditor() {
  const focus=document.activeElement;
  const key=["add","inc","dec"].find(k=>focus?.dataset[k]!==undefined);
  renderCatalog();
  const total=rules.total(current),target=current.objetivo;
  $("list-total").innerHTML=`<strong>${total}</strong> / ${target||"∞"} pts`;
  $("list-left").textContent=target?(target>=total?`${target-total} libres`:`+${total-target} pts`):"Sin límite";
  $("progress").max=target||1;
  $("progress").value=target?total:0;
  $("progress").classList.toggle("over",!!target&&total>target);
  $("jump").lastChild.textContent=" ↓";
  $("jump-text").textContent=`${total} / ${target||"∞"} pts`;
  $("list-units").innerHTML=current.unidades.map((u,i)=>`<li>
    <div class="step"><button data-dec="${i}" aria-label="Restar ${esc(u.nombre)}">−</button>${u.cantidad}<button data-inc="${i}" aria-label="Sumar ${esc(u.nombre)}">+</button></div>
    <strong>${esc(u.nombre)}</strong><span>${u.cantidad*u.puntos} pts</span>
    <button class="quiet" data-del="${i}" aria-label="Quitar ${esc(u.nombre)}">${icon("close")}</button></li>`).join("")
    ||`<li class="empty">${icon("swords")}<strong>Tu lista está vacía</strong>Añade unidades desde el catálogo.</li>`;
  const {missing,warnings}=rules.review(current);
  const needs=missing.map(m=>`${m.amount} × ${esc(m.unit.nombre)}`).join(", ");
  $("list-warnings").innerHTML=(needs?`<div class="notice"><strong>${icon("alert")} Mínimos pendientes</strong><p>${needs}</p><button class="quiet" id="fill">Añadir mínimos ${icon("arrow")}</button></div>`:"")
    +warnings.map(w=>`<p class="warn">${esc(w)}</p>`).join("");
  if(needs)$("fill").onclick=()=>{
    if(missing.reduce((n,m)=>n+m.amount,rules.count(current))>500)return notify("Los mínimos superan las 500 unidades.");
    for(const m of missing)change(m.unit,m.amount);
  };
  $("list-to-board").disabled=!current.unidades.length;
  const {pending,units}=rules.roster(current);
  const army=rules.army(current)?.slug;
  const {counted,threshold}=battle.breakInfo(units.map(({profile,row})=>({
    army,label:row.nombre,character:!!profile&&geometry.baseFormat(profile)==="round",
    artId:profile?.en?miniatures.key(army,profile):undefined
  })));
  $("list-break").textContent="Ruptura "+(threshold||"–")+" · "+countText(counted)+
    (army==="bretonnia"?" · Solo caballeros":army==="nippon"&&counted?" · Nippon +1":"");
  $("equip-open").disabled=!units.length;
  $("equip-summary").textContent=[current.equipment?.length?current.equipment.length+" asignaciones":"",
    pending?pending+" mejoras sin asignar":""].filter(Boolean).join(" · ");
  $("equip-summary").hidden=!$("equip-summary").textContent;
  if(key)document.querySelector(`[data-${key}="${focus.dataset[key]}"]`)?.focus({preventScroll:true});
}
$("list-units").onclick=e=>{
  const btn=e.target.closest("button");
  if(!btn)return;
  const {inc,dec,del}=btn.dataset, u=current.unidades[inc??dec??del];
  change(u,inc!==undefined?1:dec!==undefined?-1:-u.cantidad);
};
$("custom-add").onclick=()=>{
  const p={nombre:$("custom-name").value,tipo:$("custom-type").value.trim()||"Unidad",
    puntos:+$("custom-points").value,min:+$("custom-min").value,max:+$("custom-max").value};
  try{
    current.propias=rules.read({...current,propias:[...current.propias,p]}).propias;
    $("custom-name").value="";$("query").value="";filter="Todas";dirty=true;
    renderEditor();notify("Unidad añadida al catálogo de esta lista.");
  }catch{notify("Revisa el nombre, los límites y los puntos. Usa un nombre único.")}
};

$("saved-open").onclick=()=>{
  const lists=savedLists();
  $("saved-lists").innerHTML=lists.map((l,i)=>`<li><span><strong>${esc(l.nombre||"Sin nombre")}</strong><small>${esc(l.ejercito)} · ${Array.isArray(l.unidades)?rules.total(l):"?"} pts</small></span>
    <button data-load="${i}">Cargar</button><button data-dellist="${i}">Borrar</button></li>`).join("")||"<li>Ninguna lista guardada.</li>";
  $("saved-lists").onclick=e=>{
    const {load,dellist}=e.target.dataset;
    if(load!==undefined){
      const l=lists[load];
      try{
        const list=rules.read(l);
        if(!mayReplace())return;
        $("saved-dialog").close();openList({...list,id:l.id});
      }catch{notify("No se pudo leer esta lista.")}
    }
    if(dellist!==undefined&&confirm("¿Borrar la lista guardada?")){
      if(!store.set("wm-lists",lists.filter((_,i)=>i!==+dellist)))return;
      if(current.id===lists[dellist].id){current.id=null;dirty=true}
      $("saved-dialog").close();$("saved-open").click();
    }
  };
  $("saved-dialog").showModal();
};
$("list-save").onclick=()=>{
  const list={...current,id:current.id||uid(),nombre:current.nombre.trim()||current.ejercito+" · "+current.objetivo};
  if(!store.set("wm-lists",[list,...savedLists().filter(l=>l.id!==list.id)]))return;
  current=list;$("list-name").value=list.nombre;dirty=false;notify("Lista guardada en este navegador.");
};
$("list-export").onclick=()=>{
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify({...current,id:null},null,2)],{type:"application/json"}));
  a.download=(current.nombre.trim()||current.ejercito)+".json";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$("list-import-btn").onclick=()=>$("list-import").click();
$("list-import").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value="";
  try{
    if(f.size>1000000)throw new Error();
    const list=rules.read(JSON.parse(await f.text()));
    if(!mayReplace())return;
    openList(list);dirty=true;notify("Lista importada. Guárdala para conservarla.");
  }catch{notify("Archivo no válido. Comprueba el ejército, el formato y las cantidades.")}
};
function renderEquipment(){
  const {units,upgrades,accepts}=rules.roster(current);
  const source=$("equip-source"),target=$("equip-target");
  source.replaceChildren();
  upgrades.forEach(({row,left},i)=>{
    if(left)source.add(new Option(row.nombre+" · "+row.puntos+" pts · ×"+left,i));
  });
  source.add(new Option("Objeto personalizado","item"));
  source.onchange=()=>{
    const custom=source.value==="item";
    $("equip-custom").hidden=$("item-name").disabled=$("item-cost").disabled=!custom;
    target.replaceChildren();
    units.forEach((unit,i)=>{
      if(accepts(unit,upgrades[source.value]))target.add(new Option(unit.row.nombre+" · "+unit.copy,i));
    });
    $("equip-form").querySelector("button").disabled=!target.length;
    if(!target.length)target.add(new Option("Sin portadores disponibles",""));
  };
  source.onchange();
  $("equip-list").innerHTML=(current.equipment||[]).map((e,i)=>
    `<li><span>${esc(e.unit)} · ${e.copy}<small>${esc(e.upgrade||e.item)} · ${e.points??upgrades.find(u=>u.row.nombre===e.upgrade).row.puntos} pts</small></span><button data-unequip="${i}">Quitar</button></li>`).join("");
}
$("equip-open").onclick=()=>{renderEquipment();$("equip-dialog").showModal()};
$("equip-form").onsubmit=e=>{
  e.preventDefault();
  const {units,upgrades}=rules.roster(current);
  const target=units[+$("equip-target").value],source=upgrades[$("equip-source").value];
  if(!target)return;
  const entry={unit:target.row.nombre,copy:target.copy};
  if(source)entry.upgrade=source.row.nombre;
  else Object.assign(entry,{item:$("item-name").value.trim(),points:+$("item-cost").value});
  try{
    current.equipment=rules.read({...current,equipment:[...(current.equipment||[]),entry]}).equipment;
  }catch{return notify("Comprueba el objeto, el portador y el límite de 500 asignaciones.")}
  $("item-name").value=$("item-cost").value="";
  dirty=true;renderEditor();renderEquipment();
};
$("equip-list").onclick=e=>{
  const i=e.target.dataset.unequip;
  if(i===undefined)return;
  current.equipment.splice(+i,1);
  dirty=true;renderEditor();renderEquipment();
};
$("list-to-board").onclick=()=>{
  $("deploy-style").value="";
  $("blue").textContent=lengthwise(board)?"Azul · izquierda":"Azul · abajo";
  $("red").textContent=lengthwise(board)?"Rojo · derecha":"Rojo · arriba";
  const {pending}=rules.roster(current);
  $("deploy-warning").hidden=!pending;
  $("deploy-warning").textContent=pending+" mejoras sin portador. No se incluirán en mesa. Puedes asignarlas en Mejoras y objetos.";
  $("deploy-dialog").showModal();
};
function boardProfile(profile) {
  if(!profile)return {stands:3,front:4,pace:20};
  const {en,tipo,peanas}=profile;
  const shape=geometry.baseFormat(profile),character=shape==="round";
  const flies=["Giant Eagles","Magic Carpets","Pegasus Knights","Harpies","Daemon Flyers","Greater Daemon","Birdmen","Birdmen of Catrazza","Gyrocopter","Dragon Rider","Terradons","Tengu","Valkyries","Carrion","Fell Bats","Warhawk Riders"].includes(en);
  const pace=character?60:flies?100:tipo==="Artillería"?10:["Carro","Caballería"].includes(tipo)?30:20;
  return {stands:peanas||3,character,mando:profile.mando,front:shape==="tall"?2:4,pace,tipo};
}
function deploy(side) {
  $("deploy-dialog").close();
  const units=rules.roster(current).units.map(({row,profile,copy,gear})=>{
    const stats=boardProfile(profile);
    if(profile?.en)stats.artId=miniatures.key(rules.army(current).slug,profile);
    if(profile?.en&&!profile.renombre&&!stats.character){
      const army=rules.army(current)?.slug;
      if(army==="tomb-kings"||army==="vampire-counts"&&profile.en!=="Ghouls")stats.reaction="undead";
      if(army==="empire"&&profile.en==="Flagellants")stats.reaction="frenzy";
    }
    if(gear.some(e=>e.support))stats.stands=Math.min(4,stats.stands+1);
    return {label:row.nombre,points:row.puntos,initial:stats.stands,...stats,copy,gear,army:rules.army(current)?.slug};
  });
  if(!units.length)return notify("Añade alguna unidad que se pueda desplegar.");
  const spacing=Math.max(14,...units.map(u=>u.stands*u.front+1));
  const horizontal=lengthwise(board);
  const span=horizontal?board.h:board.w,depth=horizontal?board.w:board.h;
  const columns=Math.floor(span/spacing),rows=Math.ceil(units.length/columns);
  if(rows*4>depth/2)return notify("No hay espacio en esa mitad de la mesa. Amplía la mesa o reduce la lista.");
  const step=Math.min(7,Math.max(4,30/rows));
  const pieces=units.map((u,i)=>{
    const row=Math.floor(i/columns);
    const used=Math.min(columns,units.length-row*columns);
    const x=span/2+(i%columns-(used-1)/2)*span/columns,dy=Math.min(8,depth/2-rows*step+step/2)+row*step;
    if(horizontal){
      const offset=board.sceneRef==="WM04"?(side==="a"?0:15):(side==="a"?Math.max(0,depth/2-50):0);
      const inset=Math.min(offset+dy,depth/2-(rows-row-.5)*step);
      return mkPiece({...u,side,x:side==="a"?inset:depth-inset,y:x,rot:side==="a"?90:-90});
    }
    return mkPiece({...u,side,x,rot:side==="a"?0:180,y:side==="a"?board.h-dy:dy});
  });
  if((board.turn.passed||board.turn.orders.length||board.fallen.length)&&
    !confirm("Al desplegar se reiniciarán los turnos y las bajas del bando elegido. ¿Continuar?"))return;
  board.fallen=board.fallen.filter(p=>p.side!==side);
  if($("deploy-style").value)setArmyStyle(side,$("deploy-style").value);
  board.pieces=board.pieces.filter(p=>p.kind!=="unit"||p.side!==side).concat(pieces);
  resetMatch();
  resetSelection();show("board");renderBoard();
  if(compactBoard.matches)focusTroops(side);else setZoom(1);
  notify(countText(units.length)+" en la pizarra.");
  if($("setup-auto").checked&&battle.sides.every(s=>battle.troops(board,s).length)){
    $("setup-auto").checked=false;
    openSetup();
  }
}
$("blue").onclick=()=>deploy("a");
$("red").onclick=()=>deploy("b");
new IntersectionObserver(([entry])=>{
  $("jump").hidden=entry.isIntersecting;
}).observe($("roster"));
openList(current);
