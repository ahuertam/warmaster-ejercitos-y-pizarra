const {chromium}=require('playwright');
const assert=require("node:assert/strict"),fs=require("fs"),http=require("http"),path=require('path');
(async()=>{
 const root="/warmaster-ejercitos-y-pizarra/";
 const server=http.createServer((req,res)=>{
  const file=req.url.slice(root.length)||"index.html";
  if(!req.url.startsWith(root)||file.includes('..')||!(/^(index\.html|sw\.js|manifest\.webmanifest|(css|js|assets)\/[\w.-]+)$/.test(file))||!fs.existsSync(file)){res.writeHead(404);res.end();return}
  res.setHeader("Content-type",({js:"text/javascript",jpg:"image/jpeg",css:"text/css",svg:"image/svg+xml",webmanifest:"application/manifest+json",html:"text/html",png:"image/png"})[path.extname(file).slice(1)]||"text/plain");
  fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e)});
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 page.on('dialog',d=>{console.log(d.message());d.accept()});
 page.setDefaultTimeout(4000);
 const click=sel=>page.locator(sel).first().click(), select=(sel,v)=>page.selectOption(sel,v), txt=sel=>page.textContent(sel);

 const url="http://127.0.0.1:"+server.address().port+root;
 await page.goto("file://"+process.cwd()+"/index.html");
 assert.equal(await page.locator("#list-army option").count(),25);
 await page.goto(url);
 await page.waitForFunction(()=>navigator.serviceWorker.controller);
 await page.fill("#query","halberd");assert.equal(await txt("#count"),"1");
 await click("[data-add]");await page.fill("#query","");
 await click("#fill");assert.match(await txt("#list-total"),/525/);
 await click('[aria-label="Añadir Hechicero"]');
 await click("#list-save");await click("#list-new");await click("#saved-open");await click("[data-load]");
 assert.match(await txt("#list-total"),/570/);
 const exported=page.waitForEvent("download");
 await click("#list-export");
 const file=await (await exported).path();
 await click("#list-new");await page.setInputFiles("#list-import",file);
 await page.waitForFunction(()=>document.getElementById("list-total").textContent.includes("570"));
 await click("#list-to-board");await click("#blue");await click("#tab-armies");await click("#list-to-board");await click("#red");

 assert.equal(await page.locator('.piece circle.body').count(),4);
 await click('#zoom-in');await click('#zoom-in');assert.equal(await txt('#fit'),'200 %');
 await click('#zoom-out');await click('#fit');
 await click('#tokens button');await click('#quick-right');await click('#quick-delete');
 for(const size of [1,5,10,15,20,30]){
   await page.getByRole('button',{name:size+' cm',exact:true}).click();
   assert.equal(await page.locator('.piece.selected .body').getAttribute('width'),String(size));
   await click('#quick-delete');
 }
 await click('#tokens button');await click('#rulers button:last-child');
 await click('#quick-delete');
 await page.locator('.piece').last().click();await page.keyboard.press('Delete');
 await click('[data-panel=archive]');
 const download=page.waitForEvent('download');await click('#board-png');const png=await download;
 assert.match(png.suggestedFilename(),/png$/);
 await click('[data-panel=table]');
 const pieces=page.locator('.piece');
 assert.equal(await pieces.count(),20);
 await click('[data-tool=charge]');await pieces.nth(1).click();await pieces.nth(11).click();
 assert.match(await txt("#tool-help"),/Fuera de alcance/);
 await click('[data-tool=spell]');await pieces.nth(9).click();
 await page.locator('#board').click({position:{x:350,y:260}});
 assert.match(await txt('#tool-help'),/30 cm/);
 await select('#spell-army','wood-elves');await select('#spell-name','3');
 await click('#add-terrain');await click('#terrain-h-plus');
 await click('[data-tool=spell]');await select('#spell-army','wood-elves');await select('#spell-name','3');
 await page.locator('.piece').nth(10).click();await page.locator('.piece').first().click();
 assert.equal(await page.locator('#overlay polygon[stroke-width="20"]').count(),1);
 await click('[data-panel=dice]');await click("#dice-roll");assert.match(await txt('#dice-result'),/éxitos/);
 await click('[data-panel=archive]');await click("#board-save");
 await click('[data-panel=table]');await select('#board-size','120x90');
 await page.setViewportSize({width:390,height:844});
 await click('[data-panel=table]');await click("#add-unit");
 await click('#close-drawer');await click('[data-tool=spell]');
 for(let width of [320,360,390,768,980,1024,1200]){
   await page.setViewportSize({width,height:800});
   for(const tab of ["#tab-armies","#tab-board"]){
     await click(tab);
     const w=await page.evaluate(()=>document.documentElement.scrollWidth);assert.ok(w<=width,`Desbordamiento en ${tab} a ${width}px`);
   }
 }
 await page.setViewportSize({width:1366,height:900});
 await click("[data-tool=move]");await click("#fit");
 await click("[data-panel=table]");
 await click("#tokens button:nth-child(2)");
 const selected=page.locator('.piece.selected .body');
 const box=await selected.boundingBox();
 const mid={x:box.x+box.width/2,y:box.y+box.height/2};
 await page.mouse.move(mid.x,mid.y);await page.mouse.down();await page.mouse.move(mid.x+100,mid.y+30,{steps:10});await page.mouse.up();
 const moved=await selected.boundingBox();
 assert.ok(Math.abs(moved.x-box.x-100)<1);
 await click("#quick-delete");
 await click('[data-tool=measure]');
 const area=await page.locator('#board').boundingBox();
 for(const x of [10,40])await page.mouse.click(area.x+area.width*x/120,area.y+area.height/3);
 assert.equal(await txt("#measure-readout"),"30.0 cm");
 await click('#zoom-in');
 await click('#fit');
 await click('[data-tool=charge]');await pieces.nth(1).click();await pieces.nth(11).click();
 assert.match(await txt("#tool-help"),/alcance/);
 const mobile=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
 mobile.on("pageerror",e=>errors.push(e.message));
 await mobile.goto(url);
 await mobile.tap('#tab-board');await mobile.tap('[data-panel=table]');await mobile.tap('#rulers button:last-child');
 await mobile.tap('#zoom-in');assert.equal(await mobile.textContent('#fit'),'150 %');
 await mobile.tap('#quick-delete');assert.equal(await mobile.locator('.piece').count(),0);
 await mobile.tap('[data-tool=spell]');await mobile.tap('#board',{position:{x:161,y:70}});
 assert.match(await mobile.textContent('#tool-help'),/rayo/);
 await mobile.close();console.log("Touch, drag, measure, PNG OK");
 await page.context().setOffline(true);await page.reload();await click("#tab-board");
 assert.equal(await pieces.count(),22);console.log("offline refresh OK");
 await page.goto(url+'index.html');assert.equal(await page.locator('#list-army option').count(),25);
 assert.deepEqual(errors,[]);await browser.close();server.close();console.log("OK");
})().catch(err=>{console.error(err);process.exit(1)});
