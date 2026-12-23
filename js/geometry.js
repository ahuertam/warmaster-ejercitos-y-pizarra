"use strict";

// Coordenadas SVG en cm. A 0° el frente está arriba. Los giros positivos son horarios.
const geometry = (()=>{
  const epsilon=1e-7;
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
    const narrow=["Pikemen","Pirazzo’s Lost Legion","Alcatani Fellowship","Ricco’s Republican Guard","Leopold’s Leopard Company"].includes(u.en);
    const broad=["Harpies","Daemon Flyers","Fell Bats","Tengu","Birdmen","Birdmen of Catrazza"].includes(u.en);
    return u.personal||u.tipo==="Infantería"&&!narrow||broad?"wide":"tall";
  }
  const custom=p=>p.formation==="custom"&&!p.character;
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
  function dims(p) {
    if(p.kind==="terrain")return [p.w,p.h];
    if(p.kind==="marker")return [4,4];
    if(p.kind==="ruler")return [p.length,1.6];
    if(p.character)return [2.5,2.5];
    const w=p.front||4,h=8/w,n=number(p);
    if(custom(p)){
      const {cols,rows}=grid(p.layout);
      return [cols*w,rows*h];
    }
    return p.formation==="column"?[w,h*n]:[w*n,h];
  }
  function stands(p) {
    const n=number(p),w=p.front||4,h=8/w;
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
  const composite=p=>custom(p)||route(p);
  const parts=p=>route(p)?segments(p):custom(p)?stands(p):[p];
  const edgeDistance=(pt,p)=>Math.min(...parts(p).map(part=>pointDistance(pt,contour(part))));
  function travel(before,after){
    const start=stands(before);
    return stands(after).map((end,i)=>{
      const finish=corners(end);
      return {from:start[i],to:end,cm:Math.max(...corners(start[i]).map((pt,j)=>distance(pt,finish[j])))};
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
    const scores=zones.map((name,i)=>{
      const axis={...target,rot:target.rot+90*i};
      const w=i%2?target.h:target.w,h=i%2?target.w:target.h;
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
    return true;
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
    return !separated(a,b)&&!separated(b,a);
  }
  function separation(a,b) {
    if(composite(a)||composite(b))return Math.min(...parts(a).flatMap(p=>parts(b).map(q=>separation(p,q))));
    const A=corners(a),B=corners(b);
    if(A.some((pt,i)=>crosses(pt,A[(i+1)%4],b)))return 0;
    return Math.min(...A.map(pt=>pointDistance(pt,B)),...B.map(pt=>pointDistance(pt,A)));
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
          if(!obstacles.some(o=>crosses(from,to,o,o.kind==="unit"?epsilon:-epsilon)))return {from,to};
        }
      }
    }
    return null;
  }
  function charge(attacker,enemy,pieces,omni=false,manual=-1) {
    const A=stands(attacker),B=stands(enemy);
    const others=pieces.filter(p=>p!==attacker&&p!==enemy&&p.kind==="unit"&&!p.character);
    const cover=pieces.filter(p=>p.kind==="terrain"&&["Bosque","Edificio","Colina","Casa","Granja"].includes(p.terrain));
    const candidates=B.map(b=>{
      const choices=A.map(a=>({a,line:sight(a,b,omni,[...others,...cover,...A.filter(x=>x!==a),...B.filter(x=>x!==b)])}));
      return {b,choices,gap:separation(attacker,b),visible:choices.some(x=>x.line)};
    });
    candidates.sort((a,b)=>Number(b.visible)-Number(a.visible)||a.gap-b.gap||distance(a.b,attacker)-distance(b.b,attacker));
    const {b,choices,gap,visible}=candidates.find(c=>c.b.i===manual)||candidates[0];
    const zone=sector(attacker,b);
    const edge={...b,rot:b.rot+zone.i*90};
    const depth=zone.i%2?b.w:b.h;
    const dest={...world(edge,0,-(depth+A[0].h)/2),rot:edge.rot+180,w:A[0].w,h:A[0].h};
    const finish=corners(dest);
    const moves=choices.map(({a,line})=>{
      const travel=Math.max(...corners(a).map((pt,i)=>distance(pt,finish[i])));
      return {a,line,travel};
    }).sort((a,b)=>Number(!!b.line)-Number(!!a.line)||a.travel-b.travel);
    const best=moves[0];
    const delta=local(best.a,b);
    const angle=Math.atan2(delta.x,-delta.y)*180/Math.PI;
    const blocked=others.some(p=>crosses(best.a,dest,p)||separation(dest,p)<epsilon);
    const terrain=pieces.some(p=>p.kind==="terrain"&&!["Río","Muro","Carretera","Puente"].includes(p.terrain)&&crosses(best.a,b,p));
    return {b,gap,visible,zone,dest,angle,blocked,terrain,nearest:candidates[0].gap,...best};
  }
  // Proyecciones del área barrida en una traslación. En giros se estima con
  // las dos orientaciones y el eje perpendicular al desplazamiento.
  function sweeps({from,to},obstacle){
    if(composite(obstacle))return parts(obstacle).some(p=>sweeps({from,to},p));
    const a=[...corners(from),...corners(to)],b=corners(obstacle);
    const axes=[from,to,obstacle].flatMap(p=>[[Math.cos(rad(p.rot)),Math.sin(rad(p.rot))],[-Math.sin(rad(p.rot)),Math.cos(rad(p.rot))]]);
    if(distance(from,to)>epsilon)axes.push([to.y-from.y,from.x-to.x]);
    return axes.every(([x,y])=>{
      const project=p=>p.x*x+p.y*y;
      const A=a.map(project),B=b.map(project);
      return Math.max(...A)>Math.min(...B)+epsilon&&Math.max(...B)>Math.min(...A)+epsilon;
    });
  }
  function obstacles(board,attacker,enemy){
    return board.pieces.filter(p=>p!==attacker&&p!==enemy&&
      (p.kind==="terrain"||p.kind==="unit"&&!p.character));
  }
  function routeIssue(board,end,paths,others,flying=false){
    if(!fits(end,board,true))return "La formación saldría de la mesa";
    for(const p of others){
      if(p.kind==="terrain"&&!p.impassable&&["Carretera","Puente"].includes(p.terrain))continue;
      if(flying&&p.kind==="terrain"&&!p.impassable&&p.terrain!=="Bosque")continue;
      if(overlap(end,p)||!flying&&paths.some(path=>sweeps(path,p)))
        return p.kind==="terrain"?"Revisa el terreno en la trayectoria":"Otra unidad interfiere con la formación";
    }
    return "";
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
  function chargePlan(board,attacker,enemy,pace,manual=-1){
    // Para cargar hace falta visión frontal incluso si la unidad ve en 360°.
    const result=charge(attacker,enemy,board.pieces,false,manual);
    const {a,dest,zone,visible,gap,terrain}=result;
    const others=obstacles(board,attacker,enemy);
    const flying=attacker.pace===100;
    let reason="";
    if(gap>pace+epsilon)reason="Fuera de alcance";
    else if(!visible)reason=terrain?"Revisa la visión y el terreno":"Sin visión frontal detectada";
    else if(gap>result.nearest+epsilon)reason="Elige la peana visible más cercana";
    else if(zone.tie)reason="Empate de zonas · decide con 1D6";
    else if(separation(attacker,enemy)<epsilon)reason="Las unidades ya están en contacto";
    else if(terrain)reason="Revisa el terreno en la visual";
    // Probar cada posición de la primera peana en la línea de batalla.
    // Repartir el resto en el mismo orden lateral para evitar cruces.
    const start=stands(attacker);
    const rest=start.filter(p=>p.i!==a.i).sort((p,q)=>local(dest,p).x-local(dest,q).x);
    const options=start.map((_,slot)=>{
      const pose={...world(dest,((start.length-1)/2-slot)*dest.w,0),rot:dest.rot%360,formation:"line"};
      const end={...attacker,...pose};
      const order=[...rest];order.splice(slot,0,a);
      const paths=stands(end).map((to,i)=>{
        const from=order[i],finish=corners(to);
        return {from,to,cm:Math.max(...corners(from).map((pt,j)=>distance(pt,finish[j])))};
      });
      const longest=Math.max(...paths.map(p=>p.cm));
      const issue=reason||(longest>pace+epsilon?"Formación fuera de alcance":
        overlap(end,enemy)?"Revisa el espacio de contacto":routeIssue(board,end,paths,others,flying));
      const target=frontage(end,enemy);
      const extra=others.reduce((sum,p)=>sum+(p.kind==="unit"&&p.side===enemy.side?frontage(end,p):0),0);
      return {pose,paths,longest,reason:issue,target,extra};
    });
    options.sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||b.target-a.target||b.extra-a.extra||a.longest-b.longest);
    return {...result,...options[0]};
  }
  function initiativeTargets(board,unit,omni=false,ignoreFortified=false){
    let closest=Infinity,targets=[];
    for(const p of board.pieces){
      if(p.kind!=="unit"||p.character||p.side==="n"||p.side===unit.side)continue;
      if(ignoreFortified&&p.fortified&&["Infantería","Artillería"].includes(p.tipo))continue;
      const gap=separation(unit,p);
      if(gap>20+epsilon||gap>closest+epsilon||!charge(unit,p,board.pieces,omni).visible)continue;
      if(gap<closest-epsilon)targets=[];
      closest=gap;targets.push(p);
    }
    return targets;
  }
  // Dirección desde los puntos más próximos de las peanas, sin usar sus centros.
  function away(unit,enemy){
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
    for(const a of stands(unit))for(const b of stands(enemy)){project(a,b,1);project(b,a,-1)}
    return vector;
  }
  function evadePlan(board,unit,enemy,cm){
    const v=away(unit,enemy);
    const pose={x:unit.x+v.x*cm,y:unit.y+v.y*cm,rot:unit.rot};
    const end={...unit,...pose},paths=travel(unit,end);
    const others=obstacles(board,unit,enemy);
    let reason=routeIssue(board,end,paths,others);
    const troops=[enemy,...others].filter(p=>p.kind==="unit");
    if(!reason&&troops.some(p=>separation(end,p)<5-epsilon&&
      (p.side===enemy.side||p.status==="En combate"||troops.some(q=>q.side===enemy.side&&separation(p,q)<epsilon))))
      reason="La evasión debe acabar a 5 cm o más del enemigo y de los combates";
    return {pose,paths,reason,longest:cm};
  }
  return {trace,fits,fitGroup,rotateGroup,lineUp,resize,dims,world,local,stands,corners,contour,constrain,pointDistance,distance,sector,separation,overlap,crosses,charge,chargePlan,initiativeTargets,evadePlan,sweeps,
    validLayout,parts,edgeDistance,travel,baseFormat};
})();
if(typeof module!=="undefined")module.exports=geometry;
