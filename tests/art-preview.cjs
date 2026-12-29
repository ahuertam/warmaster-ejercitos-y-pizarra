"use strict";
// Pruebas visuales opcionales. Se usa el generador real y se muestran las peanas sin nombres.
const library=require("../js/miniatures");
const data=require("../data/armies.json");
module.exports=async(browser,folder)=>{
  const page=await browser.newPage({viewport:{width:1250,height:1500}});
  const all=library.catalog(data).filter(e=>!e.alt);
  const armies=[...new Set(all.map(a=>a.army))];
  const sample=(e,size,rider)=>{
    const ratio=size/Math.max(e.w,e.h);
    const w=e.w*ratio,h=e.h*ratio;
    return '<div class="cell" style="width:'+size+'px;height:'+size+'px"><svg width="'+w+'" height="'+h+'" style="border-radius:'+(e.shape==="round"?"50%":"5px")+
      '" viewBox="0 0 '+e.w+' '+e.h+'">'+library.draw(e,rider)+'</svg></div>';
  };
  try{
    for(const mode of ["mandos","tropas"]){
      const size=mode==="mandos"?94:72;
      for(let i=0;i<armies.length;i+=13){
        const rows=armies.slice(i,i+13).map(army=>{
          const units=all.filter(a=>a.army===army);
          const figures=units.filter(a=>mode==="mandos"?a.shape==="round"&&!a.steed:a.shape!=="round"||a.steed);
          if(mode==="mandos")figures.push(...units.filter(u=>u.shape==="wide").slice(0,2));
          return '<section><strong>'+units[0].faction+'</strong>'+figures.map(e=>sample(e,size)).join("")+'</section>';
        });
        await page.setContent(`<style>
          body{margin:0;background:#131820;color:#f7d99a;font:16px system-ui}
          main{display:grid;width:max-content;padding:14px}
          section{display:flex;align-items:center;padding:5px 9px;gap:8px}
          section:nth-child(odd){background:#202730;border-radius:8px}
          strong{width:142px}
          .cell{display:grid;place-items:center}
          svg{background:#405261;outline:1px solid #72818b}
        </style><main>${rows.join("")}</main>`);
        await page.locator("main").screenshot({path:folder+mode+"-"+(i===0?1:2)+".png"});
      }
    }
    const profile=id=>all.find(e=>e.id===id);
    const group=(label,items)=>'<section><strong>'+label+'</strong>'+items.join("")+'</section>';
    const rows=["empire","dwarfs","tomb-kings","orcs","skaven","lizardmen"].map(army=>{
      const units=all.filter(a=>a.army===army);
      const heroes=units.filter(a=>a.model==="hero");
      const troops=units.filter(a=>a.shape==="wide").slice(0,2);
      return group(units[0].faction,[heroes[0],heroes.length>2?heroes[1]:null,heroes.at(-1),...troops]
        .map((e,i)=>e?sample(e,i<3?93:185):'<div style="width:93px;text-align:center;color:#83929d">—</div>'));
    });
    const griffon=profile("empire/griffon");
    rows.push(group("Con grifo",["general","hero","wizard"].map(key=>sample(griffon,93,profile("empire/"+key)))));
    await page.setContent(`<style>
      body{margin:0;background:#141a20;color:#f5dc9a;font:16px system-ui}
      main{display:grid;width:max-content;padding:20px}
      section{display:flex;align-items:center;padding:8px 14px;gap:14px}
      section:nth-child(even){background:#222b35;border-radius:8px}
      strong{width:128px}
      .cell{display:grid;place-items:center;max-height:96px}
      svg{background:#405261;outline:1px solid #72818b}
    </style><main>${rows.join("")}</main>`);
    await page.locator("main").screenshot({path:folder+"comparativa.png"});
  }finally{await page.close()}
};
