"use strict";
// Calcula el resumen de los recursos que guarda sw.js. Con --check solo lo compara.
// Si los recursos cambian, sube el último número de la versión de la caché y anota el resumen.
const fs=require("fs"),path=require("path"),crypto=require("crypto");
const root=path.join(__dirname,"..");
function inspect(){
  const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
  const assets=JSON.parse(/const assets=(\[[\s\S]*?\]);/.exec(sw)[1]);
  const hash=crypto.createHash("sha256");
  for(const file of assets)hash.update(file+"\0").update(fs.readFileSync(path.join(root,file)));
  return {sw,assets,digest:hash.digest("hex").slice(0,16),noted:/\/\/ recursos: (\w+)/.exec(sw)?.[1]};
}
if(require.main===module){
  const {sw,digest,noted}=inspect();
  if(process.argv.includes("--check")){
    if(digest!==noted){console.error("sw.js: recursos cambiados. Ejecuta npm run sw.");process.exit(1)}
    console.log("sw.js al día");
  }else if(digest!==noted){
    const next=sw.replace(/(const version=prefix\+"[\d.]+-)(\d+)"/,(m,a,n)=>a+(+n+1)+'"')
      .replace(/^\/\/ recursos: \w+\n/m,"");
    fs.writeFileSync(path.join(root,"sw.js"),"// recursos: "+digest+"\n"+next);
    console.log("sw.js actualizado · "+digest);
  }else console.log("sw.js al día");
}
module.exports=inspect;
