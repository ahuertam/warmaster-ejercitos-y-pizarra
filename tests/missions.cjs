"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises");
const archive=require("../js/archive")(require("../data/armies.json"));
module.exports=async(browser,url)=>{
  const errors=[];
  let downloaded;
  for(const [lang,width,height] of [["es",1280,900],["pt",375,812],["en",320,568]]){
    const mobile=width<600;
    const p=await browser.newPage({locale:"es-ES",viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    p.setDefaultTimeout(5000);
    p.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
    await p.addInitScript(lang=>localStorage.setItem("wm-language",lang),lang);
    const click=sel=>mobile?p.tap(sel):p.click(sel);
    const shot=async n=>{
      if(!process.env.WM_PREVIEW)return;
      await p.locator("#missions").screenshot({path:process.env.WM_PREVIEW+"training-"+lang+"-"+n+".png"});
    };
    await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller);
    const state=()=>p.evaluate(()=>[JSON.stringify(board),...["wm-board-current","wm-board-solo","wm-report","wm-report-solo"].map(k=>localStorage.getItem(k))]);
    if(lang==="es"){
      await p.evaluate(()=>{$("terrain-art").checked=true;$("unit-style").value="art"});
      await click("#fill");await click("#list-to-board");await click("#blue");await click("[data-panel=archive]");await click("#report-on");
      await click("[data-panel=table]");await click("#scenes-open");
    }else if(lang==="pt")await click("#tab-solo");
    else await click("#help-open");
    const start=await state();
    await p.evaluate(()=>localStorage.setItem("wm-training-v1",'["bad-id","bad-id"]'));
    await click(lang==="es"?"#scene-lessons":lang==="pt"?"#solo-lessons":"#help-lessons");
    await shot("home");
    assert.equal(await p.locator("#mission-list button").count(),8);
    assert.match(await p.textContent("#mission-title"),/0\/8/);
    await click('[data-mission="initiative"]');
    await shot("first");
    const separated=()=>p.locator("#mission-map text, #mission-pins button").evaluateAll(nodes=>{
      const bounds=nodes.filter(n=>n.matches("button")||n.textContent.endsWith(" cm")).map(n=>n.getBoundingClientRect());
      return bounds.every((a,i)=>bounds.slice(i+1).every(b=>
        a.right<b.left||b.right<a.left||a.bottom<b.top||b.bottom<a.top));
    });
    assert.ok(await separated(),"Medidas de iniciativa legibles · "+lang);
    await click('#mission-pins button:nth-child(3)');
    assert.match(await p.textContent("#mission-feedback"),lang==="es"?/otra vez/:lang==="pt"?/outra vez/:/Try again/);
    await click("#mission-reset");
    assert.equal(await p.textContent("#mission-feedback"),"");
    const answers=[[1,2],[2,0,1],[2,0],[1,0,2],[0,2,1],[2,0],[1,2],[0,2,1]];
    for(const [i,sequence] of answers.entries()){
      for(const [j,n] of sequence.entries()){
        assert.ok(await p.locator("#missions").evaluate(el=>el.scrollWidth<=el.clientWidth+1),lang+" "+i);
        if(!j&&[1,2,5].includes(i))await shot(i);
        if(i===4&&!j)assert.ok(await separated(),"Medidas de tiro legibles · "+lang);
        if(i===1&&j===1){
          await click("#mission-hint");assert.ok(await p.textContent("#mission-feedback"));
          assert.ok(await p.locator("#mission-options button:first-child").evaluate(el=>el===document.activeElement));
        }
        const pins=await p.locator("#mission-pins button").count();
        assert.ok(await p.locator("#mission-chart").evaluate(map=>{
          const box=map.getBoundingClientRect();
          return [...map.querySelectorAll("button")].every(b=>{
            const r=b.getBoundingClientRect();
            return r.left>=box.left&&r.right<=box.right&&r.top>=box.top&&r.bottom<=box.bottom;
          });
        }),"Pines dentro del mapa "+lang+" "+i);
        if(i===0&&!j)await click('#mission-map [data-answer="1"]');
        else if(i===1&&j===1&&!mobile)await p.keyboard.press("Enter");
        else await click((pins?"#mission-pins":"#mission-options")+" button:nth-child("+(n+1)+")");
        await p.waitForSelector("#mission-next");
        if([[1,1],[2,0],[5,0],[6,0]].some(([m,k])=>i===m&&j===k)){
          assert.ok(await p.locator("#mission-slider").evaluate(el=>{
            const r=el.getBoundingClientRect();
            return el===document.activeElement&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
          }),"Control visible "+lang+" "+i);
          if(!mobile&&i===2)await p.keyboard.press("Home");
          else await p.locator("#mission-slider").evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event("input"))},({1:36,2:-90,5:-37,6:2})[i]);
          assert.match(await p.textContent("#mission-reading"),({1:/9/,2:/−?90°/,5:/37°/,6:/\+0/})[i]);
          assert.ok(await p.getAttribute("#mission-slider","aria-valuetext"));
        }
        if(i===6&&j===1)await shot("loss");
        if(i===5&&!j)await shot("beam");
        if(await p.isVisible("#mission-restore")){
          await click("#mission-restore");assert.ok(await p.isHidden("#mission-restore"));
        }
        if(i===2&&j===1&&lang==="es"){
          const ready=p.waitForEvent("download");await click("#mission-file");
          downloaded=await fs.readFile(await (await ready).path());
          assert.equal(archive.read(JSON.parse(downloaded)).pieces[1].x,64);
        }
        await click("#mission-next");
      }
    }
    assert.equal(await p.locator("#mission-list .complete").count(),8);
    assert.deepEqual(await state(),start);
    await p.setViewportSize({width:568,height:320});
    await click('[data-mission="orders"]');
    await click("#mission-options button:nth-child(3)");await click("#mission-next");
    await click("#mission-reset");await click("#mission-index");
    assert.equal(await p.locator("#mission-list .complete").count(),8);
    await p.setViewportSize({width,height});
    await click("#missions [data-close]");
    if(lang==="es"){
      await click("#scenes-dialog [data-close]");
      await click("#language");await click('[data-locale="en"]');
      await click("#help-open");await click("#help-lessons");
      assert.match(await p.textContent("#mission-title"),/Training missions.*8\/8/);
      await p.context().setOffline(true);await p.reload();
      await click("#help-open");await click("#help-lessons");
      assert.equal(await p.locator("#mission-list .complete").count(),8);
      await click('[data-mission="flank"]');await click("#mission-index");
      await click("#missions [data-close]");await click("#help-dialog [data-close]");
      await click("#tab-board");await click("[data-panel=archive]");
      await p.setInputFiles("#board-import",{name:"flank.warmaster.json",mimeType:"application/json",buffer:downloaded});
      await click("#archive-accept");
      const [enemy,horse]=archive.read(JSON.parse(downloaded)).pieces;
      await click("[data-tool=charge]");
      await click('[data-id="'+horse.id+'"]');await click('[data-id="'+enemy.id+'"]');
      await click("#charge-go");
      assert.equal(await p.evaluate(()=>geometry.separation(board.pieces[0],board.pieces[1])),0);
      await click("#undo");
      assert.equal(await p.evaluate(()=>board.pieces[1].x),horse.x);
    }
    await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log("8 misiones · 20 decisiones · ES, EN, PT, móvil, JSON, progreso y mesa aislada sin red OK");
};
