"use strict";
const assert=require("node:assert/strict"),serve=require("../server/rooms.cjs");
module.exports=async(browser,url)=>{
  const server=serve({origins:[new URL(url).origin]});
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const ws="ws://127.0.0.1:"+server.address().port+"/rooms";
  const errors=[];
  const prep=p=>{
    p.setDefaultTimeout(5000);
    p.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
    p.on("dialog",d=>d.accept());
  };
  const page=await browser.newPage({locale:"es-ES",viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  prep(page);
  const tap=s=>page.tap(s);
  const shot=async(p,id)=>{
    if(process.env.WM_PREVIEW)await p.screenshot({path:process.env.WM_PREVIEW+id+".png"});
  };
  try{
    await page.goto(url);await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.ok(!await page.isChecked("#coach-toggle"));
    await tap("#tab-board");
    await page.evaluate(()=>{
      loadBoard(training.build("shooting").steps[0].before);
      const [a,b]=board.pieces;
      for(const armour of [5,6])recordRoll({dados:[6,5,2],exitos:2,objetivo:5,shot:{source:a.id,target:b.id,armour,range:30,distance:14,from:a.label,to:b.label,save:false}});
      board.rolls=[];hideRoll();renderBoard();
    });
    await tap("#score-open");assert.ok(await page.isHidden("#coach-panel"));await tap("#score-dialog [data-close]");
    await tap(await page.isVisible("#options-open")?"#options-open":"#board-settings");await tap("#coach-toggle");await tap("#options-dialog [data-close]");
    await page.reload();await tap("#tab-board");
    assert.equal(await page.getAttribute("#score-open","data-todo"),"2");
    await tap("#score-open");await shot(page,"coach-panel");
    assert.match(await page.textContent("#coach-panel"),/5\+.*6\+/s);
    await tap("#coach-panel .primary");
    assert.equal(await page.evaluate(()=>board.turn.fire[0].pending),false);
    await page.evaluate(()=>hideRoll());await tap("#score-open");await tap("#coach-panel .quiet");
    assert.ok(await page.isHidden("#coach-panel"));
    await tap("#score-dialog [data-close]");
    await tap("[data-panel=archive]");await tap("#board-clear");await tap("[data-panel=archive]");await tap("#backup-recover");await tap("#archive-accept");
    assert.equal(await page.evaluate(()=>board.pieces[0].label),"Ballesteros");
    const snap=()=>page.evaluate(()=>["wm-board-current","wm-board-solo","wm-report","wm-report-solo"].map(k=>localStorage.getItem(k)));
    const before=await snap();
    await page.context().setOffline(true);
    await page.evaluate(()=>$("help-open").click());await tap("#help-lessons");await tap("[data-mission=flank]");
    await tap("#mission-options button:nth-child(3)");
    await tap("#mission-practice");
    const prac=await (await page.waitForSelector("#practice-sheet iframe")).contentFrame();
    await prac.waitForSelector("#practice-banner");await shot(page,"coach-practice");
    assert.equal(await prac.evaluate(()=>attacker?.label),"Caballeros");
    await prac.tap('[data-id="lesson-flank-1"]');await prac.tap("#charge-detail");
    await prac.waitForSelector("#coach-paths button");await shot(page,"coach-paths");
    await prac.tap("#coach-paths button");await prac.tap("#charge-go");await prac.tap("#practice-repeat");
    assert.equal(await prac.evaluate(()=>board.pieces[1].x),64);
    await prac.tap("#practice-leave");await page.waitForSelector("#practice-sheet",{state:"detached"});
    assert.deepEqual(await snap(),before);
    await page.context().setOffline(false);await page.reload();await tap("#tab-board");
    await tap("#options-open");await tap("#coach-toggle");await tap("#options-dialog [data-close]");
    assert.ok(!await page.evaluate(()=>coach.enabled()));
    await page.evaluate(()=>{
      loadBoard(training.build("flank").steps[0].before);
      resetSelection("charge");selectAttacker(board.pieces[1]);enemy=board.pieces[0];renderBoard(false);
    });
    await tap("#charge-detail");assert.ok(await page.isHidden("#coach-paths"));
    await tap("#maneuver-dialog [data-close]");await tap('[data-tool="move"]');
    await page.evaluate(()=>loadBoard(training.build("shooting").steps[0].before));
    await tap("[data-panel=table]");await tap("#scenes-open");await tap("#cost-scene");await tap("#scene-apply");
    assert.equal(await page.evaluate(()=>board.cost.ids.length),2);
    await page.evaluate(()=>{
      for(let i=0;i<4;i++)dispatch("pass");
      Object.assign(board.pieces[0],{x:55,y:60});renderBoard();
    });
    await tap("#pass-turn");await tap("#score-open");await tap("#cost-box summary");
    assert.match(await page.textContent("#cost-box"),/50\/500/);
    await shot(page,"coach-score");await tap("#score-dialog [data-close]");
    await tap("[data-panel=archive]");await tap("#room-open");await page.fill("#room-url",ws);
    await page.uncheck("#room-empty");await tap("#room-start");await tap("#watch-enable");
    await page.waitForSelector("#watch-link");
    const guest=await browser.newPage({locale:"pt-PT"});prep(guest);
    await guest.goto(await page.inputValue("#watch-link"));await guest.click("#watch-enter");
    await guest.waitForSelector("#watch-board .piece",{state:"attached"});
    await guest.click("#watch-plus");await shot(guest,"coach-spectator");
    assert.equal(await guest.textContent("#watch-fit"),"150%");
    await tap("#watch-revoke");await guest.waitForFunction(()=>!document.querySelector("#watch-board .piece"));
    await guest.close();assert.deepEqual(errors,[]);
    console.log("Asistente opcional, armadura, recuperación, práctica sin red, recorridos, objetivos y espectador OK");
  }finally{await page.close();server.stop()}
};
