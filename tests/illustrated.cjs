"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({locale:"es-ES",viewport:{width:1366,height:920}});
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
  page.on("dialog",d=>d.accept(d.type()==="prompt"?"En el puente <norte>":""));
  page.setDefaultTimeout(7500);
  const click=sel=>page.click(sel);
  const status=()=>page.evaluate(async()=>{
    await battleAtlas.ready();
    return {pages:battleAtlas.book.pages.map(p=>[p.kind,p.title,p.events.map(e=>e.kind)]),
      pending:battleAtlas.book.open.map(e=>e.kind),size:battleAtlas.book.images.reduce((n,b)=>n+b.size,0),status:$("atlas-status").textContent};
  });
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+n+".png"})};
  await page.goto(url);
  await click("#tab-board");
  await page.evaluate(()=>{
    const unit=(id,x,y,label,extra)=>mkPiece({id,x,y,label,army:"empire",tipo:"Infantería",...extra});
    loadBoard({w:180,h:120,nombre:"La vega <norte>",pieces:[
      unit("a1",70,90,"Alabarderos",{brigade:"bg"}),unit("a2",82,90,"Ballesteros",{brigade:"bg"}),
      unit("a3",125,78,"Caballeros"),unit("a4",40,50,"Hechicero",{character:true}),
      unit("b1",125,55,"Orcos",{side:"b",rot:180}),unit("b2",80,46,"Goblins",{side:"b",rot:180})]});
    const scene=SCENARIOS.find(s=>s.nombre.includes("vega del puente"));
    applySize(scene.w,scene.h,scene);
    $("terrain-art").checked=true;$("unit-style").value="named";renderBoard(false);
  });
  await click("[data-panel=archive]");
  assert.ok(!await page.isChecked("#atlas-on"));
  await click("#atlas-on");
  assert.ok(await page.isChecked("#report-on"));
  const initial=await status();assert.equal(initial.pages.length,1,JSON.stringify(initial));
  await page.evaluate(()=>{
    const [a,b,c,d]=board.pieces;
    a.y-=20;b.y-=20;renderBoard();
    turnPiece(d,45);undo();undo(true);
    c.y-=21;c.maneuver="order";renderBoard();
    board.rolls.unshift({n:1,dados:[4,5],objetivo:4,exitos:2,shot:{source:"a2",from:"Ballesteros",target:"b2",to:"Goblins",distance:24}});
    renderBoard();
    board.rolls.unshift({...board.rolls[0],n:2,shot:{...board.rolls[0].shot,save:true}});renderBoard();
    $("board").classList.add("flipped");setZoom(2);
  });
  const seen=await status();
  assert.deepEqual(seen.pending,["brigade","turn","charge","shot"],JSON.stringify(seen));
  await click("[data-panel=archive]");
  await click("#atlas-highlight");
  await click("#atlas-finish");
  await page.waitForSelector("#atlas-canvas svg");
  await shot("atlas0");
  if(process.env.WM_PREVIEW)await page.locator("#report-dialog").screenshot({path:process.env.WM_PREVIEW+"informe-ilustrado.png"});
  assert.equal(await page.locator("#atlas-sheet li").count(),4);
  assert.match(await page.textContent("#atlas-sheet"),/Armadura/);
  assert.equal(await page.inputValue("#atlas-note"),"En el puente <norte>");
  await click("#atlas-cover");
  await click("#atlas-sheet li:first-child summary");
  await click("#atlas-sheet [data-place='0']");
  await page.click("#atlas-canvas svg",{position:{x:50,y:50}});
  await page.fill("#atlas-note","<script>alert(1)</script> La línea resiste.");
  await page.locator("#atlas-note").blur();
  await page.setViewportSize({width:375,height:812});
  await click("#atlas-zoom");await click("#atlas-zoom");
  await page.locator("#report-dialog").evaluate(el=>el.scrollTop=0);
  await shot("atlas1");
  assert.ok(await page.locator("#report-dialog").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await page.evaluate(async()=>{await battleAtlas.ready();return !!battleAtlas.book.pages[1].events[0].pos}),true);
  const download=async sel=>{
    const ready=page.waitForEvent("download");
    await click(sel);
    return fs.readFile(await (await ready).path(),"utf8");
  };
  const svg=await download("#atlas-map"),html=await download("#atlas-download");
  assert.match(svg,/data:image\/svg\+xml;base64/);
  assert.doesNotMatch(html,/<script>|#mesa=|wm-room|https?:\/\//i);
  assert.match(html,/&lt;script&gt;/);
  const offline=await browser.newPage({viewport:{width:1080,height:900}});
  await offline.context().setOffline(true);
  await offline.setContent(html);
  assert.equal(await offline.locator("article").count(),2);
  assert.equal(await offline.locator(".detail").count(),1);
  await offline.click('label[for="zoom1"]');
  assert.ok(await offline.locator("#map1 figure div").evaluate(el=>el.scrollWidth>el.clientWidth));
  assert.ok((await offline.pdf({preferCSSPageSize:true})).length>10000);
  assert.ok(await offline.locator("header svg").evaluate(el=>el.getBBox().width>100));
  if(process.env.WM_PREVIEW)await offline.screenshot({path:process.env.WM_PREVIEW+"atlas2.png"});
  await offline.close();
  await page.reload();await click("#tab-board");await click("[data-panel=archive]");await click("#report-view");await click("#atlas-view");
  await page.waitForSelector("#atlas-note");
  assert.match(await page.inputValue("#atlas-note"),/línea resiste/);
  await click("#report-dialog [data-close]");await click("[data-panel=archive]");
  await page.evaluate(()=>{$("terrain-art").checked=true;$("unit-style").value="named"});
  await click("#report-on");await page.selectOption("#atlas-mode","phase");
  await page.evaluate(()=>{
    board.turn.phase=1;renderBoard();board.turn.phase=2;renderBoard();
    board.turn=battle.nextTurn(board.turn);renderBoard();
    for(let i=0;i<11;i++){board.pieces[0].y+=.5;renderBoard();board.turn=battle.nextTurn(board.turn);renderBoard()}
  });
  const all=await status();
  assert.equal(all.pages.length,16,JSON.stringify(all));
  assert.match(all.pages[2][1],/Azul.*Mando/);
  assert.match(all.pages[5][1],/Rojo/);
  assert.ok(all.size<25*1024*1024);
  await page.evaluate(()=>{
    // Simula un fallo de cuota al guardar la siguiente lámina, sin tocar localStorage.
    IDBObjectStore.prototype.put=()=>{throw new DOMException("Full","QuotaExceededError")};
    board.pieces[0].y-=1;renderBoard();
  });
  assert.match((await status()).status,/en pausa/);
  await page.evaluate(()=>{board.pieces[0].y-=1;renderBoard()});
  assert.ok(await page.evaluate(()=>$("report-on").checked&&JSON.parse(localStorage.getItem("wm-report")).entries.at(-1).events.some(e=>e.includes("Movimiento"))));
  assert.equal((await status()).pages.length,16);
  assert.deepEqual(errors,[]);
  console.log("Álbum, recarga, exportación y 6 rondas OK",all.size);
  await page.close();
};
