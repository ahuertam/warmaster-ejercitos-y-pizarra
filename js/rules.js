"use strict";

function createRules(data) {
  const magic = typeof module === "undefined" ? MAGIC : require("./items");
  const siege=typeof module==="undefined"?createSiege(SIEGE_DATA,geometry):
    require("./siege")(require("../data/asedios.json"),require("./geometry"));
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
  // Quién puede montar cada montura o carro de mando, por ejército (nombres ingleses de la lista).
  // null: cualquier personaje. Fuente: fichas de ejército de Warmaster Revolution 2.26.
  const RIDERS = {
    "empire/Griffon":["General","Hero","Wizard"],"empire/War Altar":["Wizard"],
    "tomb-kings/Zombie Dragon":["Tomb King","Liche Priest"],"tomb-kings/Liche Chariot":["Tomb King","Liche Priest"],
    "chaos/Chaos Dragon":["General","Hero","Sorcerer"],"chaos/Chariot":["General","Hero","Sorcerer"],
    "orcs/Wyvern":null,"orcs/Chariot":null,
    "high-elves/Giant Eagle":null,"high-elves/Dragon":null,"high-elves/Chariot":null,
    "skaven/Rat Ogre-Bodyguard":null,
    "lizardmen/Stegadon Mount":["Slann Mage Palanquin"],"lizardmen/Carnosaur":["Saurus Hero"],
    "bretonnia/Unicorn":["Enchantress"],"bretonnia/Pegasus":["General","Hero","Enchantress"],"bretonnia/Hippogriff":["General","Hero"],
    "kislev/Bear":null,"kislev/Yozhin":["Shaman"],
    "dark-elves/Manticore":null,"dark-elves/Chariot":null,"dark-elves/Cauldron of Blood":["Sorceress"],
    "daemons/Chariot":null,
    "vampire-counts/Winged Nightmare":null,"vampire-counts/Black Coach":["Vampire Lord","Vampire"],
    "araby/Flying Carpet":null,"araby/Elephant":null,"araby/Djinn":["Wizard"],
    "dogs-of-war/Griffon":["General","Hero","Paymaster","Wizard"],"dogs-of-war/Pay Wagon":["Paymaster"],
    "ogre-kingdoms/Bull Rhinox":null,
    "albion/Giant Eagle":["Druid"],"albion/Chariot":["General","Hero","Druid"],
    "goblins/Wolf Chariot":null,"goblins/Wyvern":null,
    "witch-hunters/War Altar":["Warrior Priest"],
    "chaos-dwarfs/Great Taurus":null,"chaos-dwarfs/Lammasu":["Sorcerer","General"],
    "wood-elves/Giant Stag":["General","Noble","Spellweaver"],"wood-elves/Unicorn":["Spellweaver"],
    "wood-elves/Warhawk":["General","Noble","Spellweaver"],"wood-elves/Forest Dragon":["General","Noble","Spellweaver"],
    "beastmen/Tuskgor Chariot":["Beastlord","Wargor"],"norse/Horn of Resounding":["Shaman"],
    "cathay/Chariot":null,"cathay/Celestial Dragon":["Sorcerer"],"cathay/Tiger":["General","Hero"],"cathay/Qilin":["Sorcerer"],
    "nippon/Tatsu":null
  };
  // Monturas que exigen otra unidad en la lista.
  const NEEDS = {"empire/War Altar":"Flagellants","witch-hunters/War Altar":"Flagellants","dark-elves/Cauldron of Blood":"Witch Elves"};
  const isMount = p => !!p && (p.tipo.startsWith("Montura") || p.tipo === "Carro de mando");
  const army = list => data.ejercitos.find(a => a.nombre === list.ejercito);
  function canRide(slug, rider, mount) {
    if (!["General","Héroe","Hechicero"].includes(rider?.tipo) || rider.renombre) return false;
    const allowed = RIDERS[slug+"/"+mount.en];
    return !allowed || !rider.en || allowed.includes(rider.en);
  }
  const subtotal = list => list.unidades.reduce((s,u) => s + u.puntos * u.cantidad, 0)
    +(list.equipment||[]).reduce((s,e)=>s+(e.item||e.magic?e.points||0:0),0);
  function budget(list){
    return siege.budget(list.siege,army(list)?.slug,roster(list).units,subtotal(list),list.objetivo);
  }
  const total=list=>list.siege?budget(list).total:subtotal(list);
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
  function limits(u, target, mode) {
    const blocks = Math.floor(target / 1000);
    if (u.fijo || u.personal) return [u.min,u.max];
    return [u.min * blocks, u.max * Math.max(1,mode?.side==="defensa"?Math.ceil(target/1000):blocks)];
  }
  // La copia se identifica por perfil y ordinal, incluso si se reordena la lista.
  function roster(list) {
    const profiles=catalog(list,true);
    const units=[],upgrades=[];
    for(const row of list.unidades){
      const profile=profiles.find(p=>p.nombre===row.nombre&&p.tipo===row.tipo&&p.puntos===row.puntos);
      if(profile?.en==="Fenbeast")continue;
      if(profile&&group(profile)==="Mejoras"){
        upgrades.push({row,profile,left:row.cantidad});continue;
      }
      for(let copy=1;copy<=row.cantidad;copy++)units.push({row,profile,copy,gear:[]});
    }
    function accepts(u,upgrade){
      if(!upgrade)return true;
      const {tipo,en}=upgrade.profile;
      const mount=tipo.startsWith("Montura")||tipo==="Carro de mando";
      if(mount)return canRide(army(list)?.slug,u.profile||u.row,upgrade.profile)&&!u.gear.some(e=>e.mount);
      if(Object.hasOwn(supports,en))return supports[en].includes(u.profile?.en)&&!u.gear.some(e=>e.support);
      return true;
    }
    for(const entry of list.equipment||[]){
      const u=units.find(x=>x.row.nombre===entry.unit&&x.copy===entry.copy);
      if(!u)throw new Error("Falta el portador de una mejora.");
      if(entry.item){
        u.gear.push({name:entry.item,points:entry.points});continue;
      }
      if(entry.magic){
        const points=magicPrice(u,entry.magic);
        if(points===null||u.gear.some(e=>e.magic)||units.some(x=>x.gear.some(e=>e.magic===entry.magic)))
          throw new Error("Objeto mágico no válido.");
        entry.points=points;
        const item=magic.byId[entry.magic];
        u.gear.push({name:item.es,en:item.en,points,magic:item.id});continue;
      }
      const upgrade=upgrades.find(x=>x.row.nombre===entry.upgrade);
      if(!upgrade||upgrade.left<1||!accepts(u,upgrade))throw new Error("Asignación de mejora no válida.");
      upgrade.left--;
      const {nombre,tipo,en,puntos}=upgrade.profile;
      u.gear.push({name:nombre,points:puntos,mount:tipo.startsWith("Montura")||tipo==="Carro de mando",
        support:Object.hasOwn(supports,en)});
    }
    // Objetos que aún puede recibir un portador: uno por portador y uno de cada por ejército.
    function magicPrice(u,id){return magic.price(id,u.profile||u.row,army(list)?.slug)}
    function magicFor(u){
      if(u.gear.some(e=>e.magic))return [];
      const used=new Set(units.flatMap(x=>x.gear.filter(e=>e.magic).map(e=>e.magic)));
      return magic.list.filter(i=>!used.has(i.id)).map(i=>({...i,points:magicPrice(u,i.id)})).filter(i=>i.points!==null);
    }
    return {units,upgrades,accepts,magicFor,pending:upgrades.reduce((n,u)=>n+u.left,0)};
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
      const [min,max] = limits(u,list.objetivo,list.siege);
      const n = qty(u);
      const credit = base && u.en === base && blocks ? Math.min(blocks * rate,byName(substitute)) : 0;
      if (n + credit < min) missing.push({unit:u, amount:min-n-credit});
      if (max && n > max) warnings.push(`${u.nombre} · máximo ${max}.`);
      if (Object.hasOwn(supports,u.en) && n > supports[u.en].reduce((s,k) => s+byName(k),0))
        warnings.push(`${u.nombre} · faltan unidades a las que asignar peanas.`);
    }
    for (const [key,need] of Object.entries(NEEDS)) {
      const [slug,en] = key.split("/");
      if (a?.slug===slug && byName(en) && !byName(need)) {
        const mount = units.find(u=>u.en===en), required = units.find(u=>u.en===need);
        warnings.push(`${mount?.nombre||en} · necesita ${required?.nombre||need}.`);
      }
    }
    if (a?.slug === "chaos-dwarfs" && byName("Earthshaker Cannon")+byName("Death Rocket")>Math.max(1,list.siege?.side==="defensa"?Math.ceil(list.objetivo/1000):blocks))
      warnings.push("Cañones estremecedores y cohetes comparten el máximo.");
    const hired = units.filter(u=>u.renombre).reduce((s,u)=>s+qty(u),0);
    if (hired > blocks) warnings.push(`Renombre · máximo ${blocks} en total.`);
    if (hired) warnings.push("Revisa los cupos compartidos e incompatibilidades de los regimientos contratados.");
    return {missing,warnings};
  }

  // Los JSON antiguos conservan nombre y coste. Solo se copian campos del formato de lista.
  // lenient: descarta las asignaciones que ya no son válidas (listas de versiones anteriores).
  function read(raw, {lenient=false} = {}) {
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
    if(raw.equipment!==undefined){
      check(Array.isArray(raw.equipment)&&raw.equipment.length<=500);
      list.equipment=raw.equipment.map(e=>{
        const target={unit:string(e.unit),copy:number(e.copy,500)};
        if(e.upgrade!==undefined){
          check(e.item===undefined&&e.points===undefined);
          return {...target,upgrade:string(e.upgrade)};
        }
        if(e.magic!==undefined){
          check(e.item===undefined&&Object.hasOwn(magic.byId,e.magic));
          return {...target,magic:e.magic};
        }
        const item=string(e.item);
        check(item.length>0);
        return {...target,item,points:number(e.points)};
      });
      if(lenient){
        const kept=[];
        for(const e of list.equipment){try{roster({...list,equipment:[...kept,e]});kept.push(e)}catch{}}
        list.equipment=kept;
      }
      roster(list);
    }
    if(raw.siege!==undefined)list.siege=siege.read(raw.siege,army(list)?.slug,roster(list).units);
    return list;
  }
  // Monturas del ejército que puede llevar un personaje de la lista.
  function mountsFor(list, rider) {
    const a = army(list);
    return (a?.unidades||[]).filter(u => isMount(u) && canRide(a.slug, rider, u));
  }
  return {army, siege, budget, subtotal, total, count, catalog, group, limits, review, read, roster, mountsFor, canRide, isMount};
}
if (typeof module !== "undefined") module.exports = createRules;
