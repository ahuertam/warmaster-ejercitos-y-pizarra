"use strict";
const DATA=window.WARMASTER_DATA;
const rules=createRules(DATA);
const blank=ejercito=>({id:null,nombre:"",ejercito,objetivo:2000,unidades:[],propias:[]});
let current=blank(DATA.ejercitos[0].nombre);
let dirty=false, filter="Todas";
const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const amount=name=>current.unidades.find(u=>u.nombre===name)?.cantidad||0;
const mayReplace=()=>!dirty || confirm(tr("Se perderán los cambios sin guardar de la lista actual. ¿Continuar?"));
const savedLists=()=>store.get("wm-lists",[]);
const countText=n=>english?n+(n===1?" unit":" units"):n+" "+tr(n===1?"unidad":"unidades");
const source=slug=>DATA.fuente+slug;

const unitName=u=>u.personal?u.nombre:english&&u.en?u.en:tr(u.nombre);
function listLabel(name){
  const unit=rules.catalog(current,true).find(u=>u.nombre===name);
  return unit?unitName(unit):name;
}
function renderArmyNames(){
  const names=DATA.ejercitos.map(a=>a.nombre).sort((a,b)=>tr(a).localeCompare(tr(b),locale));
  if(!rules.army(current))names.push(current.ejercito);
  $("list-army").innerHTML=names.map(n=>`<option value="${esc(n)}">${esc(tr(n))}</option>`).join("");
  $("list-army").value=current.ejercito;
  $("army-title").innerHTML=esc(tr(current.ejercito))+icon("down");
}
function openList(list) {
  current=list;
  dirty=false;
  $("list-name").value=list.nombre;
  $("list-target").value=list.objetivo;
  const army=rules.army(list);
  renderArmyNames();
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
  if(btn){filter=btn.dataset.filter;renderCatalog()}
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
    &&normalize([unitName(u),u.nombre,u.en,u.tipo,tr(u.tipo)].join(" ")).includes(query));
  $("count").textContent=visible.length;
  for(const btn of $("filters").children){
    btn.classList.toggle("active",btn.dataset.filter===filter);
    btn.setAttribute("aria-pressed",btn.dataset.filter===filter);
  }
  const header=["Ataques","Impactos","Armadura","Mando","Peanas"].map(tr);
  const rows=visible.map(u=>{
    const i=all.indexOf(u),[min,max]=rules.limits(u,current.objetivo,current.siege);
    const stats=[u.ataques,u.impactos,u.armadura,u.mando,u.peanas||null];
    const glyph=emblem(u),n=amount(u.nombre);
    const label=esc(unitName(u));
    const range=[min||"–",max||"–"].join(" / ");
    return `<div class="catalog-row" title="${esc(english?u.nombre:u.en||u.nombre)}">
      <div class="profile">
        <span class="glyph ${glyph}">${icon(glyph)}</span>
        <span><strong>${label}</strong><small>${esc(u.personal?u.tipo:tr(u.tipo))}${n?` · ×${n}`:""}</small></span>
      </div>
      ${stats.map((s,j)=>{const [n,rule]=j?[s,null]:attackParts(s);
        return `<span class="stat" title="${header[j]}">${esc(n??"–")}${rule?`<small>${esc(rule)}</small>`:""}</span>`}).join("")}
      <span class="range">${range}</span><b>${u.puntos}</b>
      <button data-add="${i}" aria-label="${tr("Añadir")} ${label}">${icon("plus")}</button>
      <details class="compact"><summary>${tr("Perfil")}</summary>${stats.map((s,j)=>header[j]+" "+esc(s??"–")).join(" · ")}</details>
    </div>`;
  });
  const hires=filter==="Renombre" ? `<p class="hint">${english?"Available allies · maximum":tr("Aliados disponibles · máximo")} ${Math.floor(current.objetivo/1000)} ${english?"in total":tr("en total")}. <a target="_blank" rel="noopener" href="${source("regiments-of-renown")}">${english?"Hiring rules":tr("Reglas de contratación")} ↗</a></p>`:"";
  $("catalog").innerHTML=hires+(rows.length?`<div class="catalog-row columns"><span>${tr("Unidad")}</span>
    ${["At.","Imp.","Arm.","Mdo.","Pean."].map((s,i)=>`<abbr class="stat" title="${header[i]}">${tr(s)}</abbr>`).join("")}
    <span>${tr("Mín / Máx")}</span><span>Pts</span><span></span></div>${rows.join("")}`:"<p class='hint'>"+tr("No hay unidades que coincidan.")+"</p>");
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
    if(keep.length<current.equipment.length&&!confirm(tr("Se quitarán las asignaciones de las copias retiradas y sus objetos. ¿Continuar?")))return;
    // La montura forma parte del personaje: si se retira la copia, se retira también la montura.
    for(const e of current.equipment)if(!keep.includes(e)&&e.unit===row.nombre&&e.upgrade&&e.upgrade!==row.nombre&&
      rules.isMount(rules.catalog(current).find(u=>u.nombre===e.upgrade))){
      const mount=current.unidades.find(x=>x.nombre===e.upgrade);if(mount)mount.cantidad--;
    }
    current.equipment=keep;
  }
  if(row)row.cantidad+=delta;
  else if(delta>0) current.unidades.push({nombre:u.nombre,tipo:u.tipo,puntos:u.puntos,cantidad:delta});
  current.unidades=current.unidades.filter(x=>x.cantidad>0);
  if(current.siege&&delta<0)rules.siege.prune(current.siege,rules.roster(current).units);
  dirty=true;renderEditor();
}
function listWarning(warning){
  if(locale==="pt"){
    const row=current.unidades.find(u=>warning.startsWith(u.nombre+" · "));
    const details=row?warning.slice(row.nombre.length+3):warning;
    return (row?listLabel(row.nombre)+" · ":"")+tr(details).replace(/^Exceso de /,"Excesso de ").replace("Renombre · máximo","Renome · máximo")
      .replace("perfil fuera de catálogo. Se conserva su coste.","perfil fora do catálogo. O custo é mantido.")
      .replace("faltan unidades a las que asignar peanas.","faltam unidades para atribuir as bases.");
  }
  if(!english)return warning;
  const over=warning.match(/^Exceso de (\d+) pts\.$/);
  if(over)return over[1]+" pts over target.";
  const limit=warning.match(/^Renombre · máximo (\d+) en total\.$/);
  if(limit)return "Renown · maximum "+limit[1]+" in total.";
  const row=current.unidades.find(u=>warning.startsWith(u.nombre+" · "));
  if(!row)return tr(warning);
  const issue=warning.slice(row.nombre.length+3);
  return listLabel(row.nombre)+" · "+issue.replace(/^máximo /,"maximum ")
    .replace("perfil fuera de catálogo. Se conserva su coste.","profile outside catalogue. Its cost is retained.")
    .replace("faltan unidades a las que asignar peanas.","not enough units to assign stands.");
}
function renderEditor() {
  const focus=document.activeElement;
  const key=["add","inc","dec"].find(k=>focus?.dataset[k]!==undefined);
  renderCatalog();
  const total=rules.total(current),target=current.objetivo;
  $("list-total").innerHTML=`<strong>${total}</strong> / ${target||"∞"} pts`;
  $("list-left").textContent=target?(target>=total?`${target-total} ${english?"left":tr("libres")}`:`+${total-target} pts`):tr("Sin límite");
  $("progress").max=target||1;
  $("progress").value=target?total:0;
  $("progress").classList.toggle("over",!!target&&total>target);
  $("jump").lastChild.textContent=" ↓";
  $("jump-text").textContent=`${total} / ${target||"∞"} pts`;
  $("list-units").innerHTML=current.unidades.map((u,i)=>`<li>
    <div class="step"><button data-dec="${i}" aria-label="${tr("Restar")} ${esc(listLabel(u.nombre))}">−</button>${u.cantidad}<button data-inc="${i}" aria-label="${tr("Sumar")} ${esc(listLabel(u.nombre))}">+</button></div>
    <strong>${esc(listLabel(u.nombre))}</strong><span>${u.cantidad*u.puntos} pts</span>
    <button class="quiet" data-del="${i}" aria-label="${tr("Quitar")} ${esc(listLabel(u.nombre))}">${icon("close")}</button></li>`).join("")
    ||`<li class="empty">${icon("swords")}<strong>${tr("Tu lista está vacía")}</strong>${tr("Añade unidades desde el catálogo.")}</li>`;
  const {missing,warnings}=rules.review(current);
  const needs=missing.map(m=>`${m.amount} × ${esc(unitName(m.unit))}`).join(", ");
  $("list-warnings").innerHTML=(needs?`<div class="notice"><strong>${icon("alert")} ${tr("Mínimos pendientes")}</strong><p>${needs}</p><button class="quiet" id="fill">${tr("Añadir mínimos")} ${icon("arrow")}</button></div>`:"")
    +warnings.map(w=>`<p class="warn">${esc(listWarning(w))}</p>`).join("");
  if(needs)$("fill").onclick=()=>{
    if(missing.reduce((n,m)=>n+m.amount,rules.count(current))>500)return notify("Los mínimos superan las 500 unidades.");
    for(const m of missing)change(m.unit,m.amount);
  };
  $("list-to-board").disabled=!current.unidades.length;
  const {pending,units}=rules.roster(current);
  const army=rules.army(current)?.slug;
  renderSiegeSummary();
  const garrison=new Set(current.siege?.guard.map(g=>g.unit));
  const {counted,threshold}=battle.breakInfo(units.filter(u=>!garrison.has(rules.siege.key(u))).map(({profile,row})=>({
    army,label:row.nombre,character:!!profile&&geometry.baseFormat(profile)==="round",
    artId:profile?.en?miniatures.key(army,profile):undefined
  })));
  $("list-break").textContent=tr("Ruptura")+" "+(threshold||"–")+" · "+countText(counted)+
    (army==="bretonnia"?" · "+tr("Solo caballeros"):army==="nippon"&&counted?" · Nippon +1":"");
  if(current.siege?.scene==="brecha"&&current.siege.side==="defensa")
    $("list-break").textContent=english?"Defender · no break point":tr("Defensa · sin ruptura");
  $("equip-open").disabled=!units.length;
  renderMounts(units);
  $("equip-summary").textContent=[current.equipment?.length?current.equipment.length+(english?" assignments":tr(" asignaciones")):"",
    pending?pending+(english?" unassigned upgrades":tr(" mejoras sin asignar")):""].filter(Boolean).join(" · ");
  $("equip-summary").hidden=!$("equip-summary").textContent;
  if(key)document.querySelector(`[data-${key}="${focus.dataset[key]}"]`)?.focus({preventScroll:true});
}
// Montura de cada personaje: un selector por copia. Elegir añade la montura a la lista y la asigna.
function renderMounts(units){
  const riders=units.filter(u=>["General","Héroe","Hechicero"].includes(u.row.tipo));
  const rows=riders.map(u=>{
    const options=rules.mountsFor(current,u.profile||u.row);
    if(!options.length)return "";
    const now=u.gear.find(g=>g.mount)?.name||"";
    const full=m=>{
      if(m.nombre===now)return false;
      const max=rules.limits(m,current.objetivo,current.siege)[1];
      return max>0&&current.equipment?.filter(e=>e.upgrade===m.nombre).length>=max;
    };
    return `<li><label>${esc(listLabel(u.row.nombre))} · ${u.copy}<select data-rider="${esc(u.row.nombre)}" data-copy="${u.copy}">
      <option value="">${tr("Sin montura")}</option>${options.map(m=>`<option value="${esc(m.nombre)}" ${m.nombre===now?"selected":""} ${full(m)?"disabled":""}>${esc(listLabel(m.nombre))} · ${m.puntos} pts${full(m)?" · "+tr("máximo alcanzado"):""}</option>`).join("")}
      </select></label></li>`;
  }).join("");
  $("mount-rows").innerHTML=rows;
  $("list-mounts").hidden=!rows;
}
function setMount(rider,copy,name){
  const isMount=n=>rules.isMount(rules.catalog(current).find(u=>u.nombre===n));
  const equipment=[...(current.equipment||[])];
  const old=equipment.findIndex(e=>e.unit===rider&&e.copy===copy&&e.upgrade&&isMount(e.upgrade));
  const rows=current.unidades.map(u=>({...u}));
  if(old>=0){
    const row=rows.find(u=>u.nombre===equipment[old].upgrade);
    if(row)row.cantidad--;
    equipment.splice(old,1);
  }
  if(name){
    const profile=rules.catalog(current).find(u=>u.nombre===name);
    const row=rows.find(u=>u.nombre===name);
    const assigned=equipment.filter(e=>e.upgrade===name).length;
    if(row){if(row.cantidad<=assigned)row.cantidad++}else rows.push({nombre:profile.nombre,tipo:profile.tipo,puntos:profile.puntos,cantidad:1});
    equipment.push({unit:rider,copy,upgrade:name});
  }
  try{
    const next=rules.read({...current,unidades:rows.filter(u=>u.cantidad>0),equipment});
    current.unidades=next.unidades;current.equipment=next.equipment;
  }catch{renderEditor();return notify("Esa montura no está disponible para este personaje.")}
  dirty=true;renderEditor();
}
$("mount-rows").onchange=e=>{
  const sel=e.target.closest("select[data-rider]");
  if(sel)setMount(sel.dataset.rider,+sel.dataset.copy,sel.value);
};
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

