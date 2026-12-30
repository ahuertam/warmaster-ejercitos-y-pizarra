const assert=require("node:assert/strict");

module.exports=async function testCharges(browser,url){
  for(const [width,height] of [[1366,900],[375,812],[568,320],[320,568]]){
    const mobile=width<980;
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    const tap=sel=>mobile?page.tap(sel):page.click(sel);
    const pieces=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("wm-board-current")).pieces);
    await page.goto(url);
    await tap("#tab-board");
    await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Carga",pieces:[
      mkPiece({id:"a1",x:90,y:70,brigade:"bg",label:"Atacante"}),
      mkPiece({id:"a2",x:102,y:70,brigade:"bg",label:"Aliada"}),
      mkPiece({id:"b1",x:90,y:48,side:"b",rot:180,label:"Objetivo"})
    ]}));
    const start=await pieces();
    await tap("[data-tool=charge]");await tap('[data-id="a1"]');
    assert.ok(await page.isHidden("#charge-go"));
    await tap('[data-id="b1"]');
    assert.ok(await page.isVisible("#charge-go"),await page.textContent("#tool-help"));
    await page.fill("#pace","19");
    assert.ok(await page.isHidden("#charge-go"));
    await page.fill("#pace","20");
    await page.selectOption("#defender","2");
    assert.deepEqual(await pieces(),start);
    if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"charge-"+width+".png"});
    assert.ok(await page.locator("#charge-go").evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.bottom<=innerHeight&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),"Cargar debe estar visible en "+width);
    await tap("#charge-go");
    const end=await pieces();
    assert.equal(end[0].y,50);assert.equal(end[0].x,90);
    assert.equal(end[0].brigade,undefined);assert.equal(end[1].brigade,undefined);
    assert.equal(end[1].y,70);assert.deepEqual(end[2],start[2]);
    assert.ok(await page.isHidden("#charge-go"));
    await tap("#undo");assert.deepEqual(await pieces(),start);
    await tap("#redo");assert.deepEqual(await pieces(),end);
    await tap("#undo");await tap("[data-tool=charge]");
    await page.selectOption("#charge-mode","evade");
    await tap('[data-id="b1"]');
    await page.fill("#pace","8");
    assert.equal(await page.textContent("#charge-go"),"Evadir");
    await tap("#charge-detail");
    await page.selectOption("#evade-pair","1-1");
    await page.selectOption("#evade-shape","column");
    await page.fill("#evade-turn","90");
    await tap("#maneuver-dialog button.primary");
    if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+"evade-"+width+".png"});
    await tap("#charge-go");
    assert.equal((await pieces())[0].y,78);
    assert.equal((await pieces())[0].maneuver,"evade");
    assert.equal((await pieces())[0].formation,"column");
    assert.equal((await pieces())[0].rot,90);
    await tap("#undo");assert.deepEqual(await pieces(),start);
    await tap("[data-tool=charge]");await page.selectOption("#charge-mode","initiative");
    await tap('[data-id="b1"]');await tap("#charge-go");
    assert.equal((await pieces())[0].maneuver,"initiative");
    await page.reload();await tap("#tab-board");
    assert.equal(await page.evaluate(()=>archive.read(JSON.parse(archive.write(board))).pieces[0].maneuver),"initiative");
    page.on("dialog",d=>d.accept());
    await tap("#pass-turn");assert.equal((await pieces())[0].maneuver,undefined);
    if(!mobile){
      await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Columna",pieces:[
        mkPiece({id:"a1",x:90,y:66,formation:"column"}),
        mkPiece({id:"b1",x:90,y:48,side:"b",rot:180})
      ]}));
      const column=await pieces();
      await tap("[data-tool=charge]");await tap('[data-id="a1"]');await tap('[data-id="b1"]');
      await page.fill("#pace","1");
      await tap("[data-tool=move]");
      assert.equal(await page.locator("#board .selected").getAttribute("data-id"),"a1");
      assert.deepEqual(await pieces(),column);
      await tap("[data-tool=charge]");await tap('[data-id="b1"]');
      await tap("#charge-go");
      assert.equal((await pieces())[0].formation,"line");
      await tap("#undo");assert.deepEqual(await pieces(),column);
      // Sin espacio para la línea, la ayuda propone filas escalonadas sin activarlas.
      await page.evaluate(()=>loadBoard({w:180,h:120,nombre:"Hueco",pieces:[
        mkPiece({id:"a1",x:60,y:45,tipo:"Infantería",stands:3}),
        mkPiece({id:"b1",x:60,y:30,side:"b",rot:180,tipo:"Infantería",stands:2}),
        mkPiece({kind:"terrain",terrain:"Rocas",label:"Rocas",id:"r1",x:50,y:32,w:12,h:2,shape:"rect"}),
        mkPiece({kind:"terrain",terrain:"Rocas",label:"Rocas",id:"r2",x:70,y:32,w:12,h:2,shape:"rect"})
      ]}));
      await tap("[data-tool=charge]");await tap('[data-id="a1"]');await tap('[data-id="b1"]');
      await page.fill("#pace","30");
      const cost=await page.evaluate(()=>{const t=performance.now();for(let i=0;i<5;i++)chargeAlternatives();return (performance.now()-t)/5});
      assert.ok(cost<150,"alternativas en "+cost+" ms");
      assert.match(await page.textContent("#tool-help"),/Prueba en Opciones: Filas escalonadas/);
      assert.ok(await page.isHidden("#charge-go"));
      await tap("#charge-detail");await page.check("#stagger");await tap("#maneuver-dialog .primary[data-close]");
      assert.ok(await page.isVisible("#charge-go"),await page.textContent("#tool-help"));
      // Rocas profundas: las peanas laterales solo entran en el paso con un rodeo.
      await page.evaluate(()=>{for(const id of ["r1","r2"])Object.assign(board.pieces.find(p=>p.id===id),{y:40,h:14,w:20});
        board.pieces.find(p=>p.id==="r1").x=47.5;board.pieces.find(p=>p.id==="r2").x=72.5;
        Object.assign(board.pieces.find(p=>p.id==="a1"),{y:50,tipo:"Caballería"});Object.assign(board.pieces.find(p=>p.id==="b1"),{y:28,stands:3,initial:3});renderBoard(false)});
      const slow=await page.evaluate(()=>{const t=performance.now();for(let i=0;i<5;i++)currentCharge();return (performance.now()-t)/5});
      assert.ok(slow<150,"carga con rodeo en "+slow+" ms");
      assert.match(await page.textContent("#tool-help"),/Rodeo · 2 Peanas/);
      assert.equal(await page.evaluate(()=>currentCharge().paths.filter(p=>p.via).length),2);
      await tap("#charge-go");
      assert.equal(await page.evaluate(()=>board.pieces.find(p=>p.id==="a1").formation),"custom");
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Carga, separación de brigada y deshacer en PC y móvil OK");
};
