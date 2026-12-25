"use strict";
// Pestaña Solo: nueva partida, turno de la máquina, pasar turno, deshacer y mesa separada de Pizarra.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  page.setDefaultTimeout(60000);
  const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await page.goto(url);
  await page.evaluate(()=>localStorage.setItem("wm-solo-speed",JSON.stringify("instant")));
  await page.reload();
  // Una mesa en Pizarra que Solo no debe tocar.
  await page.click("#fill");await page.click("#list-to-board");await page.click("#blue");
  const pizarra=(await read("wm-board-current")).pieces.length;
  await page.click("#tab-solo");
  assert.ok(await page.locator("#solo-dialog[open]").count());
  await page.selectOption("#solo-mine","current");
  await page.selectOption("#solo-cpu-army","Orcos y Goblins");
  await page.selectOption("#solo-level","recluta");
  await page.selectOption("#solo-starter","b");
  await page.selectOption("#solo-scene","none");
  await page.fill("#solo-seed","42");
  if(process.env.WM_PREVIEW)await page.locator("#solo-dialog").screenshot({path:process.env.WM_PREVIEW+"solo-setup.png"});
  await page.click("#solo-start");
  // La máquina empieza: juega su turno y lo pasa.
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("wm-board-solo"))?.turn.active==="a");
  const first=await read("wm-board-solo");
  assert.equal(first.solo.level,"recluta");assert.equal(first.solo.seed,42);
  assert.ok(first.pieces.some(p=>p.side==="b")&&first.pieces.some(p=>p.side==="a"));
  assert.ok(first.solo.log.length>2,"la máquina explica sus jugadas");
  assert.match(await page.textContent("#solo-status"),/tu turno/);
  assert.equal((await read("wm-board-current")).pieces.length,pizarra,"la mesa de Pizarra no cambia");
  if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"solo.png"});
  // Pasar el turno: la máquina vuelve a jugar y se puede deshacer su turno.
  await page.click("#pass-turn");
  await page.waitForFunction(()=>{const b=JSON.parse(localStorage.getItem("wm-board-solo"));return b.turn.active==="a"&&b.turn.round===2});
  assert.ok(await page.locator("#solo-undo").isVisible());
  const played=await read("wm-board-solo");
  await page.click("#solo-undo");
  // Vuelve a tu turno, antes de pasar, con los controles activos.
  const undone=await read("wm-board-solo");
  assert.equal(undone.turn.active,"a");assert.equal(undone.turn.round,1);
  assert.ok(await page.isEnabled("#pass-turn"));
  // Al pasar de nuevo, la máquina repite exactamente el mismo turno.
  await page.click("#pass-turn");
  await page.waitForFunction(()=>{const b=JSON.parse(localStorage.getItem("wm-board-solo"));return b.turn.active==="a"&&b.turn.round===2});
  const replay=await read("wm-board-solo");
  assert.deepEqual(replay.pieces,played.pieces);
  assert.deepEqual(replay.solo.log.map(l=>l.text),played.solo.log.map(l=>l.text));
  // Pizarra y Solo conservan cada una su mesa.
  await page.click("#tab-board");
  assert.ok(await page.locator("#solo-bar").isHidden());
  assert.equal(await page.evaluate(()=>board.pieces.length),pizarra);
  await page.click("#tab-solo");
  assert.ok(await page.locator("#solo-bar").isVisible());
  assert.ok(await page.evaluate(()=>!!board.solo));
  // Exportar e importar conserva los ajustes de Solo.
  const back=await page.evaluate(()=>{const raw=JSON.parse(localStorage.getItem("wm-board-solo"));return createArchive(DATA).read({format:"warmaster-battle",version:1,board:raw}).solo});
  assert.equal(back.seed,42);
  // Desafío: rival, escenario y condiciones fijados.
  await page.click("#solo-new");
  await page.selectOption("#solo-challenge","circulo-de-piedras");
  assert.ok(await page.isHidden("#solo-rival"));
  assert.match(await page.textContent("#solo-challenge-info"),/Condes Vampiro/);
  await page.selectOption("#solo-mine","random");
  await page.fill("#solo-seed","");
  await page.click("#solo-start");
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("wm-board-solo"))?.solo?.challenge==="circulo-de-piedras");
  const challenge=await read("wm-board-solo");
  assert.equal(challenge.solo.seed,404);
  assert.equal(challenge.solo.level,"veterano");
  assert.equal(challenge.sceneName,"El círculo de piedras");
  assert.equal(challenge.pieces.filter(p=>p.side==="b"&&p.label==="Esqueletos").length,6);
  await page.click("#solo-new");
  await page.selectOption("#solo-challenge","");
  assert.ok(!(await page.isHidden("#solo-rival")));
  await page.click("#solo-dialog [data-close]");
  // 2 contra 2 con aliado máquina: Rojo y Morado juegan solos; Verde juega con su botón.
  await page.click("#solo-new");
  await page.selectOption("#solo-mine","random");
  await page.selectOption("#solo-seats","ally");
  await page.selectOption("#solo-level","general");
  await page.selectOption("#solo-starter","b");
  await page.selectOption("#solo-points","1000");
  await page.fill("#solo-seed","7");
  await page.click("#solo-start");
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("wm-board-solo"))?.turn.active==="a");
  const allies=await read("wm-board-solo");
  assert.equal(allies.players,4);
  assert.deepEqual(allies.solo.cpu,["c","b","d"]);
  for(const side of ["a","b","c","d"])assert.ok(allies.pieces.some(p=>p.side===side),side);
  assert.match(await page.textContent("#solo-run"),/Verde/);
  await page.click("#solo-run");
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem("wm-board-solo")).solo.log.length>n,allies.solo.log.length);
  assert.equal((await read("wm-board-solo")).turn.active,"a","el aliado no pasa el turno");
  assert.deepEqual(errors,[]);
  await page.close();
  // Móvil: la barra de Solo cabe y la pestaña está en la cabecera.
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errs=[];phone.on("pageerror",e=>errs.push(e.message));
  await phone.goto(url);
  await phone.evaluate(()=>{localStorage.setItem("wm-solo-speed",JSON.stringify("instant"))});
  await phone.reload();
  await phone.click("#tab-solo");
  await phone.selectOption("#solo-mine","random");await phone.fill("#solo-seed","3");
  await phone.click("#solo-start");
  await phone.waitForSelector("#solo-bar:not([hidden])");
  const bar=await phone.locator("#solo-bar").boundingBox();
  assert.ok(bar.width<=390,"la barra cabe en 390 px");
  if(process.env.WM_PREVIEW)await phone.screenshot({path:process.env.WM_PREVIEW+"solo-mobile.png"});
  assert.deepEqual(errs,[]);
  await phone.close();
};
