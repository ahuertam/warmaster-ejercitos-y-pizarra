"use strict";

// Una compra tiene identidad propia. Las tropas usan el mismo perfil y ordinal
// que las monturas. Quitar una copia libera su material antes de poder reponerla.
function createSiege(data,geo){
  const groups=["fortificaciones","equipo","artilleria"];
  const items=groups.flatMap(k=>data[k]);
  const byId=new Map(items.map(item=>[item.id,item]));
  const key=u=>JSON.stringify([u.row.nombre,u.copy]);
  const character=u=>["General","Héroe","Hechicero"].includes(u.row.tipo);
  const watch=s=>s.scene==="atalaya"&&s.side==="defensa";
  function allowed(s,slug,item){
    const choices=data.escenarios[s.scene].compras?.[s.side];
    return (!choices||choices.includes(item.id))&&[s.side,"ambos"].includes(item.lado)&&!item.excluir?.includes(slug);
  }
  function blank(scene,side){return {version:1,scene,side,purchases:[],guard:[]}}
  function add(s,item){
    const used=new Set(s.purchases.map(p=>p.id));
    let i=1;
    while(used.has(i))i++;
    const p={id:i,item};
    s.purchases.push(p);
    return p;
  }
  function remove(s,id){
    s.purchases=s.purchases.filter(p=>p.id!==id);
    for(const p of s.purchases)if(p.target===id)delete p.target;
  }
  function prune(s,units){
    const keys=new Set(units.map(key));
    for(const p of s.purchases)if(typeof p.target==="string"&&!keys.has(p.target))delete p.target;
    s.guard=s.guard.filter(g=>keys.has(g.unit));
  }
  function targets(s,units,item){
    if(item.asignar==="infanteria")return units.filter(u=>u.row.tipo==="Infantería"&&
      (!item.excluyeBaseCaballeria||geo.baseFormat(u.profile||u.row)==="wide")).map(u=>({value:key(u),unit:u}));
    if(!item.asignar)return [];
    if(watch(s))return [{value:0,item:"tower"}];
    return s.purchases.filter(p=>item.asignar==="muro"?p.item==="wall":
      byId.get(p.item).resistencia).map(p=>({value:p.id,item:p.item}));
  }
  // El ariete cubierto puede ir dentro de la torre de asedio. Se pagan ambas compras.
  function compatible(item,other){
    const type=byId.get(other);
    return item.asignar!==type.asignar||
      item.id==="ram"&&other==="siege-tower"||item.id==="siege-tower"&&other==="ram";
  }
  function read(s,slug,units){
    function check(ok){if(!ok)throw new Error("Asedio no válido")}
    const exact=(obj,fields)=>check(obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).every(k=>fields.includes(k)));
    exact(s,["version","scene","side","purchases","guard"]);
    check(s.version===1&&["brecha","atalaya"].includes(s.scene)&&["ataque","defensa"].includes(s.side));
    check(Array.isArray(s.purchases)&&s.purchases.length<=500&&Array.isArray(s.guard)&&s.guard.length<=500);
    const ids=new Set(),used=new Map();
    const out=blank(s.scene,s.side);
    for(const p of s.purchases){
      exact(p,["id","item","target"]);
      check(Number.isSafeInteger(p.id)&&p.id>0&&p.id<=500&&!ids.has(p.id));
      ids.add(p.id);
      const item=byId.get(p.item);
      check(item&&allowed(s,slug,item));
      out.purchases.push({...p});
    }
    const cache=new Map();
    for(const p of out.purchases){
      if(p.target===undefined)continue;
      const item=byId.get(p.item);
      if(!cache.has(item))cache.set(item,new Set(targets(out,units,item).map(t=>t.value)));
      check(cache.get(item).has(p.target));
      const previous=used.get(p.target)||[];
      check(previous.every(other=>compatible(item,other)));
      previous.push(p.item);used.set(p.target,previous);
    }
    const assigned=new Set();
    for(const g of s.guard){
      exact(g,["unit","position"]);
      const u=units.find(u=>key(u)===g.unit);
      check(watch(s)&&u&&!assigned.has(g.unit)&&
        (g.position==="around"||g.position==="inside"&&!character(u)));
      assigned.add(g.unit);
      out.guard.push({...g});
    }
    return out;
  }
  function budget(s,slug,units,base,target){
    const spec=data.escenarios[s.scene],counts=new Map(),warnings=[];
    const blocks=Math.max(1,Math.floor(target/1000)),maxBlocks=s.side==="defensa"?Math.max(1,Math.ceil(target/1000)):blocks;
    let extras=0,pending=0,guard=0,surcharge=0,inside=0,characters=0;
    const profiles=data.abrebrechas.perfiles[slug]||[];
    let breaches=units.filter(u=>profiles.includes(u.profile?.en)).length;
    for(const p of s.purchases){
      const item=byId.get(p.item);
      extras+=item.puntos;
      counts.set(item.id,(counts.get(item.id)||0)+1);
      if(item.asignar&&p.target===undefined)pending++;
      if(data.artilleria.includes(item))breaches++;
      if(watch(s))guard+=item.puntos;
    }
    for(const item of items)if(item.max&&counts.get(item.id)>item.max*maxBlocks)warnings.push(["max",item.id,item.max*maxBlocks]);
    const minGates=Math.floor(target/1000)*byId.get("gate").min;
    if(data.fortificaciones.some(i=>i.id!=="earthwork"&&counts.has(i.id))&&(counts.get("gate")||0)<minGates)
      warnings.push(["gates",minGates]);
    const cap=blocks*data.abrebrechas.maxPorMil;
    if(breaches>cap)warnings.push(["breaches"]);
    if(pending)warnings.push(["pending",pending]);
    if(spec.maxPuntos&&target>spec.maxPuntos)warnings.push(["points",spec.maxPuntos]);
    const guardCap=Math.floor(target*(spec.maxGuarnicionPorcentaje||0)/100);
    if(watch(s)){
      const members=new Map(units.map(u=>[key(u),u]));
      for(const g of s.guard){
        const u=members.get(g.unit),cost=u.row.puntos+u.gear.reduce((n,x)=>n+x.points,0);
        guard+=cost;
        if(character(u))characters++;
        if(g.position==="inside"){inside++;surcharge+=cost*(spec.factorInterior-1)}
      }
      guard+=surcharge;
      if(characters<spec.minPersonajesGuarnicion)warnings.push(["character"]);
      if(inside>spec.maxUnidadesInteriores)warnings.push(["inside",spec.maxUnidadesInteriores]);
      if(guard>guardCap||!target)warnings.push(["guard"]);
    }
    return {base,extras,surcharge,total:base+extras+surcharge,guard,guardCap,inside,breaches,cap,pending,warnings};
  }
  return {groups,items,byId,compatible,allowed,blank,key,character,watch,add,remove,targets,prune,read,budget};
}
if(typeof module!=="undefined")module.exports=createSiege;
