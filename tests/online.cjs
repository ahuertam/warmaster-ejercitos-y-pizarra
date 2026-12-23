const assert=require("node:assert/strict");
const serve=require("../server/rooms.cjs");
module.exports=async function testOnline(browser,url){
  const server=serve({origins:[new URL(url).origin]});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const ws="ws://127.0.0.1:"+server.address().port+"/rooms";
  const a=await browser.newPage({viewport:{width:1366,height:900}});
  const b=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  for(const p of [a,b]){
    p.setDefaultTimeout(5000);
    p.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
    p.on("dialog",d=>d.accept());
  }
  const click=(p,sel)=>p.locator(sel).first().click();
  const sync=async rev=>Promise.all([a,b].map(p=>p.waitForFunction(n=>document.querySelector("#room-status").textContent.endsWith("· "+n),rev)));
  const data=p=>p.evaluate(()=>JSON.parse(archive.write(board)).board);
  try{
    await a.goto(url);
    await click(a,"#fill");await click(a,"#list-to-board");
    await a.selectOption("#deploy-style","art");
    for(const sel of ["#blue","#tab-armies","#list-to-board","#red","[data-panel=archive]","#room-open"])await click(a,sel);
    await a.evaluate(()=>board.pieces.push(
      mkPiece({id:"blueCharge",side:"a",x:145,y:70}),
      mkPiece({id:"redTarget",side:"b",x:145,y:48,rot:180})
    ));
    await a.fill("#room-url",ws);await a.fill("#room-name","A");
    await click(a,"#room-start");await a.waitForSelector("#room-link");
    const link=await a.inputValue("#room-link");
    await b.goto(link);await b.fill("#room-name","B");await click(b,"#room-start");
    await b.waitForSelector("#room-status");await a.waitForSelector("#room-status.paired");
    assert.equal(new URL(b.url()).hash,"");
    await click(a,"#room-dialog [data-close]");
    assert.deepEqual(await data(a),await data(b));
    assert.ok(await a.locator("#board .piece").first().locator(".miniatures").count()>0);
    assert.equal(await a.inputValue("#army-style-b"),"");
    assert.equal(await b.locator("#board .miniatures").count(),0);
    const box=await a.locator(".piece .body").first().boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await a.mouse.move(x,y);await a.mouse.down();await a.mouse.move(x+55,y-40,{steps:5});
    await b.waitForSelector(".peer-ghost");await a.mouse.up();await sync(1);
    assert.deepEqual(await data(a),await data(b));
    await click(b,"[data-panel=dice]");await click(b,"#dice-roll");await sync(2);
    const faces=p=>p.locator(".die").evaluateAll(ds=>ds.map(d=>+d.dataset.value));
    assert.deepEqual(await faces(a),await faces(b));assert.equal((await faces(a)).length,6);
    await click(a,"#pass-turn");await sync(3);
    await b.reload();await sync(3);
    assert.equal((await data(b)).turn.active,"b");
    await click(b,"#pass-turn");await sync(4);
    assert.deepEqual(await data(a),await data(b));
    await click(a,"[data-tool=measure]");
    await a.locator("#board").click({position:{x:50,y:80}});
    await a.locator("#board").click({position:{x:180,y:140}});
    assert.equal(await b.locator(".peer-signal").count(),0);
    await click(a,"#room-status");await click(a,"#room-share");await b.waitForSelector(".peer-signal");
    await click(b,"#room-status");await click(b,"#room-flip");
    assert.equal(await b.locator("#board.flipped").count(),1);
    await click(a,"[data-tool=move]");await click(a,"[data-panel=table]");
    await click(a,"#tokens button:last-child");await sync(5);
    await click(a,"[data-panel=piece]");await a.selectOption("#objective-side","a");await sync(6);
    await a.fill("#objective-points","45");await a.locator("#objective-points").blur();await sync(7);
    assert.deepEqual(await data(a),await data(b));
    await click(a,"[data-panel=table]");await click(a,"#add-terrain");await sync(8);
    await click(a,"#terrain-lock");await sync(9);
    assert.equal((await data(b)).terrainLocked,true);
    await click(a,"#room-status");await click(a,"#room-remove");
    await b.waitForSelector("#room-status",{state:"hidden"});
    await a.waitForSelector("#room-link");
    assert.notEqual(await a.inputValue("#room-link"),link);
    await b.goto(await a.inputValue("#room-link"));await click(b,"#room-start");
    await b.waitForSelector("#room-status");await sync(9);
    await click(a,"#room-dialog [data-close]");
    await click(b,"[data-panel=table]");await click(b,"#show-grid");await sync(10);
    assert.equal(await a.locator("#board .grid-lines").count(),0);
    assert.equal(await a.getAttribute("#grid-toggle","aria-pressed"),"false");
    assert.deepEqual(await data(a),await data(b));
    await click(a,"[data-tool=charge]");await a.selectOption("#charge-mode","initiative");
    await click(a,'#board [data-id="blueCharge"]');await click(a,'#board [data-id="redTarget"]');
    await click(a,"#charge-go");await sync(11);
    assert.equal((await data(b)).pieces.find(p=>p.id==="blueCharge").maneuver,"initiative");
    assert.deepEqual(await data(a),await data(b));
    await click(a,"#score-open");await click(a,"#setup-score");
    await a.selectOption("#setup-mode","army");
    await click(a,"#setup-begin");await sync(12);
    assert.deepEqual((await data(a)).setup.roll,(await data(b)).setup.roll);
    await click(a,"#setup-stop");await sync(13);
    assert.equal((await data(b)).setup,undefined);
    await click(a,"#room-status");await click(a,"#room-close");
    await b.waitForSelector("#room-status",{state:"hidden"});
    assert.equal((await data(b)).pieces.length,0);
    assert.deepEqual(errors,[]);
    console.log("Sala PC y móvil, dados, turnos y reconexión OK");
  }catch(err){
    for(const p of [a,b])console.log(await p.evaluate(()=>["room-status","room-message","toast"].map(id=>document.getElementById(id)?.textContent)));
    throw err;
  }finally{await a.close();await b.close();server.stop()}
};
