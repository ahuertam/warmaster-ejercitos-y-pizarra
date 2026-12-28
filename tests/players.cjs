"use strict";
// Hasta cuatro jugadores: selector en Mesa, botones de aliados, reparto de la franja y marcador por equipo.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  page.setDefaultTimeout(5000);
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("wm-board-current")));
  await page.goto(url);
  await page.click("#fill");
  // Con dos jugadores no hay botones de aliados.
  await page.click("#list-to-board");
  assert.ok(await page.locator("#green").isHidden());
  await page.click("#blue");
  await page.click("[data-panel=table]");
  await page.selectOption("#players","4");
  assert.ok(await page.locator("#players-hint").isVisible());
  await page.click("#realign");
  assert.ok((await state()).pieces.filter(p=>p.side==="a").every(p=>p.x<90));
  await page.click("#tab-armies");await page.click("#list-to-board");
  assert.ok(await page.locator("#green").isVisible()&&await page.locator("#purple").isVisible());
  await page.click("#green");
  // Al redesplegar Azul con aliados, Azul ocupa su mitad de la franja.
  await page.click("#tab-armies");await page.click("#list-to-board");await page.click("#blue");
  const b=await state();
  assert.equal(b.players,4);
  const blue=b.pieces.filter(p=>p.side==="a"),green=b.pieces.filter(p=>p.side==="c");
  assert.ok(blue.length&&green.length);
  // Azul ocupa la mitad izquierda de su franja y Verde la derecha, ambos abajo.
  assert.ok(blue.every(p=>p.x<b.w/2),"Azul a la izquierda");
  assert.ok(green.every(p=>p.x>b.w/2&&p.y>b.h/2),"Verde a la derecha y abajo");
  await page.click("#score-open");
  assert.match(await page.textContent("#score-results"),/Azul \+ Verde/);
  await page.click("#score-dialog [data-close]");
  // Volver a dos jugadores avisa de las tropas de Verde sin borrarlas.
  await page.click("[data-panel=table]");await page.selectOption("#players","2");
  assert.equal((await state()).players,undefined);
  assert.ok((await state()).pieces.some(p=>p.side==="c"));
  await page.click("#scenes-open");
  await page.locator("#scene-list button").last().click();await page.click("#scene-apply");
  assert.equal((await state()).alliedLayout,"corners");
  assert.equal((await state()).players,4);
  assert.equal(await page.locator("#board .deployment-zones rect").count(),4);
  await page.evaluate(()=>{selected=board.pieces.find(p=>p.side==="a").id;renderBoard(false);$("casualty").click()});
  await page.click("#score-open");await page.selectOption("[data-killer]","d");
  assert.match(await page.textContent("#player-results"),/Morado · Bajas causadas 1/);
  assert.equal((await state()).fallen[0].killedBy,"d");
  assert.deepEqual(errors,[]);
  await page.close();
};
