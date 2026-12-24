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

// Ayuda de uso: índice de secciones y contenido en el idioma activo. Los botones «?» abren su sección.
function openHelp(section="start"){
  const sections=HELP[english?"en":"es"];
  const current=sections.find(s=>s.id===section)||sections[0];
  $("help-nav").replaceChildren(...sections.map(s=>{
    const b=document.createElement("button");
    b.textContent=s.title;b.dataset.section=s.id;b.setAttribute("aria-pressed",s===current);
    b.onclick=()=>openHelp(s.id);
    return b;
  }));
  $("help-content").innerHTML="<h3>"+current.title+"</h3>"+current.body.map(p=>"<p>"+p+"</p>").join("");
  if(!$("help-dialog").open)$("help-dialog").showModal();
  $("help-content").scrollTop=0;
}
$("help-open").onclick=()=>openHelp(online?.active?"room-rules":"start");
document.addEventListener("click",e=>{
  const link=e.target.closest("[data-help]");
  if(link)openHelp(link.dataset.help);
});
// Hasta la primera consulta, el botón de ayuda se resalta.
$("help-open").classList.toggle("fresh",!store.get("wm-help-seen",false));
$("help-dialog").addEventListener("close",()=>{store.set("wm-help-seen",true);$("help-open").classList.remove("fresh")});
