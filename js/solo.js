"use strict";
// Modo Solo: la máquina juega uno o varios bandos con las mismas reglas y ayudas de la pizarra.
// Sin interfaz: funciona en el navegador, en un Web Worker y en Node (partidas máquina contra máquina).
// Cada jugada deja tiradas en el historial y una explicación en board.solo.log. Los dados usan
// una semilla guardada en la partida, así que una partida se puede repetir idéntica.
const solo=(()=>{
  const G=typeof module==="undefined"?geometry:require("./geometry");
  const B=typeof module==="undefined"?battle:require("./battle");
  const A=typeof module==="undefined"?assists:require("./assist");
  const S=typeof module==="undefined"?SPELLS:require("./spells");
  const makeActions=typeof module==="undefined"?createActions:require("./actions");
  const LEVELS=["recluta","veterano","general"];
  const EPS=1e-6;
  let DATA=null;
  const data=()=>DATA||(DATA=typeof module!=="undefined"&&typeof require==="function"?require("../data/armies.json"):globalThis.WARMASTER_DATA);

  /* ---------- dados con semilla (mulberry32) ---------- */
  function seedOf(text){
    let h=2166136261;
    for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);
    return h|0;
  }
  function die(board){
    const s=board.solo;
    const a=s.state=(s.state+0x6D2B79F5)|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return 1+Math.floor(((t^t>>>14)>>>0)/4294967296*6);
  }
  const dice=(board,n)=>Array.from({length:Math.max(0,Math.min(100,n))},()=>die(board));

  /* ---------- perfiles ---------- */
  function profile(p){
    const d=data(),army=d.ejercitos.find(a=>a.slug===p.army);
    return army?.unidades.find(u=>u.nombre===p.label&&(!p.tipo||u.tipo===p.tipo))||
      army?.unidades.find(u=>u.nombre===p.label)||d.renombre.find(u=>u.nombre===p.label)||null;
  }
  const num=(v,d)=>{const n=parseInt(String(v??"").replace("+",""),10);return Number.isFinite(n)?n:d};
  const carries=(u,id)=>u.gear?.some(g=>g.magic===id);
  function stats(p){
    const u=profile(p)||p.stats||{};
    const [melee,ranged]=String(u.ataques??"3").split("/");
    return {attacks:Math.max(0,num(melee,p.character?1:3)),ranged:ranged&&!/^[–-]$/.test(ranged)?ranged:null,
      hits:Math.max(1,num(u.impactos,3)),armour:num(u.armadura,0),en:u.en||p.label,mando:num(p.mando??u.mando,0),attacksText:u.ataques};
  }
  // Probabilidad de 2D6 ≤ total sin el doble seis.
  function chance(total){
    let ok=0;
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b<=total&&a+b<12)ok++;
    return ok/36;
  }
  // Las mismas estadísticas de mesa que usa el despliegue de la lista.
  const FLIES=["Giant Eagles","Magic Carpets","Pegasus Knights","Harpies","Daemon Flyers","Greater Daemon","Birdmen","Birdmen of Catrazza","Gyrocopter","Dragon Rider","Terradons","Tengu","Valkyries","Carrion","Fell Bats","Warhawk Riders"];
  function boardProfile(prof){
    if(!prof)return {stands:3,front:4,pace:20};
    const {en,tipo,peanas}=prof;
    const shape=G.baseFormat(prof),character=shape==="round";
    const pace=character?60:FLIES.includes(en)?100:tipo==="Artillería"?10:["Carro","Caballería"].includes(tipo)?30:20;
    return {stands:peanas||3,character,mando:prof.mando,front:shape==="tall"?2:4,pace,tipo};
  }

  /* ---------- listas y despliegue ---------- */
  // Tropas de mesa de una lista. keyFn da la miniatura (opcional fuera del navegador).
  function armyUnits(rules,list,keyFn){
    const army=rules.army(list)?.slug;
    return rules.roster(list).units.map(({row,profile:prof,copy,gear})=>{
      const s=boardProfile(prof);
      if(prof?.en&&keyFn)s.artId=keyFn(army,prof);
      if(prof?.en&&!prof.renombre&&!s.character){
        if(army==="tomb-kings"||army==="vampire-counts"&&prof.en!=="Ghouls")s.reaction="undead";
        if(army==="empire"&&prof.en==="Flagellants")s.reaction="frenzy";
      }
      if(gear.some(e=>e.support))s.stands=Math.min(4,s.stands+1);
      return {label:row.nombre,points:row.puntos,initial:s.stands,...s,copy,gear,army};
    });
  }
  // Orden de despliegue de la máquina: caballería y carros a los flancos, proyectiles y
  // artillería delante en el centro, personajes detrás.
  function arrange(units,level){
    if(level==="recluta")return units;
    const fast=u=>["Caballería","Carro"].includes(u.tipo)||u.pace===100;
    const front=units.filter(u=>!u.character&&!fast(u)&&(u.tipo==="Artillería"||/\//.test(String(profile(u)?.ataques||""))));
    const foot=units.filter(u=>!u.character&&!fast(u)&&!front.includes(u)).sort((x,y)=>String(x.label).localeCompare(String(y.label)));
    const wings=units.filter(u=>!u.character&&fast(u)).sort((x,y)=>String(x.label).localeCompare(String(y.label)));
    const chars=units.filter(u=>u.character);
    const left=wings.filter((_,i)=>i%2===0),right=wings.filter((_,i)=>i%2===1);
    return [...left,...front,...right,...foot,...chars];
  }
  // Coloca las tropas en la franja del equipo (la mitad si juega su aliado). Devuelve las piezas.
  // Con tight, las tropas forman líneas en contacto (para brigadas) y los personajes van detrás.
  function place(board,units,side,{make=o=>({kind:"unit",status:"",hits:0,formation:"line",...o}),id=i=>side+"-"+i,lengthwise=false,tight=false}={}){
    const seats=B.players.slice(0,board.players||2);
    const team=B.team(side),paired=seats.filter(s=>B.team(s)===team).length>1;
    const span=lengthwise?board.h:board.w,depth=lengthwise?board.w:board.h;
    const width=paired?span*(board.alliedLayout==="corners"?0.38:0.5):span,from=team===side?0:span-width;
    const put=(u,i,x,dy)=>{
      if(lengthwise){
        const inset=Math.max(0,depth/2-50)*(team==="a"?1:0)+dy;
        return make({...u,id:id(i),side,x:team==="a"?inset:depth-inset,y:x,rot:team==="a"?90:-90});
      }
      return make({...u,id:id(i),side,x,rot:team==="a"?0:180,y:team==="a"?board.h-dy:dy});
    };
    if(tight){
      const troops=units.filter(u=>!u.character),chars=units.filter(u=>u.character);
      const wide=u=>(u.stands||3)*(u.front||4),deep=u=>(u.front||4)===2?4:2;
      const rows=[[]];let used=0;
      for(const u of troops){
        if(used+wide(u)>width-2&&rows.at(-1).length){rows.push([]);used=0}
        rows.at(-1).push(u);used+=wide(u);
      }
      // La primera fila es la de delante: se colocan desde el fondo hacia el centro.
      const depths=rows.map(row=>Math.max(...row.map(deep)));
      let dy=8+depths.reduce((s,d)=>s+d+3,0)-3,out=[],i=0;
      if(dy>depth/2-4)return null;
      for(const [k,row] of rows.entries()){
        const total=row.reduce((s,u)=>s+wide(u),0);
        let x=from+(width-total)/2;
        dy-=depths[k];
        for(const u of row){out.push(put(u,i++,x+wide(u)/2,dy+depths[k]/2));x+=wide(u)}
        dy-=3;
      }
      chars.forEach((u,k)=>out.push(put(u,i++,from+width/2+(k-(chars.length-1)/2)*8,Math.max(2,dy-1))));
      // Los personajes van detrás (más cerca del borde propio): se refleja su fondo.
      for(const p of out.slice(troops.length)){
        if(lengthwise)p.x=team==="a"?3:depth-3;else p.y=team==="a"?board.h-3:3;
      }
      return out;
    }
    const spacing=Math.max(14,...units.map(u=>(u.stands||3)*(u.front||4)+1));
    const columns=Math.floor(width/spacing),rows=Math.ceil(units.length/Math.max(1,columns));
    if(!columns||rows*4>depth/2)return null;
    const step=Math.min(7,Math.max(4,30/rows));
    return units.map((u,i)=>{
      const row=Math.floor(i/columns),used=Math.min(columns,units.length-row*columns);
      const x=from+width/2+(i%columns-(used-1)/2)*width/columns,dy=Math.min(8,depth/2-rows*step+step/2)+row*step;
      return put(u,i,x,dy);
    });
  }
  // Aparta del terreno que no pueden pisar y de otras tropas a las piezas recién colocadas,
  // moviéndolas a lo largo de su franja.
  function settle(board,pieces){
    const clash=(p,placed)=>board.pieces.some(t=>t.kind==="terrain"&&!G.crossable(t,p)&&G.overlap(p,t))||
      placed.some(q=>q!==p&&q.kind==="unit"&&G.overlap(p,q));
    const done=[];
    for(const p of pieces){
      if(clash(p,[...board.pieces.filter(q=>q.kind==="unit"),...done])){
        const x=p.x,y=p.y;
        found:for(let d=2;d<=90;d+=2)for(const [dx,dy] of [[d,0],[-d,0],[0,d/3],[0,-d/3]]){
          Object.assign(p,{x:x+dx,y:y+dy});
          if(G.fits(p,board,true)&&!clash(p,[...board.pieces.filter(q=>q.kind==="unit"),...done]))break found;
          Object.assign(p,{x,y});
        }
      }
      done.push(p);
    }
    return pieces;
  }
  // Tras ajustar el terreno y apartar reservas, agrupar vecinos de función y paso similares.
  function deployBrigades(board){
    let count=0;
    for(const seat of board.solo.cpu){
      const free=new Set(board.pieces.filter(p=>p.side===seat&&B.eligible(p)&&!p.brigade&&!p.infiltrating&&!engaged(board,p)));
      for(const first of free){
        const row=[first];
        free.delete(first);
        for(let i=0;i<row.length;i++){
          for(const q of free){
            if(q.tipo!==first.tipo||q.pace!==first.pace||Math.abs(norm(q.rot-first.rot))>1||
              !!stats(q).ranged!==!!stats(first).ranged||!B.inContact(G,[row[i],q]))continue;
            row.push(q);free.delete(q);
          }
        }
        // Cinco contiguas se reparten en 3 + 2, sin dejar una suelta.
        while(row.length>1){
          const group=row.splice(0,row.length===5?3:4);
          while(group.length>1&&!B.inContact(G,group))row.unshift(group.pop());
          if(group.length>1)B.group(board,group,"deploy-"+seat+"-"+(++count));
        }
      }
    }
    return count;
  }
  // Lista automática por ejército y puntos: mínimos, un general y tropas al azar con semilla
  // dentro de los máximos. Sirve también fuera del modo Solo.
  function generateList(rules,armyName,points,seed=1){
    const list={id:null,nombre:"",ejercito:armyName,objetivo:points,unidades:[],propias:[],equipment:[]};
    const state={solo:{state:seed|0}};
    const add=(u,n=1)=>{
      const row=list.unidades.find(r=>r.nombre===u.nombre&&r.tipo===u.tipo);
      if(row)row.cantidad+=n;else list.unidades.push({nombre:u.nombre,tipo:u.tipo,puntos:u.puntos,cantidad:n});
    };
    for(const m of rules.review(list).missing)add(m.unit,m.amount);
    const catalog=rules.catalog(list).filter(u=>rules.group(u)!=="Mejoras"&&!u.renombre&&u.puntos>0);
    if(!list.unidades.some(r=>r.tipo==="General")){
      const general=catalog.find(u=>u.tipo==="General");
      if(general)add(general);
    }
    const qty=u=>list.unidades.find(r=>r.nombre===u.nombre&&r.tipo===u.tipo)?.cantidad||0;
    for(let guard=0;guard<400;guard++){
      const left=points-rules.total(list);
      const options=catalog.filter(u=>{
        if(u.puntos>left||u.tipo==="General")return false;
        const [,max]=rules.limits(u,points);
        return !max||qty(u)<max;
      });
      if(!options.length)break;
      // Más peso a las tropas que a personajes y máquinas.
      const weight=u=>u.tipo==="Infantería"?5:["Caballería","Carro"].includes(u.tipo)?4:u.tipo==="Héroe"||u.tipo==="Hechicero"?1:2;
      const total=options.reduce((s,u)=>s+weight(u),0);
      let pick=(die(state)*6+die(state)-7)/36*total;
      const u=options.find(o=>(pick-=weight(o))<0)||options[0];
      add(u);
    }
    return list;
  }

  /* ---------- consultas de mesa ---------- */
  const units=(board,seat)=>board.pieces.filter(p=>p.kind==="unit"&&p.side===seat);
  const enemies=(board,side)=>board.pieces.filter(p=>p.kind==="unit"&&p.side!=="n"&&!G.allied(p.side,side));
  const touching=(a,b)=>G.separation(a,b)<1e-3;
  const foes=(board,u)=>enemies(board,u.side).filter(e=>!e.character&&touching(u,e));
  const engaged=(board,u)=>foes(board,u).length>0;
  const blockers=(board,u,skip=[])=>board.pieces.filter(p=>p!==u&&!skip.includes(p)&&(p.kind==="terrain"||p.kind==="unit"&&!p.character));
  const facing=(from,to)=>Math.atan2(to.x-from.x,-(to.y-from.y))*180/Math.PI;
  const norm=r=>((r%360)+540)%360-180;
  function visible(board,a,b,omni=false){
    const others=board.pieces.filter(p=>p!==a&&p!==b&&(p.kind==="unit"&&!p.character||G.screens(p)));
    return G.stands(a).some(s=>G.stands(b).some(t=>G.sight(s,t,omni,others)));
  }
  // Coste de un movimiento: giro en el sitio más la recta de la peana que más se desplaza.
  function cost(u,end){
    const turned={...u,rot:end.rot};
    const spin=Math.abs(norm(end.rot-u.rot))<1e-6?0:Math.max(...G.stride(u,turned).map(s=>s.cm));
    return spin+Math.max(...G.travel(turned,end).map(s=>s.cm));
  }
  function legal(board,u,end,skip=[]){
    const paths=G.travel({...u,rot:end.rot},end);
    if(G.routeIssue(board,end,paths,blockers(board,u,skip),u.pace===100))return false;
    // Sin cargar, ninguna tropa acaba a menos de 1 cm del enemigo.
    return enemies(board,u.side).every(e=>e.character||G.separation(end,e)>=1-EPS);
  }
  // Mejor posición hacia un punto dentro del presupuesto, rodeando obstáculos si hace falta.
  function approach(board,u,goal,budget,stop=0){
    const dist=Math.hypot(goal.x-u.x,goal.y-u.y);
    if(dist<=stop+.5||budget<.5)return null;
    for(const bend of [0,25,-25,50,-50]){
      const a=Math.atan2(goal.y-u.y,goal.x-u.x)+bend*Math.PI/180;
      const dx=Math.cos(a),dy=Math.sin(a),rot=norm(facing(u,goal)+bend);
      for(const r of [rot,u.rot])for(let f=1;f>.05;f-=.12){
        const d=Math.min(dist-stop,budget)*f;
        const end={...u,x:u.x+dx*d,y:u.y+dy*d,rot:r};
        if(cost(u,end)>budget+EPS||!legal(board,u,end))continue;
        return end;
      }
    }
    return null;
  }
  // Una brigada se desplaza en bloque, sin girar.
  function approachGroup(board,group,goal,budget,stop=0){
    const c={x:group.reduce((s,p)=>s+p.x,0)/group.length,y:group.reduce((s,p)=>s+p.y,0)/group.length};
    const dist=Math.hypot(goal.x-c.x,goal.y-c.y);
    if(dist<=stop+.5||budget<.5)return null;
    // Hacia el objetivo, de frente (según la orientación de la brigada) o con un desvío.
    const ahead=group[0].rot*Math.PI/180;
    const angles=[Math.atan2(goal.y-c.y,goal.x-c.x),Math.atan2(-Math.cos(ahead),Math.sin(ahead))];
    for(const bend of [20,-20])angles.push(angles[0]+bend*Math.PI/180);
    for(const a of angles)for(let f=1;f>.05;f-=.12){
      const d=Math.min(dist-stop,budget)*f,vx=Math.cos(a)*d,vy=Math.sin(a)*d;
      const ends=group.map(p=>({...p,x:p.x+vx,y:p.y+vy}));
      if(ends.every(e=>legal(board,group.find(p=>p.id===e.id),e,group)))return ends;
    }
    return null;
  }
  /* ---------- registro ---------- */
  function context(board){
    const t=board.turn;
    return "R"+t.round+" · "+B.names[t.active]+" · "+B.phases[t.phase];
  }
  function pushRoll(board,roll){
    board.rolls??=[];
    board.rolls.unshift({...roll,n:Math.max((board.rolls[0]?.n||0)+1,1),cuando:"IA",context:context(board)});
    board.rolls.length=Math.min(50,board.rolls.length);
  }
  function say(board,text){
    board.solo.log??=[];
    board.solo.log.push({round:board.turn.round,side:board.turn.active,text:text.slice(0,400)});
    if(board.solo.log.length>200)board.solo.log.splice(0,board.solo.log.length-200);
  }

  /* ---------- daño, retroceso y bajas ---------- */
  function kill(board,p,by){
    if(by&&!G.allied(p.side,by))p.killedBy=by;
    B.detach(board,p);
    board.pieces=board.pieces.filter(q=>q!==p);
    p.stands=Math.max(1,p.initial||p.stands||1);p.hits=0;delete p.maneuver;delete p.spent;p.status="";
    if(["custom","single","posed"].includes(p.formation)){p.formation="line";delete p.layout;delete p.poses}
    (board.fallen??=[]).push(p);
  }
  // Impactos sin salvar: se pierden peanas por cada «impactos» completos. Devuelve si cae.
  function wound(board,p,n,by){
    if(n<=0)return false;
    const health=stats(p).hits;
    p.hits=(p.hits||0)+n;
    const before=p.stands;
    while(p.hits>=health&&p.stands>0){p.stands--;p.hits-=health}
    // Al perder peanas, una formación por peanas conserva las que quedan si siguen siendo
    // válidas y no invaden a nadie; si no, vuelve a la línea (como en la pizarra).
    if(p.stands!==before&&p.stands>0&&["custom","single","posed"].includes(p.formation)){
      const clear=q=>!board.pieces.some(o=>o!==p&&o.kind==="unit"&&!o.character&&G.overlap(q,o));
      let kept=null;
      if(p.formation==="custom"&&Array.isArray(p.layout)){
        const n=p.layout.length,drop=n-p.stands;
        const subsets=drop===1?p.layout.map((_,i)=>p.layout.filter((__,j)=>j!==i)):[p.layout.slice(0,p.stands)];
        kept=subsets.find(l=>G.validLayout(l,p.stands)&&clear({...p,layout:l}));
      }
      if(kept)p.layout=kept;
      else{
        p.formation="line";delete p.layout;delete p.poses;
        // Si la línea invade a otra tropa, se retrasa lo justo hacia su propio lado.
        const back={x:-Math.sin(p.rot*Math.PI/180),y:Math.cos(p.rot*Math.PI/180)};
        for(let d=.5;d<=6&&!clear(p);d+=.5){p.x+=back.x*.5;p.y+=back.y*.5}
      }
    }
    if(p.stands<=0){kill(board,p,by);return true}
    return false;
  }
  function saves(board,p,hits,modifier=0){
    const armour=stats(p).armour;
    if(!armour||armour+modifier>6||hits<=0)return {saved:0,rolls:[]};
    const rolls=dice(board,hits),need=armour+modifier;
    pushRoll(board,{dados:rolls,objetivo:Math.max(2,need),topic:"save"});
    return {saved:rolls.filter(d=>d>=need).length,rolls};
  }
  // Retroceso por disparo: 1D6 por impacto sin salvar (menos los ignorados por la posición).
  function driveBack(board,p,from,hits,emit){
    if(["Steam Tank","Chaos Spawn"].includes(stats(p).en))return;
    const {count}=A.driveDice(hits,p);
    if(!count||!board.pieces.includes(p))return;
    const faces=dice(board,count),full=p.pace||20;
    pushRoll(board,{dados:faces,objetivo:6});
    const r=A.driveBack(faces,full);
    if(r.rout){kill(board,p,from.side);emit(p.label+" retrocede "+r.total+" cm y se desbanda.",[p.id]);return}
    const plan=retreatPlan(board,p,from,r.total);
    if(plan.pose){B.detach(board,p);Object.assign(p,plan.pose);for(const f of plan.through)f.status="Confundida"}
    if(r.confused)p.status="Confundida";
    emit(p.label+" retrocede "+r.total+" cm"+(r.confused?" y queda confundida":"")+(plan.pose?".":" (bloqueada: colócala a mano)."),[p.id]);
  }
  // Retirada o retroceso en línea recta, alejándose del enemigo. Si no cabe recto, prueba
  // desvíos de hasta 45°. Sin hueco, devuelve blocked para que el jugador la coloque.
  function retreatPlan(board,unit,enemy,cm){
    const others=blockers(board,unit,[enemy]);
    // Recto, por el eje de la unidad, en sentido contrario al lado por el que la toca el enemigo.
    const l=G.local(unit,enemy),r=unit.rot*Math.PI/180;
    // Un frente desplazado puede tener los centros muy separados en X.
    // Priorizar el eje de contacto real sobre la dirección entre centros.
    const corners=G.stands(enemy).flatMap(G.corners).map(c=>G.local(unit,c));
    const [w,h]=G.dims(unit);
    const gapX=Math.min(...corners.map(p=>Math.sign(l.x)*p.x))-w/2;
    const gapY=Math.min(...corners.map(p=>Math.sign(l.y)*p.y))-h/2;
    const front=engaged(board,unit)&&touching(unit,enemy)?gapY>=gapX:Math.abs(l.y)>=Math.abs(l.x);
    const axis=front?{x:-Math.sin(r)*Math.sign(-l.y||1),y:Math.cos(r)*Math.sign(-l.y||1)}:
      {x:-Math.cos(r)*Math.sign(l.x||1),y:-Math.sin(r)*Math.sign(l.x||1)};
    const angle=Math.atan2(axis.y,axis.x);
    // Tras retirarse, la unidad queda separada del enemigo (como mucho 1 cm si la retirada es corta).
    const gap=Math.min(1,cm)*.98;
    // Primero sin atravesar a nadie; después atravesando tropas propias que no combaten,
    // que quedan confundidas (como en la evasión).
    const friends=others.filter(p=>p.kind==="unit"&&G.allied(p.side,unit.side)&&!engaged(board,p));
    for(const through of [false,true])for(const bend of [0,15,-15,30,-30,45,-45,60,-60]){
      const a=angle+bend*Math.PI/180;
      const end={...unit,x:unit.x+Math.cos(a)*cm,y:unit.y+Math.sin(a)*cm};
      const paths=G.travel(unit,end);
      const solid=through?others.filter(p=>!friends.includes(p)):others;
      if(G.routeIssue(board,end,paths,solid,unit.pace===100))continue;
      if(through&&friends.some(p=>G.overlap(end,p)))continue;
      if(enemies(board,unit.side).some(e=>!e.character&&G.separation(end,e)<gap))continue;
      const crossed=through?friends.filter(p=>paths.some(path=>G.sweeps(path,p))):[];
      return {pose:{x:end.x,y:end.y,rot:unit.rot},bend,through:crossed};
    }
    return {blocked:true};
  }
  /* ---------- evaluación ---------- */
  function value(p){return (p.points||40)*((p.stands||3)/(p.initial||p.stands||3))}
  // Valor de la mesa para un equipo: material vivo, bajas rivales, objetivos y presión.
  function evaluate(board,team){
    const rival=team==="a"?"b":"a";
    const mine=B.troops(board,team).filter(p=>!p.character).reduce((s,p)=>s+value(p),0);
    const theirs=B.troops(board,rival).filter(p=>!p.character).reduce((s,p)=>s+value(p),0);
    const goals=B.objectives(board,team)-B.objectives(board,rival);
    const near=B.troops(board,team).filter(p=>!p.character).reduce((s,p)=>{
      const e=enemies(board,p.side).filter(x=>!x.character);
      return s-(e.length?Math.min(...e.map(x=>G.separation(p,x))):0)*.05;
    },0);
    const broken=B.score(board,rival).withdraw?5000:0,lost=B.score(board,team).withdraw?-5000:0;
    return mine-theirs+goals+near+broken+lost;
  }
  // Misión de cada tropa: punto al que ir y distancia a la que detenerse.
  function mission(board,u,level){
    const foesList=enemies(board,u.side).filter(e=>!e.character);
    const objectives=board.pieces.filter(p=>p.kind==="marker"&&p.token==="Objetivo"&&(p.side==="n"||!G.allied(p.side,u.side)));
    if(!foesList.length&&!objectives.length)return null;
    const st=stats(u);
    const nearest=[...foesList].sort((x,y)=>G.separation(u,x)-G.separation(u,y))[0];
    if(!nearest)return {goal:objectives[0],stop:0};
    // El recluta elige entre los tres enemigos más cercanos sin más criterio.
    if(level==="recluta"){
      const pick=[...foesList].sort((x,y)=>G.separation(u,x)-G.separation(u,y)).slice(0,3);
      const target=pick[Math.abs(seedOf(u.id+board.turn.round))%pick.length];
      return {goal:target,stop:0,target};
    }
    // Proyectiles y artillería: acercarse hasta su alcance y mantener la distancia.
    if(st.ranged){
      const range=A.shooting(u.army,st.en,st.attacksText).range;
      const inRange=foesList.some(e=>G.separation(u,e)<=range-1&&visible(board,u,e,false));
      if(inRange||u.tipo==="Artillería")return {goal:nearest,stop:Math.max(2,range-4),hold:inRange,target:nearest};
      return {goal:nearest,stop:Math.max(2,range-4),target:nearest};
    }
    // Objetivos del escenario si están más cerca que el enemigo.
    const obj=objectives.sort((x,y)=>G.distance(u,x)-G.distance(u,y))[0];
    if(obj&&G.distance(u,obj)+10<G.separation(u,nearest))return {goal:obj,stop:0};
    // Caballería y carros buscan la presa más débil a su alcance; la infantería, la más cercana.
    const fast=["Caballería","Carro","Monstruo"].includes(u.tipo)||u.pace===100;
    const prey=fast?[...foesList].sort((x,y)=>value(x)/(stats(x).armour?7-stats(x).armour:7)*(1+G.separation(u,x)/40)-
      value(y)/(stats(y).armour?7-stats(y).armour:7)*(1+G.separation(u,y)/40))[0]:nearest;
    return {goal:prey,stop:0,target:prey};
  }

  /* ---------- fase de mando ---------- */
  function chargeOf(board,u,pace,level,target=null){
    const list=(target?[target]:enemies(board,u.side).filter(e=>!e.character&&G.separation(u,e)<=pace+EPS))
      .sort((x,y)=>G.separation(u,x)-G.separation(u,y));
    for(const e of list){
      let plan=G.chargePlan(board,u,e,pace,-1,{die:die(board)});
      if(plan.reason&&level!=="recluta")plan=G.chargePlan(board,u,e,pace,-1,{die:die(board),slide:true,stagger:true});
      if(!plan.reason)return {e,plan};
    }
    return null;
  }
  // Una carga es buena si las fuerzas no son claramente peores.
  function worth(u,e,level){
    if(level==="recluta")return true;
    const mine=(u.stands||3)*stats(u).attacks+(u.stands||3);
    const theirs=(e.stands||3)*stats(e).attacks*(stats(u).armour?(stats(u).armour-1)/6:1);
    return mine>=theirs*(level==="general"?.75:.9);
  }
  function applyCharge(board,u,{e,plan},mode,emit){
    B.detach(board,u);
    const {formation,layout}=plan.pose;
    Object.assign(u,{x:plan.pose.x,y:plan.pose.y,rot:norm(plan.pose.rot),formation:formation||"line"});
    if(formation==="custom")u.layout=layout;else delete u.layout;
    u.maneuver=mode;u.status="En combate";
    for(const t of [e,...(plan.contacts||[])])t.status="En combate";
    emit(u.label+" carga contra "+e.label+(mode==="initiative"?" por iniciativa.":"."),[u.id,e.id]);
  }
  // Zona de peligro: a alcance de carga de un enemigo que ganaría el combate.
  function danger(board,u,end,level){
    if(level==="recluta")return false;
    return enemies(board,u.side).some(e=>!e.character&&B.eligible(e)&&!engaged(board,e)&&
      G.separation(end,e)<=B.paces(e,{orders:[]}).charge+1&&!worth({...u,...end},e,level));
  }
  function move(board,u,m,emit,full,level="veterano"){
    if(!m||m.hold)return false;
    const budget=full??B.paces(u,board.turn).move;
    let end=approach(board,u,m.goal,budget-(u.spent||0),m.stop);
    // El veterano no se queda a tiro de una carga desfavorable: avanza menos o espera.
    if(end&&danger(board,u,end,level)&&!danger(board,u,u,level)){
      let safe=null;
      for(let f=.8;f>.1;f-=.2){
        const d=budget*f-(u.spent||0),e2=approach(board,u,m.goal,d,m.stop);
        if(e2&&!danger(board,u,e2,level)){safe=e2;break}
      }
      end=safe;
      if(!end){emit(u.label+" espera fuera del alcance de carga enemigo.",[u.id]);return false}
    }
    if(!end)return false;
    const spent=cost(u,end);
    Object.assign(u,{x:end.x,y:end.y,rot:end.rot});
    u.spent=(u.spent||0)+spent;
    emit(u.label+" avanza "+spent.toFixed(0)+" cm"+(m.target?" hacia "+m.target.label:"")+".",[u.id]);
    return true;
  }
  function initiative(board,seat,ctx){
    if(ctx.level==="recluta")return;
    for(const u of units(board,seat).filter(B.eligible)){
      if(B.maneuverIssue(board,u,"initiative")||engaged(board,u))continue;
      const targets=G.initiativeTargets(board,u);
      if(!targets.length)continue;
      const c=chargeOf(board,u,B.paces(u,board.turn).charge,ctx.level,targets[0]);
      if(c&&worth(u,c.e,ctx.level))applyCharge(board,u,c,"initiative",ctx.emit);
    }
  }
  // Personajes: se colocan detrás de la tropa que más mando necesita, sin orden (60 cm).
  function placeCharacters(board,seat,ctx){
    const team=B.team(seat);
    const back=team==="a"?1:-1;
    for(const c of units(board,seat).filter(p=>p.character)){
      const troops=units(board,seat).filter(B.eligible).filter(p=>!engaged(board,p));
      if(!troops.length)continue;
      const range=B.range(c.tipo);
      const heart={x:troops.reduce((s,p)=>s+p.x,0)/troops.length,y:troops.reduce((s,p)=>s+p.y,0)/troops.length};
      const anchor=range===Infinity?heart:[...troops].sort((x,y)=>G.distance(x,heart)-G.distance(y,heart))[0];
      for(const dy of [6,10,14,3]){
        const spot={x:Math.max(2,Math.min(board.w-2,anchor.x)),y:Math.max(2,Math.min(board.h-2,anchor.y+back*dy))};
        if(G.distance(c,spot)>60)continue;
        const end={...c,...spot};
        if(board.pieces.some(p=>p!==c&&p.kind==="unit"&&G.overlap(end,p)))continue;
        if(Math.hypot(end.x-c.x,end.y-c.y)>1){Object.assign(c,spot);ctx.emit(c.label+" se sitúa tras "+(anchor.label||"el centro")+".",[c.id])}
        break;
      }
    }
  }
  // Para el General se comparan destinos concretos sin consumir los dados del turno.
  // Segundo paso: comprobar si otra orden abriría una carga o un apoyo.
  function tactic(board,u,m,spec){
    const target=m.target,pace=B.paces(u,board.turn);
    if(!target||stats(u).ranged)return approach(board,u,m.goal,pace.move,m.stop)?{m,gain:1}:null;
    const options=[m];
    if(["Caballería","Carro","Monstruo"].includes(u.tipo)&&G.distance(u,target)<2.5*pace.full){
      for(const sign of [-1,1]){
        const goal=G.world(target,sign*(G.dims(target)[0]/2+8),0);
        if(G.distance(u,goal)<=pace.move+1)options.push({goal,target,stop:0,flank:true});
      }
    }
    if(u.tipo==="Infantería"){
      const line=units(board,u.side).find(q=>q!==u&&q.tipo==="Infantería"&&engaged(board,q)&&G.distance(u,q)<pace.move);
      if(line)options.push({goal:G.world(line,0,(G.dims(line)[1]+G.dims(u)[1])/2),target,stop:0,support:line});
    }
    let choice=null;
    for(const option of options){
      const end=approach(board,u,option.goal,pace.move,option.stop);
      if(!end)continue;
      const after=G.separation(end,target),before=G.separation(u,target);
      const next=spec.repeats<2?chance(spec.total-spec.planBonus-1):0;
      let gain=1+(before-after)/Math.max(1,pace.move);
      if(after<=pace.charge&&next){
        const copy={...board,pieces:board.pieces.map(p=>p===u?end:p)};
        if(!G.chargePlan(copy,end,target,pace.charge,-1,{die:4,slide:true}).reason)
          gain+=next*(option.flank?4:2);
      }
      if(option.support&&G.distance(end,option.goal)<.1&&Math.abs(norm(end.rot-option.support.rot))<1)gain+=3;
      if(danger(board,u,end,"general"))gain-=1.5;
      if(!choice||gain>choice.gain)choice={m:option,gain};
    }
    return choice;
  }
  // Para infiltración y emboscada se usan los dos bordes laterales. El resto de
  // reservas necesita un criterio de escenario y permanece a disposición del jugador.
  function reserves(board,seat,ctx){
    for(const unit of (board.reserves||[]).filter(u=>u.side===seat)){
      const late=A.infiltrates(profile(unit),unit.army);
      if(!late||board.turn.orders.some(o=>o.units.includes(unit.id)))continue;
      const candidates=[],[width,height]=G.dims(unit);
      const foes=enemies(board,seat).filter(B.eligible);
      if(!foes.length)continue;
      for(const left of [true,false]){
        const x=left?height/2:board.w-height/2;
        for(let y=width/2+1;y<=board.h-width/2-1;y+=5){
          const end={...unit,x,y,rot:left?90:-90};
          if(!G.fits(end,board,true)||board.pieces.some(p=>(p.kind==="unit"||p.kind==="terrain"&&!G.crossable(p,end))&&G.overlap(end,p)))continue;
          const distance=Math.min(...foes.map(e=>G.separation(end,e)));
          if(distance<1)continue;
          const leaders=units(board,seat).filter(p=>p.character);
          const command=leaders.length?Math.min(...leaders.map(l=>B.commandDistance(G,l,end))):board.w;
          candidates.push({end,weight:Math.abs(distance-22)+command*.3});
        }
      }
      const spot=candidates.sort((a,b)=>a.weight-b.weight)[0];
      if(!spot)continue;
      if(late==="infiltrate"){
        spot.end.infiltrating=true;
        const leaders=units(board,seat).filter(p=>p.character);
        if(!leaders.some(p=>!B.order(G,board,p,[spot.end],{base:stats(p).mando||7,dense:false,adjustment:0}).warnings.length))continue;
      }
      board.reserves=board.reserves.filter(p=>p!==unit);
      board.pieces.push(spot.end);
      ctx.emit(unit.label+" · "+(late==="infiltrate"?"Infiltración":"Emboscada"),[unit.id]);
    }
  }
  function orders(board,seat,ctx){
    const {level,emit}=ctx;
    const leaders=units(board,seat).filter(p=>p.character&&B.range(p.tipo)>0)
      .sort((x,y)=>Number(x.tipo==="General")-Number(y.tipo==="General"));
    const minimum=level==="recluta"?.28:level==="veterano"?.5:.45;
    let groups=0;
    for(const leader of leaders){
      for(let guard=0;guard<24;guard++){
        // Una tropa que falló una orden ya no recibe más en este turno.
        const failed=new Set((board.turn.orders||[]).filter(o=>!o.success).flatMap(o=>o.units));
        const ready=units(board,seat).filter(p=>B.eligible(p)&&!p.maneuver&&!engaged(board,p)&&!failed.has(p.id)&&
          !["Confundida"].includes(p.status)&&B.paces(p,board.turn).move>0);
        // Candidatos: tropas (o brigadas) que quieren moverse, con su probabilidad de éxito.
        const options=[];
        for(const u of ready){
          let m=mission(board,u,level);
          if(!m||m.hold&&!u.infiltrating)continue;
          if(options.some(o=>o.group.includes(u)))continue;
          let group=!u.infiltrating&&(level!=="recluta"||u.brigade)?brigade(board,u,ready.filter(p=>!p.infiltrating),m,level):[u];
          if(group.length>1&&!approachGroup(board,group,m.goal,Math.min(...group.map(q=>B.paces(q,board.turn).move)),m.stop))group=[u];
          const spec=B.order(G,board,leader,group,{base:stats(leader).mando||7,dense:false,adjustment:0});
          // Cualquier aviso de las reglas (alcance, secuencia, tres órdenes, fallos…) descarta la orden.
          if(spec.warnings.length)continue;
          const p=chance(spec.total);
          if(u.infiltrating){options.push({group,m,spec,p,score:10+p});continue}
          if(p<minimum)continue;
          // No se gasta una orden en una tropa que no podría moverse ni cargar.
          const canCharge=group.length===1&&chargeOf(board,u,B.paces(u,board.turn).charge,level);
          if(level!=="general"&&!canCharge&&group.length===1){
            const trial=structuredClone(board),tu=trial.pieces.find(x=>x.id===u.id);
            tu.spent=0;
            if(!move(trial,tu,mission(trial,tu,level),()=>{},undefined,level))continue;
          }
          let gain=1;
          if(level==="general"){
            if(canCharge&&worth(u,canCharge.e,level))gain=5+value(canCharge.e)/100;
            else if(group.length>1){
              gain=1+group.length*.35;
            }else{
              const plan=tactic(board,u,m,spec);
              if(!plan||plan.gain<=0)continue;
              m=plan.m;gain=plan.gain;
            }
          }else if(canCharge)gain=3;
          options.push({group,m,spec,p,score:p*gain*(group.length>1?1.4:1)});
        }
        if(!options.length)break;
        options.sort((x,y)=>y.score-x.score);
        const {group,spec,m:chosen}=options[0];
        const dados=dice(board,2);
        const outcome=B.resolve(dados,spec.total,leader.tipo,spec.repeats);
        const t=board.turn;
        t.start??=B.orderStart(board);
        if(group.length>1)B.group(board,group,"ia-"+seat+"-"+t.round+"-"+(++groups)+"-"+t.orders.length);
        else B.detach(board,group[0]);
        leader.mando=String(spec.base);
        t.orders.push({leader:leader.id,units:group.map(p=>p.id),side:leader.side,general:leader.tipo==="General",
          success:outcome.success,doubleSix:outcome.sum===12});
        // Cada orden da un movimiento completo, como en la pizarra.
        for(const p of group)p.spent=0;
        const plan=spec.planBonus?" · Planes de batalla +1":"";
        pushRoll(board,{order:true,actor:leader.label,command:A.command(group,spec),
          note:group.map(p=>p.label).join(", ")+" · Mando "+spec.base+plan+" · Orden "+(spec.repeats+1),
          dados,objetivo:spec.total,sum:outcome.sum,result:outcome.result,success:outcome.success});
        emit(leader.label+" ordena a "+group.map(p=>p.label).join(", ")+plan+" · necesita "+spec.total+" · saca "+outcome.sum+
          (outcome.success?" · orden recibida.":" · "+outcome.result.toLowerCase()+"."),[leader.id,...group.map(p=>p.id)]);
        const returned=B.infiltrate(board,group,outcome.success);
        if(!outcome.success){
          if(outcome.sum===12&&leader.tipo!=="General"){
            const face=die(board),incident=A.incident(leader,"blunder");
            pushRoll(board,{dados:[face],objetivo:6,incident});
            if(face===1)leader.mando=String(Math.max(1,spec.base-1));
            const resolve=face===2||face===3||face===6;
            emit(leader.label+" · "+A.incidentResult(incident,face).join(" · "),[leader.id,...group.map(u=>u.id)],resolve);
          }
          // Primer fallo de la tropa: medio paso, sin cargar.
          if(!returned.length&&/medio paso/i.test(outcome.result)){
            const alive=group.filter(p=>board.pieces.includes(p));
            const half=Math.min(...alive.map(p=>B.paces(p,t).move));
            const m=alive.length&&mission(board,alive[0],level);
            if(alive.length===1)move(board,alive[0],m,emit,half,level);
            else if(alive.length>1&&m){
              const ends=approachGroup(board,alive,m.goal,half,m.stop);
              if(ends)for(const end of ends){const p=alive.find(q=>q.id===end.id);p.spent=G.distance(p,end);Object.assign(p,{x:end.x,y:end.y})}
            }
          }
          // El fallo del general acaba las órdenes del bando; el de otro personaje, las suyas.
          if(leader.tipo==="General")return;
          break;
        }
        for(const u of group){
          if(!board.pieces.includes(u))continue;
          const pace=B.paces(u,t).charge;
          const c=group.length===1?chargeOf(board,u,pace,level):null;
          if(c&&worth(u,c.e,level)){applyCharge(board,u,c,"order",emit);continue}
        }
        const movers=group.filter(u=>board.pieces.includes(u)&&!u.maneuver);
        if(movers.length>1){
          const m=mission(board,movers[0],level);
          const budget=Math.min(...movers.map(u=>B.paces(u,t).move-(u.spent||0)));
          const ends=m&&approachGroup(board,movers,m.goal,budget,m.stop);
          if(ends){
            for(const e of ends){const u=movers.find(p=>p.id===e.id);u.spent=(u.spent||0)+G.distance(u,e);Object.assign(u,{x:e.x,y:e.y})}
            emit("La brigada de "+movers.map(p=>p.label).join(", ")+" avanza en bloque.",movers.map(p=>p.id));
          }
        }else if(movers.length)move(board,movers[0],chosen,emit,undefined,level);
      }
    }
  }
  // Tropas contiguas con la misma misión forman brigada (2–4).
  function brigade(board,u,ready,m,level){
    if(u.brigade){
      const current=B.members(board,u);
      if(current.length>=2&&current.every(p=>ready.includes(p)&&!mission(board,p,level)?.hold)&&B.inContact(G,current)&&
          !current.some(p=>enemies(board,p.side).some(e=>B.eligible(e)&&G.separation(p,e)<=B.paces(p,board.turn).charge)))
        return [u,...current.filter(p=>p!==u)];
    }
    if(level==="recluta")return [u];
    const group=[u];
    for(const q of ready){
      if(group.length>=4||q===u||q.tipo!==u.tipo||q.side!==u.side)continue;
      if(!group.some(g=>G.separation(g,q)<1e-3))continue;
      if(Math.abs(norm(q.rot-u.rot))>1)continue;
      const mq=mission(board,q,"veterano");
      if(!mq||mq.hold||mq.goal!==m.goal&&G.distance(mq.goal,m.goal)>20)continue;
      group.push(q);
    }
    return group;
  }

  /* ---------- disparo y magia ---------- */
  function shooting(board,seat,ctx){
    for(const u of units(board,seat).filter(B.eligible)){
      if(!board.pieces.includes(u)||engaged(board,u)||u.status==="Confundida")continue;
      const st=stats(u);
      if(!st.ranged)continue;
      const info=A.shooting(u.army,st.en,st.attacksText);
      const targets=enemies(board,u.side).filter(e=>!e.character&&!engaged(board,e)&&
        G.separation(u,e)<=info.range+EPS&&visible(board,u,e,info.omni));
      if(!targets.length)continue;
      // Debe disparar al enemigo visible más cercano.
      const target=targets.sort((x,y)=>G.separation(u,x)-G.separation(u,y))[0];
      const gap=G.separation(u,target);
      let count=(u.stands||3)*info.per(gap);
      if(info.variable){
        const v=A.variableAttacks(info.variable,()=>die(board),u.stands||3);
        pushRoll(board,{dados:v.faces,objetivo:6});count=v.count;
      }
      const need=Math.min(6,(target.fortified?6:target.defended?5:4)+info.hit);
      const rolls=dice(board,count);
      pushRoll(board,{dados:rolls,objetivo:Math.max(2,need),topic:"attack"});
      const hits=rolls.filter(d=>d>=need).length;
      const s=info.armour==="ignore"?{saved:0}:saves(board,target,hits,info.armour||0);
      const unsaved=hits-s.saved;
      ctx.emit(u.label+" dispara a "+target.label+" · "+count+" dados a "+need+"+ · "+hits+" impactos · "+unsaved+" sin salvar.",[u.id,target.id]);
      if(wound(board,target,unsaved,u.side)){ctx.emit(target.label+" es destruida.",[]);continue}
      driveBack(board,target,u,unsaved,ctx.emit);
    }
  }
  const dispellers=(board,side)=>board.pieces.filter(p=>G.allied(p.side,side)&&(p.army==="dwarfs"&&/Runesmith|Herrero/i.test(p.label)||
    p.army==="nippon"&&/Shugenja/i.test(p.label)));
  function magic(board,seat,ctx){
    const army=data().ejercitos;
    for(const wizard of units(board,seat).filter(p=>p.character&&p.tipo==="Hechicero")){
      const book=army.find(a=>a.slug===wizard.army)?.hechizos||[];
      const choices=[];
      for(const sp of book){
        const fx=S[sp.id];
        const terror=["word-of-fear","twilight-host","aspect-of-wulfen"].includes(sp.id);
        const weaken=["wither","chill"].includes(sp.id);
        if(terror||weaken){
          const pool=terror?B.troops(board,seat):enemies(board,seat);
          const effect=terror?"terror":"weaken",need=num(sp.tirada,5);
          for(const e of pool)if(B.eligible(e)&&engaged(board,e)&&!ctx[effect].has(e.id)&&
              G.distance(wizard,e)<=(sp.alcance||30)+EPS&&visible(board,wizard,e,true))
            choices.push({sp,fx,e,need,effect,score:(7-need)/6*value(e)*(e.stands||1)});
          continue;
        }
        if(!fx?.attacks||sp.id==="touch-of-death")continue;
        const sight=!/no line of sight/i.test(fx.en||"");
        for(const e of enemies(board,wizard.side).filter(x=>!x.character&&!engaged(board,x))){
          if(G.distance(wizard,e)>(sp.alcance||30)+EPS)continue;
          if(sight&&!visible(board,wizard,e,true))continue;
          const need=num(sp.tirada,5);
          choices.push({sp,fx,e,need,score:(7-need)/6*fx.attacks*value(e)});
        }
      }
      if(!choices.length)continue;
      const {sp,fx,e,need,effect}=choices.sort((x,y)=>y.score-x.score)[0];
      const [roll]=dice(board,1);
      pushRoll(board,{dados:[roll],objetivo:Math.min(6,Math.max(2,need))});
      if(roll<need){ctx.emit(wizard.label+" intenta "+(fx.es||sp.nombre)+" sobre "+e.label+" · necesita "+need+"+ · saca "+roll+" · falla.",[wizard.id,e.id]);continue}
      // Dispersión del rival con 4+ (herrero rúnico o shugenja a 50 cm).
      const counter=dispellers(board,B.team(wizard.side)==="a"?"b":"a").find(d=>G.distance(d,wizard)<=50);
      let attempt=!!counter;
      if(counter&&board.solo.react&&!board.solo.cpu.includes(counter.side)){
        if(ctx.asked>=ctx.answers.length){
          ctx.question={from:wizard.label,to:e.label,spell:fx.es||sp.nombre,en:sp.nombre};
          return;
        }
        attempt=ctx.answers[ctx.asked++];
      }
      if(attempt){
        const [d]=dice(board,1);
        pushRoll(board,{dados:[d],objetivo:4,topic:"dispel"});
        if(d>=4){ctx.emit(wizard.label+" lanza "+(fx.es||sp.nombre)+", pero el rival lo dispersa ("+d+").",[wizard.id]);continue}
      }
      if(effect){
        ctx[effect].add(e.id);
        board.solo.effects={round:board.turn.round,team:board.turn.active,terror:[...ctx.terror],weaken:[...ctx.weaken]};
        ctx.emit(wizard.label+" lanza "+fx.es+" sobre "+e.label+".",[wizard.id,e.id]);continue;
      }
      const rolls=dice(board,fx.attacks);
      pushRoll(board,{dados:rolls,objetivo:4,topic:"attack"});
      const hits=rolls.filter(d=>d>=4).length;
      const s=fx.armour==="ignore"?{saved:0}:saves(board,e,hits);
      const unsaved=hits-s.saved;
      ctx.emit(wizard.label+" lanza "+(fx.es||sp.nombre)+" sobre "+e.label+" · "+hits+" impactos · "+unsaved+" sin salvar.",[wizard.id,e.id]);
      if(wound(board,e,unsaved,wizard.side)){ctx.emit(e.label+" es destruida.",[]);continue}
      if(fx.drive)driveBack(board,e,wizard,unsaved,ctx.emit);
      e.hits=0;
    }
  }

  /* ---------- combate ---------- */
  // Combates: grupos de tropas enlazadas por contactos con el enemigo. La máquina resuelve
  // los combates de la fase, también los del jugador si este se lo pide.
  function engagements(board){
    const all=board.pieces.filter(B.eligible),seen=new Set(),out=[];
    for(const u of all){
      if(seen.has(u)||!engaged(board,u))continue;
      const cluster=new Set([u]);
      for(const p of cluster)for(const e of all)if(!cluster.has(e)&&!G.allied(e.side,p.side)&&touching(p,e))cluster.add(e);
      for(const p of cluster)seen.add(p);
      out.push([...cluster]);
    }
    return out;
  }
  // Clasificar el contacto en el sistema local de la peana. Una esquina
  // compartida tiene menor prioridad que el contacto por un borde.
  function contactRank(a,b){
    if(!touching(a,b))return 0;
    const points=G.corners(b).map(c=>G.local(a,c));
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const x=Math.min(a.w/2,Math.max(...xs))-Math.max(-a.w/2,Math.min(...xs));
    const y=Math.min(a.h/2,Math.max(...ys))-Math.max(-a.h/2,Math.min(...ys));
    if(x<.001&&y<.001)return 1;
    return x>.001&&Math.max(...ys)<=-a.h/2+.001?3:2;
  }
  function attackGroups(board,u,ctx){
    const targets=foes(board,u).map(t=>({t,parts:G.stands(t)})),groups=new Map();
    const terrifying=p=>ctx.terror?.has(p.id)||["Giant","Bone Giant","Sphinx","Dragon"].includes(stats(p).en);
    let extra=Number(!!carries(u,"sword-of-might"));
    const st=stats(u);
    for(const stand of G.stands(u)){
      const touching=targets.map(({t,parts})=>({t,parts,rank:Math.max(...parts.map(b=>contactRank(stand,b)))}))
        .filter(x=>x.rank).sort((a,b)=>b.rank-a.rank||a.t.stands-b.t.stands);
      if(!touching.length)continue;
      const t=touching[0].t;
      const charged=!!u.maneuver&&u.maneuver!=="evade"&&B.team(u.side)===board.turn.active&&!t.defended&&!t.fortified;
      const terror=!terrifying(u)&&u.reaction!=="undead"&&u.army!=="daemons"&&touching.some(x=>terrifying(x.t));
      const flank=touching.some(x=>x.rank===2&&x.parts.some(b=>contactRank(b,stand)===3&&contactRank(stand,b)===2));
      const n=st.attacks+extra+(charged?(["Monstruo","Carro"].includes(u.tipo)?2:1):0)
        -Number(u.status==="Confundida")-Number(terror)-Number(flank)-Number(!!ctx.weaken?.has(u.id));
      extra=0;
      if(n>0)groups.set(t,(groups.get(t)||0)+n);
    }
    return groups;
  }
  function combat(board,ctx){
    const active=board.turn.active,level=ctx.level||"veterano";
    let pending=0;
    for(const cluster of engagements(board)){
      const dealt={a:0,b:0},labels=[];
      const losses=new Map(),by=new Map();
      for(const u of cluster){
        // Se eligen todos los blancos antes de tirar y se retiran las bajas al final.
        let reroll=carries(u,"sword-of-cleaving");
        for(const [target,count] of attackGroups(board,u,ctx)){
          const need=target.fortified&&B.team(u.side)===active?6:target.defended&&B.team(u.side)===active?5:4;
          const rolls=dice(board,count);
          pushRoll(board,{dados:rolls,objetivo:need,topic:"attack"});
          let hits=rolls.filter(d=>d>=need).length;
          if(reroll&&hits<count){
            reroll=false;
            const face=die(board);pushRoll(board,{dados:[face],objetivo:need,topic:"attack"});
            if(face>=need)hits++;
          }
          const unsaved=hits-saves(board,target,hits).saved;
          dealt[B.team(u.side)]+=unsaved;
          losses.set(target,(losses.get(target)||0)+unsaved);
          if(unsaved)by.set(target,u.side);
          labels.push(u.label+" → "+target.label+" "+count+"D6 · "+unsaved);
        }
      }
      for(const [t,n] of losses)if(board.pieces.includes(t))wound(board,t,n,by.get(t));
      for(const p of cluster)p.hits=0;
      const alive=cluster.filter(p=>board.pieces.includes(p));
      const survivors=new Set(alive.map(p=>B.team(p.side)));
      if(survivors.size<2){
        ctx.emit("Combate · "+labels.join(" · "),alive.map(p=>p.id));
        for(const u of alive){
          u.status="";
          if(level==="recluta"||!board.solo.cpu.includes(u.side)||u.fortified||u.tipo==="Artillería"||engaged(board,u))continue;
          const e=enemies(board,u.side).filter(t=>B.eligible(t)&&G.separation(u,t)<=20&&visible(board,u,t))
            .sort((a,b)=>G.separation(u,a)-G.separation(u,b))[0];
          if(!e||!worth(u,e,level))continue;
          const plan=pursuePlan(board,u,e,20);
          if(plan.reason)continue;
          B.detach(board,u);delete u.poses;delete u.layout;delete u.maneuver;
          Object.assign(u,plan.pose,{rot:norm(plan.pose.rot)});u.status=e.status="En combate";
          ctx.emit(u.label+" avanza contra "+e.label+" · revisa la respuesta y el nuevo combate.",[u.id,e.id],true);
        }
        continue;
      }
      const sup=alive.length?A.supports(G,board,alive[0]):{a:0,b:0};
      const losersTeam=dealt.a+sup.a>dealt.b+sup.b?"b":dealt.a+sup.a<dealt.b+sup.b?"a":null;
      const losers=alive.filter(p=>B.team(p.side)===losersTeam);
      const r=A.outcome({dealt:dealt.a,taken:dealt.b,ours:sup.a,theirs:sup.b,losers:Math.max(1,losers.length)});
      ctx.emit("Combate · "+labels.join(" · ")+" · Azul "+(dealt.a+sup.a)+" / Rojo "+(dealt.b+sup.b)+
        (losersTeam?" · se retira "+B.names[losersTeam]+" "+r.retreat+" cm.":" · empate, siguen en combate."),cluster.map(p=>p.id));
      if(!losersTeam)continue;
      for(const p of losers){
        const enemy=foes(board,p)[0];
        if(!enemy)continue;
        const plan=retreatPlan(board,p,enemy,r.retreat);
        if(plan.pose){
          B.detach(board,p);Object.assign(p,plan.pose);p.status="";
          for(const f of plan.through)f.status="Confundida";
          if(plan.through.length)ctx.emit(p.label+" se retira a través de "+plan.through.map(f=>f.label).join(", ")+", que quedan confundidas.",[p.id,...plan.through.map(f=>f.id)]);
          continue;
        }
        // Rodeada por enemigos en más de un lado: no puede retirarse y es destruida.
        if(foes(board,p).length>1){kill(board,p);ctx.emit(p.label+" está rodeada, no puede retirarse y es destruida.",[]);continue}
        pending++;
        ctx.emit(p.label+" no puede retirarse "+r.retreat+" cm: colócala a mano o retírala.",[p.id],true);
      }
      // Persecución: la caballería y los carros ganadores vuelven al contacto si pueden.
      if(level!=="recluta")for(const w of alive.filter(p=>board.pieces.includes(p)&&B.team(p.side)!==losersTeam&&["Caballería","Carro"].includes(p.tipo))){
        if(engaged(board,w))continue;
        const prey=losers.filter(p=>board.pieces.includes(p)).sort((x,y)=>G.separation(w,x)-G.separation(w,y))[0];
        const plan=prey&&pursuePlan(board,w,prey,r.retreat+1);
        if(plan&&!plan.reason){
          B.detach(board,w);delete w.layout;delete w.poses;Object.assign(w,plan.pose,{rot:norm(plan.pose.rot)});
          w.status=prey.status="En combate";
          ctx.emit(w.label+" persigue a "+prey.label+".",[w.id,prey.id]);
        }
      }
    }
    for(const p of board.pieces)if(p.kind==="unit"&&!p.character&&p.status==="En combate"&&!engaged(board,p))p.status="";
    return pending;
  }
  // Persecución o avance: una carga corta hacia el enemigo derrotado.
  function pursuePlan(board,unit,enemy,cm){
    return G.chargePlan(board,unit,enemy,cm,-1,{die:4,slide:true});
  }

  /* ---------- turno completo ---------- */
  // Juega las plazas indicadas del equipo activo. Con steps, guarda una copia de la mesa tras
  // cada jugada para animarla. Si todas las plazas del equipo son de la máquina, pasa el turno.
  function playTurn(board,seats,{level="veterano",steps=null,phases=[0,1,2],pass=true,answers=[]}={}){
    board.solo??={cpu:seats,level,seed:1,state:1};
    const out=steps||[];
    const emit=(text,ids=[],manual=false)=>{
      say(board,text);
      if(steps)out.push({text,ids,manual,board:structuredClone(board)});
    };
    const team=board.turn.active;
    // En equipos mixtos cada fase se calcula por separado, incluso al recargar la mesa.
    const fx=board.solo.effects;
    const active=fx?.team===team&&fx.round===board.turn.round?fx:null;
    const ctx={level,emit,answers,asked:0,terror:new Set(active?.terror),weaken:new Set(active?.weaken)};
    if(!active)delete board.solo.effects;
    const mine=seats.filter(s=>B.team(s)===team);
    let pending=0;
    // La partida puede haber terminado con el turno del jugador (ruptura o rondas).
    const ended=board.solo.over||result(board);
    if(ended){
      if(!board.solo.over){board.solo.over=ended;emit("Fin de la batalla · "+ended.text+".")}
      return {steps:out,pending};
    }
    for(const phase of phases){
      if(B.score(board,"a").withdraw||B.score(board,"b").withdraw)break;
      board.turn.phase=phase;
      if(phase===0)for(const seat of mine)initiative(board,seat,ctx);
      for(const seat of mine){
        // Los personajes se mueven al final del mando, tras las órdenes.
        if(phase===0){
          reserves(board,seat,ctx);
          orders(board,seat,ctx);
          for(const p of units(board,seat).filter(p=>p.infiltrating))B.infiltrate(board,[p],false);
          placeCharacters(board,seat,ctx);
        }
        if(phase===1){shooting(board,seat,ctx);magic(board,seat,ctx);if(ctx.question)return {question:ctx.question,pending,steps:out}}
      }
      // Los impactos que no completan una peana se descartan al acabar la fase (tras todos los aliados).
      if(phase===1)for(const p of board.pieces)if(p.kind==="unit")p.hits=0;
      if(phase===2&&mine.length){
        pending+=combat(board,ctx);
        delete board.solo.effects;
        // Un aliado máquina no pasa el turno: su confusión se recupera al acabar su combate.
        if(!pass)for(const p of board.pieces)if(p.kind==="unit"&&mine.includes(p.side)&&p.status==="Confundida")p.status="";
      }
      if(steps)out.push({text:B.phases[phase],ids:[],phase:true,board:structuredClone(board)});
    }
    const over=result(board);
    if(over){board.solo.over=over;emit("Fin de la batalla · "+over.text+".")}
    const seated=B.players.slice(0,board.players||2).filter(s=>B.team(s)===team);
    if(pass&&!over&&seated.every(s=>seats.includes(s))){
      for(const p of board.pieces)if(p.kind==="unit"&&B.team(p.side)===team&&p.status==="Confundida")p.status="";
      const actions=makeActions(B,G);
      actions.apply(board,actions.event(board,"pass",{}));
      const late=result(board);
      if(late){board.solo.over=late;emit("Fin de la batalla · "+late.text+".")}
      else emit("Turno de "+B.names[board.turn.active]+".");
    }
    return {steps:out,pending};
  }
  // Fin de la batalla: ruptura o general caído, o el límite de rondas.
  function result(board){
    for(const team of B.sides){
      const s=B.score(board,team);
      if(s.withdraw){const winner=team==="a"?"b":"a";return {winner,text:"gana "+B.names[winner]+" ("+B.names[team]+(s.general?" pierde a su general":" llega a la ruptura")+")"}}
    }
    if((board.solo?.rounds||0)&&board.turn.round>board.solo.rounds){
      const value=t=>B.score(board,t==="a"?"b":"a").conceded+B.objectives(board,t)+(board.bonus?.[t]||0);
      const a=value("a"),b=value("b");
      return {winner:a===b?null:a>b?"a":"b",text:a===b?"empate a puntos":"gana "+B.names[a>b?"a":"b"]+" a puntos ("+a+" / "+b+")"};
    }
    return null;
  }
  // Ajustes de Solo: plazas de la máquina, nivel, semilla, estado de los dados, rondas y registro.
  function read(raw,check){
    check(raw&&typeof raw==="object");
    const cpu=raw.cpu;
    check(Array.isArray(cpu)&&cpu.length>=1&&cpu.length<=3&&new Set(cpu).size===cpu.length&&cpu.every(s=>B.players.includes(s)));
    check(LEVELS.includes(raw.level));
    const int=n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647;
    check(int(raw.seed)&&int(raw.state));
    const out={cpu:[...cpu],level:raw.level,seed:raw.seed,state:raw.state};
    for(const k of ["preparing","react"]){if(raw[k]!==undefined){check(typeof raw[k]==="boolean");out[k]=raw[k]}}
    if(raw.effects!==undefined){
      const fx=raw.effects;
      check(fx&&Number.isSafeInteger(fx.round)&&fx.round>0&&B.sides.includes(fx.team));
      out.effects={round:fx.round,team:fx.team};
      for(const k of ["terror","weaken"]){
        check(Array.isArray(fx[k])&&fx[k].length<=500&&fx[k].every(id=>typeof id==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(id)));
        out.effects[k]=[...fx[k]];
      }
    }
    if(raw.rounds!==undefined){check(Number.isInteger(raw.rounds)&&raw.rounds>=0&&raw.rounds<=20);out.rounds=raw.rounds}
    if(raw.challenge!==undefined){check(typeof raw.challenge==="string"&&/^[a-z0-9-]{1,40}$/.test(raw.challenge));out.challenge=raw.challenge}
    if(raw.log!==undefined){
      check(Array.isArray(raw.log)&&raw.log.length<=200);
      out.log=raw.log.map(l=>{check(typeof l?.text==="string"&&l.text.length<=400&&Number.isInteger(l.round)&&B.sides.includes(l.side));return {round:l.round,side:l.side,text:l.text}});
    }
    if(raw.over!==undefined){
      check(raw.over===null||typeof raw.over==="object"&&(raw.over.winner===null||B.sides.includes(raw.over.winner))&&typeof raw.over.text==="string"&&raw.over.text.length<=200);
      if(raw.over)out.over={winner:raw.over.winner,text:raw.over.text};
    }
    return out;
  }
  return {LEVELS,use(d){DATA=d},seedOf,die,dice,chance,profile,stats,boardProfile,armyUnits,arrange,place,settle,deployBrigades,generateList,
    attackGroups,approach,approachGroup,retreatPlan,pursuePlan,evaluate,mission,engagements,combat,playTurn,result,read};
})();
if(typeof module!=="undefined")module.exports=solo;
