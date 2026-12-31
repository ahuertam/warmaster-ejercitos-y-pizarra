"use strict";
// Partida completa entre PC y móvil contra el servidor de salas: disparo con armadura
// y una tirada del rival intercalada, magia, salida de mesa, carga apoyada con deshacer
// y reconexión del móvil. Ambos historiales y los dos informes deben coincidir.
const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const serve=require("../server/rooms.cjs");
module.exports=async function testDuel(browser,url){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"wm-duel-"));
  const server=serve({dir,origins:[new URL(url).origin]});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const pc=await browser.newContext({viewport:{width:1366,height:900}});
  const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  // Guarda los sockets del móvil para cortar la conexión abierta, que no depende del modo sin red.
  await phone.addInitScript(()=>{
    const Native=WebSocket;
    window.openSockets=[];
    window.WebSocket=class extends Native{constructor(...args){super(...args);openSockets.push(this)}};
  });
  const a=await pc.newPage(),b=await phone.newPage(),clients=[a,b],errors=[];
  for(const p of clients){
    p.setDefaultTimeout(6000);
    p.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
    p.on("dialog",d=>d.accept());
  }
  const click=(p,sel)=>p===b?p.tap(sel):p.locator(sel).first().click();
  const data=p=>p.evaluate(()=>JSON.parse(archive.write(board)).board);
  const rev=p=>p.evaluate(()=>+document.querySelector("#room-status").textContent.split("· ").at(-1));
  const synced=n=>Promise.all(clients.map(p=>p.waitForFunction(n=>document.querySelector("#room-status").textContent.endsWith("· "+n),n)));
  // Ejecuta una acción, espera la siguiente revisión en ambos clientes y compara las mesas.
  const step=async act=>{const n=await rev(a)+1;await act();await synced(n);assert.deepEqual(await data(a),await data(b));return n};
  const report=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("wm-report")).entries.flatMap(e=>e.events).filter(e=>/^(Dados|Mando) \[/.test(e)));
  try{
    await a.goto(url);await click(a,"#tab-board");
    await a.evaluate(()=>{
      const u=(id,side,x,y,label="Alabarderos")=>mkPiece({id,side,x,y,rot:side==="b"?180:0,army:"empire",tipo:"Infantería",label,stands:3,initial:3});
      const front=u("a1","a",120,70),back=u("a2","a",120,70);
      back.y+=geometry.dims(front)[1];
      loadBoard({w:180,h:120,nombre:"Duelo",pieces:[u("bows","a",60,57,"Ballesteros"),u("target","b",60,29),
        front,back,u("b1","b",120,48),{...u("m1","a",40,95),spent:0}]});
    });
    await click(a,"[data-panel=archive]");await click(a,"#room-open");
    await a.fill("#room-url","ws://127.0.0.1:"+server.address().port+"/rooms");
    await click(a,"#room-start");await a.waitForSelector("#room-link");
    await b.goto(await a.inputValue("#room-link"));await click(b,"#room-start");
    // La solicitud de plaza usa el mismo aviso que las propuestas.
    await a.waitForSelector("#proposal-yes",{state:"visible"});
    assert.match(await a.textContent("#proposal-text"),/Admitir a /);
    // El invitado espera sin cuenta atrás y Escape no rechaza la solicitud del anfitrión.
    assert.equal(await b.textContent("#proposal-title"),"Solicitud enviada");
    assert.ok(await b.isHidden("#proposal-time"));
    // Escape cierra el diálogo de la sala, pero no rechaza la solicitud.
    await a.keyboard.press("Escape");await a.waitForSelector("#proposal-yes",{state:"visible"});
    assert.equal(await a.evaluate(()=>document.getElementById("room-dialog").open),false);
    await click(a,"#proposal-yes");
    await synced(0);await a.evaluate(()=>document.getElementById("room-dialog").close());
    for(const p of clients){
      if(p===b){await click(b,"#tab-board")}
      await click(p,"[data-panel=archive]");await click(p,"#atlas-on");
    }
    const start=await data(a);

    // Disparo de A. B tira entre los impactos y la armadura.
    await click(a,"[data-tool=move]");await click(a,'#board [data-id="bows"] .body');
    await click(a,"#shoot-open");await click(a,'#board [data-id="target"] .body');
    await click(a,"#shot-review");await a.fill("#shot-dice","30");await step(()=>click(a,"#shot-fire"));
    const shot=(await data(a)).rolls[0];
    assert.equal(shot.shot.source,"bows");assert.ok(shot.exitos>0);
    // El dueño del blanco ve la opción de tirar su armadura; aquí la tira el tirador.
    await b.waitForSelector("#defend-save",{state:"visible"});
    assert.equal(await b.textContent("#defend-save"),"Tirar mi armadura · "+shot.exitos+"D6 · 6+");
    assert.ok(await a.isHidden("#defend-save"));
    await click(b,"[data-panel=dice]");await step(()=>click(b,"#dice-roll"));
    // El rival dispara también con otra unidad antes de la armadura.
    await b.evaluate(()=>hideRoll());
    await click(b,"[data-tool=move]");await click(b,'#board [data-id="target"] .body');
    await click(b,"#shoot-open");await click(b,'#board [data-id="bows"] .body');
    await click(b,"#shot-review");await b.fill("#shot-dice","2");await step(()=>click(b,"#shot-fire"));
    assert.equal((await data(a)).rolls[0].shot.source,"target");
    await b.evaluate(()=>hideRoll());await click(b,"#shot-close");
    await a.waitForFunction(()=>document.querySelector("#shot-review").textContent.includes("6+"));
    await step(()=>click(a,"#shot-review"));
    const save=(await data(b)).rolls[0];
    assert.equal(save.shot.save,true);assert.equal(save.dados.length,shot.exitos);assert.equal(save.objetivo,6);
    const album=p=>p.evaluate(async()=>{
      await battleAtlas.ready();
      const book=battleAtlas.book;
      return {kinds:book.pages.map(x=>x.kind),open:book.open.map(e=>[e.kind,e.actor,!!e.reply])};
    });
    for(const p of clients)assert.deepEqual((await album(p)).open,[["shot","a",true],["shot","b",false]]);
    // Si quedan impactos tras la armadura, el retroceso se tira en el servidor.
    if(save.dados.length>save.exitos){
      await a.waitForSelector("#shot-drive",{state:"visible"});
      await step(()=>click(a,"#shot-drive"));
      const back=(await data(b)).rolls[0];
      assert.equal(back.drive.unit,"target");assert.equal(back.dados.length,save.dados.length-save.exitos);
      assert.ok(await a.isHidden("#shot-drive"));
    }
    await click(a,"#shot-close");

    // Magia desde la unidad azul (solo lanza el bando activo) y salida de mesa en el móvil rojo.
    await a.evaluate(()=>hideRoll());
    await click(a,"[data-tool=move]");await click(a,'#board [data-id="bows"] .body');
    await click(a,"#magic-open");await click(a,'#board [data-id="target"] .body');
    await click(a,"#spell-cast");await step(()=>click(a,"#cast-confirm"));
    assert.match((await data(b)).rolls[0].spell.from,/^Ballesteros/);
    await a.evaluate(()=>hideRoll());await click(a,"#spell-cancel");
    await b.evaluate(()=>hideRoll());
    await click(b,"[data-panel=dice]");
    await b.evaluate(()=>{document.getElementById("event-helper").open=true});
    await b.selectOption("#event-unit","target");await b.selectOption("#event-kind","exit");
    await step(()=>click(b,"#event-roll"));
    assert.equal((await data(a)).rolls[0].incident.unit,"target");
    await b.evaluate(()=>hideRoll());

    // Carga apoyada de A y deshacer.
    await click(a,"[data-tool=charge]");
    await click(a,'#board [data-id="a1"] .body');await click(a,'#board [data-id="b1"] .body');
    await click(a,"#charge-detail");await a.selectOption("#support-charge","a2");
    await click(a,"#maneuver-dialog .primary[data-close]");
    await step(()=>click(a,"#charge-go"));
    const charged=(await data(b)).pieces;
    const at=(list,id)=>list.find(p=>p.id===id);
    assert.equal(at(charged,"a1").y,50);
    // El apoyo queda pegado detrás del atacante, que ha avanzado 20 cm.
    assert.equal(at(charged,"a2").y,52);assert.equal(at(charged,"a2").x,120);
    // El móvil responde a la propuesta desde el aviso: acepta deshacer y rechaza rehacer.
    // Deshacer y rehacer la jugada propia sin acción del rival posterior no piden aprobación.
    await b.evaluate(()=>{window.manualProposals=true});
    await step(()=>click(a,"#undo"));
    assert.ok(await b.isHidden("#proposal"));
    assert.equal(at((await data(b)).pieces,"a1").y,at(start.pieces,"a1").y);
    for(const p of clients)assert.deepEqual((await album(p)).open.map(x=>x[0]),["shot","shot","spell"]);
    await step(()=>click(a,"#redo"));
    assert.equal(at((await data(b)).pieces,"a1").y,50);
    // Tras una tirada del rival, sí.
    const rivalRoll=async()=>{await click(b,"[data-panel=dice]");await step(()=>click(b,"#dice-roll"));await b.evaluate(()=>hideRoll())};
    await rivalRoll();
    await b.evaluate(()=>document.getElementById("size-dialog").showModal());
    await click(a,"#undo");
    // Quien propone ve la cuenta atrás y puede retirar la propuesta.
    await a.waitForSelector("#proposal",{state:"visible"});
    assert.match(await a.textContent("#proposal-title"),/Tu propuesta/);
    assert.ok(await a.isHidden("#proposal-yes"));
    assert.equal(await a.textContent("#proposal-no"),"Retirar");
    await b.waitForSelector("#proposal",{state:"visible"});
    assert.match(await b.textContent("#proposal-text"),/Deshacer|Undo/);
    assert.ok(+(await b.textContent("#proposal-time")).split(" ")[0]>20);
    // Una acción del móvil mientras decide se rechaza en el servidor, pero el aviso sigue.
    await b.evaluate(()=>document.getElementById("size-dialog").close());
    await click(b,"[data-panel=dice]");await click(b,"#dice-roll");
    await b.waitForFunction(()=>document.querySelector("#room-message").textContent==="Hay un cambio pendiente");
    assert.ok(await b.isVisible("#proposal"));
    await b.evaluate(()=>{hideRoll();document.getElementById("size-dialog").showModal()});
    // Con un diálogo modal abierto, el aviso se aloja en él y sigue siendo pulsable.
    await step(()=>click(b,"#proposal-yes"));
    assert.ok(await b.isHidden("#proposal"));
    await b.evaluate(()=>document.getElementById("size-dialog").close());
    for(const id of ["a1","a2","b1"])assert.deepEqual(at((await data(b)).pieces,id),at(start.pieces,id));
    await rivalRoll();
    await click(a,"#redo");await b.waitForSelector("#proposal",{state:"visible"});
    // Escape rechaza desde el teclado.
    await b.keyboard.press("Escape");
    await a.waitForFunction(()=>document.querySelector("#room-message").textContent==="Cambio cancelado");
    assert.ok(await b.isHidden("#proposal"));assert.ok(await a.isHidden("#proposal"));
    // El rechazo conserva el historial de quien propuso: puede repetir la propuesta y retirarla.
    assert.ok(await a.isEnabled("#redo"));
    await click(a,"#redo");await b.waitForSelector("#proposal",{state:"visible"});
    await click(a,"#proposal-no");
    await b.waitForSelector("#proposal",{state:"hidden"});
    await a.waitForFunction(()=>!document.getElementById("redo").disabled&&document.getElementById("proposal").hidden);
    assert.deepEqual(await data(a),await data(b));
    assert.equal(at((await data(a)).pieces,"a1").y,at(start.pieces,"a1").y);

    // Movimiento por orden: giro, cambio de formación y arrastre comparten el saldo.
    const agreed=step;
    const spent=async()=>{
      const [x,y]=[await data(a),await data(b)].map(d=>at(d.pieces,"m1").spent);
      assert.equal(x,y);return x;
    };
    await click(a,"[data-tool=move]");await click(a,'#board [data-id="m1"] .body');
    await click(a,"[data-panel=piece]");
    await step(()=>click(a,"#piece-rot-r"));
    const turned=await spent();
    // El giro dibuja el arco de la esquina más alejada de cada peana.
    assert.equal(await a.locator('#overlay path[stroke-dasharray="1 .6"]').count(),3);
    assert.ok(Math.abs(turned-Math.hypot(6,1)*Math.PI/12)<1e-6,"giro de 15° · "+turned);
    await step(()=>a.selectOption("#piece-formation","column"));
    const reformed=await spent();
    assert.ok(reformed>turned+3);
    const box=await a.locator('#board [data-id="m1"] .body').boundingBox();
    const cx=box.x+box.width/2,cy=box.y+box.height/2;
    await step(async()=>{await a.mouse.move(cx,cy);await a.mouse.down();await a.mouse.move(cx+30,cy,{steps:4});await a.mouse.up()});
    const dragged=await spent();
    assert.ok(dragged>reformed);
    await agreed(()=>click(a,"#undo"));assert.equal(await spent(),reformed);
    assert.equal(at((await data(b)).pieces,"m1").formation,"column");
    await agreed(()=>click(a,"#undo"));assert.equal(await spent(),turned);
    assert.equal(at((await data(b)).pieces,"m1").formation,"line");
    await agreed(()=>click(a,"#redo"));assert.equal(await spent(),reformed);
    await b.reload();await synced(await rev(a));
    assert.equal(await spent(),reformed);
    assert.deepEqual(await album(a),await album(b));

    // El móvil pierde la conexión mientras A tira varias veces.
    await phone.setOffline(true);
    await b.evaluate(()=>openSockets.forEach(s=>s.close()));
    await b.waitForFunction(()=>/Reconectando|Reconnecting/.test(document.querySelector("#room-status").textContent),null,{timeout:20000});
    await click(a,"[data-panel=dice]");
    for(let i=0;i<3;i++){const n=await rev(a)+1;await click(a,"#dice-roll");await a.waitForFunction(n=>document.querySelector("#room-status").textContent.endsWith("· "+n),n)}
    await phone.setOffline(false);
    await synced(await rev(a));
    assert.deepEqual(await data(a),await data(b));
    const [ra,rb]=[await report(a),await report(b)];
    assert.equal(ra.length,(await data(a)).rolls.length);
    assert.deepEqual(rb,ra);
    assert.equal((await album(b)).kinds.at(-1),"gap");
    assert.deepEqual((await album(b)).open,[]);

    // El móvil recarga la página. El informe sigue grabando sin volver a activarlo.
    await b.reload();await synced(await rev(a));
    assert.equal(await b.isChecked("#report-on"),true);
    await step(()=>click(a,"#dice-roll"));
    const events=await b.evaluate(()=>JSON.parse(localStorage.getItem("wm-report")).entries.flatMap(e=>e.events));
    // Dentro de la sala, la grabación espera a la mesa de la sala y no anota la mesa local.
    assert.ok(events.includes("Conexión a la sala"));
    assert.ok(!events.includes("Registro reanudado tras recargar"));
    assert.deepEqual(await report(b),await report(a));

    // Una segunda pestaña local en el PC reanuda el mismo informe sin borrar lo que añade la sala.
    const tab=await pc.newPage();tab.on("pageerror",err=>errors.push(err.message));
    await tab.goto(url);
    await tab.waitForFunction(()=>JSON.parse(localStorage.getItem("wm-report")).entries.at(-1).events.includes("Registro reanudado tras recargar"));
    await step(()=>click(a,"#dice-roll"));
    const merged=await tab.evaluate(()=>JSON.parse(localStorage.getItem("wm-report")).entries.flatMap(e=>e.events));
    assert.ok(merged.includes("Registro reanudado tras recargar"));
    assert.equal(merged.filter(e=>e.startsWith("Dados")).length,(await data(a)).rolls.length);
    await tab.close();
    assert.deepEqual(errors,[]);
    console.log("Duelo PC y móvil: disparo, armadura intercalada, magia, salida, carga apoyada, propuesta, deshacer, reconexión y recarga OK");
  }catch(err){
    for(const p of clients)console.log(await p.evaluate(()=>["room-status","room-message","toast","tool-help"].map(id=>document.getElementById(id)?.textContent)).catch(()=>null));
    throw err;
  }finally{
    await pc.close();await phone.close();server.stop();fs.rmSync(dir,{recursive:true,force:true});
  }
};
