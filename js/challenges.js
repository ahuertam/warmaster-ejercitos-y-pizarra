// Desafíos del modo Solo: escenario, rival con lista fija y condiciones prefijadas.
// «tu» sin unidades deja elegir lista (o la genera del ejército indicado); con unidades, la fija.
const CHALLENGES=[
  {id:"primera-sangre",nombre:"Primera sangre",escenario:null,puntos:1000,rondas:6,empieza:"a",semilla:101,
    resumen:"Una horda orca sin disciplina cruza la llanura. Aprende a dar órdenes y a cargar sin prisas.",
    rival:{ejercito:"Orcos y Goblins",nivel:"recluta",unidades:[["Guerreros orcos",4],["Goblins",4],["Jinetes de lobo",2],["Trolls",2],["Carros de lobos",1],["Lanzapiedros",1],["General orco",1],["Chamán orco",1]]}},
  {id:"los-dos-vados",nombre:"Los dos vados",escenario:"Los dos vados",puntos:1000,rondas:6,empieza:"b",semilla:202,
    resumen:"Una columna del Imperio quiere forzar los vados. Sus ballesteros castigan a quien se acerque en campo abierto.",
    rival:{ejercito:"Imperio",nivel:"recluta",unidades:[["Alabarderos",4],["Ballesteros",3],["Arcabuceros",1],["Hostigadores",1],["Caballeros",2],["Pistoleros",1],["Cañón",1],["General",1],["Hechicero",1]]}},
  {id:"cabana-solitaria",nombre:"WM02 · Cabaña Solitaria",escenario:"WM02 · Cabaña Solitaria",puntos:1000,rondas:6,empieza:"random",semilla:302,
    resumen:"Kislev contra el Caos, como en el escenario WM02. Llevas la caballería ligera de Kislev contra una partida de guerra del Caos.",
    tu:{ejercito:"Kislev",unidades:[["Lanceros alados",3],["Arqueros a caballo",3],["Cosacos",1],["Hacheros",2],["Arqueros",1],["General",1],["Chamán",1]]},
    rival:{ejercito:"Guerreros del Caos",nivel:"veterano",unidades:[["Guerreros del Caos",2],["Bárbaros del Caos",2],["Jinetes bárbaros",2],["Mastines del Caos",2],["Carros del Caos",1],["General",1],["Hechicero",1]]}},
  {id:"circulo-de-piedras",nombre:"El círculo de piedras",escenario:"El círculo de piedras",puntos:1000,rondas:6,empieza:"a",semilla:404,
    resumen:"Los muertos se levantan alrededor de los menhires. Su infantería no se cansa, pero su señor vampiro es su punto débil.",
    rival:{ejercito:"Condes Vampiro",nivel:"veterano",unidades:[["Esqueletos",6],["Zombis",2],["Guardia de los túmulos",2],["Hueste espectral",1],["Caballeros negros",2],["Lobos espectrales",3],["Señor vampiro",1],["Nigromante",1]]}},
  {id:"ciudad-vieja",nombre:"Ratas en la ciudad vieja",escenario:"Ruinas de la ciudad vieja",puntos:1500,rondas:8,empieza:"b",semilla:505,
    resumen:"Un clan skaven emerge de las ruinas en masa. Muchas unidades baratas y armas de disformidad: no te dejes rodear.",
    rival:{ejercito:"Skaven",nivel:"veterano",unidades:[["Guerreros de clan",13],["Alimañas",2],["Jezzails",2],["Monjes de plaga",2],["Corredores de alcantarillas",1],["Enjambres de ratas",4],["Ratas ogro",1],["Cañón de disformidad",1],["Vidente gris",1],["Brujo",1],["Héroe",1]]}},
  {id:"forja-del-volcan",nombre:"La forja del volcán",escenario:"La forja del volcán",puntos:1500,rondas:8,empieza:"a",semilla:606,
    resumen:"Los enanos defienden la forja entre ríos de lava. Duros y con buena artillería: elige bien por dónde atacar.",
    rival:{ejercito:"Enanos",nivel:"general",unidades:[["Guerreros",6],["Mineros",1],["Arcabuceros",2],["Matatrolls",1],["Montaraces",1],["Cañón",1],["Cañón lanzallamas",1],["General",1],["Herrero rúnico",1]]}},
  {id:"mittlenberg",nombre:"WM11 · Mittlenberg",escenario:"WM11 · Mittlenberg",puntos:2000,rondas:8,empieza:"b",semilla:711,
    resumen:"Como en WM11: el Imperio al sur contra la gran horda orca del norte, dirigida por un general astuto.",
    tu:{ejercito:"Imperio"},
    rival:{ejercito:"Orcos y Goblins",nivel:"general",unidades:[["Guerreros orcos",8],["Orcos negros",1],["Goblins",6],["Trolls",2],["Jinetes de jabalí",2],["Jinetes de lobo",2],["Carros de lobos",2],["Gigante",1],["Lanzapiedros",1],["General orco",1],["Héroe orco",1],["Chamán orco",1],["Héroe goblin",1],["Chamán goblin",1]]}},
  {id:"campamento",nombre:"El campamento fortificado",escenario:"El campamento fortificado",puntos:2000,rondas:8,empieza:"b",semilla:808,
    resumen:"Defiendes el campamento tras la empalizada. Los Guerreros del Caos atacan con todo: aguanta ocho rondas.",
    rival:{ejercito:"Guerreros del Caos",nivel:"general",unidades:[["Guerreros del Caos",4],["Bárbaros del Caos",4],["Caballeros del Caos",2],["Jinetes bárbaros",2],["Mastines del Caos",2],["Arpías",1],["Carros del Caos",1],["Trolls",1],["General",1],["Héroe",1],["Hechicero",1]]}}
];
if(typeof module!=="undefined")module.exports=CHALLENGES;
