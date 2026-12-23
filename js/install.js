"use strict";

i18n.start();

if(location.protocol!=="file:" && "serviceWorker" in navigator){
  navigator.serviceWorker.register("./sw.js").catch(()=>notify("No se pudo preparar el modo sin conexión."));
}
let installPrompt;
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();
  installPrompt=event;
});
$("install").onclick=async()=>{
  if(!installPrompt)return $("install-dialog").showModal();
  const prompt=installPrompt;
  installPrompt=null;
  await prompt.prompt();
};
if(matchMedia("(display-mode: standalone)").matches)$("install").hidden=true;
window.addEventListener("appinstalled",()=>$("install").hidden=true);
