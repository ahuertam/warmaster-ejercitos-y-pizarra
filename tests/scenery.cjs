"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1250,height:1040}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  try{
    await page.goto(url);await page.click("#tab-board");
    const types=await page.evaluate(()=>{
      const keys=Object.keys(terrainDefaults);
      const pieces=keys.map((type,i)=>{
        const {shape,w,h}=terrainDefaults[type];
        return mkPiece({kind:"terrain",side:"n",id:"t"+i,label:type,terrain:type,w,h,shape,
          blob:shape==="blob"?[.96,.81,1,.92,.78,.94,.87,1,.81,.94]:null,x:24+47*(i%5),y:15+28*Math.floor(i/5)});
      });
      loadBoard({w:240,h:180,nombre:"Atlas",pieces});
      return keys;
    });
    assert.deepEqual(types.sort(),Object.keys(require("../js/geometry").TERRAIN).sort());
    const snapshot=()=>page.evaluate(()=>JSON.stringify(board));
    const before=await snapshot();
    const art=page.locator("#board .scenery-art");
    assert.equal(await art.count(),0);
    await page.evaluate(()=>$("terrain-art").click());
    assert.equal(await art.count(),types.length);
    assert.equal(await snapshot(),before);
    const markup=await page.evaluate(()=>$("board").innerHTML);
    await page.evaluate(()=>renderBoard(false));
    assert.equal(await page.evaluate(()=>$("board").innerHTML),markup);
    assert.ok(!/NaN|undefined|Infinity/.test(markup));
    const validation=await page.evaluate(()=>{
      const svg=$("board");
      const ids=[...svg.querySelectorAll("[id]")].map(e=>e.id);
      const urls=[...svg.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map(m=>m[1]);
      return [ids.length-new Set(ids).size,urls.filter(u=>!ids.includes(u)),svg.querySelectorAll(".scenery-art:not([pointer-events=none])").length];
    });
    assert.deepEqual(validation,[0,[],0]);
    const linear=await page.evaluate(()=>{
      const routes=Object.keys(terrainDefaults).filter(k=>terrainDefaults[k].linear);
      const path=[{x:-15,y:-2},{x:0,y:5},{x:15,y:-2}];
      return routes.map(terrain=>{
        const route={path,terrain,breadth:3};
        const draw=()=>new DOMParser().parseFromString(pathArt(route,terrainColor(terrain)),"image/svg+xml");
        const detailed=draw();$("terrain-art").checked=false;
        const simple=draw();$("terrain-art").checked=true;
        return detailed.querySelectorAll("path").length>simple.querySelectorAll("path").length&&
          detailed.querySelector(".route-hit").isEqualNode(simple.querySelector(".route-hit"));
      });
    });
    assert.equal(linear.length,6);assert.ok(linear.every(Boolean));
    const variants=await page.evaluate(()=>{
      const selected=board.pieces.filter(geometry.hasVariant);
      return selected.map(p=>{
        const q={...p,sceneryAlt:true};
        const shape=v=>shapeSvg(v,v.w,v.h,terrainFill(v),"variant");
        const old=shape(p),art=shape(q);
        $("terrain-art").checked=false;
        const same=shape(p)===shape(q);
        $("terrain-art").checked=true;
        return old!==art&&same&&art.includes("scenery-art")&&!/NaN|undefined|Infinity/.test(art)&&
          JSON.stringify(geometry.ruleFor(q))===JSON.stringify(geometry.ruleFor(p));
      });
    });
    assert.equal(variants.length,14);
    assert.ok(variants.every(Boolean));
    await page.evaluate(()=>$("terrain-art").click());
    assert.equal(await art.count(),0);
    assert.equal(await snapshot(),before);
    if(process.env.WM_GUIDE){
      await page.evaluate(()=>{
        $("terrain-art").checked=true;
        const cards=board.pieces.filter(geometry.hasVariant).map((p,i)=>{
          const x=22+(i%4)*259,y=84+Math.floor(i/4)*162;
          const k=Math.min(212/p.w,103/p.h,16);
          return `<g transform="translate(${x} ${y})">
            <rect width="247" height="150" rx="8" fill="#75836c"/>
            <g transform="translate(123 58) scale(${k})">${shapeSvg({...p,sceneryAlt:true},p.w,p.h,terrainFill(p),"variants")}</g>
            <path d="M0 117H247V142Q247 150 239 150H8Q0 150 0 142Z" fill="#22282f"/>
            <text x="123" y="139" font-size="16" font-weight="600" text-anchor="middle" fill="#f3eddf">${geometry.sceneryVariants[p.terrain]}</text></g>`;
        });
        document.body.insertAdjacentHTML("afterbegin",`<svg id="variants" xmlns="http://www.w3.org/2000/svg" width="1068" height="742" style="display:block;background:#14191f;font-family:system-ui">
          <text x="22" y="53" font-family="Georgia" font-size="32" fill="#f0ddba">Escenografía alternativa</text>
          <text x="1045" y="49" text-anchor="end" font-size="15" letter-spacing="2" fill="#ccbc98">WARMASTER  ·  14 DISEÑOS</text>
          ${cards.join("")}
          <text x="565" y="631" fill="#dab677" font-size="21">Mesa → Escenografía cenital en mi vista</text>
          <text x="565" y="669" fill="#f3eddf" font-size="18">Selecciona la pieza y cambia su diseño cenital.</text>
          </svg>`);
      });
      await page.locator("#variants").screenshot({path:"docs/capturas/variantes.png"});
      await page.evaluate(()=>$("variants").remove());
    }
    if(process.env.WM_PREVIEW){
      await page.evaluate(()=>{
        $("terrain-art").checked=true;
        const cards=board.pieces.map((p,i)=>{
          const x=22+(i%5)*236,y=85+Math.floor(i/5)*141;
          const k=Math.min(185/p.w,91/p.h,16);
          return `<g transform="translate(${x} ${y})">
            <rect width="226" height="131" rx="8" fill="${i%2?"#637354":"#a8b7b1"}"/>
            <g transform="translate(113 51) scale(${k})">${shapeSvg(p,p.w,p.h,terrainFill(p),"atlas")}</g>
            <path d="M0 102H226V123Q226 131 218 131H8Q0 131 0 123Z" fill="#22282f"/>
            <text x="113" y="122" font-size="15" font-weight="600" text-anchor="middle" fill="#f3eddf">${p.terrain}</text></g>`;
        });
        const roads=["Río","Carretera","Muro","Seto","Empalizada","Barranco"].map((terrain,i)=>
          `<g transform="translate(${755+(i%2)*228} ${813+Math.floor(i/2)*43}) scale(3.9)">`+
          pathArt({terrain,breadth:5,path:[{x:0,y:0},{x:15,y:-3},{x:31,y:2},{x:46,y:-1}]},terrainColor(terrain))+"</g>");
        $("view-board").hidden=true;document.body.classList.remove("playing");
        document.body.insertAdjacentHTML("afterbegin",`<svg id="atlas" xmlns="http://www.w3.org/2000/svg" width="1214" height="948" style="display:block;background:#14191f;font-family:system-ui">
          <text x="24" y="54" font-family="Georgia" font-size="32" fill="#f0ddba">Escenografía cenital</text>
          <text x="1189" y="49" text-anchor="end" font-size="15" letter-spacing="2" fill="#ccbc98">WARMASTER  ·  28 TIPOS</text>
          ${cards.join("")}<rect x="730" y="790" width="462" height="131" rx="8" fill="#637354"/>
          <g>${roads.join("")}</g></svg>`);
      });
      await page.locator("#atlas").screenshot({path:process.env.WM_PREVIEW+"escenografia.png"});
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
  console.log("Escenografía cenital y sencilla, 28 tipos y seis trazados OK");
};
