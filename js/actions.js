"use strict";

// Secuencia de las operaciones ya extraídas. El resto de la partida aún requiere una instantánea completa.
function createActions(battle,geo){
  function event(board,type,data={}){
    return {version:1,sequence:(board.sequence||0)+1,type,data};
  }
  function preview(board,{id,dx,dy}){
    if(!Number.isFinite(dx)||!Number.isFinite(dy))return null;
    const piece=board.pieces.find(p=>p.id===id);
    if(!piece||(piece.kind==="terrain"&&board.terrainLocked))return null;
    const group=battle.members(board,piece);
    const copies=group.map(p=>({...p,x:p.x+dx,y:p.y+dy}));
    if(copies.length===1)geo.constrain(copies[0],board);
    else if(!geo.fitGroup(board,copies,copies))return null;
    return copies;
  }
  function apply(board,op){
    if(op?.version!==1||!Number.isSafeInteger(op.sequence)||op.sequence!==(board.sequence||0)+1||!op.data)return false;
    const d=op.data;
    const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
    switch(op.type){
      case "move":{
        const copies=preview(board,d);
        if(!copies)return false;
        if(copies[0].kind==="unit"&&battle.started(board))battle.rememberFlyers(board);
        const originals=copies.map(q=>board.pieces.find(p=>p.id===q.id));
        const ordered=board.turn?.phase===0&&originals.every(p=>battle.eligible(p)&&p.spent!==undefined&&
          board.turn.orders.filter(o=>o.units.includes(p.id)).at(-1)?.success);
        const road=ordered&&geo.onRoad(board,originals,copies);
        for(const {id,x,y} of copies){
          const p=board.pieces.find(p=>p.id===id);
          if(p.spent!==undefined)p.spent+=geo.distance(p,{x,y});
          if(ordered){
            if(!road){p.offRoad=true;delete p.road}
            const limits=battle.paces(p,board.turn,board);
            if(road&&!p.offRoad&&p.spent>=limits.full-1e-6&&p.spent<=limits.full+limits.half+1e-6)p.road=true;
            if(p.spent>limits.full+limits.half+1e-6)delete p.road;
            if(p.pace!==100&&board.pieces.some(t=>t.kind==="terrain"&&geo.terrainAs(t)==="Río"&&!t.impassable&&
                geo.travel(p,{...p,x,y}).some(path=>geo.sweeps(path,t)&&!geo.bridged(board,path,t))))p.stream=true;
          }
          Object.assign(p,{x,y});
        }
        break;
      }
      case "home":{
        const p=board.pieces.find(q=>q.id===d.id),leader=board.pieces.find(q=>q.id===d.leader);
        const plan=battle.homePlan(board,p,leader);
        if(!plan.pose)return false;
        battle.detach(board,p);Object.assign(p,plan.pose);
        board.turn.flights.find(f=>f.id===p.id).used=true;
        break;
      }
      case "handoff":
        if(battle.commander(board)!==board.turn.active)return false;
        board.turn.ally=true;
        break;
      case "phase":
        if(!valid(d.phase,0,battle.phases.length-1))return false;
        if(d.step!==undefined&&(d.phase!==0||!valid(d.step,0,3)))return false;
        if(board.turn.phase===0&&d.phase!==0)battle.recover(board);
        board.turn.phase=d.phase;
        if(d.phase===0){
          if(d.step)board.turn.step=d.step;else delete board.turn.step;
          if(d.step===2)board.turn.start??=battle.orderStart(board);
          battle.rememberFlyers(board);
        }
        break;
      case "pass":{
        if(board.turn.passed>=99999)return false;
        if(board.turn.phase===0)battle.recover(board);
        for(const p of [...board.pieces,...board.fallen,...(board.reserves||[])]){delete p.road;delete p.offRoad;delete p.stream;delete p.maneuver;delete p.spent;delete p.infiltrating}
        if(board.cost&&board.turn.round>=3){
          const {history}=board.cost,turn=board.turn.passed;
          if(history.length<1000&&!history.some(row=>row.turn===turn))
            history.push({turn,owners:battle.control(board)});
        }
        const {w,h,pieces,fallen,reserves,sceneRef,sceneName,sceneNotes,showGrid,landscape,groundColor,bonus}=board;
        board.checkpoint=structuredClone({w,h,pieces,fallen,reserves,sceneRef,sceneName,sceneNotes,showGrid,landscape,groundColor,bonus});
        board.turn=battle.nextTurn(board.turn);
        battle.rememberFlyers(board);
        break;
      }
      case "bonus":
        if(!battle.sides.includes(d.side)||!valid(d.value,-99999,99999))return false;
        board.bonus??={a:0,b:0};
        board.bonus[d.side]=d.value;
        break;
      case "objective":{
        const p=board.pieces.find(p=>p.id===d.id&&p.kind==="marker"&&p.token==="Objetivo");
        if(!p||!["a","b","n"].includes(d.side)||!valid(d.reward,0,99999))return false;
        Object.assign(p,{side:d.side,reward:d.reward});
        break;
      }
      case "settle":{
        const t=board.turn,rows=(t.fire||[]).filter(r=>r.phase===t.phase&&!r.closed&&r.target===d.unit);
        if(!rows.length||typeof d.text!=="string"||!d.text.trim()||d.text.length>240||board.notes?.length>=200)return false;
        for(const row of rows){row.pending=false;row.closed=true}
        (board.notes??=[]).push(battle.note(t,d.text,"note"));
        break;
      }
      case "note":
        if(typeof d.text!=="string"||!d.text.trim()||d.text.length>240||board.notes?.length>=200||
          !["note","phase","turn","next"].includes(d.until))return false;
        board.notes??=[];
        board.notes.push(battle.note(board.turn,d.text.trim(),d.until));
        break;
      case "removeNote":
        if(!board.notes||!valid(d.index,0,board.notes.length-1))return false;
        board.notes.splice(d.index,1);
        break;
      default:return false;
    }
    board.sequence=op.sequence;
    return true;
  }
  return {event,apply,preview};
}
if(typeof module!=="undefined")module.exports=createActions;
