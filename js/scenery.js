"use strict";

// Dibujo SVG local de cada pieza. Las posiciones y las reglas siguen en centímetros.
// Pequeños edificios vistos desde arriba, con faldones, tejas, cumbrera y chimenea.
function cottage(x,y,s,angle=0){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
    <rect x="-3.6" y="-2.2" width="8" height="5.3" rx=".35" fill="#28190f" opacity=".6"/>
    <rect x="-4" y="-2.6" width="8" height="5.2" fill="#a1412a" stroke="#43291a" stroke-width=".28"/>
    <path d="M-4 -2.6H4L2 0H-2Z" fill="#eb9255"/>
    <path d="M-4 -2.6L-2 0 -4 2.6Z" fill="#d0633a"/>
    <path d="M4 -2.6L2 0 4 2.6Z" fill="#723324"/>
    <path d="M-3.5 -2H3.5M-3 -1.3H3M-2.5 -.65H2.5M-3.5 2H3.5M-3 1.3H3M-2.5 .65H2.5" stroke="#572d1c" stroke-width=".12" opacity=".66"/>
    <path d="M-4 -2.6L-2 0 -4 2.6M-2 0H2L4 -2.6M2 0L4 2.6" fill="none" stroke="#ffbf78" stroke-width=".24"/>
    <rect x=".9" y="-2" width="1" height=".95" fill="#3d322c" stroke="#f1ddba" stroke-width=".25"/>
    <path d="M-.8 2.6V3.4H.8V2.6" fill="#dbc294" stroke="#654532" stroke-width=".18"/>
  </g>`;
}
function crown(x,y,s,fruit=false){
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx=".28" cy=".35" r="1.32" fill="#152a20" opacity=".65"/>
    <path d="M-1.3 .4Q-1.7 -.35 -1 -.7Q-.7 -1.55 .25 -1.25Q1 -1.5 1 -.65Q1.8 .2 1 .8Q.65 1.55 -.14 1.18Q-1 1.45 -1.3 .4" fill="${fruit?"#43763c":"#245437"}" stroke="#152d20" stroke-width=".15"/>
    <path d="M-1 .52Q-1.4 -.36 -.72 -.55Q-.4 -1.52 .41 -.92L1 -.36 .4 -.35 .45 .35 -.38 .1Z" fill="${fruit?"#9fb843":"#68944c"}"/>
    <path d="M-.85 -.3L-.5 -.83 .35 -.85 -.36 -.55Z" fill="#c0cf71"/>
    ${fruit?'<path d="M-.7 .4h.3M.42 .63h.3M.37 -.48h.31" stroke="#ff953b" stroke-width=".41"/>':""}
  </g>`;
}
function motif(type){
  switch(type){
    case "Trigal":return [3.2,3,`<path d="M.12 0V3M1.72 0V3" stroke="#805222" stroke-width=".26"/>
      <path d="M.6 0V3M2.2 0V3M1 1l.35 -.5M1 2l.35 -.5M2.6 1l.35 -.5M2.6 2l.35 -.5" stroke="#ffe390" stroke-width=".28"/>`];
    case "Viñedo":return [3,3,'<path d="M0 .4H3M0 1.9H3" stroke="#5a3d22" stroke-width=".22"/><circle cx=".7" cy=".9" r=".42" fill="#5c2e5e"/><circle cx="2.2" cy="2.4" r=".42" fill="#5c2e5e"/><path d="M1 .9l.6 -.4M2.5 2.4l.6 -.4" stroke="#8fb24f" stroke-width=".3"/>'];
    case "Pantano":return [6,5,'<path d="M.4 1.2q1.2 -.6 2.4 0M3 3.6q1.2 -.6 2.4 0" fill="none" stroke="#a4c7b6" stroke-width=".26"/><path d="M4.2 .6v1.2M4.6 .4v1.4M5 .7v1.1M1 2.9v1.2M1.4 2.7v1.4" stroke="#b6bd5c" stroke-width=".22"/>'];
    case "Lago":return [8,4,'<path d="M0 1Q2 0 4 1T8 1M2 3q2 -1 4 0" fill="none" stroke="#a7e1ef" stroke-width=".3" opacity=".8"/>'];
    case "Duna":return [7,3,'<path d="M0 2Q2 .4 4 1.6T7 1.4" fill="none" stroke="#fff0c2" stroke-width=".3"/><path d="M0 2.6Q2 1.2 4 2.2T7 2" fill="none" stroke="#9e7238" stroke-width=".22"/>'];
  }
}

