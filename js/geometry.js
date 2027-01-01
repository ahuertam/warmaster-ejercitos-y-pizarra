"use strict";

// Coordenadas SVG en cm. A 0° el frente está arriba. Los giros positivos son horarios.
const geometry = (()=>{
  const epsilon=1e-7;
  // Catálogo compartido con el lector de mapas. Los dibujos no cambian TERRAIN.
  const sceneryVariants=Object.freeze({
    Bosque:"Pinar nevado",Colina:"Bancales dorados",Rocas:"Crestas de pizarra",Pantano:"Charcas con juncos",
    Torre:"Puerta del norte",Granja:"Granja amurallada",Casa:"Casa comunal",Tienda:"Pabellón de guerra",
    Monolito:"Aguja élfica",Ruinas:"Anillo derruido",Cementerio:"Túmulos antiguos","Bosque muerto":"Bosque calcinado",
    Puente:"Puente de piedra",Trigal:"Siega y gavillas"
  });
  const hasVariant=p=>p?.kind==="terrain"&&!p.section&&p.shape!=="route"&&Object.hasOwn(sceneryVariants,p.terrain);
  // El frente de una sección ocupa cuatro centímetros. El fondo no depende del dibujo.
  const sections={
    wall:["Muro",2,"#a09986"],gate:["Muro",2,"#b47942"],tower:["Torre",4,"#918c83"],
    "gate-tower":["Torre",4,"#b47942"],palisade:["Empalizada",2,"#ad7f54"],
    "wood-tower":["Torre",4,"#855832"],earthwork:["Muro",1,"#735340"]
  };
  function section(type){
    const [terrain,h,color]=sections[type];
    return {section:type,terrain,w:4,h,color,shape:"rect"};
  }
  // Reglas de cada tipo de escenografía (Warmaster Revolution · Terreno).
  // sight: "dense" deja ver 2 cm dentro y tapa después; "block" tapa siempre; null no tapa.
  // enter: "all", "infantry", "ford" (infantería, caballería y monstruos) o "none".
  // flyOver: los voladores pueden pasar por encima. route: admite trazado libre.
  const TERRAIN={
    "Bosque":{sight:"dense",enter:"infantry",flyOver:false},
    "Colina":{sight:"block",enter:"all"},
    "Río":{enter:"ford",low:true,route:true},
    "Carretera":{enter:"all",low:true,route:true},
    "Muro":{enter:"ford",low:true,route:true},
    "Seto":{enter:"ford",low:true,route:true},
    "Empalizada":{enter:"ford",low:true,route:true},
    "Puente":{enter:"all",low:true},
    "Edificio":{sight:"block",enter:"none"},
    "Casa":{sight:"dense",enter:"all"},
    "Granja":{sight:"dense",enter:"all"},
    "Ruinas":{sight:"dense",enter:"infantry"},
    "Huerto":{enter:"infantry"},
    "Viñedo":{enter:"infantry"},
    "Trigal":{enter:"ford"},
    "Pantano":{enter:"infantry",low:true},
    "Lago":{enter:"none",low:true},
    "Duna":{sight:"block",enter:"ford"},
    "Monolito":{sight:"block",enter:"none"},
    "Torre":{sight:"dense",enter:"all"},
    "Molino":{sight:"dense",enter:"all"},
    "Tienda":{sight:"dense",enter:"all"},
    "Bosque muerto":{sight:"dense",enter:"infantry",flyOver:false},
    "Cementerio":{enter:"infantry"},
    "Cráter":{enter:"infantry",low:true},
    "Barranco":{enter:"none",low:true,route:true},
    "Rocas":{enter:"none"},
    "Otro":{enter:"none"}
  };
  const terrainRule=t=>Object.hasOwn(TERRAIN,t)?TERRAIN[t]:TERRAIN.Otro;
  // La visibilidad y la penalización de mando son propiedades distintas (por ejemplo, dunas).
  for(const name of ["Bosque","Bosque muerto","Ruinas","Huerto","Viñedo"])Object.assign(TERRAIN[name],{dense:true,difficult:true});
  for(const name of ["Casa","Granja","Torre","Molino","Tienda"])Object.assign(TERRAIN[name],{dense:true,broken:true,town:true});
  for(const name of ["Pantano","Duna","Río"])Object.assign(TERRAIN[name],{dense:true,rough:true});
  TERRAIN["Río"].broken=true;TERRAIN.Trigal.rough=true;
  // El dibujo permanece independiente del acuerdo de juego, también en escenarios portátiles.
  const treatments={
    "Terreno abierto":{enter:"all",low:true},
    "Pantano (tabla)":{...TERRAIN.Pantano,enter:"ford"},
    "Vado":{enter:"all",low:true}
  };
  const terrainAs=t=>t.treatment||t.terrain;
  const ruleFor=t=>Object.hasOwn(treatments,terrainAs(t))?treatments[terrainAs(t)]:terrainRule(terrainAs(t));
  const crossing=t=>t.kind==="terrain"&&!t.impassable&&["Puente","Vado"].includes(terrainAs(t));
  const treatmentNames=[...Object.keys(TERRAIN),...Object.keys(treatments)];
  // Solo se descuenta el tramo de cauce que cubre por completo el tablero del puente.
  function bridged(board,path,river){
    if(terrainAs(river)!=="Río")return false;
    const bridges=board.pieces.filter(crossing).flatMap(parts);
    if(!bridges.length||Math.abs(path.from.rot-path.to.rot)>epsilon)return false;
    const a=path.from,b=path.to,offset=local(a,b);
    // Para una traslación sin giro, recortar la huella barrida por cada orilla.
    if(Math.abs(offset.x)>epsilon&&Math.abs(offset.y)>epsilon)return false;
    const footprint=corners({...mix(a,b,.5),rot:a.rot,w:a.w+Math.abs(offset.x),h:a.h+Math.abs(offset.y)});
    return parts(river).every(section=>{
      let polygon=footprint.map(v=>local(section,v));
      for(const [key,r] of [["x",section.w/2],["y",section.h/2]])for(const sign of [-1,1]){
        const before=polygon;polygon=[];
        for(const [i,p] of before.entries()){
          const q=before[(i+1)%before.length],u=p[key]*sign-r,v=q[key]*sign-r;
          if(u<=0)polygon.push(p);
          if((u<=0)!==(v<=0))polygon.push(mix(p,q,u/(u-v)));
        }
      }
      return !polygon.length||bridges.some(t=>polygon.every(v=>{
        const pt=world(section,v.x,v.y);
        if(irregularTerrain(t))return edgeDistance(pt,t)<epsilon;
        const p=local(t,pt);
        return Math.abs(p.x)<=t.w/2+epsilon&&Math.abs(p.y)<=t.h/2+epsilon;
      }));
    });
  }
  function ground(board,p){
    const effects={};
    if(!board||!p||p.character)return effects;
    for(const t of board.pieces){
      if(t.kind!=="terrain"||!overlap(t,p))continue;
      if(terrainAs(t)==="Río"&&stands(p).every(s=>bridged(board,{from:s,to:s},t)))continue;
      const rule=ruleFor(t);
      for(const field of ["rough","dense","broken"])if(rule[field])effects[field]=true;
      if(rule.town&&["Infantería","Artillería"].includes(p.tipo)||rule.difficult&&p.tipo==="Infantería")effects.defended=true;
    }
    return effects;
  }
  function protectedUnit(board,p){
    return p.defended||!ground(board,p).defended||p.maneuver&&p.maneuver!=="evade"||p.pursuit?p:{...p,defended:true};
  }
  // Tramo recto en columna. Cada esquina de cada peana debe permanecer sobre la vía.
  function onRoad(board,units,ends){
    const roads=board.pieces.filter(t=>t.kind==="terrain"&&!t.impassable&&terrainAs(t)==="Carretera");
    if(!roads.length||!units.length||units.some(p=>p.kind!=="unit"||p.character||p.pace===100||p.formation!=="column"&&number(p)>1))return false;
    const bridges=board.pieces.filter(t=>crossing(t)&&roads.some(r=>separation(t,r)<epsilon));
    const lanes=[...roads,...bridges].flatMap(parts);
    const across=units.flatMap(p=>corners(p).map(pt=>local(units[0],pt).x));
    if(units.length>1&&Math.max(...across)-Math.min(...across)>4+epsilon)return false;
    // Intervalos exactos de la trayectoria de cada esquina dentro de cada tramo.
    function covered(a,b){
      const intervals=[];
      for(const lane of lanes){
        const from=local(lane,a),to=local(lane,b);
        let start=0,end=1;
        for(const [key,r] of [["x",lane.w/2],["y",lane.h/2]]){
          const d=to[key]-from[key];
          if(Math.abs(d)<epsilon){if(Math.abs(from[key])>r+epsilon)end=-1;continue}
          const u=(-r-from[key])/d,v=(r-from[key])/d;
          start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
        }
        if(end>=start)intervals.push([start,end]);
      }
      let reach=0;
      for(const [start,end] of intervals.sort((x,y)=>x[0]-y[0])){
        if(start>reach+epsilon)return false;
        reach=Math.max(reach,end);
      }
      return reach>=1-epsilon;
    }
    return units.every((p,i)=>{
      const end=ends[i],delta=local(p,end);
      if(end.rot!==p.rot||p.formation!==end.formation||Math.abs(delta.x)>epsilon||delta.y>=0)return false;
      if(board.pieces.some(e=>e.kind==="unit"&&!e.character&&e.side!=="n"&&!allied(e.side,p.side)&&separation(end,e)<epsilon))return false;
      return travel(p,end).every(({from,to})=>{
        const finish=corners(to);
        return corners(from).every((a,j)=>covered(a,finish[j]))&&covered(from,to);
      });
    });
  }
  // Hasta cuatro jugadores en dos equipos: Verde (c) es aliado de Azul (a) y Morado (d) de Rojo (b).
  // El turno, las cargas, el combate y la puntuación se resuelven por equipo.
  const team=s=>s==="c"?"a":s==="d"?"b":s;
  const allied=(x,y)=>team(x)===team(y);
  // Escenografía que tapa la visión (cobertura para disparos y cargas).
  const screens=p=>p.kind==="terrain"&&!!ruleFor(p).sight;
  const rad=a=>a*Math.PI/180;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function world(p,x,y) {
    const c=Math.cos(rad(p.rot)),s=Math.sin(rad(p.rot));
    return {x:p.x+x*c-y*s,y:p.y+x*s+y*c};
  }
  const local=(p,pt)=>world({x:0,y:0,rot:-p.rot},pt.x-p.x,pt.y-p.y);
  const number=p=>p.formation==="single"?1:p.stands||3;
  // El perfil fija el frente físico. La ilustración se adapta a la peana.
  function baseFormat(u){
    if(["General","Héroe","Hechicero"].includes(u.tipo)||u.mando&&u.mando!=="–")return "round";
    if(["War Mammoth","Stegadon","Screaming Bell","Trebuchet"].includes(u.en))return "large";
    const narrow=["Ulfwerener","Pikemen","Pirazzo’s Lost Legion","Alcatani Fellowship","Ricco’s Republican Guard","Leopold’s Leopard Company"].includes(u.en);
    const broad=["Harpies","Daemon Flyers","Fell Bats","Tengu","Birdmen","Birdmen of Catrazza"].includes(u.en);
    return u.personal||u.tipo==="Infantería"&&!narrow||broad?"wide":"tall";
  }
  const custom=p=>p.formation==="custom"&&!p.character;
  // Formación envolvente: cada peana guarda su posición y giro respecto a la unidad.
  const posed=p=>p.formation==="posed"&&!p.character&&Array.isArray(p.poses)&&p.poses.length===number(p);
  function grid(layout){
    const xs=layout.map(i=>i%4),ys=layout.map(i=>Math.floor(i/4));
    const left=Math.min(...xs),top=Math.min(...ys);
    return {xs,ys,left,top,cols:Math.max(...xs)-left+1,rows:Math.max(...ys)-top+1};
  }
  function validLayout(layout,n){
    if(!Array.isArray(layout)||layout.length!==n||new Set(layout).size!==n||
      !layout.every(i=>Number.isInteger(i)&&i>=0&&i<16))return false;
    const found=new Set([layout[0]]);
    for(const a of found)for(const b of layout){
      if(Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1)found.add(b);
    }
    return found.size===n;
  }
  const standDepth=p=>p.depth===6?6:8/(p.front||4);
  function dims(p) {
    if(p.kind==="terrain")return [p.w,p.h];
    if(p.kind==="marker")return [4,4];
    if(p.kind==="ruler")return [p.length,1.6];
    if(p.character)return [2.5,2.5];
    const w=p.front||4,h=standDepth(p),n=number(p);
    if(custom(p)){
      const {cols,rows}=grid(p.layout);
      return [cols*w,rows*h];
    }
    if(posed(p)){
      const pts=stands({...p,x:0,y:0,rot:0}).flatMap(s=>corners(s));
      return [2*Math.max(...pts.map(q=>Math.abs(q.x))),2*Math.max(...pts.map(q=>Math.abs(q.y)))];
    }
    return p.formation==="column"?[w,h*n]:[w*n,h];
  }
  function stands(p) {
    if(p.character)return [{x:p.x,y:p.y,rot:p.rot,w:2.5,h:2.5,i:0}];
    const n=number(p),w=p.front||4,h=standDepth(p);
    if(posed(p))return p.poses.map((q,i)=>({...world(p,q.x,q.y),rot:p.rot+q.r,w,h,i}));
    if(custom(p)){
      const {xs,ys,left,top,cols,rows}=grid(p.layout);
      return p.layout.map((_,i)=>({...world(p,w*(xs[i]-left-(cols-1)/2),h*(ys[i]-top-(rows-1)/2)),rot:p.rot,w,h,i}));
    }
    return Array.from({length:n},(_,i)=>{
      const offset=i-(n-1)/2;
      return {...(p.formation==="column"?world(p,0,h*offset):world(p,w*offset,0)),rot:p.rot,w,h,i};
    });
  }
  // El trazo se guarda en centímetros respecto del centro de su caja local.
  function trace(points,breadth){
    const xs=points.map(a=>a.x),ys=points.map(a=>a.y);
    const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
    return {shape:"route",x,y,rot:0,breadth,w:Math.max(...xs)-Math.min(...xs)+breadth,
      h:Math.max(...ys)-Math.min(...ys)+breadth,path:points.map(a=>({x:a.x-x,y:a.y-y}))};
  }
  const route=p=>p.kind==="terrain"&&p.shape==="route";
  function segments(p){
    return p.path.slice(1).map((b,i)=>{
      const a=p.path[i],mid=mix(a,b,.5);
      return {...world(p,mid.x,mid.y),rot:p.rot+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,
        w:distance(a,b)+p.breadth,h:p.breadth};
    });
  }
  const composite=p=>custom(p)||posed(p)||route(p);
  const parts=p=>route(p)?segments(p):custom(p)||posed(p)?stands(p):[p];
  const edgeDistance=(pt,p)=>Math.min(...parts(p).map(part=>pointDistance(pt,contour(part))));
  function travel(before,after){
    const start=stands(before);
    return stands(after).map((end,i)=>{
      const finish=corners(end);
      return {from:start[i],to:end,cm:Math.max(...corners(start[i]).map((pt,j)=>distance(pt,finish[j])))};
    });
  }
  // Recorrido de cada peana entre dos posiciones. Si la peana gira, sus esquinas describen
  // un arco alrededor del punto fijo del giro. Sin giro, el recorrido es la recta.
  function stride(before,after){
    const start=stands(before);
    return stands(after).map((end,i)=>{
      const from=start[i],turn=((end.rot-from.rot)%360+540)%360-180,a=rad(turn);
      const ends=corners(end),pts=corners(from);
      // FAQ: media vuelta sobre la misma base, sin barrer el semicírculo exterior.
      if(Math.abs(Math.abs(turn)-180)<epsilon&&distance(from,end)<epsilon)
        return {from,to:end,cm:Math.hypot(from.w,from.h)};
      if(Math.abs(turn)<1e-6)return {from,to:end,cm:Math.max(...pts.map((pt,j)=>distance(pt,ends[j])))};
      // z2 = c + e^(ia)(z1 - c)  →  c = (z2 - e^(ia) z1) / (1 - e^(ia))
      const c=Math.cos(a),s=Math.sin(a);
      const nx=end.x-(c*from.x-s*from.y),ny=end.y-(s*from.x+c*from.y),dx=1-c,dy=-s,q=dx*dx+dy*dy;
      const pivot={x:(nx*dx+ny*dy)/q,y:(ny*dx-nx*dy)/q};
      return {from,to:end,pivot,turn,cm:Math.max(...pts.map(pt=>Math.abs(a)*distance(pt,pivot)))};
    });
  }
  function corners(p) {
    const [w,h]=p.kind?dims(p):[p.w,p.h];
    return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>world(p,x/2,y/2));
  }
  function contour(p) {
    if(p.kind==="marker")return contour({...p,kind:"terrain",w:4,h:4,shape:"ellipse"});
    if(p.character)return contour({...p,kind:"terrain",character:false,w:2.5,h:2.5,shape:"ellipse"});
    if(p.kind!=="terrain"||p.shape==="rect")return corners(p);
    const radii=p.shape==="blob"?p.blob:Array(96).fill(1);
    return radii.map((r,i)=>{
      const a=i*2*Math.PI/radii.length;
      return world(p,p.w/2*r*Math.cos(a),p.h/2*r*Math.sin(a));
    });
  }
  function fits(p,board,position=false) {
    const points=corners(position?p:{...p,x:board.w/2,y:board.h/2});
    return points.every(pt=>pt.x>=-epsilon&&pt.y>=-epsilon&&pt.x<=board.w+epsilon&&pt.y<=board.h+epsilon);
  }
  function constrain(p,board) {
    const [w,h]=dims(p),c=Math.abs(Math.cos(rad(p.rot))),s=Math.abs(Math.sin(rad(p.rot)));
    const dx=p.character?1.25:Math.min(board.w,w*c+h*s)/2,dy=p.character?1.25:Math.min(board.h,h*c+w*s)/2;
    p.x=Math.min(board.w-dx,Math.max(dx,p.x));
    p.y=Math.min(board.h-dy,Math.max(dy,p.y));
  }
  // Todos los miembros reciben exactamente la misma corrección en el borde de mesa.
  function fitGroup(board,units,poses) {
    const points=poses.flatMap((pose,i)=>corners({...units[i],...pose}));
    const xs=points.map(pt=>pt.x),ys=points.map(pt=>pt.y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    if(right-left>board.w+epsilon||bottom-top>board.h+epsilon)return false;
    const dx=Math.max(-left,Math.min(0,board.w-right));
    const dy=Math.max(-top,Math.min(0,board.h-bottom));
    poses.forEach(({x,y,rot},i)=>Object.assign(units[i],{x:x+dx,y:y+dy,rot}));
    return true;
  }
  // Escalar solo el centro de la brigada. Si no cabe, dejar intacta la mesa.
  function resize(board,w,h) {
    const groups=new Map();
    const copies=board.pieces.map(p=>({...p}));
    for(const p of copies){
      if(!p.brigade){p.x*=w/board.w;p.y*=h/board.h;continue}
      if(!groups.has(p.brigade))groups.set(p.brigade,[]);
      groups.get(p.brigade).push(p);
    }
    for(const units of groups.values()){
      const dx=units.reduce((s,p)=>s+p.x,0)/units.length*(w/board.w-1);
      const dy=units.reduce((s,p)=>s+p.y,0)/units.length*(h/board.h-1);
      if(!fitGroup({w,h},units,units.map(p=>({x:p.x+dx,y:p.y+dy,rot:p.rot}))))return false;
    }
    copies.forEach(({x,y},i)=>Object.assign(board.pieces[i],{x,y}));
    return true;
  }
  function rotateGroup(board,units,delta) {
    const center={x:0,y:0,rot:delta};
    for(const p of units){center.x+=p.x/units.length;center.y+=p.y/units.length}
    return fitGroup(board,units,units.map(p=>({
      ...world(center,p.x-center.x,p.y-center.y),rot:(p.rot+delta)%360
    })));
  }
  // Distribución por filas con el frente de cada fila alineado. El ancla
  // conserva su centro, salvo si el jugador pide ajustar al borde.
  function ranks(units,anchor,columns){
    let top=0;
    const offsets=[];
    for(let i=0;i<units.length;i+=columns){
      const row=units.slice(i,i+columns).map(dims);
      let left=-row.reduce((sum,[w])=>sum+w,0)/2;
      for(const [w,h] of row){
        offsets.push({x:left+w/2,y:top+h/2});
        left+=w;
      }
      top+=Math.max(...row.map(([,h])=>h));
    }
    const pin=offsets[units.indexOf(anchor)];
    return units.map((p,i)=>({...p,...world(anchor,offsets[i].x-pin.x,offsets[i].y-pin.y),rot:anchor.rot}));
  }
  function lineUp(board,units) {
    const anchor=units[0];
    const widths=units.map(p=>dims(p)[0]);
    const total=widths.reduce((sum,w)=>sum+w,0);
    const center={x:0,y:0,rot:anchor.rot};
    for(const p of units){center.x+=p.x/units.length;center.y+=p.y/units.length}
    const ordered=units.map((p,i)=>({i,x:local(center,p).x})).sort((a,b)=>a.x-b.x);
    let offset=-total/2;
    const poses=[];
    for(const {i} of ordered){
      poses[i]={...world(center,offset+widths[i]/2,(dims(units[i])[1]-dims(anchor)[1])/2),rot:center.rot};
      offset+=widths[i];
    }
    return fitGroup(board,units,poses);
  }
  // Recorta el polígono por un semiplano para comparar la superficie ocupada en cada zona.
  function clip(poly,f) {
    const result=[];
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],fa=f(a),fb=f(b);
      if(fa>=0)result.push(a);
      if((fa>=0)!==(fb>=0))result.push(mix(a,b,fa/(fa-fb)));
    });
    return result;
  }
  function area(poly) {
    return Math.abs(poly.reduce((sum,a,i)=>{
      const b=poly[(i+1)%poly.length];
      return sum+a.x*b.y-b.x*a.y;
    },0))/2;
  }
  const zones=["Frente","Flanco derecho","Retaguardia","Flanco izquierdo"];
  function sector(attacker,target) {
    const [width,height]=target.kind?dims(target):[target.w,target.h];
    const scores=zones.map((name,i)=>{
      const axis={...target,rot:target.rot+90*i};
      const w=i%2?height:width,h=i%2?width:height;
      let total=0;
      for(const part of parts(attacker)){
        let poly=corners(part).map(pt=>local(axis,pt));
        poly=clip(poly,p=>-p.y-h/2);
        for(const sign of [-1,1])poly=clip(poly,p=>w/2-h/2-p.y+sign*p.x);
        total+=area(poly);
      }
      return {i,name,area:total};
    }).sort((a,b)=>Math.abs(a.area-b.area)<epsilon?a.i-b.i:b.area-a.area);
    return {...scores[0],tie:Math.abs(scores[0].area-scores[1].area)<epsilon? scores[1].name:null};
  }
  function pointDistance(pt,poly) {
    let inside=false,best=Infinity;
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y;
      const t=((pt.x-a.x)*dx+(pt.y-a.y)*dy)/(dx*dx+dy*dy||1);
      best=Math.min(best,distance(pt,mix(a,b,Math.max(0,Math.min(1,t)))));
      if((a.y>pt.y)!==(b.y>pt.y)&&pt.x<a.x+dx*(pt.y-a.y)/dy)inside=!inside;
    });
    return inside?0:best;
  }
  const irregularTerrain=p=>p.kind==="terrain"&&(p.shape==="ellipse"||p.shape==="blob"&&p.blob?.length);
  // Un trazo que roza el contorno sin entrar no corta la visual.
  function crossesContour(from,to,t){
    const len=distance(from,to);
    if(len<epsilon)return edgeDistance(from,t)<epsilon;
    const axis={...from,rot:Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI};
    const poly=contour(t).map(pt=>local(axis,pt));
    const hits=[];
    for(const [i,p] of poly.entries()){
      const q=poly[(i+1)%poly.length];
      if((p.y>epsilon)===(q.y>epsilon))continue;
      hits.push(p.x+(q.x-p.x)*(epsilon-p.y)/(q.y-p.y));
    }
    hits.sort((a,b)=>a-b);
    for(let i=1;i<hits.length;i+=2)
      if(Math.min(len,hits[i])-Math.max(0,hits[i-1])>epsilon)return true;
    return false;
  }
  // Intersección de un segmento con una caja orientada. Tocar el borde no corta la visión.
  function crosses(from,to,p,margin=-epsilon) {
    if(composite(p))return parts(p).some(s=>crosses(from,to,s,margin));
    if(p.character)return pointDistance(p,[from,to])<=1.25+margin;
    const a=local(p,from),b=local(p,to),[w,h]=p.kind?dims(p):[p.w,p.h];
    let start=0,end=1;
    for(const [k,r] of [["x",w/2+margin],["y",h/2+margin]]){
      const d=b[k]-a[k];
      if(Math.abs(d)<epsilon){if(Math.abs(a[k])>r)return false;continue}
      const u=(-r-a[k])/d,v=(r-a[k])/d;
      start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
      if(start>end)return false;
    }
    return !irregularTerrain(p)||crossesContour(from,to,p);
  }
  // Las cuatro normales de los rectángulos distinguen un borde común de un solapamiento.
  function overlap(a,b) {
    if(composite(a)||composite(b))return parts(a).some(p=>parts(b).some(q=>overlap(p,q)));
    function separated(p,q) {
      const points=corners(q).map(pt=>local(p,pt));
      const [w,h]=p.kind?dims(p):[p.w,p.h];
      return [-1,1].some(sign=>points.every(pt=>sign*pt.x>=w/2-epsilon)||
        points.every(pt=>sign*pt.y>=h/2-epsilon));
    }
    if(separated(a,b)||separated(b,a))return false;
    if(!irregularTerrain(a)&&!irregularTerrain(b))return true;
    const t=irregularTerrain(a)?a:b,r=t===a?b:a;
    if(irregularTerrain(r))return contour(r).some((pt,i,poly)=>crossesContour(pt,poly[(i+1)%poly.length],t))||edgeDistance(t,r)<epsilon;
    const [w,h]=r.kind?dims(r):[r.w,r.h];
    let poly=contour(t).map(pt=>local(r,pt));
    for(const sign of [-1,1]){
      poly=clip(poly,p=>w/2-sign*p.x);
      poly=clip(poly,p=>h/2-sign*p.y);
    }
    return area(poly)>epsilon;
  }
  function separation(a,b) {
    if(composite(a)||composite(b))return Math.min(...parts(a).flatMap(p=>parts(b).map(q=>separation(p,q))));
    const A=corners(a),B=corners(b);
    if(A.some((pt,i)=>crosses(pt,A[(i+1)%4],b)))return 0;
    return Math.min(...A.map(pt=>pointDistance(pt,B)),...B.map(pt=>pointDistance(pt,A)));
  }
  // Las zonas densas permiten ver hasta 2 cm dentro de su contorno.
  function blocksSight(from,to,p){
    if(p.kind!=="terrain"||ruleFor(p).sight!=="dense")return crosses(from,to,p,p.kind==="unit"?epsilon:-epsilon);
    const inside=v=>edgeDistance(v,p)<epsilon;
    const start=inside(from),end=inside(to);
    if(start&&end)return distance(from,to)>2+epsilon;
    if(start||end){
      const a=start?from:to,b=start?to:from,len=distance(a,b);
      return len>2+epsilon&&inside(mix(a,b,(2+epsilon)/len));
    }
    return crosses(from,to,p);
  }
  function sight(a,b,omni,obstacles) {
    const A=corners(a),B=corners(b);
    const origins=omni?A:[A[0],A[1]];
    const ends=B.flatMap((pt,i)=>[pt,mix(pt,B[(i+1)%4],.5)]);
    for(let i=0;i<origins.length;i++){
      const pt=origins[i],next=origins[(i+1)%origins.length];
      for(const offset of [.5,0,.25,.75]){
        const from=mix(pt,next,offset);
        for(const to of ends){
          if(!omni && local(a,to).y>-a.h/2+epsilon)continue;
          if(crosses(from,to,a))continue;
          // Una visual tangente a otra unidad se deja para revisión manual.
          if(!obstacles.some(o=>blocksSight(from,to,o)))return {from,to};
        }
      }
    }
    return null;
  }
  // Solo el disparo exige una franja recta de 1 cm. La visión de carga sigue siendo puntual.
  function shootingSight(a,b,omni,obstacles){
    const edges=corners(a),target=corners(b);
    const ends=target.flatMap((p,i)=>[mix(p,target[(i+1)%4],.5),p]);
    const d=distance(a,b)+Math.hypot(a.w,a.h)+Math.hypot(b.w,b.h);
    const near=obstacles.filter(o=>edgeDistance(a,o)<=d);
    for(let i=0;i<(omni?4:1);i++){
      const left=edges[i],right=edges[(i+1)%4],length=distance(left,right);
      const rot=a.rot+90*i;
      // Buscar primero por el centro y luego desplazarse hasta ambos extremos útiles.
      const offsets=[.5,.5/length,1-.5/length,.25,.75];
      for(const to of ends){
        if(local({...a,rot},to).y>=-(i%2?a.w:a.h)/2+epsilon)continue;
        for(const f of offsets){
          if(Math.min(f,1-f)*length<.5-epsilon)continue;
          const from=mix(left,right,f);
          if(crosses(from,to,b)||near.some(o=>blocksSight(from,to,o)))continue;
          const strip=point=>({...point,w:1,h:0,rot});
          const path={from:strip(from),to:strip(to)};
          if(near.some(o=>{
            if(!sweeps(path,o))return false;
            if(o.kind!=="terrain"||ruleFor(o).sight!=="dense")return true;
            return [-.5,.5].some(x=>blocksSight(world(path.from,x,0),world(path.to,x,0),o));
          }))continue;
          return {from,to};
        }
      }
    }
    return null;
  }
  function charge(attacker,enemy,pieces,omni=false,manual=-1,opt={}) {
    const A=stands(attacker),B=stands(enemy);
    const others=pieces.filter(p=>p!==attacker&&p!==enemy&&p.kind==="unit"&&!p.character);
    const cover=pieces.filter(screens);
    const candidates=B.map(b=>{
      const choices=A.map(a=>({a,line:sight(a,b,omni,[...others,...cover,...A.filter(x=>x!==a),...B.filter(x=>x!==b)])}));
      return {b,choices,gap:separation(attacker,b),visible:choices.some(x=>x.line)};
    });
    candidates.sort((a,b)=>Number(b.visible)-Number(a.visible)||a.gap-b.gap||distance(a.b,attacker)-distance(b.b,attacker));
    const {b,choices,gap,visible}=candidates.find(c=>c.b.i===manual)||candidates[0];
    const zone=sector(attacker,b);
    if(zone.tie&&opt.die>=1&&opt.die<=6){
      if(opt.die>3){zone.name=zone.tie;zone.i=zones.indexOf(zone.name)}
      zone.tie=null;
    }
    const edge={...b,rot:b.rot+zone.i*90};
    const depth=zone.i%2?b.w:b.h;
    const dest={...world(edge,0,-(depth+A[0].h)/2),rot:edge.rot+180,w:A[0].w,h:A[0].h};
    const finish=corners(dest);
    const moves=choices.map(({a,line})=>{
      const travel=Math.max(...corners(a).map((pt,i)=>distance(pt,finish[i])));
      return {a,line,travel};
    }).sort((a,b)=>Number(!!b.line)-Number(!!a.line)||a.travel-b.travel);
    const best=moves.find(m=>m.a.i===opt.first)||moves[0];
    const delta=local(best.a,b);
    const angle=Math.atan2(delta.x,-delta.y)*180/Math.PI;
    const blocked=others.some(p=>crosses(best.a,dest,p)||separation(dest,p)<epsilon);
    const terrain=pieces.some(p=>p.kind==="terrain"&&!ruleFor(p).low&&crosses(best.a,b,p));
    return {b,gap,visible:visible&&!!best.line,zone,dest,angle,blocked,terrain:terrain&&!best.line,
      nearest:candidates[0].gap,nearestZone:sector(attacker,candidates[0].b).i,...best};
  }
  // Proyecciones del área barrida en una traslación. En giros se estima con
  // las dos orientaciones y el eje perpendicular al desplazamiento.
  function sweeps({from,to},obstacle){
    if(composite(obstacle))return parts(obstacle).some(p=>sweeps({from,to},p));
    const a=[...corners(from),...corners(to)],b=corners(obstacle);
    const axes=[from,to,obstacle].flatMap(p=>[[Math.cos(rad(p.rot)),Math.sin(rad(p.rot))],[-Math.sin(rad(p.rot)),Math.cos(rad(p.rot))]]);
    if(distance(from,to)>epsilon)axes.push([to.y-from.y,from.x-to.x]);
    let poly;
    return axes.every(([x,y])=>{
      const project=p=>p.x*x+p.y*y;
      const A=a.map(project),B=b.map(project);
      const min=Math.min(...A),max=Math.max(...A);
      if(max<=Math.min(...B)+epsilon||Math.max(...B)<=min+epsilon)return false;
      if(irregularTerrain(obstacle)){
        poly??=contour(obstacle);
        poly=clip(clip(poly,p=>project(p)-min),p=>max-project(p));
        return area(poly)>epsilon;
      }
      return true;
    });
  }
  function obstacles(board,attacker,enemy){
    return board.pieces.filter(p=>p!==attacker&&p!==enemy&&
      (p.kind==="terrain"||p.kind==="unit"&&!p.character));
  }
  // Terreno por tipo de tropa según Warmaster Revolution (Movimiento · Terreno).
  // Colinas, caminos, puentes y poblaciones (torres, molinos, tiendas) admiten a todos.
  // Bosques (también muertos), ruinas, huertos, viñedos, pantanos, cementerios y cráteres, solo a la infantería. Dunas, trigales, ríos vadeables, muros, setos y empalizadas,
  // a infantería, caballería y monstruos. Un río infranqueable equivale a un río profundo.
  // Edificios aislados, lagos, barrancos, monolitos, rocas y Otro no se cruzan; se revisan a mano si los jugadores acuerdan otra cosa.
  function crossable(t,unit){
    if(t.impassable)return false;
    const enter=ruleFor(t).enter;
    if(enter==="all")return true;
    if(enter==="infantry")return unit.tipo==="Infantería";
    if(enter==="ford")return ["Infantería","Caballería","Monstruo"].includes(unit.tipo);
    return false;
  }
  // Con pace, una peana cuya recta choca puede entrar en un hueco estrecho con un rodeo:
  // primero se coloca detrás de su puesto final y después avanza recta. Sustituye ese
  // trayecto en paths por {from,via,to,cm}. Sin pace, solo se admiten rectas.
  function pathObstacle(board,unit,enemy,path){
    if(unit.pace===100||path.via)return null;
    return obstacles(board,unit,enemy).find(p=>(p.kind!=="terrain"||!crossable(p,unit))&&
      sweeps(path,p)&&!bridged(board,path,p));
  }
  function routeIssue(board,end,paths,others,flying=false,pace=0){
    if(!fits(end,board,true))return "La formación saldría de la mesa";
    const blockers=others.filter(p=>p.kind!=="terrain"||(flying?
      ruleFor(p).flyOver===false||!crossable(p,{tipo:"Infantería"}):!crossable(p,end)));
    const message=p=>p.kind==="terrain"?"Revisa el terreno en la trayectoria":"Otra unidad interfiere con la formación";
    for(const p of blockers)if(overlap(end,p)&&!stands(end).every(s=>bridged(board,{from:s,to:s},p)))return message(p);
    if(flying)return "";
    for(const [i,path] of paths.entries()){
      const hit=blockers.find(p=>sweeps(path,p)&&!bridged(board,path,p));
      if(!hit)continue;
      const bent=pace?detour(board,path,blockers,pace):null;
      if(!bent)return message(hit);
      paths[i]=bent;
    }
    return "";
  }
  const ROUTE=["Revisa el terreno en la trayectoria","Otra unidad interfiere con la formación"];
  const leg=(a,b)=>{const B=corners(b);return Math.max(...corners(a).map((pt,j)=>distance(pt,B[j])))};
  function detour(board,{from,to},all,pace){
    let best=null;
    // Solo los obstáculos al alcance de algún punto del rodeo.
    const reach=pace+Math.max(from.w,from.h);
    const blockers=all.filter(p=>Math.min(distance(p,from),distance(p,to))<=reach+Math.max(...dims(p)));
    for(let d=1;d<=pace;d+=1){
      const via={...to,...world(to,0,d),rot:to.rot};
      const cm=leg(from,via)+leg(via,to);
      if(cm>pace+epsilon)break;
      if(!fits({...via,kind:"terrain",shape:"rect",w:via.w,h:via.h},board,true))continue;
      if(blockers.some(p=>overlap(via,p)||sweeps({from,to:via},p)||sweeps({from:via,to},p)))continue;
      if(!best||cm<best.cm-epsilon)best={from,via,to,cm};
    }
    return best;
  }
  // Cuánto frente, incluidas las esquinas, toca realmente el borde rival.
  function frontage(line,target){
    const [w,h]=dims(line);
    let total=0;
    for(const part of parts(target)){
      const edge=corners(part).map(p=>local(line,p)).filter(pt=>Math.abs(pt.y+h/2)<epsilon);
      if(!edge.length)continue;
      const xs=edge.map(p=>p.x);
      const left=Math.max(-w/2,Math.min(...xs)),right=Math.min(w/2,Math.max(...xs));
      if(right>=left-epsilon)total+=Math.max(0,right-left)+.0001;
    }
    return total;
  }
  // Carga envolvente (Movimiento): las peanas que no tocan al enemigo tras la línea de batalla
  // giran alrededor de su esquina y apoyan su frente en el lado contiguo, empezando por la esquina
  // de la carga. Devuelve la unidad con formación envolvente o un motivo si no se puede.
  function envelop(board,unit){
    const own=stands(unit),others=board.pieces.filter(p=>p.kind==="unit"&&p!==unit);
    const enemyStands=others.filter(p=>p.side&&p.side!=="n"&&!allied(p.side,unit.side)&&!p.character).flatMap(p=>stands(p).map(s=>({...s,unit:p})));
    const touching=s=>enemyStands.filter(e=>separation(s,e)<epsilon);
    const contact=own.filter(s=>touching(s).length);
    if(!contact.length)return {reason:"La unidad no está en contacto con el enemigo"};
    const loose=own.filter(s=>!touching(s).length);
    if(!loose.length)return {reason:"Todas las peanas ya tocan al enemigo"};
    // Enemigo con más contactos y su caja en sus propios ejes (frente hacia -y).
    const counts=new Map();
    for(const s of contact)for(const e of touching(s))counts.set(e.unit,(counts.get(e.unit)||0)+1);
    const enemy=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
    const box=stands(enemy).flatMap(s=>corners(s)).map(pt=>local(enemy,pt));
    const minX=Math.min(...box.map(q=>q.x)),maxX=Math.max(...box.map(q=>q.x));
    const minY=Math.min(...box.map(q=>q.y)),maxY=Math.max(...box.map(q=>q.y));
    // Lado tocado: el de la peana apoyada contra él con solape a lo largo del borde.
    const sideOf=s=>{
      const c=corners(s).map(pt=>local(enemy,pt)),xs=c.map(q=>q.x),ys=c.map(q=>q.y);
      const along=(lo,hi,a,b)=>Math.min(hi,b)-Math.max(lo,a)>epsilon;
      if(Math.max(...ys)<=minY+epsilon&&along(Math.min(...xs),Math.max(...xs),minX,maxX))return "front";
      if(Math.min(...ys)>=maxY-epsilon&&along(Math.min(...xs),Math.max(...xs),minX,maxX))return "rear";
      if(Math.max(...xs)<=minX+epsilon&&along(Math.min(...ys),Math.max(...ys),minY,maxY))return "left";
      if(Math.min(...xs)>=maxX-epsilon&&along(Math.min(...ys),Math.max(...ys),minY,maxY))return "right";
      return null;
    };
    const sides=new Set(contact.filter(s=>touching(s).some(e=>e.unit===enemy)).map(sideOf).filter(Boolean));
    if(sides.has("front"))return {reason:"Solo se envuelve tras cargar por el flanco o la retaguardia"};
    if(!sides.size)return {reason:"Contacto por una esquina"};
    const hit=sides.has("left")?"left":sides.has("right")?"right":"rear";
    const flank=hit!=="rear";
    const blockers=board.pieces.filter(p=>p!==unit&&p!==enemy&&(p.kind==="unit"&&!p.character||
      p.kind==="terrain"&&(p.impassable||!crossable(p,unit))));
    const placed=new Map(),used={};
    const sorted=[...loose].sort((a,b)=>Math.min(...contact.map(c=>distance(a,c)))-Math.min(...contact.map(c=>distance(b,c))));
    for(const s of sorted){
      const l=local(enemy,s),sw=s.w,sh=s.h;
      let edge,x,y,r;
      if(flank){
        edge=l.y<(minY+maxY)/2?"front":"rear";
        const k=used[edge]??0,fromLeft=hit==="left";
        x=fromLeft?minX+sw/2+k*sw:maxX-sw/2-k*sw;
        if(x-sw/2<minX-epsilon||x+sw/2>maxX+epsilon)continue;
        y=edge==="front"?minY-sh/2:maxY+sh/2;r=edge==="front"?180:0;
      }else{
        edge=l.x<(minX+maxX)/2?"left":"right";
        const k=used[edge]??0;
        y=maxY-sw/2-k*sw;
        if(y-sw/2<minY-epsilon||y+sw/2>maxY+epsilon)continue;
        x=edge==="left"?minX-sh/2:maxX+sh/2;r=edge==="left"?90:-90;
      }
      const stand={...world(enemy,x,y),rot:enemy.rot+r,w:sw,h:sh};
      // Ni otras piezas ni terreno que no pueda pisar, dentro de la mesa y sin pisar sus propias peanas.
      const mine=own.filter(q=>q!==s&&!placed.has(q.i));
      if(!fits(stand,board,true)||blockers.some(p=>overlap(stand,p))||
        [...placed.values(),...mine].some(q=>overlap(stand,q)))continue;
      placed.set(s.i,stand);used[edge]=(used[edge]??0)+1;
    }
    if(!placed.size)return {reason:"No hay espacio para envolver"};
    // Se recentra la unidad en la caja real de sus peanas para que dims y constrain no la desplacen.
    const final=own.map(s=>placed.get(s.i)||s);
    const pts=final.flatMap(q=>corners(q)).map(pt=>local(unit,pt));
    const cx=(Math.min(...pts.map(q=>q.x))+Math.max(...pts.map(q=>q.x)))/2,cy=(Math.min(...pts.map(q=>q.y))+Math.max(...pts.map(q=>q.y)))/2;
    const centre={...unit,...world(unit,cx,cy)};
    const poses=final.map(q=>{
      const l=local(centre,q);
      const n=v=>+v.toFixed(4)+0;
      return {x:n(l.x),y:n(l.y),r:n((((q.rot-unit.rot)%360)+540)%360-180)};
    });
    return {unit:{...centre,formation:"posed",poses},moved:placed.size,
      travel:Math.max(...[...placed].map(([i,q])=>Math.max(...corners(own[i]).map((pt,j)=>distance(pt,corners(q)[j])))))};
  }
  function canContact(attacker,target){
    if(!target.fortified||!["Infantería","Artillería"].includes(target.tipo))return true;
    return attacker.tipo==="Infantería"||attacker.pace===100||attacker.tipo==="Monstruo"&&
      (/(^|\/)\w*[-]?giant$/.test(attacker.artId||"")||/^(?:(?:bone|storm|slave) giant|giant|gigante(?: de hueso[s]?| esclavo| de (?:las )?tormentas?)?)$/i.test(attacker.stats?.en||attacker.label));
  }
  function chargePlan(board,attacker,enemy,pace,manual=-1,opt={}){
    // Para cargar hace falta visión frontal incluso si la unidad ve en 360°.
    const result=charge(attacker,enemy,board.pieces,false,manual,opt);
    const {a,dest,zone,visible,gap,terrain}=result;
    const others=obstacles(board,attacker,enemy);
    const flying=attacker.pace===100&&!opt.ground;
    let reason="";
    if(gap>pace+epsilon)reason="Fuera de alcance";
    else if(!visible)reason=terrain?"Revisa la visión y el terreno":"Sin visión frontal detectada";
    else if(!canContact(attacker,enemy))reason="Solo infantería, voladores o gigantes pueden contactar con fortificados.";
    else if(gap>result.nearest+epsilon&&!(opt.blocked&&zone.i===result.nearestZone))reason="Elige la peana visible más cercana";
    else if(zone.tie)reason="Empate de zonas · decide con 1D6";
    else if(separation(attacker,enemy)<epsilon)reason="Las unidades ya están en contacto";
    else if(terrain)reason="Revisa el terreno en la visual";
    // Probar cada posición de la primera peana en la línea de batalla.
    // Repartir el resto en el mismo orden lateral para evitar cruces.
    const start=stands(attacker);
    const rest=start.filter(p=>p.i!==a.i).sort((p,q)=>local(dest,p).x-local(dest,q).x);
    const offsets=[0];
    if(opt.slide){
      const length=zone.i%2?result.b.h:result.b.w;
      // Buscar el menor desplazamiento en pasos de 1 mm, conservando al menos 1 cm.
      for(let i=1;i<=10*((dest.w+length)/2-1);i++)offsets.push(i/10,-i/10);
    }
    if(opt.pinned){
      const corner=(dest.w+(zone.i%2?result.b.h:result.b.w))/2;
      offsets.push(corner,-corner);
    }
    const rows=[{formation:"line"}];
    if(opt.stagger&&start.length>=2){
      const n=start.length;
      for(let width=1;width<n;width++){
        const cells=start.map((_,i)=>i%width+4*Math.floor(i/width));
        rows.push({formation:"custom",layout:cells});
        if(n%width)rows.push({formation:"custom",layout:cells.map(i=>i+width-1-2*(i%4))});
      }
    }
    const options=offsets.flatMap(offset=>rows.flatMap(row=>start.map((_,slot)=>{
      const relative=stands({...attacker,...row,x:0,y:0,rot:0})[slot];
      const pose={...world(dest,offset-relative.x,-relative.y),rot:dest.rot%360,...row};
      const end={...attacker,...pose};
      const order=[...rest];order.splice(slot,0,a);
      const paths=stands(end).map((to,i)=>{
        const from=order[i],finish=corners(to);
        return {from,to,cm:Math.max(...corners(from).map((pt,j)=>distance(pt,finish[j])))};
      });
      const longest=Math.max(...paths.map(p=>p.cm));
      const issue=reason||(longest>pace+epsilon?"Formación fuera de alcance":
        overlap(end,enemy)?"Revisa el espacio de contacto":routeIssue(board,end,paths,others,flying));
      const contact=p=>stands(end).reduce((sum,s)=>sum+frontage({...s,kind:"terrain",shape:"rect"},p),0);
      const bent=paths.filter(p=>p.via).length;
      const target=contact(enemy);
      const extra=others.reduce((sum,p)=>sum+(p.kind==="unit"&&allied(p.side,enemy.side)?contact(p):0),0);
      return {pose,paths,longest:Math.max(...paths.map(p=>p.cm)),reason:issue,target,extra,offset,bent,end,route:issue&&!reason&&ROUTE.includes(issue)};
    })));
    // Rodeos: solo si ninguna colocación en recta es válida, y para las mejores candidatas.
    if(!flying&&options.every(o=>o.reason)){
      const ranked=options.filter(o=>o.route).sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset)||b.target-a.target).slice(0,8);
      for(const o of ranked){
        const paths=o.paths.map(p=>({...p}));
        if(routeIssue(board,o.end,paths,others,false,pace))continue;
        Object.assign(o,{paths,reason:"",bent:paths.filter(p=>p.via).length,longest:Math.max(...paths.map(p=>p.cm))});
      }
    }
    options.sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||Math.abs(a.offset)-Math.abs(b.offset)||b.target-a.target||b.extra-a.extra||Number(a.pose.formation==="custom")-Number(b.pose.formation==="custom")||a.bent-b.bent||a.longest-b.longest);
    const chosen=options[0],end={...attacker,...chosen.pose};
    const contacts=board.pieces.filter(t=>t.kind==="unit"&&!t.character&&allied(t.side,enemy.side)&&separation(end,t)<epsilon);
    if(!chosen.reason&&contacts.some(t=>!canContact(attacker,t)))chosen.reason="Solo infantería, voladores o gigantes pueden contactar con fortificados.";
    return {...result,...chosen,contacts,dest:{...dest,...world(dest,chosen.offset,0)}};
  }
  // Solo descartar un enemigo si se puede demostrar que ni una peana de cada
  // bando alcanzaría al contrario rodeando el obstáculo en un paso completo.
  function separatedByBarrier(board,a,b){
    if(a.pace===100||b.pace===100)return false;
    const full=p=>p.pace||({Caballería:30,Carro:30,Artillería:10}[p.tipo]||20);
    const pace=Math.max(full(a),full(b));
    for(const t of board.pieces){
      if(t.kind!=="terrain"||crossable(t,a)||crossable(t,b))continue;
      if(terrainAs(t)==="Río"&&board.pieces.some(q=>crossing(q)&&overlap(q,t)))continue;
      for(const rect of parts(t)){
        if(!crosses(a,b,rect)||rect.shape==="blob"||rect.shape==="ellipse")continue;
        // Cota inferior por cada extremo de la barrera, en sus dos ejes locales.
        const bounds=p=>{
          const pts=stands(p).flatMap(corners).map(v=>local(rect,v));
          const span=k=>[Math.min(...pts.map(v=>v[k])),Math.max(...pts.map(v=>v[k]))];
          return {x:span("x"),y:span("y")};
        };
        const A=bounds(a),B=bounds(b);
        for(const [u,v,w,h] of [["x","y",rect.w,rect.h],["y","x",rect.h,rect.w]]){
          const [low,high]=A[v][0]<B[v][0]?[A,B]:[B,A];
          if(low[v][1]>-h/2+epsilon||high[v][0]<h/2-epsilon)continue;
          const side=(box,sign)=>Math.max(0,w/2-sign*box[u][sign>0?1:0]);
          if([-1,1].every(sign=>Math.hypot(side(low,sign),-h/2-low[v][1])+h+
              Math.hypot(side(high,sign),high[v][0]-h/2)>pace+epsilon))return true;
        }
      }
    }
    return false;
  }
  function initiativeTargets(board,unit,omni=false,ignoreFortified=false,barrier=false){
    let closest=Infinity,targets=[];
    for(const p of board.pieces){
      if(p.kind!=="unit"||p.character||p.side==="n"||allied(p.side,unit.side))continue;
      if(ignoreFortified&&p.fortified&&["Infantería","Artillería"].includes(p.tipo))continue;
      if(barrier&&separatedByBarrier(board,unit,p))continue;
      const gap=separation(unit,p);
      if(gap>20+epsilon||gap>closest+epsilon||!charge(unit,p,board.pieces,omni).visible)continue;
      if(gap<closest-epsilon)targets=[];
      closest=gap;targets.push(p);
    }
    return targets;
  }
  // Dirección desde los puntos más próximos de las peanas, sin usar sus centros.
  function evadePairs(unit,enemy){
    let best=Infinity;
    const pairs=[];
    for(const a of stands(unit))for(const b of stands(enemy)){
      const gap=separation(a,b);
      if(gap>best+epsilon)continue;
      if(gap<best-epsilon)pairs.length=0;
      best=gap;
      pairs.push({a,b,gap});
    }
    return pairs;
  }
  function away(a,b){
    let best=Infinity,vector;
    function project(a,b,sign){
      const poly=corners(b);
      for(const pt of corners(a))poly.forEach((start,i)=>{
        const end=poly[(i+1)%4],x=end.x-start.x,y=end.y-start.y;
        const t=Math.max(0,Math.min(1,((pt.x-start.x)*x+(pt.y-start.y)*y)/(x*x+y*y)));
        const near=mix(start,end,t),d=distance(pt,near);
        if(d<best-epsilon&&d>epsilon){
          best=d;vector={x:sign*(pt.x-near.x)/d,y:sign*(pt.y-near.y)/d};
        }
      });
    }
    project(a,b,1);project(b,a,-1);
    return vector;
  }
  // Trasladar la formación sin girarla hacia el personaje desde el borde más cercano.
  function homePlan(board,p,leader,limit){
    let best;
    for(const stand of stands(p)){
      const v=local(stand,leader),clamp=(n,r)=>Math.max(-r,Math.min(n,r));
      const from=world(stand,clamp(v.x,stand.w/2),clamp(v.y,stand.h/2));
      const d=distance(from,leader);
      if(!best||d<best.d)best={from,d};
    }
    const length=Math.min(limit,best.d-1.25);
    const others=board.pieces.filter(q=>q!==p&&(q.kind==="terrain"||q.kind==="unit"&&!q.character));
    const foes=others.filter(q=>q.kind==="unit"&&q.side!=="n"&&!allied(q.side,p.side));
    // Probar contacto exacto primero y, si está obstruido, acortar en milímetros.
    for(let i=0;length-i/10>epsilon;i++){
      const cm=length-i/10,delta=cm/best.d;
      const end={...p,x:p.x+(leader.x-best.from.x)*delta,y:p.y+(leader.y-best.from.y)*delta};
      if(end.x<0||end.y<0||end.x>board.w||end.y>board.h)continue;
      if(routeIssue(board,end,[],others,true)||foes.some(q=>separation(q,end)<epsilon)||descentIssue(board,end))continue;
      return {pose:{x:end.x,y:end.y,rot:end.rot},cm,limit,short:i>0,gap:Math.max(0,edgeDistance(leader,end)-1.25)};
    }
    return {reason:"No se encuentra un aterrizaje libre. Usa Mover."};
  }
  function descentIssue(board,p){
    return !!board.variants?.descent&&board.turn?.phase===0&&p.kind==="unit"&&p.pace===100&&
      board.pieces.some(q=>q.kind==="unit"&&!q.character&&q.side!=="n"&&!allied(q.side,p.side)&&separation(q,p)<=1+epsilon);
  }
  function evadePlan(board,unit,enemy,cm,burst=false,heading=null,options={}){
    const pairs=evadePairs(unit,enemy);
    const {a,b}=pairs.find(({a,b})=>a.i+"-"+b.i===options.pair)||pairs[0];
    const v=Number.isFinite(heading)?{x:Math.sin(rad(heading)),y:-Math.cos(rad(heading))}:away(a,b);
    // El ancla recorre la recta completa. El giro y la reforma desplazan el centro.
    const pose={x:unit.x+v.x*cm,y:unit.y+v.y*cm,rot:unit.rot};
    if(Number.isFinite(options.turn)&&options.turn)pose.rot=((unit.rot+options.turn)%360+360)%360;
    if(number(unit)>1&&["line","column"].includes(options.formation))
      Object.assign(pose,{formation:options.formation,layout:undefined,poses:undefined});
    const anchor=stands({...unit,...pose})[a.i];
    pose.x+=a.x+v.x*cm-anchor.x;pose.y+=a.y+v.y*cm-anchor.y;
    const end={...unit,...pose},paths=travel(unit,end);
    const longest=Math.max(...paths.map(p=>p.cm));
    const others=obstacles(board,unit,enemy);
    const through=burst?others.filter(p=>p.kind==="unit"&&allied(p.side,unit.side)&&p.status!=="En combate"&&
      !board.pieces.some(q=>q.kind==="unit"&&!q.character&&allied(q.side,enemy.side)&&separation(q,p)<epsilon)&&
      !overlap(end,p)&&paths.some(path=>sweeps(path,p))):[];
    let reason=routeIssue(board,end,paths,[enemy,...others].filter(p=>!through.includes(p)));
    const troops=[enemy,...others].filter(p=>p.kind==="unit");
    if(!reason&&troops.some(p=>separation(end,p)<5-epsilon&&
      (allied(p.side,enemy.side)||p.status==="En combate"||troops.some(q=>allied(q.side,enemy.side)&&separation(p,q)<epsilon))))
      reason="La evasión debe acabar a 5 cm o más del enemigo y de los combates";
    if(!reason&&longest>(unit.pace||20)+epsilon)reason="Una peana supera el paso completo. Reduce la distancia o el giro.";
    return {pose,paths,reason,longest,through,first:a.i,target:b.i};
  }
  return {pathObstacle,sceneryVariants,hasVariant,sections,section,evadePairs,homePlan,terrainAs,ruleFor,treatmentNames,separatedByBarrier,bridged,ground,protectedUnit,onRoad,descentIssue,standDepth,team,allied,TERRAIN,terrainRule,screens,posed,envelop,sight,shootingSight,canContact,routeIssue,blocksSight,ranks,trace,fits,fitGroup,rotateGroup,lineUp,resize,dims,world,local,stands,corners,contour,constrain,pointDistance,distance,sector,separation,overlap,crosses,charge,chargePlan,initiativeTargets,evadePlan,sweeps,
    validLayout,parts,edgeDistance,travel,stride,crossable,baseFormat};
})();
if(typeof module!=="undefined")module.exports=geometry;
