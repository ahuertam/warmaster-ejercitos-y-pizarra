"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const cd=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cd.send("Input.dispatchTouchEvent",{type,touchPoints});
  const ratio=()=>page.evaluate(()=>zoom);
  const pos=async()=>page.evaluate(()=>{
    const r=$("board-wrap").getBoundingClientRect();
    return {x:r.x+r.width*.55,y:r.y+r.height*.5};
  });
  const point=coords=>page.evaluate(({x,y})=>svgPoint({clientX:x,clientY:y}),coords);
  try{
    await page.goto(url);await page.click("#tab-board");
    await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Zoom",pieces:[mkPiece({x:90,y:60,id:"test"})]}));
    await page.waitForFunction(()=>$("board").clientWidth>200);
    const xy=await pos(),from=await point(xy);
    await page.mouse.move(xy.x,xy.y);await page.mouse.wheel(0,-150);
    await page.waitForFunction(()=>zoom>1);
    const to=await point(xy);
    assert.ok(Math.hypot(from.x-to.x,from.y-to.y)<.35);
    await page.mouse.wheel(0,200);await page.waitForFunction(()=>zoom===1);
    await page.setViewportSize({width:375,height:812});
    await page.click("#fit");
    await page.waitForFunction(()=>$("board").clientWidth<=375);
    const before=await page.evaluate(()=>JSON.stringify(board));
    for(const mode of ["move","measure"]){
      await page.click('[data-tool="'+mode+'"]');await page.click("#fit");
      const b=await page.locator("#board").boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
      const pinch=(type,a,c)=>touch(type,{x:a,y,id:1},{x:c,y,id:2});
      await pinch("touchStart",x,x+50);
      await pinch("touchMove",x-55,x+105);
      await page.waitForFunction(()=>zoom>2);
      await pinch("touchMove",x,x+40);
      await touch("touchEnd");
      assert.equal(await ratio(),1);
      assert.equal(await page.evaluate(()=>JSON.stringify(board)),before);
      assert.equal(await page.evaluate(()=>measurePts.length),0);
    }
    await page.tap('[data-tool="move"]');await page.tap('[data-id="test"]');
    assert.equal(await page.evaluate(()=>selected),"test");
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("Rueda con anclaje y gesto táctil sin alterar peanas ni medidas OK");
};
