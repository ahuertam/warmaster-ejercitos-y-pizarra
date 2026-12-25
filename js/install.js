"use strict";

i18n.start();

if(location.protocol!=="file:" && "serviceWorker" in navigator){
  // Al llegar una versión nueva se recarga la página; si hay un diálogo abierto, una sala o un
  // turno de la máquina en marcha, se espera a que la página quede oculta para no interrumpir.
  const hadController=!!navigator.serviceWorker.controller;
  let pendingReload=false;
  const calm=()=>!document.querySelector("dialog[open]")&&!online?.active&&!(typeof soloUI!=="undefined"&&soloUI.busy());
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(!hadController||pendingReload)return;
    pendingReload=true;
    if(document.hidden||calm())location.reload();
    else notify("Hay una versión nueva de la pizarra: se cargará al volver a abrirla.");
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&pendingReload)location.reload()});
  navigator.serviceWorker.register("./sw.js").then(registration=>{
    // Las apps instaladas siguen abiertas días: busca versiones nuevas al volver a ellas.
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)registration.update().catch(()=>{})});
  }).catch(()=>notify("No se pudo preparar el modo sin conexión."));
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
  const nav=$("help-nav"),fresh=nav.dataset.lang!==String(english)||!nav.children.length;
  // El índice se construye una vez por idioma: así el botón pulsado conserva el foco.
  if(fresh){
    nav.dataset.lang=english;
    nav.replaceChildren(...sections.map(s=>{
      const b=document.createElement("button");
      b.textContent=s.title;b.dataset.section=s.id;b.onclick=()=>openHelp(s.id);
      return b;
    }));
  }
  for(const b of nav.children){
    const on=b.dataset.section===current.id;
    b.setAttribute("aria-pressed",on);on?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current");
  }
  $("help-content").innerHTML='<h3 tabindex="-1">'+current.title+"</h3>"+current.body.map(p=>"<p>"+p+"</p>").join("");
  $("help-content").scrollTop=0;
  if(!$("help-dialog").open)$("help-dialog").showModal();
  else if(!nav.contains(document.activeElement))$("help-content").querySelector("h3").focus();
}
$("help-open").onclick=()=>openHelp(online?.active?"room-rules":"start");
document.addEventListener("click",e=>{
  const link=e.target.closest("[data-help]");
  if(link)openHelp(link.dataset.help);
});
// Hasta la primera consulta, el botón de ayuda se resalta.
$("help-open").classList.toggle("fresh",!store.get("wm-help-seen",false));
$("help-dialog").addEventListener("close",()=>{store.set("wm-help-seen",true);$("help-open").classList.remove("fresh")});

// Opciones: sonido, música, animación y accesos que en el móvil no caben en la cabecera.
function renderOptions(){
  $("options-language").textContent=english?"Español":"English";
  $("options-install").hidden=$("install").hidden;
}
document.addEventListener("click",e=>{
  if(!e.target.closest("[data-options]"))return;
  renderOptions();
  if(!$("options-dialog").open)$("options-dialog").showModal();
});
const fromOptions=action=>()=>{$("options-dialog").close();action()};
$("options-help").onclick=fromOptions(()=>$("help-open").click());
$("options-lists").onclick=fromOptions(()=>$("saved-open").click());
$("options-install").onclick=fromOptions(()=>$("install").click());
$("options-language").onclick=()=>{$("language").click();renderOptions()};
