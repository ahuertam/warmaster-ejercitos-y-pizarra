const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("fs"),path=require("path");
const inspect=require("../scripts/sw-version.cjs");

test("sw.js guarda todos los scripts y su versión corresponde a los recursos",()=>{
  const {assets,digest,noted}=inspect();
  const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
  for(const [,src] of html.matchAll(/<script src="([^"]+)"/g))assert.ok(assets.includes(src),src+" no está en sw.js");
  assert.equal(noted,digest,"Los recursos han cambiado: ejecuta npm run sw para subir la versión de la caché.");
});
