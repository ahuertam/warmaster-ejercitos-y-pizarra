"use strict";
const assert=require("node:assert/strict");
const geo=require("../js/geometry");
const archive=require("../js/archive")(require("../data/armies.json"));
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1250,height:910}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  let accept=false;
  page.on("dialog",d=>accept?d.accept():d.dismiss());
  const click=sel=>page.click(sel);
  const open=async()=>{
    if(!await page.isVisible("#scenes-open"))await click("[data-panel=table]");
    await click("#scenes-open");
    await click("#scene-legend");
    assert.equal(await page.locator("#scene-list button").count(),4);
  };
  const state=()=>page.evaluate(()=>structuredClone(board));
  function check(table,ref){
    assert.equal(table.sceneRef,ref);
    assert.ok(table.pieces.some(p=>p.sceneryAlt));
    assert.equal(table.turn.active,ref<"LF03"?"b":"a");
    const units=table.pieces.filter(p=>p.kind==="unit");
    for(const side of ["a","b"])assert.equal(units.filter(u=>u.side===side).reduce((n,u)=>n+u.points,0),1000);
    for(const [i,p] of units.entries()){
      assert.ok(geo.fits(p,table,true));
      assert.ok((p.side==="a"?table.h-p.y:p.y)+geo.dims(p)[1]/2<=20,ref+" "+p.label);
      assert.ok(!units.slice(i+1).some(q=>geo.overlap(p,q)),ref+" "+p.label);
      assert.ok(!table.pieces.some(q=>q.kind==="terrain"&&q.terrain!=="Carretera"&&geo.overlap(p,q)),ref+" "+p.label+" "+p.x+" "+p.y);
    }
  }
  try{
    await page.goto(url);await click("#tab-board");
    await click("[data-panel=table]");await click("#terrain-art");
    await page.selectOption("#new-terrain","Bosque");await click("#add-terrain");
    const base=await state();
    await page.selectOption("#terrain-variant","alt");
    const alt=await state();
    assert.equal(alt.pieces[0].sceneryAlt,true);
    delete alt.pieces[0].sceneryAlt;assert.deepEqual(alt,base);
    await page.selectOption("#terrain-type","Río");
    assert.ok(await page.isHidden("#terrain-variant"));
    assert.equal((await state()).pieces[0].sceneryAlt,undefined);
    const before=await state();
    await open();await click("#scene-battle");
    assert.deepEqual(await state(),before);
    accept=true;
    for(let i=1;i<=4;i++){
      if(i>1)await open();
      const ref="LF0"+i;
      await click("#scene-list button:nth-child("+i+")");
      if(process.env.WM_GUIDE)await page.locator("#scene-map").screenshot({path:"docs/capturas/"+ref+".png"});
      await click("#scene-battle");
      const b=await state();
      check(b,ref);
      assert.equal(b.terms.limit,i===3?8:6);
      const copy=archive.read(JSON.parse(archive.write(b)));
      check(copy,ref);
    }
    await page.evaluate(()=>$("terrain-art").click());
    assert.equal(await page.locator("#board .scenery-art").count(),0);
    check(await state(),"LF04");
    await click("#tab-solo");
    for(let i=1;i<=4;i++){
      if(i>1)await click("#solo-new");
      await page.selectOption("#solo-challenge","lf0"+i);await click("#solo-start");
      const b=await state();
      assert.ok(b.solo.preparing);
      check(b,"LF0"+i);
    }
    await click("#tab-board");check(await state(),"LF04");
    await page.setViewportSize({width:320,height:680});
    for(const code of ["pt","en","es"]){
      await page.evaluate(lang=>{ $("language").click();document.querySelector('[data-locale="'+lang+'"]').click() },code);
      await open();
      await click("#scene-list button:nth-child(3)");
      assert.match(await page.textContent("#scene-notes"),new RegExp({pt:"^Sul",en:"^South",es:"^Sur"}[code]));
      assert.ok(await page.locator("#scenes-dialog").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await page.keyboard.press("Escape");
    }
    assert.deepEqual(errors,[]);
  }finally{if(errors.length)console.error(errors.slice(0,3));await page.close()}
};
