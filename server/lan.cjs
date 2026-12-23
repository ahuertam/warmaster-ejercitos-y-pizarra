"use strict";

// Modo opcional para una red privada de confianza. No publica la mesa en Internet.
const os=require("node:os");
const path=require("node:path");
const serve=require("./rooms.cjs");
const addresses=Object.values(os.networkInterfaces()).flat()
  .filter(n=>n.family==="IPv4"&&!n.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(n.address))
  .map(n=>n.address);
const host=process.env.HOST||addresses[0];
if(!host||!addresses.includes(host)){
  console.error("Elige una dirección IPv4 de tu red privada con HOST.");
  process.exitCode=1;
}else{
  const port=Number(process.env.PORT||8787);
  const origin="http://"+host+":"+port;
  const server=serve({origins:[origin],dir:process.env.ROOM_DIR||path.join(__dirname,".rooms")});
  server.listen(port,host,()=>{
    console.log("Abre esta dirección en ambos equipos de la misma red de confianza",origin);
    console.log("Solo HTTP en red local. Para detener el servidor pulsa Ctrl+C.");
  });
}
