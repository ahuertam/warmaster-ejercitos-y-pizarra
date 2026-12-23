"use strict";

// Los índices del tablero de edición representan casillas del tamaño de una peana.
// La unidad mantiene un único identificador, coste, historial y conjunto de impactos.
function regularize(p) {
  if(p.formation==="custom"||p.formation==="single")p.formation="line";
  delete p.layout;
}
function formationSvg(p,fill,illustrated=false) {
  const tiles=geometry.stands({...p,x:0,y:0,rot:0}).map(({x,y,w,h,i})=>
    '<g transform="translate('+x+' '+y+')">'+shapeSvg(p,w,h,fill)+standMarks(p,w,h)+
    (illustrated?"":'<text text-anchor="middle" fill="white" font-size="1.45" y=".5">'+(i+1)+'</text>')+'</g>');
  return tiles.join("");
}
function movementSvg(before,after,over=null) {
  const color=over===null?"#fff4c4":over?"#ff504b":"#50f498";
  const paths=before.character?[{from:before,to:after}]:geometry.travel(before,after);
  return paths.map(({from,to})=>
    '<polygon points="'+geometry.contour(from).map(point).join(" ")+'" fill="'+color+'" fill-opacity=".08" stroke="'+color+'" stroke-width=".23" stroke-dasharray=".5 .4"/>'+
    line(from,to,color,.34)+'<circle cx="'+from.x+'" cy="'+from.y+'" r=".32" fill="'+color+'"/>').join("");
}
let reform;
function cells(p) {
  if(p.layout)return [...p.layout];
  return Array.from({length:p.stands||3},(_,i)=>p.formation==="column"?1+4*i:4+i);
}
function showReform(){
  const {p,next,selected}=reform;
  const slots=cells(next);
  const valid=geometry.validLayout(slots,p.stands||3);
  $("reform-save").disabled=!valid;
  $("stand-grid").replaceChildren(...Array.from({length:16},(_,i)=>{
    const b=document.createElement("button"),n=slots.indexOf(i);
    b.textContent=n<0?"":String(n+1);b.classList.toggle("active",n===selected);
    b.setAttribute("aria-label",n<0?tr("Colocar en casilla ")+(i+1):tr("Peana ")+(n+1));
    b.setAttribute("aria-pressed",n===selected);
    b.onclick=()=>{
      if(n>=0)reform.selected=n;
      else{
        slots[selected]=i;
        next.formation="custom";next.layout=slots;
      }
      showReform();
    };
    return b;
  }));
  next.x=p.x;next.y=p.y;
  geometry.constrain(next,board);
  const paths=geometry.travel(p,next);
  const map=$("stand-preview");
  const corners=[...geometry.corners(p),...geometry.corners(next)];
  const xs=corners.map(v=>v.x),ys=corners.map(v=>v.y);
  const x=Math.min(...xs)-2,y=Math.min(...ys)-2;
  map.setAttribute("viewBox",[x,y,Math.max(...xs)-x+2,Math.max(...ys)-y+2].join(" "));
  map.innerHTML=movementSvg(p,next)+paths.map(({to},i)=>polygon(geometry.corners(to),"#79b9de")+
    '<text font-size="1.25" fill="white" text-anchor="middle" stroke="#1b2f3c" stroke-width=".25" paint-order="stroke" x="'+to.x+'" y="'+(to.y+.5)+'">'+(i+1)+'</text>').join("");
  $("reform-travel").textContent=valid?tr("Recorrido por peana · ")+paths.map(({cm:d},i)=>(i+1)+" → "+cm(d)).join(" · "):
    tr("Une todas las peanas por los lados para aplicar la formación.");
}
function openReform(){
  const p=selPiece();
  reform={p,next:structuredClone(p),selected:0};
  showReform();$("reform-dialog").showModal();
}
$("reform-open").onclick=openReform;
for(const mode of ["line","column"]){
  $("reform-"+mode).onclick=()=>{
    regularize(reform.next);reform.next.formation=mode;showReform();
  };
}
$("reform-save").onclick=()=>{
  const {p,next}=reform;
  if(!geometry.validLayout(cells(next),p.stands||3))return;
  regularize(p);Object.assign(p,next);
  moves.forget([p]);
  $("reform-dialog").close();renderBoard();
};
$("reform-dialog").onclose=()=>{reform=null};
