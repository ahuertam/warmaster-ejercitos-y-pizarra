"use strict";
// Generación determinista y comprobación sin dependencias.
const fs=require("node:fs"),path=require("node:path");
const library=require("../js/miniatures");
const profiles=library.catalog(require("../data/armies.json"));
const base=path.join(__dirname,"..","assets","unidades");
const verify=process.argv.includes("--check");
const seen=new Set();
function save(file,content){
  const dest=path.join(base,file);
  if(verify){
    if(!fs.existsSync(dest)||fs.readFileSync(dest,"utf8")!==content)throw new Error("Falta regenerar "+file);
  }else{
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,content);
  }
}
for(const art of profiles){
  if(seen.has(art.id)||!/^[-a-z0-9]+\/[-a-z0-9]+$/.test(art.id))throw new Error("Clave inválida o repetida "+art.id);
  seen.add(art.id);
  save(art.id+".svg",library.file(art));
}
save("catalogo.json",JSON.stringify(profiles,null,2)+"\n");
const examples=["empire/halberdiers","empire/halberdiers-alt","orcs/boar-riders","tomb-kings/sphinx",
  "empire/griffon","high-elves/dragon","dark-elves/cauldron-of-blood","bretonnia/general-alt"];
const cards=examples.map((id,i)=>{
  const art=profiles.find(a=>a.id===id);
  const scale=art.shape==="tall"?.72:art.shape==="round"?1.22:.94;
  const w=art.w*scale,h=art.h*scale;
  const base=art.shape==="round"?'<circle r="65"/>':
    '<rect x="'+(-w/2-5)+'" y="'+(-h/2-5)+'" width="'+(w+10)+'" height="'+(h+10)+'" rx="8"/>';
  return '<g transform="translate('+(130+246*(i%4))+' '+(106+237*Math.floor(i/4))+')">'+
    '<rect x="-116" y="-94" width="232" height="223" rx="13" fill="#222c32"/>'+
    '<g fill="#374f67" stroke="#90a5a8">'+base+'</g><g transform="translate('+(-w/2)+' '+(-h/2)+') scale('+scale+')">'+
    library.draw(art)+'</g><text y="100" font-size="16" font-weight="bold">'+art.name+'</text>'+
    '<text y="119" font-size="13" fill="#dbc28e">'+art.faction+'</text></g>';
});
save("muestra.svg",'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="484" viewBox="0 0 1000 484" font-family="sans-serif" text-anchor="middle" fill="#fff5df">\n<rect width="100%" height="100%" fill="#141a20"/>\n'+cards.join("\n")+'\n</svg>\n');
console.log(seen.size+" miniaturas "+(verify?"verificadas":"guardadas")+" en assets/unidades");
