"use strict";

const siegeEditor=(()=>{
  const engine=rules.siege,dialog=$("siege-dialog");
  let draft,units,selected;
  const itemName=id=>tr(engine.byId.get(id).nombre);
  const title=s=>tr(SIEGE_DATA.escenarios[s.scene].nombre)+" · "+tr(s.side==="defensa"?"Defensa":"Ataque");
  const unitLabel=u=>listLabel(u.row.nombre)+" · "+u.copy;
  function breakdown(list){
    const s=list.siege,b=rules.budget(list);
    const lines=[title(s),tr("Tropas")+" "+b.base,tr("Material")+" "+b.extras];
    if(engine.watch(s))lines.push(tr("Suplemento")+" "+b.surcharge,tr("Guarnición")+" "+b.guard+" / "+b.guardCap);
    lines.push(tr("Abrebrechas")+" "+b.breaches+" / "+b.cap);
    const messages={
      max:(id,n)=>itemName(id)+" · "+tr("Máximo")+" "+n,
      gates:n=>(english?"Check minimum gates":tr("Revisa el mínimo de portones"))+" · "+n,
      breaches:()=>english?"Too many wall breakers":tr("Exceso de abrebrechas"),
      pending:n=>n+(english?" unassigned purchases":tr(" compras sin asignar")),
      points:n=>tr("Máximo")+" "+n+" pts",
      character:()=>english?"Add a character to the garrison":tr("Falta un personaje en la guarnición"),
      inside:n=>(english?"Tower capacity":tr("Capacidad de la torre"))+" · "+n,
      guard:()=>english?"Check the 25% garrison limit":tr("Revisa el 25 % de guarnición")
    };
    return lines.join(" · ")+b.warnings.map(([k,...args])=>'<div class="warn">'+esc(messages[k](...args))+'</div>').join("");
  }
  function summary(){
    const el=$("siege-summary");
    el.hidden=!current.siege;
    el.innerHTML=current.siege?breakdown(current):"";
    $("siege-open").lastChild.textContent=tr(current.siege?"Editar asedio":"Preparar asedio");
  }
  function draw(){
    const s=draft.siege,b=rules.budget(draft),target=draft.objetivo;
    $("siege-scene").value=s.scene;
    $("siege-side").value=s.side;
    $("siege-example").textContent=(english?"Load example":tr("Cargar ejemplo"))+" · "+tr(SIEGE_LISTS[s.scene+"-"+s.side].ejercito)+" · 2000 pts";
    $("siege-copy").hidden=!draft.id||!current.siege;
    $("siege-total").textContent=b.total+" / "+(target||"∞")+" pts";
    $("siege-total").classList.toggle("warn",!!target&&b.total>target);
    $("siege-details").innerHTML=breakdown(draft);
    $("siege-guard").hidden=!engine.watch(s);
    if(engine.watch(s)){
      const members=new Map(s.guard.map(g=>[g.unit,g.position]));
      const available=units.filter(u=>!members.has(engine.key(u)));
      const field=$("siege-unit"),old=field.value;
      field.replaceChildren(...available.map(u=>new Option(unitLabel(u),engine.key(u))));
      if(available.some(u=>engine.key(u)===old))field.value=old;
      field.disabled=!available.length;
      field.onchange=()=>{
        $("siege-inside").disabled=!available.length||engine.character(available[field.selectedIndex]);
        $("siege-around").disabled=!available.length;
      };
      field.onchange();
      $("siege-members").innerHTML=s.guard.map((g,i)=>{
        const u=units.find(u=>engine.key(u)===g.unit);
        const label=esc(unitLabel(u))+" · "+tr(g.position==="inside"?"En la torre ×3":"A 20 cm");
        return '<div class="siege-line"><span>'+label+'</span><button data-member="'+i+'" aria-label="'+tr("Quitar")+" "+label+'">−</button></div>';
      }).join("");
    }
    const picker=$("siege-item"),previous=picker.value;
    picker.replaceChildren();
    for(const group of engine.groups){
      const section=document.createElement("optgroup");
      section.label=tr({fortificaciones:"Fortificaciones",equipo:"Equipo",artilleria:"Artillería"}[group]);
      for(const item of SIEGE_DATA[group])if(engine.allowed(s,rules.army(draft)?.slug,item))
        section.append(new Option(itemName(item.id)+" · "+item.puntos+" pts",item.id));
      if(section.children.length)picker.append(section);
    }
    if([...picker.options].some(o=>o.value===previous))picker.value=previous;
    $("siege-add").disabled=s.purchases.length>=500;
    const cache=new Map();
    const options=item=>{
      if(!cache.has(item))cache.set(item,engine.targets(s,units,item).map(t=>({...t,
        label:t.unit?unitLabel(t.unit):itemName(t.item)+(t.value?" #"+t.value:"")})));
      return cache.get(item);
    };
    $("siege-purchases").innerHTML=s.purchases.map(p=>{
      const item=engine.byId.get(p.item);
      const label="#"+p.id+" "+itemName(p.item)+" · "+item.puntos+" pts";
      const chosen=item.asignar&&options(item).find(t=>t.value===p.target);
      const name=item.asignar?'<button data-assign="'+p.id+'" aria-pressed="'+(selected===p.id)+'">'+esc(label+" → "+(chosen?.label||tr("Asignar")))+'</button>':'<span>'+esc(label)+'</span>';
      return '<div class="siege-line">'+name+'<button data-remove="'+p.id+'" aria-label="'+tr("Quitar")+" "+esc(label)+'">−</button></div>';
    }).join("");
    const editing=s.purchases.find(p=>p.id===selected);
    $("siege-assignment").hidden=!editing;
    if(editing){
      const item=engine.byId.get(editing.item);
      const used=new Set(s.purchases.filter(p=>p!==editing&&!engine.compatible(item,p.item)).map(p=>p.target));
      const choices=options(item).filter(t=>!used.has(t.value)),field=$("siege-target");
      $("siege-target-label").textContent="#"+editing.id+" "+itemName(item.id);
      field.replaceChildren(new Option(choices.length?tr("Sin asignar"):tr("Sin destinos disponibles"),""),
        ...choices.map((t,i)=>new Option(t.label,String(i))));
      field.selectedIndex=choices.findIndex(t=>t.value===editing.target)+1;
      field.onchange=()=>{
        if(field.value==="")delete editing.target;
        else editing.target=choices[+field.value].value;
        selected=null;draw();
      };
    }
  }
  function start(list){
    draft=structuredClone(list);
    draft.siege??=engine.blank("brecha","defensa");
    units=rules.roster(draft).units;
    selected=null;draw();
    $("siege-content").scrollTop=0;
  }
  $("siege-open").onclick=()=>{start(current);dialog.showModal()};
  $("siege-example").onclick=()=>{
    if(!confirm(english?"Replace this draft with the example? Close without applying to cancel.":tr("¿Sustituir el borrador por el ejemplo? Cierra sin aplicar para cancelar.")))return;
    start(SIEGE_LISTS[draft.siege.scene+"-"+draft.siege.side]);
  };
  $("siege-scene").onchange=$("siege-side").onchange=()=>{
    const s=draft.siege;
    if((s.guard.length||s.purchases.length)&&!confirm(english?"Clear purchases and garrison?":tr("¿Vaciar compras y guarnición?")))return draw();
    draft.siege=engine.blank($("siege-scene").value,$("siege-side").value);
    selected=null;draw();
  };
  $("siege-add").onclick=()=>{
    const p=engine.add(draft.siege,$("siege-item").value);
    selected=engine.byId.get(p.item).asignar?p.id:null;
    draw();
    if(selected)$("siege-target").focus({preventScroll:true});
  };
  $("siege-purchases").onclick=e=>{
    const {remove,assign}=e.target.dataset;
    if(remove)engine.remove(draft.siege,+remove);
    selected=assign&&+assign!==selected?+assign:null;
    draw();
    if(selected)$("siege-target").focus({preventScroll:true});
  };
  for(const position of ["inside","around"])$("siege-"+position).onclick=()=>{
    draft.siege.guard.push({unit:$("siege-unit").value,position});draw();
  };
  $("siege-members").onclick=e=>{
    if(e.target.dataset.member===undefined)return;
    draft.siege.guard.splice(+e.target.dataset.member,1);draw();
  };
  $("siege-copy").onclick=()=>{
    draft.id=null;
    draft.nombre=draft.nombre.slice(0,90)+(english?" · copy":tr(" · copia"));
    $("siege-apply").click();
  };
  $("siege-apply").onclick=()=>{
    // La primera conversión de una lista guardada crea una copia independiente.
    if(!current.siege&&draft.id)draft.id=null;
    dialog.close();openList(draft);dirty=true;
  };
  $("siege-clear").onclick=()=>{
    if(!confirm(english?"Keep only the troops in a new list?":tr("¿Conservar solo las tropas en una lista nueva?")))return;
    delete draft.siege;draft.id=null;dialog.close();openList(draft);dirty=true;
  };
  return {summary};
})();
function renderSiegeSummary(){siegeEditor.summary()}
for(const id of Object.keys(geometry.sections)){
  const item=rules.siege.byId.get(id);
  $("section-type").add(new Option(item.nombre,id));
}
$("section-add").onclick=()=>{
  if(board.terrainLocked||!board.sceneRef?.startsWith("AS")||board.pieces.length>=1000)return;
  const id=$("section-type").value;
  const p=mkPiece({kind:"terrain",side:"n",...geometry.section(id),label:rules.siege.byId.get(id).nombre,x:board.w/2,y:board.h/2+8});
  resetSelection();board.pieces.push(p);selected=p.id;openPanel("piece");renderBoard();centerPiece(p);
};
openList(current);
