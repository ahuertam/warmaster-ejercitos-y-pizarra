"use strict";

function createRules(data) {
  const substitutions = {
    empire: ["Crossbowmen", "Handgunners", 1],
    "dogs-of-war": ["Crossbowmen", "Handgunners", 1],
    dwarfs: ["Warriors", "Handgunners", 1],
    "chaos-dwarfs": ["Chaos Dwarfs", "Blunderbusses", 1],
    cathay: ["Crossbows", "Handguns", Infinity],
    goblins: ["Goblins", "Squig Herd", 2],
    kislev: ["Axemen", "Bowmen", 1]
  };
  const supports = {
    Skirmishers: ["Halberdiers", "Handgunners", "Crossbowmen"],
    Salamanders: ["Skinks"],
    Warhounds: ["Zealots", "Halberdiers", "Crossbowmen", "Handgunners", "Flagellants"],
    Wardancers: ["Glade Guard", "Eternal Guard"]
  };
  const army = list => data.ejercitos.find(a => a.nombre === list.ejercito);
  const total = list => list.unidades.reduce((s,u) => s + u.puntos * u.cantidad, 0);
  const count = list => list.unidades.reduce((s,u) => s + u.cantidad, 0);
  function group(u) {
    if (u.personal) return "Propias";
    if (u.renombre) return "Renombre";
    if (!u.peanas || Object.hasOwn(supports, u.en)) return "Mejoras";
    return ["General","Héroe","Hechicero"].includes(u.tipo) ? "Personajes" : "Tropas";
  }
  function catalog(list, includeAllies = false) {
    const a = army(list);
    const allies = (a?.aliados || []).map(i => ({...data.renombre[i], renombre:true}));
    return [...(a?.unidades || []), ...(includeAllies ? allies : []), ...list.propias];
  }
  function limits(u, target) {
    const blocks = Math.floor(target / 1000);
    if (u.fijo || u.personal) return [u.min,u.max];
    return [u.min * blocks, u.max * Math.max(1,blocks)];
  }
  function review(list) {
    const a = army(list);
    const units = catalog(list, true);
    const blocks = Math.floor(list.objetivo/1000);
    const quantities = new Map(list.unidades.map(u => [u.nombre,u.cantidad]));
    const qty = u => quantities.get(u.nombre) || 0;
    const byName = name => qty(units.find(u => u.en === name) || {});
    const [base, substitute, rate] = substitutions[a?.slug] || [];
    const missing = [], warnings = [];
    if (!a) warnings.push("Lista anterior sin catálogo vigente. Revisa las unidades.");
    if (list.objetivo && total(list)>list.objetivo) warnings.push(`Exceso de ${total(list)-list.objetivo} pts.`);
    for (const row of list.unidades) {
      const match = units.find(u => u.nombre === row.nombre);
      if (!match || match.puntos !== row.puntos || match.tipo !== row.tipo)
        warnings.push(`${row.nombre} · perfil fuera de catálogo. Se conserva su coste.`);
    }
    for (const u of units) {
      const [min,max] = limits(u,list.objetivo);
      const n = qty(u);
      const credit = base && u.en === base && blocks ? Math.min(blocks * rate,byName(substitute)) : 0;
      if (n + credit < min) missing.push({unit:u, amount:min-n-credit});
      if (max && n > max) warnings.push(`${u.nombre} · máximo ${max}.`);
      if (Object.hasOwn(supports,u.en) && n > supports[u.en].reduce((s,k) => s+byName(k),0))
        warnings.push(`${u.nombre} · faltan unidades a las que asignar peanas.`);
    }
    if (a?.slug === "chaos-dwarfs" && byName("Earthshaker Cannon")+byName("Death Rocket")>Math.max(1,blocks))
      warnings.push("Cañones estremecedores y cohetes comparten el máximo.");
    const hired = units.filter(u=>u.renombre).reduce((s,u)=>s+qty(u),0);
    if (hired > blocks) warnings.push(`Renombre · máximo ${blocks} en total.`);
    if (hired) warnings.push("Revisa los cupos compartidos e incompatibilidades de los regimientos contratados.");
    return {missing,warnings};
  }

  // Los JSON antiguos conservan nombre y coste. Solo se copian campos del formato de lista.
  function read(raw) {
    const check = ok => { if (!ok) throw new Error("Formato de lista no válido"); };
    const number = (v,max=99999) => {
      check(Number.isSafeInteger(v) && v>=0 && v<=max);
      return v;
    };
    const string = (v,max=100) => {
      check(typeof v === "string" && v.length <= max);
      return v.trim();
    };
    const list = {id:null, nombre:string(raw.nombre ?? ""), ejercito:string(raw.ejercito),
      objetivo:number(raw.objetivo ?? 2000), unidades:[], propias:[]};
    check(army(list) || list.ejercito === "Tilea y Estalia");
    const own = raw.propias ?? [];
    check(Array.isArray(own) && own.length<=100 && Array.isArray(raw.unidades) && raw.unidades.length<=500);
    const profile = u => ({nombre:string(u.nombre),tipo:string(u.tipo),puntos:number(u.puntos)});
    for (const u of own) {
      const p = {...profile(u),personal:true,min:number(u.min,500),max:number(u.max,500)};
      check(p.nombre && (!p.max || p.min<=p.max) && !catalog(list,true).some(x=>x.nombre===p.nombre));
      list.propias.push(p);
    }
    for (const u of raw.unidades) {
      const p = {...profile(u),cantidad:number(u.cantidad,500)};
      check(p.nombre && p.cantidad && !list.unidades.some(x=>x.nombre===p.nombre));
      list.unidades.push(p);
    }
    check(count(list)<=500);
    return list;
  }
  return {army, total, count, catalog, group, limits, review, read};
}
if (typeof module !== "undefined") module.exports = createRules;
