"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=f=>fs.readFileSync(__dirname+"/../js/"+f+".js","utf8");
const {pt,help}=vm.runInNewContext(code("pt")+";({pt:portugueseUI,help:portugueseHelp})");
const es=require("../js/help").es;
const data=require("../data/armies.json");
test("PT cubre el catálogo, los efectos y las secciones de ayuda sin alterar las medidas",()=>{
  for(const a of data.ejercitos){
    assert.ok(pt[a.nombre],a.nombre);
    for(const u of a.unidades)assert.ok(pt[u.nombre],u.nombre);
  }
  for(const entry of [...Object.values(require("../js/spells")),...require("../js/items").list]){
    for(const key of [entry.es,entry.fx].filter(Boolean)){
      assert.ok(pt[key],key);
      assert.deepEqual(pt[key].match(/\d+/g),key.match(/\d+/g),key);
    }
  }
  assert.deepEqual(Array.from(help,s=>s.id),es.map(s=>s.id));
  for(const [key,value] of Object.entries(pt))assert.doesNotMatch(value,/⁇|�|undefined|<script/i,key);
});
