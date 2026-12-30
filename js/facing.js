"use strict";

// La vista previa se dibuja solo en el SVG local. Confirmar usa el mismo giro
// que los botones de Pieza, con una única entrada de movimiento para el grupo.
const facing=(()=>{
  const dialog=$("facing-dialog"),ring=$("facing-ring"),apply=$("facing-ok");
  let previous,source,angle,pointer;
  const norm=a=>((a%360)+360)%360;
  const screen=a=>norm(a+(flipped()?180:0));
  const eligible=p=>p?.kind==="unit"&&p===selPiece()&&tool==="move"&&!soloUI.busy()&&
    (!online?.active||p.side===online.side)&&!hud?.picking();
  function position(){
    const anchor=$("board").querySelector(".piece.selected")?.getBoundingClientRect();
    const w=dialog.offsetWidth,h=dialog.offsetHeight;
    const x=anchor?anchor.left+anchor.width/2:innerWidth/2;
    const y=anchor?anchor.top+anchor.height/2:innerHeight/2;
    const pad=Math.min(innerWidth/2-w-12,(anchor?.width||0)/2+30);
    const left=innerWidth>=w*2+32?(x<innerWidth/2?x+pad:x-w-pad):(innerWidth-w)/2;
    const top=innerWidth>=w*2+32?y-h/2:(y<innerHeight/2?innerHeight-h-8:8);
    dialog.style.left=Math.max(6,Math.min(innerWidth-w-6,left))+"px";
    dialog.style.top=Math.max(6,Math.min(innerHeight-h-6,top))+"px";
  }
  function preview(next){
    if(!eligible(source))return dialog.close();
    angle=norm(next);
    const plan=rotationPlan(source,angle);
    $("facing-needle").setAttribute("transform","rotate("+screen(angle)+")");
    $("facing-value").textContent=Math.round(angle)%360+"°";
    ring.setAttribute("aria-valuenow",angle);
    ring.setAttribute("aria-valuetext",angle+"°");
    apply.disabled=!plan||angle===norm(source.rot);
    let farthest=0,over=false;
    for(const [i,{p}] of (plan?.entries||captureGroup(source)).entries()){
      const q=plan?.copies[i]||p;
      const el=$("board").querySelector('.piece[data-id="'+CSS.escape(q.id)+'"]');
      el?.setAttribute("transform","translate("+q.x+" "+q.y+") rotate("+q.rot+")");
      if(!p.character){
        const d=Math.max(0,...geometry.stride(p,q).map(s=>s.cm));
        farthest=Math.max(farthest,d);
        over||=d+(p.spent||0)>battle.paces(p,board.turn,board).move+1e-6;
      }
    }
    const turn=norm(angle-source.rot+180)-180;
    const label=(turn<0?"↶ ":"↷ ")+Math.abs(+turn.toFixed(1))+"°";
    const text=$("facing-distance");
    text.textContent=!plan?tr("La brigada no cabe con ese giro."):label+(source.character?"":" · "+cm(farthest))+
      (over?" · "+tr("Supera el paso ordinario"):"");
    text.classList.toggle("warn",over||!plan);
  }
  function open(p){
    if(!eligible(p)||dialog.open||drag||pan)return;
    previous=pointer=null;source=p;
    $("facing-title").textContent=(p.brigade?tr("Brigada")+" · ":"")+pieceLabel(p);
    $("facing-origin").setAttribute("transform","rotate("+screen(p.rot)+")");
    dialog.showModal();
    preview(norm(p.rot));position();ring.focus({preventScroll:true});
  }
  function tap(p,ev){
    const now=performance.now();
    const twice=previous?.p===p&&previous.type===ev.pointerType&&now-previous.time<420&&
      Math.hypot(previous.x-ev.clientX,previous.y-ev.clientY)<22;
    previous=null;
    if(!eligible(p))return;
    if(twice)open(p);
    else previous={p,type:ev.pointerType,time:now,x:ev.clientX,y:ev.clientY};
  }
  function aimAt(ev){
    const rect=ring.getBoundingClientRect();
    const x=ev.clientX-rect.left-rect.width/2,y=ev.clientY-rect.top-rect.height/2;
    if(Math.hypot(x,y)<rect.width*.12)return;
    const degrees=norm(Math.round(Math.atan2(x,-y)*180/Math.PI));
    const snap=Math.round(degrees/45)*45;
    preview(screen(Math.abs(degrees-snap)<=3?snap:degrees));
  }
  ring.onpointerdown=ev=>{
    if(!ev.isPrimary||ev.button!==0)return;
    ev.preventDefault();pointer=ev.pointerId;ring.setPointerCapture(pointer);aimAt(ev);
  };
  ring.onpointermove=ev=>{if(pointer===ev.pointerId)aimAt(ev)};
  ring.onlostpointercapture=ring.onpointercancel=ring.onpointerup=()=>{pointer=null};
  ring.onkeydown=ev=>{
    const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[ev.key];
    if(d){ev.preventDefault();preview(Math.round(angle)+d*(ev.shiftKey?15:1))}
    if(ev.key==="Enter"){ev.preventDefault();apply.click()}
  };
  $("facing-less").onclick=()=>preview(Math.round(angle)-1);
  $("facing-more").onclick=()=>preview(Math.round(angle)+1);
  apply.onclick=()=>{
    const p=source;
    if(!eligible(p))return dialog.close();
    source=null;dialog.close();turnPiece(p,angle);
  };
  function cancel(){
    source=null;dialog.close();renderBoard(false);
  }
  $("facing-cancel").onclick=cancel;
  dialog.oncancel=e=>{e.preventDefault();cancel()};
  dialog.addEventListener("close",()=>{
    if(!source||dialog.open)return;
    source=null;renderBoard(false);
  });
  // Un arrastre, una pinza o una acción fuera del tablero interrumpen la pareja de toques.
  document.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||!$("board").contains(e.target)||e.button!==0)previous=null;
  },true);
  document.addEventListener("pointercancel",()=>{previous=null},true);
  $("board").addEventListener("pointerup",()=>{if(!drag||drag.intent)previous=null},true);
  window.addEventListener("resize",()=>{if(dialog.open)position()});
  $("piece-wheel").onclick=$("hud-wheel").onclick=()=>open(selPiece());
  return {tap,refresh(){
    if(!dialog.open)return;
    if(!eligible(source))dialog.close();
    else preview(angle);
  }};
})();
