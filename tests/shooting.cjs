const assert=require("node:assert/strict");
module.exports=async function shooting(browser,url){
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",error=>{console.log(error);errors.push(error.message)});
  page.setDefaultTimeout(9000);
  const tap=sel=>page.tap(sel);
  const shot=async n=>{if(process.env.WM_PREVIEW)await page.screenshot({path:process.env.WM_PREVIEW+n+".png"})};
  await page.goto(url);
  await tap("#tab-board");
  await page.evaluate(()=>loadBoard({w:120,h:90,nombre:"Tiro",pieces:[
    mkPiece({id:"bows",army:"empire",tipo:"Infantería",label:"Ballesteros",x:60,y:57,stands:3,points:55}),
    mkPiece({id:"target",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:29,stands:3,side:"b",rot:180})]}));
  await tap('[data-id="bows"]');
  assert.match(await page.textContent("#strip-stats"),/3\/1/);
  await shot("profile-phone");
  await tap("#profile-open");assert.match(await page.textContent("#profile-dialog"),/Armadura/);
  await tap("#profile-dialog [data-close]");
  await tap("#shoot-open");await tap('[data-id="target"]');
  assert.match(await page.textContent("#shot-summary"),/3\/3/);
  await shot("shot-phone");
  await tap("#language");await tap('[data-locale="en"]');await shot("shot-en");await tap("#language");await tap('[data-locale="es"]');
  await tap("#shot-review");
  assert.equal(await page.inputValue("#shot-dice"),"3");
  // Esta primera salva falla para que solo cuenten los tres impactos posteriores del hechizo.
  await page.evaluate(()=>{Math.random=()=>0});
  await tap("#shot-fire");
  assert.equal(await page.locator(".die").count(),3);
  assert.equal(await page.evaluate(()=>archive.read(JSON.parse(archive.write(board))).rolls[0].shot.distance),26);
  await page.evaluate(()=>hideRoll());
  await tap("#shot-close");
  await tap("#magic-open");
  await tap('[data-id="target"]');
  assert.equal(await page.isEnabled("#spell-cast"),true);
  assert.match(await page.textContent("#spell-name option:checked"),/^Bola de fuego \(Ball of Flame\)/);
  assert.match(await page.textContent("#spell-effect"),/3 ataques de disparo/);
  await page.evaluate(()=>{Math.random=()=>.99});
  await tap("#spell-cast");await tap("#cast-confirm");
  assert.equal(await page.evaluate(()=>board.rolls[0].spell.from.startsWith("Ballesteros")),true);
  await page.evaluate(()=>hideRoll());
  // Tras un lanzamiento con éxito: ataques del hechizo y recordatorio de los efectos que duran.
  assert.equal(await page.textContent("#spell-attacks"),"Ataques 3D6 · 4+");
  await tap("#spell-attacks");
  // Contra una unidad enemiga, el hechizo sigue el flujo del disparo: armadura y retroceso.
  assert.equal(await page.evaluate(()=>board.rolls[0].shot?.spell),"ball-of-flame");
  assert.match(await page.textContent("#roll-summary"),/^Disparo · Bola de fuego · /);
  const armour=await page.evaluate(()=>board.rolls[0].shot.armour);
  if(armour){
    assert.match(await page.textContent("#defend-save"),/^Tirar armadura · 3D6/);
    await page.evaluate(()=>{Math.random=()=>0});await tap("#defend-save");
  }
  await page.waitForSelector("#spell-drive",{state:"visible"});
  assert.equal(await page.textContent("#spell-drive"),"Retroceso 3D6");
  await tap("#spell-drive");
  assert.equal(await page.evaluate(()=>board.rolls[0].drive?.unit),"target");
  assert.ok(await page.isHidden("#spell-drive"));
  await page.evaluate(()=>{hideRoll();Math.random=()=>.99});
  assert.deepEqual(await page.evaluate(()=>{const d=board.rolls.find(r=>r.shot?.spell&&!r.shot.save);return [d.dados.length,d.objetivo]}),[3,4]);
  assert.ok(await page.isHidden("#spell-attacks"));
  await page.selectOption("#spell-name","2");await tap('[data-id="target"]');
  assert.ok(await page.isHidden("#spell-note"));
  // Con un herrero rúnico rival, el diálogo avisa y el resultado ofrece la dispersión.
  await page.evaluate(()=>{board.pieces.push(mkPiece({id:"rune",army:"dwarfs",tipo:"Héroe",label:"Herrero rúnico",x:110,y:10,side:"b",character:true}));renderBoard(false)});
  await tap("#spell-cast");
  assert.match(await page.textContent("#cast-check"),/disipar con 4\+/);
  await tap("#cast-confirm");
  await page.waitForSelector("#dispel-roll",{state:"visible"});
  await tap("#dispel-roll");await page.evaluate(()=>hideRoll());
  assert.equal(await page.evaluate(()=>board.rolls[0].topic),"dispel");
  assert.match(await page.evaluate(()=>describeRoll(board.rolls[0])),/^Dispersión · \d \/ 4\+ · /);
  await page.evaluate(()=>{board.rolls.shift();board.pieces=board.pieces.filter(p=>p.id!=="rune");renderBoard(false)});
  assert.match(await page.evaluate(()=>describeRoll(board.rolls[0])),/Encantamiento extraño/);
  await tap("#spell-note");
  const note=await page.evaluate(()=>board.notes.at(-1));
  assert.match(note.text,/^Encantamiento extraño \(Weird Enchantment\) → .* · Retirar al terminar el turno rival$/);
  assert.notEqual(note.due,null);assert.ok(await page.isHidden("#spell-note"));
  // Al volver a abrir la plantilla, un lanzamiento anterior no reactiva los botones.
  await page.selectOption("#spell-name","0");
  assert.ok(await page.isHidden("#spell-attacks"),"un lanzamiento anterior no vuelve a tirar ataques");
  // Un rayo que cruza dos unidades enemigas se resuelve unidad a unidad.
  await page.evaluate(()=>{hideRoll();Math.random=()=>.99;
    board.pieces=board.pieces.filter(p=>p.id==="bows");
    board.pieces.push(mkPiece({id:"e1",army:"empire",tipo:"Infantería",label:"Primera",x:60,y:44,stands:3,side:"b",rot:180}),
      mkPiece({id:"e2",army:"empire",tipo:"Infantería",label:"Segunda",x:60,y:34,stands:3,side:"b",rot:180}));
    origin=board.pieces.find(p=>p.id==="bows");aim=null;renderBoard(false)});
  await page.selectOption("#spell-name","0");await tap('[data-id="e1"]');
  await tap("#spell-cast");await tap("#cast-confirm");await page.evaluate(()=>hideRoll());
  assert.match(await page.textContent("#spell-attacks"),/ · Primera/);
  // Señalar otra unidad tras lanzar no cambia el rayo ya fijado.
  await page.evaluate(()=>{aim=mkPiece({id:"far",army:"empire",tipo:"Infantería",x:5,y:85,side:"b"});renderBoard(false)});
  assert.equal(await page.evaluate(()=>spellQueue().enemies.map(p=>p.id).join()),"e1,e2");
  await tap("#spell-attacks");await page.evaluate(()=>hideRoll());
  assert.match(await page.textContent("#spell-attacks"),/ · Segunda/);
  await tap("#spell-attacks");await page.evaluate(()=>hideRoll());
  assert.deepEqual(await page.evaluate(()=>board.rolls.filter(d=>d.shot?.spell).slice(0,2).map(d=>d.shot.target)),["e2","e1"]);
  assert.ok(await page.isHidden("#spell-attacks"));
  await tap("#spell-cancel");
  assert.equal(await page.evaluate(()=>selected),"bows");
  await page.setViewportSize({width:320,height:568});
  await tap('[data-id="bows"]');
  await shot("profile-320");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Cañón contra una columna: el rebote atraviesa las tres peanas.
  await page.setViewportSize({width:375,height:812});
  await page.evaluate(()=>{hideRoll();loadBoard({w:120,h:90,nombre:"Rebote",pieces:[
    mkPiece({id:"gun",army:"empire",tipo:"Artillería",label:"Cañón",x:60,y:70,stands:2,initial:2}),
    mkPiece({id:"col",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:40,stands:3,side:"b",formation:"column"})]})});
  await tap('[data-id="gun"]');await tap("#shoot-open");await tap('[data-id="col"]');
  assert.match(await page.textContent("#tool-help"),/Rebote · /);
  assert.ok(await page.locator('#overlay path[stroke="#ffd36e"]').count()>0,"se dibuja el recorrido");
  await tap("#shot-review");
  const dice=+await page.inputValue("#shot-dice");
  assert.ok(dice>=4,"2 ataques más al menos una peana atravesada · "+dice);
  await page.evaluate(()=>document.getElementById("shot-dialog").close());await tap("#shot-close");
  // Disparo, armadura y retroceso con dados fijados: tres 6, ninguna salvación y retroceso de 18 cm.
  await page.setViewportSize({width:375,height:812});
  await page.evaluate(()=>{hideRoll();loadBoard({w:120,h:90,nombre:"Retroceso",pieces:[
    mkPiece({id:"bows",army:"empire",tipo:"Infantería",label:"Ballesteros",x:60,y:57,stands:3}),
    mkPiece({id:"target",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y:29,stands:3,side:"b",rot:180,defended:true})]})});
  await tap('[data-id="bows"]');await tap("#shoot-open");await tap('[data-id="target"]');
  await tap("#shot-review");assert.equal(await page.inputValue("#shot-hit"),"5","posición defendida");
  await page.evaluate(()=>{Math.random=()=>.99});await tap("#shot-fire");await page.evaluate(()=>hideRoll());
  // Cerrar y reabrir Disparar conserva la armadura pendiente.
  await tap("#shot-close");await tap('[data-id="bows"]');await tap("#shoot-open");
  assert.match(await page.textContent("#shot-review"),/^Armadura/);
  await page.evaluate(()=>{Math.random=()=>0});await tap("#shot-review");await page.evaluate(()=>hideRoll());
  assert.equal(await page.textContent("#shot-drive"),"Retroceso 2D6","la posición defendida ignora un impacto");
  await page.evaluate(()=>{Math.random=()=>.99});await tap("#shot-drive");await page.evaluate(()=>hideRoll());
  const back=await page.evaluate(()=>board.rolls[0]);
  assert.deepEqual(back.drive,{unit:"target",actor:"Alabarderos",ignored:1,full:back.drive.full});
  assert.match(await page.textContent("#dice-result"),/Retroceso · Alabarderos · 12(\.0)? cm · Impactos ignorados 1 · Confundida/);
  assert.ok(await page.isHidden("#shot-drive"),"un solo retroceso por disparo");
  // La medida física también debe verse en el perfil táctil y atravesar el archivo.
  await page.evaluate(()=>{
    hideRoll();
    const u=DATA.ejercitos.find(a=>a.slug==="norse").unidades.find(u=>u.en==="War Mammoth");
    loadBoard({w:120,h:90,nombre:"Mamut",pieces:[
      mkPiece({id:"m",label:u.nombre,army:"norse",x:60,y:57,artId:"norse/war-mammoth",...boardProfile(u)}),
      mkPiece({id:"r",label:"Rival",side:"b",x:60,y:30})]});
  });
  await tap('[data-id="m"]');await tap("#profile-open");
  assert.match(await page.textContent("#profile-dialog"),/4 × 6 cm/);
  await tap("#profile-dialog [data-close]");
  assert.equal(await page.inputValue("#piece-front"),"large");
  assert.deepEqual(await page.evaluate(()=>dims(archive.read(JSON.parse(archive.write(board))).pieces[0])),[4,6]);
  const dimensions=await page.evaluate(()=>{
    const measures=[];
    for(const choice of ["2","4","large"]){
      const size=$("piece-front");size.value=choice;size.dispatchEvent(new Event("change"));
      measures.push(dims(board.pieces.find(p=>p.id==="m")));
    }
    return measures;
  });
  assert.deepEqual(dimensions,[[2,4],[4,2],[4,6]]);
  const weapons=await page.evaluate(()=>{
    const shot=(army,label,y,cover,maneuver)=>{
      const gun=mkPiece({id:"gun",army,tipo:"Artillería",label,x:60,y:60,stands:2,front:2});
      const target=mkPiece({id:"enemy",army:"empire",tipo:"Infantería",label:"Alabarderos",x:60,y,side:"b",stands:3,rot:180,maneuver,...cover});
      loadBoard({w:120,h:90,nombre:"Armas",pieces:[gun,target]});
      origin=board.pieces[0];aim=board.pieces[1];$("shot-range").value=40;
      const plan=shotPlan();
      return [plan.hit,plan.dice,plan.armour,plan.paths.length];
    };
    return [shot("empire","Cañón",35,{defended:true}),shot("empire","Cañón",35,{fortified:true}),
      shot("empire","Cañón",57,{},"order"),shot("high-elves","Lanzavirotes élfico",35,{})];
  });
  assert.deepEqual(weapons,[[4,4,0,2],[5,4,0,2],[4,4,6,0],[4,6,6,0]]);
  await page.evaluate(()=>$("score-open").click());
  await tap("#battle-terms summary");await page.check("#freeze-break");
  await page.selectOption("#concede","a");
  assert.match(await page.textContent("#battle-outcome"),/Victoria · Rojo/);
  await page.selectOption("#concede","");
  assert.equal(await page.textContent("#battle-outcome"),"");
  await tap("#score-dialog [data-close]");
  await page.evaluate(()=>{
    hideRoll();loadBoard({w:120,h:90,nombre:"Mando",pieces:[
      mkPiece({id:"fly",tipo:"Monstruo",label:"Ave",x:60,y:22,pace:100,stands:1}),
      mkPiece({id:"ally",tipo:"General",label:"General",x:60,y:65,character:true}),
      mkPiece({id:"rival",tipo:"Infantería",side:"b",x:99,y:65}),
      mkPiece({id:"bog",kind:"terrain",side:"n",x:20,y:33,terrain:"Granja"})]});
  });
  await page.selectOption("#phase","characters");
  await page.selectOption("#phase","home");
  assert.match(await page.textContent("#toast"),/Paso anterior/);
  await tap('[data-id="fly"]');
  await tap('[data-panel="piece"]');
  await tap("#piece-home");
  assert.equal(await page.inputValue("#event-unit"),"fly");
  await tap("#event-roll");
  await tap("#finish-roll");
  if(await page.isVisible("#finish-roll"))await tap("#finish-roll");
  assert.equal(await page.isEnabled("#event-roll"),false);
  assert.match(await page.textContent("#home-path"),/Distancia final/);
  await tap("#home-go");
  assert.ok(await page.evaluate(()=>board.pieces[0].y>22&&board.turn.flights[0].used));
  await tap('[data-id="bog"]');
  await tap('[data-panel="piece"]');
  await page.selectOption("#terrain-treatment","Pantano (tabla)");
  assert.match(await page.textContent("#terrain-effects"),/FAQ/);
  assert.equal(await page.inputValue("#terrain-type"),"Granja");
  await tap("#language");await tap('[data-locale="en"]');
  assert.equal(await page.textContent('#phase option[value="characters"]'),"Move characters");
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Perfil táctil, disparo por peana y magia desde la unidad OK");
};
