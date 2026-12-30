"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true});
  const errors=[];
  page.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
  page.setDefaultTimeout(5000);
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"facing-"+n+".png"})};
  const state=()=>page.evaluate(()=>board.pieces.map(({x,y,rot,spent})=>({x,y,rot,spent})));
  try{
    await page.goto(url);await page.click("#tab-board");
    for(const [width,height,style,touch] of [[1366,900,"tactical",false],[375,812,"tactical",true],[844,390,"classic",true],[320,568,"tactical",true]]){
      await page.setViewportSize({width,height});
      await page.evaluate(style=>{
        hud.apply(style);
        const unit=(id,x)=>mkPiece({id,x,y:60,label:"Alabarderos",tipo:"Infantería",brigade:"group",stands:3,spent:3,pace:20});
        loadBoard({w:180,h:120,nombre:"Giro",pieces:[unit("first",90),unit("second",102)]});
        setZoom(3,board.pieces[0]);
      },style);
      await page.waitForTimeout(140);
      const old=await state();
      const double=async()=>{
        const b=await page.locator('#board .piece[data-id="first"] .body').first().boundingBox();
        const x=b.x+b.width/2,y=b.y+b.height/2;
        if(touch){await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y)}
        else await page.mouse.dblclick(x,y);
        await page.waitForSelector("#facing-dialog[open]",{timeout:2000}).catch(async e=>{
          await shot("fail");
          console.log({width,height,x,y},await page.evaluate(()=>[selected,tool,zoom]));throw e;
        });
      };
      await double();
      const dial=await page.locator("#facing-ring").boundingBox();
      const x=dial.x+dial.width*.92,y=dial.y+dial.height/2;
      if(touch)await page.touchscreen.tap(x,y);
      else {
        await page.mouse.move(dial.x+dial.width/2,dial.y+12);await page.mouse.down();
        await page.mouse.move(x,y,{steps:10});await page.mouse.up();
      }
      assert.equal(await page.textContent("#facing-value"),"90°");
      assert.deepEqual(await state(),old,"previsualizar no mueve la brigada");
      await shot(width);
      await page.click("#facing-cancel");
      await page.waitForFunction(()=>!$("facing-dialog").open);
      assert.deepEqual(await state(),old);
      await double();
      if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
      await page.click("#facing-more");assert.equal(await page.textContent("#facing-value"),"91°");
      await page.click("#facing-less");await page.click("#facing-ok");
      const next=await state();
      assert.equal(next[0].rot,90);
      assert.equal(next[1].rot,90);
      assert.ok(Math.abs(next[1].y-next[0].y-12)<1e-6&&next[1].spent>3);
      assert.equal(await page.evaluate(()=>zoom),3);
      await page.click("#undo");
      assert.deepEqual(await state(),old);
      await page.click("#redo");assert.deepEqual(await state(),next);
    }
    await page.evaluate(()=>{$("board").classList.add("flipped");$("hud-wheel").click()});
    const box=await page.locator("#facing-ring").boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+10);
    assert.equal(await page.textContent("#facing-value"),"180°");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.textContent("#facing-value"),"181°");
    await page.keyboard.press("Escape");
    assert.equal((await state())[0].rot,90);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("Orientación · rueda, doble toque, brigada, cancelación, giro de vista y deshacer OK");
};
