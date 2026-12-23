"use strict";

// El diario pertenece al navegador. No se envía en el protocolo ni en el JSON de partida.
journal=(()=>{
  const key="wm-report";
  let log=store.get(key,null),previous=null;
  if(!Array.isArray(log?.entries)||!Array.isArray(log?.scores))log=null;
  const when=()=>new Date().toLocaleString("es-ES");
  const stage=t=>"Ronda "+t.round+" · "+sideName(t.active)+" · "+battle.phases[t.phase];
  const label=p=>sideName(p.side)+" · "+p.label+(p.copy?" #"+p.copy:"");
  const coords=p=>"("+p.x.toFixed(1)+", "+p.y.toFixed(1)+") cm";
  function scores(b){
    return battle.sides.map(side=>{
      const s=battle.score(b,side);
      const points=battle.score(b,opponent(side)).conceded+battle.objectives(b,side)+(b.bonus?.[side]||0);
      return sideName(side)+" · "+points+" PV · Ruptura "+s.lost+" / "+(s.threshold||"–")+
        (s.general?" · General caído":s.withdraw?" · Umbral alcanzado":"");
    });
  }
  function roster(b){
    return battle.sides.map(side=>{
      const all=[...battle.troops(b,side),...b.fallen.filter(p=>p.side===side)];
      const armies=[...new Set(all.map(p=>profileOf(p).army?.nombre).filter(Boolean))];
      return sideName(side)+" · "+(armies.join(", ")||"Sin facción")+" · "+all.length+" fichas · "+
        all.reduce((n,p)=>n+battle.cost(p),0)+" pts";
    });
  }
  function controls(){
    $("report-on").checked=!!previous;
    $("report-view").disabled=$("report-export").disabled=!log;
    $("report-status").textContent=log?(previous?"Grabando":"En pausa")+" · "+log.entries.length+
      " entradas · "+log.name:"El registro se guarda en este navegador.";
  }
  function write(){
    if(!store.set(key,log)){
      previous=null;
      notify("Registro en pausa por falta de espacio. Descarga el informe para conservarlo.");
    }
    controls();
  }
  function append(b,events){
    log.name=b.nombre||b.sceneName||"Batalla";
    log.scores=scores(b);
    log.roster=roster(b);
    log.scene=[b.sceneName,b.w+" × "+b.h+" cm"].filter(Boolean).join(" · ");
    log.entries.push({time:when(),stage:stage(b.turn),events});
    write();
  }
  function begin(fresh){
    if(fresh&&log&&!confirm("¿Sustituir el informe actual? Descárgalo antes si quieres conservarlo."))return;
    if(fresh||!log)log={started:when(),entries:[]};
    previous=structuredClone(board);
    append(board,[log.entries.length?"Registro reanudado":"Inicio del registro",...roster(board),...scores(board)]);
  }
  function pause(){
    if(!previous)return;
    const last=previous;
    previous=null;
    append(last,["Registro en pausa"]);
  }
  function observe(b){
    if(!previous)return;
    const a=previous,events=[];
    const prior=new Map(a.pieces.map(p=>[p.id,p]));
    const pieces=new Map(b.pieces.map(p=>[p.id,p]));
    const fallen=new Set(b.fallen.map(p=>p.id));
    const restored=new Set(a.fallen.map(p=>p.id));
    if(stage(a.turn)!==stage(b.turn))events.push("Comienza "+stage(b.turn));
    if(a.sceneName!==b.sceneName||a.w!==b.w||a.h!==b.h)events.push((b.sceneName||"Mesa")+" · "+b.w+" × "+b.h+" cm");
    if(b.rolls.length&&(b.rolls.length!==a.rolls.length||JSON.stringify(b.rolls[0])!==JSON.stringify(a.rolls[0]))){
      const d=b.rolls[0];
      events.push((d.order?"Mando":"Dados")+" ["+d.dados.join(", ")+"] · "+describeRoll(d)+(d.note?" · "+d.note:""));
    }
    if(b.notes?.length>(a.notes?.length||0))events.push("Nota · "+b.notes.at(-1).text);
    for(const p of b.pieces){
      if(p.kind!=="unit"&&p.token!=="Objetivo")continue;
      const before=prior.get(p.id),name=label(p);
      if(!before){
        events.push(name+(restored.has(p.id)?" vuelve a la mesa":" entra en la mesa")+" · "+coords(p));
        continue;
      }
      const changes=[];
      const dist=geometry.distance(before,p);
      if(p.maneuver&&before.maneuver!==p.maneuver)changes.push(p.maneuver==="evade"?"Evasión":p.maneuver==="initiative"?"Carga por iniciativa":"Carga");
      if(dist>.001)changes.push("Movimiento "+dist.toFixed(1)+" cm · "+coords(before)+" → "+coords(p));
      if(before.rot!==p.rot)changes.push("Giro a "+p.rot+"°");
      if(before.brigade!==p.brigade)changes.push(p.brigade?"Se une a una brigada":"Sale de la brigada");
      if(before.formation!==p.formation||JSON.stringify(before.layout)!==JSON.stringify(p.layout))changes.push("Reforma");
      if((before.stands||3)!==(p.stands||3))changes.push((before.stands||3)+" → "+p.stands+" peanas");
      if(before.hits!==p.hits)changes.push(p.hits+" impactos");
      if(before.status!==p.status)changes.push(p.status||"Estado retirado");
      if(before.side!==p.side)changes.push("Cambio de bando");
      if(before.reward!==p.reward)changes.push(p.reward+" PV");
      if(changes.length)events.push(name+" · "+changes.join(" · "));
    }
    for(const p of a.pieces){
      if(p.kind==="unit"&&!pieces.has(p.id))events.push(label(p)+(fallen.has(p.id)?" · Baja":" · Retirada de la mesa"));
    }
    const now=scores(b);
    if(now.some((line,i)=>line!==log.scores[i]))events.push(...now);
    if(!events.length&&(log.name!==(b.nombre||b.sceneName||"Batalla")||roster(b).some((line,i)=>line!==log.roster[i])))
      events.push("Actualización de la mesa");
    previous=structuredClone(b);
    if(events.length)append(b,events);
  }
  function markup(){
    const lines=list=>list.map(t=>"<p>"+esc(t)+"</p>").join("");
    let head="";
    return "<h2>"+esc(log.name)+"</h2><small>"+esc(log.started)+" · "+esc(log.scene)+"</small>"+
      lines(log.roster)+"<h3>Último marcador registrado</h3>"+lines(log.scores)+
      log.entries.map(entry=>{
        const title=entry.stage!==head?"<h3>"+esc(entry.stage)+"</h3>":"";
        head=entry.stage;
        return title+"<small>"+esc(entry.time)+"</small><ol>"+entry.events.map(e=>"<li>"+esc(e)+"</li>").join("")+"</ol>";
      }).join("");
  }
  function download(){
    if(!log)return;
    const html='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>Informe de batalla · '+esc(log.name)+'</title><style>body{max-width:760px;margin:2em auto;padding:0 20px;font:16px/1.5 system-ui;color:#222b32;overflow-wrap:anywhere}h1,h2,h3{font-family:Georgia,serif}h3{color:#75451f;border-top:1px solid #c9ab7f;padding-top:1em;break-after:avoid}small{color:#566470}ol{margin-top:.25em}li{break-inside:avoid}</style>'+
      '<h1>Warmaster · Informe de batalla</h1>'+markup()+'</html>';
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
    link.download="Informe - "+log.name+".html";
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $("report-on").onchange=e=>e.target.checked?begin(false):pause();
  $("report-new").onclick=()=>begin(true);
  $("report-download").onclick=$("report-export").onclick=download;
  $("report-view").onclick=()=>{
    $("report-content").innerHTML=markup();
    $("report-dialog").showModal();$("report-dialog").scrollTop=0;
  };
  controls();
  return {observe,pause};
})();
