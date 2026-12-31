"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1280,height:840}});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("dialog",d=>d.accept());
  page.setDefaultTimeout(7500);
  const click=sel=>page.click(sel);
  const lang=async code=>{await click("#language");await click('[data-locale="'+code+'"]')};
  try{
    await page.goto(url);
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.fill("#list-name","El río de João");
    await click("#fill");
    const list=()=>page.evaluate(()=>JSON.stringify(current));
    const before=await list();
    await lang("pt");
    assert.equal(await list(),before);
    assert.equal(await page.getAttribute("html","lang"),"pt-PT");
    assert.equal(await page.innerText("#tab-armies"),"Exércitos");
    await page.fill("#query","alabardeiros");
    assert.match(await page.innerText("#catalog"),/Alabardeiros/);
    await page.fill("#query","");
    await click("#help-open");
    assert.match(await page.innerText("#help-content"),/Primeiros passos/);
    await click("#help-guide");await page.selectOption("#tutorial-chapter","13");
    assert.match(await page.innerText("#tutorial-text"),/servidor de salas/);
    await page.keyboard.press("Escape");await page.keyboard.press("Escape");
    await click("#list-to-board");await click("#blue");
    await page.selectOption("#find-piece","0");
    assert.match(await page.textContent("#unit-profile"),/Ataques[\s\S]*Armadura[\s\S]*Bases/);
    await click('[data-panel="archive"]');await click("#report-on");
    await click('[data-panel="table"]');
    await page.selectOption("#new-terrain",{label:"Rio"});
    await click("#add-terrain");
    await page.fill("#piece-label","Bosque");
    const board=()=>page.evaluate(()=>JSON.stringify(board));
    const state=await board();
    await lang("en");await lang("es");await lang("pt");
    assert.equal(await board(),state);
    assert.equal(await page.inputValue("#piece-label"),"Bosque");
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("wm-report")).lang),"pt");
    await page.context().setOffline(true);await page.reload();
    assert.equal(await page.innerText("#tab-board"),"Tabuleiro");
    for(const width of [320,375,844,981,1280]){
      await page.setViewportSize({width,height:width===844?390:800});
      for(const tab of ["armies","board"]){
        await click("#tab-"+tab);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&$("language").getBoundingClientRect().right<=innerWidth+1),tab+" PT "+width);
      }
    }
    await lang("es");
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("PT · catálogo, guía, perfil, nombres, informe y móvil sin red OK");
};
