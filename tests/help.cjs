"use strict";
// Monturas desde la lista y desde la mesa, y ayuda de uso con sus secciones.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>{errors.push("diálogo: "+d.message());d.accept()});
  page.setDefaultTimeout(5000);
  await page.goto(url);
  // Ayuda: resaltada hasta abrirla; los botones «?» abren su sección.
  assert.ok(await page.locator("#help-open.fresh").count());
  await page.click("#help-open");
  assert.match(await page.textContent("#help-content"),/Primeros pasos/);
  assert.ok(await page.locator("#help-nav button").count()>=8);
  await page.click('#help-nav [data-section="room"]');
  assert.match(await page.textContent("#help-content"),/Crear sesión/);
  await page.click("#help-dialog [data-close]");
  await page.waitForSelector("#help-open:not(.fresh)");
  await page.click("#language");await page.click("#help-open");
  assert.match(await page.textContent("#help-content"),/Getting started/);
  await page.click("#help-dialog [data-close]");await page.click("#language");
  // Monturas en la lista del Imperio.
  for(const name of ["General","Héroe","Hechicero"])await page.click('[aria-label="Añadir '+name+'"]');
  await page.waitForSelector("#list-mounts:not([hidden])");
  const options=await page.$$eval('#mount-rows select[data-rider="Héroe"] option',o=>o.map(x=>x.textContent.trim()));
  assert.deepEqual(options,["Sin montura","Grifo · 80 pts"]);
  await page.selectOption('#mount-rows select[data-rider="Hechicero"]',"Altar de guerra");
  assert.match(await page.textContent("#list-units"),/Altar de guerra/);
  assert.match(await page.textContent("#list-warnings"),/necesita Flagelantes/);
  await page.selectOption('#mount-rows select[data-rider="General"]',"Grifo");
  assert.match(await page.textContent("#list-total"),/^\d+/);
  const total=+(await page.textContent("#list-total strong"));
  await page.selectOption('#mount-rows select[data-rider="General"]',"");
  assert.equal(+(await page.textContent("#list-total strong")),total-80);
  assert.doesNotMatch(await page.textContent("#list-units"),/Grifo/);
  await page.click('#list-mounts .help-link');
  assert.match(await page.textContent("#help-content"),/Monturas y objetos mágicos/);
  await page.click("#help-dialog [data-close]");
  // En la mesa, el héroe recibe el grifo desde Pieza y se dibuja montado.
  await page.click("#tab-board");
  await page.evaluate(()=>{loadBoard({w:120,h:90,nombre:"Monturas",pieces:[mkPiece({id:"hero",army:"empire",tipo:"Héroe",label:"Héroe",character:true,x:40,y:40,points:80})]});
    selected="hero";renderBoard();openPanel("piece")});
  await page.waitForSelector("#mount-field:not([hidden])");
  await page.selectOption("#piece-mount","Grifo");
  assert.deepEqual(await page.evaluate(()=>[board.pieces[0].gear,battle.cost(board.pieces[0]),modelOf(board.pieces[0]).id]),
    [[{name:"Grifo",points:80,mount:true}],160,"empire/griffon"]);
  await page.selectOption("#piece-mount","");
  assert.equal(await page.evaluate(()=>board.pieces[0].gear),undefined);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Monturas en lista y mesa, ayuda de uso OK");
};
