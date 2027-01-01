"use strict";
// Pestaña Solo: partida contra la máquina en este dispositivo, con su propia mesa guardada.
// El motor (js/solo.js) calcula cada turno en un Web Worker si puede y aquí se anima paso a paso.
const soloUI=(()=>{
  const SPEED={slow:1500,normal:650,fast:150,instant:0};
  const BEFORE="wm-solo-before";
  let animation=null,paused=false,worker=null,workerFailed=false,request=0,stuck=null;
  const seated=()=>battle.players.slice(0,board.players||2);
  const cpuSeats=()=>board.solo?.cpu||[];
  const isCpu=side=>cpuSeats().includes(side);
  const teamSeats=team=>seated().filter(s=>battle.team(s)===team);
  const empty=()=>({id:null,nombre:"",w:180,h:120,pieces:[],fallen:[],rolls:[],turn:battle.firstTurn()});
  const busy=()=>!!animation;

  /* ---------- cambio de pestaña ---------- */
  function swap(on){
    if(on&&online?.active){notify("Sal de la sala para jugar en Solo.");return false}
    if(animation)finish(true);
    stuck=null;
    soloMode=on;
    board=store.get("wm-board-current",null)||empty();
    document.body.classList.toggle("solo",on);
    $("solo-bar").hidden=!on;
    resetSelection();initMatch();syncSize();renderBoard(false);setZoom(1);
    journal.swap();
    render();
    return true;
  }
  function entered(){
    if(!board.solo)return openSetup();
    render();
    maybeRun();
  }

  /* ---------- nueva partida ---------- */
  const armyNames=()=>DATA.ejercitos.map(a=>a.nombre).sort((a,b)=>tr(a).localeCompare(tr(b),locale));
  function fillSetup(){
    const lists=savedLists();
    const mine=$("solo-mine");
    mine.replaceChildren(
      ...(current.unidades.length&&!current.siege?[new Option(tr("Lista del editor")+" · "+(current.nombre||tr(current.ejercito))+" · "+rules.total(current)+" pts","current")]:[]),
      ...lists.flatMap((l,i)=>l.siege?[]:[new Option((l.nombre||tr(l.ejercito))+" · "+rules.total(l)+" pts","saved:"+i)]),
      new Option(tr("Generar una lista al azar"),"random"));
    for(const id of ["solo-mine-army","solo-cpu-army"]){
      const field=$(id),before=field.value;
      field.replaceChildren(...armyNames().map(n=>new Option(tr(n),n)));
      field.value=before||armyNames()[Math.floor(Math.random()*armyNames().length)];
    }
    if(!$("solo-mine-army").value)$("solo-mine-army").value=current.ejercito;
    const scene=$("solo-scene"),picked=scene.value;
    scene.replaceChildren(new Option(tr("Campo abierto"),"none"),new Option(tr("Al azar"),"random"),
      ...SCENARIOS.map((s,i)=>[s,i]).filter(([s])=>!["WM04","WM10","AS01","AS02"].includes(s.sceneRef)).map(([s,i])=>new Option(tr(s.nombre),String(i))));
    scene.value=picked||"random";
    const challenge=$("solo-challenge"),chosen=challenge.value,won=store.get(WON,[]);
    challenge.replaceChildren(new Option(tr("Partida libre"),""),
      ...CHALLENGES.map(c=>new Option((won.includes(c.id)?"✓ ":"")+tr(c.nombre)+" · "+tr(c.rival.ejercito)+" · "+tr(levelNames[c.rival.nivel]),c.id)));
    for(const option of challenge.options){
      const ch=challengeOf(option.value);
      if(ch?.requiere&&!won.includes(ch.requiere)){
        option.disabled=true;option.textContent="🔒 "+option.textContent+" · "+tr(challengeOf(ch.requiere).nombre);
      }
    }
    challenge.value=chosen;
    syncSetup();
  }
  const WON="wm-solo-won";
  const levelNames={recluta:"Recluta",veterano:"Veterano",general:"General"};
  const challengeOf=id=>typeof CHALLENGES!=="undefined"?CHALLENGES.find(c=>c.id===id)||null:null;
  // Con una lista elegida, la máquina lleva los mismos puntos; al azar, 2000 por defecto.
  function syncSetup(){
    const ch=challengeOf($("solo-challenge").value);
    // Un desafío fija rival, escenario y condiciones; tu ejército, si el desafío lo indica.
    $("solo-rival").hidden=!!ch;
    $("solo-seats-row").hidden=!!ch;
    for(const row of document.querySelectorAll("#solo-form .solo-free"))row.hidden=!!ch;
    $("solo-challenge-info").hidden=!ch;
    $("solo-mine-set").hidden=!!ch?.tu;
    $("solo-seed").placeholder=ch?String(ch.semilla):tr("Al azar");
    if(ch){
      const mine=ch.tu?(tr(ch.tu.ejercito)+(ch.tu.unidades?"":" · "+tr("lista al azar"))):tr("tu lista");
      $("solo-challenge-info").textContent=tr(ch.resumen)+" "+tr("Tú")+": "+mine+" · "+tr("Rival")+": "+tr(ch.rival.ejercito)+" ("+tr(levelNames[ch.rival.nivel])+") · "+
        ch.puntos+" pts · "+ch.rondas+" "+tr("rondas")+" · "+tr(ch.escenario||"Campo abierto")+".";
    }
    const random=$("solo-mine").value==="random";
    $("solo-mine-random").hidden=!random;
    $("solo-points").querySelector('[value="list"]').disabled=random;
    $("solo-points").value=random?($("solo-points").value==="list"?"2000":$("solo-points").value):"list";
  }
  function openSetup(){
    fillSetup();
    $("solo-dialog").showModal();
  }
  function chosenList(){
    const v=$("solo-mine").value;
    if(v==="current")return structuredClone(current);
    if(v.startsWith("saved:"))return structuredClone(savedLists()[+v.slice(6)]);
    return null;
  }
  function start(){
    const ch=challengeOf($("solo-challenge").value);
    if(ch?.requiere&&!store.get(WON,[]).includes(ch.requiere))return;
    const typed=$("solo-seed").value.trim();
    const seed=/^-?\d+$/.test(typed)?(+typed)|0:ch?ch.semilla:solo.seedOf(Date.now()+":"+Math.random());
    const level=ch?ch.rival.nivel:$("solo-level").value,seats=ch?ch.aliado?"ally":"1v1":$("solo-seats").value;
    const cpuArmy=ch?ch.rival.ejercito:$("solo-cpu-army").value;
    const mineList=ch?.tu?.unidades?fixedList(ch.tu.ejercito,ch.tu.unidades,ch.puntos,tr(ch.tu.ejercito)):ch?.tu?null:chosenList();
    const listPoints=mineList?rules.total(mineList):2000;
    const points=ch?ch.puntos:$("solo-points").value==="list"?Math.max(500,listPoints):+$("solo-points").value;
    const cpu=seats==="1v1"?["b"]:seats==="ally"?["c","b","d"]:["b","d"];
    const players=seats==="1v1"?2:4;
    // En 2 contra 2 los puntos elegidos se reparten; con «Los de tu lista», cada jugador lleva esos puntos.
    const share=players===4&&(ch||$("solo-points").value!=="list")?Math.round(points/2/50)*50:points;
    const sceneValue=$("solo-scene").value;
    const options=SCENARIOS.filter(s=>!["WM04","WM10","AS01","AS02"].includes(s.sceneRef));
    const scene=ch?SCENARIOS.find(s=>s.nombre===ch.escenario)||null:
      sceneValue==="none"?null:sceneValue==="random"?options[Math.abs(seed)%options.length]:SCENARIOS[+sceneValue];
    if(ch&&mineList&&!ch.tu&&rules.total(mineList)>ch.puntos*1.1)
      notify(tr("Tu lista supera los puntos del desafío")+" ("+ch.puntos+" pts).");
    const b=empty();
    b.nombre=ch?tr(ch.nombre):tr("Solo")+" · "+tr(cpuArmy);
    if(players===4)b.players=4;
    if(scene){
      Object.assign(b,{w:scene.w,h:scene.h,sceneName:scene.nombre,sceneNotes:scene.notes,showGrid:scene.showGrid??true,
        landscape:scene.landscape||"pradera",...(scene.alliedLayout&&players===4?{alliedLayout:scene.alliedLayout}:{}),...(scene.groundColor?{groundColor:scene.groundColor}:{})});
      b.pieces=structuredClone(scene.pieces).map(p=>({...p,id:uid()}));
      if(scene.sceneRef?.startsWith("LF"))b.sceneRef=scene.sceneRef;
    }
    b.solo={cpu,level,seed,state:seed,rounds:ch?ch.rondas:+$("solo-rounds").value,log:[],...(ch?{challenge:ch.id}:{})};
    const preparation=$("solo-prepare").value;
    if(preparation!=="quick")b.solo.preparing=true;
    for(const key of battle.variants)if($("solo-opt-"+key).checked)(b.variants??={})[key]=true;
    if($("solo-battle-plans").checked)b.battlePlans=true;
    if($("solo-react").checked)b.solo.react=true;
    const starter=ch?ch.empieza:$("solo-starter").value;
    b.turn=battle.firstTurn(starter==="random"?(solo.die(b)<=3?"a":"b"):starter);
    // Listas: la tuya (o una al azar), la del aliado y las de la máquina, generadas con la semilla.
    const lists={};
    const mineArmy=mineList?.ejercito||ch?.tu?.ejercito||$("solo-mine-army").value;
    lists.a=mineList&&players===2?mineList:mineList&&players===4?mineList:solo.generateList(rules,mineArmy,share,seed+11);
    if(players===4){
      if(mineList&&rules.total(mineList)>share*1.25)notify("En 2 contra 2 cada jugador lleva la mitad de los puntos: tu lista supera esa mitad.");
      lists.c=solo.generateList(rules,ch?.aliado||mineArmy,share,seed+13);
      lists.b=solo.generateList(rules,cpuArmy,share,seed+17);
      lists.d=solo.generateList(rules,ch?.segundo||cpuArmy,share,seed+19);
    }else lists.b=ch?.rival.unidades?fixedList(cpuArmy,ch.rival.unidades,points):solo.generateList(rules,cpuArmy,points,seed+17);
    for(const [side,list] of Object.entries(lists)){
      const units=solo.armyUnits(rules,list,miniatures.key);
      if(!units.length)return notify("Elige una lista con tropas que se puedan desplegar.");
      const tight=isCpuSide(cpu,side)||!!ch?.id.startsWith("lf");
      const ordered=tight?solo.arrange(units,level):units;
      const placed=solo.place(b,ordered,side,{make:mkPiece,id:i=>"solo-"+side+"-"+i,tight});
      if(!placed)return notify("No hay espacio en esa mitad de la mesa. Amplía la mesa o reduce la lista.");
      b.pieces.push(...solo.settle(b,placed));
    }
    if(b.solo.preparing){
      b.reserves=b.pieces.filter(p=>cpu.includes(p.side)&&battle.eligible(p)&&assists.infiltrates(solo.profile(p),p.army)==="infiltrate");
      b.pieces=b.pieces.filter(p=>!b.reserves.includes(p));
    }
    solo.deployBrigades(b);
    battle.freezeBreak(b);
    b.solo.log.push({round:1,side:b.turn.active,text:(ch?"Desafío "+ch.nombre+" · ":"")+"Partida contra la máquina · nivel "+level+" · semilla "+seed+"."});
    if(!backupTable())return;
    $("solo-dialog").close();
    try{localStorage.removeItem(BEFORE)}catch{}
    stuck=null;
    journal.pause();
    board=b;
    initMatch();moves.clear();resetSelection();syncSize();
    renderBoard();setZoom(1);
    render();
    $("solo-say").textContent="";
    if(preparation==="guide")return $("setup-open").click();
    if(b.solo.preparing){
      if(compactBoard.matches)focusTroops("a");
      return;
    }
    notify(tr("Partida preparada.")+" "+tr(isCpu(board.turn.active)?"Empieza la máquina.":"Empiezas tú: da órdenes, dispara y combate, y después pasa el turno."));
    maybeRun();
  }
  const isCpuSide=(cpu,side)=>cpu.includes(side);

  /* ---------- turno de la máquina ---------- */
  // Si todo el equipo activo es de la máquina, juega solo. Con un aliado máquina en tu equipo,
  // el botón juega su parte de la fase actual.
  function maybeRun(){
    render();
    if(!soloMode||!board.solo||board.solo.over||board.setup||board.solo.preparing||animation)return;
    // Tras un error del motor, este turno se juega a mano para no repetirlo en bucle.
    if(stuck===turnKey())return;
    const seats=teamSeats(board.turn.active),cpu=seats.filter(isCpu);
    if(cpu.length&&cpu.length===seats.length)setTimeout(()=>{if(!animation&&soloMode&&board.solo&&!board.setup&&!board.solo.preparing&&board.turn.active===battle.team(cpu[0]))run(cpu,{})},350);
  }
  const turnKey=()=>board.turn.round+":"+board.turn.active+":"+board.turn.phase;
  // Cada cálculo lleva su número: una respuesta atrasada del Worker se ignora. Sin límite de tiempo,
  // porque un turno del General puede tardar en un móvil y recalcularlo aquí bloquearía la página.
  function compute(seats,options){
    const input={board:structuredClone(board),seats,options:{level:board.solo.level,...options}};
    const id=++request;
    const here=()=>new Promise((resolve,reject)=>{try{resolve(local(input))}catch(e){reject(e)}});
    if(!workerFailed&&typeof Worker==="function"){
      try{
        worker??=new Worker("js/solo-worker.js");
        return new Promise((resolve,reject)=>{
          worker.onmessage=({data})=>{if(data.id!==id)return;data.ok?resolve(data):reject(new Error(data.message))};
          // Si el Worker no arranca (p. ej. abierto como archivo), se calcula aquí.
          worker.onerror=e=>{e.preventDefault?.();workerFailed=true;worker?.terminate();worker=null;here().then(resolve,reject)};
          worker.postMessage({...input,id});
        });
      }catch{workerFailed=true}
    }
    return here();
  }
  function local(input){
    const steps=[];
    const result=solo.playTurn(input.board,input.seats,{...input.options,steps});
    return {ok:true,board:input.board,steps,pending:result.pending,question:result.question};
  }
  function ask(title,text,action){
    const dialog=$("solo-question");
    dialog.returnValue="";
    $("solo-question-title").textContent=tr(title);
    $("solo-question-info").textContent=text;
    $("solo-accept").textContent=tr(action);
    return new Promise(resolve=>{
      dialog.addEventListener("close",()=>resolve(dialog.returnValue==="yes"),{once:true});
      dialog.showModal();
    });
  }
  async function offerEvade(){
    if(!board.solo?.react||board.turn.phase!==0||board.turn.orders.length)return;
    for(const p of board.pieces){
      if(!battle.eligible(p)||isCpu(p.side)||battle.maneuverIssue(board,p,"evade"))continue;
      const e=geometry.initiativeTargets(board,p)[0];
      if(!e)continue;
      if(board.pieces.some(t=>battle.eligible(t)&&!battle.allied(t.side,p.side)&&geometry.separation(p,t)<.001))continue;
      const before=board;
      const use=await ask("Evasión por iniciativa",pieceLabel(p)+" ↔ "+pieceLabel(e)+" · "+cm(geometry.separation(p,e)),"Revisar evasión");
      if(!soloMode||before!==board)return;
      if(!use)continue;
      resetSelection("charge");$("charge-mode").value="evade";
      selectAttacker(p);useTool(e,e);centerPiece(p);return;
    }
  }
  // Cámara de reproducción local. Nunca se guarda en la partida ni entra en el motor.
  const follow=$("solo-follow");
  follow.checked=store.get("wm-solo-follow",true)!==false;
  function camera(){
    const wrap=$("board-wrap");
    return {zoom,x:wrap.scrollLeft,y:wrap.scrollTop};
  }
  function restoreCamera(state){
    if(!state?.following)return;
    cancelAnimationFrame(state.frame);
    resizeTable(state.view.zoom);
    $("board-wrap").scrollTo(state.view.x,state.view.y);
    state.following=false;
  }
  function followAction(step,previous){
    if(!animation.cpu||!follow.checked||!step.ids?.length)return;
    const find=(b,id)=>b.pieces.find(p=>p.id===id);
    const actors=step.ids.map(id=>find(board,id)||find(previous,id)).filter(Boolean);
    const focus=actors[0];
    if(!focus)return;
    const points=actors.concat(find(previous,focus.id)||focus);
    const wrap=$("board-wrap"),svg=$("board"),start=camera();
    const scale=svg.getBoundingClientRect().width/board.w/zoom;
    if(!scale)return;
    // Dejar margen para el trayecto y el blanco manteniendo el actor como ancla.
    const radius=axis=>Math.max(14,...points.map(p=>Math.abs(p[axis]-focus[axis])+8));
    const maxZoom=compactBoard.matches?2.6:2;
    const end=Math.max(1,Math.min(maxZoom,wrap.clientWidth/(2*scale*radius("x")),
      wrap.clientHeight/(2*scale*radius("y"))));
    cancelAnimationFrame(animation.frame);
    animation.following=true;
    const duration=!paused&&SPEED[$("solo-speed").value]>=600&&!matchMedia("(prefers-reduced-motion: reduce)").matches?190:0;
    const begin=performance.now();
    function frame(now){
      const t=duration?1-(1-Math.min(1,(now-begin)/duration))**3:1;
      resizeTable(start.zoom+(end-start.zoom)*t);
      const x=svg.clientWidth*viewRatio(focus.x/board.w)-wrap.clientWidth/2;
      const y=svg.clientHeight*viewRatio(focus.y/board.h)-wrap.clientHeight/2;
      wrap.scrollTo(start.x+(x-start.x)*t,start.y+(y-start.y)*t);
      if(t<1)animation.frame=requestAnimationFrame(frame);
    }
    frame(begin);
  }
  follow.onchange=()=>{
    store.set("wm-solo-follow",follow.checked);
    if(!follow.checked)restoreCamera(animation);
    else if(animation?.i)followAction(animation.steps[animation.i-1],board);
  };
  async function run(seats,options){
    if(animation||!board.solo)return;
    // Deshacer vuelve a justo antes de que el jugador pasara el turno (ver pass-turn); las jugadas
    // de un aliado máquina dentro de tu turno no se deshacen así.
    if(options.pass===false)try{localStorage.removeItem(BEFORE)}catch{}
    const mine=animation={steps:[],i:0,result:null,timer:null,view:camera(),cpu:seats.some(isCpu)};
    lock(true);
    render();
    $("solo-say").textContent=tr("La máquina está pensando…");
    let result;
    try{
      const answers=[];
      // El cálculo parcial usa una copia y la misma semilla. Solo se instala el resultado definitivo.
      do{
        result=await compute(seats,{...options,answers});
        if(animation!==mine)return;
        if(result.question){
          const q=result.question;
          answers.push(await ask("Dispersión",q.from+" → "+q.to+" · "+(english?q.en:tr(q.spell))+" · 4+","Intentar dispersar"));
        }
      }while(result.question&&animation===mine);
    }
    catch(error){
      console.error(error);
      if(animation!==mine)return;
      stuck=turnKey();
      finish(true);
      $("solo-say").textContent=tr("La máquina no pudo jugar este turno. Juégalo a mano y pasa el turno.");
      notify("La máquina no pudo jugar este turno. Juégalo a mano y pasa el turno.");
      $("solo-say").classList.add("warn");
      return;
    }
    if(animation!==mine)return;
    animation.steps=result.steps;animation.result=result;
    tick();
  }
  function tick(){
    if(!animation?.result)return;
    clearTimeout(animation.timer);
    const delay=SPEED[$("solo-speed").value];
    if(!delay)return finish();
    if(paused)return render();
    if(animation.i>=animation.steps.length)return finish();
    show(animation.steps[animation.i++]);
    animation.timer=setTimeout(tick,delay);
  }
  function explain(parent,w){
    if(!w||!coach?.enabled())return;
    const t=tableText,details=document.createElement("details"),summary=document.createElement("summary");
    summary.textContent=t("¿Por qué esta acción?","Why this action?","Porquê esta ação?");
    const reason=w.charge?t("Carga viable","Reachable charge","Carga possível")+" · "+tr(["Frente","Flanco derecho","Retaguardia","Flanco izquierdo"][w.zone])+" · "+cm(w.cm):
      w.units+" "+t("unidades","units","unidades")+" · "+w.chance+"% "+t("de éxito","success","de sucesso")+" · "+
      t("Prioridad táctica","Tactical priority","Prioridade tática")+" "+w.score+
      (w.other?" · "+t("Alternativa","Alternative","Alternativa")+" "+logUnitLabel(w.other)+" ("+w.next+")":"");
    details.append(summary,reason);parent.append(details);
  }
  function show(step){
    const previous=board;
    board=structuredClone(step.board);
    resetSelection();
    renderBoard(false);
    for(const id of step.ids||[])document.querySelector(`#board .piece[data-id="${CSS.escape(id)}"]`)?.classList.add("solo-focus");
    $("solo-say").textContent=say(step.text);
    if(!step.phase)explain($("solo-say"),step.board.solo.log?.at(-1)?.why);
    $("solo-say").classList.toggle("warn",!!step.manual);
    render();
    followAction(step,previous);
  }
  // Durante el turno de la máquina, la mesa y sus controles no responden (salvo la barra de Solo).
  function lock(on){
    document.body.classList.toggle("solo-busy",on);
    // Los controles pueden cambiar de padre al alternar las dos interfaces en plena animación.
    const controls=".battlefield > *:not(#solo-bar), #dock, #hud-context, #hud-body > *, #charge-go";
    for(const el of document.querySelectorAll(controls))el.inert=on;
  }
  document.addEventListener("keydown",e=>{
    if(animation&&!e.target.closest?.("#solo-bar,dialog"))e.stopImmediatePropagation();
  },true);
  function finish(silent=false){
    if(!animation)return;
    clearTimeout(animation.timer);
    const playback=animation,result=playback.result;
    animation=null;paused=false;
    lock(false);
    if(result&&!silent){
      // Solo se publican los pasos al confirmar el turno completo, incluso en modo instantáneo.
      journal.steps(result.steps);
      board=result.board;
      moves.clear();resetSelection();
      renderBoard();
      const manual=result.steps.filter(s=>s.manual);
      $("solo-say").textContent=manual.length?say(manual.at(-1).text):say(result.steps.at(-1)?.text||"");
      $("solo-say").classList.toggle("warn",manual.length>0);
      if(board.solo.over){
        notify(say("Fin de la batalla · "+board.solo.over.text+"."));
        conquer();
      }
      else if(manual.length)notify("Revisa las incidencias pendientes en el registro de la máquina.");
    }
    render();
    restoreCamera(playback);
    if(!silent){
      maybeRun();
      if(result&&!board.solo.over&&teamSeats(board.turn.active).some(s=>!isCpu(s)))offerEvade();
    }
  }

  // Un desafío ganado queda marcado con ✓ en el diálogo.
  function conquer(){
    const id=board.solo?.challenge,w=board.solo?.over?.winner;
    if(!id||!w||battle.team(w)!=="a")return;
    const won=store.get(WON,[]);
    if(!won.includes(id))store.set(WON,[...won,id]);
    notify(tr("¡Desafío superado!")+" "+tr(challengeOf(id)?.nombre||""));
  }

  /* ---------- registro y textos ---------- */
  // El motor escribe en español; en inglés se traducen las frases más comunes.
  const PHRASES=[[/ ordena a /g," orders "],[/ · necesita /g," · needs "],[/ · saca /g," · rolls "],[/orden recibida/g,"order received"],
    [/fallo del general · sin movimiento/g,"general's blunder · no move"],[/fallo · sin movimiento/g,"failed · no move"],[/fallo · medio paso, sin carga/g,"failed · half pace, no charge"],
    [/ regresa hacia /g," homes back towards "],[/ se queda sin aterrizaje libre/g," has no free landing"],
    [/pifia · consulta la tabla/g,"blunder · check the table"],[/ avanza /g," advances "],[/ hacia /g," towards "],[/ carga contra /g," charges "],[/ por iniciativa/g," on initiative"],
    [/ dispara a /g," shoots at "],[/ dados a /g," dice at "],[/ impactos/g," hits"],[/ sin salvar/g," unsaved"],[/ es destruida/g," is destroyed"],
    [/ retrocede /g," is driven back "],[/ y se desbanda/g," and routs"],[/ y queda confundida/g," and is confused"],[/Combate/g,"Combat"],
    [/rendición/g,"concession"],[/1D6 por cada paso abierto/g,"1D6 for each unit making way"],[/repliegue hasta /g,"fall back up to "],[/revisa el repliegue a mano/g,"check fall back manually"],[/ se retira /g," retreats "],[/empate, siguen en combate/g,"draw, still engaged"],[/ persigue a /g," pursues "],[/ no puede retirarse /g," cannot retreat "],
    [/colócala a mano o retírala/g,"place it by hand or remove it"],[/ está rodeada, no puede retirarse y es destruida/g," is surrounded, cannot retreat and is destroyed"],
    [/ se sitúa tras el centro/g," moves behind the centre"],[/ se sitúa tras /g," moves behind "],[/el centro/g,"the centre"],[/La brigada de /g,"The brigade of "],[/ avanza en bloque/g," advances as one"],
    [/ espera fuera del alcance de carga enemigo/g," waits out of enemy charge reach"],[/ intenta /g," tries "],[/ lanza /g," casts "],[/ sobre /g," on "],
    [/, pero el rival lo dispersa/g,", but the enemy dispels it"],[/ · falla/g," · fails"],[/Turno de /g,"Turn of "],[/Fin de la batalla/g,"End of battle"],
    [/gana /g,"wins "],[/ a puntos/g," on points"],[/empate a puntos/g,"draw on points"],[/ llega a la ruptura/g," reaches its break point"],[/ pierde a su general/g," loses its general"],
    [/Partida contra la máquina · /g,"Game against the computer · "],[/ · semilla /g," · seed "],[/ que quedan confundidas/g," which become confused"],[/ se retira a través de /g," retreats through "],
    [/\(bloqueada: colócala a mano\)/g,"(blocked: place it by hand)"],[/Desafío /g,"Challenge "],[/nivel recluta/g,"level recruit"],[/nivel veterano/g,"level veteran"],[/nivel general/g,"level general"],
    [/Azul/g,"Blue"],[/Rojo/g,"Red"],[/Verde/g,"Green"],[/Morado/g,"Purple"],[/Mando e iniciativa/g,"Command and initiative"],[/Disparo y magia/g,"Shooting and magic"]];
  // Las frases largas primero, para que «avanza en bloque» no se traduzca a medias como «avanza».
  PHRASES.sort((x,y)=>y[0].source.length-x[0].source.length);
  function say(text){
    text=String(text||"");
    if(locale==="es")return text;
    const actor=board.pieces.filter(p=>p.kind==="unit"&&p.label&&text.startsWith(p.label+" "))
      .sort((a,b)=>b.label.length-a.label.length)[0];
    const prefix=actor?logUnitLabel(actor.label):"";
    if(actor)text=text.slice(actor.label.length);
    for(const [re,to] of PHRASES)text=text.replace(re,english?to:tr(re.source.replaceAll("\\","")));
    return prefix+text;
  }
  // Barra plegable: por defecto plegada en pantallas pequeñas; al ampliar la mesa se pliega sola.
  let folded=store.get("wm-solo-folded",null);
  const compactScreen=()=>matchMedia("(max-width:980px), (max-height:510px)").matches;
  function applyFold(){
    const f=folded??compactScreen();
    $("solo-bar").classList.toggle("folded",f);
    $("solo-toggle").setAttribute("aria-expanded",String(!f));
  }
  function fold(on){
    const before=$("solo-bar").classList.contains("folded");
    folded=on;store.set("wm-solo-folded",on);applyFold();
    if(before!==on&&soloMode&&typeof layoutZoom==="function")layoutZoom();
  }
  function render(){
    const on=soloMode&&!!board.solo;
    $("solo-bar").hidden=!soloMode;
    applyFold();
    const s=board.solo;
    const team=board.turn?.active,seats=s?teamSeats(team):[],cpu=seats.filter(isCpu),human=seats.filter(x=>!isCpu(x));
    const levelName={recluta:"Recluta",veterano:"Veterano",general:"General"}[s?.level]||"";
    $("solo-status").textContent=!on?tr("Solo · prepara una partida contra la máquina"):
      s.over?tr("Fin de la batalla")+" · "+say(s.over.text):
      tr("Solo")+" · "+tr(levelName)+" · "+(animation?tr("juega la máquina"):cpu.length&&!human.length?tr("turno de la máquina"):tr("tu turno"))+" · R"+board.turn.round;
    const preparing=on&&!!(s.preparing||board.setup);
    $("solo-bar").classList.toggle("preparing",preparing);
    $("solo-brigade").hidden=$("solo-deploy-tip").hidden=$("solo-guide").hidden=!preparing;
    $("solo-ready").hidden=!preparing||!!board.setup;
    if(preparing)$("solo-status").textContent=tr("Preparar despliegue");
    const mixed=on&&!preparing&&!s.over&&cpu.length&&human.length;
    $("solo-run").hidden=!mixed||!!animation;
    if(mixed)$("solo-run").textContent=tr("Juega")+" "+cpu.map(x=>tr(battle.names[x])).join(" + ")+" · "+tr(battle.phases[board.turn.phase]);
    $("solo-pause").hidden=$("solo-step").hidden=!animation?.result;
    $("solo-pause").setAttribute("aria-pressed",paused);
    $("solo-pause").textContent=tr(paused?"Seguir":"Pausa");
    $("solo-combat").hidden=!on||!!s.over||!!animation||!human.length||board.turn.phase!==2;
    $("solo-undo").hidden=!on||!!animation||localStorage.getItem(BEFORE)===null;
    const manual=stuck===turnKey();
    for(const id of ["pass-turn","phase"])$(id).disabled=soloMode&&(preparing||!!animation||on&&!human.length&&!s.over&&!manual);
    if(!online?.active)$("players").disabled=soloMode;
    $("room-open").disabled=soloMode;
    const log=s?.log||[];
    $("solo-log").replaceChildren(...log.slice(-60).reverse().map(l=>{
      const li=document.createElement("li");li.textContent="R"+l.round+" · "+say(l.text);explain(li,l.why);return li;
    }));
  }

  /* ---------- controles ---------- */
  $("solo-toggle").onclick=()=>fold(!$("solo-bar").classList.contains("folded"));
  $("solo-guide").onclick=()=>$("setup-open").click();
  $("solo-brigade").onclick=()=>document.querySelector('[data-tool="brigade"]').click();
  function finishDeployment(){
    if(!board.solo?.preparing||board.setup)return;
    delete board.solo.preparing;
    resetMatch(board.turn.active);
    resetSelection();
    renderBoard();
    maybeRun();
  }
  $("solo-ready").onclick=finishDeployment;
  $("solo-mine").onchange=syncSetup;
  $("solo-challenge").onchange=()=>{$("solo-seed").value="";syncSetup()};
  $("solo-form").onsubmit=e=>{e.preventDefault();start()};
  $("solo-new").onclick=()=>{
    if(board.solo&&!board.solo.over&&!confirm(tr("¿Empezar otra partida contra la máquina? Se perderá la actual.")))return;
    openSetup();
  };
  $("solo-run").onclick=()=>{
    const cpu=teamSeats(board.turn.active).filter(isCpu);
    run(cpu,{phases:[board.turn.phase],pass:false});
  };
  $("solo-combat").onclick=()=>{
    if(!engine().engagements(board).length)return notify("No hay unidades en combate.");
    const human=teamSeats(board.turn.active).filter(x=>!isCpu(x));
    run(human,{phases:[2],pass:false});
  };
  $("solo-pause").onclick=()=>{paused=!paused;if(!paused)tick();else render()};
  $("solo-step").onclick=()=>{
    if(!animation?.result)return;
    paused=true;clearTimeout(animation.timer);
    if(animation.i>=animation.steps.length)return finish();
    show(animation.steps[animation.i++]);
  };
  $("solo-speed").onchange=()=>{store.set("wm-solo-speed",$("solo-speed").value);if(animation&&!paused)tick()};
  $("solo-speed").value=store.get("wm-solo-speed","normal");
  $("solo-undo").onclick=()=>{
    const before=store.get(BEFORE,null);
    if(!before||!confirm(tr("¿Deshacer el último turno de la máquina? Vuelves al final de tu turno, antes de pasar; con la misma semilla repetirá las mismas tiradas.")))return;
    journal.rewind(before);
    board=before;stuck=null;
    try{localStorage.removeItem(BEFORE)}catch{}
    initMatch();moves.clear();resetSelection();renderBoard();render();
    notify("Turno de la máquina deshecho. Pasa el turno de nuevo cuando quieras que juegue.");
  };
  const engine=()=>solo;
  // Tras pasar el turno (o cualquier cambio de mesa) se comprueba si le toca a la máquina.
  $("pass-turn").addEventListener("click",()=>{
    if(!soloMode||!board.solo||board.solo.over||board.setup||board.solo.preparing||animation)return;
    const human=teamSeats(board.turn.active).some(x=>!isCpu(x));
    if(human){store.set(BEFORE,board);journal.checkpoint()}
  },true);
  $("pass-turn").addEventListener("click",()=>setTimeout(maybeRun,0));
  function forget(){stuck=null;try{localStorage.removeItem(BEFORE)}catch{}}
  return {swap,entered,render,maybeRun,busy,say,forget,finishDeployment,fold};
})();
