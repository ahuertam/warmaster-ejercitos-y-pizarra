"use strict";
// Los ejemplos de diseño y el catálogo integrado deben coincidir.
const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../data/armies.json");
const rules=require("../js/rules")(data);
const siege=require("../data/asedios.json");
const examples=require("../docs/asedios/compras.json");
const items=[...siege.fortificaciones,...siege.equipo,...siege.artilleria];
const byId=new Map(items.map(item=>[item.id,item]));
const sum=(values,price)=>Object.entries(values).reduce((s,[id,n])=>s+n*price(id),0);

test("Asedios · perfiles enlazados y catálogo sin identificadores duplicados",()=>{
  assert.equal(byId.size,18);
  assert.equal(items.length,byId.size);
  for(const [slug,names] of Object.entries(siege.abrebrechas.perfiles)){
    const army=data.ejercitos.find(a=>a.slug===slug);
    for(const name of names)assert.ok(army.unidades.some(u=>u.en===name),slug+"/"+name);
  }
  for(const item of items)assert.ok(Number.isInteger(item.puntos)&&item.puntos>0);
});

for(const scene of ["brecha","atalaya"])for(const side of ["defensa","ataque"]){
  const key=scene+"-"+side;
  test("Asedios · compra de 2000 puntos en "+key,()=>{
    const list=rules.read(require("../docs/asedios/"+key+".json"));
    assert.equal(list.objetivo,2000);
    assert.deepEqual(rules.review(list),{missing:[],warnings:[]});
    const {compras,portadores={},frente,aceiteEnSecciones=[],dentro,alrededor}=examples[key];
    const spec=siege.escenarios[scene];
    const row=name=>list.unidades.find(u=>u.nombre===name);
    const army=rules.army(list);
    const breachers=siege.abrebrechas.perfiles[army.slug]||[];
    let count=army.unidades.filter(u=>breachers.includes(u.en)).reduce((n,u)=>n+(row(u.nombre)?.cantidad||0),0);
    for(const [id,n] of Object.entries(compras)){
      const item=byId.get(id);
      assert.ok(Number.isInteger(n)&&n>0);
      assert.ok([side,"ambos"].includes(item.lado)&&!item.excluir?.includes(army.slug));
      if(spec.compras)assert.ok(spec.compras[side].includes(id));
      if(siege.artilleria.includes(item))count+=n;
      if(item.max)assert.ok(n<=item.max*2);
    }
    assert.ok(count<=siege.abrebrechas.maxPorMil*2);
    assert.equal(aceiteEnSecciones.length,compras.oil||0);
    assert.equal(new Set(aceiteEnSecciones).size,aceiteEnSecciones.length);
    for(const i of aceiteEnSecciones)assert.ok(i>=1&&i<=(frente?.length||1));
    if(frente){
      assert.equal(frente.reduce((n,id)=>n+byId.get(id).frenteCm,0),52);
      for(const id of new Set([...frente,...Object.keys(compras).filter(k=>k!=="oil")]))
        assert.equal(frente.filter(k=>k===id).length,compras[id]);
    }
    for(const [name,gear] of Object.entries(portadores)){
      assert.equal(row(name).tipo,"Infantería");
      assert.ok(gear.length<=row(name).cantidad);
      for(const id of gear)assert.equal(byId.get(id).asignar,"infanteria");
    }
    for(const item of siege.equipo.filter(i=>i.asignar==="infanteria"))
      assert.equal(Object.values(portadores).flat().filter(id=>id===item.id).length,compras[item.id]||0);
    const extras=sum(compras,id=>byId.get(id).puntos);
    let surcharge=0;
    if(scene==="atalaya"&&side==="defensa"){
      const price=name=>row(name).puntos;
      for(const name of new Set([...Object.keys(dentro),...Object.keys(alrededor)]))
        assert.ok((dentro[name]||0)+(alrededor[name]||0)<=row(name).cantidad);
      assert.ok(Object.values(dentro).reduce((a,b)=>a+b,0)<=spec.maxUnidadesInteriores);
      assert.ok(alrededor["Héroe"]>=spec.minPersonajesGuarnicion);
      surcharge=sum(dentro,price)*(spec.factorInterior-1);
      const guard=sum(dentro,price)+surcharge+sum(alrededor,price)+extras;
      assert.equal(guard,495);
      assert.ok(guard<=list.objetivo*spec.maxGuarnicionPorcentaje/100);
    }
    assert.equal(rules.total(list)+extras+surcharge,2000);
  });
}

