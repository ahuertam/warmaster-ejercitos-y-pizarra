"use strict";

// Las misiones viven fuera de la partida. Cada paso congela la posición previa y la resuelta.
// Los números y las maniobras salen de los mismos motores que usan Pizarra y Solo.
const training=(()=>{
  const node=typeof module!=="undefined";
  const G=node?require("./geometry"):geometry,B=node?require("./battle"):battle;
  const A=node?require("./assist"):assists,S=node?require("./solo"):solo;
  const actions=(node?require("./actions"):createActions)(B,G);
  const data=node?require("../data/armies.json"):DATA;
  const catalog=[
    ["initiative","command","pradera"],["orders","command","tierra"],
    ["flank","movement","desierto"],["flyers","flying-units","nieve"],
    ["shooting","shooting","pradera"],["magic","magic","volcan"],
    ["support","combat","tierra"],["break","end-of-the-battle","pantano"]
  ].map(([id,rule,landscape])=>({id,rule,landscape}));
  // En estas mesas las líneas de tropas son paralelas a los ejes. El mando se mide
  // desde el borde de la peana circular hasta el punto más cercano de la unidad.
  function measure(from,to,text=""){
    const edge=(p,point)=>{
      const {x,y}=G.local(p,point),[w,h]=G.dims(p);
      if(p.character){
        const k=w/2/Math.hypot(x,y);
        return G.world(p,x*k,y*k);
      }
      return G.world(p,Math.max(-w/2,Math.min(w/2,x)),Math.max(-h/2,Math.min(h/2,y)));
    };
    const b=edge(to,from),a=edge(from,b);
    return {a:[a.x,a.y],b:[b.x,b.y],text,style:"measure"};
  }
  function build(id){
    const mission=catalog.find(m=>m.id===id);
    const board={w:90,h:75,nombre:id,landscape:mission.landscape,showGrid:false,
      pieces:[],fallen:[],rolls:[],turn:B.firstTurn()};
    const steps=[];
    const pieceId=key=>"lesson-"+id+"-"+key;
    const act=(type,data)=>actions.apply(board,actions.event(board,type,data));
    const xy=p=>[p.x,p.y];
    function unit(key,x,y,label="Alabarderos",army="empire",extra={}){
      const profile=data.ejercitos.find(a=>a.slug===army).unidades.find(u=>u.nombre===label);
      const shape=S.boardProfile(profile);
      const side=army==="orcs"?"b":"a";
      const p={id:pieceId(key),kind:"unit",army,label,side,x,y,rot:side==="a"?0:180,
        formation:"line",initial:shape.stands,points:profile.puntos,...shape,...extra};
      board.pieces.push(p);
      return p;
    }
    const orc=(key,x,y,label="Guerreros orcos",extra)=>unit(key,x,y,label,"orcs",extra);
    const terrain=(key,terrain,x,y,w,h,shape="ellipse")=>board.pieces.push({
      id:pieceId(key),kind:"terrain",label:terrain,terrain,side:"n",x,y,w,h,rot:0,shape,color:null});
    const line=(from,to,text="",style="measure")=>({a:xy(from),b:xy(to),text,style});
    // Los pines son objetivos pulsables. Si no hay pines se decide mediante botones.
    function step(answer,{pins=[],marks=[],result=[],change=()=>{}}={}){
      const before=structuredClone(board);
      change();
      steps.push({before,after:structuredClone(board),answer,pins,marks,result});
    }
    if(id==="initiative"){
      const gun=unit(1,45,39,"Cañón"),near=orc(2,45,28),far=orc(3,62,26,"Goblins"),rear=orc(4,31,45,"Trolls");
      terrain(5,"Bosque",19,25,10,9);
      const options=[far,near,rear],closest=G.initiativeTargets(board,gun)[0];
      step(options.indexOf(closest),{pins:options.map(p=>[...xy(p),p===rear?5.8:-5.8]),marks:options.map(p=>measure(gun,p,G.separation(gun,p).toFixed(1)+" cm")),
        result:[line(gun,closest,"","target")]});
      const evade=G.evadePlan(board,gun,near,8);
      const allowed=!evade.reason&&!B.maneuverIssue(board,gun,"evade")&&!!B.maneuverIssue(board,gun,"initiative");
      step(allowed?2:-1,{marks:[line(near,gun)],result:[line(gun,evade.pose,"8 cm","move")],
        change:()=>Object.assign(gun,evade.pose,{maneuver:"evade"})});
    }
    if(id==="orders"){
      board.battlePlans=true;
      const leader=unit(1,22,47,"General"),a=unit(2,40,40),b=unit(3,52,40,"Ballesteros"),c=unit(4,70,44);
      orc(5,52,22);terrain(6,"Colina",20,26,12,8);
      const candidates=[leader,c,b];
      const pair=candidates.findIndex(p=>B.eligible(p)&&B.inContact(G,[a,p]));
      step(pair,{pins:candidates.map(p=>[...xy(p),-6]),change:()=>B.group(board,[a,b],pieceId("bg"))});
      function record(roll){
        board.turn.start??=B.orderStart(board);
        board.turn.orders.push({leader:leader.id,side:leader.side,units:[a.id,b.id],
          general:leader.tipo==="General",success:roll.success,doubleSix:roll.sum===12});
        a.spent=b.spent=0;
      }
      const spec=()=>B.order(G,board,leader,[a,b],{base:Number(leader.mando),adjustment:0,dense:false});
      const first=spec(),roll=B.resolve([4,3],first.total,leader.tipo,first.repeats);
      step([8,9,10].indexOf(first.total),{marks:[measure(leader,b,first.distance.toFixed(1)+" cm")],
        result:[line(a,{x:a.x,y:35},"","move"),line(b,{x:b.x,y:35},"5 cm","move")],
        change:()=>{
          record(roll);
          if(roll.success)act("move",{id:a.id,dx:0,dy:-5});
        }});
      const second=spec(),retry=B.resolve([4,3],second.total,leader.tipo,second.repeats);
      step(!retry.success&&second.repeats===1&&second.total===6?1:-1,{
        marks:[measure(leader,b,second.distance.toFixed(1)+" cm")],change:()=>record(retry)});
    }
    if(id==="flank"){
      const enemy=orc(1,36,37),horse=unit(2,64,37,"Caballeros","empire",{rot:270});
      terrain(3,"Duna",69,21,12,6);terrain(4,"Rocas",19,47,8,7);
      const plan=G.chargePlan(board,horse,enemy,horse.pace);
      const rays=[-1,1].flatMap(x=>[-1,1].map(y=>line({x:plan.b.x+x*2,y:37+y},{x:plan.b.x+x*17,y:37+y*16})));
      step([0,2,3].indexOf(plan.zone.i),{pins:[[40,47],[40,27],[50,37]],marks:rays,
        result:[...rays,line(horse,plan.pose,"","target")]});
      step(plan.reason?-1:0,{marks:[measure(horse,enemy,plan.gap.toFixed(1)+" cm")],
        result:plan.paths.map(p=>line(p.from,p.to,"","move")),change:()=>Object.assign(horse,plan.pose,{maneuver:"order"})});
    }
    if(id==="flyers"){
      const birds=unit(1,25,36,"Águilas gigantes","high-elves"),general=unit(2,65,36,"General","high-elves");
      terrain(3,"Colina",45,24,16,8);terrain(4,"Bosque",32,50,12,8);
      board.turn.step=1;
      B.rememberFlyers(board);
      const status=B.homeStatus(board,birds);
      step(!status.reason&&status.gap>20?1:-1,{marks:[measure(general,birds,status.gap.toFixed(1)+" cm")],
        change:()=>B.rollHome(board,birds,2)});
      const plan=B.homePlan(board,birds,general);
      step([20,10,40].indexOf(plan.cm),{pins:[[45,36,-6],[35,36,-6],[65,36,-6]],result:[line(birds,plan.pose,"20 cm","move")],
        change:()=>act("home",{id:birds.id,leader:general.id})});
      const gap=B.commandDistance(G,general,birds);
      step(gap<=20?2:-1,{marks:[measure(general,birds,gap.toFixed(1)+" cm")]});
    }
    if(id==="shooting"){
      board.turn.phase=1;
      const shooter=unit(1,45,46,"Ballesteros"),near=orc(2,45,30,"Guerreros orcos",{defended:true}),far=orc(3,63,26,"Goblins");
      terrain(4,"Colina",45,28,15,7);
      const targets=[near,far].filter(t=>A.volley(G,board,shooter,t,30,false).some(x=>x.line));
      const first=targets.sort((a,b)=>G.separation(shooter,a)-G.separation(shooter,b))[0];
      const shot=A.volley(G,board,shooter,near,30,false);
      step(targets.length===2?[near,far].indexOf(first):-1,{pins:[[...xy(near),-6],[...xy(far),-6]],
        marks:[near,far].map(t=>measure(shooter,t,G.separation(shooter,t).toFixed(1)+" cm")),
        result:shot.filter(v=>v.line).map(v=>line(v.a,v.b,"","target"))});
      const dice=A.driveDice(2,near),drive=A.driveBack([6],near.pace);
      step([2,0,1].indexOf(dice.count),{marks:[line(shooter,near,A.shootThreshold(near,"Crossbowmen")+"+")],
        change:()=>{near.hits=2}});
      const dest={x:near.x,y:near.y-drive.total};
      step(drive.confused&&!drive.rout?1:-1,{result:[line(near,dest,"6 cm","move")],change:()=>Object.assign(near,dest,{confused:true})});
    }
    if(id==="magic"){
      board.turn.phase=1;
      const wizard=unit(1,44,51,"Hechicero");
      unit(2,34,40);orc(3,27,32);orc(4,53,39);orc(5,62,27,"Goblins");
      terrain(6,"Cráter",70,43,9,8);
      const spell=data.ejercitos.find(a=>a.slug==="empire").hechizos.find(s=>s.id==="ball-of-flame");
      const ends=[-1,0,1].map(i=>({x:wizard.x+i*.6*spell.alcance,y:wizard.y-(i?.8:1)*spell.alcance}));
      const hits=ends.map(end=>A.affected(G,board,spell,{caster:wizard.id,end}));
      const safe=hits.findIndex(ids=>ids.length===2&&ids.every(id=>board.pieces.find(p=>p.id===id).side==="b"));
      const beam=line(wizard,ends[safe],"30 cm","spell");
      step(safe,{marks:ends.map(end=>line(wizard,end)),pins:ends.map((end,i)=>[...xy(end),i===1?0:-6]),result:[beam]});
      const cast=A.cast(data,{army:"empire",id:spell.id,modifier:0,from:wizard.label,to:"C",caster:wizard.id,end:ends[safe]},5);
      step(cast.success&&cast.objetivo===5?0:-1,{marks:[beam],change:()=>A.trackCast(G,data,board,cast)});
    }
    if(id==="support"){
      const front=unit(1,45,35),rear=unit(2,45,50),enemy=orc(3,45,33);
      terrain(4,"Bosque",22,26,14,9);terrain(5,"Bosque",68,47,10,8);
      const poses=[{x:45,y:37,rot:180},{x:45,y:37,rot:0},{x:45,y:39,rot:0}];
      const counts=poses.map(pose=>{
        const pieces=board.pieces.map(p=>p===rear?{...rear,...pose}:p);
        return A.supports(G,{pieces},front).a;
      });
      const best=counts.indexOf(3);
      step(best,{result:[line(rear,poses[best],"","move")],change:()=>{
        Object.assign(rear,poses[best]);
        board.turn.phase=2;
      }});
      const dealt=2,taken=3;
      const outcome=A.outcome({dealt,taken,ours:A.supports(G,board,front).a,losers:1});
      const loss=A.combat({stands:front.stands,attacks:S.stats(front).attacks,bonus:0,
        hits:taken,saves:0,health:S.stats(front).hits,difference:outcome.difference,losers:1});
      const dest={x:enemy.x,y:enemy.y-outcome.retreat};
      step(outcome.winner==="ours"&&outcome.retreat===2?2:-1,{result:[line(enemy,dest,"","move")],
        change:()=>{
          // Los apoyos se cuentan antes de retirar la peana del extremo derecho.
          front.stands-=loss.lost;
          front.x-=loss.lost*front.front/2;
          front.hits=loss.left;
          Object.assign(enemy,dest,{hits:dealt});
        }});
    }
    if(id==="break"){
      const general=unit(1,45,49,"General");
      unit(2,25,37);unit(3,39,37);unit(4,52,37);unit(5,66,37);
      unit(6,45,28);orc(7,32,22);orc(8,58,22);
      B.freezeBreak(board);
      step([3,2,4].indexOf(B.score(board,general.side).threshold),{change:()=>{
        board.fallen.push(board.pieces.splice(5,1)[0]);
        board.pieces[1].stands=board.pieces[4].stands=1;
      }});
      const score=B.score(board,"a");
      step([1,3,2].indexOf(score.lost));
      step(score.threshold-score.lost===1?1:-1,{change:()=>board.fallen.push(board.pieces.splice(2,1)[0])});
    }
    return {...mission,steps};
  }
  // Pequeños experimentos de una variable. Nunca alteran el punto de partida del siguiente paso.
  function explore(mission,step,value){
    const state=structuredClone(mission.steps[step].before);
    const [first,second,third]=state.pieces;
    const marks=[];
    function trace(a,b,text="",style="measure"){marks.push({a:[a.x,a.y],b:[b.x,b.y],style,text})}
    if(mission.id==="orders"){
      first.x=value;
      const spec=B.order(G,state,first,[second,third],{base:Number(first.mando),adjustment:0,dense:false});
      const far=spec.distance===B.commandDistance(G,first,second)?second:third;
      marks.push(measure(first,far));
      return {state,marks,distance:spec.distance,total:spec.total};
    }
    if(mission.id==="flank"){
      const angle=value*Math.PI/180;
      // Conserva la posición inicial a 0° y limita la altura al encuadre del mapa.
      const origin=G.charge(second,first,state.pieces).b;
      const radius=Math.min(G.distance(second,origin),17/Math.abs(Math.sin(angle)));
      Object.assign(second,{x:origin.x+radius*Math.cos(angle),y:origin.y+radius*Math.sin(angle),rot:270+value});
      const {zone}=G.charge(second,first,state.pieces);
      return {state,marks:mission.steps[step].marks,zone};
    }
    if(mission.id==="magic"){
      const spell=data.ejercitos.find(a=>a.slug===first.army).hechizos.find(s=>s.id==="ball-of-flame");
      const angle=value*Math.PI/180;
      const end={x:first.x+spell.alcance*Math.sin(angle),y:first.y-spell.alcance*Math.cos(angle)};
      const hits=A.affected(G,state,spell,{caster:first.id,end});
      trace(first,end,"","spell");
      return {state,marks,hits:state.pieces.filter(p=>hits.includes(p.id))};
    }
    second.y=37+value;
    return {state,marks,count:A.supports(G,state,first).a};
  }
  return {catalog,build,explore};
})();
if(typeof module!=="undefined")module.exports=training;
