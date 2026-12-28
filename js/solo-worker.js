"use strict";
// Calcula el turno de la máquina fuera del hilo de la interfaz, con el mismo motor que Node.
self.window=self;
importScripts("data.js","geometry.js","battle.js","assist.js","spells.js","actions.js","solo.js");
self.onmessage=({data})=>{
  try{
    const steps=[];
    const result=solo.playTurn(data.board,data.seats,{...data.options,steps});
    self.postMessage({id:data.id,ok:true,board:data.board,steps,pending:result.pending,question:result.question});
  }catch(err){self.postMessage({id:data.id,ok:false,message:String(err?.message||err)})}
};