const vm=require("node:vm"),fs=require("node:fs");
const bundled=JSON.parse(vm.runInNewContext(fs.readFileSync(require.resolve("../js/siege-data.js"),"utf8")+
  ";JSON.stringify({data:SIEGE_DATA,lists:SIEGE_LISTS})"));
const engine=rules.siege;
test("Asedios · los cuatro borradores locales incluyen el catálogo y cuadran al importar y duplicar",()=>{
  assert.deepEqual(bundled.data,siege);
  assert.deepEqual(Object.keys(bundled.lists),Object.keys(examples));
  for(const [name,src] of Object.entries(bundled.lists)){
    const list=rules.read(src),copy=rules.read(list);
    assert.deepEqual(list,src);
    assert.equal(rules.total(list),2000);
    assert.deepEqual(rules.budget(list).warnings,[]);
    assert.equal(rules.subtotal(list),rules.total(rules.read(require("../docs/asedios/"+name+".json"))));
    if(name==="atalaya-defensa"){
      const b=rules.budget(list);
      assert.equal(b.guard,495);assert.equal(b.guardCap,500);assert.equal(b.surcharge,110);
      copy.siege.guard[0].position="around";
      assert.equal(rules.total(copy),1890);
    }
    const p=copy.siege.purchases.find(p=>p.target!==undefined);
    delete p.target;
    assert.equal(rules.budget(rules.read(copy)).pending,1);
    assert.equal(rules.budget(list).pending,0);
  }
});
test("Asedios · ningún precio, rol, portador, versión o vínculo inventado se acepta al importar",()=>{
  for(const change of [
    s=>s.version++,s=>s.side="ataque",s=>s.scene="__proto__",s=>s.purchases[0].points=0,
    s=>s.purchases[0].item="__proto__",s=>s.purchases[0].id=0,s=>s.purchases[0].id=2,
    s=>s.purchases.at(-1).target=400,s=>s.purchases.at(-1).target=s.purchases.at(-2).target,
    s=>s.guard.push({unit:"?",position:"inside"}),s=>s.purchases.push({id:26,item:"ram"})
  ]){
    const bad=structuredClone(bundled.lists["brecha-defensa"]);
    change(bad.siege);
    assert.throws(()=>rules.read(bad,{lenient:true}));
  }
  const bad=structuredClone(bundled.lists["atalaya-ataque"]);
  bad.siege.purchases[0].item="ladders";
  assert.throws(()=>rules.read(bad));
  const guard=structuredClone(bundled.lists["atalaya-defensa"]);
  guard.siege.guard.push(guard.siege.guard[0]);
  assert.throws(()=>rules.read(guard));
});
test("Asedios · al retirar y reponer secciones o portadores se conserva el gasto sin reasignar",()=>{
  const defenders=rules.read(bundled.lists["brecha-defensa"]),s=defenders.siege;
  engine.remove(s,3);
  assert.equal(engine.add(s,"wall").id,3);
  assert.equal(rules.budget(rules.read(defenders)).pending,1);
  const attackers=rules.read(bundled.lists["brecha-ataque"]);
  const row=attackers.unidades.find(u=>u.nombre==="Guerreros orcos");
  row.cantidad--;
  engine.prune(attackers.siege,rules.roster(attackers).units);
  row.cantidad++;
  assert.equal(rules.budget(rules.read(attackers)).pending,1);
  assert.equal(rules.total(attackers),2000);
  engine.add(attackers.siege,"bombard");
  assert.ok(rules.budget(attackers).warnings.some(([code])=>code==="breaches"));
});
test("Asedios · máximos del defensor a 1500, mínimos y límites fijos",()=>{
  const def=engine.blank("brecha","defensa"),atk=engine.blank("brecha","ataque");
  const u={min:1,max:2};
  assert.deepEqual(rules.limits(u,1500,def),[1,4]);
  assert.deepEqual(rules.limits(u,1500,atk),[1,2]);
  assert.deepEqual(rules.limits(u,1500),[1,2]);
  assert.deepEqual(rules.limits({...u,fijo:true},1500,def),[1,2]);
  assert.equal(engine.allowed(atk,"bretonnia",engine.byId.get("bombard")),false);
});
test("Asedios · el ariete cubierto puede compartir torre y portador, con coste independiente",()=>{
  const list=rules.read(bundled.lists["brecha-ataque"]);
  const purchase=id=>list.siege.purchases.find(p=>p.item===id);
  purchase("ram").target=purchase("siege-tower").target;
  assert.equal(rules.total(rules.read(list)),2000);
  purchase("log").target=purchase("ram").target;
  assert.throws(()=>rules.read(list));
});
