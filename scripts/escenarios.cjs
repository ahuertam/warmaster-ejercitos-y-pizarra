// Genera el catálogo sin fetch para el arranque desde file:// y las copias importables.
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const archive=require("../js/archive")(require("../data/armies.json"));
const catalog=[];
const grove=(x,y,w,h,rot=0)=>["Bosque",x,y,w,h,rot,"blob","#265638"];
const hill=(x,y,w,h,rot=0)=>["Colina",x,y,w,h,rot,"ellipse","#ab884c"];
const wall=(x,y,w,rot=0)=>["Muro",x,y,w,3,rot,"rect","#b8ac95"];
const keep=(x,y,w,h,rot=0)=>["Edificio",x,y,w,h,rot,"rect","#a45035"];
const water=(x,y,w,h,rot=0)=>["Río",x,y,w,h,rot,"rect","#337e9d"];
const trace=(terrain,breadth,coords)=>({terrain,...require("../js/geometry").trace(coords.map(([x,y])=>({x,y})),breadth)});
function scenario(file,nombre,notes,w,h,layout,landscape) {
  const pieces=layout.map((entry,i)=>{
    if(!Array.isArray(entry))return {id:"t"+i,kind:"terrain",side:"n",label:entry.terrain,...entry};
    const [terrain,x,y,w,h,rot,shape,color]=entry;
    const p={id:"t"+i,kind:"terrain",side:"n",label:terrain,terrain,x,y,w,h,rot,shape,color};
    if(shape==="blob")p.blob=[.91,.73,.96,.78,1,.92,.71,.86,.98,.79,.92,.87].map((r,j,a)=>a[(i+j)%a.length]);
    return p;
  });
  const scene=archive.scenario({w,h,pieces,landscape},nombre,notes);
  catalog.push(scene);
  fs.writeFileSync(path.join(root,"escenarios",file+".json"),JSON.stringify(scene,null,2)+"\n");
}
scenario("dos-vados","Los dos vados","Dos cruces en el río. Acordad qué tropas pueden cruzar por el agua antes de desplegar.",180,120,[
  water(17,60,34,8),water(90,60,72,8),water(163,60,34,8),
  grove(20,33,29,21,-24),hill(71,35,30,17,14),keep(137,39,12,10,18),wall(150,43,11,15),
  grove(160,87,29,21,156),hill(109,85,30,17,194),keep(43,81,12,10,198),wall(30,77,11,195)
]);
scenario("paso-del-cuervo","Paso del Cuervo","Una garganta en el centro y dos sendas laterales. Elige entre defender el paso o rodear las colinas.",120,90,[
  hill(30,44,37,21,-22),hill(90,46,37,21,158),grove(14,22,22,16,30),grove(106,68,22,16,210),
  grove(78,22,26,14,-16),grove(42,68,26,14,164),wall(54,37,11,70),wall(66,53,11,250)
]);
scenario("ciudadela","La ciudadela rota","Cuatro torres protegen una plaza abierta. Probad a disputar el centro al final de cada ronda.",150,110,[
  ...[0,1].flatMap(i=>{
    const f=i?-1:1;
    return [keep(75-f*23,55-f*14,9,9),keep(75+f*23,55-f*14,9,9),
      wall(75-f*12,55-f*14,13),wall(75+f*12,55-f*14,13),wall(75-f*23,55-f*6,7,90),
      grove(75-f*51,55-f*20,28,21,28+180*i),hill(75+f*49,55-f*17,30,18,-16+180*i)];
  })
]);
scenario("bosque-de-ambar","Bosque de Ámbar","Una mesa amplia con claros escalonados y largas líneas de tiro en diagonal.",240,120,[
  grove(25,39,35,27,15),grove(58,54,30,23,-25),hill(95,37,35,15,-18),
  grove(133,41,26,22),hill(180,35,41,18,14),grove(217,51,29,25,-40),
  grove(215,81,35,27,195),grove(182,66,30,23,155),hill(145,83,35,15,162),
  grove(107,79,26,22,180),hill(60,85,41,18,194),grove(23,69,29,25,140)
]);
scenario("vega","La vega del puente","El camino cruza el río entre dos granjas. Acordad qué tropas pueden usar el puente o vadear el agua.",180,120,[
  trace("Río",7,[[3.5,50],[24,56],[39,62],[54,63],[77,56],[100,56],[116,62],[128,70],[147,68],[165,58],[176.5,58]]),
  trace("Carretera",4,[[46,2],[50,19],[60,30],[87,40],[88,51],[88,65],[96,74],[121,79],[132,96],[136,118]]),
  trace("Carretera",3,[[88,65],[72,75],[50,76],[18,82],[1.5,89]]),
  ["Puente",88,56,13,6,90,"rect"],["Granja",66,44,21,15,12,"rect"],["Granja",130,84,20,15,-9,"rect"],
  ["Casa",98,44,10,8,-14,"rect"],["Casa",65,82,9,7,9,"rect"],
  ["Trigal",42,43,21,15,15,"rect"],["Trigal",149,82,15,19,-13,"rect"],
  ["Huerto",108,86,17,12,10,"rect"],["Huerto",46,87,18,14,-10,"rect"],
  hill(124,29,30,18,-20),grove(152,41,26,18),grove(27,30,19,15),grove(25,94,23,17),
  ["Rocas",157,101,12,11,0,"blob"]
],"pradera");
fs.writeFileSync(path.join(root,"js/scenarios.js"),"// Generado con node scripts/escenarios.cjs\nconst SCENARIOS="+JSON.stringify(catalog)+";\n");
