"use strict";
// Comprueba los datos de diseño y los cuatro ejemplos, sin activar el modo en el cliente.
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
