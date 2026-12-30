"use strict";

// Miniaturas originales por peana. El frente es siempre el norte del dibujo.
// El mismo trazado sirve para la pizarra, los SVG individuales y la galería.
const miniatures=(()=>{
  // Tela, ribete, piel o cuero.
  const palettes={
    empire:["#bc3640","#ffce63","#da9366"],
    "tomb-kings":["#118e94","#ffce5e","#f4e3b1"],
    chaos:["#9e2039","#ef9740","#9a6058"],
    orcs:["#bd4a2d","#ffd268","#8cb454"],
    "high-elves":["#277fb7","#ffe289","#f1b08a"],
    dwarfs:["#206888","#f4ac52","#c6763f"],
    skaven:["#7f4852","#cbe458","#9d6d54"],
    lizardmen:["#149b99","#ffad45","#60c3b0"],
    bretonnia:["#2849ae","#ffe075","#dea67b"],
    kislev:["#9d2651","#ffdb7b","#c7835e"],
    "dark-elves":["#7d49aa","#74e0db","#d7aec2"],
    daemons:["#c53761","#ffc757","#c7606d"],
    "vampire-counts":["#672848","#73e4c9","#d4d7b3"],
    araby:["#047c92","#ffc458","#b87548"],
    "dogs-of-war":["#9c3926","#ffde87","#d88f5a"],
    "ogre-kingdoms":["#974331","#94d4d6","#d89563"],
    albion:["#33867e","#f3bd54","#d78c59"],
    goblins:["#664193","#ffe26a","#85b544"],
    "witch-hunters":["#363548","#f9ad49","#cb895f"],
    "chaos-dwarfs":["#bc3032","#ffa33e","#995b46"],
    "wood-elves":["#367449","#f6d477","#de9964"],
    beastmen:["#793b39","#efab56","#9c6443"],
    norse:["#2c6981","#f5b04c","#e2a56d"],
    cathay:["#ac2832","#ffc948","#d1925a"],
    nippon:["#303f69","#ff7950","#d59366"],
    renown:["#17776e","#ffc955","#d58b65"]
  };
  const ink="#201c28",iron="#687681",steel="#bccdd1",light="#fff2cb",wood="#995a32",brass="#d59239";
  const path=(d,c="none",stroke=ink,w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const spot=(x,y,r,c,s=ink,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
  const glint=(d,c=light)=>path(d,c,"none");
  const place=(svg,x=0,y=0,z=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+z+')">'+svg+'</g>';
  const pair=svg=>svg+'<g transform="scale(-1 1)">'+svg+'</g>';
  const shade=(x,y,w,h)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="#111223" opacity=".48"/>';
  function weapon(model,trim){
    if(model==="claws")return pair(path("M14-7 12-22 16-18 20-26 21-18 27-22 24-5Z",light));
    if(model==="sling")return path("M17 7Q5-29 20-33Q35-29 17 7","none",wood,3)+spot(20,-32,5,steel);
    if(model==="pick")return path("M19 18V-34","none",wood,5)+path("M1-22Q15-41 32-25L19-28Z",steel);
    if(model==="bow")return path("M-23 -18L0 -5L23 -18","none",light,1.3)+path("M-24 -17Q0 -35 24 -17","none",wood,4)+path("M0 -7V-34","none",light,2)+path("M-3 -31L0 -40L3 -31Z",steel);
    if(model==="crossbow")return path("M-22 -19L0 -8L22 -19","none",light,1.5)+path("M-23 -17Q0 -29 23 -17","none",iron,5)+path("M-3 -29H3V-1H-3Z",wood)+glint("M-1 -16V-33L2 -27V-16Z");
    if(model==="gun")return path("M12 19L13 -12L16 -38H22L20 -10L22 15Z",wood)+path("M13 -13L15 -41H23L21 -13Z",iron)+glint("M16 -39H19L17 -16H15Z",steel)+path("M12 -33H24V-29H12Z",trim);
    if(model==="axe")return path("M19 18V-28","none",wood,5)+path("M10 -32L22 -30L30 -36Q35 -22 27 -12L20 -21H10Z",steel)+glint("M29 -33Q34 -22 27 -14L26 -19Z");
    if(model==="staff")return path("M19 22L20 -20","none",trim,4)+path("M10 -24L20 -40L30 -24L20 -14Z",trim)+path("M15 -24L20 -34L25 -24L20 -19Z","#73fff5",iron,1);
    if(model==="sword")return path("M14 12L19 -27L25 -36L26 -26L19 13Z",steel)+glint("M16 5L24 -32L20 5Z")+path("M12 -3L27 -1","none",trim,4);
    if(model==="flail")return path("M17 13L20 -14L15 -29","none",brass,4)+spot(15,-30,8,iron)+spot(13,-32,2,steel,"none");
    return path("M19 25V-25","none",wood,5)+path("M13 -26L19 -44L25 -26L19 -20Z",steel)+glint("M15 -26L19 -40V-24Z")+
      (model==="halberd"?path("M18 -28L8 -24L5 -12L19 -18Z",steel):"");
  }
  // La silueta se elige por regimiento antes de aplicar la librea del ejército.
  // Los auxiliares y mercenarios conservan su anatomía en cualquier lista.
  const peoples=[
    [/rat-ogre/,"rat"],[/hobgoblin|wolfboyz|goblin|gnoblar|^(wolf-riders|wolf-chariots)$/,"goblin"],
    [/black-orcs|orc-slaves|armoured-orcs/,"orc"],[/^dwarfs$|slayer-pirates|troll-slayers|^miners$/,"beard"],
    [/^trolls$/,"troll"],[/^ogres$|mercenary-ogres|maneaters|^oni$/,"ogre"],
    [/^giant$|slave-giant|storm-giant/,"giant"],[/^skeleton|bone-giant|grave-guard|black-knights|cursed-company|liche/,"skull"],
    [/^zombies$|^ghouls$/,"ghoul"],[/ethereal/,"spirit"],[/^necromancer/,"hood"],
    [/^skink|tichi-huichi/,"skink"],[/slann/,"toad"],[/grey-seer/,"seer"],
    [/doombull|minotaur|bull-centaur/,"bull"],[/dragon-ogre/,"drake"],[/dryads|treekin|branchwraith/,"dryad"],
    [/^witch-elves|mengil/,"darkhelm"],[/^enchantress$/,"lady"],[/^warrior-priest$|flagellants|zealots/,"tonsure"],
    [/^paymaster$/,"hat"],[/^ninja$|waywatchers|vesperos/,"hood"],[/^ashigaru/,"cathayhat"],
    [/terracotta/,"terracotta"],[/^ungor/,"goat"],[/berserkers|marauder|bearmen/,"viking"],
    [/ulfwerener|yhetees|gorgers/,"feral"],[/desert-dogs/,"turban"],[/^rangers$/,"beard"]
  ];
  function appearance(army,name,alt){
    const p=[...palettes[army]];
    if(variants[name])p[0]=variants[name];
    p.name=name;p.army=army;
    p.head=peoples.find(([re])=>re.test(name))?.[1]||HEAD_BY_ARMY[army];
    const hides={rat:"#a58574",seer:"#f1efe4",skull:"#f3e5bc",skink:"#46b9cc",troll:"#6b9982",
      orc:"#81a652",goblin:"#94be57",ogre:"#d59465",giant:"#bc845a",ghoul:"#a2ae87",
      spirit:"#96ecdb",bull:"#9b583c",goat:"#aa7d52",drake:"#73916a",feral:"#bdcbd3",dryad:"#966239"};
    p[2]=hides[p.head]||p[2];
    if(name==="red-guard")p[0]="#c5362f";
    if(name==="cossacks")p[0]="#347294";
    if(name==="war-hydra")p[2]="#60837e";
    if(name==="witch-elves")p[0]="#a03566";
    if(alt){p[0]=darken(p[0],.62);p[1]=variants[name]?palettes[army][0]:steel}
    return p;
  }
  // Escudos vueltos hacia el frente, con un emblema que se pueda leer en la mesa.
  function buckler(p){
    const [c,t]=p;
    const round=["beard","tallhat","viking","woad","orc","bull","goat","rat","saurian","skink"].includes(p.head);
    if(round){
      const rune=["beard","tallhat"].includes(p.head)?"M-6 3L0-6 6 3 0 7Z":
        p.head==="viking"?"M-9-3 9 3M3-9-3 9":"M-7 0H7M0-7V7";
      return place(spot(0,0,11,t)+spot(0,0,8.5,c,ink,1)+path(rune,"none",t,2)+spot(0,0,3,steel,ink,1),-22,1);
    }
    const blade=["elfhelm","darkhelm","leafhood","daemon"].includes(p.head);
    return place(path(blade?"M-7-13L5-17 10-1 0 17-9 5Z":"M-9-13H9V7L0 16-9 7Z",c,t,2.7)+
      path(p.head==="skull"?"M0-8L6-2 0 6-6-2ZM0 6V12":p.head==="greathelm"?"M-8-4H8M0-12V11":"M-5 5L0-7 5 5","none",t,2.6),-21,0,1,7);
  }
  function warrior(p,model,rank=""){
    const [c,t,s]=p,h=p.head;
    const short=h==="beard"||h==="tallhat",small=h==="goblin"||h==="skink";
    const brute=["bull","ogre","orc","giant","troll","drake","feral"].includes(h);
    const dead=h==="skull",wooden=h==="dryad",mage=rank==="mage";
    const slim=["elfhelm","leafhood","darkhelm"].includes(h);
    const north=["woad","furhat","viking","goat"].includes(h);
    const robe=path(slim?"M-13 0L-19 28-5 23 0 34 8 24 20 29 13 0Z":
      short?"M-22-9H21L25 16Q0 31-25 16Z":small?"M-14-6 14-6 18 20 0 28-18 20Z":
      "M-17-7H17L21 23 9 20 0 31-10 21-21 25Z",c)+
      path(short?"M-20 12Q0 25 21 12":"M-15 16L0 24 15 16","none",t,2.4)+
      glint("M-12 0L-6 19 0 9 6 20 12 0Z","#15132066");
    let body=robe,back="";
    if(dead){
      body=path("M-11 0-17 23-8 19-4 29 1 19 8 26 15 20 9 0Z",c)+
        path("M0-6V23","none",s,4)+pair(path("M0 13 12 21 17 20M0-3 16-8 19 3","none",s,4)+
          path("M2-1Q14-5 11 1M2 5Q14 1 10 7M2 11Q12 8 8 12","none",s,2.7));
    }else if(wooden){
      body=path("M-8-10L-16 0-26-6-20 6-31 16-14 10-20 24-5 14 0 30 7 12 21 26 14 5 30 11 18-8 7-11Z",wood)+
        pair(path("M3 9L24 0 29 8 20 7 18 17 8 10Z","#86a544")+spot(15,9,3,t,ink,1));
    }else if(brute){
      body=path("M-29-8Q0-21 29-8L30 10 18 17 13 28-12 28-18 16-30 10Z",s)+
        path("M-20 6Q0 15 20 6L17 23 0 32-19 23Z",c)+path("M-18 14Q0 21 18 14","none",wood,6)+spot(0,17,6,t);
    }else if(h==="rat"||h==="seer"||h==="saurian"||h==="skink"){
      const rat=h==="rat"||h==="seer";
      back=rat?path("M-1 14Q-19 36 7 32Q24 29 25 14","none",ink,5)+path("M-1 14Q-19 36 7 32Q24 29 25 14","none","#e59a89",2.7):
        path("M-11 1Q-14 21 14 34L8 21 12 2Z",s)+path("M-3 15L5 19M0 22L8 24","none",t,2);
      body=place(robe,0,-1,.81);
    }else if(h==="ghoul"||h==="spirit"){
      body=path("M-18-9 17-7 23 24 14 19 11 31 4 21-5 34-8 19-21 27Z",h==="spirit"?s:"#675b49")+
        pair(path("M9-2 23-6 21-22","none",s,6));
    }
    const plate=short||brute?path("M6-9L20-15 29-10 28 8 18 13 8 6Z",iron)+
      path("M9-7L20-12 26-9 24 3 14 6Z",short?steel:c,ink,1)+path("M13 1L25-3","none",t,2):
      slim?path("M7-10Q27-22 26-17L20 6 13 12 7 7Z",h==="darkhelm"?iron:steel)+path("M11 4 23-13","none",t,2):
      north?path("M6-9 19-14 25-8 21-7 28 1 21 0 20 11 13 6 10 12Z","#af8757"):
      path("M8-7Q26-15 24 5L16 11 6 7Z",mage?c:steel)+path("M10-5Q19-9 22-4","none",t,2.5);
    const arms=dead||wooden?"":pair(place(plate,0,0,small?.82:1)+spot(18,-10,4,s,ink,1.3));
    const shield=!mage&&!wooden&&!["bow","crossbow","gun","claws","pick","sling","flail"].includes(model)&&
      !["feral","ghoul","spirit"].includes(h);
    const hat=HEADS[h](c,t,s,p.name);
    const head=place(hat,0,0,rank?1:small?.89:brute?1.04:.95);
    const accent=mage?AURA[p.army]||"#73fff5":t;
    const plume=h==="greathelm"||h==="elfhelm"||h==="darkhelm"?path("M-4 1Q-7 21 0 23Q8 13 4 1Z",c,t,1.3):"";
    const staff=mage?spot(20,-25,4,accent,ink,1.2):"";
    const crest=p.name==="oni"?pair(path("M6-16 13-27 12-10Z",light)):p.army==="goblins"&&h==="goblin"?path("M-4-19Q-20-28-3-35Q-9-28 1-27Z",t,ink,1.3):"";
    return shade(1,4,short||brute?31:small?22:27,short?19:24)+back+body+arms+
      (shield?buckler(p):"")+head+crest+plume+weapon(model,t)+staff;
  }
  // Cabeza al norte. Los animales se dibujan completos, incluso sin jinete.
  function animal(p,kind){
    const [c,t]=p;
    const bear=kind==="bear",boar=kind==="boar",reptile=kind==="lizard",rat=kind==="rat";
    const hide={bear:"#845232",boar:"#704834",lizard:"#57945f",rat:"#956c65",rhino:"#888480",
      wolf:"#746b63",tiger:"#df8733",hound:"#b7804e",stag:"#ad7344",bull:"#8b4534",camel:"#dba05d"}[kind]||p[2];
    const dark=darken(hide,.56),highlight=bear?"#bc8952":"#fff0c888";
    if(kind==="squig")return shade(0,8,36,45)+pair(path("M9 12L33 27 38 55 21 48Z","#b63e2b"))+
      spot(0,-12,39,"#cc3c2c")+path("M-31-28Q0-59 31-28Q0-12-31-28Z",ink)+
      [-17,0,17].map(x=>place(path("M-6-24 0-40 6-24Z",light),x,0)).join("")+
      pair(spot(15,-9,7,"#ffcc48")+spot(15,-12,3,ink));
    const broad=bear||boar||kind==="rhino"||kind==="bull";
    const body=path(broad?"M0-51Q-46-53-33 10Q-29 65 0 59Q37 60 33-5Q43-53 0-51Z":
      "M0-50Q-32-53-22-9L-17 13Q-30 53 0 54Q31 54 17 13L23-15Q29-50 0-50Z",hide)+
      glint(broad?"M-27 21Q-38-26-20-35L-16-5-23 0-14 40Z":"M-19-29L-8-19-12 8-7 37-17 21-14 5Z",highlight);
    const tail=rat||kind==="tiger"?path("M0 39Q-8 80 28 69Q43 60 33 51","none",rat?"#d39280":hide,7):
      bear||boar?spot(0,56,7,dark):path("M-11 38Q-17 68 18 80L12 62 16 42Z",hide);
    const face=path(bear?"M-23-40Q-31-64-12-65L-7-74H7L12-65Q31-64 23-40L0-28Z":
      "M-19-42L-12-59-7-75H7L12-59 19-42 0-31Z",hide)+
      pair(spot(9,-54,3,ink)+spot(9,-55,1.3,light,"none"))+
      path("M-6-67H6L10-54H-10Z",highlight,"none")+spot(0,-71,5,dark);
    let features=bear||rat?pair(spot(19,-41,8,hide)+spot(19,-41,4,rat?"#efa2a3":dark,"none")):
      pair(path("M9-44L22-51 18-31Z",dark));
    if(boar||kind==="bull")features+=pair(path("M9-58Q24-55 27-75Q35-47 10-48Z",light));
    if(reptile)features+=pair(path("M10-44L33-52 27-33 35-27 13-21Z",c,t,2))+
      [-32,-12,8,28,48].map(y=>place(path("M-6-5L0 9 6-5Z",t),0,y)).join("");
    if(kind==="tiger")features+=pair([-21,-6,9,24].map(y=>place(glint("M7 0 22-4 19 5Z",ink),0,y)).join(""));
    if(kind==="lion")features+=pair([-39,-22,-9].map(y=>spot(20,y,11,"#be7337")+spot(20,y,5,t)).join(""))+spot(0,-29,12,brass)+spot(0,-29,6,c);
    if(kind==="stag")features+=pair(path("M10-52L31-59 38-79M31-59L26-75M31-59L41-57","none",light,4));
    if(kind==="rhino")features+=path("M-8-57L0-84 8-57Z",light);
    if(kind==="camel")features+=spot(0,24,16,hide,dark,3)+path("M-10-49Q0-29 10-49","none",t,4);
    return shade(1,1,broad?35:25,61)+tail+
      pair(path("M13-17L26-47 31-43 26-9M10 19L29 37 26 58 16 49Z",dark))+
      body+face+features+path("M-19-25Q0-14 19-25","none",c,6)+spot(0,-20,4,t);
  }
  function animalKind(p){
    const n=p.name;
    if(/wolf|wolves|wolfboyz/.test(n))return "wolf";
    if(/bear/.test(n))return "bear";
    if(n==="komainu")return "lion";
    if(/salamander|cold-one|tichi-huichi|carnosaur/.test(n))return "lizard";
    if(/boar|tuskgor/.test(n))return "boar";
    if(/rhinox/.test(n))return "rhino";
    if(/tiger|sabretusk/.test(n))return "tiger";
    if(/giant-stag|wild-riders/.test(n))return "stag";
    if(/squig/.test(n))return "squig";
    if(/rat-swarms/.test(n))return "rat";
    if(/camel/.test(n))return "camel";
    if(/taurus/.test(n))return "bull";
    if(/hounds/.test(n))return "hound";
  }
  function dinosaur(p){
    return place(animal(p,"lizard"),0,2,1.05)+path("M-35-43Q0-70 35-43L28-16 0-7-28-16Z","#29785e",p[1],3)+
      pair(path("M10-42 23-83 22-46Z",light))+path("M-5-71L0-91 5-71Z",light)+
      path("M-30-14H30V36H-30Z","#836032",p[1],4)+path("M-25-8H25V30H-25Z",p[0]);
  }
  function flyingUnit(p,m){
    const dragon=m==="dragon-rider",pegasus=m==="pegasus-rider";
    return (dragon?path("M-8 0Q-26 57 29 89Q7 42 13 0Z",p[2]):"")+
      place(wings(p,dragon),0,-8,.52)+
      (pegasus?place(mount(p),0,1,.91):dragon?place(HEADS.drake(p[0],p[1],"#478a6e"),0,-34,1.25):
        path("M-11-18 0-51 11-18Z",light))+
      place(warrior(p,m==="hawk-rider"?"bow":"spear"),0,6,.82);
  }
  function mount(p,beast=false){
    const kind=animalKind(p);
    if(kind)return animal(p,kind);
    if(p.head==="skull"&&p.name!=="sphinx")return path("M0-44V59","none",light,8)+
      pair(path("M7-18L20-48M6 22L20 50","none",light,6)+[-19,-7,5,17,29].map(y=>place(path("M2-3Q21-4 18 8","none",light,5),0,y)).join(""))+
      path("M-16-37L-9-67-6-75H6L9-67 16-37 0-29Z",light)+pair(spot(7,-53,4,ink))+
      path("M-9-63H9","none",p[1],4);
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
      path("M-45 -8H45V8H-45Z",brass)+top+pair(spot(36,0,7,trim))+details(p,model);
  }
  function wings(p,bat){
    const [cloth,trim]=p;
    const feather=path("M8 0Q35-45 83-38L70-19 89-17 67 1 83 6 53 17 61 24 21 23Z",steel)+
      path("M17 7L75-30M20 14L67-10M22 20L57 6","none",iron,4)+
      path("M10-6Q49-53 85-38Q49-29 17 6Z",light);
    const membrane=path("M7-5 34-34 90-26Q64-6 79 15Q52 3 48 30Q30 12 13 29Z",cloth)+
      path("M12 0 34-34 90-26M34-34 75 10M34-34 48 26M34-34 20 18","none",trim,3)+
      path("M34-32L38-43 42-32Z",light);
    const frame=path("M10-12 76-33 88 0 44 14 15 13Z","#e7c793",wood,4)+
      path("M40-22 44 11M63-28 69 5M11-2 82-13","none",wood,3);
    const mechanical=/birdmen/.test(p.name);
    const rider=/birdmen|tengu|valkyries|harpies|daemon-flyers/.test(p.name);
    let centre=path("M-12 9L-21 39L0 33L21 39L12 9Z",cloth)+path("M0-32Q-37-2 0 29Q37-2 0-32Z",iron);
    if(rider)centre+=place(warrior(p,mechanical?"crossbow":"sword"),0,2,.93);
    else if(bat)centre+=pair(path("M2-20L15-39 17-11Z",cloth))+spot(0,-15,12,cloth)+pair(spot(5,-19,2,light));
    else centre+=spot(0,-17,13,p.name==="carrion"?"#bd6643":light)+path("M-6-22L0-44 6-22Z",trim);
    return pair(mechanical?frame:bat?membrane:feather)+centre;
  }
  function swarm(p){
    return [-72,-24,24,72].map((x,i)=>[-1,1].map(side=>{
      const critter=p.army==="skaven"?animal(p,"rat"):warrior(p,"claws");
      return place(critter,x+side*4,side*21,p.army==="skaven"?.275:.47,(i%2?-1:1)*side*13);
    }).join("")).join("");
  }
  function brood(p){
    const tentacle=path("M0 10Q-28-14 3-37T-1-76","none",ink,11)+
      path("M0 10Q-28-14 3-37T-1-76","none",p[0],7)+spot(-1,-76,5,p[1]);
    return pair(place(tentacle,10,1,.92,12)+place(tentacle,10,9,.88,164))+
      spot(0,0,31,p[2])+pair(path("M3-6 11-27 21-7Z",light))+spot(0,5,16,p[1])+spot(0,5,9,ink);
  }
  function details(p,model){
    // Características de la dotación y de la máquina que ocupa el centro de la peana.
    const [c,t]=p;
    if(model==="catapult"){
      if(p.name==="skull-chukka")return place(HEADS.skull(c,t,null,"skull"),0,-49,.85);
      if(p.name==="doom-diver")return place(wings(p,true),0,-52,.32)+place(HEADS.goblin(c,t,p[2]),0,-50,.65);
      if(p.name==="trebuchet")return path("M-23 44L0-25 23 44M-23 42H23","none","#dcb077",5)+path("M-16 21H16V48H-16Z",wood,t,3);
    }
    if(model==="thrower"&&p.army==="cathay")return pair(path("M16-12 27-66 32-18Z",light)+path("M8-7 29-18 44-10","none",t,4));
    if(model==="volley"&&/rocket/.test(p.name))return [-17,0,17].map(x=>place(path("M-8 0 0-19 8 0Z",c,t,2),x,-69)).join("");
    if(model==="cannon"&&p.army==="skaven")return path("M-12-66 0-93 12-66 0-49Z","#8adb42","#294334",3)+
      path("M0-86V-54","none",light,3)+pair(path("M14-47Q35-30 14-10","none",t,4));
    if(p.name==="black-coach")return path("M-29-34H29V43H-29Z","#251a29",t,3)+path("M-17-16-9-23H9L16-16 10 30H-10Z",c,t,2);
    if(p.name==="war-altar")return path("M-19-24H19V36H-19Z",brass)+path("M0-21V32M-16-7H16","none",light,6);
    if(model==="tank")return p.army==="dwarfs"?place(HEADS.beard(c,t,p[2],"pilot"),0,21,.78):
      path("M-24-16H24V-6H-24Z",brass)+pair(spot(15,-11,2,light))+place(HEADS.hat(c,t),0,17,.81);
    if(model==="bell"&&p.army==="skaven")return path("M-17-12H17L0 19Z",ink,t,3)+
      path("M0-9 7 0 0 13-7 0Z","#a7f543")+place(HEADS.rat(c,t,p[2]),0,46,.86);
    if(model==="wagon"||model==="bell")return "";
    return place(HEADS[p.head](c,t,p[2],p.name),0,39,.88);
  }
  function beast(p,model,rider){
    const [cloth,trim,skin]=p;
    if(model==="sphinx")return place(mount(p,true),0,3,1.1)+
      path("M-36 -50Q0 -91 36 -50L30 6L11 -5L0 5L-11 -5L-30 6Z",trim)+
      pair(path("M9 -56L32 -47L30 -34L11 -42M11 -31L29 -23L28 -13L9 -21Z",cloth))+
      spot(0,-38,17,brass)+path("M0 -63L6 -46L0 -21L-6 -46Z",trim)+spot(0,-39,4,cloth)+place(HEADS.nemes(cloth,trim),0,-36,1.08);
    if(model==="giant"&&p.head==="skull")return pair(path("M8 1L14 38 9 72","none",light,9)+
      spot(14,38,7,light)+path("M4 71H19","none",light,8))+place(warrior(p,"axe"),0,-17,1.31);
    if(model==="giant")return pair(path("M4 -15L7 43L3 60L21 66L30 58L21 28L30 -14Z",wood)+
      path("M6 22L24 25L27 40L5 35Z",iron))+place(warrior(p,"axe"),0,-13,1.35);
    if(model==="hydra"&&p.name==="chaos-spawn")return brood(p);
    if(model==="hydra")return path("M1 88Q31 54 4 25","none",skin,15)+
      [-25,0,25].map(x=>place(path("M0 42Q22 12 0 -45","none",skin,16)+path("M-11 -54L0 -76L11 -54L8 -34H-8Z",skin)+pair(spot(6,-53,2,light)),x,0,.98,-x*.42)).join("")+
      spot(0,20,29,skin)+pair(path("M4 13L23 -2L16 29Z",trim));
    if(model==="elephant")return shade(0,0,40,75)+path("M0 -32Q-28 -62 12 -84","none",iron,13)+
      pair(path("M10 -42Q35 -60 24 -83Q46 -56 21 -34Z",light)+path("M12 -43Q58 -51 40 -10L13 5Z",iron))+
      path("M0 -50Q-49 -27 -29 51Q-7 85 29 51Q49 -31 0 -50Z",iron)+path("M-32 -6H32V45L0 55L-32 45Z",cloth,trim,5)+place(rider||warrior(p,"spear"),0,14,.82);
    if(model==="tree"){
      const ancient=p.name==="treeman-ancient",fen=p.name==="fenbeast";
      const canopy=fen?"#506952":cloth;
      return path("M0 73L-21 49L-9 12L-33-34L34-54L22 40Z",wood)+
        pair(path("M10 24L38-19 31-37 45-54M38-19 44-27M13 44 31 62","none",wood,6))+
        [[0,-40],[-24,-14],[21,29],[-18,39],[25,-18],[0,2]].map(([x,y])=>place(spot(0,0,20,canopy)+
          glint("M-14-4-4-14 10-6-2-3-9 10Z",fen?"#8eaa76":"#9ec25d"),x,y)).join("")+
        path("M-19-20-10-30 4-23 21-33 14 2 0 18-17 1Z",fen?"#4d4830":wood)+
        pair(path("M3-10 15-17 10-6 4-5Z",ancient?"#73ffe3":"#ffe68a"))+
        (ancient?pair(path("M7-23 23-39 16-57M23-39 34-48","none",trim,5)):fen?
          pair(path("M2 9Q14 26 9 44M14 9Q21 27 23 38","none","#a7b379",4)):"");
    }
    return place(mount(p,true),0,1,1.08)+place(warrior(p,"axe"),0,-5,1.24);
  }
  // Personajes con aspecto propio de su ejército. El tocado sale del nombre o del ejército;
  // el papel añade capa y estandarte (General), arma del ejército (Héroe) o bastón y aura (Hechicero).
  // Vista cenital: el frente apunta arriba y la cabeza está en (0,-5) con radio 13.
  const HEADS={
    hat:(c,t)=>spot(0,-5,17,c)+spot(0,-5,12,iron,t,2)+path("M-9-10Q0-17 9-10L4-6-4-6Z",steel,ink,1)+
      path("M-8 1Q-30-13-17-26Q-11-25-14-17L-8-18-11-10-4-8Z",light)+spot(-9,-2,3,t,ink,1),
    widebrim:(c,t)=>spot(0,-5,19,ink,ink,1)+spot(0,-5,17,"#2a2730")+spot(0,-5,10,c)+path("M-4 -15H4V-11H-4Z",t),
    morion:(c,t)=>path("M-17 -5Q0 -30 17 -5Q0 2 -17 -5Z",steel)+path("M0-26V8","none",t,3)+path("M-13-6H13","none",iron,3),
    horned:(c,t)=>path("M-14-6 0-22 14-6 12 7 0 14-12 7Z",iron)+
      pair(path("M9-11Q24-14 26-32Q33-10 12-1Z",light)+path("M3-9 12-12 8-7 4-6Z","#ff5934",ink,1))+
      path("M0-19V9","none",t,3)+spot(0,-2,3,c),
    viking:(c,t)=>path("M-10-13 0-28 11-13Z","#e6a651")+spot(0,-4,13,steel)+
      pair(path("M10-10Q22-20 18-34Q28-18 13-2Z",light))+path("M0-20V8M-10-9H10","none",t,3)+
      pair(path("M8 6L12 18","none",t,4)),
    goat:(c,t,s)=>spot(0,-3,13,s)+path("M-5 -14L0 -28L5 -14Z",s)+pair(path("M8 -11Q26 -10 22 -30Q14 -22 10 -16Z","#d9c9a0")),
    bull:(c,t,s)=>spot(0,-3,15,s)+path("M-8 -16H8L5 -26H-5Z",s)+pair(path("M11 -10Q34 -14 32 -32L24 -22L13 -15Z",light))+spot(0,-25,3,t),
    elfhelm:(c,t)=>spot(0,-5,13,steel)+path("M-3 -30L0 -40L3 -30L2 8H-2Z",t)+pair(path("M10 -8L24 -18L14 -2Z",steel)),
    leafhood:(c)=>path("M-14 0Q-14 -22 0 -30Q14 -22 14 0Q0 -6 -14 0Z",c)+pair(path("M6 -20Q16 -30 20 -18Q14 -14 8 -14Z","#7fae54")),
    lady:(c,t)=>spot(0,-5,13,"#e6d39a")+path("M-12 0Q-16 18 -6 26M12 0Q16 18 6 26","none","#e6d39a",5)+path("M-10 -12Q0 -20 10 -12","none",t,3)+spot(0,-17,3,"#73fff5"),
    beard:(c,t,s,name)=>{
      const slayer=/slayer/.test(name),hair=slayer?"#f56c2e":name==="runesmith"?"#ece0c1":"#cb803b";
      return path("M-13-9L-14-19-9-17-7-28-3-24 0-35 4-25 8-29 12-17 15-19 13-7Z",hair)+
        pair(path("M8-11 12-29","none",ink,8)+path("M8-11 12-29","none",hair,5)+path("M6-22 14-20","none",t,3))+
        spot(0,-4,14,slayer?s:iron)+path("M-13-9Q0-17 13-9L12-5Q0-10-12-5Z",t,ink,1.5)+
        (slayer?path("M-5-8Q-12 0 0 17Q10 3 4-9Z","#ff762d")+glint("M0-6V11L-3 2Z","#ffd358"):
        path("M-5-10L-2 8H2L5-10Z",t,ink,1.4)+spot(0,-4,3,c,ink,1))+
        (name==="miners"?spot(0,-12,5,"#ffe096",brass,2):"");
    },
    tallhat:(c,t)=>pair(path("M5-5Q22 1 11-22L8-32 4-17Z","#201924")+path("M7-20H13M6-25H10","none",brass,2))+
      path("M-13-10H13L16 13H-16Z",c)+path("M-14 3H14M-15 9H15","none",t,2.4)+
      spot(0,-6,14,ink)+spot(0,-6,10,c,t,2)+path("M0-13L6-6 0 1-6-6Z",brass),
    skull:(c,t,s,name)=>{
      const hood=/liche|grave-guard|black-knights/.test(name);
      return (hood?path("M-17 7Q-20-20 0-22Q21-20 17 7L0 17Z",c):"")+
        path("M-7-21H7L8-16 13-13 12-4Q10 9 0 9Q-14 9-13-6L-12-14-8-16Z","#f5e9c9")+
        pair(path("M2-12Q12-16 9-7L4-6Z",ink,ink,1)+spot(6,-10,1.6,"#45dacf","none"))+
        path("M-2-15 0-18 2-15ZM-4-21V-18M0-21V-18M4-21V-18",ink,ink,1.1)+
        (hood?path("M-12-2Q0-5 12-2L7 9 0 13-8 9Z",c,t,2):"");
    },
    darkhelm:(c,t)=>pair(path("M5 4Q20-3 23-26L9-13Z","#594369",t,1.4))+
      path("M-13-8 0-24 13-8 8 8 0 16-9 7Z","#302740")+
      path("M-10-7 0-10 10-7M0-19V8","none",t,2.3)+spot(0,-3,3,"#cf4371"),
    ghoul:(c,t,s)=>spot(0,-5,13,s)+path("M-12 1L-14-13-6-6 3-9 12-13 8 7Z","#544331")+
      pair(spot(5,-13,2.6,"#ffe18a"))+path("M-6-16H6","none",ink,2),
    spirit:(c,t,s)=>path("M-16 0Q-18-22 0-24Q17-21 16 0L7 12 0 6-7 13Z","#326860",s,2.5)+
      path("M-9-11Q0-24 9-11L0-4Z",ink)+pair(spot(4,-13,2,light,"none")),
    hood:(c,t)=>path("M-14-8Q0-26 14-8L13 3 0 17-13 3Z",c)+
      path("M-11-8Q0-18 11-8L1-5Z",ink)+pair(spot(4,-10,1.6,t,"none")),
    troll:(c,t,s)=>spot(0,-6,15,s)+pair(path("M9-4L25-18 16-2Z",s)+spot(7,-14,3,"#ffca60"))+
      path("M-5-12Q-10-33 0-35L6-17Z",s)+pair(path("M8-17 14-26 11-14Z",light)),
    giant:(c,t,s)=>spot(0,-7,15,s)+path("M-15-12Q0-6 15-12L10 8 0 14-12 6Z","#583929")+
      pair(spot(6,-14,2,ink))+path("M0-17V-24","none",s,6),
    drake:(c,t,s)=>HEADS.saurian(c,t,s)+pair(path("M10-5 22-12 18 2 10 5Z",light)),
    feral:(c,t,s)=>path("M-16 9-21-3-15-21-9-15 0-27 9-15 15-21 21-3 16 9 6 3 0 14-6 3Z",s)+
      pair(spot(7,-11,2.2,"#fbd074"))+spot(0,-23,4,ink),
    terracotta:()=>spot(0,-4,14,"#d17c4d")+path("M-10-8H10L8 4H-8Z","#935032")+
      path("M-9-5H9M-7-1H7","none","#ffc08d",2)+spot(0,8,5,"#65392a"),
    rat:(c,t,s)=>spot(0,-3,12,s)+path("M-6 -12L0 -30L6 -12Z",s)+spot(0,-30,2.5,"#e9a0a8")+pair(spot(10,-12,6,s)+spot(10,-12,3,"#e9a0a8",ink,1)),
    seer:(c,t,s)=>HEADS.rat(c,t,"#d9d2c4")+pair(path("M8 -4Q26 0 24 -20Q20 -6 10 -10Z",light)),
    saurian:(c,t,s)=>spot(0,-3,13,s)+path("M-8 -12Q-6 -34 0 -36Q6 -34 8 -12Z",s)+path("M0 6V-30","none",t,3)+pair(spot(6,-16,2,"#ffd05a",ink,1)),
    skink:(c,t,s)=>spot(0,-3,10,s)+path("M-5 -10Q0 -28 5 -10Z",s)+path("M-12 -2L0 -16L12 -2","none",t,3),
    toad:(c,t,s)=>path("M-25 -12H25V20H-25Z",t,ink,2)+pair(spot(25,-12,3,c)+spot(25,20,3,c))+spot(0,-2,19,s)+pair(spot(9,-14,5,"#ffe066")+spot(9,-14,2,ink,"none"))+path("M-10 -4Q0 2 10 -4","none",ink,2),
    nemes:(c,t)=>path("M-17-6L-21 22H21L17-6Q0-24-17-6Z",t)+
      [-13,-5,5,13].map(x=>path("M"+x+"-2L"+(x*1.25)+" 20","none",c,3)).join("")+
      place(HEADS.skull(c,t,null,"king"),0,-4,.94)+path("M-13 0Q0-6 13 0","none",t,3)+spot(0,0,3,"#2f8f6a"),
    vampire:(c,t)=>pair(path("M8 4L24 -8L18 10Z","#2a1424"))+spot(0,-5,12,"#d9d7c8")+path("M-10 -10L0 -20L10 -10Q0 -14 -10 -10Z",ink)+pair(spot(4,-6,1.6,"#ff4040","none")),
    ogre:(c,t,s)=>spot(0,-2,17,s)+path("M-14 4H14V14H-14Z",steel)+spot(0,9,4,t)+path("M-6 -16Q0 -20 6 -16","none",ink,2),
    orc:(c,t,s,name)=>path("M-16-2-14-19-9-26H9L14-19 16-2Z",s)+
      pair(path("M5-21 9-33 11-18Z",light)+spot(6,-15,2,"#fdb943",ink,1))+
      path("M-17 3Q-22-21 0-10Q22-21 17 3L0 11Z",/black/.test(name)?"#343342":iron)+
      pair(path("M11-8L25-19 16-2Z",s)+spot(10,-5,2,t,ink,1))+path("M0-10V8","none",t,3),
    goblin:(c,t,s)=>pair(path("M8-7L29-16 13 2Z",s))+path("M-13 2Q-8-33 6-29L3-21 14 2Z",c)+
      path("M-9-6Q0-17 9-6L0 4Z",ink)+path("M-4-6L0-21 4-6Z",s)+pair(spot(5,-6,2,"#ffcf53","none")),
    greathelm:(c,t)=>path("M-13 -15H13V7H-13Z",steel)+path("M-10 -9H10","none",ink,2)+path("M-4 0Q-12 -26 4 -34Q14 -14 4 2Z",c)+spot(0,4,4,t),
    furhat:(c,t)=>spot(0,-5,15,"#6b4a32")+spot(0,-5,10,c)+path("M-8-12H8M0-17V4","none","#e5bd80",2)+spot(0,-6,3,t),
    woad:(c,t,s)=>spot(0,-5,13,s)+pair(path("M6 -14L14 -30L12 -18L22 -26L14 -10Z",wood))+path("M-8 -6L8 -6M-6 0L6 0","none","#3a6fbd",2.2),
    daemon:(c,t,s)=>spot(0,-5,13,s)+pair(path("M8 -12Q30 -16 30 -38Q38 -10 12 -2Z","#2a2030"))+pair(spot(4,-10,2,"#ffd040","none")),
    turban:(c,t)=>spot(0,-5,15,"#f2ead6")+path("M-14 -8Q0 -18 14 -8M-14 -1Q0 -11 14 -1","none","#c9b997",2)+spot(0,-14,4,t)+path("M0 -18L0 -28","none",c,3),
    cathayhat:(c,t)=>spot(0,-5,19,"#d9b25e")+spot(0,-5,8,t)+path("M0 -24L0 14M-19 -5H19","none","#8a6a2c",1.2)+spot(0,-5,3,c),
    kabuto:(c,t)=>path("M-21 -2Q0 -18 21 -2L14 10Q0 2 -14 10Z",c)+spot(0,-6,11,ink)+path("M-18-25Q0-4 18-25Q8-5 0-7Q-8-5-18-25Z",t)+path("M-6 2H6","none",t,2),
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
    "dark-elves":"darkhelm",daemons:"daemon",araby:"turban","dogs-of-war":"morion",albion:"woad","witch-hunters":"widebrim",
    "chaos-dwarfs":"tallhat","wood-elves":"leafhood",norse:"viking",cathay:"cathayhat",nippon:"kabuto","tomb-kings":"nemes",
    "vampire-counts":"vampire","ogre-kingdoms":"ogre",beastmen:"goat",lizardmen:"saurian",orcs:"orc",goblins:"goblin",renown:"hat"};
  function hero(p,role){
    const [cloth,trim,skin]=p,{name,army,head}=p;
    const mage=role==="Hechicero"||/runesmith|shugenja|branchwraith|grey-seer|slann/.test(name);
    const general=role==="General";
    const aura=AURA[army]||"#73fff5";
    const arm=mage?"staff":name==="paymaster"?"sword":HEAVY[army]||"sword";
    const mantle=path("M-27-4Q-33 26-10 36L0 32 10 36Q33 26 27-4Z",cloth,ink,3)+
      path("M-23 23L-9 31 0 27 9 31 23 23","none",trim,3);
    const magic='<circle r="40" fill="'+aura+'" fill-opacity=".12" stroke="'+aura+'" stroke-width="2.4" stroke-dasharray="7 5"/>'+
      pair(spot(32,23,2.3,aura,"none")+spot(36,-17,2,aura,"none"));
    const standard=path("M-29 23V-31","none",wood,3.8)+path("M-29-30L-11-33-15-25-10-18-29-16Z",cloth,trim,2)+
      spot(-22,-25,3,trim,ink,1)+spot(-29,-32,3,brass);
    const crest=path("M-9 6L-4 10 0 4 4 10 9 6 7 15H-7Z",brass,ink,1.6)+spot(0,11,2,cloth,ink,.8);
    const figure=head==="toad"?HEADS.toad(cloth,trim,skin)+pair(path("M6 4Q22 7 10 15Z",skin))+
      path("M-23 18H23","none",brass,4)+spot(0,18,4,aura):
      warrior(p,arm,mage?"mage":general?"general":"hero");
    const clasp=pair(spot(16,12,4,trim,ink,1.5)+spot(16,12,1.8,cloth,"none"));
    const gift=name==="paymaster"?spot(-16,15,8,brass)+spot(-16,15,4,trim):
      name==="runesmith"?path("M-30-10H-9L-14-4H-23L-26 2H-30Z",steel,ink,2):"";
    return (general?mantle:"")+(mage?magic:"")+(general?standard:"")+figure+
      (general?crest:clasp)+(mage?spot(-24,-22,5,aura,ink,1.6)+glint("M-27-22L-23-26-22-23Z"):"")+gift;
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
  function modelFor({tipo,en:n,ataques}){
    if(mountTypes.includes(tipo))return "steed-"+(Object.keys(STEEDS).find(k=>STEEDS[k].test(n))||"chariot");
    if(n==="Miners")return "pick";
    if(n==="Bears")return "bear";
    if(n==="Stegadon")return "stegadon";
    if(n==="Slingers"||n==="Gutter Runners")return "sling";
    if(/Ghouls|Dryads|Treekin|Yhetees|Gorgers|Ulfwerener/.test(n))return "claws";
    if(n==="Daemon Beasts")return "brood";
    if(n==="Greater Daemon")return "winged";
    if(n==="Dragon Rider")return "dragon-rider";
    if(n==="Pegasus Knights")return "pegasus-rider";
    if(n==="Warhawk Riders")return "hawk-rider";
    if(n==="Bull Centaurs"||n==="Centigors")return "centaur";
    if(n==="Red Guard")return "gun";
    if(n==="Rangers")return "crossbow";
    if(n==="Dark Riders")return "rider-crossbow";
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
    if(/Wolf Riders|Wolfboyz|Boar Riders|Cold One|Rhinox|Raiders/.test(n))return ataques.includes("/")?"beast-bow":"beast-rider";
    if(tipo==="Caballería")return /Pistoliers/.test(n)?"pistol":
      ataques.includes("/")?"rider-bow":
      /Cossacks|Horsemen|Squires|Light Cavalry|Desert Dogs/.test(n)?"rider-sword":"knight";
    if(/Goblins|Gnoblars|Ungor|Red Guard/.test(n)&&ataques.includes("/"))return "bow";
    if(/Marauders|Berserkers|Peasants|Zealots|Ungor|Orc Slaves|Mikata|Bannermen/.test(n))return "spear";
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
        const [w,h]=shape==="wide"?[200,100]:shape==="tall"?[100,200]:shape==="large"?[136,204]:[100,100];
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
    "gutter-runners":"#303448","mikata-ronin-monks":"#d59742",
    "black-orcs":"#262933","boar-riders":"#d19738","goblin-hero":"#58328c",
    "goblin-shaman":"#58328c","skink-hero":"#22519e","grail-knights":"#e7e4c7",
    "trolls":"#397766","ghouls":"#7e7549","ethereal-host":"#8dddd3",
    "camel-riders":"#daa866","paymaster":"#275274","waywatchers":"#243b45",
    "dryads":"#80472f","dragon-ogre-shaggoth":"#473b35","doombull":"#2f3442",
    "ulfwerener":"#56617c","terracotta-warriors":"#d27648","ninja":"#23263b",
    "alcatani-fellowship":"#9c2735","riccos-republican-guard":"#3343a3",
    "leopolds-leopard-company":"#d68831","braganzas-besiegers":"#632043",
    "the-cursed-company":"#5c408d","mengils-manflyers":"#34325d",
    "anakondas-amazons":"#b75627","bearmen-of-urslo":"#855135",
    "tichi-huichis-raiders":"#ac6436"
  };
  function steed(p,m,rider){
    const hide=p[2];
    // Cuello y cabeza al frente (norte) para que la bestia se lea por encima del jinete.
    const head=(c,beak)=>path("M0-10V-27","none",c,8)+place(path("M-6 -14Q-8 -30 -6 -38H6Q8 -30 6 -14Z",c)+path("M-9 -38L0 -52L9 -38L5 -30H-5Z",c)+
      (beak?path("M-3 -50L0 -58L3 -50Z",p[1]):pair(path("M5 -44L12 -52L9 -40Z",c)))+pair(spot(4,-42,1.6,ink,"none")),0,-8,.62);
    if(m==="steed-dragon")return path("M-6 4Q-16 39 15 44L6 30 9 6Z",hide)+
      place(wings(p,true),0,2,.46)+head(hide)+place(rider,0,8,.53);
    if(m==="steed-feather")return place(wings(p,false),0,3,.46)+head(light,true)+place(rider,0,9,.52);
    if(p.name==="djinn")return path("M10 40Q-57 24-19-7T36-5Q43 24 3 27Z","#539fba",p[1],3)+
      path("M-25 21Q-40-18 3-18T19 11","none","#acf6ee",4)+place(rider,0,-8,.75);
    if(m==="steed-bat")return place(wings(p,true),0,4,.46)+head(hide)+place(rider,0,10,.54);
    if(m==="steed-pegasus")return place(wings(p,false),0,6,.44)+place(mount(p),0,4,.5)+place(rider,0,4,.42);
    if(m==="steed-cauldron")return place(engine(p,"bell"),0,4,.5)+place(rider,0,26,.38);
    if(m==="steed-elephant")return place(beast(p,"elephant",rider),0,2,.5);
    if(p.name==="stegadon-mount")return place(dinosaur(p),0,0,.49)+place(rider,0,6,.4);
    if(p.name==="horn-of-resounding")return place(rider,0,0,.79)+path("M-25-4Q-27 23 0 28L-5 38Q-38 34-32-4Z",light,brass,2);
    if(m==="steed-carpet")return place(path("M-39 -72L0 -85L39 -72V72L0 85L-39 72Z",p[0],p[1],5),0,0,.52)+place(rider,0,0,.6);
    if(p.name==="rat-ogre-bodyguard")return place(warrior(p,"axe"),0,0,1.03)+place(rider,0,15,.53);
    if(m==="steed-horse"||m==="steed-beast"){
      const horn=p.name==="unicorn"?path("M-2-32 0-46 2-32Z",light,brass,1):"";
      const beast=m==="steed-beast"||p.name==="unicorn"||p.name==="qilin";
      return place(mount(p,beast),0,1,.5)+horn+place(rider,0,6,.56);
    }
    return place(engine(p,"wagon"),0,18,.36)+pair(place(mount(p),11,-18,.32))+place(rider,0,16,.52);
  }
  function draw({army,model:m,w,h,shape,id,steed:mountName,alt,type},rider){
    const tall=shape==="tall",name=id.split("/")[1].replace(/-alt$/,"");
    const p=appearance(army,name,alt);
    if(mountName&&HIDES[mountName])p[2]=HIDES[mountName];
    let art;
    if(m.startsWith("steed-")){
      const person=rider?.model==="hero"?appearance(army,rider.id.split("/")[1].replace(/-alt$/,""),alt):appearance(army,"",alt);
      art=steed(p,m,hero(person,rider?.type||"Héroe"));
    }
    else if(m==="brood")art=brood(p);
    else if(m==="winged")art=place(wings(p,true),0,-17,.5)+place(warrior(p,"axe"),0,11,1.36);
    else if(m==="stegadon")art=dinosaur(p)+pair(place(warrior(appearance(army,"skinks",alt),"bow"),13,10,.4));
    else if(m==="bear")art=[-55,0,55].map((x,i)=>place(animal(p,"bear"),x,0,i===1?.59:.51)).join("");
    else if(["dragon-rider","hawk-rider","pegasus-rider"].includes(m))art=flyingUnit(p,m);
    else if(m==="duo"){
      const hunters=name==="the-witch-hunters";
      const left=appearance(hunters?"witch-hunters":"dwarfs",hunters?"hunter":"troll-slayers",alt);
      art=place(warrior(left,hunters?"gun":"axe"),-17,-2,.6)+place(warrior(p,"sword"),17,5,.64);
    }
    else if(m==="dragon")art=place(wings(p,true),0,0,.49)+place(warrior(p,"spear"),0,2,.77);
    else if(m==="ancient")art=place(beast(p,"tree"),0,0,.6);
    else if(m==="hero")art=place(hero(p,type),0,1,.97);
    else if(shape==="round")art=place(warrior(p,m==="Hechicero"||m==="staff"?"staff":"sword",m),0,2,1.06)+
      (alt?path("M-24 26L-24 -32","none",wood,3)+path("M-24 -32L-6 -27L-24 -20Z",p[1]):"");
    else if(m==="wheel")art=place(engine(p,"bell"),0,4,.85)+
      pair(path("M15 -73H37V73H15Z",iron)+[-60,-30,0,30,60].map(y=>place(path("M15 -7H37V7H15Z",brass),0,y)).join(""));
    else if(m==="flame")art=engine(p,"cannon")+pair(path("M15 -4V-70L25 -79L32 -69V-4Z",brass)+spot(24,-55,5,"#fa572c"));
    else if(["thrower","cannon","tank","catapult","bell","wagon","volley"].includes(m))art=engine(p,m);
    else if(m==="rotor")art=engine(p,"tank")+pair(path("M0 0L-34 -73L-22 -80L8 -12Z",steel))+place(pair(path("M0 0L-34 -73L-22 -80L8 -12Z",iron)),0,0,1,180)+spot(0,0,10,brass);
    else if(m==="chariot")art=place(engine(p,"wagon"),0,42,.67)+pair(place(mount(p),22,-32,.72));
    else if(m==="carpet")art=path("M-39 -72L0 -85L39 -72V72L0 85L-39 72Z",p[0],p[1],5)+place(warrior(p,"bow"),0,0,1.1);
    else if(["knight","pistol","rider-bow","rider-sword","beast-rider","beast-bow","rider-crossbow"].includes(m)){
      const arm={pistol:"gun","rider-bow":"bow","beast-bow":"bow","rider-sword":"sword","rider-crossbow":"crossbow"}[m]||"spear";
      const plumes=name==="winged-lancers"?pair(path("M16-12L36-39 33 3 39 15 26 13 32 30 19 26Z",light)):"";
      art=place(mount(p,m.startsWith("beast-")),0,0,1.1)+plumes+place(warrior(p,arm),0,1,1.1);
    }
    else if(m==="swarm")art=swarm(p);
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
    const infantry=["sword","spear","halberd","axe","bow","crossbow","gun","flail","pick","sling","claws"].includes(m);
    if(alt&&(m==="hero"||mountName))art='<g transform="scale(-1 1)">'+art+'</g>';
    else if(alt&&shape!=="round"&&!(infantry&&!tall))art='<g transform="scale(-1 1)">'+art+'</g>';
    return '<g stroke-linecap="round" stroke-linejoin="round">'+place(art,w/2,h/2)+'</g>';
  }
  function file(entry,rider){
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(entry.w*4)+'" height="'+(entry.h*4)+
      '" viewBox="0 0 '+entry.w+' '+entry.h+'" preserveAspectRatio="xMidYMid meet">\n'+draw(entry,rider)+'\n</svg>\n';
  }
  return {catalog,draw,key,format,file};
})();
if(typeof module!=="undefined")module.exports=miniatures;
