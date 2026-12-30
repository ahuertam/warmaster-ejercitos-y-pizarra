"use strict";
// Datos locales para Pages, file:// y uso sin conexión. Regenerar tras editar el catálogo o las listas.
const fs=require("node:fs"),path=require("node:path");
const data=require("../data/asedios.json"),examples=require("../docs/asedios/compras.json");
const rules=require("../js/rules")(require("../data/armies.json")),engine=rules.siege;
const lists={};
for(const [name,example] of Object.entries(examples)){
  const [scene,side]=name.split("-"),s=engine.blank(scene,side);
  const list=rules.read(require("../docs/asedios/"+name+".json"));
  list.nombre=name+" · "+list.ejercito;
  const counts={...example.compras};
  for(const item of example.frente||[]){engine.add(s,item);counts[item]--}
  for(const [item,n] of Object.entries(counts))for(let i=0;i<n;i++)engine.add(s,item);
  const assign=(item,value)=>s.purchases.find(p=>p.item===item&&p.target===undefined).target=value;
  for(const n of example.aceiteEnSecciones||[])assign("oil",engine.watch(s)?0:n);
  for(const [unit,gear] of Object.entries(example.portadores||{}))
    gear.forEach((item,i)=>assign(item,JSON.stringify([unit,i+1])));
  for(const [position,rows] of [["inside",example.dentro],["around",example.alrededor]]){
    for(const [name,count] of Object.entries(rows||{})){
      const offset=position==="around"?example.dentro?.[name]||0:0;
      for(let i=1;i<=count;i++)s.guard.push({unit:JSON.stringify([name,i+offset]),position});
    }
  }
  lists[name]=rules.read({...list,siege:s});
  if(rules.total(lists[name])!==2000)throw new Error(name);
}
const src="// Generado con node scripts/asedios.cjs\nconst SIEGE_DATA="+JSON.stringify(data)+";\nconst SIEGE_LISTS="+JSON.stringify(lists)+";\n";
fs.writeFileSync(path.join(__dirname,"../js/siege-data.js"),src);
