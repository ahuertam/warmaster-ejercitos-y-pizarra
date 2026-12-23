"use strict";
// Simula a un rival que acepta cada propuesta, como hacían las pruebas con el confirm nativo.
// Con window.manualProposals=true la prueba responde a mano.
module.exports=page=>page.addInitScript(()=>{
  document.addEventListener("DOMContentLoaded",()=>{
    const box=document.getElementById("proposal");
    if(box)new MutationObserver(()=>{
      if(!box.hidden&&!window.manualProposals)setTimeout(()=>document.getElementById("proposal-yes").click(),50);
    }).observe(box,{attributes:true,attributeFilter:["hidden"]});
  });
});
