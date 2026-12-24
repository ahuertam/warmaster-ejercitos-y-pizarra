"use strict";

// Miniaturas originales por peana. El frente es siempre el norte del dibujo.
// El mismo trazado sirve para la pizarra, los SVG individuales y la galería.
const miniatures=(()=>{
  // Tela, ribete, piel o cuero, rasgo de la silueta.
  const palettes={
    empire:["#bc3640","#ffce63","#da9366","plume"],
    "tomb-kings":["#118e94","#ffce5e","#f4e3b1","bone"],
    chaos:["#9e2039","#ef9740","#9a6058","horn"],
    orcs:["#bd4a2d","#ffd268","#8cb454","horn"],
    "high-elves":["#277fb7","#ffe289","#f1b08a","crest"],
    dwarfs:["#206888","#f4ac52","#c6763f","horn"],
    skaven:["#7f4852","#cbe458","#9d6d54","ears"],
    lizardmen:["#149b99","#ffad45","#60c3b0","crest"],
    bretonnia:["#2849ae","#ffe075","#dea67b","plume"],
    kislev:["#9d2651","#ffdb7b","#c7835e","fur"],
    "dark-elves":["#7d49aa","#74e0db","#d7aec2","crest"],
    daemons:["#c53761","#ffc757","#c7606d","horn"],
    "vampire-counts":["#672848","#73e4c9","#d4d7b3","bone"],
    araby:["#047c92","#ffc458","#b87548","fur"],
    "dogs-of-war":["#9c3926","#ffde87","#d88f5a","plume"],
    "ogre-kingdoms":["#974331","#94d4d6","#d89563","fur"],
    albion:["#33867e","#f3bd54","#d78c59","fur"],
    goblins:["#664193","#ffe26a","#85b544","ears"],
    "witch-hunters":["#363548","#f9ad49","#cb895f","plume"],
    "chaos-dwarfs":["#bc3032","#ffa33e","#995b46","horn"],
    "wood-elves":["#367449","#f6d477","#de9964","hood"],
    beastmen:["#793b39","#efab56","#9c6443","horn"],
    norse:["#2c6981","#f5b04c","#e2a56d","horn"],
    cathay:["#ac2832","#ffc948","#d1925a","crest"],
    nippon:["#303f69","#ff7950","#d59366","crest"],
    renown:["#17776e","#ffc955","#d58b65","plume"]
  };
  const ink="#201c28",iron="#687681",steel="#bccdd1",light="#fff2cb",wood="#995a32",brass="#d59239";
  const path=(d,c="none",stroke=ink,w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const spot=(x,y,r,c,s=ink,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
  const glint=(d,c=light)=>path(d,c,"none");
  const place=(svg,x=0,y=0,z=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+z+')">'+svg+'</g>';
  const pair=svg=>svg+'<g transform="scale(-1 1)">'+svg+'</g>';
  const shade=(x,y,w,h)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="#111223" opacity=".48"/>';
  function weapon(model,trim){
    if(model==="bow")return path("M-23 -18L0 -5L23 -18","none",light,1.3)+path("M-24 -17Q0 -35 24 -17","none",wood,4)+path("M0 -7V-34","none",light,2)+path("M-3 -31L0 -40L3 -31Z",steel);
    if(model==="crossbow")return path("M-22 -19L0 -8L22 -19","none",light,1.5)+path("M-23 -17Q0 -29 23 -17","none",iron,5)+path("M-3 -29H3V-1H-3Z",wood)+glint("M-1 -16V-33L2 -27V-16Z");
    if(model==="gun")return path("M12 19L13 -12L16 -38H22L20 -10L22 15Z",wood)+path("M13 -13L15 -41H23L21 -13Z",iron)+glint("M16 -39H19L17 -16H15Z",steel)+path("M12 -33H24V-29H12Z",trim);
    if(model==="axe")return path("M19 18V-28","none",wood,5)+path("M10 -32L22 -30L30 -36Q35 -22 27 -12L20 -21H10Z",steel)+glint("M29 -33Q34 -22 27 -14L26 -19Z");
    if(model==="staff")return path("M19 22L20 -20","none",trim,4)+path("M10 -24L20 -40L30 -24L20 -14Z",trim)+path("M15 -24L20 -34L25 -24L20 -19Z","#73fff5",iron,1);
    if(model==="sword")return path("M14 12L19 -27L25 -36L26 -26L19 13Z",steel)+glint("M16 5L24 -32L20 5Z")+path("M9 -4L28 -1","none",trim,4);
    if(model==="flail")return path("M17 13L20 -14L15 -29","none",brass,4)+spot(15,-30,8,iron)+spot(13,-32,2,steel,"none");
    return path("M19 25V-25","none",wood,5)+path("M13 -26L19 -44L25 -26L19 -20Z",steel)+glint("M15 -26L19 -40V-24Z")+
      (model==="halberd"?path("M18 -28L8 -24L5 -12L19 -18Z",steel):"");
  }
  function warrior(p,model,role="",bare=false){
    const [cloth,trim,skin,style]=p;
    const mage=role==="Hechicero",leader=role==="General";
    const ranged=["bow","crossbow"].includes(model);
    const helm=style==="bone"?skin:style==="fur"?wood:style==="hood"||mage?cloth:steel;
    const shield=path("M-25 -14Q-39 -1 -26 18L-12 13L-10 -10Z",trim)+path("M-23 -10Q-33 0 -25 14L-15 10L-13 -6Z",cloth)+spot(-23,1,3,trim,ink,1);
    const head=spot(0,-5,13,helm)+path("M-11 -10Q0 -19 11 -10L8 -5Q0 -10 -8 -5Z",ink,ink,1)+
      glint("M-10 -4Q-9 5 0 6L-3 1Z",light)+path("M-2 -18Q2 -21 3 -16L2 6H-2Z",trim,ink,1.2);
    let detail="";
    if(bare);
    else if(leader)detail=path("M-15 -6L-19 -22L-8 -15L0 -25L8 -15L19 -22L15 -6Q0 -14 -15 -6Z",trim)+spot(0,-15,3,cloth,ink,1);
    else if(mage)detail=path("M-14 -1Q-9 -16 7 -12Q17 -7 13 4L-6 18L-1 6Z",cloth)+glint("M-9 -2L-5 -9L5 -8L-4 -5Z",trim)+spot(-5,17,3,trim);
    else if(style==="horn"||style==="ears")detail=pair(path("M9 -11Q18 -8 19 -23Q29 -3 12 0Z",style==="horn"?light:skin));
    else if(style==="plume"||style==="crest"||role)detail=path("M-2 -9Q8 -4 5 8L0 21L-5 10Q-7 -5 -2 -9Z",cloth)+glint("M0 -5L2 6L0 14L-2 7Z",trim);
    else if(style==="bone")detail=pair(spot(6,-8,3,ink,ink,0));
    return shade(1,6,29,25)+path("M-18 2L-23 27L-8 22L1 32L19 26L15 -3Z",cloth)+
      glint("M-15 4L-18 23L-6 17L0 27L4 22L15 24L11 5Z","#201c285f")+
      path("M-19 18L-20 24L-7 19L1 29L17 24","none",trim,2)+
      pair(path("M9 -10Q27 -17 25 6L17 14L6 10Z",iron)+path("M10 -7Q22 -14 24 1L12 6Z",steel,ink,1.4)+spot(19,-10,5,skin))+
      (!ranged&&model!=="gun"&&!mage?shield:"")+weapon(model,trim)+head+detail;
  }
  function mount(p,beast=false){
    const [cloth,trim]=p;
    const hide=beast?p[2]:"#a86037";
    return shade(2,7,30,66)+path("M-10 38Q-23 64 1 77L13 66L7 35Z",ink)+
      pair(path("M12 -18L17 -46L25 -53L24 -15M16 18L22 49L16 57L7 37Z",wood))+
      path("M-13 -32Q-30 -17 -20 11Q-34 51 0 57Q33 49 21 9Q29 -24 13 -32Z",hide)+
      glint("M-18 14Q-29 44 -3 51L-12 37L-9 19Z","#e29962")+
      (!beast?path("M-23 -9L-29 27L-11 38L0 31L12 38L29 27L23 -9Z",cloth)+path("M-25 23L-11 32L0 26L13 32L25 23","none",trim,4):
        path("M-21 -23Q0 -13 21 -23L18 -12Q0 -2 -18 -12Z",cloth)+spot(0,-14,5,trim))+
      path("M-14 -19L-19 -48L-8 -65L-7 -78H7L8 -65L19 -48L13 -13L0 2Z",hide)+
      pair(path("M7 -54L20 -69L17 -41Z",hide)+spot(8,-60,2,ink))+
      path("M-8 -75H8L10 -66H-10Z",beast?ink:trim)+
      path("M0 -60Q-10 -43 -6 -16L0 4L6 -28Z",ink)+glint("M-9 -65L-13 -49L-5 -57Z",light);
  }
  function engine(p,model){
    const [cloth,trim]=p;
    let top=path("M-30 -36H30V42L0 69L-30 42Z",wood)+path("M-23 -28H23V36L0 55L-23 36Z",cloth);
    if(model==="thrower")top+=path("M-41 -48L0 11L41 -48","none",light,3)+path("M-43 -39Q0 -80 43 -39","none",wood,10)+path("M-5 42V-64H5V42Z",brass)+path("M-11 -58L0 -89L11 -58Z",steel);
    else if(model==="catapult")top+=path("M-8 48L-6 -65H6L8 48Z",wood)+spot(0,-56,22,brass)+spot(0,-57,16,iron)+glint("M-12 -54L-5 -68L7 -64Z",steel);
    else if(model==="bell")top+=spot(0,-1,30,brass)+spot(0,0,22,trim)+spot(0,0,9,iron);
    else if(model==="wagon")top+=place(warrior(p,"spear"),0,2,.95);
    else{
      const barrel=path("M-13 13L-10 -68L-14 -87H14L10 -68L14 12Q0 24 -13 13Z",iron)+
        glint("M-8 -84H-2V10L-10 5Z",steel)+[-81,-59,-17,4].map(y=>place(path("M-14 -3H14V3H-14Z",trim),0,y)).join("");
      top+=model==="volley"?[-17,0,17].map(x=>place(barrel,x,-23,.54)).join(""):barrel;
      if(model==="tank")top+=spot(0,18,26,iron)+spot(0,18,18,brass)+spot(0,18,11,steel)+spot(-11,46,8,ink);
    }
    return shade(1,7,45,73)+pair(path("M27 -36H42V35H27Z",iron)+
      [-29,-15,0,15,29].map(y=>place(path("M28 -4H42V4H28Z",wood),0,y)).join(""))+
      path("M-45 -8H45V8H-45Z",brass)+top+pair(spot(36,0,7,trim));
  }
  function wings(p,bat){
    const [cloth,trim]=p;
    const feather=path("M8 0Q35 -45 83 -38L70 -19L89 -17L67 1L83 6L53 17L61 24L21 23Z",bat?cloth:steel)+
      (bat?path("M13 1L60 -32L70 -20M13 1L65 1M13 1L49 17","none",trim,3):
        path("M17 7L75 -30M20 14L67 -10M22 20L57 6","none",iron,4))+
      path("M10 -6Q49 -53 85 -38Q49 -29 17 6Z",bat?iron:light);
    return pair(feather)+path("M-12 9L-21 39L0 33L21 39L12 9Z",cloth)+
      path("M0 -32Q-37 -2 0 29Q37 -2 0 -32Z",iron)+spot(0,-17,13,light)+path("M-6 -22L0 -44L6 -22Z",trim);
  }
  function beast(p,model){
    const [cloth,trim,skin]=p;
    if(model==="sphinx")return place(mount(p,true),0,3,1.1)+
      path("M-36 -50Q0 -91 36 -50L30 6L11 -5L0 5L-11 -5L-30 6Z",trim)+
      pair(path("M9 -56L32 -47L30 -34L11 -42M11 -31L29 -23L28 -13L9 -21Z",cloth))+
      spot(0,-38,17,brass)+path("M0 -63L6 -46L0 -21L-6 -46Z",trim)+spot(0,-39,4,cloth);
    if(model==="giant")return pair(path("M4 -15L7 43L3 60L21 66L30 58L21 28L30 -14Z",wood)+
      path("M6 22L24 25L27 40L5 35Z",iron))+place(warrior(p,"axe"),0,-13,1.35);
    if(model==="hydra")return path("M1 88Q31 54 4 25","none",skin,15)+
      [-25,0,25].map(x=>place(path("M0 42Q22 12 0 -45","none",skin,16)+path("M-11 -54L0 -76L11 -54L8 -34H-8Z",skin)+pair(spot(6,-53,2,light)),x,0,.98,-x*.42)).join("")+
      spot(0,20,29,skin)+pair(path("M4 13L23 -2L16 29Z",trim));
    if(model==="elephant")return shade(0,0,40,75)+path("M0 -32Q-28 -62 12 -84","none",iron,13)+
      pair(path("M10 -42Q35 -60 24 -83Q46 -56 21 -34Z",light)+path("M12 -43Q58 -51 40 -10L13 5Z",iron))+
      path("M0 -50Q-49 -27 -29 51Q-7 85 29 51Q49 -31 0 -50Z",iron)+path("M-32 -6H32V45L0 55L-32 45Z",cloth,trim,5)+place(warrior(p,"spear"),0,14,.82);
    if(model==="tree")return path("M0 73L-21 49L-9 12L-33 -34L34 -54L22 40Z",wood)+
      [[0,-40],[-24,-14],[21,29],[-18,39],[25,-18],[0,2]].map(([x,y])=>place(spot(0,0,20,cloth)+glint("M-14 -4L-4 -14L10 -6L-2 -3L-9 10Z","#9ec25d"),x,y)).join("");
    return place(mount(p,true),0,1,1.08)+place(warrior(p,"axe"),0,-5,1.24);
  }
  // Personajes con aspecto propio de su ejército. El tocado sale del nombre o del ejército;
  // el papel añade capa y estandarte (General), arma del ejército (Héroe) o bastón y aura (Hechicero).
  // Vista cenital: el frente apunta arriba y la cabeza está en (0,-5) con radio 13.
  const HEADS={
    hat:(c,t)=>spot(0,-5,17,c)+spot(0,-5,11,t)+path("M6 -16Q20 -26 14 -4Q12 -14 6 -12Z",light),
    widebrim:(c,t)=>spot(0,-5,19,ink,ink,1)+spot(0,-5,17,"#2a2730")+spot(0,-5,10,c)+path("M-4 -15H4V-11H-4Z",t),
    morion:(c,t)=>path("M-17 -5Q0 -30 17 -5Q0 2 -17 -5Z",steel)+path("M0 -26V8","none",t,3),
    horned:(c,t)=>spot(0,-5,13,iron)+pair(path("M9 -11Q24 -14 26 -32Q33 -10 12 -1Z",light)),
    viking:(c,t)=>spot(0,-5,13,steel)+pair(path("M10 -10Q22 -20 18 -34Q28 -18 13 -2Z",light))+pair(path("M8 6L12 18","none",t,4)),
    goat:(c,t,s)=>spot(0,-3,13,s)+path("M-5 -14L0 -28L5 -14Z",s)+pair(path("M8 -11Q26 -10 22 -30Q14 -22 10 -16Z","#d9c9a0")),
    bull:(c,t,s)=>spot(0,-3,15,s)+path("M-8 -16H8L5 -26H-5Z",s)+pair(path("M11 -10Q34 -14 32 -32L24 -22L13 -15Z",light))+spot(0,-25,3,t),
    elfhelm:(c,t)=>spot(0,-5,13,steel)+path("M-3 -30L0 -40L3 -30L2 8H-2Z",t)+pair(path("M10 -8L24 -18L14 -2Z",steel)),
    leafhood:(c)=>path("M-14 0Q-14 -22 0 -30Q14 -22 14 0Q0 -6 -14 0Z",c)+pair(path("M6 -20Q16 -30 20 -18Q14 -14 8 -14Z","#7fae54")),
    lady:(c,t)=>spot(0,-5,13,"#e6d39a")+path("M-12 0Q-16 18 -6 26M12 0Q16 18 6 26","none","#e6d39a",5)+path("M-10 -12Q0 -20 10 -12","none",t,3)+spot(0,-17,3,"#73fff5"),
    beard:(c,t)=>spot(0,-5,13,steel)+path("M-11 -12Q-14 -34 0 -38Q14 -34 11 -12Z","#c98b4a")+path("M-5 -18Q0 -32 5 -18","none","#f1c27a",2)+path("M-13 -6H13","none",t,3),
    tallhat:(c,t)=>path("M-11 -12Q-14 -32 0 -36Q14 -32 11 -12Z","#3a2a26")+spot(0,-3,15,ink)+spot(0,-3,11,c)+spot(0,-3,6,t),
    rat:(c,t,s)=>spot(0,-3,12,s)+path("M-6 -12L0 -30L6 -12Z",s)+spot(0,-30,2.5,"#e9a0a8")+pair(spot(10,-12,6,s)+spot(10,-12,3,"#e9a0a8",ink,1)),
    seer:(c,t,s)=>HEADS.rat(c,t,"#d9d2c4")+pair(path("M8 -4Q26 0 24 -20Q20 -6 10 -10Z",light)),
    saurian:(c,t,s)=>spot(0,-3,13,s)+path("M-8 -12Q-6 -34 0 -36Q6 -34 8 -12Z",s)+path("M0 6V-30","none",t,3)+pair(spot(6,-16,2,"#ffd05a",ink,1)),
    skink:(c,t,s)=>spot(0,-3,10,s)+path("M-5 -10Q0 -28 5 -10Z",s)+path("M-12 -2L0 -16L12 -2","none",t,3),
    toad:(c,t,s)=>path("M-25 -12H25V20H-25Z",t,ink,2)+pair(spot(25,-12,3,c)+spot(25,20,3,c))+spot(0,-2,19,s)+pair(spot(9,-14,5,"#ffe066")+spot(9,-14,2,ink,"none"))+path("M-10 -4Q0 2 10 -4","none",ink,2),
    nemes:(c,t)=>path("M-17 -6L-21 22H21L17 -6Q0 -24 -17 -6Z",t)+[-12,-4,4,12].map(x=>path("M"+x+" -2L"+(x*1.25)+" 20","none",c,3)).join("")+spot(0,-6,10,"#c9a85a")+path("M-2 -22Q0 -30 2 -22L1 -14H-1Z","#2f8f6a"),
    skull:(c,t)=>path("M-16 -2Q-14 -26 0 -30Q14 -26 16 -2Q0 -10 -16 -2Z",c)+spot(0,-8,9,"#efe6cc")+pair(spot(3.5,-10,2.2,ink,"none"))+path("M-3 -2H3","none",ink,1.5),
    vampire:(c,t)=>pair(path("M8 4L24 -8L18 10Z","#2a1424"))+spot(0,-5,12,"#d9d7c8")+path("M-10 -10L0 -20L10 -10Q0 -14 -10 -10Z",ink)+pair(spot(4,-6,1.6,"#ff4040","none")),
    ogre:(c,t,s)=>spot(0,-2,17,s)+path("M-14 4H14V14H-14Z",steel)+spot(0,9,4,t)+path("M-6 -16Q0 -20 6 -16","none",ink,2),
    orc:(c,t,s)=>spot(0,-4,14,iron)+path("M-10 -14L-6 -24H6L10 -14Z",s)+pair(path("M5 -22L8 -30L9 -21Z",light))+pair(path("M11 -8L26 -26L16 -2Z",iron)),
    goblin:(c,t,s)=>path("M-10 0Q0 -40 10 0Z",c)+pair(path("M8 -6L28 -14L12 2Z",s))+path("M-3 -12L0 -22L3 -12Z",s),
    greathelm:(c,t)=>path("M-13 -15H13V7H-13Z",steel)+path("M-10 -9H10","none",ink,2)+path("M-4 0Q-12 -26 4 -34Q14 -14 4 2Z",c)+spot(0,4,4,t),
    furhat:(c,t)=>spot(0,-5,15,"#6b4a32")+spot(0,-5,10,c)+path("M-6 -14Q0 -18 6 -14","none","#c49a6c",3),
    woad:(c,t,s)=>spot(0,-5,13,s)+pair(path("M6 -14L14 -30L12 -18L22 -26L14 -10Z",wood))+path("M-8 -6L8 -6M-6 0L6 0","none","#3a6fbd",2.2),
    daemon:(c,t,s)=>spot(0,-5,13,s)+pair(path("M8 -12Q30 -16 30 -38Q38 -10 12 -2Z","#2a2030"))+pair(spot(4,-10,2,"#ffd040","none")),
    turban:(c,t)=>spot(0,-5,15,"#f2ead6")+path("M-14 -8Q0 -18 14 -8M-14 -1Q0 -11 14 -1","none","#c9b997",2)+spot(0,-14,4,t)+path("M0 -18L0 -28","none",c,3),
    cathayhat:(c,t)=>spot(0,-5,19,"#d9b25e")+spot(0,-5,8,t)+path("M0 -24L0 14M-19 -5H19","none","#8a6a2c",1.2)+spot(0,-5,3,c),
    kabuto:(c,t)=>path("M-21 -2Q0 -18 21 -2L14 10Q0 2 -14 10Z",c)+spot(0,-6,11,ink)+path("M-12 -18Q0 -34 12 -18Q0 -24 -12 -18Z",t),
    dryad:(c,t,s)=>spot(0,-5,12,wood)+pair(path("M6 -14L12 -32L10 -18L20 -24L12 -8Z",wood))+pair(spot(14,-26,3,"#7fae54","none")),
    tonsure:(c,t,s)=>spot(0,-5,12,s)+spot(0,-6,6,"#e8c8a0","none")+path("M-4 -22H4M0 -26V-16","none",t,2.5)
  };
  const AURA={empire:"#ffd36b",chaos:"#ff5a3c","high-elves":"#8fe3ff",skaven:"#b6ff4a",lizardmen:"#5affc1",bretonnia:"#c4e8ff",
    kislev:"#bfe9ff","dark-elves":"#c770ff",daemons:"#ff4ad0","vampire-counts":"#7dffce",araby:"#ffb84a","dogs-of-war":"#ffd36b",
    "ogre-kingdoms":"#ff9a4a",albion:"#9cff8a",goblins:"#c9ff4a",orcs:"#9cff5a","witch-hunters":"#fff3b0","chaos-dwarfs":"#ff7a2a",
    "wood-elves":"#a6ff7a",beastmen:"#e05a3a",norse:"#9ad7ff",cathay:"#ffe066",nippon:"#ff8ab8","tomb-kings":"#5affe0",dwarfs:"#ffc04a"};
  const HEAVY={dwarfs:"axe",chaos:"axe",orcs:"axe",goblins:"spear",norse:"axe","chaos-dwarfs":"axe",beastmen:"axe","ogre-kingdoms":"sword",
    "high-elves":"spear",lizardmen:"spear",cathay:"halberd","tomb-kings":"spear",kislev:"axe",albion:"spear"};
  const HEAD_BY_ARMY={empire:"hat",chaos:"horned","high-elves":"elfhelm",dwarfs:"beard",skaven:"rat",bretonnia:"greathelm",kislev:"furhat",
    "dark-elves":"elfhelm",daemons:"daemon",araby:"turban","dogs-of-war":"morion",albion:"woad","witch-hunters":"widebrim",
    "chaos-dwarfs":"tallhat","wood-elves":"leafhood",norse:"viking",cathay:"cathayhat",nippon:"kabuto","tomb-kings":"nemes",
    "vampire-counts":"vampire","ogre-kingdoms":"ogre",beastmen:"goat",lizardmen:"saurian",orcs:"orc",goblins:"goblin",renown:"hat"};
  const HEAD_BY_NAME=[[/goblin/,"goblin"],[/^orc/,"orc"],[/slann/,"toad"],[/saurus/,"saurian"],[/skink/,"skink"],[/tomb-king/,"nemes"],
    [/liche/,"skull"],[/necromancer/,"skull"],[/grey-seer/,"seer"],[/doombull/,"bull"],[/runesmith/,"beard"],[/branchwraith/,"dryad"],
    [/enchantress|sorceress|spellweaver/,"lady"],[/mage$/,"lady"],[/warrior-priest/,"tonsure"],[/paymaster/,"hat"],[/shugenja/,"kabuto"],
    [/druid|^shaman$/,"woad"],[/bray-shaman/,"goat"]];
  function hero(p,army,name,role){
    const [cloth,trim,skin]=p;
    const head=(HEAD_BY_NAME.find(([r])=>r.test(name))||[0,HEAD_BY_ARMY[army]||"hat"])[1];
    // Herreros rúnicos, shugenja y espectros arbóreos son héroes en la lista, pero se dibujan como lanzadores.
    const mage=role==="Hechicero"||/runesmith|shugenja|branchwraith/.test(name);
    const weapon=mage?"staff":role==="Héroe"?(HEAVY[army]||"sword"):"sword";
    let back="",front="";
    if(role==="General"&&!mage){
      // Capa amplia y estandarte personal a la espalda.
      back=path("M-22 0Q-30 30 -8 36L0 30L8 36Q30 30 22 0Z",cloth)+path("M-20 24Q0 34 20 24","none",trim,3)+
        path("M-26 30V-30","none",wood,3)+path("M-26 -30L-6 -26L-10 -18L-6 -10L-26 -14Z",cloth,trim,2)+spot(-17,-21,3,trim,ink,1);
      front=path("M-9 -20L-6 -26L-3 -21L0 -28L3 -21L6 -26L9 -20Z",brass,ink,1.2);
    }else if(mage){
      const aura=AURA[army]||"#73fff5";
      back='<circle r="36" fill="none" stroke="'+aura+'" stroke-width="2.4" stroke-dasharray="7 5" opacity=".9"/>'+
        '<circle r="31" fill="'+aura+'" opacity=".12"/>';
      front=spot(-20,-26,5,aura,ink,1.2)+glint("M-22 -28L-19 -30L-18 -27Z");
    }else{
      // Héroe: hombreras realzadas con el color del ribete.
      front=pair(path("M10 -8Q24 -14 24 2L18 8Z",trim,ink,1.4));
    }
    const ogre=head==="ogre",slann=head==="toad";
    const body=slann?"":place(warrior(p,weapon,"",true),0,0,ogre?.98:1);
    return back+body+place(HEADS[head](cloth,trim,skin),0,ogre?-1:0,1)+front;
  }
  // Monturas y carros de mando: el personaje se dibuja sobre ellos.
  const STEEDS={
    pegasus:/Pegasus/,cauldron:/Cauldron/,dragon:/Dragon|Tatsu/,feather:/Griffon|Hippogriff|Giant Eagle|Warhawk|Lammasu/,
    bat:/Manticore|Wyvern|Winged Nightmare|Djinn/,elephant:/Elephant/,carpet:/Flying Carpet/,
    horse:/Unicorn|Qilin/,beast:/Carnosaur|Stegadon|Great Taurus|Bull Rhinox|Bear|Yozhin|Tiger|Giant Stag|Rat Ogre/
  };
  // Piel de cada montura para distinguirlas dentro de un mismo ejército.
  const HIDES={Tiger:"#d9822b",Qilin:"#79c2b2",Bear:"#6b4a32",Yozhin:"#55703c","Giant Stag":"#9a6b3f",Unicorn:"#efeee6",
    Carnosaur:"#7a8f3a","Stegadon Mount":"#5a8a6a","Great Taurus":"#8c2f1f","Bull Rhinox":"#77706a","Rat Ogre Bodyguard":"#7a5a4a"};
  const mountTypes=["Montura monstruosa","Montura especial","Carro de mando"];
  function modelFor({tipo,en:n}){
    if(mountTypes.includes(tipo))return "steed-"+(Object.keys(STEEDS).find(k=>STEEDS[k].test(n))||"chariot");
    if(n==="Sphinx")return "sphinx";
    if(/Dragon Ogre/.test(n))return "centaur";
    if(/Rat Swarms|Daemon Swarm/.test(n))return "swarm";
    if(n==="Doom Wheel")return "wheel";
    if(n==="Flame Cannon")return "flame";
    if(n==="Treeman Ancient")return "ancient";
    if(n==="Gotrek and Felix"||n==="The Witch Hunters")return "duo";
    if(n==="Asarnil The Dragonlord")return "dragon";
    if(["General","Héroe","Hechicero"].includes(tipo))return "hero";
    if(/Gyrocopter/.test(n))return "rotor";
    if(n==="Screaming Bell")return "bell";
    if(/Steam Tank/.test(n))return "tank";
    if(/Helblaster|Rocket/.test(n))return "volley";
    if(/Bolt Thrower|Bone Thrower|Spear Chukka|Triple Bows/.test(n))return "thrower";
    if(/Lobber|Skull Chukka|Doom Diver|Trebuchet|Scrap Launcher/.test(n))return "catapult";
    if(/Wagon/.test(n))return "wagon";
    if(tipo==="Artillería")return "cannon";
    if(tipo==="Carro")return "chariot";
    if(/Magic Carpets/.test(n))return "carpet";
    if(/Hounds|hounds|Wolves|Sabretusks|Komainu|Salamanders|Squig Herd/.test(n))return "wolf";
    if(/Harpies|Bats|Dragon Rider|Dragonlord|Terradons|Daemon Flyers|Greater Daemon/.test(n))return "bat";
    if(/Birdmen|Tengu|Valkyries|Eagles|Warhawk|Carrion|Pegasus/.test(n))return "eagle";
    if(/Elephants|Mammoth|Stegadon/.test(n))return "elephant";
    if(/Hydra|Spawn/.test(n))return "hydra";
    if(/Treeman|Fenbeast/.test(n))return "tree";
    if(tipo==="Monstruo")return "giant";
    if(/Wolf Riders|Wolfboyz|Boar Riders|Cold One|Rhinox|Raiders/.test(n))return "beast-rider";
    if(tipo==="Caballería")return /Pistoliers/.test(n)?"pistol":
      /Archers|Reavers|Desert Riders|Glade Riders|Hu Cavalry/.test(n)?"rider-bow":
      /Cossacks|Horsemen|Squires|Light Cavalry|Desert Dogs/.test(n)?"rider-sword":"knight";
    if(/Marauders|Rangers|Berserkers|Peasants|Gutter Runners|Zealots|Ungor|Orc Slaves|Mikata|Bannermen/.test(n))return "spear";
    if(/Grave Guard|Ironguts|Guards|Stormvermin/.test(n))return "halberd";
    if(/Halberd|Temple Guard/.test(n))return "halberd";
    if(/Crossbow|Marksmen|Besiegers/.test(n))return "crossbow";
    if(/Bowmen|Archers|Huntsmen|Slingers|Waywatchers|Glade Guard|Skinks|Skirmishers|Lumpin|Amazons/.test(n))return "bow";
    if(/Handgun|Blunderbuss|Teppo|Jezzail|Leadbelcher|Pirates/.test(n))return "gun";
    if(/Flagellants|Plague Monks|Zealots/.test(n))return "flail";
    if(/Axe|Slayer|Dwarf|Miner|Ogre|Berserk|Gor|Troll|Orc|Minotaur|Ulfwerener|Huscarl|Oni|Ironguts/.test(n))return "axe";
    if(/Pikemen|Legion|Fellowship|Republican Guard|Leopold|Spearmen|Guard|Goblins|Ashigaru|Clanrat|Skeletons/.test(n))return "spear";
    return "sword";
  }
  const slug=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const key=(army,u)=>(u.renombre?"renown":army)+"/"+slug(u.en);
  const format=(typeof module==="undefined"?geometry:require("./geometry")).baseFormat;
  function catalog(data){
    const entries=[];
    for(const a of [...data.ejercitos,{slug:"renown",nombre:"Renombre",unidades:data.renombre}]){
      for(const u of a.unidades.filter(u=>u.peanas||mountTypes.includes(u.tipo))){
        const shape=u.peanas?format(u):"round",model=modelFor(u);
        const [w,h]=shape==="wide"?[200,100]:shape==="tall"?[100,200]:[100,100];
        entries.push({id:key(a.slug,u),name:u.nombre,army:a.slug,faction:a.nombre,type:u.tipo,model,shape,w,h,
          ...(u.peanas?{}:{steed:u.en})});
      }
    }
    // Serie alternativa: otra librea y otra composición para cada miniatura.
    return [...entries,...entries.map(e=>({...e,id:e.id+"-alt",base:e.id,alt:true}))];
  }
  // Librea alternativa: la tela se oscurece y el ribete pasa a metal claro.
  const darken=(hex,f)=>"#"+hex.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*f).toString(16).padStart(2,"0")).join("");
  // Variantes de regimiento. Los perfiles afines conservan el lenguaje del ejército.
  const variants={
    "gutter-runners":["#303448","hood"],"mikata-ronin-monks":["#d59742","fur"],
    "black-orcs":["#262933","horn"],"boar-riders":["#d19738","horn"],"goblin-hero":["#58328c","ears"],
    "goblin-shaman":["#58328c","ears"],"skink-hero":["#22519e","ears"],"grail-knights":["#e7e4c7","crest"],
    "trolls":["#397766","ears"],"ghouls":["#7e7549","ears"],"ethereal-host":["#8dddd3","hood"],
    "camel-riders":["#daa866","fur"],"paymaster":["#275274","fur"],"waywatchers":["#243b45","hood"],
    "dryads":["#80472f","horn"],"dragon-ogre-shaggoth":["#473b35","crest"],"doombull":["#2f3442","horn"],
    "ulfwerener":["#56617c","fur"],"terracotta-warriors":["#d27648","fur"],"ninja":["#23263b","hood"],
    "alcatani-fellowship":["#9c2735","fur"],"riccos-republican-guard":["#3343a3","crest"],
    "leopolds-leopard-company":["#d68831","fur"],"braganzas-besiegers":["#632043","crest"],
    "the-cursed-company":["#5c408d","bone"],"mengils-manflyers":["#34325d","crest"],
    "anakondas-amazons":["#b75627","crest"],"bearmen-of-urslo":["#855135","fur"],
    "tichi-huichis-raiders":["#ac6436","crest"]
  };
  function steed(p,m,rider){
    const hide=p[2];
    // Cuello y cabeza al frente (norte) para que la bestia se lea por encima del jinete.
    const head=(c,beak)=>place(path("M-6 -14Q-8 -30 -6 -38H6Q8 -30 6 -14Z",c)+path("M-9 -38L0 -52L9 -38L5 -30H-5Z",c)+
      (beak?path("M-3 -50L0 -58L3 -50Z",p[1]):pair(path("M5 -44L12 -52L9 -40Z",c)))+pair(spot(4,-42,1.6,ink,"none")),0,-8,.62);
    if(m==="steed-dragon")return place(wings(p,true),0,4,.47)+head(hide)+place(rider,0,10,.44);
    if(m==="steed-feather")return place(wings(p,false),0,4,.47)+head(light,true)+place(rider,0,10,.44);
    if(m==="steed-bat")return place(wings(p,true),0,4,.46)+head(hide)+place(rider,0,10,.42);
    if(m==="steed-pegasus")return place(wings(p,false),0,6,.44)+place(mount(p),0,4,.5)+place(rider,0,4,.42);
    if(m==="steed-cauldron")return place(engine(p,"bell"),0,4,.5)+place(rider,0,26,.38);
    if(m==="steed-elephant")return place(beast(p,"elephant"),0,2,.52);
    if(m==="steed-carpet")return place(path("M-39 -72L0 -85L39 -72V72L0 85L-39 72Z",p[0],p[1],5),0,0,.52)+place(rider,0,0,.6);
    if(m==="steed-horse"||m==="steed-beast")return place(mount(p,m==="steed-beast"),0,4,.52)+place(rider,0,6,.42);
    return place(engine(p,"wagon"),0,18,.36)+pair(place(mount(p),11,-20,.34))+place(rider,0,16,.38);
  }
  function draw({army,model:m,w,h,shape,id,steed:mountName,alt,type}){
    const p=[...palettes[army]],tall=shape==="tall",name=id.split("/")[1].replace(/-alt$/,"");
    if(variants[name])[p[0],p[3]]=variants[name];
    if(mountName&&HIDES[mountName])p[2]=HIDES[mountName];
    if(alt){p[0]=darken(p[0],.62);p[1]=steel}
    let art;
    if(m.startsWith("steed-"))art=steed(p,m,hero(p,army,"","Héroe"));
    else if(m==="duo")art=place(warrior(p,name==="gotrek-and-felix"?"axe":"gun"),-18,-4,.64)+place(warrior(p,"sword"),18,6,.64);
    else if(m==="dragon")art=place(wings(p,true),0,0,.49)+place(warrior(p,"spear"),0,2,.77);
    else if(m==="ancient")art=place(beast(p,"tree"),0,0,.6);
    else if(m==="hero")art=place(hero(p,army,name,type),0,4,1.02);
    else if(shape==="round")art=place(warrior(p,m==="Hechicero"||m==="staff"?"staff":"sword",m),0,2,1.06)+
      (alt?path("M-24 26L-24 -32","none",wood,3)+path("M-24 -32L-6 -27L-24 -20Z",p[1]):"");
    else if(m==="wheel")art=place(engine(p,"bell"),0,4,.85)+
      pair(path("M15 -73H37V73H15Z",iron)+[-60,-30,0,30,60].map(y=>place(path("M15 -7H37V7H15Z",brass),0,y)).join(""));
    else if(m==="flame")art=engine(p,"cannon")+pair(path("M15 -4V-70L25 -79L32 -69V-4Z",brass)+spot(24,-55,5,"#fa572c"));
    else if(["thrower","cannon","tank","catapult","bell","wagon","volley"].includes(m))art=engine(p,m);
    else if(m==="rotor")art=engine(p,"tank")+pair(path("M0 0L-34 -73L-22 -80L8 -12Z",steel))+place(pair(path("M0 0L-34 -73L-22 -80L8 -12Z",iron)),0,0,1,180)+spot(0,0,10,brass);
    else if(m==="chariot")art=place(engine(p,"wagon"),0,42,.67)+pair(place(mount(p),22,-32,.72));
    else if(m==="carpet")art=path("M-39 -72L0 -85L39 -72V72L0 85L-39 72Z",p[0],p[1],5)+place(warrior(p,"bow"),0,0,1.1);
    else if(["knight","pistol","rider-bow","rider-sword","beast-rider"].includes(m))art=place(mount(p,m==="beast-rider"),0,0,1.1)+
      place(warrior(p,m==="pistol"?"gun":m==="rider-bow"?"bow":m==="rider-sword"?"sword":"spear"),0,1,1.1);
    else if(m==="swarm")art=[-72,-24,24,72].map(x=>place(mount(p,true),x,-21,.28,-13)+place(mount(p,true),x+6,21,.29,16)).join("");
    else if(m==="wolf")art=tall?place(mount(p,true),0,0,1.12):[-55,0,55].map(x=>place(mount(p,true),x,0,.55)).join("");
    else if(m==="bat"||m==="eagle")art=tall?[-50,46].map(y=>place(wings(p,m==="bat"),0,y,.51)).join(""):wings(p,m==="bat");
    else if(["giant","hydra","elephant","tree","sphinx","centaur"].includes(m))art=beast(p,m);
    else if(tall)art=(alt?[-56,0,56]:[-44,45]).map(y=>place(warrior(p,m),0,y,alt?.8:1.12)).join("");
    else{
      const big=/ogre|troll|kroxigor|yhetee|ironguts|minotaur|maneaters|treekin/.test(name);
      // La alternativa forma en dos filas: cuatro delante y tres detrás.
      art=alt&&!big?[[-64,-14],[-21,-14],[21,-14],[64,-14],[-43,22],[0,22],[43,22]].map(([x,y],i)=>place(warrior(p,m),x,y,.64,i%2?-4:4)).join(""):
        (big?[-43,43]:[-64,0,64]).map((x,i)=>place(warrior(p,m),x,i%2?2:8,big?1.12:.94,i%2?0:x<0?-3:3)).join("");
    }
    // El resto de modelos alternativos se reflejan y giran levemente.
    const infantry=["sword","spear","halberd","axe","bow","crossbow","gun","flail"].includes(m);
    if(alt&&m==="hero")art='<g transform="scale(-1 1)">'+art+'</g>';
    else if(alt&&shape!=="round"&&!(infantry&&!tall))art='<g transform="scale(-1 1)">'+art+'</g>';
    return '<g stroke-linecap="round" stroke-linejoin="round">'+place(art,w/2,h/2)+'</g>';
  }
  function file(entry){
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(entry.w*4)+'" height="'+(entry.h*4)+
      '" viewBox="0 0 '+entry.w+' '+entry.h+'" preserveAspectRatio="xMidYMid meet">\n'+draw(entry)+'\n</svg>\n';
  }
  return {catalog,draw,key,format,file};
})();
if(typeof module!=="undefined")module.exports=miniatures;
