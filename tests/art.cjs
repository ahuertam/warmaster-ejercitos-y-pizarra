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
  assert.equal(await page.locator("#art-cards svg").count(),30,"15 perfiles del Imperio con su alternativa");
  const download=page.waitForEvent("download");
  await click("#art-cards button");
  const svg=fs.readFileSync(await (await download).path(),"utf8");
  assert.equal(svg,fs.readFileSync("assets/unidades/empire/halberdiers.svg","utf8"));
  // Un general con grifo se dibuja montado; la serie alternativa cambia el dibujo en esta vista.
  const ridden=await page.evaluate(()=>{
    const p=mkPiece({id:"rider",army:"empire",tipo:"General",label:"General",character:true,x:10,y:10});
    const plain=modelOf(p).id;p.gear=[{name:"Grifo",points:80,mount:true}];
    return [plain,modelOf(p).id];
  });
  assert.deepEqual(ridden,["empire/general","empire/griffon"]);
  // La caché no debe confundir dos jinetes con la misma montura, ni tras un cambio de nombre.
  const combined=await page.evaluate(()=>{
    const previous=artMode.value;artMode.value="art";
    const draw=unitIllustrations(),results=[];
    for(const id of ["general","wizard","general"]){
      const p=mkPiece({army:"empire",character:true,label:"Veterano",artId:"empire/"+id,
        gear:[{name:"Grifo",points:80,mount:true}]});
      results.push(draw.draw(p));
    }
    const defs=draw.defs();
    artMode.value=previous;
    return [results[0]===results[2],results[0]!==results[1],(defs.match(/<symbol /g)||[]).length,
      defs.includes('stroke-dasharray="7 5"')];
  });
  assert.deepEqual(combined,[true,true,2,true]);
  await page.check("#art-alt");
  assert.equal(await page.evaluate(()=>modelOf(mkPiece({id:"x",army:"empire",tipo:"Infantería",label:"Alabarderos"})).id),"empire/halberdiers-alt");
  assert.match(await page.textContent("#art-cards"),/Alabarderos · Alternativa/);
  // Comprobar el modelo real de cada ficha, incluidas las peanas de apoyo y las monturas.
  const coverage=await page.evaluate(()=>{
    const missing=[],supports=[];
    const previous=artMode.value;
    artMode.value="art";
    for(const a of [...DATA.ejercitos,{slug:"renown",unidades:DATA.renombre}]){
      for(const u of a.unidades){
        if(!u.peanas&&!rules.isMount(u))continue;
        const id=miniatures.key(a.slug,u);
        const piece=mkPiece({army:a.slug,label:u.nombre,artId:id,...boardProfile(u)});
        if(!u.peanas){
          piece.character=true;delete piece.artId;piece.label="Portador";
          piece.gear=[{name:u.nombre,mount:true}];
        }
        if(modelOf(piece)?.id!==id+"-alt")missing.push(id);
        if(u.peanas&&rules.group(u)==="Mejoras"){
          const host=a.unidades.find(p=>p.tipo==="Infantería"&&rules.group(p)==="Tropas");
          const unit=mkPiece({army:a.slug,artId:miniatures.key(a.slug,host),stands:4,gear:[{name:u.nombre,support:true}]});
          const illustrations=unitIllustrations();
          illustrations.draw(unit);
          const alt=miniatures.draw(artIndex.get(id+"-alt"));
          if(!illustrations.defs().includes(alt))missing.push(id+" soporte");
          unit.supportLost=true;
          const lost=unitIllustrations();lost.draw(unit);
          if(lost.defs().includes(alt))missing.push(id+" baja");
          supports.push(id);
        }
      }
    }
    artMode.value=previous;
    return {missing,supports};
  });
  assert.deepEqual(coverage.missing,[]);
  assert.equal(coverage.supports.length,4);
  await page.uncheck("#art-alt");
  await page.selectOption("#art-army","tomb-kings");await shot("art-kings");
  if(process.env.WM_PREVIEW)await require("./art-preview.cjs")(browser,process.env.WM_PREVIEW);
  const clipped=await page.evaluate(async()=>{
    const holder=document.createElement("div");
    holder.style.cssText="position:fixed;left:-2000px;top:0;visibility:hidden";
    document.body.append(holder);
    const issues=[];
    const variants=artProfiles.map(entry=>({entry}));
    for(const entry of artProfiles.filter(e=>e.steed)){
      const mount=profiles.get(entry.base||entry.id);
      const army=DATA.ejercitos.find(a=>a.slug===entry.army);
      for(const row of army.unidades.filter(u=>rules.canRide(army.slug,u,mount))){
        const rider=artIndex.get(miniatures.key(army.slug,row));
        variants.push({entry,rider});
      }
    }
    for(const {entry,rider} of variants){
      const label=entry.id+(rider?" / "+rider.id:"");
      const svg=miniatures.file(entry,rider);
      holder.innerHTML=svg;
      const {x,y,width,height}=holder.querySelector("svg").getBBox();
      if(x<1||y<1||x+width>entry.w-1||y+height>entry.h-1)issues.push([label,x,y,width,height]);
      if(entry.shape==="round"){
        const img=new Image();
        img.src="data:image/svg+xml;charset=UTF-8,"+encodeURIComponent(svg);
        await img.decode();
        const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
        ctx.drawImage(img,0,0,100,100);
        const pixels=ctx.getImageData(0,0,100,100).data;
        if(pixels.some((v,i)=>i%4===3&&v>30&&Math.hypot((i>>2)%100-49.5,Math.floor(i/400)-49.5)>49.5))
          issues.push(label);
      }
    }
    holder.remove();return {issues,count:variants.length};
  });
  assert.equal(clipped.count,768+2*117);
  assert.deepEqual(clipped.issues,[],JSON.stringify(clipped.issues));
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
  await click("[data-panel=table]");
  await click("#grid-toggle");
  assert.equal(await page.isChecked("#show-grid"),false);
  assert.equal(await page.locator(".grid-lines").count(),0);
  await click("#show-grid");
  assert.equal(await page.getAttribute("#grid-toggle","aria-pressed"),"true");
  const saved=await state();
  await page.selectOption("#army-style-a","named");
  assert.equal(await renamed.locator(".mini-name").textContent(),"Veteranos");
  await renamed.locator(".body").first().click();
  await page.selectOption("#piece-style","classic");
  assert.equal(await renamed.locator(".miniatures").count(),0);
  assert.ok(await page.locator("#board .miniatures").count()>0);
  await click("#piece-art");
  assert.equal(await page.locator("#art-cards .round").count(),0);
  await page.selectOption("#art-army","dwarfs");
  const model=await page.locator("#art-cards strong").first().textContent();
  await click("#art-cards button");
  assert.ok((await page.textContent("#style-hint")).includes(model));
  assert.equal(await renamed.locator(".miniatures use").count(),3);
  assert.equal(await state(),saved);
  await page.reload();await click("#tab-board");
  await renamed.locator(".body").first().click();
  assert.ok((await page.textContent("#style-hint")).includes(model));
  await click("#piece-art-reset");
  assert.match(await page.textContent("#style-hint"),/Alabarderos/);
  await click("[data-panel=table]");
  await click("#style-unify");
  assert.equal(await page.locator("#board .miniatures").count(),0);
  await click("#add-unit");
  await page.selectOption("#piece-style","art");
  await click("#art-cards button");
  assert.equal(await page.locator("#board .miniatures").count(),1);
  await page.selectOption("#piece-kind","character");
  await click("#piece-art");
  assert.equal(await page.locator("#art-cards .art-sample:not(.round)").count(),0);
  await click("#art-cards button");
  assert.equal(await page.locator("#board .miniatures use").count(),1);
  await page.setViewportSize({width:360,height:740});
  await click("[data-panel=table]");await shot("art-table");
  await click("#art-open");
  await shot("art-mobile");
  assert.ok(await page.locator("#art-gallery").evaluate(el=>el.scrollWidth===el.clientWidth));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Galería, SVG, formación en L, aspecto por bando y pieza, tropa y mando manuales OK");
};
