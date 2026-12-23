const assert=require("node:assert/strict");
const serve=require("../server/rooms.cjs");

// Usar la interfaz y el WebSocket del propio servidor, sin el servidor de pruebas de Pages.
module.exports=async function testLan(browser){
  const server=serve();
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/";
  const a=await browser.newPage({viewport:{width:1366,height:900}});
  const b=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true});
  await require("./approve.cjs")(a);
  await require("./approve.cjs")(b);
  const errors=[];
  for(const p of [a,b]){
    p.setDefaultTimeout(5000);
    p.on("pageerror",err=>errors.push(err.message));
    p.on("dialog",d=>d.accept());
  }
  const click=(p,sel)=>p.locator(sel).first().click();
  const sync=rev=>Promise.all([a,b].map(p=>p.waitForFunction(n=>document.querySelector("#room-status").textContent.endsWith("· "+n),rev)));
  const data=p=>p.evaluate(()=>JSON.parse(archive.write(board)).board);
  try{
    await a.goto(url);
    await a.waitForFunction(()=>navigator.serviceWorker.controller);
    for(const sel of ["#tab-board","[data-panel=table]","#add-terrain","[data-panel=archive]","#room-open","#room-empty"])await click(a,sel);
    const shot=async(p,id,name,mask=[])=>{
      if(process.env.WM_GUIDE)await p.locator(id).screenshot({path:"docs/capturas/"+name+".png",mask,maskColor:"#46515b"});
    };
    await a.fill("#room-name","Inés");
    await shot(a,"#room-dialog","crear");
    await click(a,"#room-start");
    await a.waitForSelector("#room-link");
    await shot(a,"#room-dialog","invitar",[a.locator("#room-link")]);
    await b.goto(await a.inputValue("#room-link"));
    await b.fill("#room-name","Leo");
    await shot(b,"#room-dialog","unirse");
    await click(b,"#room-start");await b.waitForSelector("#room-status");
    await click(a,"#room-dialog [data-close]");
    for(const sel of ["#tab-armies","#fill","#list-to-board","#blue"])await click(a,sel);
    await sync(1);
    const blue=(await data(b)).pieces.map(p=>p.id);
    assert.ok(blue.length>0);
    await click(b,"#tab-armies");
    await b.selectOption("#list-army","Enanos");
    for(const sel of ["#fill","#list-to-board","#red"])await click(b,sel);
    await sync(2);
    const armies=await data(a);
    assert.deepEqual(armies.pieces.filter(p=>p.side==="a").map(p=>p.id),blue);
    assert.ok(armies.pieces.some(p=>p.army==="dwarfs"));
    assert.deepEqual(armies,await data(b));
    await click(a,"#fit");
    await click(a,"#room-status");
    await shot(a,"#room-dialog","conectados");
    await click(a,"#room-dialog [data-close]");
    await a.locator(".piece").nth(blue.length-1).click();
    await click(a,"#order-open");await click(a,"#targets label");await click(a,"#command-roll");
    await sync(3);
    const ordered=await data(a);
    assert.equal(ordered.turn.orders.length,1);
    assert.deepEqual(ordered.rolls,(await data(b)).rolls);
    assert.equal(ordered.rolls[0].dados.length,2);
    if(process.env.WM_PREVIEW)await b.screenshot({path:process.env.WM_PREVIEW+"room-mobile.png"});
    await click(a,"#room-status");await click(a,"#room-local");
    await a.waitForSelector("#room-status",{state:"hidden"});
    await a.reload();await click(a,"#tab-board");
    assert.deepEqual(await data(a),ordered);
    const saved=await a.evaluate(()=>JSON.parse(localStorage.getItem("wm-boards")));
    assert.equal(saved.length,2);
    assert.equal(saved[0].pieces.length,1);
    assert.equal(saved[0].pieces[0].kind,"terrain");
    assert.notEqual(saved[0].id,saved[1].id);
    assert.deepEqual(errors,[]);
    console.log("Servidor local, despliegues independientes, mando y copia local OK");
  }catch(err){
    for(const p of [a,b])console.log(await p.evaluate(()=>["room-status","room-message","toast"].map(id=>document.getElementById(id)?.textContent)));
    throw err;
  }finally{await a.close();await b.close();server.stop()}
};