// Las franjas siguen el eje real. En los tramos rectos el recorte lo pone la pieza.
// Los trazados conservan su propio borde y su trazo transparente para el dedo.
function linearArt(type,b,line){
  const band=(colour,width,dashes="",opacity=1)=>line(colour,b*width,
    (dashes?'stroke-dasharray="'+dashes+'" stroke-linecap="butt" ':"")+'opacity="'+opacity+'"');
  switch(type){
    case "Río":
      return band("#bca473",.94,"1.7 .6 .45 2.9",.75)+band("#93dcc9",.84)+band("#3f9fa9",.71)+
        band("#1c6289",.53)+band("#14476b",.31,"",.55)+line("#a0e9ed",b*.055,'stroke-dasharray=".5 .4 1.65 8 .17 5 2.25 2.6" stroke-linecap="round" opacity=".8"');
    case "Carretera":
      return band("#695239",.93,"1 .5 2.2 1.7",.6)+band("#dbb477",.83,"",.75)+band("#795136",.62,"",.68)+
        band("#ddb67f",.46)+band("#b48955",.27,"1 2.5 4 2",.66)+band("#fff0b0",.08,".5 1 .25 4",.7);
    case "Seto":
      return band("#163622",.85)+band("#346435",.63)+
        line("#619038",b*.72,'stroke-linecap="round" stroke-dasharray=".1 2.5 .2 2.3"')+
        line("#9bbd51",b*.42,'stroke-linecap="round" stroke-dasharray=".38 1.46 .44 2.3"')+
        line("#d9d671",b*.15,'stroke-linecap="round" stroke-dasharray=".21 2.34"');
    case "Muro":
      return band("#393535",.92)+band("#928b7f",.81,"2.12 .22")+
        band("#d7cdb5",.54,"2.12 .22")+band("#77736d",.08,"2.9 1.78");
    case "Empalizada":
      return band("#39251d",.89)+band("#bd8044",.76,".72 .18")+band("#6b3a23",.55,".72 .18")+
        band("#efc88a",.35,".56 .34")+band("#563227",.16,".16 .74");
    case "Barranco":
      return band("#ac7a4c",.92,"2.6 .8 1.45 .2 3 .34",.7)+band("#503326",.81)+
        band("#916443",.68,"1.4 1 4 .5 .8 1")+band("#321f1d",.53)+band("#150f18",.32)+
        band("#745549",.08,"2.1 3.9 .9 7");
    default:return "";
  }
}

