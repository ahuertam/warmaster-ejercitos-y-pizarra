#!/usr/bin/env node
// Equilibrio del modo Solo: partidas máquina contra máquina con semilla entre dos niveles.
// Uso: node scripts/solo-balance.cjs [nivel1] [nivel2] [partidas] [puntos]
const data=require("../data/armies.json");
const solo=require("../js/solo"),battle=require("../js/battle"),rules=require("../js/rules")(data);
const [x="veterano",y="recluta",n=40]=[process.argv[2],process.argv[3],+process.argv[4]||undefined];
const points=Number(process.argv[5]||1000);
if(![1000,2000].includes(points)||!Number.isInteger(n)||n<1||x===y||![x,y].every(l=>solo.LEVELS.includes(l)))throw Error("Usa dos niveles distintos, un número de partidas y 1000 o 2000 puntos");
const pairs=[["Imperio","Orcos y Goblins"],["Enanos","Altos Elfos"],["Guerreros del Caos","Imperio"],["Skaven","Bretonia"],["Elfos Oscuros","Hombres Lagarto"],["Kislev","Condes Vampiro"],["Reyes Funerarios","Enanos"],["Altos Elfos","Imperio"],["Skaven","Guerreros del Caos"],["Orcos y Goblins","Bretonia"]];
const wins={[x]:0,[y]:0,empate:0};let ms=0,turns=0,retreats=0,pending=0;
for(let g=0;g<n;g++){
  const seed=1000+g,levels=g%2?{a:y,b:x}:{a:x,b:y},armies=pairs[Math.floor(g/2)%pairs.length];
  const board={w:180,h:120,nombre:"",pieces:[],fallen:[],rolls:[],turn:battle.firstTurn("a"),solo:{cpu:["a","b"],level:x,seed,state:seed,rounds:8}};
  ["a","b"].forEach((side,i)=>{
    const list=solo.generateList(rules,armies[i],points,seed+i);
    const units=solo.arrange(solo.armyUnits(rules,list),levels[side]);
    board.pieces.push(...solo.settle(board,solo.place(board,units,side,{tight:true})));
  });
  solo.deployBrigades(board);
  for(let i=0;i<24&&!board.solo.over;i++){
    const t=Date.now(),r=solo.playTurn(board,["a","b"],{level:levels[board.turn.active]});
    ms+=Date.now()-t;turns++;pending+=r.pending;
  }
  retreats+=board.solo.log.filter(l=>/se retira/.test(l.text)).length;
  const w=board.solo.over?.winner;
  if(!w)wins.empate++;else wins[levels[w]]++;
}
console.log(`${x} contra ${y} · ${n} partidas · ${points} puntos`,wins);
console.log(`Victorias de ${x}: ${(100*wins[x]/n).toFixed(0)} % · ${(ms/turns).toFixed(0)} ms por turno · retiradas colocadas ${(100*(1-pending/Math.max(1,retreats))).toFixed(0)} %`);
