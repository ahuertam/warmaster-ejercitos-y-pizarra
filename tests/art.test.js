const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const data=require("../data/armies.json");
const art=require("../js/miniatures");
const list=art.catalog(data);
const archive=require("../js/archive")(data);

test("cada perfil con peana tiene una ilustración vectorial reproducible y sin recursos externos",()=>{
  // 335 perfiles con peana y 49 monturas o carros de mando, cada uno con su versión alternativa.
  assert.equal(list.length,768);
  assert.equal(list.filter(a=>a.steed&&!a.alt).length,49);
  assert.ok(list.filter(a=>a.alt).every(a=>list.some(b=>b.id===a.base&&b.shape===a.shape)));
  assert.equal(new Set(list.map(a=>a.id)).size,list.length);
  assert.equal(new Set(list.map(art.draw)).size,list.length);
  assert.deepEqual(list,require("../assets/unidades/catalogo.json"));
  for(const entry of list){
    const svg=art.file(entry);
    assert.equal(fs.readFileSync(path.join(__dirname,"../assets/unidades",entry.id+".svg"),"utf8"),svg);
    assert.doesNotMatch(svg,/<image|<script|href=|NaN|undefined|<text|foreignObject/);
    assert.equal(entry.w/entry.h,{wide:2,tall:.5,large:2/3,round:1}[entry.shape]);
  }
});

test("la identidad de la miniatura sobrevive al cambio de nombre y no admite rutas arbitrarias",()=>{
  const b={w:180,h:120,nombre:"Prueba",turn:require("../js/battle").firstTurn(),fallen:[],rolls:[],
    pieces:[{id:"a",label:"Veteranos",kind:"unit",side:"a",x:40,y:20,rot:0,formation:"line",artId:"empire/halberdiers"}]};
  assert.equal(archive.read(JSON.parse(archive.write(b))).pieces[0].artId,b.pieces[0].artId);
  b.pieces[0].artId="../ajeno.svg";
  assert.throws(()=>archive.write(b));
  delete b.pieces[0].artId;
  assert.doesNotThrow(()=>archive.write(b));
});

test("cada ejército tiene personajes propios: tocado del ejército, capa del general, aura del hechicero",()=>{
  const heroes=list.filter(a=>a.model==="hero"&&!a.alt);
  assert.equal(heroes.length,80);
  // Ningún personaje comparte dibujo con otro, ni siquiera dentro del mismo ejército.
  assert.equal(new Set(heroes.map(art.draw)).size,80);
  const svg=id=>art.draw(list.find(a=>a.id===id));
  assert.match(svg("empire/wizard"),/stroke-dasharray="7 5"/,"aura del hechicero");
  assert.doesNotMatch(svg("empire/hero"),/stroke-dasharray="7 5"/);
  assert.match(svg("dwarfs/runesmith"),/stroke-dasharray="7 5"/,"el herrero rúnico es lanzador");
  // Mismo papel en ejércitos distintos: tocados distintos aunque se ignore el color.
  const shape=s=>s.replace(/#[0-9a-f]{6}/gi,"");
  assert.equal(new Set(heroes.map(e=>shape(art.draw(e)))).size,heroes.length);
  assert.notEqual(shape(svg("empire/general")),shape(svg("bretonnia/general")));
  assert.notEqual(shape(svg("orcs/orc-hero")),shape(svg("orcs/goblin-hero")));
});

test("la anatomía de las tropas cambia aunque se ignore la librea",()=>{
  const forms=ids=>ids.map(id=>art.draw(list.find(e=>e.id===id)).replace(/#[0-9a-f]{6}/gi,""));
  // Mismo armamento entre razas y tipos diferentes dentro de un ejército.
  for(const ids of [
    ["empire/handgunners","dwarfs/handgunners","witch-hunters/handgunners"],
    ["tomb-kings/skeletons","skaven/clanrats","high-elves/spearmen","araby/spearmen"],
    ["orcs/orc-warriors","orcs/ogres","orcs/trolls"],
    ["dogs-of-war/dwarfs","dogs-of-war/ogres","dogs-of-war/swordsmen"],
    ["kislev/bears","kislev/axemen","kislev/horse-archers"],
    ["lizardmen/stegadon","araby/elephants","high-elves/dragon-rider"]
  ])assert.equal(new Set(forms(ids)).size,ids.length);
});

test("cada combinación autorizada de montura y jinete conserva el personaje en ambas series",()=>{
  const rules=require("../js/rules")(data);
  const index=new Map(list.map(e=>[e.id,e]));
  let total=0;
  for(const army of data.ejercitos){
    for(const mount of army.unidades.filter(rules.isMount)){
      const riders=army.unidades.filter(u=>rules.canRide(army.slug,u,mount));
      assert.ok(riders.length);
      const drawings=new Set();
      for(const suffix of ["","-alt"])for(const unit of riders){
        const rider=index.get(art.key(army.slug,unit));
        assert.equal(rider.model,"hero");
        const svg=art.file(index.get(art.key(army.slug,mount)+suffix),rider);
        assert.doesNotMatch(svg,/NaN|undefined|<script|<image/);
        assert.ok(!drawings.has(svg),army.slug+" · "+unit.en+" · "+mount.en);
        drawings.add(svg);total++;
      }
    }
  }
  assert.equal(total,234);
});

test("el bestiario distingue anatomías sin depender del color, del reflejo ni del jinete",()=>{
  const shape=(id,suffix)=>{
    const e=list.find(a=>a.id===id+suffix);
    assert.ok(e,id);
    // Solo comparar trazados, sin colores, posición ni escala de la figura.
    return [...art.draw(e).matchAll(/<path d="([^"]+)"/g)].map(([,d])=>d).join("|");
  };
  for(const suffix of ["","-alt"]){
    for(const ids of [
      ["norse/war-mammoth","araby/elephants","lizardmen/stegadon"],
      ["albion/fenbeast","wood-elves/treeman","albion/giant","orcs/giant"],
      ["high-elves/giant-eagles","tomb-kings/carrion"],
      ["chaos/chaos-spawn","daemons/daemon-beasts","chaos/chaos-hounds","albion/wolfhounds"]
    ])assert.equal(new Set(ids.map(id=>shape(id,suffix))).size,ids.length);
    // Comparar las monturas con el mismo jinete y el mismo esquema de colores.
    const rider=list.find(e=>e.id==="chaos-dwarfs/general");
    assert.ok(rider);
    const mounts=["empire/griffon","bretonnia/hippogriff","high-elves/giant-eagle",
      "chaos-dwarfs/lammasu","chaos-dwarfs/great-taurus","araby/flying-carpet",
      "high-elves/dragon","chaos/chaos-dragon","orcs/wyvern","dark-elves/manticore","cathay/celestial-dragon"];
    const shapes=mounts.map(id=>{
      const e=list.find(a=>a.id===id+suffix);
      return art.draw({...e,army:rider.army},rider).replace(/#[0-9a-f]{6}/gi,"");
    });
    assert.equal(new Set(shapes).size,mounts.length);
  }
});
