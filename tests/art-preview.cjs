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
    const picks=["norse/war-mammoth","albion/fenbeast","albion/giant","araby/magic-carpets",
      "chaos/chaos-hounds","chaos/chaos-spawn","high-elves/giant-eagles","high-elves/giant-eagle",
      "chaos-dwarfs/great-taurus","chaos-dwarfs/lammasu","empire/griffon","bretonnia/hippogriff",
      "chaos/chaos-dragon","dark-elves/manticore","orcs/wyvern","cathay/celestial-dragon"];
    const cards=picks.map(key=>{
      const e=profile(key);
      return '<article>'+sample(e,184)+'<small>'+e.faction+'</small><b>'+e.name+'</b></article>';
    });
    await page.setContent(`<style>
      body{margin:0;font:18px system-ui;color:#fbefd9;background:#131a23}
      main{width:1030px;padding:32px}
      header{display:flex;align-items:center;justify-content:space-between;margin:0 6px 24px}
      h1{font-size:30px;font-weight:600;margin:0}
      small{font-size:13px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:#e9ba73}
      section{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
      article,.cell{display:grid;place-items:center}
      article{background:#202b38;border-radius:12px;padding:22px 4px 18px}
      .cell{margin-bottom:14px}
      svg{background:#435a6d;outline:1px solid #718491}
      b{margin-top:4px;font-weight:500}
    </style><main><header><h1>Bestiario y monturas</h1><small>Warmaster · Vista cenital</small></header>
      <section>${cards.join("")}</section></main>`);
    await page.locator("main").screenshot({path:folder+"bestiario.png"});
  }finally{await page.close()}
};
