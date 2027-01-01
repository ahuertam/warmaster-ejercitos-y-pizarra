"use strict";

// El diario pertenece al navegador. No se envía en el protocolo ni en el JSON de partida.
journal=(()=>{
  let key="wm-report",waiting=false,undoing=false,revision;
  let log=store.get(key,null),previous=null,rebase=null;
  if(!Array.isArray(log?.entries)||!Array.isArray(log?.scores))log=null;
  // Un informe conserva el idioma con el que empezó, aunque se reanude en otra vista.
  const reportLang=()=>["pt","en"].includes(log?.lang)?log.lang:"es";
  const word=key=>translate(key,reportLang());
  const reportSide=s=>word(battle.names[s]||"Neutral");
  const when=()=>new Date().toLocaleString(reportLang());
  const stage=t=>word("Ronda ")+t.round+" · "+reportSide(t.active)+" · "+word(battle.phaseName(t));
  const label=p=>reportSide(p.side)+" · "+pieceLabel(p,reportLang())+(p.copy?" #"+p.copy:"");
  const coords=p=>"("+p.x.toFixed(1)+", "+p.y.toFixed(1)+") cm";
  function scores(b,lang=reportLang()){
    const word=k=>translate(k,lang),reportSide=s=>word(battle.names[s]||"Neutral");
    const verdict=battle.victory(b);
    const lines=battle.sides.map(side=>{
      const s=battle.score(b,side);
      const points=verdict?.points[side]??(battle.score(b,opponent(side)).conceded+battle.objectives(b,side)+(b.bonus?.[side]||0));
      return reportSide(side)+" · "+points+word(" PV · Ruptura ")+s.lost+" / "+(s.threshold||"–")+
        (s.general?word(" · General caído"):s.captured?" · "+word("Objetivos"):s.withdraw?word(" · Umbral alcanzado"):"");
    });
    if(!verdict&&battle.manualSiege(b))lines.push(word("Asedio · Resolved la victoria según el escenario."));
    if(verdict?.concede)lines.push(word("Rendición")+" · "+reportSide(verdict.concede));
    if(verdict)lines.push(verdict.winner?(word("Victoria · "))+reportSide(verdict.winner):word("Empate"));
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
  const selectedMode=()=>$("atlas-mode").value;
  const album=()=>log?.atlas?key+"-"+log.id:null;
  const confirmed=()=>online?.active?online.confirmed():board;
  const currentRev=()=>online?.active?online.revision():undefined;
  function capture(reason,b=previous,before=null,meta={},note=""){
    if(!log?.atlas||!log.illustrated||!b||waiting||online?.secret)return;
    // Otra pestaña abierta en la mesa local no debe añadir imágenes a la sala activa.
    if(log.room&&!online?.active&&reason!=="end")return;
    const lang=reportLang(),w=k=>translate(k,lang);
    const labels={lang,scores:state=>scores(state,lang),
      name:p=>pieceLabel(p,lang)+(p.copy?" #"+p.copy:""),
      title:(t,mode)=>w("Ronda ")+t.round+" · "+w(battle.names[t.active])+(mode==="phase"?" · "+w(battle.phases[t.phase]):""),
      roll:d=>describeRoll(d,lang,b),
      radius:c=>{
        const sp=DATA.ejercitos.find(a=>a.slug===c.army)?.hechizos?.find(x=>x.id===c.id);
        return sp?.forma==="Área"?sp.alcance:0;
      }};
    if(meta.fire)meta.fire={...meta.fire,text:meta.fire.hits+w(" impactos")+" · "+meta.fire.unsaved+" "+w("Sin salvar")};
    battleAtlas.record({before,b,meta,labels,mode:log.mode,rev:revision,reason,note});
  }
  function controls(){
    battleAtlas.select(album());
    $("atlas-on").checked=!!log?.illustrated;
    $("atlas-options").hidden=!log?.illustrated;
    $("atlas-mode").value=log?.mode||"turn";
    $("atlas-highlight").disabled=$("atlas-finish").disabled=!previous||waiting;
    battleAtlas.status();
    $("report-on").checked=!!previous||waiting;
    $("report-view").disabled=$("report-export").disabled=!log;
    $("report-status").textContent=waiting?tr("Esperando al despliegue público"):log?tr(previous?"Grabando":"En pausa")+" · "+log.entries.length+
      (english?" entries · ":tr(" entradas · "))+log.name:tr("El registro se guarda en este navegador.");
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
    log.name=b.nombre||scenarioText(b.sceneName,"nombre",reportLang())||word("Batalla");
    log.scores=scores(b);
    log.roster=roster(b);
    log.scene=[scenarioText(b.sceneName,"nombre",reportLang()),b.w+" × "+b.h+" cm"].filter(Boolean).join(" · ");
    log.entries.push({id:tab+"-"+(++count),time:when(),stage:stage(b.turn),events});
    log.updated=Date.now();
    write();
  }
  function begin(fresh,illustrated=$("atlas-on").checked){
    if(fresh&&log&&!confirm(tr("¿Sustituir el informe actual? Descárgalo antes si quieres conservarlo.")))return controls();
    if(fresh||!log){
      if(fresh)battleAtlas.remove();
      log={lang:locale,entries:[],mode:selectedMode()};
      log.started=when();log.id=Date.now();
    }
    log.id??=Date.now();
    log.illustrated=illustrated;
    if(illustrated){log.atlas=true;log.mode=selectedMode()}
    log.recording=true;
    log.room=!!online?.active;
    battleAtlas.select(album());
    revision=currentRev();rebase=null;
    waiting=!!online?.secret;
    if(waiting){
      previous=null;
      log.name??=word("Batalla");log.scores??=[];log.roster??=[];log.updated=Date.now();
      return write();
    }
    previous=structuredClone(confirmed());
    capture("resume");
    append(previous,[log.entries.length?word("Registro reanudado"):word("Inicio del registro"),...roster(previous),...scores(previous)]);
  }
  function pause(){
    if(!previous&&!waiting)return;
    const last=previous;
    capture("end");
    previous=rebase=null;waiting=false;
    log.recording=false;
    if(last)append(last,[word("Registro en pausa")]);
    else write();
  }
  function restart(note){
    if(previous||log?.recording&&Date.now()-(log.updated||0)<12*3600000)rebase=note;
  }
  function observe(b,meta={}){
    if(undoing){meta.undo=true;undoing=false}
    if(!previous&&!rebase&&!waiting)return;
    if(online?.secret){
      previous=null;waiting=true;rebase=null;revision=meta.rev;controls();return;
    }
    let gap=false;
    if(!waiting&&!rebase&&meta.rev!==undefined&&revision!==undefined){
      if(meta.rev<=revision)return;
      gap=meta.rev>revision+1;
    }
    revision=meta.rev;
    if(rebase||waiting){
      log.room=!!online?.active;
      const note=waiting?"Despliegue":rebase;
      const reason=waiting?"reveal":previous?"gap":"reconnect";
      rebase=null;waiting=false;previous=structuredClone(b);
      capture(reason);
      return append(b,[word(note)]);
    }
    const a=previous,events=[];
    if(gap)events.push(word("Corte de conexión"));
    const prior=new Map(a.pieces.map(p=>[p.id,p]));
    const pieces=new Map(b.pieces.map(p=>[p.id,p]));
    const fallen=new Set(b.fallen.map(p=>p.id));
    const restored=new Set(a.fallen.map(p=>p.id));
    if(stage(a.turn)!==stage(b.turn))events.push(word("Comienza ")+stage(b.turn));
    if(a.sceneName!==b.sceneName||a.w!==b.w||a.h!==b.h)events.push((scenarioText(b.sceneName,"nombre",reportLang())||word("Mesa"))+" · "+b.w+" × "+b.h+" cm");
    // Tras una reconexión pueden llegar varias tiradas juntas. Se anotan todas, de la más antigua a la última.
    for(const d of atlasEvents.rolls(a,b))
      events.push((d.order?word("Mando"):word("Dados"))+" ["+d.dados.join(", ")+"] · "+describeRoll(d,reportLang())+(d.spell?" · "+spellRoute(d.spell,reportLang()):d.note?" · "+orderNote(d,reportLang()):""));
    if(b.cost){
      const old=new Map(a.cost?.history.map(r=>[r.turn,r.owners.join("")]));
      for(const row of b.cost.history)if(old.get(row.turn)!==row.owners.join(""))
        events.push("⚑ R"+(1+Math.floor(row.turn/2))+" · "+reportSide(row.turn%2?opponent(b.turn.starter):b.turn.starter)+" · "+
          battle.sides.map(s=>reportSide(s)+" +"+battle.award(b.cost,row.owners,s)+word(" PV")).join(" / ")+(row.corrected?" ✎":""));
    }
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
    if(!events.length&&(log.name!==(b.nombre||scenarioText(b.sceneName,"nombre",reportLang())||word("Batalla"))||roster(b).some((line,i)=>line!==log.roster[i])))
      events.push(word("Actualización de la mesa"));
    previous=structuredClone(b);
    capture(gap?"gap":null,previous,a,meta);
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
    const html='<!doctype html><html lang="'+(reportLang())+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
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
  function view(illustrated=false){
    $("report-content").innerHTML=markup();
    $("atlas-tabs").hidden=!log.atlas;
    $("report-dialog").showModal();$("report-dialog").scrollTop=0;
    atlasUI.show(illustrated&&log.atlas,{log,lang:reportLang(),markup});
  }
  $("report-view").onclick=()=>view();
  $("atlas-text").onclick=()=>view();
  $("atlas-view").onclick=()=>view(true);
  $("atlas-on").onchange=e=>{
    if(e.target.checked)return begin(false,true);
    if(!log)return;
    capture("end");log.illustrated=false;write();
  };
  $("atlas-mode").onchange=()=>{
    if(!log)return;
    capture("end");log.mode=selectedMode();write();
  };
  $("atlas-highlight").onclick=()=>{
    const note=prompt(tr("Comentario del general"),"");
    if(note!==null)capture("highlight",previous,null,{},note.slice(0,600));
  };
  $("atlas-finish").onclick=()=>{pause();view(true)};
  $("atlas-delete").onclick=()=>{
    if(!confirm(tr("¿Borrar solo las capturas y conservar el registro de texto?")))return;
    battleAtlas.remove();log.atlas=log.illustrated=false;write();view();
  };
  function resume(){
    if(previous||rebase||!log?.recording||!(Date.now()-(log.updated||0)<12*3600000))return;
    previous=structuredClone(board);
    capture("resume");
    append(board,[word("Registro reanudado tras recargar")]);
  }
  function swap(){
    key=soloMode?"wm-report-solo":"wm-report";
    previous=rebase=written=revision=null;waiting=foreign=undoing=false;
    log=store.get(key,null);
    if(!Array.isArray(log?.entries)||!Array.isArray(log?.scores))log=null;
    controls();resume();
  }
  function steps(list){
    if(previous)for(const step of list)observe(step.board,{...step.illustration});
  }
  function rewind(b){
    if(!previous)return;
    battleAtlas.rewind();previous=structuredClone(b);
    append(b,[word("Turno de la máquina deshecho")]);
  }
  document.addEventListener("DOMContentLoaded",()=>{if(!online?.resuming)resume()});
  controls();
  return {observe,pause,restart,resume,controls,swap,steps,rewind,checkpoint:battleAtlas.checkpoint,undo:()=>undoing=true};
})();
