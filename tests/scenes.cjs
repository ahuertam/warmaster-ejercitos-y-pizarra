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
  assert.equal(await page.locator("#scene-list button").count(),16);
  await tap("#scene-apply");
  const game=await state();
  assert.equal(game.w,150);assert.equal(game.h,110);
  assert.deepEqual(game.turn,start.turn);
  assert.deepEqual(game.pieces.filter(p=>p.kind==="unit").map(p=>p.id),start.pieces.map(p=>p.id));
  const citadel=require("../escenarios/ciudadela.json");
  assert.equal(game.pieces.filter(p=>p.kind==="terrain").length,citadel.pieces.length);
  await shot("citadel");
  await tap("[data-panel=table]");
  assert.ok(await page.isChecked("#show-grid"));
  await tap("#show-grid");
  assert.equal(await page.locator("#board .grid-lines").count(),0);
  assert.deepEqual((await state()).pieces,game.pieces);
  await tap("#scenes-open");
  await tap("#scene-save-btn");
  assert.equal(await page.inputValue("#scene-name"),citadel.nombre);
  const download=page.waitForEvent("download");
  await tap("#scene-export");
  const file=await (await download).path();
  const data=JSON.parse(require("node:fs").readFileSync(file,"utf8"));
  assert.equal(data.showGrid,false);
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
  assert.ok(!await page.isChecked("#show-grid"));
  await tap("#show-grid");
  assert.equal(await page.locator("#board .grid-lines").count(),1);
  await tap("#scenes-open");
  await page.setInputFiles("#scene-import",file);
  await page.locator("#scene-list .active").waitFor({state:"detached"});
  await page.locator("#scene-title").filter({hasText:"ciudadela"}).waitFor();
  assert.equal(await page.locator("#scene-map .grid-lines").count(),0);
  await tap("#scene-apply");
  assert.equal((await state()).w,150);
  assert.equal(await page.locator("#board .grid-lines").count(),0);
  await tap("#terrain-lock");await tap("[data-panel=table]");
  await tap("#show-grid");
  assert.equal(await page.locator("#board .grid-lines").count(),1);
  await tap("#scenes-open");
  assert.ok(await page.isDisabled("#scene-apply"));
  await tap("#scenes-dialog [data-close]");
  await tap("[data-tool=move]");
  await tap("#focus-side");
  for(const [width,height] of [[320,568],[390,844],[812,375],[667,375],[568,320],[768,1024]]){
    await page.setViewportSize({width,height});
    await tap("#fit");
    await tap("#grid-toggle");
    assert.equal(await page.locator("#board .grid-lines").count(),0);
    await tap("#grid-toggle");
    assert.ok(await page.isChecked("#show-grid"));
    await shot("battle-"+width);
    const layout=await page.evaluate(()=>{
      const view=id=>document.getElementById(id).getBoundingClientRect();
      return {pageWidth:document.documentElement.scrollWidth,
        toolbar:view("panels").bottom,height:view("board-wrap").height,
        field:document.querySelector(".battlefield").scrollWidth-document.querySelector(".battlefield").clientWidth};
    });
    assert.ok(layout.toolbar<=height+1&&layout.pageWidth<=width&&layout.height>=115&&layout.field<2,JSON.stringify({width,layout}));
  }
  await page.setViewportSize({width:360,height:740});
  await tap("#terrain-lock");
  await tap("[data-panel=table]");await tap("#terrain-art");await tap("#scenes-open");
  await tap("#scene-wm");
  const refs=["WM02","WM04","WM06","WM10","WM11"];
  for(const [i,ref] of refs.entries()){
    await tap("#scene-list button:nth-child("+(i+1)+")");
    assert.ok((await page.textContent("#scene-title")).startsWith(ref));
    assert.ok(await page.locator("#scenes-dialog").evaluate(el=>el.scrollWidth===el.clientWidth));
    if(i===0){
      await shot("wm-mobile");
      if(process.env.WM_GUIDE)await page.screenshot({path:"docs/capturas/wm-mobile.png"});
    }
    await tap("#scene-apply");
    const table=await state();
    assert.equal(table.sceneRef,ref);
    assert.deepEqual(table.pieces.filter(p=>p.kind==="unit").map(p=>p.id),start.pieces.map(p=>p.id));
    if(i===0)assert.equal(table.landscape,"nieve");
    if(ref==="WM06")assert.equal(await page.getAttribute(".deployment-zones circle","r"),"20");
    if(ref==="WM10")assert.equal(await page.getAttribute(".deployment-zones rect","width"),"60");
    await tap("[data-panel=table]");await tap("#scenes-open");
    assert.equal(await page.getAttribute("#scene-wm","aria-pressed"),"true");
    assert.ok((await page.textContent("#scene-title")).startsWith(ref));
    if(process.env.WM_PREVIEW||process.env.WM_GUIDE){
      await page.setViewportSize({width:1366,height:930});
      const folder=process.env.WM_GUIDE?"docs/capturas/":process.env.WM_PREVIEW;
      await page.locator("#scene-map").screenshot({path:folder+ref+".png"});
      await page.setViewportSize({width:360,height:740});
    }
  }
  await tap("#scene-list button:nth-child(2)");await tap("#scene-apply");
  await tap("#tab-armies");await tap("#fill");await tap("#list-to-board");
  assert.match(await page.textContent("#blue"),/izquierda/);
  await tap("#blue");
  assert.ok((await state()).pieces.filter(p=>p.side==="a").every(p=>p.rot===90&&p.x<30));
  await tap("[data-panel=table]");await tap("#scenes-open");await tap("#scene-original");await tap("#scene-apply");
  assert.equal((await state()).sceneRef,undefined);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Escenarios y escala móvil OK");
};
