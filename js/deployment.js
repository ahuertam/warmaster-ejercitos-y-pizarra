"use strict";

// Guía compartida. No modifica posiciones ni decide qué piezas se pueden mover.
const deployment=(()=>{
  const sides=["a","b"];
  // Los aliados (c, d) despliegan con su equipo: la guía alterna por equipos.
  const {team}=typeof module==="undefined"?geometry:require("./geometry");
  const other=s=>team(s)==="a"?"b":"a";
  const troops=b=>b.pieces.filter(p=>p.kind==="unit"&&["a","b","c","d"].includes(p.side));
  const names={alternate:"Una unidad por bando",army:"Un ejército primero",scouts:"Exploración",maps:"Mapas o pantallas"};
  const sum=dice=>dice.reduce((total,x)=>total+x,0);
  function check(ok){if(!ok)throw new Error("Revisa los datos del despliegue.")}
  function read(raw){
    const side=s=>{check(sides.includes(s));return s};
    const id=s=>{check(typeof s==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(s));return s};
    function list(items,parse){
      check(Array.isArray(items)&&items.length<=1000);
      const result=items.map(parse);
      check(new Set(result.map(x=>x.id||x)).size===result.length);
      return result;
    }
    const {mode,gap}=raw;
    check(typeof mode==="string"&&Object.hasOwn(names,mode)&&Number.isInteger(gap)&&gap>=0&&gap<=240);
    const scouts=list(raw.scouts,p=>{
      check(Number.isInteger(p.points)&&p.points>=1&&p.points<=3);
      check(["a","b","c","d"].includes(p.side));
      return {id:id(p.id),points:p.points,side:p.side};
    });
    const result={mode,gap,first:side(raw.first),bottom:side(raw.bottom),ready:list(raw.ready,id),scouts};
    for(const key of ["roll","turnRoll"])if(raw[key]){
      const n=key==="roll"&&mode==="scouts"?2:1;
      const dice=s=>{
        const values=raw[key][s];
        check(Array.isArray(values)&&values.length===n&&values.every(x=>Number.isInteger(x)&&x>=1&&x<=6));
        return [...values];
      };
      result[key]={a:dice("a"),b:dice("b")};
    }
    return result;
  }
  function scores(g,roll=g.roll){
    const total=side=>sum(roll[side])+(roll===g.roll?g.scouts.filter(p=>team(p.side)===side).reduce((n,p)=>n+p.points,0):0);
    const a=total("a"),b=total("b");
    return {a,b,winner:a===b?null:a>b?"a":"b"};
  }
  function contest(die,n=1){
    const roll=()=>Array.from({length:n},()=>die());
    return {a:roll(),b:roll()};
  }
  function next(board){
    const g=board.setup,all=troops(board),done=new Set(g.ready);
    const left=all.filter(p=>!done.has(p.id));
    if(!left.length)return [];
    if(g.mode==="maps")return left;
    if(g.mode==="scouts"){
      const committed=new Set(g.scouts.map(p=>p.id));
      const first=left.filter(p=>team(p.side)===g.first&&committed.has(p.id));
      if(first.length)return first;
      const second=left.filter(p=>team(p.side)!==g.first);
      return second.length?second:left;
    }
    let pool=left,side=g.first;
    if(g.mode==="alternate"){
      const characters=left.every(p=>p.character);
      pool=left.filter(p=>!!p.character===characters);
      const placed=new Map(all.filter(p=>!!p.character===characters).map(p=>[p.id,p.side]));
      const last=[...g.ready].reverse().find(id=>placed.has(id));
      if(last)side=other(placed.get(last));
    }
    const selected=pool.filter(p=>team(p.side)===team(side));
    return selected.length?selected:pool;
  }
  function depth(b){return b.setup?Math.max(0,(b.h-b.setup.gap)/2):30}
  function inside(b,p,geo){
    const ys=p.character?[p.y-1.25,p.y+1.25]:geo.parts(p).flatMap(part=>geo.corners(part).map(c=>c.y));
    return team(p.side)===b.setup.bottom?Math.min(...ys)>=b.h-depth(b)-1e-7:Math.max(...ys)<=depth(b)+1e-7;
  }
  function apply(b,d,die){
    const all=troops(b),g=b.setup;
    if(d.action==="open"){
      check(!g&&sides.every(side=>all.some(p=>team(p.side)===side)));
      const guide=read({mode:d.mode,gap:d.gap,first:"a",bottom:"a",ready:[],scouts:d.mode==="scouts"?d.scouts:[]});
      check(guide.scouts.every(s=>all.some(p=>p.id===s.id&&p.side===s.side)));
      const count=s=>all.filter(p=>!p.character&&team(p.side)===s).length;
      if(d.mode==="alternate"&&count("a")!==count("b"))guide.first=count("a")>count("b")?"a":"b";
      else if(d.mode!=="maps"){
        guide.roll=contest(die,d.mode==="scouts"?2:1);
        guide.first=scores(guide).winner||"a";
      }
      b.setup=guide;return;
    }
    check(g);
    switch(d.action){
      case "ready":
        check(all.some(p=>p.id===d.id));
        g.ready=g.ready.includes(d.id)?g.ready.filter(id=>id!==d.id):[...g.ready,d.id];
        break;
      case "choice":
        check(["first","bottom"].includes(d.field)&&sides.includes(d.side));
        g[d.field]=d.side;break;
      case "reroll":
        check(g.roll&&!scores(g).winner);
        g.roll=contest(die,g.mode==="scouts"?2:1);
        g.first=scores(g).winner||g.first;break;
      case "turnRoll":
        check(!g.turnRoll||!scores(g,g.turnRoll).winner);
        g.turnRoll=contest(die);break;
      case "start":
        check(sides.includes(d.side)&&!b.turn.passed&&!b.turn.orders.length&&!b.turn.phase);
        b.turn.starter=b.turn.active=d.side;
        delete b.turn.step;delete b.turn.flights;delete b.turn.start;
        delete b.setup;break;
      case "close":delete b.setup;break;
      default:check(false);
    }
  }
  return {names,troops,read,apply,next,depth,inside,scores,other};
})();
if(typeof module!=="undefined")module.exports=deployment;
