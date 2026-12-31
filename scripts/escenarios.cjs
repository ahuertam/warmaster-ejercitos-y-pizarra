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
function scenario(file,nombre,notes,w,h,layout,landscape,sceneRef,alliedLayout) {
  const pieces=layout.map((entry,i)=>{
    if(!Array.isArray(entry))return {id:"t"+i,kind:"terrain",side:"n",label:entry.terrain,...entry};
    const [terrain,x,y,w,h,rot,shape,color,label=terrain]=entry;
    const p={id:"t"+i,kind:"terrain",side:"n",label,terrain,x,y,w,h,rot,shape,color};
    if(entry.sceneryAlt)p.sceneryAlt=true;
    if(shape==="blob")p.blob=[.91,.73,.96,.78,1,.92,.71,.86,.98,.79,.92,.87].map((r,j,a)=>a[(i+j)%a.length]);
    return p;
  });
  const scene=archive.scenario({w,h,pieces,landscape,sceneRef,alliedLayout},nombre,notes);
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

// Escenarios originales con la escenografía ampliada. La mayoría son simétricos respecto al centro
// para que ningún bando salga favorecido; sym() añade la mitad opuesta girada 180°.
const W=180,H=120;
const turn=r=>((r+180)%360+360)%360-(((r+180)%360+360)%360>180?360:0);
const sym=entries=>[...entries,...entries.map(e=>{
  if(Array.isArray(e)){const [t,x,y,w,h,rot,...rest]=e;return [t,W-x,H-y,w,h,turn(rot),...rest]}
  return line(e.terrain,e.breadth,e.coords.map(([x,y])=>[W-x,H-y]));
})];
const line=(terrain,breadth,coords)=>({terrain,breadth,coords});
const lines=entries=>entries.map(e=>e.coords?trace(e.terrain,e.breadth,e.coords):e);
const dune=(x,y,w,h,rot=0)=>["Duna",x,y,w,h,rot,"ellipse","#d3aa66"];
const lake=(x,y,w,h,rot=0,label="Lago",color="#2f6f95")=>["Lago",x,y,w,h,rot,"blob",color,label];
const marsh=(x,y,w,h,rot=0)=>["Pantano",x,y,w,h,rot,"blob","#4f6a52"];
const ruin=(x,y,w,h,rot=0,label="Ruinas")=>["Ruinas",x,y,w,h,rot,"blob","#8a8174",label];
const stone=(x,y,d=6,label="Monolito")=>["Monolito",x,y,d,d,0,"ellipse","#6d6a78",label];
const vines=(x,y,w,h,rot=0)=>["Viñedo",x,y,w,h,rot,"rect","#6c7a3c"];
const tent=(x,y,rot=0)=>["Tienda",x,y,8,6,rot,"rect","#d4c294"];
const tower=(x,y,d=8,label="Torre")=>["Torre",x,y,d,d,0,"ellipse","#8d8478",label];
const deadwood=(x,y,w,h,rot=0)=>["Bosque muerto",x,y,w,h,rot,"blob","#5b5040"];
const graves=(x,y,w,h,rot=0)=>["Cementerio",x,y,w,h,rot,"rect","#5f6b4c"];
const crater=(x,y,w,h,rot=0)=>["Cráter",x,y,w,h,rot,"ellipse","#5a4c42"];

scenario("oasis","El oasis de las dunas","Un oasis en el centro del desierto, rodeado de palmerales y ruinas. Las dunas tapan la visión como colinas. El lago no se cruza.",W,H,
  lines([lake(90,60,26,16,10,"Oasis"),...sym([
    ["Bosque",72,48,14,10,-20,"blob","#4f7a3a","Palmeral"],dune(30,30,34,14,-12),dune(110,20,30,12,8),
    ruin(50,80,16,12,15),stone(140,62,5,"Obelisco")
  ])]),"desierto");
scenario("marisma","La marisma de los ahogados","Un arroyo serpentea entre pantanos que solo cruza la infantería. Los dos puentes y la calzada son la vía rápida para caballería y carros.",W,H,
  lines([line("Río",5,[[2.5,64],[30,58],[58,66],[90,60],[122,54],[150,62],[177.5,56]]),
    line("Carretera",4,[[60,2],[62,30],[58,60],[62,90],[60,118]]),line("Carretera",4,[[120,2],[118,30],[122,60],[118,90],[120,118]]),
    ["Puente",58,64,12,6,90,"rect","#996239"],["Puente",122,56,12,6,90,"rect","#996239"],
    ...sym([marsh(28,36,30,18,10),marsh(150,40,22,14,20),
      ["Bosque",20,98,22,16,0,"blob","#265638"],ruin(90,94,14,10,8,"Ermita")])]),"pantano");
scenario("circulo-de-piedras","El círculo de piedras","Siete menhires coronan un altozano. Los menhires no se cruzan y tapan la visión. Controlad el círculo al final de cada ronda para sumar 1 punto.",W,H,
  lines([hill(90,60,44,30,0),...[0,1,2,3,4,5,6].map(i=>{const a=i/7*Math.PI*2;return stone(+(90+Math.cos(a)*15).toFixed(1),+(60+Math.sin(a)*9).toFixed(1),4,"Menhir")}),
    ...sym([grove(26,28,28,20,15),grove(150,24,22,16,-10),line("Seto",2,[[20,60],[45,52],[60,40]]),
      ["Rocas",120,100,10,8,0,"blob","#82786e"]])]),"pradera");
scenario("vinas-del-valle","Las viñas del valle","Viñedos y setos dividen el valle en parcelas. Las viñas solo las cruza la infantería; los setos frenan a la caballería sin detenerla.",W,H,
  lines([line("Río",5,[[2.5,30],[40,34],[80,26],[120,30],[177.5,24]]),["Puente",90,27,12,6,85,"rect","#996239"],
    line("Carretera",4,[[90,2],[90,40],[86,70],[92,118]]),
    ["Granja",122,50,20,15,8,"rect","#9d8053"],["Casa",70,74,9,7,-10,"rect","#b8603c"],
    vines(40,62,22,16,6),vines(62,48,16,12,6),line("Seto",2,[[20,82],[60,86],[78,102]]),["Huerto",30,102,18,12,-8,"rect","#719348"],
    vines(150,66,22,16,-6),vines(118,82,16,12,-6),line("Seto",2,[[100,100],[130,98],[160,88]]),["Huerto",160,42,16,12,8,"rect","#719348"]]),"tierra");
scenario("campamento","El campamento fortificado","Un bando (azul) defiende el campamento tras la empalizada; el otro (rojo) ataca desde el sur. Las tiendas cuentan como edificios. Si el atacante ocupa tres tiendas, gana.",W,H,
  lines([line("Empalizada",2,[[40,20],[40,62],[70,70],[110,70],[140,62],[140,20]]),
    tent(70,32),tent(90,28,8),tent(110,32),tent(80,50,-6),tent(102,50,6),["Edificio",90,40,10,8,0,"rect","#a45035","Pabellón"],
    hill(24,92,30,16,-10),hill(156,94,30,16,10),grove(90,100,26,16,0),grove(18,40,18,14,20),grove(162,40,18,14,-20),
    ["Rocas",60,96,10,8,0,"blob","#82786e"],["Rocas",122,98,10,8,0,"blob","#82786e"]]),"tierra");
scenario("forja-del-volcan","La forja del volcán","Ríos de lava y conos de ceniza alrededor de una forja en ruinas. La lava no se cruza; los conos de ceniza son colinas.",W,H,
  lines([ruin(90,60,22,14,0,"Forja"),...sym([lake(40,48,24,12,20,"Lava","#c2461d"),lake(120,26,18,10,-10,"Lava","#c2461d"),
    ["Colina",30,22,28,18,-10,"ellipse","#5a4038","Cono de ceniza"],["Rocas",70,30,12,9,0,"blob","#4b4040"],
    stone(140,52,5,"Obelisco"),ruin(90,100,14,10,10,"Altar")])]),"volcan");
scenario("ciudad-vieja","Ruinas de la ciudad vieja","Una ciudad abandonada: las ruinas solo las cruza la infantería y tapan la visión. Las calles abiertas son la vía de los carros.",W,H,
  lines([line("Carretera",5,[[2.5,60],[60,60],[120,60],[177.5,60]]),line("Carretera",4,[[90,2],[90,118]]),
    stone(90,60,6,"Estatua"),...sym([ruin(60,38,22,14,0),ruin(28,26,18,12,-8),ruin(126,28,16,12,8,"Templo"),
      line("Muro",2,[[18,48],[42,48]]),grove(150,46,18,12,0),["Rocas",20,100,10,8,0,"blob","#82786e"]])]),"tierra");
scenario("lago-helado","El lago helado","Un lago helado en el centro. Acordad antes de jugar si el hielo aguanta: por defecto no se cruza. Los bosques nevados dan cobertura.",W,H,
  lines([lake(90,60,40,22,0,"Lago helado","#9ec9dc"),["Casa",90,24,10,7,0,"rect","#b8603c","Cabaña"],
    ...sym([grove(30,30,30,22,10),grove(60,96,20,16,-10),hill(150,30,30,16,-8),["Rocas",20,60,12,10,0,"blob","#82786e"],stone(136,60,5,"Mojón")])]),"nieve");
scenario("caverna","La caverna de las setas","Batalla subterránea: estalagmitas que no se cruzan, charcas profundas y bosques de setas gigantes que solo atraviesa la infantería.",W,H,
  lines([lake(90,60,20,14,0,"Charca","#3c5e78"),...sym([
    ["Bosque",40,40,24,18,10,"blob","#6a4f86","Setas gigantes"],stone(70,30,6,"Estalagmita"),stone(80,44,4,"Estalagmita"),
    ["Rocas",20,90,16,12,0,"blob","#5a5866"],ruin(140,26,16,12,0,"Santuario"),lake(150,92,12,10,0,"Charca","#3c5e78")])]),"caverna");
scenario("molino","El molino de la loma","Un molino y dos torres vigilan el cruce. Un barranco corta el flanco oeste y otro el este: solo se rodean por los extremos. Ocupar el molino al final da 1 punto.",W,H,
  lines([["Molino",90,60,11,11,0,"rect","#b98a55"],hill(90,60,40,26,0),line("Carretera",4,[[2,60],[68,60]]),line("Carretera",4,[[112,60],[178,60]]),
    ...sym([tower(40,40),line("Barranco",4,[[22,82],[34,70],[46,66],[58,72]]),grove(150,24,24,16,-10),["Trigal",130,90,18,12,8,"rect","#d9ad47"],
      ["Casa",62,40,9,7,-12,"rect","#b8603c"]])]),"pradera");
scenario("cementerio","El cementerio maldito","Tumbas y árboles muertos alrededor de una capilla en ruinas. Los cráteres son tierra removida que solo cruza la infantería. Ideal para no muertos.",W,H,
  lines([graves(90,60,30,20,0),ruin(90,60,10,8,0,"Capilla"),...sym([deadwood(40,36,24,16,10),deadwood(150,40,18,12,-20),
    crater(60,90,12,10,0),crater(110,92,10,8,0),line("Muro",2,[[66,44],[114,44]]),["Rocas",20,90,10,8,0,"blob","#5d5a52"]])]),"pantano");
scenario("alianza-flancos","2 vs 2 · Los pasos gemelos","Dos flancos por equipo. Cada puente controlado al final de la ronda vale un punto.",240,150,
  lines([line("Río",6,[[3,75],[60,75],[114,66],[126,84],[180,75],[237,75]]),
    ...[60,180].flatMap(x=>[["Puente",x,75,14,9,90,"rect","#996239"],
      hill(x-28,46,26,15,-8),hill(x+28,104,26,15,-8),grove(x+24,49,22,17,18),grove(x-24,101,22,17,18)]),
    ruin(120,47,18,14,0),ruin(120,103,18,14,0)]),"pradera",undefined,"flanks");
scenario("alianza-esquinas","2 vs 2 · Las cuatro atalayas","Un ejército por esquina. Cada equipo intenta controlar las dos torres del rival.",240,150,
  lines([line("Carretera",5,[[20,42],[120,75],[220,108]]),line("Carretera",5,[[20,108],[120,75],[220,42]]),
    ...[36,204].flatMap(x=>[tower(x,40),tower(x,110),hill(x,75,26,20,0)]),
    ...[83,157].flatMap(x=>[grove(x,46,26,16,12),grove(x,104,26,16,-12)]),
    ruin(120,75,20,16,0,"Mercado")]),"tierra",undefined,"corners");
// Los números del frente siguen la lista de ejemplo. Ninguna asignación privada pasa al mapa.
const section=(type,x,y,rot,label)=>({...require("../js/geometry").section(type),x,y,rot,label});
const front=require("../docs/asedios/compras.json")["brecha-defensa"].frente;
const labels={wall:"Muralla",gate:"Portón",tower:"Torre"};
scenario("as01-brecha","AS01 · A la brecha","Ataque desde la izquierda a más de 40 cm del muro. Sal por el borde derecho entre los laterales con una unidad no voladora por orden. Defensa sin ruptura. Final de ronda 7–9 a 4+, límite 10. Ajusta las guías a mano si editas el frente.",120,120,[
  hill(22,28,30,18,-18),grove(35,97,26,17,14),grove(57,15,20,13),ruin(43,54,10,8,15),
  hill(74,101,21,14,9),trace("Carretera",4,[[2,68],[32,69],[64,48],[94,48]]),
  ...front.map((type,i)=>section(type,type==="tower"?98:97,36+i*4,90,labels[type]+" #"+(i+1))),
  ...[35,85].flatMap(y=>Array.from({length:5},(_,i)=>section("wall",102+4*i,y,0,"Lateral "+(i+1))))
],"tierra","AS01");
scenario("as02-atalaya","AS02 · La atalaya","Atacante a 60 cm o más de la puerta oeste. Guarnición a 20 cm de la torre. Socorro por la derecha desde el segundo turno del defensor a 5+. Resuelve la ocupación a mano al final de la ronda 8.",180,120,[
  hill(32,23,36,22,-10),hill(138,96,32,18,18),grove(46,102,24,16),grove(152,19,32,20,8),
  grove(95,12,24,13),ruin(56,44,13,9,-18),ruin(119,74,9,12,24),
  trace("Carretera",4,[[2,84],[52,80],[72,60],[88,60]]),
  trace("Carretera",4,[[92,60],[120,48],[145,48],[178,65]]),
  section("tower",90,60,90,"Atalaya")
],"pradera","AS02");
// Adaptaciones propias. Ver las referencias y los criterios de conversión en docs/BATALLAS.md.
const alt=entry=>Object.assign(entry,{sceneryAlt:true});
const crags=(x,y,w,h,rot)=>alt(["Rocas",x,y,w,h,rot,"blob","#534c56"]);
scenario("lf01-fuego-negro","LF01 · Paso del Fuego Negro",
  "Sur, tribus de Sigmar (Imperio sin pólvora). Norte, Orcos y Goblins. Despliegue a 20 cm del borde. Empieza el norte. Apoya la línea en las rocas y sitúa los tiradores en la colina. En mesa, si hay empate tras 6 rondas, el norte gana si dos unidades de combate cruzaron por completo al sur de la colina y siguen allí. En Solo rige la victoria normal.",
  W,H,[
    trace("Carretera",5,[[102,3],[91,32],[86,60],[64,84],[54,117]]),
    crags(23,37,39,23,19),crags(34,59,64,28,4),crags(52,68,31,16,25),crags(19,83,29,25,-20),
    crags(160,34,32,21,-24),crags(147,57,58,32,-14),crags(129,68,36,19,-28),crags(163,85,27,17,42),
    alt(hill(91,91,48,15,-2)),["Rocas",70,73,11,8,27,"blob","#85705d"],["Rocas",109,72,11,7,-14,"blob","#85705d"],
    hill(52,32,22,12,16),hill(125,31,21,14,-20)
  ],"tierra","LF01");
scenario("lf02-hel-fenn","LF02 · Hel Fenn",
  "Sur, Imperio. Norte, Condes Vampiro. Despliegue a 20 cm del borde. Empieza el norte. El pantano protege la marcha de los muertos. Defiende la granja del oeste y el fuerte en ruinas del este con la artillería en la cresta trasera. En mesa, si hay empate tras 6 rondas, gana quien controle más de esos dos enclaves. En Solo rige la victoria normal.",
  W,H,[
    grove(16,39,28,32,5),alt(marsh(49,39,37,21,18)),alt(graves(85,31,20,13,-8)),grove(121,33,32,21,-7),
    alt(marsh(160,48,31,30,-15)),marsh(73,57,26,13,-15),deadwood(112,60,21,17,-37),
    grove(18,79,29,36,-9),alt(["Granja",42,78,21,16,4,"rect","#ae9268"]),
    hill(89,77,57,14,-1),alt(hill(92,94,44,10,1)),alt(ruin(140,78,23,20,-7)),
    wall(140,67,18,-5),wall(152,74,14,85),grove(166,88,21,17,-19)
  ],"pantano","LF02");
scenario("lf03-kislev","LF03 · Puertas de Kislev",
  "Sur, socorro imperial de Magnus. Norte, Guerreros del Caos ante la ciudad. Despliegue a 20 cm del borde. Empieza el sur. La puerta cuenta como torre de poblado, sin reglas de asedio. En mesa, si hay empate tras 8 rondas, gana quien controle el cruce ante la puerta. En Solo rige la victoria normal.",
  W,H,[
    trace("Carretera",5,[[90,10],[90,30],[99,53],[88,73],[88,94],[60,117]]),
    trace("Carretera",4,[[2,40],[43,35],[90,30],[138,42],[178,36]]),
    wall(62,6,36),wall(118,6,36),tower(41,6,9),tower(139,6,9),
    alt(["Torre",90,6,20,11,0,"rect","#657b91"]),
    alt(grove(18,67,27,40,-11)),alt(grove(47,54,24,24,27)),hill(44,88,32,13,-16),
    alt(tent(63,27,17)),alt(tent(73,25,-6)),tent(117,29,-17),alt(tent(128,31,12)),
    hill(126,65,23,13,-31),alt(grove(161,77,27,34,16)),alt(["Casa",158,49,12,9,13,"rect","#aba6a0"])
  ],"nieve","LF03");
scenario("lf04-finuval","LF04 · Llanura de Finuval",
  "Sur, Altos Elfos. Norte, Elfos Oscuros. Despliegue a 20 cm del borde. Empieza el sur. Deja libre el centro para el choque de las líneas y protege a tus magos. En mesa, si hay empate tras 6 rondas, gana quien controle el centro entre las dos agujas. En Solo rige la victoria normal.",
  W,H,[
    alt(deadwood(19,34,30,22,19)),alt(deadwood(38,45,21,13,-19)),hill(69,30,30,14,-13),
    grove(150,37,35,26,-18),alt(stone(49,60,10)),alt(stone(131,60,10)),
    grove(24,82,33,25,-14),hill(116,88,34,15,-20),alt(ruin(155,76,23,16,-14)),
    grove(164,90,18,14,28)
  ],"pradera","LF04");
fs.writeFileSync(path.join(root,"js/scenarios.js"),"// Generado con node scripts/escenarios.cjs\nconst SCENARIOS="+JSON.stringify(catalog)+";\n");
