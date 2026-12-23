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
function scenario(file,nombre,notes,w,h,layout,landscape,sceneRef) {
  const pieces=layout.map((entry,i)=>{
    if(!Array.isArray(entry))return {id:"t"+i,kind:"terrain",side:"n",label:entry.terrain,...entry};
    const [terrain,x,y,w,h,rot,shape,color,label=terrain]=entry;
    const p={id:"t"+i,kind:"terrain",side:"n",label,terrain,x,y,w,h,rot,shape,color};
    if(shape==="blob")p.blob=[.91,.73,.96,.78,1,.92,.71,.86,.98,.79,.92,.87].map((r,j,a)=>a[(i+j)%a.length]);
    return p;
  });
  const scene=archive.scenario({w,h,pieces,landscape,sceneRef},nombre,notes);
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
// Reconstrucciones jugables de los croquis WM. La escala de trabajo es 180 × 120 cm.
const road=coords=>trace("Carretera",4,coords);
const river=coords=>trace("Río",5,coords);
const rampart=coords=>trace("Muro",2,coords);
const cottage=(x,y,rot=0,label="Casa",w=10,h=6)=>["Casa",x,y,w,h,rot,"rect","#b8603c",label];
const rocks=(x,y,w,h)=>["Rocas",x,y,w,h,0,"blob","#82786e"];
const building=(x,y,rot,label,w=9,h=8)=>["Edificio",x,y,w,h,rot,"rect","#b58c63",label];

scenario("wm02-cabana-solitaria","WM02 · Cabaña Solitaria",
  "Kislev al norte y Caos al sur. Dejad 40 cm a cada lado del centro. El ganador de 1D6 elige zona o primer turno. La ventisca mejora en un grado la protección frente a disparos. Al acabar, gana la unidad más próxima a la cabaña, midiendo entre los bordes más cercanos.",180,120,[
  grove(20,21,39,39),grove(31,22,18,14),grove(48,46,24,21,-14),
  grove(154,49,39,37),grove(164,41,20,19),grove(36,87,23,23),
  grove(157,105,30,27),cottage(90,60,0,"Cabaña",17,7)
],"nieve","WM02");

scenario("wm04-montfort","WM04 · Montfort",
  "Los bretonianos (rojo) despliegan primero a 20 cm de las murallas. Pueden guarnecer las dos casas con una unidad de proyectiles por casa. Los orcos (azul) entran desde el oeste y juegan primero. Acordad los efectos de la Hoz de Manx. Duración aleatoria y victoria por puntos.",180,120,[
  ...[5,115].flatMap(y=>[rocks(31,y,62,10),rocks(90,y,60,10),rocks(149,y,62,10)]),
  road([[2,53],[17,54],[55,63],[83,63],[115,57],[139,54],[152,57],[165,55],[178,54]]),
  grove(46,43,20,17),grove(18,85,23,24),rocks(69,23,6,5),rocks(79,30,5,7),
  rocks(81,103,7,5),rocks(136,12,8,5),rocks(40,109,6,4),
  cottage(120,47,0,"Casa",12,6),cottage(120,68,46,"Casa",12,6),
  rampart([[178,6],[171,19],[167,36],[166,50]]),rampart([[166,61],[168,81],[173,99],[179,111]]),
  building(166,50,0,"Torre",6,6),building(166,61,0,"Torre",6,6),
  building(174,35,12,"Montfort",9,12),building(175,71,0,"Bastión",8,13)
],"pradera","WM04");

scenario("wm06-bockenhof","WM06 · Bockenhof",
  "Cuatro accesos. El defensor despliega al general y una unidad en la torre de Totsmann y al resto a 20 cm o menos. Los atacantes llegan por los caminos. Seguid el Báculo del Dominio con un marcador. Ocho turnos como máximo. Para jugar en sala, repartid las fuerzas entre dos bandos.",180,120,[
  river([[2.5,72],[10,77],[24,80],[30,89],[33,101],[39,110],[56,117.5]]),
  road([[13,2],[27,19],[56,36],[89,60],[104,71],[135,86],[152,98],[170,118]]),
  road([[2,117],[27,108],[47,98],[69,80],[89,60],[108,51],[145,20],[172,2]]),
  ["Puente",33,105,12,6,-26,"rect","#996239"],
  grove(13,23,20,23),grove(48,14,30,27),grove(70,10,16,19),
  grove(145,48,16,16),grove(146,73,15,16),hill(100,109,76,21),hill(174,53,12,39),
  rocks(25,63,5,4),rocks(35,63,5,4),building(25,29,30,"Atalaya",7,7),
  ["Granja",53,82,12,9,-40,"rect","#9d8053"],building(142,60,14,"Iglesia"),
  cottage(79,60,55),cottage(87,51),cottage(91,68,20),
  building(104,60,27,"Totsmann",13,8),building(112,65,27,"Torre",6,6),
  rampart([[64,68],[75,55]]),rampart([[76,45],[100,48]]),rampart([[112,55],[118,61],[114,69]]),
  rampart([[83,72],[97,75]])
],"pradera","WM06");

scenario("wm10-schron-grabbern","WM10 · Schron Grabbern",
  "Imperio y Kislev (azul) en la loma, con los cañones en el reducto. Caos (rojo) entra por el este, con refuerzos en los turnos 3 y 5. Media marcha en las laderas y al vadear el arroyo. Diez turnos. El Caos gana si saca tres unidades no voladoras por la carretera oeste. El plano deja 60 cm entre zonas. El texto sitúa el arroyo a 50 cm de la loma. Acordad su posición.",180,120,[
  hill(50,60,80,36,90),hill(171,59,18,60),
  river([[177.5,38],[168,42],[156,51],[151,64],[148,75],[137,86],[120,97],[114,107],[109,117.5]]),
  road([[2,60],[27,55],[51,50],[73,50],[104,55],[132,59],[146,56],[164,59],[178,60]]),
  ["Puente",154,57,13,6,8,"rect","#996239"],
  grove(44,23,21,16),grove(60,12,16,15),grove(49,92,24,16),grove(43,106,14,15),
  grove(64,106,18,17),grove(113,18,16,12,16),grove(113,35,25,19),
  ["Muro",60,51,25,5,90,"rect","#b6a58d","Reducto"]
],"pradera","WM10");

scenario("wm11-mittlenberg","WM11 · Mittlenberg",
  "Caos y orcos al norte. Imperio y enanos al sur. Ordenad las columnas de marcha antes de jugar. Empezad con el general y 1D6 unidades a 20 cm del borde. Desde el turno 2 entran 1D6 unidades y un personaje por turno. El primer día dura de 6 a 8 turnos. El segundo termina al retirarse un bando.",180,120,[
  road([[10,2],[36,15],[56,26],[69,43],[90,60],[104,78],[118,96],[144,118]]),
  road([[2,109],[24,90],[36,84],[66,74],[90,60],[106,47],[138,35],[165,22],[178,11]]),
  grove(8,59,15,15),grove(18,73,20,19),grove(34,61,22,21),
  grove(115,14,16,16),grove(134,11,19,18),hill(159,60,30,31),hill(89,88,24,19),
  cottage(79,61,48),cottage(87,51),cottage(101,60,90),cottage(90,69,18),
  rampart([[76,48],[88,45],[96,47]]),rampart([[110,54],[111,63],[105,70]]),
  rampart([[83,73],[96,75]])
],"pradera","WM11");

fs.writeFileSync(path.join(root,"js/scenarios.js"),"// Generado con node scripts/escenarios.cjs\nconst SCENARIOS="+JSON.stringify(catalog)+";\n");