function savedTotal(l){
  try{return rules.total(rules.read(l,{lenient:true}))}catch{return "?"}
}
$("saved-open").onclick=()=>{
  const lists=savedLists();
  $("saved-lists").innerHTML=lists.map((l,i)=>`<li><span><strong>${esc(l.nombre||tr("Sin nombre"))}</strong><small>${esc(tr(l.ejercito))} · ${savedTotal(l)} pts</small></span>
    <button data-load="${i}">${tr("Abrir")}</button><button data-dellist="${i}">${tr("Borrar")}</button></li>`).join("")||"<li>"+tr("Ninguna lista guardada.")+"</li>";
  $("saved-lists").onclick=e=>{
    const {load,dellist}=e.target.dataset;
    if(load!==undefined){
      const l=lists[load];
      try{
        const list=rules.read(l,{lenient:true});
        if(!mayReplace())return;
        $("saved-dialog").close();openList({...list,id:l.id});
        dropped(l,list);
      }catch{notify("No se pudo leer esta lista.")}
    }
    if(dellist!==undefined&&confirm(tr("¿Borrar la lista guardada?"))){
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
    const raw=JSON.parse(await f.text()),list=rules.read(raw,{lenient:true});
    if(!mayReplace())return;
    openList(list);dirty=true;
    if(!dropped(raw,list))notify("Lista importada. Guárdala para conservarla.");
  }catch{notify("Archivo no válido. Comprueba el ejército, el formato y las cantidades.")}
};
// Avisa si al abrir una lista se quitaron asignaciones que ya no permiten las reglas.
function dropped(raw,list){
  const n=(raw.equipment?.length||0)-(list.equipment?.length||0);
  if(n>0){dirty=true;notify(locale==="pt"?n+" atribuições inválidas removidas. As melhorias permanecem na lista.":english?n+" assignment(s) no longer allowed were removed (for example, a mount this character can't ride). The upgrades stay in the list, unassigned.":
    "Se quitaron "+n+" asignaciones que las reglas ya no permiten (por ejemplo, una montura que ese personaje no puede llevar). Las mejoras siguen en la lista, sin asignar.")}
  return n>0;
}
const magicName=item=>english?item.en:tr(item.es)+" ("+item.en+")";
function renderEquipment(){
  const {units,upgrades,accepts,magicFor}=rules.roster(current);
  const source=$("equip-source"),target=$("equip-target");
  const previous=source.value;
  source.replaceChildren();
  upgrades.forEach(({row,left},i)=>{
    if(left)source.add(new Option(listLabel(row.nombre)+" · "+row.puntos+" pts · ×"+left,i));
  });
  // Objetos mágicos que todavía tienen algún portador posible.
  const kinds={standard:"Estandartes mágicos",weapon:"Armas mágicas",device:"Artefactos"};
  for(const [kind,title] of Object.entries(kinds)){
    const group=document.createElement("optgroup");group.label=tr(title);
    for(const item of MAGIC.list.filter(i=>i.kind===kind&&units.some(u=>magicFor(u).some(m=>m.id===i.id))))
      group.append(new Option(magicName(item),"magic:"+item.id));
    if(group.children.length)source.append(group);
  }
  source.add(new Option(tr("Objeto personalizado"),"item"));
  if([...source.options].some(o=>o.value===previous))source.value=previous;
  source.onchange=()=>{
    const custom=source.value==="item",magicId=source.value.startsWith("magic:")?source.value.slice(6):null;
    $("equip-custom").hidden=$("item-name").disabled=$("item-cost").disabled=!custom;
    const item=magicId&&MAGIC.byId[magicId];
    $("equip-effect").hidden=!item;
    $("equip-effect").textContent=item?(english?item.fxEn:tr(item.fx)):"";
    target.replaceChildren();
    units.forEach((unit,i)=>{
      if(magicId){
        const offer=magicFor(unit).find(m=>m.id===magicId);
        if(offer)target.add(new Option(listLabel(unit.row.nombre)+" · "+unit.copy+" · "+offer.points+" pts",i));
      }else if(accepts(unit,upgrades[source.value]))target.add(new Option(listLabel(unit.row.nombre)+" · "+unit.copy,i));
    });
    $("equip-form").querySelector("button").disabled=!target.length;
    if(!target.length)target.add(new Option(tr("Sin portadores disponibles"),""));
  };
  source.onchange();
  $("equip-list").innerHTML=(current.equipment||[]).map((e,i)=>
    `<li><span>${esc(listLabel(e.unit))} · ${e.copy}<small>${esc(e.upgrade?listLabel(e.upgrade):e.magic?magicName(MAGIC.byId[e.magic]):e.item)} · ${e.points??upgrades.find(u=>u.row.nombre===e.upgrade).row.puntos} pts</small></span><button data-unequip="${i}">${tr("Quitar")}</button></li>`).join("");
}
$("equip-open").onclick=()=>{renderEquipment();$("equip-dialog").showModal()};
$("equip-form").onsubmit=e=>{
  e.preventDefault();
  const {units,upgrades}=rules.roster(current);
  const value=$("equip-source").value,target=units[+$("equip-target").value],source=upgrades[value];
  if(!target)return;
  const entry={unit:target.row.nombre,copy:target.copy};
  if(value.startsWith("magic:"))entry.magic=value.slice(6);
  else if(source)entry.upgrade=source.row.nombre;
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
  $("blue").textContent=tr(lengthwise(board)?"Azul · izquierda":"Azul · abajo");
  $("red").textContent=tr(lengthwise(board)?"Rojo · derecha":"Rojo · arriba");
  $("green").hidden=playerCount()<3;$("purple").hidden=playerCount()<4;
  const {pending}=rules.roster(current);
  $("deploy-warning").hidden=!pending;
  $("deploy-warning").textContent=locale==="pt"?pending+" melhorias sem portador. Atribua-as em Melhorias e objetos antes de posicionar.":english?pending+" upgrades without a bearer will be left out. Assign them under Upgrades and items.":pending+" mejoras sin portador. No se incluirán en mesa. Puedes asignarlas en Mejoras y objetos.";
  if(current.siege){
    $("deploy-warning").hidden=false;
    $("deploy-warning").textContent=(pending?$("deploy-warning").textContent+" ":"")+
      (locale==="pt"?"Cerco · Posicione apenas as tropas. Escolha um mapa de cerco na Mesa e registe o material, os reforços e a vitória à mão.":english?"Siege · Only troops deploy. Choose the Siege map in Table and track equipment, relief and victory manually.":
        "Asedio · Solo se despliegan las tropas. Elige el mapa en Mesa → Escenarios → Asedios y lleva material, socorro y victoria a mano.");
  }
  $("deploy-dialog").showModal();
};
function boardProfile(profile) {return solo.boardProfile(profile)}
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
    const s=current.siege;
    const excluded=s?.side==="defensa"&&(s.scene==="brecha"||s.guard.some(g=>g.unit===rules.siege.key({row,copy})));
    return {label:row.nombre,points:row.puntos,initial:stats.stands,...stats,copy,gear,army:rules.army(current)?.slug,
      ...(excluded&&!stats.character?{noBreak:true}:{})};
  });
  if(!units.length)return notify("Añade alguna unidad que se pueda desplegar.");
  const spacing=Math.max(14,...units.map(u=>u.stands*u.front+1));
  const horizontal=lengthwise(board);
  const span=horizontal?board.h:board.w,depth=horizontal?board.w:board.h;
  // Con aliados, cada equipo reparte su franja: el jefe (a, b) una mitad y su aliado (c, d) la otra.
  const team=battle.team(side),paired=playerSides().filter(s=>battle.team(s)===team).length>1;
  const width=paired?span*(board.alliedLayout==="corners"&&!board.setup?0.38:0.5):span;
  const from=side===team?0:span-width;
  const columns=Math.floor(width/spacing),rows=Math.ceil(units.length/columns);
  const step=Math.min(7,Math.max(4,...units.map(geometry.standDepth),30/rows));
  if(!columns||rows*step>depth/2)return notify("No hay espacio en esa mitad de la mesa. Amplía la mesa o reduce la lista.");
  const pieces=units.map((u,i)=>{
    const row=Math.floor(i/columns);
    const used=Math.min(columns,units.length-row*columns);
    const x=from+width/2+(i%columns-(used-1)/2)*width/columns,dy=Math.min(8,depth/2-rows*step+step/2)+row*step;
    if(horizontal){
      const offset=board.sceneRef?.startsWith("AS")?0:board.sceneRef==="WM04"?(team==="a"?0:15):(team==="a"?Math.max(0,depth/2-50):0);
      const inset=Math.min(offset+dy,depth/2-(rows-row-.5)*step);
      return mkPiece({...u,side,x:team==="a"?inset:depth-inset,y:x,rot:team==="a"?90:-90});
    }
    return mkPiece({...u,side,x,rot:team==="a"?0:180,y:team==="a"?board.h-dy:dy});
  });
  if((board.turn.passed||board.turn.orders.length||board.fallen.length)&&
    !confirm(tr("Al desplegar se reiniciarán los turnos y las bajas del bando elegido. ¿Continuar?")))return;
  board.fallen=board.fallen.filter(p=>p.side!==side);
  if(board.reserves)board.reserves=board.reserves.filter(p=>p.side!==side);
  if($("deploy-style").value)setArmyStyle(side,$("deploy-style").value);
  board.pieces=board.pieces.filter(p=>p.kind!=="unit"||p.side!==side).concat(pieces);
  resetMatch();
  resetSelection();show("board");renderBoard();
  if(compactBoard.matches)focusTroops(side);else setZoom(1);
  notify(countText(units.length)+(english?" on the table.":tr(" en la pizarra.")));
  if($("setup-auto").checked&&battle.sides.every(s=>battle.troops(board,s).length)){
    $("setup-auto").checked=false;
    openSetup();
  }
}
$("blue").onclick=()=>deploy("a");
$("red").onclick=()=>deploy("b");
$("green").onclick=()=>deploy("c");
$("purple").onclick=()=>deploy("d");
new IntersectionObserver(([entry])=>{
  $("jump").hidden=entry.isIntersecting;
}).observe($("roster"));


