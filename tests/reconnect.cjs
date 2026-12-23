"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const serve=require("../server/rooms.cjs");
const {once}=require("node:events");
module.exports=async function testReconnect(browser,url){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"wm-link-"));
  const launch=async port=>{
    const server=serve({dir,origins:[new URL(url).origin]});
    server.listen(port,"127.0.0.1");
    await once(server,"listening");
    return server;
  };
  let server=await launch(0);
  const port=server.address().port;
  const a=await browser.newPage({viewport:{width:1366,height:900}});
  const b=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await require("./approve.cjs")(a);
  await require("./approve.cjs")(b);
  const clients=[a,b],errors=[];
  for(const p of clients){
    p.setDefaultTimeout(5000);
    p.on("pageerror",err=>errors.push(err.message));
    p.on("dialog",d=>d.accept());
  }
  const click=(p,sel)=>p.locator(sel).first().click();
  const data=p=>p.evaluate(()=>JSON.parse(archive.write(board)).board);
  const both=fn=>Promise.all(clients.map(fn));
  const synced=async rev=>both(p=>p.waitForFunction(n=>document.querySelector("#room-status").textContent.endsWith("· "+n),rev));
  const interrupt=async()=>{
    const closed=once(server,"close");
    server.stop();await closed;
    await both(p=>p.waitForFunction(()=>document.querySelector("#room-status").textContent==="Reconectando"));
  };
  const recover=async rev=>{
    const started=performance.now();
    server=await launch(port);
    await synced(rev);
    const elapsed=performance.now()-started;
    assert.ok(elapsed<5000);
    console.log("Recuperada revisión",rev,"en",Math.round(elapsed),"ms");
    assert.deepEqual(await data(a),await data(b));
  };
  try{
    await a.goto(url);
    for(const sel of ["#fill","#list-to-board","#blue","#tab-armies","#list-to-board","#red","[data-panel=archive]","#room-open"])await click(a,sel);
    await a.fill("#room-url","ws://127.0.0.1:"+port+"/rooms");
    await click(a,"#room-start");await a.waitForSelector("#room-link");
    await b.goto(await a.inputValue("#room-link"));await click(b,"#room-start");await synced(0);
    await click(a,"#room-dialog [data-close]");
    const initial=await data(a);
    const box=await a.locator(".piece .body").first().boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await a.mouse.move(x,y);await a.mouse.down();await a.mouse.move(x+55,y-40,{steps:5});
    await b.waitForSelector(".peer-ghost");
    await interrupt();
    await a.mouse.up();
    assert.deepEqual(await data(a),initial);
    await recover(0);
    await click(a,"[data-panel=dice]");await click(a,"#dice-roll");
    await synced(1);await interrupt();
    const rolled=(await data(b)).rolls;
    assert.equal(rolled.length,1);
    await recover(1);
    assert.deepEqual((await data(a)).rolls,rolled);
    await click(a,"#pass-turn");await synced(2);
    await interrupt();await recover(2);
    assert.equal((await data(a)).turn.passed,1);
    assert.deepEqual(errors,[]);
  }finally{
    await both(p=>p.close());server.stop();fs.rmSync(dir,{recursive:true,force:true});
  }
};
