"use strict";

// Eventos del atlas. Solo dependen de dos revisiones confirmadas, nunca del DOM ni del reloj.
const atlasEvents=(()=>{
  const geo=typeof module==="undefined"?geometry:require("./geometry");
  const point=({x,y})=>({x,y});
  const pose=p=>({...point(p),rot:p.rot||0});
  const angle=(a,b)=>((b-a)%360+540)%360-180;
  const outline=p=>geo.parts(p).map(part=>geo.contour(part).map(point));
  const centre=list=>({x:list.reduce((s,p)=>s+p.x,0)/list.length,y:list.reduce((s,p)=>s+p.y,0)/list.length});
  const key=t=>[t.passed,t.round,t.active].join("/");
  const boundary=(a,b,mode)=>key(a)!==key(b)||mode==="phase"&&a.phase!==b.phase;
  const close=(a,b)=>Math.abs(a-b)<.001;
  function contact(p,board){
    for(const enemy of board.pieces){
      if(enemy.kind!=="unit"||enemy.character||geo.allied(enemy.side,p.side)||geo.separation(enemy,p)>.001)continue;
      const ends=[...outline(p).flat().filter(x=>geo.edgeDistance(x,enemy)<.001),
        ...outline(enemy).flat().filter(x=>geo.edgeDistance(x,p)<.001)];
      if(ends.length)return centre(ends);
    }
    return null;
  }
  // Una brigada se une solo si la traslación coincide para todos sus miembros.
  function movements(a,b,meta={}){
    const was=new Map(a.pieces.map(p=>[p.id,p]));
    const out=[],groups=new Map();
    for(const p of b.pieces){
      const old=was.get(p.id);
      if(!old||p.kind!=="unit")continue;
      const turn=angle(old.rot||0,p.rot||0),distance=geo.distance(p,old);
      const action=p.maneuver!==old.maneuver&&p.maneuver;
      if(distance<.001&&!turn&&!action)continue;
      const kind=action==="evade"||meta.retreat===p.id||meta.retreats?.includes(p.id)?"retreat":
        ["initiative","order"].includes(action)?"charge":distance<.001?"turn":"move";
      const move={kind,ids:[p.id],side:p.side,from:pose(old),to:pose(p),turn,distance,shape:outline(old),
        contact:kind==="charge"||kind==="move"?contact(p,b):null};
      out.push(move);
      if(kind==="move"&&!turn&&p.brigade&&p.brigade===old.brigade){
        if(!groups.has(p.brigade))groups.set(p.brigade,[]);
        groups.get(p.brigade).push(move);
      }
    }
    for(const [id,group] of groups){
      if(group.length<2||[a,b].some(s=>s.pieces.filter(p=>p.brigade===id).length!==group.length))continue;
      const first=group[0],from=centre(group.map(x=>x.from)),to=centre(group.map(x=>x.to));
      if(!group.every(m=>["x","y"].every(k=>close(m.to[k]-m.from[k],to[k]-from[k]))))continue;
      const shape=group.flatMap(m=>m.shape);
      Object.assign(first,{kind:"brigade",ids:group.flatMap(m=>m.ids),from,to,shape,contact:null});
      for(const m of group.slice(1))out.splice(out.indexOf(m),1);
    }
    // El apoyo también lleva maneuver, aunque se detiene detrás de la unidad que contacta.
    if(out.some(m=>m.kind==="charge"&&m.contact)){
      for(const m of out)if(m.kind==="charge"&&!m.contact)m.kind="support";
    }
    const fallen=new Set((a.fallen||[]).map(p=>p.id));
    for(const p of b.fallen||[]){
      const old=was.get(p.id);
      if(!fallen.has(p.id)&&old)out.push({kind:"loss",ids:[p.id],side:p.side,to:point(old),shape:outline(old)});
    }
    return out;
  }
  function rolls(a,b){
    const known=a.rolls[0]&&JSON.stringify(a.rolls[0]);
    const seen=b.rolls.findIndex(d=>JSON.stringify(d)===known);
    return b.rolls.slice(0,seen<0?b.rolls.length:seen).reverse();
  }
  function collect(a,b,meta,labels){
    const pieces=new Map([...a.pieces,...b.pieces].map(p=>[p.id,p]));
    const result=movements(a,b,meta);
    for(const m of result)m.name=m.ids.map(id=>labels.name(pieces.get(id))).join(", ");
    function aim(kind,source,target,description,extra={}){
      const p=pieces.get(source),q=pieces.get(target);
      if(!p||kind==="shot"&&!q)return;
      result.push({kind,ids:[source,target],name:labels.name(p)+(q?" → "+labels.name(q):""),
        side:p.side,from:point(p),to:point(extra.end||q||p),description,...extra});
    }
    if(meta.fire)aim("shot",...meta.fire.ids,meta.fire.text);
    for(const d of rolls(a,b)){
      const s=d.shot,c=d.spell;
      if(s)aim(s.save?"save":"shot",s.source,s.target,labels.roll(d),{roll:d.n});
      if(c)aim("spell",c.caster,c.target,labels.roll(d),{roll:d.n,end:c.end&&point(c.end),radius:labels.radius(c),success:d.success});
      if(d.topic==="dispel")result.push({kind:"dispel",description:labels.roll(d),success:d.dados[0]>=4});
    }
    return result;
  }
  function add(book,events,meta,turn){
    for(const e of events){
      const context=key(turn)+"/"+turn.phase;
      const match=x=>x.context===context&&(e.kind==="save"?
        x.kind==="shot"&&x.ids[0]===e.ids[0]&&x.ids[1]===e.ids[1]:
        e.kind==="dispel"&&x.kind==="spell"&&x.success);
      let prior=book.open.findLast(match);
      if(!prior&&["save","dispel"].includes(e.kind)){
        for(let i=book.pages.length-1;i>=0&&book.pages[i].kind==="highlight"&&!prior;i--)
          prior=book.pages[i].events.findLast(match);
      }
      if(prior){
        if(!prior.reply){
          prior.reply=e.description;prior.defender=meta.actor;
          if(e.kind==="dispel"&&e.success){prior.dispelled=true;prior.applied=false}
        }
        continue;
      }
      if(["save","dispel"].includes(e.kind))continue;
      if(meta.undo){
        const inverse=x=>x.ids.length===e.ids.length&&x.ids.every(id=>e.ids.includes(id))&&x.from&&
          ["move","turn","charge","support","retreat","brigade"].includes(x.kind)&&
          geo.distance(x.to,e.from)<.001&&geo.distance(x.from,e.to)<.001&&Math.abs(x.turn+e.turn)%360<.001;
        const index=book.open.findLastIndex(inverse);
        if(index!==-1)book.open.splice(index,1);
        else for(let i=book.pages.length-1;i>=0;i--){
          const page=book.pages[i];
          if(page.key!==key(turn))break;
          const idx=page.events.findLastIndex(inverse);
          if(idx!==-1){page.events.splice(idx,1);break}
        }
        continue;
      }
      book.open.push({...e,seq:++book.seq,context,actor:meta.actor||e.side});
    }
  }
  return {movements,boundary,rolls,collect,add,key};
})();
if(typeof module!=="undefined")module.exports=atlasEvents;
