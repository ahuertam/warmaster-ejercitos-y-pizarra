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
        front,back,u("b1","b",120,48)]});
    });
    await click(a,"[data-panel=archive]");await click(a,"#room-open");
    await a.fill("#room-url","ws://127.0.0.1:"+server.address().port+"/rooms");
    await click(a,"#room-start");await a.waitForSelector("#room-link");
    await b.goto(await a.inputValue("#room-link"));await click(b,"#room-start");
    await synced(0);await click(a,"#room-dialog [data-close]");
    for(const p of clients){
      if(p===b){await click(b,"#tab-board")}
      await click(p,"[data-panel=archive]");await click(p,"#report-on");
    }
    const start=await data(a);

    // Disparo de A. B tira entre los impactos y la armadura.
    await click(a,"[data-tool=move]");await click(a,'#board [data-id="bows"] .body');
    await click(a,"#shoot-open");await click(a,'#board [data-id="target"] .body');
    await click(a,"#shot-review");await a.fill("#shot-dice","30");await step(()=>click(a,"#shot-fire"));
    const shot=(await data(a)).rolls[0];
    assert.equal(shot.shot.source,"bows");assert.ok(shot.exitos>0);
    await click(b,"[data-panel=dice]");await step(()=>click(b,"#dice-roll"));
    await a.waitForFunction(()=>document.querySelector("#shot-review").textContent.includes("6+"));
    await step(()=>click(a,"#shot-review"));
    const save=(await data(b)).rolls[0];
    assert.equal(save.shot.save,true);assert.equal(save.dados.length,shot.exitos);assert.equal(save.objetivo,6);
    await click(a,"#shot-close");

    // Magia desde la unidad roja del móvil y salida de mesa.
    await b.evaluate(()=>hideRoll());
    await click(b,"[data-tool=move]");await click(b,'#board [data-id="target"] .body');
    await click(b,"#magic-open");await click(b,'#board [data-id="bows"] .body');
    await click(b,"#spell-cast");await step(()=>click(b,"#cast-confirm"));
    assert.match((await data(a)).rolls[0].spell.from,/^Alabarderos/);
    await b.evaluate(()=>hideRoll());await click(b,"#spell-cancel");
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
    await step(()=>click(a,"#undo"));
    for(const id of ["a1","a2","b1"])assert.deepEqual(at((await data(b)).pieces,id),at(start.pieces,id));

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
    assert.deepEqual(errors,[]);
    console.log("Duelo PC y móvil: disparo, armadura intercalada, magia, salida, carga apoyada, deshacer y reconexión OK");
  }catch(err){
    for(const p of clients)console.log(await p.evaluate(()=>["room-status","room-message","toast","tool-help"].map(id=>document.getElementById(id)?.textContent)).catch(()=>null));
    throw err;
  }finally{
    await pc.close();await phone.close();server.stop();fs.rmSync(dir,{recursive:true,force:true});
  }
};
