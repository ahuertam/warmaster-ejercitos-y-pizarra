"use strict";
// Un hechizo por hechicero y fase, salvo tras Teletransporte con éxito.
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url);await page.click("#tab-board");
  const result=await page.evaluate(()=>{
    loadBoard({w:120,h:90,nombre:"Magia",pieces:[mkPiece({id:"w",army:"empire",tipo:"Hechicero",label:"Mago",x:60,y:60,character:true}),
      mkPiece({id:"t",army:"empire",tipo:"Infantería",label:"Blanco",x:60,y:30,side:"b",rot:180})]});
    board.turn.phase=1;
    const context=currentContext(),cast=(id,n)=>board.rolls.unshift({dados:[6],objetivo:2,exitos:1,success:true,context,cuando:String(n),
      spell:{army:"empire",id,modifier:0,from:"Mago (60.0, 60.0) cm",to:"Blanco (60.0, 30.0) cm"}});
    document.querySelector('[data-tool="spell"]').click();origin=board.pieces[0];
    const fresh=castAgain();cast("teleport",1);
    const teleported=castAgain();cast("ball-of-flame",2);
    return [fresh,teleported,castAgain()];
  });
  assert.deepEqual(result,[false,false,true]);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Un hechizo por fase y Teletransporte OK");
};
