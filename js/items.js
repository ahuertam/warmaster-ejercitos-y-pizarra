"use strict";
// Objetos mágicos de Warmaster Revolution (reglamento, sección Magia). Traducción propia.
// Cada unidad de infantería, caballería o carros y cada personaje puede llevar un objeto.
// Cada objeto aparece una sola vez por ejército. cost(perfil) devuelve los puntos o null si no puede llevarlo.
const MAGIC=(()=>{
  // Voladores de tipo infantería o caballería (el resto son monstruos o máquinas, ya excluidos).
  const FLYING=["Birdmen","Birdmen of Catrazza","Tengu","Magic Carpets","Valkyries","Warhawk Riders","Giant Eagles","Pegasus Knights","Dragon Rider","Terradons","Carrion","Fell Bats","Harpies","Daemon Flyers"];
  const CHARACTERS=["General","Héroe","Hechicero"];
  const attacks=p=>parseInt(String(p.ataques||"").replace(/^\+/,""),10)||0;
  const armour=p=>{const m=String(p.armadura||"").match(/^(\d)\+/);return m?+m[1]:0};
  const hits=p=>parseInt(p.impactos,10)||0;
  const troop=p=>["Infantería","Caballería","Carro"].includes(p.tipo)&&!FLYING.includes(p.en);
  const character=p=>CHARACTERS.includes(p.tipo);
  // Estandartes graduados por ataques: superior (4 o más), mayor (3) o menor (2).
  const byAttacks=(sup,maj,min)=>p=>!troop(p)?null:attacks(p)>=4?sup:attacks(p)===3?maj:attacks(p)===2?min:null;
  const weapon=points=>p=>troop(p)||character(p)?points:null;
  const general=points=>p=>p.tipo==="General"?points:null;
  const wizard=points=>p=>p.tipo==="Hechicero"?points:null;
  const binder=points=>p=>p.tipo==="Hechicero"||p.en==="Runesmith"?points:null;
  const noElves=points=>(p,army)=>p.tipo==="General"&&!["high-elves","dark-elves"].includes(army)?points:null;
  const list=[
    {id:"battle-banner",kind:"standard",en:"Battle Banner",es:"Estandarte de batalla",cost:byAttacks(30,20,15),
      fx:"+1 ataque en combate por peana. Por cada peana retirada, 1D6: con 1-3 se pierde.",
      fxEn:"+1 close combat Attack per stand. For each stand removed, roll a D6: on 1-3 it is lost."},
    {id:"banner-of-shielding",kind:"standard",en:"Banner of Shielding",es:"Estandarte de protección",
      cost:p=>!troop(p)?null:armour(p)===5?30:armour(p)===6||!armour(p)?20:null,
      fx:"Mejora la armadura en 1 (5+ pasa a 4+). Se pierde como el estandarte de batalla.",
      fxEn:"Armour improves by 1 (5+ becomes 4+). Lost like the Battle Banner."},
    {id:"banner-of-fortitude",kind:"standard",en:"Banner of Fortitude",es:"Estandarte de fortaleza",
      cost:p=>troop(p)&&hits(p)===3?30:null,
      fx:"+1 impacto por peana. Se pierde como el estandarte de batalla.",fxEn:"+1 Hit per stand. Lost like the Battle Banner."},
    {id:"banner-of-steadfastness",kind:"standard",en:"Banner of Steadfastness",es:"Estandarte de firmeza",
      cost:p=>!troop(p)?null:armour(p)===4?15:armour(p)===5?10:armour(p)===6||!armour(p)?5:null,
      fx:"Ignora un impacto de disparo por turno tras las salvaciones, también de hechizos. Se pierde como el estandarte de batalla.",
      fxEn:"Ignores one shooting hit per turn after saves, spells included. Lost like the Battle Banner."},
    {id:"banner-of-fortune",kind:"standard",en:"Banner of Fortune",es:"Estandarte de la fortuna",cost:byAttacks(15,10,5),
      fx:"Una vez por batalla, repite todos los dados de ataque de la unidad en disparo o combate.",
      fxEn:"Once per battle, re-roll all the unit's Attack dice in shooting or combat."},
    {id:"sword-of-destruction",kind:"weapon",en:"Sword of Destruction",es:"Espada de destrucción",cost:weapon(10),
      fx:"Una unidad enemiga en contacto repite una salvación superada en cada ronda.",
      fxEn:"One touching enemy unit re-rolls one successful save each round."},
    {id:"sword-of-fate",kind:"weapon",en:"Sword of Fate",es:"Espada del destino",cost:weapon(5),
      fx:"+1 ataque a una peana en la primera ronda de su primer combate. Una vez por batalla.",
      fxEn:"+1 Attack to one stand in the first round of its first combat. Once per battle."},
    {id:"sword-of-cleaving",kind:"weapon",en:"Sword of Cleaving",es:"Espada hendedora",cost:weapon(10),
      fx:"Repite un dado de ataque fallado en cada ronda de combate.",fxEn:"Re-roll one failed Attack die each combat round."},
    {id:"sword-of-might",kind:"weapon",en:"Sword of Might",es:"Espada de poder",cost:weapon(10),
      fx:"+1 ataque a una peana (+1 en total).",fxEn:"+1 Attack to one stand (+1 in total)."},
    {id:"crown-of-command",kind:"device",en:"Crown of Command",es:"Corona de mando",cost:general(70),
      fx:"La primera orden de cada turno puede usar Mando 10 sin penalizaciones. Si esa orden falla con 11 o 12, deja de funcionar.",
      fxEn:"The first order each turn may use Command 10 with no penalties. If that order fails on 11 or 12, it stops working."},
    {id:"helm-of-dominion",kind:"device",en:"Helm of Dominion",es:"Yelmo de dominio",cost:general(40),
      fx:"Mando +1 (máximo 10) durante un turno de la batalla, declarado al empezarlo.",
      fxEn:"Command +1 (max 10) for one turn of the battle, declared at its start."},
    {id:"orb-of-majesty",kind:"device",en:"Orb of Majesty",es:"Orbe de majestad",cost:noElves(30),
      fx:"Una vez por batalla, repite una orden fallada con Mando 8.",fxEn:"Once per battle, re-roll one failed order with Command 8."},
    {id:"ring-of-magic",kind:"device",en:"Ring of Magic",es:"Anillo de magia",cost:wizard(30),
      fx:"Lanza un hechizo con 2+. Una vez por batalla. No se combina con otra bonificación de lanzamiento.",
      fxEn:"Casts a spell on a 2+. Once per battle. Does not combine with another casting bonus."},
    {id:"staff-of-spellbinding",kind:"device",en:"Staff of Spellbinding",es:"Báculo de atadura",cost:binder(30),
      fx:"Si un hechicero rival falla un lanzamiento, 1D6: con 4+ queda atado y lanza con −1 en adelante. Un solo uso con éxito.",
      fxEn:"If an enemy Wizard fails a cast, roll a D6: on 4+ he is spellbound and casts at −1 from then on. One successful use."},
    {id:"sceptre-of-sovereignty",kind:"device",en:"Sceptre of Sovereignty",es:"Cetro de soberanía",cost:noElves(20),
      fx:"Ignora una pifia (doble 6) del general u otro personaje del ejército.",
      fxEn:"Ignore one blunder (double 6) by the General or another army character."},
    {id:"scroll-of-dispelling",kind:"device",en:"Scroll of Dispelling",es:"Pergamino de disipación",cost:binder(20),
      fx:"Disipa un hechizo rival con 2+. Una vez por batalla. Un herrero rúnico puede usarlo tras fallar su tirada.",
      fxEn:"Dispels an enemy spell on a 2+. Once per battle. A Runesmith may use it after failing his roll."},
    {id:"wand-of-power",kind:"device",en:"Wand of Power",es:"Varita de poder",cost:wizard(10),
      fx:"+1 al lanzamiento de un hechizo, declarado antes de tirar; un 1 sigue fallando. Una vez por batalla.",
      fxEn:"+1 to one casting roll, declared before rolling; a 1 still fails. Once per battle."},
    {id:"rod-of-repetition",kind:"device",en:"Rod of Repetition",es:"Vara de repetición",cost:wizard(10),
      fx:"Tras un lanzamiento con éxito, lanza otro hechizo. Una vez por batalla.",
      fxEn:"After a successful cast, cast another spell. Once per battle."}
  ];
  const byId=Object.fromEntries(list.map(i=>[i.id,i]));
  // Puntos del objeto para un portador del ejército indicado, o null si no puede llevarlo.
  function price(id,profile,army){
    const item=byId[id];
    return item&&profile?item.cost(profile,army):null;
  }
  return {list,byId,price,troop,character};
})();
if(typeof module!=="undefined")module.exports=MAGIC;
