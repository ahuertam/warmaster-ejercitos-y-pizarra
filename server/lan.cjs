"use strict";

// Modo opcional para una red privada de confianza: la wifi de casa o una VPN entre equipos
// (Tailscale, ZeroTier). No publica la mesa en Internet.
const os=require("node:os");
const path=require("node:path");

// Redes privadas (RFC 1918) y el rango 100.64.0.0/10 que usan Tailscale y otras VPN.
function privateAddress(ip){
  if(/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(ip))return "lan";
  const m=ip.match(/^100\.(\d+)\./);
  if(m&&+m[1]>=64&&+m[1]<=127)return "vpn";
  return null;
}
function addresses(){
  return Object.values(os.networkInterfaces()).flat()
    .filter(n=>n&&n.family==="IPv4"&&!n.internal&&privateAddress(n.address)).map(n=>n.address);
}
function main(){
  const serve=require("./rooms.cjs");
  const all=addresses();
  // Por defecto la wifi; la dirección de la VPN se elige con HOST.
  const host=process.env.HOST||all.find(a=>privateAddress(a)==="lan")||all[0];
  if(!host||!all.includes(host)){
    console.error("Elige con HOST una dirección IPv4 de tu red privada o de tu VPN. Disponibles: "+(all.join(", ")||"ninguna"));
    process.exitCode=1;
    return;
  }
  const port=Number(process.env.PORT||8787);
  const origin="http://"+host+":"+port;
  const server=serve({origins:[origin],dir:process.env.ROOM_DIR||path.join(__dirname,".rooms")});
  server.listen(port,host,()=>{
    console.log("Abre esta dirección en ambos equipos de la misma red de confianza",origin);
    if(all.length>1)console.log("Otras direcciones disponibles con HOST: "+all.filter(a=>a!==host).join(", "));
    console.log("Solo HTTP en red privada. Para detener el servidor pulsa Ctrl+C.");
  });
}
if(require.main===module)main();
module.exports={privateAddress,addresses};
