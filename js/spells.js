"use strict";
// Efectos de los hechizos según las fichas de Warmaster Revolution 2.26. Traducción propia.
// until: cuándo revisar el efecto (turn = fin de este turno, next = fin del turno rival siguiente,
// note = toda la batalla). attacks: ataques por unidad afectada, armour normal/ignore y drive (retroceso).
const SPELLS=(()=>{
  const bolt={attacks:3,armour:"ignore",drive:true,en:"3 shooting attacks with no armour save. Drive back allowed. Needs line of sight to an unengaged target.",fx:"3 ataques de disparo sin tirada de armadura. Admite retroceso. Necesita visión y un blanco que no esté combatiendo."};
  const line={attacks:3,armour:"normal",drive:true,en:"3 shooting attacks on each unit under the line, friends too. Armour applies. Unengaged units are driven back; engaged ones carry hits into combat.",fx:"3 ataques de disparo contra cada unidad bajo la línea, también aliadas. Con armadura. Retroceso si no combate; si combate, los impactos pasan al combate."};
  const move={en:"Moves an unengaged unit as if it had an order. No brigade or supporting charge. Joined characters stay with it.",fx:"Mueve una unidad que no combate como si recibiera una orden. Sin brigada ni carga de apoyo. Los personajes unidos permanecen."};
  const curse={until:"next",en:"Half pace, charges included. All its enemies count as terrifying (−1 Attack). Undead and Daemons are immune.",fx:"Medio paso, también al cargar. Todos sus enemigos causan terror (−1 ataque). No afecta a no muertos ni demonios.",remind:"Retirar al terminar el turno rival"};
  const halt={until:"next",en:"Cannot charge. If engaged, cannot pursue or advance.",fx:"No puede cargar. Si combate, no persigue ni avanza.",remind:"Retirar al terminar el turno rival"};
  const fog={until:"next",en:"Enemy units within 30 cm of the Wizard suffer −1 Command per order.",fx:"Las unidades enemigas a 30 cm del hechicero sufren −1 al mando por orden.",remind:"Comprobar los 30 cm en cada orden"};
  const terror={until:"turn",en:"The unit causes terror during the Combat phase.",fx:"La unidad causa terror durante la fase de combate."};
  const defend={until:"next",en:"Unengaged infantry counts as defended even in the open.",fx:"Infantería que no combate: cuenta como defendida aunque esté en campo abierto.",remind:"Termina si la unidad mueve"};
  const fervour={until:"turn",en:"The Wizard's engaged unit: +1 Attack per stand, characters included, in the next combat.",fx:"La unidad del hechicero en combate: +1 ataque por peana, personajes incluidos, en el combate siguiente."};
  const frenzy={until:"turn",en:"Engaged unit: bonus attacks from D6 rolled one at a time, at most one per stand. A repeated value hits the unit itself.",fx:"Unidad en combate: ataques extra con 1D6 tirados de uno en uno, uno por peana como máximo. Un valor repetido impacta a la propia unidad."};
  const weaken={until:"turn",en:"Engaged unit: −1 Attack per stand, characters included, in the next combat.",fx:"Unidad en combate: −1 ataque por peana, personajes incluidos, en el combate siguiente."};
  const raise={until:"note",en:"A 3-stand Skeleton unit touching the enemy or supporting. Fails if it does not fit. Once per engagement and turn.",fx:"Una unidad de 3 peanas de esqueletos en contacto con el enemigo o apoyando. Falla si no caben. Una vez por combate y turno.",remind:"No cuenta para ruptura ni puntos de victoria"};
  const twice={until:"turn",en:"Unengaged missile troops may shoot twice this turn. The second shot is −1 to hit.",fx:"Tropas de proyectiles que no combaten pueden disparar dos veces este turno. El segundo disparo, −1 para impactar."};
  const gerroff={en:"An unengaged unit is driven back 1D6×5 cm towards its own edge. It does not rout.",fx:"Unidad que no combate retrocede 1D6×5 cm hacia su borde. No se desbanda.",remind:"Si sale de la mesa, tirar salida de mesa"};
  const s=(es,e)=>({es,...e});
  return {
    "ball-of-flame":s("Bola de fuego",line),"voice-of-command":s("Voz de mando",move),
    "weird-enchantment":s("Encantamiento extraño",curse),
    "teleport":s("Teletransporte",{en:"The Wizard is placed anywhere, may join or leave a unit, then casts another different spell.",fx:"El hechicero se coloca en cualquier punto, puede unirse o dejar una unidad y lanza otro hechizo distinto."}),
    "raise-dead":s("Alzar a los muertos",raise),
    "touch-of-death":s("Toque de muerte",{en:"3 attacks on an enemy unit touching the Wizard's unit. Armour applies. Hits carry into the first round.",attacks:3,armour:"normal",drive:false,fx:"3 ataques contra una unidad enemiga en contacto con la del hechicero. Con armadura. Los impactos pasan al primer asalto."}),
    "doom-and-despair":s("Fatalidad y desesperación",halt),"death-bolt":s("Rayo de muerte",bolt),
    "boon-of-chaos":s("Don del Caos",fervour),"anger-of-the-gods":s("Ira de los dioses",fog),
    "rage-of-chaos":s("Furia del Caos",frenzy),"curse-of-chaos":s("Maldición del Caos",bolt),
    "foot-of-gork":s("Pie de Gork",{en:"6 attacks on an unengaged unit, no line of sight needed. Armour applies. No drive back.",attacks:6,armour:"normal",drive:false,fx:"6 ataques contra una unidad que no combate, sin necesidad de visión. Con armadura. Sin retroceso."}),
    "gotcha":s("¡Te pillé!",line),"gerroff":s("¡¡¡Fuera!!!",gerroff),
    "waagh":s("¡Waagh!",{en:"Engaged Orc or Goblin unit (not Trolls, Ogres or Giants): +1 Attack per stand in the next combat.",until:"turn",fx:"Unidad orca o goblin en combate (no trolls, ogros ni gigantes): +1 ataque por peana en el combate siguiente."}),
    "storm-of-stone":s("Tormenta de piedra",{en:"3 attacks on every enemy unit within 30 cm. Armour applies. No drive back; engaged units carry hits.",attacks:3,armour:"normal",drive:false,fx:"3 ataques contra cada unidad enemiga a 30 cm. Con armadura. Sin retroceso; si combate, los impactos pasan al combate."}),
    "light-of-battle":s("Luz de batalla",{en:"Every friendly unit within 30 cm: +1 Attack in the next combat, allocated per round.",until:"turn",fx:"Cada unidad aliada a 30 cm: +1 ataque en el combate siguiente, a repartir por asalto."}),
    "heavens-fire":s("Fuego del cielo",twice),
    "hail-of-destruction":s("Granizo de destrucción",bolt),
    "runesmith":s("Antimagia",{en:"Dispels on 4+ a spell cast within 50 cm. One attempt per spell.",fx:"Disipa con 4+ un hechizo lanzado a 50 cm o menos. Un intento por hechizo."}),
    "anvil":s("Yunque",{en:"Anvil of Doom effect according to its upgrade.",fx:"Efecto del Yunque del Destino según su mejora."}),
    "wither":s("Marchitar",weaken),"warp-lightning":s("Rayo de disformidad",bolt),
    "death-frenzy":s("Frenesí mortal",frenzy),
    "plague":s("Plaga",{en:"6 attacks on an unengaged unit, no line of sight needed. Armour applies. No drive back.",attacks:6,armour:"normal",drive:false,fx:"6 ataques contra una unidad que no combate, sin necesidad de visión. Con armadura. Sin retroceso."}),
    "gaze-of-sotek":s("Mirada de Sotek",bolt),"mazdamundis-revenge":s("Venganza de Mazdamundi",halt),
    "wings-of-the-jungle":s("Alas de la jungla",{en:"Moves the Shaman's unengaged unit as if it had an order. The Shaman goes with it.",fx:"Mueve la unidad del chamán, que no combate, como si recibiera una orden. El chamán la acompaña."}),
    "shield-of-the-old-ones":s("Escudo de los Ancestrales",{en:"Engaged unit: Armour +1, to 4+ at most.",until:"turn",fx:"Unidad en combate: armadura +1, hasta 4+ como máximo."}),
    "shield-of-combat":s("Escudo de combate",{en:"The Enchantress's unit re-rolls failed armour saves in combat.",until:"next",fx:"La unidad de la hechicera repite las tiradas de armadura fallidas en combate.",remind:"Retirar al terminar el turno rival"}),
    "eerie-mist":s("Niebla inquietante",{en:"Cannot use initiative. Orders to the unit or its brigade suffer −1.",until:"next",fx:"No puede usar la iniciativa. Las órdenes a la unidad o a su brigada sufren −1.",remind:"Retirar al terminar el turno rival"}),
    "aerial-shield":s("Escudo aéreo",{en:"Enemies shooting at the unit suffer −1 to hit, never worse than 6+.",until:"next",fx:"Quien dispare a la unidad sufre −1 para impactar, nunca peor que 6+.",remind:"Hasta la siguiente fase de disparo propia"}),
    "ladys-favour":s("Favor de la Dama",move),
    "monster-bear":s("¡Oso monstruoso!",{en:"The Wizard's engaged unit causes terror. The Wizard gains +2 Attacks (+4 the Tzarina).",until:"turn",fx:"La unidad del hechicero en combate causa terror. El hechicero gana +2 ataques (+4 la zarina)."}),
    "icy-blast":s("Ráfaga helada",bolt),"chill":s("Escalofrío",weaken),
    "freeze":s("Congelar",{en:"Roll 1D6. If it beats the unit's Hits, one stand is destroyed. No drive back.",fx:"Tira 1D6. Si supera los impactos de la unidad, destruye una peana. Sin retroceso."}),
    "doom-bolt":s("Rayo de condenación",line),
    "black-horror":s("Horror negro",{en:"4 attacks with no armour on a visible unengaged unit. No drive back.",attacks:4,armour:"ignore",drive:false,fx:"4 ataques sin armadura contra una unidad visible que no combate. Sin retroceso."}),
    "dominion":s("Dominio",halt),
    "soul-stealer":s("Robaalmas",{en:"3 attacks on a unit touching the Sorceress's unit. Armour counts as 0. Hits carry into the first round.",attacks:3,armour:"ignore",drive:false,fx:"3 ataques contra una unidad en contacto con la de la hechicera. La armadura cuenta como 0. Los impactos pasan al primer asalto."}),
    "summon-daemons":s("Invocar demonios",{en:"A 3-stand Daemon unit that lost 1 or 2 stands regains one in formation.",fx:"Una unidad de 3 demonios que ha perdido 1 o 2 peanas recupera una en formación."}),
    "daemonic-rage":s("Furia demoníaca",{en:"Every friendly unit within 30 cm: +1 Attack in the next combat, allocated per round.",until:"turn",fx:"Cada unidad aliada a 30 cm: +1 ataque en el combate siguiente, a repartir por asalto."}),
    "sorcerous-blast":s("Explosión hechicera",bolt),
    "frenzy-of-chaos":s("Frenesí del Caos",{en:"Engaged unit re-rolls failed attacks. A re-roll is never re-rolled.",until:"turn",fx:"Unidad en combate: repite los ataques fallidos. Nunca se repite una repetición."}),
    "vanhels-danse-macabre":s("Danza macabra de Vanhel",{en:"Moves a unit within 40 cm, not Ghouls, as if it had an order. No supporting charge.",fx:"Mueve una unidad a 40 cm, salvo necrófagos, como si recibiera una orden. Sin carga de apoyo."}),
    "curse-of-years":s("Maldición de los años",{en:"6 attacks on a unit touching the Wizard's unit. Armour applies. Hits carry into the first round.",attacks:6,armour:"normal",drive:false,fx:"6 ataques contra una unidad en contacto con la del hechicero. Con armadura. Los impactos pasan al primer asalto."}),
    "sand-storm":s("Tormenta de arena",fog),
    "mirage":s("Espejismo",{en:"An extra Araby unit more than 20 cm from the enemy is an illusion. It cannot move or fight. No other spell while it lasts.",until:"note",fx:"Una unidad adicional de Araby a más de 20 cm del enemigo es una ilusión. No mueve ni combate. No se lanza otro hechizo mientras dure.",remind:"Desaparece al contactar el enemigo"}),
    "sunstrike":s("Golpe solar",line),
    "curse-of-the-djinn":s("Maldición del djinn",{en:"The target re-rolls successful armour saves in the next combat. Cast on 5+ with the Djinn.",until:"turn",fx:"El blanco repite las tiradas de armadura superadas en el combate siguiente. Con el djinn se lanza con 5+."}),
    "tooth-cracker":s("Rompedientes",{en:"Unengaged unit: not driven back by shooting until your next turn and not confused until your next Command phase.",until:"next",fx:"Unidad que no combate: no retrocede por disparos hasta tu siguiente turno ni queda confundida hasta tu siguiente fase de mando."}),
    "bone-cruncher":s("Trituhuesos",bolt),"bull-gorger":s("Tragatoros",fervour),
    "troll-guts":s("Tripas de troll",{en:"Engaged unit: Hits +1 until the end of the next combat.",until:"turn",fx:"Unidad en combate: impactos +1 hasta el final del combate siguiente.",remind:"Aplicar los impactos pendientes al terminar"}),
    "downpour":s("Aguacero",fog),"storm-of-hail":s("Tormenta de granizo",bolt),
    "mists-of-albion":s("Brumas de Albión",defend),
    "summon-fenbeast":s("Invocar bestia del pantano",{en:"Places a free Fenbeast. No orders until the next turn.",until:"note",fx:"Coloca una bestia del pantano sin coste. No recibe órdenes hasta el turno siguiente.",remind:"No puede haber más bestias que druidas"}),
    "mork-save-uz":s("¡Mork, sálvanoz!",{en:"The unit has a 5+ save until the start of its next turn. Use the better one.",until:"next",fx:"La unidad tiene armadura 5+ hasta el inicio de su siguiente turno. Usa la mejor."}),
    "brain-busta":s("Revientasesos",bolt),
    "waaagh":s("¡Waaagh!",{en:"Engaged Goblin unit, also Squigs, Wolf Riders, chariots and Pump Wagons: +1 Attack per stand in the next combat.",until:"turn",fx:"Unidad goblin en combate, también garrapatos, jinetes de lobo, carros y Pump Wagons: +1 ataque por peana en el combate siguiente."}),
    "sanctuary":s("Santuario",{en:"The Priest's unit counts as defended, or fortified if already defended. Cavalry included.",until:"next",fx:"La unidad del sacerdote cuenta como defendida, o fortificada si ya lo estaba. Incluye caballería.",remind:"Termina si la unidad mueve o el sacerdote se va"}),
    "doctrine-of-sigmar":s("Doctrina de Sigmar",move),"holy-fervour":s("Fervor sagrado",fervour),
    "divine-curse":s("Maldición divina",curse),
    "flaming-hand":s("Mano llameante",{en:"3 attacks on a unit touching the Sorcerer's unit. Armour applies. Hits carry into the first round.",attacks:3,armour:"normal",drive:false,fx:"3 ataques contra una unidad en contacto con la del hechicero. Con armadura. Los impactos pasan al primer asalto."}),
    "volcanic-eruption":s("Erupción volcánica",{en:"3 attacks on every enemy unit within 30 cm. Armour applies. No drive back; engaged units carry hits.",attacks:3,armour:"normal",drive:false,fx:"3 ataques contra cada unidad enemiga a 30 cm. Con armadura. Sin retroceso; si combate, los impactos pasan al combate."}),
    "word-of-fear":s("Palabra de miedo",terror),"meteor-storm":s("Tormenta de meteoros",line),
    "tree-singing":s("Canto de los árboles",defend),"twilight-host":s("Hueste del crepúsculo",terror),
    "call-of-the-hunt":s("Llamada de la cacería",{en:"The unengaged unit must charge the nearest visible enemy. Immune to stand and shoot.",until:"turn",fx:"La unidad, que no combate, debe cargar al enemigo visible más cercano. No sufre disparos contra la carga."}),
    "fury-of-the-forest":s("Furia del bosque",{en:"3 shooting attacks on every enemy within 10 cm of the woods. No armour if a stand is wholly inside the woods.",attacks:3,armour:"normal",drive:true,fx:"3 ataques de disparo contra cada enemigo a 10 cm del bosque. Sin armadura si una peana está entera en el bosque."}),
    "traitor-kin":s("Parientes traidores",{en:"Cavalry, chariots or monsters: no initiative and −1 to their orders.",until:"next",fx:"Caballería, carros o monstruos: no usan la iniciativa y sus órdenes sufren −1.",remind:"Retirar al terminar el turno rival"}),
    "hunting-for-gore":s("Cacería sangrienta",move),"chaos-bolt":s("Rayo del Caos",bolt),
    "power-of-herd":s("Poder de la manada",{en:"Engaged Gors, Ungors and Centigors: +1 Attack per stand in the first following combat. Not when advancing.",until:"turn",fx:"Gors, ungors y centigors en combate: +1 ataque por peana en el primer combate siguiente. No al avanzar."}),
    "aspect-of-wulfen":s("Aspecto de Wulfen",terror),"thunder-of-fowor":s("Trueno de Fo’Wor",line),
    "eye-of-the-raven":s("Ojo del cuervo",{en:"The Norse player may re-roll one die until the end of his next Command phase. Never a re-roll.",until:"next",fx:"El jugador nórdico puede repetir un dado hasta el final de su siguiente fase de mando. Nunca una repetición.",remind:"Comprobar si ya se ha usado la repetición"}),
    "spite-of-lowkey":s("Rencor de Low’Key",{en:"Enemy characters within 30 cm rolling a double on an order blunder, except the General.",until:"next",fx:"Los personajes enemigos a 30 cm que saquen dobles en una orden cometen una pifia, salvo el general."}),
    "glory-of-cathay":s("Gloria de Catay",twice),"lion-dogs-attack":s("Ataque de los perros león",halt),
    "ferocity-of-tigers":s("Ferocidad de los tigres",{en:"Engaged unit: +1 Attack per stand and immune to terror in the next combat.",until:"turn",fx:"Unidad en combate: +1 ataque por peana e inmune al terror en el combate siguiente."}),
    "tranquility-of-heaven":s("Tranquilidad celestial",{en:"Friendly units within 15 cm of the Wizard are immune to terror.",until:"next",fx:"Las unidades aliadas a 15 cm del hechicero son inmunes al terror.",remind:"Retirar al terminar el turno rival"}),
    "shugenja":s("Antimagia",{en:"Dispels on 4+ a spell cast within 50 cm. One attempt per spell.",fx:"Disipa con 4+ un hechizo lanzado a 50 cm o menos. Un intento por hechizo."}),
    "shrine":s("Santuario",{en:"Shrine effect according to its upgrade.",fx:"Efecto del santuario según su mejora."})
  };
})();
if(typeof module!=="undefined")module.exports=SPELLS;