// Las ilustraciones centrales usan una caja de 20 × 14. Una sola fuente de luz,
// arriba a la izquierda, permite distinguir en planta una hondonada de una cima.
const sceneryArt=(()=>{
  const path=(d,fill,stroke="none",width=.2,more="")=>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${more}/>`;
  const line=(d,ink,width=.25,more="")=>path(d,"none",ink,width,more);
  const circle=(x,y,r,fill,stroke="none",w=.2)=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const at=(x,y,k,a,svg)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${svg}</g>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  const ring=(n,svg)=>repeat(n,i=>at(0,0,1,360*i/n,svg));
  const stone=(x,y,k,a=0)=>at(x,y,k,a,
    path("M-2 .2-1.6-1.4.4-1.9 1.7-.7 2 .8 .6 1.7-1.4 1.5Z","#4c4946","#2c2d2b")+
    path("M-2 .2-1.6-1.4.4-1.9 1.7-.7 .4.1-1 1Z","#9e9c92")+
    path("M-1.6-1.4.4-1.9-.3-.8-2 .2Z","#e5d7b6")+
    path("M-1 1 .4.1 1.7-.7 1.4.5 .3 1.2Z","#747578"));
  const pine=at(0,0,.92,0,circle(.24,.38,1.52,"#112d24")+
    path("M0-1.8.4-1 1.4-1.2 1-.34 1.8.18 1 .5 1.3 1.34 .35 1.1-.1 1.8-.5 1-1.5 1.22-1 .4-1.8-.2-1-.5-1.3-1.4-.35-1Z","#275845","#173824",.15)+
    path("M0-1.6.1-.5 1.3-1.1.4 0-.3.7-.4.25-1.5-.2-.65-.36-1.1-1.15-.3-.65Z","#86a857")+
    circle(-.16,-.18,.32,"#cada83"));
  const snag=line("M0 0-1.5-1.2M-.7-.5-.8-1.8M0 0 1.3-1 1.4-1.6M.6-.5 1.65-.3M0 0 .45 1.6M.2.7 1.5 1M0 0-1 1.4M-.53.74-1.6.48","#291e1a",.4)+
    line("M-1.5-1.3-.1-.12 1.22-1.05M-.12-.1-.98 1.36M-.12-.1.4 1.45","#c5a376",.17)+circle(0,0,.35,"#69513f","#231b1a");
  function texture(type){
    switch(type){
      case "Bosque":return [12,10,crown(1.9,1.8,1.24)+crown(8,1.9,1.36)+crown(4.5,4.7,1.28)+
        crown(10.2,5.3,1.13)+crown(7.7,8.2,1.28)+at(5,1.6,.9,0,pine)+at(1.9,7.8,1.14,0,pine)+
        at(7.3,4.9,.86,0,pine)+at(10.55,1.7,.76,0,pine)+crown(4.55,8,.91)];
      case "Huerto":return [4,4,line("M0 .18H4M.2 0V4","#65522b",.27)+crown(2,2,1.15,true)];
      case "Bosque muerto":return [9,8,at(2.4,2.1,1,0,snag)+at(6.6,5.3,1.24,34,snag)+
        at(2.2,6,.83,-36,snag)+stone(6,1.55,.61)];
      case "Cementerio":return [4,3.8,path("M1 1.2H3V3.3H1Z","#3f4b39")+
        path("M1 .9H2.6V3H1Z","#918b78","#3c3a32")+line("M.65 .91H3M1.8.18V1.6","#efe0bb",.37)];
      case "Rocas":return [10,8,stone(2.5,2.5,1.16)+stone(7.8,1.9,.87,-18)+stone(5.2,5,1.18,26)+
        stone(1.7,6,.64,13)+stone(8.45,6.6,.55)];
      case "Puente":return [1.35,3,line("M.1 0V3","#402618",.32)+line("M.39 0V3","#edb973",.21)];
      case "Otro":return [4,4,line("M0 4 4 0","#ebdfc9",.15,'opacity=".35"')];
      default:return motif(type);
    }
  }
  const fence=line("M-9-6H9V6H2M-2 6H-9Z","#4a3322",.64)+
    line("M-9-6H9V6H2M-2 6H-9Z","#e0b778",.36,'stroke-dasharray="1.2 .28"');
  const well=circle(.26,.26,1.38,"#422e23")+circle(0,0,1.2,"#406c78","#c8b997",.55)+
    line("M-1.35 0H1.35","#573a2d",.3)+circle(0,0,.3,"#f1cb82");
  const bale=circle(.24,.22,1.05,"#88531e")+circle(0,0,.94,"#e7a334","#75461d")+
    circle(-.1,-.1,.56,"#c88127","#ffda6d",.22);
  function buildings(type){
    switch(type){
      case "Granja":return fence+line("M.5 7Q0-.9-3-1M.3 3H5M.3 1 4-3","#efc987",1.3)+
        cottage(-3.3,-2.36,1.04)+cottage(5.9,2.06,.83,90)+crown(3.65,-3.65,1.17,true)+
        crown(6.76,-3.27,1,true)+at(-2.51,2.49,.86,0,well)+at(-6.54,2.2,1,0,bale)+at(-5.43,4,.9,0,bale);
      case "Casa":return line("M0 4V7","#e3c18d",2)+crown(7.6,4.4,1.49)+cottage(-.6,-.76,1.84)+
        line("M-6.4 5H-3.8M-5.8 5.7H-4.25","#ffe2a1",.29);
      case "Edificio":return cottage(0,-2.93,1.53)+cottage(-5.2,1.1,1.27,90)+cottage(5.2,1.1,1.27,90)+
        at(0,2.2,.83,0,well)+line("M-1.8 6H1.8M-1.3 5.4H1.3","#dacaa4",.32);
      case "Torre":return circle(0,0,6.65,"#79716a","#362f30",.55)+circle(0,0,4.6,"#393636","#cbc4ad",.35)+
        ring(12,path("M-1-6.64H1L.8-4.8H-.8Z","#d2caba","#453b34",.25)+line("M-.75-5.1H.75","#87786b",.44))+
        ring(8,path("M0 0-1.67-4.05H1.67Z","#475c71","#233343",.24)+path("M0 0-1.65-4.03H0Z","#839baa"))+
        circle(0,0,.74,"#efb558","#553f2c",.27);
      case "Molino":return cottage(0,0,1.29)+circle(0,0,2.52,"#936034","#492c1b",.41)+
        at(0,0,1,34,ring(4,path("M-1.7-7.5H0V-1.9H-1.2Z","#ffebbe","#35281d",.25)+
        line("M-1.4-6H0M-1.3-4.5H0M-1.1-3H0","#ac7446",.23)+line("M0 0V-7.8","#3d2c22",.5)))+
        circle(0,0,.83,"#d1a063","#47301b",.35);
      case "Tienda":return line("M-8.5-6 8.5 6M-8.5 6 8.5-6","#513828",.24)+
        path("M-7-5H7V5H-7Z","#c29363","#533122",.38)+path("M-7-5H7L0 0-7 5Z","#fff1c8")+
        path("M-7-5 0 0-7 5ZM7-5 0 0 7 5Z","#dbbe87")+
        path("M-2 5 0 0 2 5Z","#51332d")+line("M-7-5 0 0 7-5M-7 5 0 0 7 5","#ac4733",.55)+
        circle(0,0,.73,"#c2432b","#653629");
      case "Monolito":return path("M-4-4 1-6 4-4 5 1 2 6-3 5-5 0Z","#39334a","#211d2b",.46)+
        path("M-4-4 1-6 4-4 2-2-2-2-3 4-5 0Z","#bbb2cf")+
        path("M-2-2 2-2 2.7 2 0 4-3 4Z","#6c698b")+line("M0 3V-1.1L1.54.42 0 1.55-1.61.42 0-1.1","#aef6dd",.4);
      default:return "";
    }
  }

  function relief(type){
    switch(type){
      case "Colina":return path("M-10 2Q-8-6 2-7L10-3V7H-10Z","#504327",'none',0,'opacity=".51"')+
        path("M-9 .7Q-8-4 0-7L9-5Q11 2 4 4L-4 5Z","#a49b57")+
        path("M-8 .5Q-4-7 6-5L8-.4 3 2-5 3Z","#c0b466")+
        path("M-8 .5Q-4-7 6-5Q-1-5-4 .2Z","#e5d694")+
        line("M-7 2Q-2 4 3 2L8-.4M-5 4.7Q3 6 8 2","#6e5d38",.19);
      case "Duna":return path("M-10 4Q-2-8 9-4Q2-2-1 6Z","#a86632")+
        path("M-10 4Q-2-8 9-4Q-3-5-5 5Z","#ffe3a2")+
        line("M-9 4Q-3-6 9-4M2 5Q4 1 9 0","#fff2b6",.33);
      case "Lago":return path("M-10 0Q-7-5-2-4T8-1Q9 5 1 5T-10 0Z","#1c537c","none",0,'opacity=".75"')+
        path("M-5 0Q-1-4 5-1Q6 2 1 3Z","#183e66")+
        line("M-5-1q1-.5 2 0t2 0M-1 1q1-.5 2 0t2 0M-2 2H0","#aceada",.24);
      case "Pantano":return path("M-8-2Q-5-5 0-3T7-1Q9 2 2 2T-3 4Q-6 3-4 0Z","#244b4a")+
        line("M-3.5-1H1M1 .5H5M-2 1H0","#89bfa8",.25)+
        repeat(5,i=>at(-4+i*2,i%2?2:-2,.83,0,path("M0 0-1-1.6-.25-.9 0-2 .2-.65 1-1.4 .45 0Z","#c2be57")));
      case "Cráter":return path("M-8-1-7-3-2-5 3-5 7-2 8 2 5 5-4 5-8 3Z","#b3926c","#3d3028",.36)+
        path("M-8-1-7-3-2-5 3-5 7-2 3 1-4 3-8 3Z","#382822")+
        path("M-5-1-2-3 4-2 6 1 2 3-4 2Z","#251a19")+
        line("M-7-3-9-6M5 5 7 6M8 2 10 3M-5 4-8 6M4-4 6-7","#291e1a",.33);
      case "Barranco":return path("M-10-4-8-2-4-5-3-2 1-4 3-2 8-4 10-1V5L8 3 5 6 4 2 0 4-4 2-5 5-9 2-10 4Z","#2b1d1b")+
        path("M-10-1-7 0-3-1 0 1 4-2 7-.5 10 0V2L7 1 5 2 1 1-2 2-5 1-10 2Z","#0f0b12");
      case "Puente":return line("M-10-5H10M-10 5H10","#392117",1.94)+
        line("M-10-5.3H10M-10 4.6H10","#ecb474",.62)+
        line("M-9-5H10M-9 5H10","#50301c",2.9,'stroke-dasharray="1 3.2" stroke-linecap="butt"');
      default:return "";
    }
  }
  function landmark(type){
    switch(type){
      case "Ruinas":{
        const wall="M-6 3V-4H-1M1-4H5V-2M6 0V4H1M-4 4H-2";
        return at(.48,.6,1,0,line(wall,"#352c27",1.65))+line(wall,"#493c32",1.74)+
          line(wall,"#cfbda1",1.34,'stroke-dasharray="1.48 .18"')+stone(-2,-.6,.64)+stone(-.2,.7,.38)+
          stone(3,-.4,.7,-21)+stone(-4.4,2.4,.49)+crown(-6,-3.6,.82);
      }
      case "Cementerio":return fence+path("M-1 7V-2H1V7Z","#887256")+
        path("M-3-4H3V0H-3Z","#786e6c","#373332",.31)+line("M-3-4H3L0-2Z","#b4a99b",.45)+
        line("M0-3V-.4M-1-2H1","#f4ebce",.46)+at(-6.8,-4,1.27,0,snag);
      case "Trigal":return fence+at(5,2,1.36,0,bale)+at(2.4,3.8,1.12,0,bale)+at(5.36,4.52,.83,0,bale);
      case "Viñedo":return fence+line("M-8.5 0H8.5","#a7854a",1)+at(-6,-3,.58,0,cottage(0,0,1));
      case "Huerto":return fence+at(0,0,1,0,well);
      case "Rocas":return stone(-1,-.38,1.86)+stone(2.35,1.12,1.2,-28);
      case "Bosque":return at(-1,-1,1.75,0,pine)+crown(2.1,1.2,1.77)+at(-3,2,1.35,0,pine);
      case "Bosque muerto":return at(-1,0,2.5,26,snag)+stone(3,2,.75);
      case "Pantano":case "Lago":return stone(-5,2,.72)+stone(-3.55,2.9,.4)+
        circle(3,-2,.68,"#87a448")+circle(4,-1.7,.47,"#afbe55")+circle(2.41,-1.21,.29,"#d4d274");
      case "Colina":return stone(4.5,2.25,.84)+stone(2.35,3.22,.55);
      case "Cráter":return stone(-6,2.5,.6)+stone(-4.5,3.6,.38)+stone(4,-3,.52);
      default:return buildings(type);
    }
  }

  // Solo se memorizan fragmentos sin identificadores ni datos de la partida.
  const cache=new Map();
  return function draw(p,shape,scope){
    const type=p.terrain;
    if(!Object.hasOwn(terrainDefaults,type))return "";
    if(!cache.has(type))cache.set(type,{tile:texture(type),surface:relief(type),detail:landmark(type)});
    const {tile,surface,detail}=cache.get(type);
    const id=scope+"-detail-"+p.id,clip=scope+"-clip-"+p.id;
    let defs=`<clipPath id="${clip}"><${shape}/></clipPath>`;
    let drawing="";
    if(tile){
      const [w,h,content]=tile;
      defs+=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${content}</pattern>`;
      drawing+=`<${shape} fill="url(#${id})"/>`;
    }
    const sx=p.w/20,sy=p.h/14;
    if(terrainDefaults[type].linear){
      drawing+=linearArt(type,p.h,(ink,width,extra)=>
        `<path d="M${-p.w/2} 0H${p.w/2}" fill="none" stroke="${ink}" stroke-width="${width}" ${extra}/>`);
    }
    if(surface)drawing+=`<g transform="scale(${sx} ${sy})">${surface}</g>`;
    if(detail)drawing+=at(0,0,Math.min(sx,sy),0,detail);
    return `<g class="scenery-art" pointer-events="none" stroke-linejoin="round"><defs>${defs}</defs>
      <g clip-path="url(#${clip})">${drawing}</g></g>`;
  };
})();
