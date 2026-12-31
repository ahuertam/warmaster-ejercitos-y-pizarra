"use strict";

// Preferencia de cámara local. Solo el identificador de perfil viaja con la pieza.
const artProfiles=miniatures.catalog(DATA);
const artIndex=new Map(artProfiles.map(art=>[art.id,art]));
const legacyArt=new Map(artProfiles.filter(art=>!art.alt).map(art=>[art.army+"/"+art.name,art]));
// Serie alternativa: preferencia local que cambia el dibujo de todas las piezas sin elección propia.
let artSet=store.get("wm-art-set","main");
const artMode=$("unit-style");
const artCache=new Map();
const looks=Object.assign(Object.create(null),store.get("wm-art-choices",{}));
const styleNames=new Map([...artMode.options].map(o=>[o.value,o.textContent]));
const shortStyle=mode=>tr(mode==="named"?"Con nombre":styleNames.get(mode));
function addStyles(id,inherit){
  const field=$(id);
  field.add(new Option(inherit,""));
  for(const [key,name] of styleNames)field.add(new Option(name,key));
}
addStyles("deploy-style","Mantener mi vista");
addStyles("piece-style","Según el ejército");
for(const side of battle.players){
  addStyles("army-style-"+side,"General");
  $("army-style-"+side).onchange=e=>{
    setArmyStyle(side,e.target.value);
    renderBoard(false);
  };
}
function setLook(key,value){
  if(value)looks[key]=value;
  else delete looks[key];
}
function saveLooks(){store.set("wm-art-choices",looks)}
function setArmyStyle(side,value){
  setLook("army:"+side,value);
  saveLooks();
}
function armyStyle(side){return looks["army:"+side]||artMode.value}
function pieceStyle(p){return looks["unit:"+p.id]||armyStyle(p.side)}
function seriesModel(profile){
  return artSet==="alt"&&profile?artIndex.get((profile.base||profile.id)+"-alt")||profile:profile;
}
function originalModel(p){
  return artIndex.get(p.artId)||legacyArt.get(p.army+"/"+p.label)||legacyArt.get("renown/"+p.label);
}
function modelOf(p){
  const picked=artIndex.get(looks["model:"+p.id]);
  const own=originalModel(p);
  // Un personaje con montura o carro de mando se dibuja sobre ella.
  const steed=p.character&&p.gear?.find(g=>g.mount);
  const ridden=steed&&legacyArt.get(p.army+"/"+steed.name);
  const profile=ridden?.steed?ridden:own;
  return [picked,seriesModel(profile)].find(model=>model&&!!p.character===(model.shape==="round"));
}
const artName=art=>(english?profiles.get(art.base||art.id)?.en||art.name:tr(art.name))+(art.alt?" · "+tr("Alternativa"):"");
function renderArtControls(){
  const p=selPiece();
  for(const side of battle.players){
    const field=$("army-style-"+side);
    // Verde y Morado solo aparecen cuando juegan.
    field.closest("label").hidden=!playerSides().includes(side);
    field.value=looks["army:"+side]||"";
    field.options[0].textContent="General · "+shortStyle(artMode.value);
  }
  $("style-unify").hidden=!battle.players.some(side=>looks["army:"+side])&&
    !board.pieces.some(u=>looks["unit:"+u.id]);
  $("piece-appearance").hidden=p?.kind!=="unit";
  if(p?.kind!=="unit")return;
  const model=modelOf(p),choice=$("piece-style");
  choice.options[0].textContent=(p.side==="n"?"General":sideName(p.side))+" · "+shortStyle(armyStyle(p.side));
  choice.value=looks["unit:"+p.id]||"";
  $("piece-art-reset").hidden=!looks["model:"+p.id];
  $("style-hint").textContent=model?(english?"Model · ":tr("Modelo · "))+artName(model)+(english?" · Only in your view.":tr(" · Solo en tu vista.")):
    tr("Sin dibujo asignado. Elige una miniatura para verla en esta peana.");
}
$("piece-style").onchange=e=>{
  const p=selPiece();
  if(p?.kind!=="unit")return;
  setLook("unit:"+p.id,e.target.value);
  saveLooks();renderBoard(false);
  if(pieceStyle(p)!=="classic"&&!modelOf(p))openArt(p);
};
$("piece-art-reset").onclick=()=>{
  if(!selPiece())return;
  setLook("model:"+selected,"");
  saveLooks();renderBoard(false);
};
$("style-unify").onclick=()=>{
  for(const side of battle.players)setLook("army:"+side,"");
  for(const p of board.pieces)setLook("unit:"+p.id,"");
  saveLooks();renderBoard(false);
};
artMode.value=store.get("wm-unit-style","classic");
if(!artMode.value)artMode.value="classic";
artMode.onchange=()=>{
  store.set("wm-unit-style",artMode.value);
  renderBoard(false);
};
function unitIllustrations(clean=false,lang=locale,prefix="mini-"){
  const used=new Map();
  function symbol(art,rider){
    // Dos mandos distintos sobre la misma montura necesitan símbolos separados.
    const key=rider?art.id+":"+rider.id:art.id;
    if(!used.has(key)){
      const id=prefix+used.size;
      if(!artCache.has(key))artCache.set(key,miniatures.draw(art,rider));
      used.set(key,{id,svg:'<symbol id="'+id+'" viewBox="0 0 '+art.w+' '+art.h+
        '" preserveAspectRatio="xMidYMid meet">'+artCache.get(key)+'</symbol>'});
    }
    return used.get(key).id;
  }
  function draw(p){
    if(p.kind!=="unit"||pieceStyle(p)==="classic")return "";
    const art=modelOf(p);
    if(!art)return "";
    const base=art.steed&&originalModel(p);
    const rider=base?.model==="hero"&&base.army===art.army?base:null;
    const support=p.gear?.find(item=>item.support);
    const extra=support&&!p.supportLost&&seriesModel(legacyArt.get(p.army+"/"+support.name));
    const cells=p.character?[{x:0,y:0,w:2.5,h:2.5}]:geometry.stands({...p,x:0,y:0,rot:0});
    return '<g class="miniatures" pointer-events="none">'+cells.map(({x,y,w,h,rot},i)=>{
      const key=symbol(extra&&i===cells.length-1?extra:art,rider);
      const inset=p.character?.11:.08;
      return '<use href="#'+key+'" x="'+(x-w/2+inset)+'" y="'+(y-h/2+inset)+
        '" width="'+(w-2*inset)+'" height="'+(h-2*inset)+'"'+(rot?' transform="rotate('+rot+' '+x+' '+y+')"':'')+'/>';
    }).join("")+'</g>';
  }
  function label(p,h){
    if(pieceStyle(p)!=="named"&&(clean||p.id!==selected))return "";
    const flip=Math.cos(p.rot*Math.PI/180)<0;
    const spaced=flip?(p.status||p.hits):p.brigade;
    const dy=(flip?-1:1)*(h/2+(spaced?3.5:1.55));
    const label=pieceLabel(p,lang),name=label.length>20?label.slice(0,19)+"…":label;
    return '<text class="mini-name" text-anchor="middle" transform="translate(0 '+dy+') rotate('+
      (flip?180:0)+')" font-size="1.45" font-weight="650" stroke="#111923" stroke-width=".44" paint-order="stroke" fill="#fff" pointer-events="none">'+esc(name)+'</text>';
  }
  const defs=()=>used.size?"<defs>"+[...used.values()].map(item=>item.svg).join("")+"</defs>":"";
  return {draw,label,defs};
}
for(const [id,name] of new Map(artProfiles.map(a=>[a.army,a.faction])))$("art-army").add(new Option(name,id));
let artTarget=null;
function artGallery(){
  const target=artTarget&&board.pieces.find(p=>p.id===artTarget);
  if(artTarget&&!target)return $("art-gallery").close();
  $("art-alt").checked=artSet==="alt";
  const cards=artProfiles.filter(art=>art.army===$("art-army").value&&
    (!target||!!target.character===(art.shape==="round")));
  $("art-apply").hidden=!!target;
  $("art-count").textContent=target?(locale==="pt"?"Escolha a ilustração de "+pieceLabel(target)+". As medidas e as regras mantêm-se.":english?"Choose artwork for "+pieceLabel(target)+". Dimensions and rules stay the same.":"Elige el dibujo para "+target.label+". Se conservarán sus medidas y sus reglas."):
    cards.length+(english?" profiles · Top-down view · Facing up":tr(" perfiles · Vista cenital · Frente hacia arriba"));
  $("art-hint").hidden=!!target;
  $("art-cards").replaceChildren(...cards.map(art=>{
    const button=document.createElement("button");
    button.title=target?(english?"Use ":tr("Usar "))+artName(art):(english?"Download ":tr("Descargar "))+artName(art)+" SVG";
    if(target)button.setAttribute("aria-pressed",modelOf(target)===art);
    button.innerHTML='<span class="art-sample '+art.shape+'">'+miniatures.file(art)+'</span><strong>'+
      esc(artName(art))+'</strong><small>'+(art.shape==="round"?"Ø 2,5":art.shape==="wide"?"4 × 2":art.shape==="large"?"4 × 6":"2 × 4")+' cm</small>';
    button.onclick=()=>{
      if(target){
        const unit=board.pieces.find(p=>p.id===target.id);
        $("art-gallery").close();
        if(unit?.kind!=="unit"||!!unit.character!==(art.shape==="round"))return notify("La pieza ha cambiado.");
        setLook("model:"+unit.id,art.id);
        if(pieceStyle(unit)==="classic")setLook("unit:"+unit.id,"art");
        saveLooks();renderBoard(false);return;
      }
      const link=document.createElement("a");
      link.download=art.id.replace("/","-")+".svg";
      link.href=URL.createObjectURL(new Blob([miniatures.file(art)],{type:"image/svg+xml"}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    return button;
  }));
}
$("art-army").onchange=artGallery;
$("art-alt").onchange=e=>{
  artSet=e.target.checked?"alt":"main";store.set("wm-art-set",artSet);
  renderBoard(false);
};
function openArt(target=null){
  artTarget=target?.id||null;
  const faction=(target&&modelOf(target)?.army)||selPiece()?.army||rules.army(current)?.slug;
  $("art-army").value=artProfiles.some(a=>a.army===faction)?faction:"empire";
  artGallery();$("art-gallery").showModal();$("art-gallery").scrollTop=0;
}
$("art-open").onclick=()=>openArt();
$("piece-art").onclick=()=>openArt(selPiece());
$("art-apply").onclick=()=>{
  artMode.value="art";artMode.onchange();$("art-gallery").close();
};
