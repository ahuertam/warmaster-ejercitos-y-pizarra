"use strict";
const assert=require("node:assert/strict"),serve=require("../server/rooms.cjs");
module.exports=async(browser,url)=>{
  const server=serve({origins:[new URL(url).origin]});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const pages={},errors=[];
  const sides=["d","c","b","a"];
  for(const side of sides){
    const p=pages[side]=await browser.newPage(side==="c"?{viewport:{width:375,height:812},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:900}});
    p.setDefaultTimeout(12000);
    p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());
  }
  const {a,b,c,d}=pages;
  await c.addInitScript(()=>localStorage.setItem("wm-language","pt"));
  await b.addInitScript(()=>localStorage.setItem("wm-language","en"));
  const wait=async n=>Promise.all(sides.map(side=>pages[side].waitForFunction(n=>$("room-status").textContent.endsWith("· "+n),n)));
  const all=fn=>Promise.all(sides.map(s=>fn(pages[s],s)));
  try{
    await d.goto(url);await d.click("#tab-board");
    await d.selectOption("#players","4");await d.check("#sequential");await d.check("#sharedCommand");
    await d.click("[data-panel=archive]");await d.click("#room-open");
    await d.fill("#room-url","ws://127.0.0.1:"+server.address().port+"/rooms");
    await d.selectOption("#room-side","d");await d.check("#room-secret");await d.check("#room-empty");
    await d.click("#room-start");await d.waitForSelector("#room-link");
    const links=await d.locator("[data-slot]").evaluateAll(list=>Object.fromEntries(list.map(i=>[i.dataset.slot,i.value])));
    assert.deepEqual(Object.keys(links).sort(),["a","b","c"]);
    assert.equal(new Set(Object.values(links)).size,3);
    await Promise.all(["c","b","a"].map(async s=>{
      await pages[s].goto(links[s]);await pages[s].fill("#room-name",s);await pages[s].click("#room-start");
    }));
    for(let i=0;i<3;i++)await d.click("#proposal-yes");
    await d.waitForSelector("#room-invite",{state:"hidden"});
    await d.click("#room-dialog [data-close]");
    await c.evaluate(()=>$("atlas-on").click());
    assert.deepEqual(await all(p=>p.getAttribute("html","lang")),["es","pt-PT","en","es"]);
    await all(async(p,s)=>{
      await p.waitForSelector("#secret-ready");
      assert.equal(await p.evaluate(()=>online.side),s);
      await p.evaluate(s=>{
        const i=battle.players.indexOf(s),x=30+i*30,y=i%2?25:90;
        board.pieces.push(mkPiece({id:s,side:s,x,y,label:"Troop-"+s}),mkPiece({id:"l"+s,side:s,x,y:y+5,label:"Leader-"+s,character:true,tipo:"General",mando:"9"}));
        renderBoard();
      },s);
      await p.waitForFunction(()=>online.secret.version===1);
      const exported=await p.evaluate(()=>JSON.parse(archive.write(board)).board);
      assert.deepEqual(exported.pieces.map(q=>q.side),[s,s]);
    });
    for(const p of [c,b,a]){
      await p.click("#secret-ready");await p.waitForFunction(()=>online.secret?.ready);
    }
    await c.reload();await c.waitForFunction(()=>online.secret?.ready);
    assert.equal(await c.evaluate(async()=>{await battleAtlas.ready();return battleAtlas.book.pages.length}),0);
    assert.doesNotMatch(await c.evaluate(()=>localStorage.getItem("wm-report")),/Troop-|Leader-/);
    assert.deepEqual(await c.evaluate(()=>board.pieces.map(t=>t.id)),["c","lc"]);
    await c.click("#hud-army");
    assert.equal(await c.locator("#hud-list .hud-troop").count(),2);
    await c.click("#hud-roster [data-close]");
    await c.click("[data-tool=measure]");
    await c.evaluate(()=>{tapBoard({x:12,y:12});tapBoard({x:13,y:14})});
    assert.ok(await c.isHidden("#hud-share"));
    await c.click("[data-tool=move]");
    await d.click("#secret-ready");await wait(1);
    assert.equal(await c.evaluate(async()=>{await battleAtlas.ready();return battleAtlas.book.pages.length}),1);
    await all(async p=>assert.equal(await p.evaluate(()=>board.pieces.length),8));
    const order=(p,s,target)=>p.evaluate(({s,target})=>online.send({type:"order",leader:"l"+s,ids:[target],base:9,adjustment:0,dense:false,override:true}),{s,target});
    // Todos los jugadores deben ver el selector de fase junto al relevo, incluso a pantalla completa.
    for(const [width,height] of [[320,568],[375,812],[981,768],[1366,768]]){
      const p=width<500?c:d;
      await p.setViewportSize({width,height});
      for(const full of [false,true]){
        const ok=await p.evaluate(full=>{
          wideTable(full);
          const m=$("matchbar"),t=$("turn-controls"),phase=$("phase").getBoundingClientRect();
          return phase.width>=80&&phase.right<innerWidth&&m.scrollWidth<=m.clientWidth+1&&t.scrollWidth<=t.clientWidth+1;
        },full);
        assert.ok(ok,"Fase y relevo en sala de cuatro a "+width+" px, ampliada="+full);
      }
      await p.evaluate(()=>wideTable(false));
    }
    await order(a,"a","c");await wait(2);
    await a.click("#handoff");await wait(3);
    await order(c,"c","a");await wait(4);
    await c.click("#pass-turn");await wait(5);
    await order(b,"b","b");await wait(6);
    await b.click("#handoff");await wait(7);
    await order(d,"d","d");await wait(8);
    await d.evaluate(()=>{hideRoll();online.send({type:"patch",put:[],remove:[],meta:{sharedCommand:false}})});
    await a.waitForSelector("#proposal-yes");
    assert.ok(await b.isHidden("#proposal-yes"));
    await a.click("#proposal-yes");await wait(9);
    await c.reload();await wait(9);
    const snapshots=await all(p=>p.evaluate(()=>JSON.parse(archive.write(board)).board));
    for(const board of snapshots)assert.deepEqual(board,snapshots[0]);
    assert.deepEqual(errors,[]);
  }finally{server.stop();await all(p=>p.close())}
  console.log("Cuatro plazas, enlaces simultáneos, planes, turnos aliados, aprobación y reconexión OK");
};
