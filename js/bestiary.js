"use strict";

// Ilustraciones en coordenadas de peana. Las monturas redondas se trazan con
// radio 100 y se reducen junto con el jinete al final de la composición.
function createBestiary({path,spot,glint,place,pair,shade,warrior,ink,light,steel,brass}){
  const line=(d,c,w=2)=>path(d,"none",c,w);
  const gold="#ffcf72",bone="#f6e5bb",umber="#4b2720",night="#211928";
  const horn=d=>path(d,bone,ink,2.4);
  const tusk=horn("M14-36C56-36 75-90 31-96Q64-73 16-52Z")+
    glint("M16-39Q53-43 58-74Q48-51 16-49Z","#be9566")+
    path("M17-55L31-50 26-35 12-36Z",brass)+line("M20-52L27-48 23-39",gold);
  function mammoth(p){
    const [cloth,trim]=p;
    const wool=p.alt?"#805146":"#954124";
    const locks=path("M0-15L10-10 14 6 8 1 4 15-2 7-6 10-12-2-9-13Z",wool,umber,1.5)+
      glint("M-9-10Q-6 0-3 3L-2-8 3 6 5-6 9-2 5-12Z","#ce7140");
    const shield=spot(0,0,10,cloth,ink,2.5)+spot(0,0,8,cloth,trim,1.5)+
      glint("M-7 0A7 7 0 0 1 0-7V7A7 7 0 0 0 7 0Z",trim)+spot(0,0,3.8,steel);
    return shade(1,9,47,80)+pair(path("M22-26Q55-39 49-7L42 9 50 42Q49 65 22 61Z",umber)+
      line("M35-20L44-17M39 54L45 51",bone,3))+
      path("M-38-31Q-52-5-42 38L-46 60-36 54-35 73-25 69-17 84-9 79 1 93 9 78 22 83 28 68 39 73 38 55 47 62 43 23Q53-8 38-31Z",umber,ink,3)+
      [-25,-8,9,26].map((x,i)=>place(locks,x,64-Math.abs(x)*.28,1.15,i*10-15)).join("")+
      pair([5,23,41].map((y,i)=>place(locks,36,y,1.26,-18+i*5)).join(""))+
      pair(tusk)+
      // Trompa anillada entre dos defensas que se curvan hacia dentro.
      path("M-12-41Q-16-64 4-77Q11-83 2-92L9-97C33-75 7-70 11-42Z","#68433b",ink,3)+
      line("M-6-61L8-58M-2-68L11-64M5-75L16-70M10-81L18-80M7-89L14-91","#cb9273",2.4)+
      pair(path("M15-31Q49-48 53-26L45-21 50-16 31-3 16-7Z",wool))+
      path("M-25-40L-16-59-5-54 9-63 23-51 34-32 31-13 22-4-21-5-33-22Z",wool,ink,3)+
      pair(path("M11-42L27-50 23-32 11-35Z",umber)+glint("M14-40L24-45 19-38Z",gold)+place(locks,23,-22,1,-17))+
      path("M-23-23L-9-37 0-57 8-37 23-24 0-9Z",cloth,trim,2.6)+
      line("M-11-25L0-39 11-25 0-17Z",trim,2.8)+
      // Empalizada, vigas y escudos de la dotación nórdica.
      path("M-32-7H32V51L0 65-32 51Z",cloth,ink,3)+line("M-27 44L0 57 27 44",trim,4)+
      path("M-31-12H31V42H-31Z","#60321e",ink,3)+
      [-23,-14,-5,4,13,22].map(x=>line("M"+x+"-9v48","#ad6236",6)).join("")+
      pair(line("M31-13V43",ink,8)+line("M31-13V43",brass,4)+place(shield,31,2)+place(shield,31,26))+
      place(warrior(p,"axe"),-11,4,.53,-14)+place(warrior(p,"spear"),10,21,.58,9)+
      path("M-31 34H31V44H-31Z","#844527")+line("M-29 36H28","#e4934b",2)+
      pair(spot(21,39,2.2,trim,ink,1.2));
  }

  function carpet(p,rider,mounted){
    const [cloth,trim]=p;
    const red="#a72f42",blue="#112849";
    const fringe=Array.from({length:11},(_,i)=>place(
      line("M0 0v9",ink,5)+line("M0 0v8",trim,3)+spot(0,9,1.7,bone,"none"),(i-5)*7.4,74+Math.cos(i*.63)*2)).join("");
    const border=fringe+
      path("M-43 50H43V75Q22 71 0 75T-43 75Z",red,ink,2.6)+
      line("M-41 70Q-20 74 0 70T41 70",trim,2)+
      [-32,-16,0,16,32].map(x=>place(glint("M-6 0L0-5 6 0 0 5Z",gold)+spot(0,0,2,cloth,"none"),x,62)).join("")+
      pair(path("M17 51H33V35L27 42H23V47Z",gold,blue,1));
    const rug=shade(1,9,44,74)+path("M-43-74H43V74H-43Z",red,ink,3)+
      path("M-37-57H37V57H-37Z",blue,trim,2.2)+path("M-31-52H31V52H-31Z",cloth,trim,1.6)+
      border+place(border,0,0,1,180)+
      pair(Array.from({length:7},(_,i)=>place(glint("M-2 0L0-4 2 0 0 4Z",gold),40,i*16-48)).join(""))+
      path("M0-46L10-30H19V-18L29 0 19 18V30H10L0 46-10 30H-19V18L-29 0-19-18V-30H-10Z",red,trim,2.4)+
      path("M0-33L20 0 0 33-20 0Z",blue,trim,1.8)+
      path("M-4 26L0 22 4 26 0 30Z",trim,blue,1);
    return mounted?place(rug,0,0,.485)+place(rider,0,1,.43):rug+place(warrior(p,"bow"),0,2,.92);
  }
  // Ala abierta. Las puntas de las primarias son parte del contorno exterior.
  function quills(base,cover,edge){
    return pair(path("M4-8Q18-38 44-38Q62-34 74-56L74-42 85-46 81-31 91-35 85-19 96-20Q91-6 77-1L92-3Q79 12 62 11L81 14Q67 25 49 19L60 27Q44 35 27 24L28 34 8 22Z",base,ink,3)+
      line("M36-11Q65-19 74-43M40-7Q71-13 82-32M39-1Q76-4 86-20M39 5Q64 8 78-2M36 10Q50 17 64 11M29 15Q37 19 50 20",ink,2.4)+
      path("M8-7Q27-42 52-36L68-45 60-30 70-32 58-18 66-19 49-8 56-5 40 1 46 7 27 8 30 17 8 10Z",cover,ink,2)+
      glint("M14-7Q29-36 51-33L62-39 53-28 39-23 45-23 32-16 36-16 24-9Z",edge)+
      line("M23 1L28-5 34-5 38-12 45-12 49-19 54-20",edge,2));
  }
  // Vista dorsal con el pico ligeramente girado para que se lea el gancho.
  function raptorHead(feathers,crest,ears){
    return (ears?pair(path("M7 3L27 16 24-7 14-1Z",crest,ink,2.5)):"")+
      path("M-17 6Q-20-17-2-21Q15-22 18-3L17 16 11 13 9 23 2 18-2 27-8 17-17 20-14 8Z",feathers,ink,3)+
      path("M-10-12L-7-25Q-1-40 16-33L19-27Q8-32 8-24L10-14 1-7Z","#ed9324",ink,2.4)+
      glint("M-7-15L-4-25Q0-34 12-33L3-27 1-14Z","#ffe088")+
      pair(path("M5-6L17-12 14-1 6 2Z",ink,ink,1)+spot(11,-5,2.8,gold,"none")+spot(11,-6,1.3,ink,"none")+
        glint("M3-9L14-16 15-12 6-6Z",crest))+
      glint("M-12 4L-6 10-3 5 1 17 7 5 10 10 13 3 11 13 7 12 5 18 2 14-2 20-6 12-11 14Z",crest);
  }
  const talon=path("M-5 6L-7-7-1-12 5-8 7 2 1-1 3 7Z","#ea972c",ink,1.9)+
    line("M-7-6L-10-12M-2-11L-3-17M4-8L6-14",ink,2.7);
  const tailFan=path("M-10 13L-24 63-14 71-9 68-3 75 4 74 9 68 15 71 24 63 10 13Z","#443032",ink,3)+
    glint("M-18 55L-21 62-14 67-10 62-8 54ZM-6 56L-8 65 0 72 8 64 5 56ZM8 54L11 64 15 67 21 62 18 55Z",bone)+
    line("M-10 66L-6 41M9 65L6 41M0 70V43",ink);
  function eagle(p,rider,hawk=false,dive=false){
    const albion=p.army==="albion",back=albion?"#834527":hawk?"#874723":"#986237";
    const tip=albion?"#48292a":hawk?"#382934":"#312638";
    const head=raptorHead(albion?"#e39339":hawk?"#e3ac60":light,albion?"#ffda80":"#c88a40",false);
    const bird=tailFan+quills(tip,back,albion?"#ee9345":"#eab967")+
      path("M-16-22Q-32 0-12 36L0 47 12 36Q32 0 16-22Z",back,ink,3)+
      pair(place(talon,21,30,.86,153))+
      pair(glint("M3 9L15-1 10 21 4 29 6 19Z","#c78643"))+
      path("M-19-15L0-1 19-15 17-3 0 13-17-3Z",p[0],p[1],2.3)+
      place(head,0,-37,1.26);
    if(rider&&!dive)return place(bird,0,0,.48)+place(rider,0,4,.39);
    // Las águilas de tropa vuelan en picado, con las alas recogidas hacia atrás.
    return shade(0,0,34,72)+tailFan+
      pair(path("M6-35Q22-72 41-53Q34-25 45 14L47 53 39 44 38 65 30 54 25 72 19 49 12 56 6 26Z",tip,ink,3)+
        line("M39 46Q29 19 32-12M30 56Q24 19 25-2M20 50L17 3",ink,2.6)+
        path("M6-35Q23-72 41-53Q33-38 38-14L38 8 33 2 32 19 26 11 23 28 14 15 8-1Z",back,ink,2)+
        glint("M13-34Q26-63 38-52L33-41 27-44 27-34 21-38 20-27Z","#edb66c")+
        line("M26-30L30-17M20-17L23-2M32-27L34-15","#e2a35d",2.4))+
      path("M-14-38Q-28-9-9 27L0 37 9 27Q28-9 14-38Z",back,ink,3)+
      pair(place(talon,11,30,.8,170))+
      path("M-15-13L0-2 15-13 12 0 0 10-12 0Z",p[0],p[1],2)+
      place(head,-1,-47,1.25,albion?-13:12)+(rider?place(rider,0,9,.78):"");
  }

  function griffon(p,rider,horse=false){
    const merc=p.army==="dogs-of-war",fur=horse?"#ab7254":merc?"#d39b62":"#db8934";
    const crest=horse?"#9fb5cf":merc?"#b76d42":"#d49c50";
    const tail=horse?path("M0 26Q-11 60 17 74L9 63 26 65Q8 53 10 30Z","#392939",ink,3):
      line("M0 31C-3 83 63 80 50 42",ink,10)+line("M0 31C-3 83 63 80 50 42",fur,5)+
      path("M53 51Q31 41 45 21L52 31 58 26Q64 41 53 51Z",umber,ink,2.4);
    const paw=horse?path("M-7 0H7L9 12H-9Z",ink,brass):
      path("M-8-4L7-5 12 6 8 11 2 10-2 13-9 10Z",fur,ink,2.7)+line("M-3 10V6M4 10V5",umber,2);
    return place(tail+
      pair(path("M9 10Q32 17 26 39L33 52 21 55 6 35Z",fur,ink,3)+place(paw,28,51,.93,-16))+
      path("M-17-20Q-29 5-15 38L0 48 16 38Q28 4 17-20Z",fur,ink,3)+
      pair(glint("M7 39L8 16 15 28 17 20 18 34Z",gold))+
      quills(horse?"#263249":"#422838",merc?"#936139":horse?"#879aaa":"#975539",crest)+
      pair(path("M11-10L32-42 43-34 30-10 12 6Z",fur,ink,3)+place(talon,39,-39,1.17,20))+
      path("M-20 1L0 18 20 1 17 22 0 32-17 22Z",p[0],p[1],3)+
      place(raptorHead(merc?"#f6c37c":light,crest,true),0,-43,1.28,merc?11:-10),0,1,.48)+
      place(rider,0,4,.39);
  }
  function infernal(p,rider,lammasu){
    const skin=lammasu?"#543858":"#bc3423",highlight=lammasu?"#b579a2":"#ff802b";
    const wing=lammasu?"#253353":"#591827",fire=lammasu?"#58ffe1":"#ffcf49";
    const wings=pair(path("M7 3L47-52 59-66 59-48 77-54 74-44 91-25Q67-22 89 15Q57 3 62 37Q41 22 30 47L9 30Z",wing,ink,3)+
      glint("M18 5L52-40 42 21 33 32ZM58-38L83-25 72-20 78 3 62-2ZM55-31L58 23 48 17Z",skin)+
      line("M15 4L54-45 89-25M54-45L83 9M54-45L60 32M54-45L31 42",ink,5.6)+
      line("M15 4L54-45 89-25M54-45L83 9M54-45L60 32M54-45L31 42",highlight,2.6)+
      path("M47-40L52-58 61-64 56-46Z",bone));
    const torso=pair(path("M10 12Q36 11 30 43L36 56 24 61 14 42 4 34Z",skin,ink,3)+
      path("M23 51L34 47 42 60 36 61 33 57 34 64 25 64Z",night,ink,2)+line("M22 48L33 44",gold,3))+
      path("M-26-28Q-36-5-19 34L0 47 19 34Q36-5 26-28Z",skin,ink,3)+
      path("M-24-9H24L19 26 0 37-19 26Z",p[0],brass,3)+line("M-16 20L0 29 16 20",p[1],3);
    const tail=line("M2 32Q-1 75 29 76Q50 77 51 51",ink,8)+line("M2 32Q-1 75 29 76Q50 77 51 51",skin,4)+
      path("M50 60Q34 51 50 31L53 42 59 38Q64 51 50 60Z",highlight)+glint("M48 54L50 42 55 51Z",fire);
    const bull=pair(path("M8-38Q14-62 41-53L32-41 37-30 17-29Z",skin)+
      horn("M12-45C50-41 49-70 31-82C61-78 66-26 20-30Z")+
      line("M29-44L33-31M35-46L40-34",brass,4))+
      path("M-22-22L-25-47-15-57-12-72Q0-79 12-72L15-57 25-47 22-22 0-13Z",skin,ink,3)+
      path("M-15-59L-13-72Q0-82 13-72L15-59 0-54Z","#47232b")+
      pair(spot(8,-67,3,ink,"none")+glint("M6-45L20-54 16-43 8-41Z",fire)+
        path("M4-34L22-43 26-27 12-21Z","#532230"))+
      line("M-7-70C-14-87 14-87 7-70",gold,4)+
      path("M0-57L7-34 0-19-7-34Z",ink,brass,2.6)+glint("M0-44L3-34 0-29-3-34Z",fire);
    const beard=pair(path("M0-32Q12-55 22-45L36-39 30-34 43-19 30-20 34-7 20-12 21 0 0-9Z","#231932",ink,3)+
      line("M32-23L25-26Q17-27 21-19T28-19M15-31Q9-26 14-19","#ab6c75",3.1)+
      path("M3-40C28-29 29-8 16-3L11-20 4-17Z","#2b1d30",ink,2.5)+
      line("M12-26L21-30M14-19L23-23M15-12L22-15",brass,2.6));
    const ringlets=pair([[-1,-1],[6,9],[7,20]].map(([x,y],i)=>place(
      path("M-7-2C-6-14 12-10 9 2S-7 13-7-2Z","#372338",ink,2.4)+
      line("M-4-5C4-11 11 2 3 4Q-4 6-2-1L2 0","#b57362",2.5),23-x,y-35,1-i*.065)).join(""));
    const sphinx=beard+
      pair(path("M7-39C27-27 60-47 36-72C20-87 9-66 21-59Q17-70 30-66Q42-57 13-54Z",bone,ink,3)+
        line("M26-55L32-40M32-56L39-45",brass,3.8))+
      path("M-24-36L-22-58-15-69-8-76 0-73 8-76 15-69 22-58 24-36 8-22-8-22Z","#ca8652",ink,3)+
      pair(horn("M8-63L16-81 17-62Z")+
        path("M2-49L19-60 17-45 7-43Z",night)+glint("M6-50L16-55 13-48 8-47Z",fire)+
        glint("M7-59L17-64 8-53Z",gold))+
      path("M-4-49L-9-64 0-68 9-64 4-49Z","#713938")+line("M-6-62L0-65 6-62",ink,2)+
      path("M-22-43Q0-36 22-43L19-29 0-17-19-29Z",night,brass,3)+ringlets+
      path("M0-44L7-34 0-20-7-34Z",fire,gold,2.6);
    // El lammasu lleva melena anillada, colmillos y penachos de magia.
    const plume=pair(path("M16 12Q30 34 57 17Q50 43 35 44L43 50Q26 57 16 36Z",wing,ink,2)+
      glint("M25 29Q39 38 51 27L37 40 29 39 34 46Z",fire)+
      line("M70-32L74-19 64-12 61-28 70-32",fire,2.3));
    return place(tail+wings+(lammasu?plume:"")+torso+(lammasu?sphinx:bull),0,0,.49)+place(rider,0,9,.4);
  }

  function hound(p){
    const feral=p.army==="beastmen",fiend=p.army==="daemons";
    const fur=feral?"#834530":fiend?"#972534":"#373044",ridge=feral?"#cd7542":fiend?"#f05435":"#75617d";
    const red=fiend?"#ff962d":p[0],teeth="#ffe6aa";
    const tail=path("M-12 38Q-23 74 9 73Q27 75 13 92L30 84 26 81 39 75 30 72 36 66Q6 72 8 41Z",fur,ink,3)+
      glint("M-7 54Q-7 73 20 69L27 78Q18 72 0 69Z",ridge);
    const claws=path("M-8 9L-10-4-7-11-3-7 0-14 3-8 8-11 10 2 6 8Z",fur,ink,2.4)+
      glint("M-9-3L-7-10-5-3ZM-3-4L0-13 1-4ZM4-3L8-10 8-2Z",teeth);
    const legs=pair(path("M9-20Q26-20 34-40L41-31 31-4 14 7 11 22Q40 28 28 55L19 49 14 40Z",fur,ink,3)+
      place(claws,26,52,.84,163));
    const spine=path("M0-51L26-33 33-7 17 10 20 23 25 37 17 53 1 61-19 52-24 34-16 13-27-4-30-32Z",fur,ink,3)+
      pair(glint("M8 22L17 26 21 41 13 35 15 48 6 37Z",ridge))+
      pair(path("M3-40L32-45 27-32 44-27 32-19 44-3 28-6 33 12 16 6 19 21 1 9Z",fur,ink,2.3)+
        glint("M8-26L30-29 21-19 34-10 18-13 22 4 9-6Z",ridge))+
      path("M-26-26L0-17 26-26 22-13 0-4-22-13Z",red,brass,2.5)+
      [-13,1,15,29].map((y,i)=>place(horn("M-5-5L0 11 6-4 0-10Z"),0,y,1-i*.13)).join("");
    const head=pair(horn(feral?"M12-44Q32-50 24-70Q42-57 18-32Z":"M11-49Q31-41 28-65Q42-31 15-35Z")+
      path("M3-54L30-32 26-23 15-31 11-27 0-38Z",fur))+
      path("M-24-38L-20-61-13-68-10-84 6-91 14-78 12-66 23-58 20-40 6-28-10-32Z",fur,ink,3)+
      path("M-12-67L-13-86 0-92 12-85 13-67 3-63Z","#661f32")+
      pair(path("M7-63L16-89 14-62Z",teeth,ink,1.3)+glint("M1-78L4-85 7-78 5-72Z",teeth)+
        path("M5-52L19-60 14-47 8-45Z",night)+glint("M8-52L16-57 12-49Z","#ffb729")+
        glint("M5-41L20-46 12-36 10-37 5-32Z",ridge))+
      path("M-9-66L-7-78 5-81 9-65 0-49Z",fur)+path("M-8-74L-6-82 6-82 8-75 0-71Z",ink)+
      line("M-4-79L1-80",steel,1.6);
    const foreleg=path("M-4 22Q-13 12-6-10L4-12 4 2 10 5 7 11 12 21 3 19 1 27Z",fur,ink,2.4)+
      glint("M-4 4L-1-2 2 7 6 9 3 14-1 10-4 14Z",ridge)+
      line("M-5-7L5-9",brass,2.3)+place(claws,0,-14,.92);
    return shade(1,0,29,60)+tail+legs+place(spine,0,3,.94)+
      place(foreleg,-35,-45,1.05,9)+place(foreleg,36,-4,.92,175)+
      place(head,-3,-5,.96,10);
  }
  function spawn(p){
    const beast=p.army==="beastmen",hide=p.alt?"#5b327b":beast?"#ad4e37":"#993355",sinew=p.alt?"#e484c7":beast?"#fa8d51":"#f57572";
    const tendril=(d,tip)=>line(d,ink,13)+line(d,hide,8)+line(d,sinew,2.4)+horn(tip);
    const eye=path("M-10 0Q0-13 11 0Q0 14-10 0Z",gold,ink,2.3)+
      glint("M0-6Q6 0 0 6Q-5 0 0-6Z",night)+spot(-3,-2,1.8,light,"none");
    const limbs=tendril("M-13 22C-69 76 21 53-18 83","M-22 81Q-6 89 6 74Q-5 98-22 89Z")+
      tendril("M17 9C-8 54 48 47 26 77","M21 71L32 75 18 92Z")+
      tendril("M-12-17Q-50-19-33-63","M-39-55Q-45-84-19-86Q-32-78-30-56Z")+
      path("M13-19Q19-52 36-49L43-31 39-21 27-5Z",hide,ink,3)+
      horn("M28-39Q5-55 23-87L23-65Q34-58 33-49L40-79Q57-51 38-34Z")+
      line("M31-31L38-35M-33-32L-39-39",sinew,3);
    const trunk=path("M-33-2Q-44-13-28-29L-22-46-11-41Q6-68 22-34L35-23 31-9Q49 12 29 22L34 44 14 32 3 48-5 33-24 46-23 23Q-47 17-33-2Z",hide,ink,3)+
      pair(horn("M29 3L45 22 28 15ZM10 27L23 53 3 39Z"))+
      glint("M-28 11Q-19 23-1 27L-20 31ZM28 4L20 27 10 23Z",sinew)+
      place(eye,-11,-41,.94,-27)+place(eye,6,-45,.67,4)+place(eye,29,0,.81,-66)+place(eye,-27,9,.65,36);
    // Fauce inclinada, dos arcos de dientes desiguales y lengua bifurcada.
    const jaw=path("M-23-18Q-1-42 23-16L21 6Q2 35-20 9Z","#521127",ink,3)+
      path("M-22-16Q0-33 23-14Q18 11 1 16Q-15 17-22-16Z",night)+
      path("M-7 6Q16-9 12 14T37 28L24 36 37 40Q5 44 4 23T-7 6Z","#e64e70",ink,2.3)+
      line("M1 7Q8 5 8 17T21 34","#ff9c94",2)+
      path("M-23-16L-13-21-12-6-6-23 0-13 6-23 8-6 15-19 22-14 14 0 14-9 5 1 2-11-7-2-9-8-12 2Z",bone,ink,1.25)+
      horn("M-21-1L-14 6-11 0-5 13-1 6 2 17Q-17 20-21-1Z");
    return shade(0,0,33,60)+limbs+trunk+place(jaw,beast?-3:0,-8,1.05,beast?19:-12)+
      place(eye,-8,-43,.84,-27)+place(eye,6,-41,.61,9);
  }

  function fenbeast(p){
    const glow=p.alt?"#73f8ff":"#b6ff78",moss=p.alt?"#55998e":"#84943b",peat="#493930",bog="#336250";
    const reed=path("M0 10Q-4-10-12-17L-3-13-5-27 4-10 11-21 7 3Z",moss,ink,1.7)+
      line("M1 1L0-21",bone,1.2)+line("M0-20L-2-29","#aa5929",4);
    const hand=path("M-9-5L-13-18-8-30-6-16 0-35 3-17 10-28 9-9 13-15 17-11 9 2 4 15-6 10Z",peat,ink,2.4)+
      glint("M-8-6L-7-17-4-7 1-17 1 4 7-6 3 8-5 5Z","#a58144");
    const leg=path("M1 8Q18 7 25 27L21 48 32 68 20 64 19 82 12 70 4 87 8 64 1 68 7 38Z",peat,ink,3)+
      line("M11 28Q24 38 14 53L16 67M9 35L6 52","#ad8a52",3.3)+
      path("M2 23L24 13 27 30 33 33 20 34 12 49 9 36Z",bog)+
      glint("M9 26L25 20 20 29 10 34Z",moss);
    const torso=path("M-27-33Q3-61 31-37L38-19 27 13 16 28-8 39-30 20-40-18Z",bog,ink,3)+
      pair(path("M9-20L33-39 44-16 35-2 33-10 23 10 14-3Z",moss)+
        path("M2-3Q21 13 28-10L24 9 9 20 19 29 1 22Z",peat)+
        line("M7 2Q21 14 25-2M3 11Q16 33 21 15","#c59553",3))+
      path("M-23-21L-9-45 3-36 19-44 24-19 10-9 5-15-1-6-15-11Z","#232a29",ink,3)+
      pair(glint("M4-24L17-32 13-22 5-20Z",glow))+
      path("M-17-35L-25-49-16-46-10-57 2-48 12-55 21-43 15-36 0-29Z",bog)+
      line("M-13-42L-3-37 8-43M-4-11L0-19 3-12",moss,3)+
      path("M-7 16L0 6 8 15 0 26Z",p[0],p[1],2.2)+glint("M-3 15L0 10 3 15 0 21Z",glow);
    return shade(1,10,37,61)+place(leg,1,-1,.91)+place('<g transform="scale(-1 1)">'+leg+'</g>',0,3)+
      path("M-6-29L-34-12-44-44-34-60-17-36ZM16-30Q54-17 39 25L27 27 21 1Z",peat,ink,3)+
      place(hand,-34,-48,.91,4)+place(hand,31,20,.84,173)+
      place(reed,20,-28,1.24,21)+place(reed,-9,-41,1.09,-16)+place(reed,8,-39,1.3,1)+torso+
      line("M-37-39Q-31-54-16-26T14 12Q34 16 31 39",ink,5.2)+
      line("M-37-39Q-31-54-16-26T14 12Q34 16 31 39",moss,2.4)+
      place(path("M-7-3Q0-12 7-3L6 3 3 4 3 8-3 8-4 4-7 2Z","#e1cf9d",ink,1.7)+
        pair(spot(3,0,1.9,ink,"none"))+line("M0 5V7",umber,1),30,-18,1.1,22)+
      place(reed,-21,23,.65,-32);
  }
  function hillGiant(p){
    const [tartan,trim]=p,skin="#c0724d",sun="#ecaa70",hair="#a53819";
    const foot=path("M-9-24L13-19 9 0Q15 20 5 18L2 21-4 18-8 18-14 3Z",skin,ink,2.8)+
      line("M-8 8L-4 17M-3 9L1 18M3 8L6 17","#733521",2.3)+glint("M-1 13L2 12 3 16 0 16ZM5 11L9 10 10 14 7 15Z",bone)+
      path("M-11-8L10-11 10-2-12 0Z",umber)+line("M-10-6L8-8",brass,2);
    const club=path("M-5 28L-7-27-14-38-11-49-14-68-2-78 12-72 16-52 10-31 6-23 4 30Z","#753e24",ink,3)+
      glint("M-8-67L2-73-2-54 4-61 2-30-3-31Z","#cc8641")+
      line("M-11-56L13-62M-12-42L13-46M-5-20L5-23",ink,6)+
      line("M-11-56L13-62M-12-42L13-46M-5-20L5-23",steel,3.2)+
      path("M-11-49L-20-54-12-59ZM13-61L21-59 14-53ZM-2-76L4-87 6-75Z",bone,ink,1.7);
    const kilt=path("M-18 2L17-4 33 31 23 28 20 40 9 33 2 42-9 36-26 39-23 29-34 25Z",tartan,ink,3)+
      line("M-15 11L-22 31M13 8L22 30M-3 15L-4 36M-21 16L22 13M-25 27L22 24",ink,3)+
      line("M-11 12L-17 31M-23 21L23 18M10 10L17 32",trim,1.7)+
      path("M-24-2L23-8 25 6-23 14Z",umber,ink,2.5)+spot(-3,6,7,brass)+spot(-3,6,3,tartan,ink,1.4);
    const mane=path("M-21-46Q-18-60 1-62L15-56 24-43 20-28 25-18 14-20 8-12-7-17-16-13-14-23-24-26Z",hair,ink,3)+
      glint("M-17-43L-11-53-4-56-9-42 2-51 9-55 5-45 14-48 18-39 12-40 5-30 1-38-10-29-7-39Z","#f77925")+
      path("M-20-41Q-5-32 21-41L20-34Q-1-23-21-34Z",tartan,ink,2)+spot(14,-35,3,trim,ink,1.3);
    return shade(0,5,34,66)+place(foot,-16,48,1.13,15)+place(foot,12,65,1.12,-6)+
      path("M-40-49Q-16-56 15-35L34-27 28 2 10 9-20 6-36-17Z",skin,ink,3)+
      path("M-24-38Q-44-38-46-10L-35 7-18-4-15-21Z",skin,ink,3)+
      glint("M-40-19Q-38-34-22-34L-30-27-25-21-37-10Z",sun)+
      line("M-28-30Q-45-21-34-13Q-26-10-26-19T-33-19","#234d80",3)+
      kilt+path("M-32-37L-21-43 21-4 7 4Z",umber)+line("M-27-38L11-2",brass,2.8)+
      place(club,28,-5,.9,-2)+
      path("M12-28Q30-19 29-26L39-29 46-19 41-6 24-6 11-10Z",skin,ink,3)+
      line("M27-24L31-10M34-26L37-11M40-24L42-14","#7b3828",2)+
      path("M-38-3L-25-9-18 4-35 12Z",umber)+line("M-36 0L-25-6",trim,3)+
      path("M-34 10L-22 4-13 12-14 21-30 24-38 17Z",sun,ink,2.6)+
      line("M-33 11L-26 20M-28 9L-22 19M-23 8L-18 16","#904733",2)+
      place(path("M-17-45L-20-59-9-66-4-75 4-75 8-67 18-59 16-44Z",sun,ink,2.6)+
        line("M-16-54L-5-58M5-58L16-54","#733521",3.3)+
        path("M-5-60L-7-70 3-72 7-60Z",skin,ink,1.6)+mane,-7,-2,.94,-10)+
      path("M-15-31Q-20-12-8-7L-3-11-7-19Z",hair)+line("M-15-19L-5-22",trim,3);
  }
  function wyrm(p,rider,tall=false){
    const type=p.name,forest=type==="forest-dragon",twins=type==="chaos-dragon";
    const dead=type==="zombie-dragon"||type==="winged-nightmare";
    const eastern=type==="tatsu"||type==="celestial-dragon";
    const lion=type==="manticore",wyvern=type==="wyvern";
    const skin=dead?"#898567":eastern?"#238e91":forest?"#639438":lion?"#ab562d":
      twins?"#ba3c39":wyvern?(p.army==="orcs"?"#779742":"#879c53"):"#3997be";
    const scales=dead?bone:eastern?gold:forest?"#c8d754":lion?"#f39b45":twins?"#f68238":wyvern?"#c4c263":"#a0e8ed";
    const sails=dead?"#554049":lion?"#702a4b":forest?"#234c34":twins?"#571c35":wyvern?"#5c4127":"#173e62";
    const pinion=pair(path("M9-17Q33-44 56-46L66-60 66-48Q86-39 94-7L85-12Q72 0 84 21Q59 7 61 39Q47 27 35 48L19 30Z",sails,ink,3.8)+
      glint("M18-8L51-36 39 30 35 12 27 20ZM53-24L57 23 48 19ZM66-35L86-17 74-20 72-9Z",skin)+
      line("M12-6Q33-37 60-43L91-12M60-43L79 14M60-43L59 32M60-43L36 42",night,7)+
      line("M12-6Q33-37 60-43L91-12M60-43L79 14M60-43L59 32M60-43L36 42",dead?bone:skin,3.8)+
      horn("M51-39L57-52 67-56 59-42Z")+
      (dead?glint("M36-11L41-17 35 6 30 2ZM64-14L68-6 63 13Z",ink):""));
    const folded=pair(path("M5-39L36-61 47-49 42 21 46 53 33 46 23 67 15 33 5 10Z",sails,ink,3)+
      line("M4-27L37-52 42 40M37-52L22 56M37-52L19-10",skin,4)+
      horn("M30-49L34-62 41-69 39-48Z"));
    const foot=path("M-8-4L1-20 9-12 8 4 14 12 5 9 2 17-3 10-11 13-7 2Z",skin,ink,3)+
      glint("M-8 10L-5 5-4 9ZM1 13L0 6 4 8ZM9 9L7 4 11 9Z",light);
    const tail=lion?line("M0 29C-11 87 47 93 47 55",ink,12)+line("M0 29C-11 87 47 93 47 55",sails,7)+
      [5,17,29,40].map((x,i)=>spot(x,[64,75,77,72][i],5,skin,ink,2)).join("")+
      path("M39 61Q33 40 56 41Q44 45 53 56L47 63Z",scales):
      path("M-13 22Q-27 79 9 81Q33 82 40 57Q13 83 11 29Z",skin,ink,3)+
      line("M-7 32Q-9 77 17 75",scales,3)+
      path(wyvern?"M26 61L46 41 43 70 36 63 29 67Z":"M27 67L34 50 38 55 47 46 43 65Z",scales,ink,2.4);
    const legs=pair(place(foot,23,36,1,-18)+
      (wyvern?"":place(foot,27,-19,.89,208)));
    const torso=path("M-13-41Q-34 7-13 44L0 51 15 38Q30 8 12-36Z",skin,ink,3)+
      pair(path("M-1 0L21-11 17 18 2 31Z",p[0],p[1],2.3))+
      [36,46,56].map((y,i)=>place(horn("M-6 0L0 12 6 0 0-5Z"),i-2,y,1-.13*i)).join("");
    const head=c=>pair(horn("M7 2L27 23 19 3 28 9 20-7Z")+
        path("M10-8L27-14 21-4 30-3 14 10Z",c))+
      path("M-14 16L-20-4-10-19-11-31 0-37 11-31 10-19 20-4 14 16 0 23Z",dead?bone:c,ink,3)+
      path("M-10-25L-7-32 0-29 7-32 10-25 0-20Z",sails)+
      pair(path("M3-6L17-12 13 0 6 3Z",ink)+glint("M6-6L14-9 10-1Z",dead?"#65ffda":"#ffd63c")+
        horn("M8-30L14-35 11-20Z"))+
      path("M0-19L5 0 0 13-5 0Z",scales,ink,1.8);
    const muzzle=lion?path("M0-81L14-74 31-79 29-59 41-57 32-44 46-33 28-29 28-14 13-20 0-8-18-22-29-17-26-33-42-34-30-49-33-73-14-67Z",umber,ink,3)+
      pair(glint("M11-63L25-69 19-56 30-51 26-43 33-37 20-36 17-23 10-39Z",skin))+
      path("M-20-50L-13-72 0-77 13-72 20-50 13-36 0-31-13-36Z",scales,ink,3)+
      pair(horn("M7-66L13-86 14-63Z")+path("M4-54L17-59 12-49 6-48Z",night))+
      path("M-7-69L0-74 7-69 0-61Z",night):
      twins?place(head(skin),-23,-48,.98,-18)+place(head("#714e9f"),23,-48,.98,18):
      place(head(skin),0,-47,1.13,forest?-14:8);
    const fins=pair(path("M12-30Q37-59 31-75L42-65 50-72 47-54 32-38 44-39 28-21Z",scales,ink,3)+
      line("M14-73Q26-93 41-68T65-51",scales,3));
    const coil=line("M6 38C-56 52-84-13-47-21Q-12-28 3-6",night,26)+
      line("M6 38C-56 52-84-13-47-21Q-12-28 3-6",skin,19)+
      path("M-19 46Q-65 28-60-21L-71-14-68 0-77 3-59 20-66 23-47 32-49 42Z",scales);
    const body=tail+(tall?folded:eastern?coil:pinion)+legs+torso+
      (forest||eastern?fins:"")+muzzle+place(rider,0,4,.83);
    return tall?body:place(body,0,0,.485);
  }
  return {wyrm,mammoth,carpet,eagle,griffon,infernal,hound,spawn,fenbeast,hillGiant};
}
if(typeof module!=="undefined")module.exports=createBestiary;
