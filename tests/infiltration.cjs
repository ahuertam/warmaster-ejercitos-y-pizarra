"use strict";
// Infiltración: desplegar desde Reservas, ordenar desde un personaje lejano y volver si falla.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>{errors.push("diálogo: "+d.message());d.accept()});
  await page.goto(url);await page.click("#tab-board");
  await page.evaluate(()=>{
    loadBoard({w:180,h:120,nombre:"Infiltración",pieces:[mkPiece({id:"hero",army:"dwarfs",tipo:"Héroe",label:"Héroe",x:10,y:110,character:true,mando:"8"})]});
    board.reserves=[mkPiece({id:"rng",army:"dwarfs",tipo:"Infantería",label:"Montaraces",x:160,y:20,stands:3})];
    renderBoard();openPanel("table");
  });
  assert.match(await page.textContent("#reserve-list button"),/Infiltración/);
  await page.click("#reserve-list button");
  await page.waitForSelector("#toast:not([hidden])");
  assert.match(await page.textContent("#toast"),/Infiltración: colócala/);
  assert.equal(await page.evaluate(()=>board.pieces.find(p=>p.id==="rng").infiltrating),true);
  assert.equal(await page.evaluate(()=>JSON.parse(archive.write(board)).board.pieces.find(p=>p.id==="rng").infiltrating),true,"se guarda la marca");
  // La orden desde el héroe, a más de su alcance, no avisa de alcance y no aplica terreno denso.
  await page.evaluate(()=>{selected="hero";renderBoard(false)});
  await page.evaluate(()=>openOrder());
  await page.check('#targets input[value="rng"]');await page.check("#dense");
  const text=await page.textContent("#calculation");
  assert.match(text,/Infiltración/);assert.doesNotMatch(text,/Terreno −1|Fuera del alcance/);
  await page.fill("#modifier","-12");await page.dispatchEvent("#modifier","input");
  await page.click("#command-roll");
  await page.evaluate(()=>hideRoll());
  assert.match(await page.textContent("#toast"),/La infiltración ha fallado/);
  assert.equal(await page.evaluate(()=>board.pieces.some(p=>p.id==="rng")),false);
  assert.equal(await page.evaluate(()=>board.reserves.map(p=>[p.id,!!p.infiltrating]).join()),"rng,false");
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Infiltración desde reservas OK");
};
