"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"hud-"+n+".png"})};
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const field=async()=>{await settle();return page.locator("#board").boundingBox()};
  async function switchTo(value){
    await page.click("#options-open");
    await page.selectOption("#hud-style",value);
    await page.click("#options-dialog [data-close]");
    assert.equal(await page.evaluate(()=>document.body.classList.contains("hud")),value==="tactical");
  }
  try{
    await page.goto(url);await page.click("#tab-board");
    assert.equal(await page.inputValue("#hud-style"),"tactical");
    await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Mesa",pieces:[
      mkPiece({id:"bows",army:"empire",tipo:"Infantería",label:"Ballesteros",x:90,y:70,stands:3,points:55}),
      mkPiece({id:"target",army:"empire",tipo:"Infantería",label:"Alabarderos",x:90,y:54,stands:3,side:"b",rot:180})]}));
    await page.click("#hud-army");await page.fill("#hud-search","balles");
    assert.equal(await page.locator("#hud-list .hud-troop").count(),1);
    await page.click("#hud-list .hud-troop");
    assert.equal(await page.evaluate(()=>selected),"bows");
    await page.click("#shoot-open");await page.tap('[data-id="target"]');
    const before=await page.evaluate(()=>JSON.stringify(board));
    await switchTo("classic");
    assert.ok(await page.evaluate(()=>$("shot-options").parentElement.matches(".battlefield")&&aim.id==="target"));
    await switchTo("tactical");
    assert.ok(await page.evaluate(()=>$("hud-body").contains($("shot-options"))&&aim.id==="target"));
    assert.equal(await page.evaluate(()=>JSON.stringify(board)),before);
    await page.click("#shot-close");
    await page.click("#hud-place");
    await page.fill("#hud-dx","250");
    assert.ok(await page.isDisabled("#hud-apply"));
    await page.fill("#hud-dx","10");await page.fill("#hud-dy","-5");await page.click("#hud-apply");
    assert.ok(await page.evaluate(()=>selPiece().x===100&&selPiece().y===65));
    await page.click("#undo");
    assert.ok(await page.evaluate(()=>selPiece().x===90&&selPiece().y===70));
    await page.click("#hud-place");await page.click("#hud-pick");
    const table=await field();
    await page.touchscreen.tap(table.x+table.width/2,table.y+table.height/2);
    assert.ok(await page.isVisible("#hud-place-dialog"));
    assert.ok(Math.abs(+await page.inputValue("#hud-dy")+10)<1);
    await page.click("#hud-place-dialog [data-close]");
    assert.equal(await page.evaluate(()=>selPiece().y),70);
    await page.click("#hud-expand");assert.ok(await page.isVisible("#hud-body"));
    await page.keyboard.press("Escape");assert.equal(await page.getAttribute("#hud-expand","aria-expanded"),"false");
    await page.click('[data-tool="measure"]');
    for(const i of [0,1]){
      await page.click("#hud-army");await page.locator("#hud-list .hud-troop").nth(i).click();
    }
    assert.ok(await page.evaluate(()=>tool==="measure"&&measurePts.length===2&&geometry.distance(...measurePts)===16));
    await page.evaluate(()=>{$("new-terrain").value="Carretera";beginTrace();tracePoint({x:10,y:15});tracePoint({x:35,y:20})});
    await page.click("#hud-army");await page.locator("#hud-list .hud-troop").first().click();
    assert.ok(await page.evaluate(()=>tool==="route"&&tracing.points.length===2));
    await page.click("#route-cancel");
    await page.click("#language");await page.click('[data-locale="en"]');assert.match(await page.textContent("#hud-style"),/Classic/);await page.click("#language");await page.click('[data-locale="es"]');
    for(const [width,height,k] of [[320,568,1],[375,812,1],[390,844,3],[568,320,1],[844,390,1],[768,1024,1],[1024,768,1],[1366,768,1],[1920,1080,1]]){
      await page.setViewportSize({width,height});await settle();
      await page.evaluate(zoom=>{resetSelection();renderBoard(false);setZoom(zoom,{x:90,y:60})},k);
      const box=await field();
      const check=async name=>{
        const current=await field();
        for(const key of ["x","y","width","height"])assert.ok(Math.abs(current[key]-box[key])<=1,width+" "+name+" "+key+" "+JSON.stringify([box,current]));
        const layout=await page.evaluate(()=>{
          const m=$("matchbar"),b=$("hud-body"),w=$("board-wrap").getBoundingClientRect();
          return [document.documentElement.scrollWidth-innerWidth,m.scrollWidth-m.clientWidth,b.scrollWidth-b.clientWidth,Math.round(100*w.height*w.width/innerWidth/innerHeight)];
        });
        await shot(width+"-"+name);
        assert.ok(layout.slice(0,3).every(n=>n<3),width+" "+name+" overflow "+layout);
      };
      await page.tap('[data-id="bows"]');await check("select");
      await page.click("#shoot-open");await page.tap('[data-id="target"]');await check("shot");
      await page.click("#shot-close");await page.click("#magic-open");await page.tap('[data-id="target"]');await check("spell");
      assert.ok(await page.isEnabled("#spell-cast"));
      await page.click('[data-tool="move"]');await page.click('[data-tool="charge"]');
      await page.tap('[data-id="target"]');await check("charge");
      await page.click('[data-tool="move"]');
    }
    await page.click("#hud-army");await page.click("#hud-list button[title^='Centrar unidad']");
    assert.ok(await page.evaluate(()=>zoom>=2));
    await switchTo("classic");await page.reload();await page.click("#tab-board");
    assert.equal(await page.inputValue("#hud-style"),"classic");
    assert.equal(await page.locator("#hud-context:visible").count(),0);
    await switchTo("tactical");await page.reload();await page.click("#tab-board");
    assert.equal(await page.inputValue("#hud-style"),"tactical");
    await page.setViewportSize({width:375,height:812});
    await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Mesa",pieces:[58,62].map(y=>
      mkPiece({id:"row"+y,army:"empire",tipo:"Infantería",label:"Ballesteros",x:90,y,stands:3}))}));
    const gap=await field();
    await page.touchscreen.tap(gap.x+gap.width/2,gap.y+gap.height/2);
    const choices=page.locator("#hud-roster[open] .hud-troop");
    assert.equal(await choices.count(),2);
    assert.match(await choices.last().textContent(),/↓/);
    await choices.last().click();
    assert.equal(await page.evaluate(()=>selected),"row62");
    await page.evaluate(()=>wideTable(true));
    for(const style of ["classic","tactical"]){
      await page.click("#board-settings");await page.selectOption("#hud-style",style);
      await page.click("#options-dialog [data-close]");
      assert.ok(await page.evaluate(()=>document.body.classList.contains("wide-table")&&selected==="row62"));
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("HUD táctico y clásico, cámara estable en nueve formatos y ajustes locales OK");
};
