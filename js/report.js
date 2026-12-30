"use strict";

// El diario pertenece al navegador. No se envía en el protocolo ni en el JSON de partida.
journal=(()=>{
  const key="wm-report";
  let log=store.get(key,null),previous=null,rebase=null;
  if(!Array.isArray(log?.entries)||!Array.isArray(log?.scores))log=null;
  // Un informe conserva el idioma con el que empezó, aunque se reanude en otra vista.
  const inEnglish=()=>log?.lang==="en";
  const word=key=>translate(key,inEnglish());
  const reportSide=s=>word(battle.names[s]||"Neutral");
  const when=()=>new Date().toLocaleString(inEnglish()?"en-GB":"es-ES");
  const stage=t=>word("Ronda ")+t.round+" · "+reportSide(t.active)+" · "+word(battle.phaseName(t));
  const label=p=>reportSide(p.side)+" · "+pieceLabel(p,inEnglish())+(p.copy?" #"+p.copy:"");
  const coords=p=>"("+p.x.toFixed(1)+", "+p.y.toFixed(1)+") cm";
  function scores(b){
    const verdict=battle.victory(b);
    const lines=battle.sides.map(side=>{
      const s=battle.score(b,side);
      const points=verdict?.points[side]??(battle.score(b,opponent(side)).conceded+battle.objectives(b,side)+(b.bonus?.[side]||0));
      return reportSide(side)+" · "+points+word(" PV · Ruptura ")+s.lost+" / "+(s.threshold||"–")+
        (s.general?word(" · General caído"):s.withdraw?word(" · Umbral alcanzado"):"");
    });
    if(!verdict&&battle.manualSiege(b))lines.push(word("Asedio · Resolved la victoria según el escenario."));
    if(verdict?.concede)lines.push(word("Rendición")+" · "+reportSide(verdict.concede));
    if(verdict)lines.push(verdict.winner?(inEnglish()?"Victory · ":"Victoria · ")+reportSide(verdict.winner):inEnglish()?"Draw":"Empate");
    return lines;
  }
  function roster(b){
    return battle.sides.map(side=>{
      const all=[...battle.troops(b,side),...(b.reserves||[]).filter(p=>battle.allied(p.side,side)),...b.fallen.filter(p=>battle.allied(p.side,side))];
      const armies=[...new Set(all.map(p=>word(profileOf(p).army?.nombre)).filter(Boolean))];
      return reportSide(side)+" · "+(armies.join(", ")||word("Sin facción"))+" · "+all.length+word(" fichas · ")+
        all.reduce((n,p)=>n+battle.cost(p),0)+" pts";
    });
  }
  function controls(){
    $("report-on").checked=!!previous;
    $("report-view").disabled=$("report-export").disabled=!log;
    $("report-status").textContent=log?tr(previous?"Grabando":"En pausa")+" · "+log.entries.length+
      (english?" entries · ":" entradas · ")+log.name:tr("El registro se guarda en este navegador.");
  }
  function write(){
    written=log.updated;
    if(!store.set(key,log)){
      previous=null;
      notify("Registro en pausa por falta de espacio. Descarga el informe para conservarlo.");
    }
    controls();
  }
  // Otra pestaña puede haber añadido entradas al mismo informe. El evento storage solo llega
  // de otras pestañas: hasta entonces no hace falta releer ni comparar el informe guardado.
  let foreign=false,count=0,written=null;
  const tab=Math.random().toString(36).slice(2,8);
  const entryKey=e=>e.id??JSON.stringify(e);
  addEventListener("storage",e=>{if(e.key===key||e.key===null)foreign=true});
  function merge(){
    const saved=store.get(key,null);
    // Si otra pestaña empezó un informe nuevo, esta lo continúa en lugar de sustituirlo.
    if(Number.isFinite(saved?.id)&&saved.id>(log.id||0)&&Array.isArray(saved.entries)&&Array.isArray(saved.scores))
      log={...saved,entries:saved.entries.slice()};
    else if(log.started&&saved?.started===log.started&&Array.isArray(saved.entries)){
      const known=new Set(saved.entries.map(entryKey));
      log.entries=[...saved.entries,...log.entries.filter(e=>!known.has(entryKey(e)))];
    }
  }
  function append(b,events){
    // El evento storage llega con retraso: también se une si el informe guardado no es el último
    // que escribió esta pestaña.
    if(foreign||store.get(key,null)?.updated!==written){merge();foreign=false}
    log.name=b.nombre||scenarioText(b.sceneName,"nombre",inEnglish())||word("Batalla");
    log.scores=scores(b);
    log.roster=roster(b);
    log.scene=[scenarioText(b.sceneName,"nombre",inEnglish()),b.w+" × "+b.h+" cm"].filter(Boolean).join(" · ");
    log.entries.push({id:tab+"-"+(++count),time:when(),stage:stage(b.turn),events});
    log.updated=Date.now();
    write();
  }
  function begin(fresh){
    if(fresh&&log&&!confirm(tr("¿Sustituir el informe actual? Descárgalo antes si quieres conservarlo.")))return;
    if(fresh||!log){
      log={lang:english?"en":"es",entries:[]};
      log.started=when();log.id=Date.now();
    }
    previous=structuredClone(board);
    log.recording=true;
    append(board,[log.entries.length?word("Registro reanudado"):word("Inicio del registro"),...roster(board),...scores(board)]);
  }
  function pause(){
    if(!previous)return;
    const last=previous;
    previous=rebase=null;
    log.recording=false;
    append(last,[word("Registro en pausa")]);
  }
  // La próxima mesa observada sustituye a la anterior sin compararlas, por ejemplo
  // al pasar de la mesa local a una sala. Así no se anotan diferencias que nadie ha jugado.
  // Tras recargar dentro de una sala, la grabación espera a la mesa de la sala.
  function restart(note){
    if(previous||log?.recording&&Date.now()-(log.updated||0)<12*3600000)rebase=note;
  }
  function observe(b){
    if(rebase){
      const note=rebase;
      rebase=null;previous=structuredClone(b);
      return append(b,[word(note)]);
    }
    if(!previous)return;
    const a=previous,events=[];
    const prior=new Map(a.pieces.map(p=>[p.id,p]));
    const pieces=new Map(b.pieces.map(p=>[p.id,p]));
    const fallen=new Set(b.fallen.map(p=>p.id));
    const restored=new Set(a.fallen.map(p=>p.id));
    if(stage(a.turn)!==stage(b.turn))events.push(word("Comienza ")+stage(b.turn));
    if(a.sceneName!==b.sceneName||a.w!==b.w||a.h!==b.h)events.push((scenarioText(b.sceneName,"nombre",inEnglish())||word("Mesa"))+" · "+b.w+" × "+b.h+" cm");
    // Tras una reconexión pueden llegar varias tiradas juntas. Se anotan todas, de la más antigua a la última.
    const known=a.rolls[0]&&JSON.stringify(a.rolls[0]);
    const seen=b.rolls.findIndex(d=>JSON.stringify(d)===known);
    for(const d of b.rolls.slice(0,seen<0?b.rolls.length:seen).reverse())
      events.push((d.order?word("Mando"):word("Dados"))+" ["+d.dados.join(", ")+"] · "+describeRoll(d,inEnglish())+(d.spell?" · "+d.spell.from+" → "+d.spell.to:d.note?" · "+orderNote(d,inEnglish()):""));
    if(b.notes?.length>(a.notes?.length||0))events.push(word("Nota · ")+b.notes.at(-1).text);
    for(const p of b.pieces){
      if(p.kind!=="unit"&&p.token!=="Objetivo")continue;
      const before=prior.get(p.id),name=label(p);
      if(!before){
        events.push(name+(restored.has(p.id)?word(" vuelve a la mesa"):word(" entra en la mesa"))+" · "+coords(p));
        continue;
      }
      const changes=[];
      const dist=geometry.distance(before,p);
      if(p.maneuver&&before.maneuver!==p.maneuver)changes.push(p.maneuver==="evade"?word("Evasión"):p.maneuver==="initiative"?word("Carga por iniciativa"):word("Carga"));
      if(dist>.001)changes.push(word("Movimiento ")+dist.toFixed(1)+" cm · "+coords(before)+" → "+coords(p));
      if(before.rot!==p.rot)changes.push(word("Giro a ")+p.rot+"°");
      if(before.brigade!==p.brigade)changes.push(p.brigade?word("Se une a una brigada"):word("Sale de la brigada"));
      if(before.formation!==p.formation||JSON.stringify(before.layout)!==JSON.stringify(p.layout)||
        JSON.stringify(before.poses)!==JSON.stringify(p.poses))changes.push(word(p.formation==="posed"?"Envolvente":"Reforma"));
      if((before.stands||3)!==(p.stands||3))changes.push((before.stands||3)+" → "+p.stands+word(" peanas"));
      if(before.hits!==p.hits)changes.push(p.hits+word(" impactos"));
      if(before.status!==p.status)changes.push(word(p.status)||word("Estado retirado"));
      if(before.side!==p.side)changes.push(word("Cambio de bando"));
      if(before.reward!==p.reward)changes.push(p.reward+word(" PV"));
      if(changes.length)events.push(name+" · "+changes.join(" · "));
    }
    for(const p of a.pieces){
      if(p.kind==="unit"&&!pieces.has(p.id))events.push(label(p)+(fallen.has(p.id)?word(" · Baja"):word(" · Retirada de la mesa")));
    }
    const now=scores(b);
    if(now.length!==log.scores.length||now.some((line,i)=>line!==log.scores[i]))events.push(...now);
    if(!events.length&&(log.name!==(b.nombre||scenarioText(b.sceneName,"nombre",inEnglish())||word("Batalla"))||roster(b).some((line,i)=>line!==log.roster[i])))
      events.push(word("Actualización de la mesa"));
    previous=structuredClone(b);
    if(events.length)append(b,events);
  }
  function markup(){
    const lines=list=>list.map(t=>"<p>"+esc(t)+"</p>").join("");
    let head="";
    return "<h2>"+esc(log.name)+"</h2><small>"+esc(log.started)+" · "+esc(log.scene)+"</small>"+
      lines(log.roster)+"<h3>"+word("Último marcador registrado")+"</h3>"+lines(log.scores)+
      log.entries.map(entry=>{
        const title=entry.stage!==head?"<h3>"+esc(entry.stage)+"</h3>":"";
        head=entry.stage;
        return title+"<small>"+esc(entry.time)+"</small><ol>"+entry.events.map(e=>"<li>"+esc(e)+"</li>").join("")+"</ol>";
      }).join("");
  }
  function download(){
    if(!log)return;
    const html='<!doctype html><html lang="'+(inEnglish()?"en":"es")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>'+word("Informe de batalla")+' · '+esc(log.name)+'</title><style>body{max-width:760px;margin:2em auto;padding:0 20px;font:16px/1.5 system-ui;color:#222b32;overflow-wrap:anywhere}h1,h2,h3{font-family:Georgia,serif}h3{color:#75451f;border-top:1px solid #c9ab7f;padding-top:1em;break-after:avoid}small{color:#566470}ol{margin-top:.25em}li{break-inside:avoid}</style>'+
      '<h1>Warmaster · '+word("Informe de batalla")+'</h1>'+markup()+'</html>';
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
    link.download=word("Informe - ")+log.name+".html";
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $("report-on").onchange=e=>e.target.checked?begin(false):pause();
  $("report-new").onclick=()=>begin(true);
  $("report-download").onclick=$("report-export").onclick=download;
  $("report-view").onclick=()=>{
    $("report-content").innerHTML=markup();
    $("report-dialog").showModal();$("report-dialog").scrollTop=0;
  };
  // Una grabación activa continúa tras recargar, cuando ya se han cargado los escenarios.
  // Solo se reanuda una grabación reciente. Una partida de otro día queda en pausa.
  function resume(){
    if(previous||rebase||!log?.recording||!(Date.now()-(log.updated||0)<12*3600000))return;
    previous=structuredClone(board);
    append(board,[word("Registro reanudado tras recargar")]);
  }
  document.addEventListener("DOMContentLoaded",()=>{if(!online?.resuming)resume()});
  controls();
  return {observe,pause,restart,resume,controls};
})();
