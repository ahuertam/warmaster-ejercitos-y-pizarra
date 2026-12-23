"use strict";

// Preferencia de cámara local. Solo el identificador de perfil viaja con la pieza.
const artProfiles=miniatures.catalog(DATA);
const artIndex=new Map(artProfiles.map(art=>[art.id,art]));
const legacyArt=new Map(artProfiles.map(art=>[art.army+"/"+art.name,art]));
const artMode=$("unit-style");
const artCache=new Map();
artMode.value=store.get("wm-unit-style","classic");
if(!artMode.value)artMode.value="classic";
artMode.onchange=()=>{
  store.set("wm-unit-style",artMode.value);
  renderBoard(false);
};
function unitIllustrations(){
  const used=new Map();
  function symbol(art){
    if(!used.has(art.id)){
      const id="mini-"+used.size;
      if(!artCache.has(art.id))artCache.set(art.id,miniatures.draw(art));
      used.set(art.id,{id,svg:'<symbol id="'+id+'" viewBox="0 0 '+art.w+' '+art.h+
        '" preserveAspectRatio="xMidYMid meet">'+artCache.get(art.id)+'</symbol>'});
    }
    return used.get(art.id).id;
  }
  function draw(p){
    if(artMode.value==="classic"||p.kind!=="unit")return "";
    const art=p.artId?artIndex.get(p.artId):p.army&&
      (legacyArt.get(p.army+"/"+p.label)||legacyArt.get("renown/"+p.label));
    if(!art||!!p.character!==(art.shape==="round"))return "";
    const support=p.gear?.find(item=>item.support);
    const extra=support&&!p.supportLost&&legacyArt.get(p.army+"/"+support.name);
    const cells=p.character?[{x:0,y:0,w:2.5,h:2.5}]:geometry.stands({...p,x:0,y:0,rot:0});
    return '<g class="miniatures" pointer-events="none">'+cells.map(({x,y,w,h},i)=>{
      const key=symbol(extra&&i===cells.length-1?extra:art);
      const inset=p.character?.11:.08;
      return '<use href="#'+key+'" x="'+(x-w/2+inset)+'" y="'+(y-h/2+inset)+
        '" width="'+(w-2*inset)+'" height="'+(h-2*inset)+'"/>';
    }).join("")+'</g>';
  }
  function label(p,h){
    if(artMode.value!=="named"&&p.id!==selected)return "";
    const flip=Math.cos(p.rot*Math.PI/180)<0;
    const spaced=flip?(p.status||p.hits):p.brigade;
    const dy=(flip?-1:1)*(h/2+(spaced?3.5:1.55));
    const name=p.label.length>20?p.label.slice(0,19)+"…":p.label;
    return '<text class="mini-name" text-anchor="middle" transform="translate(0 '+dy+') rotate('+
      (flip?180:0)+')" font-size="1.45" font-weight="650" stroke="#111923" stroke-width=".44" paint-order="stroke" fill="#fff" pointer-events="none">'+esc(name)+'</text>';
  }
  const defs=()=>used.size?"<defs>"+[...used.values()].map(item=>item.svg).join("")+"</defs>":"";
  return {draw,label,defs};
}
for(const [id,name] of new Map(artProfiles.map(a=>[a.army,a.faction])))$("art-army").add(new Option(name,id));
function artGallery(){
  const cards=artProfiles.filter(art=>art.army===$("art-army").value);
  $("art-count").textContent=cards.length+" perfiles · Vista cenital · Frente hacia arriba";
  $("art-cards").replaceChildren(...cards.map(art=>{
    const button=document.createElement("button");
    button.title="Descargar "+art.name+" en SVG";
    button.innerHTML='<span class="art-sample '+art.shape+'">'+miniatures.file(art)+'</span><strong>'+
      esc(art.name)+'</strong><small>'+(art.shape==="round"?"Ø 2,5":art.shape==="wide"?"4 × 2":"2 × 4")+' cm</small>';
    button.onclick=()=>{
      const link=document.createElement("a");
      link.download=art.id.replace("/","-")+".svg";
      link.href=URL.createObjectURL(new Blob([miniatures.file(art)],{type:"image/svg+xml"}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    return button;
  }));
}
$("art-army").onchange=artGallery;
$("art-open").onclick=()=>{
  $("art-army").value=selPiece()?.army||rules.army(current)?.slug||"empire";
  artGallery();$("art-gallery").showModal();$("art-gallery").scrollTop=0;
};
$("art-apply").onclick=()=>{
  artMode.value="art";artMode.onchange();$("art-gallery").close();
};
