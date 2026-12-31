"use strict";
const assert=require("node:assert/strict");
const serve=require("../server/rooms.cjs");
module.exports=async browser=>{
  const server=serve({});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const page=await browser.newPage({locale:"es-ES",viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(9500);
  const errors=[],movies=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",req=>{if(req.url().endsWith(".mp4"))movies.push(req.url())});
  try{
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    const canPlay=await page.evaluate(()=>!!$("tutorial-video").canPlayType("video/mp4"));
    for(const [lang,start,heading] of [["en",393,"Invite an opponent"],["pt",397,"Convide o adversário"],["es",393,"Invita al rival"]]){
      const suffix=lang==="es"?"":"-"+lang;
      const path="assets/tutorial/warmaster"+suffix;
      await page.click("#language");await page.click('[data-locale="'+lang+'"]');
      await page.click("#help-open");
      const count=movies.length;
      await page.click("#help-guide");
      assert.equal(await page.getAttribute("#tutorial-download","href"),path+".mp4");
      assert.equal(await page.getAttribute("#tutorial-subtitles","href"),path+".srt");
      assert.equal(await page.locator("#tutorial-chapter option").count(),16);
      for(let i=0;i<16;i++){
        await page.selectOption("#tutorial-chapter",String(i));
        const shot=page.locator("#tutorial-shot");
        await shot.evaluate(img=>img.decode());
        assert.ok(await shot.isVisible());
        assert.ok((await shot.getAttribute("src")).endsWith(suffix+".jpg"));
        assert.equal(await shot.getAttribute("src"),await page.getAttribute("#tutorial-zoom","href"));
      }
      assert.equal(movies.length,count);
      await page.selectOption("#tutorial-chapter","13");
      assert.equal(await page.getAttribute("#tutorial-shot","alt"),heading);
      assert.ok(await page.locator("#tutorial-dialog").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await page.click("#tutorial-switch");
      assert.equal(await page.getAttribute("#tutorial-video","src"),path+".mp4");
      if(canPlay){
        await page.waitForFunction(t=>{const v=$("tutorial-video");return v.readyState>=2&&!v.seeking&&v.currentTime>=t&&v.currentTime<t+4},start);
        await page.click("#tutorial-prev");
        await page.waitForFunction(()=>!$("tutorial-video").seeking&&$("tutorial-video").currentTime<380);
        await page.click("#tutorial-switch");
        assert.ok(await page.locator("#tutorial-video").evaluate(v=>v.paused));
        assert.equal(await page.inputValue("#tutorial-chapter"),"12");
      }
      await page.keyboard.press("Escape");await page.keyboard.press("Escape");
      await page.waitForFunction(()=>!$("tutorial-video").hasAttribute("src"));
    }
    // Los informes pueden tener un idioma distinto al de la mesa. Las
    // coordenadas y los nombres personalizados deben sobrevivir al cambio.
    const labels=await page.evaluate(()=>{
      const old=board;
      try{
        const unit=(id,label)=>({id,label,kind:"unit",army:"empire",tipo:"Infantería"});
        board={pieces:[unit("a","Ballesteros"),unit("b","Guarda do Rio")],fallen:[unit("c","Alabarderos")]};
        const shot={from:"Ballesteros",to:"Guarda do Rio",source:"a",target:"b",distance:12};
        const spell={caster:"a",target:"c",from:"Ballesteros (3.0, 4.0) cm",to:"Alabarderos (6.0, 8.0) cm"};
        const result=[describeRoll({shot,dados:[6],objetivo:4,exitos:1},"en"),spellRoute(spell,"pt"),spellRoute(spell,"es")];
        board.pieces[0].label="Nueva unidad";
        result.push(spellRoute(spell,"en"));
        return result;
      }finally{board=old}
    });
    assert.match(labels[0],/Crossbowmen → Guarda do Rio/);
    assert.equal(labels[1],"Besteiros (3.0, 4.0) cm → Alabardeiros (6.0, 8.0) cm");
    assert.equal(labels[2],"Ballesteros (3.0, 4.0) cm → Alabarderos (6.0, 8.0) cm");
    assert.match(labels[3],/^Ballesteros /);
    assert.deepEqual(errors,[]);
    console.log("Tutorial ES, EN y PT · 48 imágenes y descargas localizadas"+(canPlay?", reproducción y saltos de capítulo":"")+" OK");
  }finally{await page.close();server.stop()}
};
