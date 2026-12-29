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
    await page.tap('[data-tool="move"]');
    const unit=await page.locator('[data-id="test"]').boundingBox();
    const tap={x:unit.x+unit.width/2,y:unit.y+unit.height/2,id:1};
    await touch("touchStart",tap);await touch("touchMove",{...tap,x:tap.x+2});await touch("touchEnd");
    assert.equal(await page.evaluate(()=>JSON.stringify(board)),before,"el temblor de un toque no mueve la unidad");
    assert.equal(await page.evaluate(()=>selected),"test");
    // Mantener el dedo sobre la unidad no debe cambiar la escala ni la posición del SVG.
    // Comprobar píxeles reales, no solo el porcentaje del control de zoom.
    const rect=()=>page.locator("#board").boundingBox();
    const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
    for(const [width,height,k,brigade] of [[844,390,1,false],[375,812,1,false],[320,568,3,false],[844,390,2,true]]){
      await page.setViewportSize({width,height});
      await page.evaluate(({k,brigade})=>{
        const pieces=[mkPiece({x:90,y:60,id:"test",label:"Ballesteros",tipo:"Infantería",army:"empire",stands:3})];
        if(brigade){
          pieces[0].brigade="pair";
          pieces.push(mkPiece({x:102,y:60,id:"ally",brigade:"pair",stands:3}));
        }
        pieces.push(mkPiece({id:"rival",x:90,y:20,side:"b",stands:3}));
        loadBoard({w:180,h:120,nombre:"Zoom",pieces});
        setZoom(k,pieces[0]);
      },{k,brigade});
      await settle();
      const svg=await rect(),x=svg.x+svg.width/2,y=svg.y+svg.height/2;
      const stable=async()=>{
        await settle();
        const actual=await rect();
        for(const key of ["x","y","width","height"])assert.ok(Math.abs(actual[key]-svg[key])<1,
          width+" px · "+key+" "+svg[key]+" → "+actual[key]);
        assert.equal(await ratio(),k);
      };
      if(brigade){
        // Pasar de arrastrar a ampliar cancela la intención, incluso con una brigada.
        const original=await page.evaluate(()=>JSON.stringify(board));
        await touch("touchStart",{x,y,id:1});
        await touch("touchMove",{x:x+16,y,id:1});
        await stable();
        await touch("touchStart",{x:x+16,y,id:1},{x:x+90,y,id:2});
        await touch("touchMove",{x:x-10,y,id:1},{x:x+105,y,id:2});
        await page.waitForFunction(k=>zoom>k,k);
        await touch("touchEnd");
        assert.equal(await page.evaluate(()=>JSON.stringify(board)),original);
        assert.equal(await page.evaluate(()=>selected),null);
        await page.evaluate(k=>setZoom(k,board.pieces[0]),k);
        await stable();
      }
      await touch("touchStart",{x,y,id:1});
      await stable();
      await touch("touchMove",{x:x+35,y,id:1});
      await stable();
      await touch("touchMove",{x:x+55,y,id:1});
      await stable();
      await touch("touchEnd");
      const state=await page.evaluate(()=>({selected,x:board.pieces[0].x,y:board.pieces[0].y,ally:board.pieces[1].x}));
      assert.equal(state.selected,"test");
      assert.ok(Math.abs((state.x-90)*svg.width/180-55)<1&&Math.abs(state.y-60)<.1,"destino bajo el dedo");
      if(brigade)assert.ok(Math.abs(state.ally-state.x-12)<.001);
      assert.ok(await page.isVisible("#unit-strip"));
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("Rueda, cámara estable al arrastrar y pinza sin alterar peanas ni medidas OK");
};
