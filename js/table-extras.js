"use strict";

const recoveryKey=()=>soloMode?"wm-previous-solo":"wm-previous-board";
function backupTable(){
  if(detachedTable||online?.active||!(board.pieces.length||board.fallen?.length||board.reserves?.length||board.rolls?.length))return true;
  try{
    const copy=archive.write(board);
    if(new Blob([copy]).size>archive.maxBytes)throw new Error();
    localStorage.setItem(recoveryKey(),JSON.stringify({date:Date.now(),file:JSON.parse(copy)}));
    tableExtras?.refresh();
    return true;
  }catch{
    if(confirm(tableText("No se pudo crear una copia. ¿Descargar la partida actual y cancelar el cambio?",
      "Backup failed. Download the current game and cancel the change?",
      "Falha na cópia. Descarregar a partida atual e cancelar a alteração?"))){
      $("board-export").click();return false;
    }
    return confirm(tableText("¿Continuar sin copia de recuperación?","Continue without a backup?","Continuar sem cópia de recuperação?"));
  }
}

tableExtras=(()=>{
  const t=tableText,recover=$("backup-recover");
  let previousMode;
  function refresh(){
    previousMode=[soloMode,!!online?.active].join("/");
    recover.hidden=true;
    if(detachedTable||online?.active)return;
    try{recover.hidden=!localStorage.getItem(recoveryKey())}catch{}
  }
  recover.onclick=()=>{
    if(online?.active||detachedTable)return;
    try{
      const data=store.get(recoveryKey(),null),b=archive.read(data.file);
      const teams=battle.sides.map(s=>teamName(s)+" · "+b.pieces.filter(p=>battle.eligible(p)&&battle.allied(s,p.side)).length);
      preview=b;
      $("archive-preview").textContent=[new Date(data.date).toLocaleString(locale),b.nombre||tr("Batalla"),tr("Ronda ")+b.turn.round,
        teams.join(" / "),b.pieces.length+tr(" piezas"),t("El informe actual quedará en pausa.","The current report will pause.","O relatório atual ficará em pausa.")].join("\n");
      $("archive-dialog").showModal();
    }catch{preview=null;notify(t("Copia no válida","Invalid backup","Cópia inválida"))}
  };
  function translate(){
    $("cost-scene").textContent=costName();
    $("cost-small").nextElementSibling.textContent=t("Partida pequeña · ½ PV","Smaller game · ½ VP","Partida pequena · ½ PV");
    $("watch-enable").textContent=t("Crear enlace de espectador","Create spectator link","Criar ligação de espectador");
    $("watch-revoke").textContent=t("Cerrar acceso y expulsar espectadores","Revoke link and remove spectators","Revogar ligação e remover espectadores");
    recover.textContent=t("Recuperar mesa anterior","Recover previous table","Recuperar mesa anterior");
    $("practice-repeat").textContent=t("Repetir","Retry","Repetir");
    $("practice-leave").textContent=t("Volver a la misión","Back to mission","Voltar à missão");
    if(practice)$("practice-banner").querySelector("strong").textContent=t("Práctica temporal","Temporary practice","Prática temporária")+" · "+missionText(locale)[practice].title;
  }
  const params=new URLSearchParams(location.hash.slice(1));
  const practice=location.hash.startsWith("#practice=")&&training.catalog.find(m=>m.id===params.get("practice"))?.id;
  function repeat(){
    const initial=training.build(practice).steps[0].before;
    initial.nombre=missionText(locale)[practice].title;
    loadBoard(initial);
    if(practice==="flank"){
      resetSelection("charge");selectAttacker(board.pieces[1]);
    }else selected=board.pieces[0].id;
    renderBoard(false);
    setZoom(1.4,{x:45,y:37});
  }
  const costName=()=>t("A toda costa","At all costs","A todo o custo");
  function costScene(){
    const small=$("cost-small").checked;
    scenePreview({nombre:costName(),w:180,h:120,landscape:"pradera",pieces:[],showGrid:true,
      cost:{small,positions:[{x:55,y:60},{x:125,y:60}]},
      notes:t("Coloca los objetivos en el eje largo central, a 40 cm o más del borde y a 50 cm o más entre sí. Deja 10 cm sin terreno alrededor. Desde la ronda 3 se puntúa al pasar turno.",
        "Place the markers on the long centre line, at least 40 cm from the edges and 50 cm apart. Leave 10 cm clear of terrain. Score at each handover from round 3.",
        "Coloca os objetivos na linha central longa, a pelo menos 40 cm da borda e a 50 cm entre si. Deixa 10 cm livres de terreno. Pontua ao passar o turno desde a ronda 3.")+
        (small?" 25 / 100 · 250":" 50 / 200 · 500")+tr(" PV")});
  }
  $("cost-scene").onclick=costScene;
  $("cost-small").onchange=()=>{if(sceneChoice?.cost)costScene()};
  const totals=owners=>battle.sides.map(s=>teamName(s)+" +"+battle.award(board.cost,owners,s)).join(" · ");
  function summary(){
    if(!board.cost||board.turn.round<3)return "";
    return t("Al pasar turno","On handover","Ao passar o turno")+" · "+totals(battle.control(board));
  }
  function score(){
    const el=$("cost-box"),cost=board.cost;
    el.hidden=!cost;if(!cost)return;
    const title=document.createElement("summary");
    title.textContent=costName()+" · "+battle.sides.map(s=>teamName(s)+" "+battle.accumulated(board,s)+"/"+(cost.small?250:500)).join(" · ");
    el.replaceChildren(title);
    const tip=document.createElement("p");
    tip.textContent=t("Control a 5 cm. Los voladores solo disputan. Puntos al pasar turno desde R3. Pulsa una bandera para corregir su control.",
      "Control within 5 cm. Flyers only contest. Score on handover from R3. Tap a flag to correct control.",
      "Controlo a 5 cm. Os voadores só disputam. Pontua ao passar o turno desde R3. Toca numa bandeira para corrigir o controlo.");
    el.append(tip,summary());
    if(cost.ids.some(id=>!board.pieces.some(p=>p.id===id&&p.token==="Objetivo")))
      el.append(t(" Falta un objetivo. Revisa la puntuación."," Missing objective. Check the score."," Falta um objetivo. Revê a pontuação."));
    for(const row of [...cost.history].reverse()){
      const line=document.createElement("p");
      const actor=row.turn%2?opponent(board.turn.starter):board.turn.starter;
      line.append("R"+(1+Math.floor(row.turn/2))+" · "+teamName(actor)+" · "+totals(row.owners)+(row.corrected?" ✎":""));
      for(const [i,s] of row.owners.entries()){
        const b=document.createElement("button");
        b.textContent="⚑ "+(i+1)+" · "+(s==="n"?tr("Neutral"):teamName(s));
        b.disabled=!!online?.active&&!online.host;
        b.onclick=()=>{
          const next={n:"a",a:"b",b:"n"}[s];
          if(!confirm(b.textContent+" → "+(next==="n"?tr("Neutral"):teamName(next))+"?"))return;
          row.owners[i]=next;row.corrected=true;renderBoard();renderScore();
        };
        line.append(b);
      }
      el.append(line);
    }
  }
  translate();refresh();
  if(detachedTable&&practice){
    document.body.classList.add("practice");
    $("practice-banner").hidden=false;
    $("practice-leave").onclick=()=>{
      const sheet=window.frameElement?.parentElement;
      if(sheet?.id==="practice-sheet")return sheet.close();
      location.replace("index.html");
    };
    $("practice-repeat").onclick=repeat;
    $("report-on").disabled=true;
    show("board");repeat();
  }
  return {translate,refresh,score,summary,render(){if(previousMode!==[soloMode,!!online?.active].join("/"))refresh()}};
})();
