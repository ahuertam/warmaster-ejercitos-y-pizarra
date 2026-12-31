"use strict";
// Pestaña Solo: nueva partida, turno de la máquina, pasar turno, deshacer y mesa separada de Pizarra.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1200,height:900}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  page.setDefaultTimeout(60000);
  const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await page.goto(url);
  await page.evaluate(()=>localStorage.setItem("wm-solo-speed",JSON.stringify("slow")));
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
  await page.check("#solo-battle-plans");
  if(process.env.WM_PREVIEW)await page.locator("#solo-dialog").screenshot({path:process.env.WM_PREVIEW+"solo-setup.png"});
  await page.click("#solo-start");
  // El turno de la máquina queda en espera incluso al volver de otra pestaña.
  assert.ok(await page.isVisible("#solo-ready"));
  assert.ok(await page.isDisabled("#pass-turn"));
  assert.ok(await page.evaluate(()=>board.pieces.some(p=>p.side==="b"&&p.brigade)&&!board.pieces.some(p=>p.side==="a"&&p.brigade)));
  const ids=await page.evaluate(()=>board.pieces.filter(p=>p.side==="a"&&battle.eligible(p)).slice(0,2).map(p=>p.id));
  await page.click("#solo-brigade");
  for(const id of ids)await page.click('#board [data-id="'+id+'"]');
  await page.click("#form-brigade");
  await page.click("#ranks-open");await page.selectOption("#ranks-kind","1");
  await page.check("#ranks-fit");
  if(process.env.WM_PREVIEW)await page.locator("#ranks-dialog").screenshot({path:process.env.WM_PREVIEW+"solo-ranks.png"});
  await page.click("#ranks-apply",{timeout:3000});
  await page.click("#tab-board");await page.click("#tab-solo");
  const deployed=await read("wm-board-solo");
  assert.ok(deployed.solo.preparing&&deployed.turn.active==="b"&&!deployed.turn.orders.length);
  const pair=ids.map(id=>deployed.pieces.find(p=>p.id===id));
  assert.ok(pair[0].brigade&&pair[0].brigade===pair[1].brigade);
  assert.ok(Math.abs(pair[0].x-pair[1].x)<.001);
  await page.evaluate(()=>setZoom(5,{x:90,y:60}));
  const camera=()=>page.evaluate(()=>[zoom,$("board-wrap").scrollLeft,$("board-wrap").scrollTop]);
  const view=await camera();
  await page.evaluate(()=>$("atlas-on").click());
  await page.click("#solo-ready");
  // La ficha también queda bloqueada si cambia de contenedor durante el turno automático.
  await page.click("#solo-pause");
  assert.ok(await page.evaluate(()=>soloUI.busy()&&$("hud-context").inert));
  for(let i=0;i<6&&!await page.locator("#board .solo-focus").count();i++)await page.click("#solo-step");
  await page.waitForFunction(()=>zoom<=2&&!!document.querySelector("#board .solo-focus"));
  assert.ok(await page.evaluate(()=>{
    const r=$("board-wrap").getBoundingClientRect();
    const p=document.querySelector("#board .solo-focus").getBoundingClientRect();
    return p.right>=r.left&&p.left<=r.right&&p.top<=r.bottom&&p.bottom>=r.top;
  }));
  if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"solo-camera.png"});
  await page.uncheck("#solo-follow");
  assert.deepEqual(await camera(),view);
  await page.check("#solo-follow");
  assert.ok((await camera())[0]<=2);
  for(const style of ["classic","tactical"]){
    await page.click("#options-open");await page.selectOption("#hud-style",style);
    await page.click("#options-dialog [data-close]");
    assert.ok(await page.evaluate(()=>["unit-strip","guide","charge-go","hud-home"].every(id=>$(id).closest("[inert]"))));
  }
  await page.selectOption("#solo-speed","instant");
  await page.click("#solo-pause");
  // La máquina empieza: juega su turno y lo pasa.
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("wm-board-solo"))?.turn.active==="a");
  assert.ok(await page.evaluate(()=>!$("view-board").querySelector("[inert]")));
  assert.equal((await camera())[0],5);
  const first=await read("wm-board-solo");
  const album=()=>page.evaluate(async()=>{await battleAtlas.ready();return battleAtlas.book.pages.map(p=>p.events.map(e=>e.kind))});
  const captured=await album();
  assert.ok(captured.length>=2&&captured.flat().length>0,JSON.stringify(captured));
  assert.ok(!await read("wm-report"));
  assert.ok(!first.solo.preparing&&first.pieces.find(p=>p.id===ids[0]).brigade===pair[0].brigade);
  assert.ok(first.battlePlans && first.rolls.some(r=>r.command?.planBonus===1));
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
  assert.deepEqual(await album(),captured);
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
  // Campaña: no se salta de capítulo antes de ganar el anterior.
  await page.click("#solo-new");
  assert.ok(await page.locator('#solo-challenge option[value="alianza-pasos"]').evaluate(o=>o.disabled&&o.textContent.includes("🔒")));
  await page.click("#solo-dialog [data-close]");
  await page.evaluate(()=>store.set("wm-solo-won",["alianza-hielo"]));
  await page.click("#solo-new");await page.selectOption("#solo-challenge","alianza-pasos");
  await page.selectOption("#solo-prepare","guide");await page.check("#solo-react");await page.click("#solo-start");
  await page.waitForSelector("#setup-dialog[open]");
  await page.selectOption("#setup-mode","scouts");await page.click("#scout-suggest");await page.click("#setup-begin");
  await page.waitForSelector("#setup-live");
  assert.ok(await page.evaluate(()=>board.players===4&&board.solo.preparing&&board.setup.scouts.some(s=>s.side==="d")));
  await page.click("#setup-start-a");
  assert.ok(await page.evaluate(()=>board.solo.react&&!board.solo.preparing&&!board.setup&&board.turn.active==="a"));
  await page.click("#solo-new");await page.selectOption("#solo-prepare","quick");await page.uncheck("#solo-react");
  await page.selectOption("#solo-challenge","");await page.click("#solo-dialog [data-close]");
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
  // En móvil la barra empieza plegada en una línea y el estado la despliega.
  assert.ok(await phone.evaluate(()=>$("solo-bar").classList.contains("folded")));
  assert.ok(await phone.isHidden("#solo-new"));
  await phone.tap("#solo-toggle");
  assert.ok(await phone.isVisible("#solo-new"));
  assert.equal(await phone.getAttribute("#solo-toggle","aria-expanded"),"true");
  await phone.tap("#solo-toggle");
  assert.ok(await phone.isHidden("#solo-new"));
  assert.ok(await phone.isVisible("#solo-brigade")&&await phone.isVisible("#solo-ready"));
  assert.ok(await phone.evaluate(()=>zoom>1&&$("turn-controls").hidden));
  await phone.tap("#solo-brigade");
  assert.equal(await phone.evaluate(()=>tool),"brigade");
  await phone.tap("#cancel-brigade");
  if(process.env.WM_PREVIEW)await phone.screenshot({path:process.env.WM_PREVIEW+"solo-mobile.png"});
  assert.deepEqual(errs,[]);
  await phone.close();
};
