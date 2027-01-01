"use strict";

// El ajuste queda en este navegador. La mesa solo conserva hechos de la partida.
const tableText=(es,en,pt)=>locale==="pt"?pt:english?en:es;
coach=(()=>{
  const t=tableText,toggle=$("coach-toggle");
  const enabled=()=>toggle.checked&&!online?.secret;
  toggle.checked=store.get("wm-coach",false)===true;
  toggle.onchange=()=>{
    store.set("wm-coach",toggle.checked);
    focusPath=null;
    renderBoard(false);
    if($("score-dialog").open)renderScore();
  };
  function translate(){
    $("coach-name").textContent=t("Asistente de partida","Game assistant","Assistente de jogo");
    $("coach-help").textContent=t("Opcional en este dispositivo. Avisa de tiradas pendientes y explica recorridos y decisiones de Solo. Siempre puedes mover a mano.",
      "Optional on this device. Review pending rolls, paths and Solo decisions. You can always move manually.",
      "Opcional neste dispositivo. Revê lançamentos pendentes, percursos e decisões do modo Solo. Podes sempre mover à mão.");
  }
  function groups(){
    if(!enabled())return [];
    const byId=new Map(board.pieces.map(p=>[p.id,p])),targets=new Map();
    for(const row of board.turn.fire||[]){
      if(row.phase!==board.turn.phase||row.closed||!row.hits)continue;
      if(!targets.has(row.target))targets.set(row.target,[]);
      targets.get(row.target).push(row);
    }
    const result=[];
    for(const [id,rows] of targets){
      const target=byId.get(id),saves=rows.filter(r=>r.pending);
      const drive=target&&!saves.length&&drivePlan(null,target);
      if(saves.length||drive?.count||!target)result.push({id,target,saves,drive,byId});
    }
    return result;
  }
  const heading=n=>t("Pendientes","Pending","Pendentes")+" · "+n;
  const count=()=>groups().reduce((n,g)=>n+Math.max(1,g.saves.length),0);
  function badge(){
    const n=count(),btn=$("score-open");
    if(n)btn.dataset.todo=String(n>99?"99+":n);else delete btn.dataset.todo;
    btn.setAttribute("aria-label",tr("Partida")+(n?" · "+heading(n):""));
  }
  function beforeChange(){
    const n=count();
    return !n||confirm(heading(n)+"\n"+t("Puedes revisarlos en Partida. ¿Continuar sin resolverlos?",
      "You can review them in Game. Continue without resolving them?",
      "Podes revê-los em Partida. Continuar sem os resolver?"));
  }
  function button(parent,label,fn){
    const b=document.createElement("button");
    b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);
    return b;
  }
  function settle(id,label){
    const text=t("Resuelto en mesa","Resolved on the table","Resolvido na mesa")+" · "+label;
    if(!confirm(text+"\n"+t("¿Cerrar todas las tiradas de este blanco en esta fase?","Close all rolls for this target in this phase?","Fechar todos os lançamentos deste alvo nesta fase?")))return;
    const data={unit:id,text:text.slice(0,240)};
    if(online?.active)return online.send({type:"settle",...data});
    if(dispatch("settle",data)){renderBoard();renderScore()}
  }
  function panel(){
    const el=$("coach-panel"),items=groups();
    el.replaceChildren();el.hidden=!items.length;
    if(el.hidden)return;
    const h=document.createElement("h3");h.textContent=heading(count());el.append(h);
    if(online?.active&&!online.assistant){
      el.append(t("Servidor anterior. Usa las acciones habituales.","Older server. Use the usual actions.","Servidor antigo. Usa as ações habituais."));return;
    }
    for(const {id,target,saves,drive,byId} of items){
      const block=document.createElement("article");
      const label=target?sideName(target.side)+" · "+pieceLabel(target):t("Blanco retirado","Removed target","Alvo retirado");
      const title=document.createElement("strong");title.textContent=label;block.append(title);
      if(target)button(block,tr("Localizar"),()=>{$("score-dialog").close();setZoom(Math.max(zoom,2),target);centerPiece(target)});
      for(const row of saves){
        const source=byId.get(row.source),line=document.createElement("div");
        const previous=assists.legacyShot(board,row);
        const threshold=row.armour||previous?.shot.armour;
        line.append((source?pieceLabel(source):tr("Disparo"))+" · "+row.hits+"D6 · "+(threshold?threshold+"+":t("Revisar en mesa","Review manually","Rever na mesa")));
        if(threshold&&target&&source&&(!online?.active||[source.side,target.side].includes(online.side))){
          button(line,tr("Tirar armadura"),()=>{
            if(!assists.pendingShot(board,row))return renderScore();
            $("score-dialog").close();
            shoot(row.hits,threshold,previous?{...previous.shot,save:true}:{source:source.id,target:id,salvo:row.salvo,save:true,armour:threshold,
              from:source.label,to:target.label,range:row.range??1,distance:row.distance??Math.min(500,geometry.separation(source,target)),
              ...(row.spell?{spell:row.spell}:{})});
            renderBoard(false);
          }).className="primary";
        }
        block.append(line);
      }
      if(drive?.count&&(!online?.active||!battle.allied(online.side,target.side))){
        button(block,tr("Retroceso")+" · "+drive.count+"D6",()=>{
          const plan=drivePlan(null,target);
          if(!plan?.count)return renderScore();
          $("score-dialog").close();rollDrive(target,plan);
        }).className="primary";
      }
      if(!online?.active||target?.side===online.side||battle.team(online.side)===board.turn.active)
        button(block,t("Resuelto en mesa","Resolved manually","Resolvido na mesa"),()=>settle(id,label)).className="quiet";
      el.append(block);
    }
  }
  let focusPath=null;
  function paths(plan){
    const box=$("coach-paths");box.replaceChildren();box.hidden=!enabled()||!plan?.paths.length;
    if(box.hidden)return;
    if(plan.reason)box.append(plan.reason+" · ");
    box.append(t("Recorrido y margen por peana","Stand paths and remaining distance","Percurso e margem por base"));
    for(const [unit,paths,limit] of [[attacker,plan.paths,pace()],...(plan.support?[[plan.support.unit,plan.support.paths,battle.paces(plan.support.unit,board.turn,board).move]]:[])]){
      const list=document.createElement("div");
      list.append(pieceLabel(unit)+" · "+cm(limit));
      for(const p of paths){
        const left=limit-p.cm;
        const b=button(list,"#"+(p.from.i+1)+" · "+cm(p.cm)+" · "+(left<-.00001?"−":"+")+cm(Math.abs(left)),()=>{
          focusPath={unit:unit.id,enemy:enemy.id,index:p.from.i};
          $("maneuver-dialog").close();renderBoard(false);
        });
        const obstacle=plan.reason&&mode()!=="evade"&&geometry.pathObstacle(board,unit,unit===attacker?enemy:attacker,p);
        if(obstacle)b.append(" · "+pieceLabel(obstacle));
        if(left<-.00001||obstacle)b.classList.add("warn");
      }
      box.append(list);
    }
  }
  function highlight(plan){
    if(!enabled()||!focusPath||focusPath.enemy!==enemy?.id)return "";
    const paths=focusPath.unit===attacker?.id?plan.paths:focusPath.unit===plan.support?.unit.id?plan.support.paths:[];
    const p=paths.find(p=>p.from.i===focusPath.index);
    if(!p)return "";
    const color="#fff569";
    return polygon(geometry.corners(p.from),color)+polygon(geometry.corners(p.to),color)+
      (p.via?line(p.from,p.via,color,.65)+line(p.via,p.to,color,.65):line(p.from,p.to,color,.65));
  }
  translate();badge();
  return {enabled,panel,badge,paths,highlight,beforeChange,translate,resetPath(){focusPath=null}};
})();
