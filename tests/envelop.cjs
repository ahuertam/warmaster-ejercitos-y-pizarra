"use strict";
// Envolvente: tras cargar por el flanco, las peanas sueltas giran y tocan al enemigo; deshacer la revierte.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>{errors.push("diálogo: "+d.message());d.accept()});
  await page.goto(url);await page.click("#tab-board");
  await page.evaluate(()=>{
    loadBoard({w:120,h:90,nombre:"Envolvente",pieces:[
      mkPiece({id:"foe",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:50,stands:3,side:"b"}),
      mkPiece({id:"att",army:"empire",tipo:"Infantería",label:"Caballeros",x:53,y:50,rot:90,stands:3})]});
    board.pieces.find(p=>p.id==="att").maneuver="order";
    selected="att";renderBoard();openPanel("piece");
  });
  await page.waitForSelector("#piece-envelop",{state:"visible"});
  await page.click("#piece-envelop");
  const after=await page.evaluate(()=>{const p=board.pieces.find(q=>q.id==="att");
    return {formation:p.formation,touch:geometry.stands(p).every(s=>geometry.separation(s,board.pieces[0])<1e-6),
      tiles:document.querySelectorAll('[data-id="att"] g[transform*="rotate"]').length}});
  assert.deepEqual(after,{formation:"posed",touch:true,tiles:3});
  assert.match(await page.textContent("#toast"),/Envolvente · 2 Peanas/);
  assert.ok(await page.isHidden("#piece-envelop"),"una sola envolvente");
  assert.equal(await page.evaluate(()=>archive.read(JSON.parse(archive.write(board))).pieces.find(p=>p.id==="att").poses.length),3);
  await page.click("#undo");
  assert.deepEqual(await page.evaluate(()=>{const p=board.pieces.find(q=>q.id==="att");return [p.formation,p.poses===undefined]}),["line",true]);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Envolvente tras la carga OK");
};
