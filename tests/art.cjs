const assert=require("node:assert/strict");
const fs=require("node:fs");
module.exports=async function testArt(browser,url){
  const page=await browser.newPage({viewport:{width:1366,height:960}});
  const errors=[];
  page.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
  page.setDefaultTimeout(4500);
  const click=sel=>page.click(sel);
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+n+".png"})};
  await page.goto(url);
  for(const sel of ["#fill","#list-to-board","#blue","[data-panel=table]","#art-open"])await click(sel);
  await shot("art-empire");
  assert.equal(await page.locator("#art-army option").count(),26);
  assert.equal(await page.locator("#art-cards svg").count(),13);
  const download=page.waitForEvent("download");
  await click("#art-cards button");
  const svg=fs.readFileSync(await (await download).path(),"utf8");
  assert.equal(svg,fs.readFileSync("assets/unidades/empire/halberdiers.svg","utf8"));
  await page.selectOption("#art-army","tomb-kings");await shot("art-kings");
  const clipped=await page.evaluate(async()=>{
    const holder=document.createElement("div");
    holder.style.cssText="position:fixed;left:-2000px;top:0;visibility:hidden";
    document.body.append(holder);
    const issues=[];
    for(const entry of artProfiles){
      holder.innerHTML=miniatures.file(entry);
      const {x,y,width,height}=holder.querySelector("svg").getBBox();
      if(x<1||y<1||x+width>entry.w-1||y+height>entry.h-1)issues.push([entry.id,x,y,width,height]);
      if(entry.shape==="round"){
        const img=new Image();
        img.src="data:image/svg+xml;charset=UTF-8,"+encodeURIComponent(miniatures.file(entry));
        await img.decode();
        const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
        ctx.drawImage(img,0,0,100,100);
        const pixels=ctx.getImageData(0,0,100,100).data;
        if(pixels.some((v,i)=>i%4===3&&v>30&&Math.hypot((i>>2)%100-49.5,Math.floor(i/400)-49.5)>49.5))
          issues.push(entry.id);
      }
    }
    holder.remove();return issues;
  });
  assert.deepEqual(clipped,[],JSON.stringify(clipped));
  const state=()=>page.evaluate(()=>localStorage.getItem("wm-board-current"));
  const before=await state();
  await click("#art-apply");
  assert.equal(await state(),before);
  assert.ok(await page.locator("#board .miniatures use").count()>10);
  await click("[data-panel=archive]");
  const exported=page.waitForEvent("download");
  await click("#board-svg");
  const file=fs.readFileSync(await (await exported).path(),"utf8");
  assert.match(file,/width="180cm"/);assert.match(file,/<symbol id="mini-/);
  assert.doesNotMatch(file,/<image |<script |href="(?!#)/);
  assert.equal(await page.evaluate(text=>new DOMParser().parseFromString(text,"image/svg+xml").querySelector("parsererror")?.textContent||"",file),"");
  const png=page.waitForEvent("download");
  await click("#board-png");
  assert.ok(fs.statSync(await (await png).path()).size>1000);
  await page.locator("#board .piece").first().click();
  await click("#focus-side");await click("#zoom-in");
  await shot("art-board");
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload();await click("#tab-board");
  assert.equal(await page.inputValue("#unit-style"),"art");
  await page.evaluate(()=>{
    const troop=board.pieces.find(p=>p.artId==="empire/halberdiers");
    troop.label="Veteranos";troop.formation="custom";troop.layout=[0,1,4];troop.rot=45;
    loadBoard(archive.read(JSON.parse(archive.write(board))));
  });
  const renamed=page.locator("#board .piece").filter({has:page.locator("title",{hasText:"Veteranos"})}).first();
  assert.equal(await renamed.locator(".miniatures use").count(),3);
  assert.equal(await renamed.locator(".body").count(),3);
  await page.selectOption("#unit-style","named");
  assert.equal(await renamed.locator(".mini-name").textContent(),"Veteranos");
  await page.selectOption("#unit-style","classic");
  assert.equal(await page.locator("#board .miniatures").count(),0);
  await page.setViewportSize({width:360,height:740});
  await click("[data-panel=table]");await click("#art-open");
  await shot("art-mobile");
  assert.ok(await page.locator("#art-gallery").evaluate(el=>el.scrollWidth===el.clientWidth));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Galería, SVG, formación en L y preferencia local OK");
};
