const assert=require("node:assert/strict");

module.exports=async function testScenes(browser,url){
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("dialog",dialog=>dialog.accept());
  const tap=sel=>page.tap(sel);
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("wm-board-current")));
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+n+".png"})};
  await page.goto(url);
  for(const sel of ["#fill","#list-to-board","#blue","#tab-armies","#list-to-board","#red"])await tap(sel);
  await page.locator("#turn-controls").waitFor();
  const start=await state();
  const troops=page.locator("#board .piece");
  // El borde decorativo queda fuera de las medidas de la peana.
  const width=async()=>troops.nth(1).locator(".body").evaluate(el=>el.getBBox().width*el.getScreenCTM().a);
  const zoomed=await width();
  await shot("deployed");
  await tap('[data-tool="measure"]');
  const field=await page.locator("#board-wrap").boundingBox();
  const step=Math.round(zoomed*10/12);
  for(const x of [80,80+step])await page.touchscreen.tap(x,Math.floor(field.y+field.height/2));
  const measured=await page.textContent("#measure-readout");
  assert.ok(Math.abs(parseFloat(measured)-10)<.1,JSON.stringify({measured,step,zoomed,field,errors}));
  await tap('[data-tool="move"]');
  await tap("#fit");
  const fit=await width();
  assert.ok(zoomed>fit*2);
  assert.deepEqual(await state(),start);
  await tap("#focus-side");
  await tap("[data-panel=table]");
  await shot("sheet");
  await tap("#scenes-open");
  await tap("#scene-list button:nth-child(3)");
  await shot("gallery");
  assert.equal(await page.locator("#scene-list button").count(),4);
  await tap("#scene-apply");
  const game=await state();
  assert.equal(game.w,150);assert.equal(game.h,110);
  assert.deepEqual(game.turn,start.turn);
  assert.deepEqual(game.pieces.filter(p=>p.kind==="unit").map(p=>p.id),start.pieces.map(p=>p.id));
  const citadel=require("../escenarios/ciudadela.json");
  assert.equal(game.pieces.filter(p=>p.kind==="terrain").length,citadel.pieces.length);
  await shot("citadel");
  await tap("[data-panel=table]");await tap("#scenes-open");
  await tap("#scene-save-btn");
  assert.equal(await page.inputValue("#scene-name"),citadel.nombre);
  const download=page.waitForEvent("download");
  await tap("#scene-export");
  const file=await (await download).path();
  const data=JSON.parse(require("node:fs").readFileSync(file,"utf8"));
  assert.deepEqual(data.pieces,citadel.pieces);
  assert.ok(data.pieces.every(p=>p.kind==="terrain"));
  await tap("#scenes-dialog [data-close]");
  if(!await page.isVisible("#size-open"))await tap("[data-panel=table]");
  await tap("#size-open");await page.fill("#size-w","210");await page.fill("#size-h","135");
  await tap("#size-form button");
  assert.equal((await state()).w,210);
  await page.reload();await tap("#tab-board");
  await tap("[data-panel=table]");
  assert.equal(await page.inputValue("#board-size"),"210x135");
  await tap("#scenes-open");
  await page.setInputFiles("#scene-import",file);
  await page.locator("#scene-title").filter({hasText:"ciudadela"}).waitFor();
  await tap("#scene-apply");
  assert.equal((await state()).w,150);
  await tap("#terrain-lock");await tap("[data-panel=table]");await tap("#scenes-open");
  assert.ok(await page.isDisabled("#scene-apply"));
  await tap("#scenes-dialog [data-close]");
  await tap("[data-tool=move]");
  await tap("#focus-side");
  for(const [width,height] of [[320,568],[390,844],[812,375],[667,375],[568,320],[768,1024]]){
    await page.setViewportSize({width,height});
    await tap("#fit");
    await shot("battle-"+width);
    const layout=await page.evaluate(()=>{
      const view=id=>document.getElementById(id).getBoundingClientRect();
      return {pageWidth:document.documentElement.scrollWidth,
        toolbar:view("panels").bottom,height:view("board-wrap").height,
        field:document.querySelector(".battlefield").scrollWidth-document.querySelector(".battlefield").clientWidth};
    });
    assert.ok(layout.toolbar<=height+1&&layout.pageWidth<=width&&layout.height>=115&&layout.field<2,JSON.stringify({width,layout}));
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Escenarios y escala móvil OK");
};
