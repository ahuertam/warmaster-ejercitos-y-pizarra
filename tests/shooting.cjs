const assert=require("node:assert/strict");
module.exports=async function shooting(browser,url){
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",error=>{console.log(error);errors.push(error.message)});
  page.setDefaultTimeout(9000);
  const tap=sel=>page.tap(sel);
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+n+".png"})};
  await page.goto(url);
  await tap("#tab-board");
  await page.evaluate(()=>loadBoard({w:120,h:90,nombre:"Tiro",pieces:[
    mkPiece({id:"bows",army:"empire",tipo:"Infantería",label:"Ballesteros",x:60,y:57,stands:3,points:55}),
    mkPiece({id:"target",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:29,stands:3,side:"b",rot:180})]}));
  await tap('[data-id="bows"]');
  assert.match(await page.textContent("#strip-stats"),/3\/1/);
  await shot("profile-phone");
  await tap("#profile-open");assert.match(await page.textContent("#profile-dialog"),/Armadura/);
  await tap("#profile-dialog [data-close]");
  await tap("#shoot-open");await tap('[data-id="target"]');
  assert.match(await page.textContent("#shot-summary"),/3\/3/);
  await shot("shot-phone");
  await tap("#language");await shot("shot-en");await tap("#language");
  await tap("#shot-review");
  assert.equal(await page.inputValue("#shot-dice"),"3");
  await tap("#shot-fire");
  assert.equal(await page.locator(".die").count(),3);
  assert.equal(await page.evaluate(()=>archive.read(JSON.parse(archive.write(board))).rolls[0].shot.distance),26);
  await page.evaluate(()=>hideRoll());
  await tap("#shot-close");
  await tap("#magic-open");
  await tap('[data-id="target"]');
  assert.equal(await page.isEnabled("#spell-cast"),true);
  await tap("#spell-cast");await tap("#cast-confirm");
  assert.equal(await page.evaluate(()=>board.rolls[0].spell.from.startsWith("Ballesteros")),true);
  await page.evaluate(()=>hideRoll());
  await tap("#spell-cancel");
  assert.equal(await page.evaluate(()=>selected),"bows");
  await page.setViewportSize({width:320,height:568});
  await tap('[data-id="bows"]');
  await shot("profile-320");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Disparo, armadura y retroceso con dados fijados: tres 6, ninguna salvación y retroceso de 18 cm.
  await page.setViewportSize({width:375,height:812});
  await page.evaluate(()=>{hideRoll();loadBoard({w:120,h:90,nombre:"Retroceso",pieces:[
    mkPiece({id:"bows",army:"empire",tipo:"Infantería",label:"Ballesteros",x:60,y:57,stands:3}),
    mkPiece({id:"target",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:29,stands:3,side:"b",rot:180,defended:true})]})});
  await tap('[data-id="bows"]');await tap("#shoot-open");await tap('[data-id="target"]');
  await tap("#shot-review");assert.equal(await page.inputValue("#shot-hit"),"5","posición defendida");
  await page.evaluate(()=>{Math.random=()=>.99});await tap("#shot-fire");await page.evaluate(()=>hideRoll());
  await page.evaluate(()=>{Math.random=()=>0});await tap("#shot-review");await page.evaluate(()=>hideRoll());
  assert.equal(await page.textContent("#shot-drive"),"Retroceso 2D6","la posición defendida ignora un impacto");
  await page.evaluate(()=>{Math.random=()=>.99});await tap("#shot-drive");await page.evaluate(()=>hideRoll());
  const back=await page.evaluate(()=>board.rolls[0]);
  assert.deepEqual(back.drive,{unit:"target",actor:"Alabarderos",ignored:1,full:back.drive.full});
  assert.match(await page.textContent("#dice-result"),/Retroceso · Alabarderos · 12(\.0)? cm · Impactos ignorados 1 · Confundida/);
  assert.ok(await page.isHidden("#shot-drive"),"un solo retroceso por disparo");
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Perfil táctil, disparo por peana y magia desde la unidad OK");
};
