"use strict";
// Monturas desde la lista y desde la mesa, y ayuda de uso con sus secciones.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:850}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>{errors.push("diálogo: "+d.message());d.accept()});
  page.setDefaultTimeout(5000);
  await page.goto(url);
  const movies=[];
  page.on("request",req=>{if(req.url().endsWith(".mp4"))movies.push(req.url())});
  // Ayuda: resaltada hasta abrirla; los botones «?» abren su sección.
  assert.ok(await page.locator("#help-open.fresh").count());
  await page.click("#help-open");
  assert.match(await page.textContent("#help-content"),/Primeros pasos/);
  await page.click("#help-guide");
  assert.equal(await page.locator("#tutorial-chapter option").count(),16);
  await page.selectOption("#tutorial-chapter","13");
  assert.match(await page.innerText("#tutorial-text"),/servidor de salas/);
  await page.locator("#tutorial-shot").evaluate(img=>img.decode());
  assert.deepEqual(movies,[],"la guía no descarga el vídeo");
  await page.click("#tutorial-next");
  assert.match(await page.innerText("#tutorial-text"),/JSON/);
  await page.keyboard.press("Escape");
  assert.ok(await page.isVisible("#help-dialog"));
  assert.ok(await page.locator("#help-nav button").count()>=8);
  await page.click('#help-nav [data-section="room"]');
  assert.match(await page.textContent("#help-content"),/Crear sesión/);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.section),"room","el botón conserva el foco");
  await page.click("#help-dialog [data-close]");
  await page.waitForSelector("#help-open:not(.fresh)");
  await page.click("#language");await page.click('[data-locale="en"]');await page.click("#help-open");
  assert.match(await page.textContent("#help-content"),/Getting started/);
  await page.click("#help-dialog [data-close]");await page.click("#language");await page.click('[data-locale="es"]');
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
  // Una montura ya en la lista sin asignar se reutiliza; retirar al personaje retira su montura.
  await page.click('[aria-label="Añadir Grifo"]');
  const before=+(await page.textContent("#list-total strong"));
  await page.selectOption('#mount-rows select[data-rider="Héroe"]',"Grifo");
  assert.equal(+(await page.textContent("#list-total strong")),before);
  // A 2000 puntos, dos grifos como máximo: el tercer personaje lo ve desactivado.
  await page.selectOption('#mount-rows select[data-rider="General"]',"Grifo");
  assert.equal(await page.$eval('#mount-rows select[data-rider="Hechicero"] option[value="Grifo"]',o=>o.disabled),true);
  page.removeAllListeners("dialog");page.on("dialog",d=>d.accept());
  await page.click('[aria-label="Quitar Héroe"]');
  assert.equal(await page.evaluate(()=>current.unidades.find(u=>u.nombre==="Grifo")?.cantidad),1);
  await page.selectOption('#mount-rows select[data-rider="General"]',"");
  assert.equal(await page.evaluate(()=>current.unidades.find(u=>u.nombre==="Grifo")),undefined);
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
  // Música: botón de la cabecera, en bucle, sincronizado con el de Dados y recordado.
  await page.evaluate(()=>{document.getElementById("music").volume=0});
  await page.click("#music-quick");
  await page.waitForFunction(()=>!music.paused&&$("music-quick").getAttribute("aria-pressed")==="true",null,{timeout:15000});
  assert.deepEqual(await page.evaluate(()=>[music.loop,$("music-quick").getAttribute("aria-pressed"),$("music-toggle").textContent,store.get("wm-music")]),
    [true,"true","Pausar música",true]);
  await page.click("#music-quick");
  await page.waitForFunction(()=>$("music-quick").getAttribute("aria-pressed")==="false");
  assert.deepEqual(await page.evaluate(()=>[music.paused,$("music-quick").getAttribute("aria-pressed"),store.get("wm-music")]),[true,"false",false]);
  // En la pizarra del móvil, Opciones sigue en la cabecera y da acceso a sonido, ayuda y listas.
  await page.setViewportSize({width:390,height:844});
  await page.click("#tab-board");
  assert.ok(await page.isVisible("#options-open")&&await page.isVisible("#music-quick"));
  await page.click("#options-open");
  for(const id of ["music-toggle","music-volume","music-track","dice-sound","animate-roll","options-help","options-lists"])
    assert.ok(await page.isVisible("#"+id),id);
  await page.click("#options-help");
  await page.waitForSelector("#help-dialog[open]");
  assert.equal(await page.evaluate(()=>$("options-dialog").open),false);
  await page.click("#help-dialog [data-close]");
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Monturas en lista y mesa, ayuda de uso y música OK");
};