// Recoloca copias antes de tocar la mesa. Las tropas mantienen atributos y medidas.
$("realign").onclick=()=>{
  const units=board.pieces.filter(p=>p.kind==="unit"&&(!online?.active||p.side===online.side));
  const entries=[],vertical=lengthwise(board);
  const span=vertical?board.h:board.w,depth=vertical?board.w:board.h;
  for(const side of playerSides()){
    const team=battle.team(side);
    if(playerSides().filter(k=>battle.team(k)===team).length!==2)continue;
    const lineup=units.filter(p=>p.side===side);
    if(!lineup.length)continue;
    const width=span*(board.alliedLayout==="corners"&&!board.setup?0.38:0.5);
    const start=side===team?0:span-width;
    const sizes=lineup.map(geometry.dims),gap=Math.max(...sizes.map(s=>s[0]))+1;
    const cols=Math.floor(width/gap),step=Math.max(...sizes.map(s=>s[1]))+1;
    if(!cols||Math.ceil(lineup.length/cols)*step>depth/2)return notify("No hay espacio en esa mitad de la mesa. Amplía la mesa o reduce la lista.");
    lineup.forEach((p,i)=>{
      const x=start+(i%cols+.5)*width/cols,y=(Math.floor(i/cols)+.5)*step+1;
      const end=vertical?{x:team==="a"?y:depth-y,y:x,rot:team==="a"?90:-90}:
        {x,y:team===(board.setup?.bottom||"a")?depth-y:y,rot:team===(board.setup?.bottom||"a")?0:180};
      entries.push({p,end,before:moves.pose(p)});
    });
  }
  if(!entries.length)return notify("No hay tropas de este bando en la mesa.");
  const others=board.pieces.filter(t=>!entries.some(e=>e.p===t)&&(t.kind==="unit"||t.impassable));
  if(entries.some(({p,end})=>!geometry.fits({...p,...end},board,true)||others.some(t=>geometry.overlap({...p,...end},t))))
    return notify("Revisa la posición de las tropas tras el cambio de mesa.");
  if(!confirm(tr("¿Recolocar las tropas en su franja?")))return;
  for(const {p,end} of entries)Object.assign(p,end);
  moves.recordGroup(entries);renderBoard();
};
