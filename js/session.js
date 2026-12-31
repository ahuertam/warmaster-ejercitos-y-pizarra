"use strict";

// Los valores de combate proceden de la lista, nunca del dibujo que elija el jugador.
const profiles=new Map();
for(const army of DATA.ejercitos){
  for(const u of army.unidades)profiles.set(miniatures.key(army.slug,u),u);
}
for(const u of DATA.renombre)profiles.set(miniatures.key("renown",u),u);
function profileOf(p){
  const army=DATA.ejercitos.find(a=>a.slug===p.army);
  const unit=profiles.get(p.artId)||army?.unidades.find(u=>u.nombre===p.label&&u.tipo===p.tipo)||
    (army&&DATA.renombre.find(u=>u.nombre===p.label&&u.tipo===p.tipo));
  return {army,unit};
}
function pieceLabel(p,lang=locale){
  if(lang==="es")return p.label;
  if(p.kind==="unit"){
    const {unit}=profileOf(p);
    if(unit?.nombre===p.label)return lang==="en"?unit.en||unit.nombre:translate(unit.nombre,lang);
    if(!unit&&p.label==="Unidad")return translate(p.label,lang);
  }
  if(p.kind==="terrain"&&(p.terrain===p.label||p.section==="tower"&&p.label==="Atalaya")||p.kind==="marker"&&p.token===p.label)return translate(p.label,lang);
  return p.label;
}
function unitCard(p){
  const {army,unit}=profileOf(p);
  const normal=battle.paces(p,board.turn,board).move;
  const stats=[["Ataques",attackText(unit?.ataques??p.stats?.ataques)],["Impactos",unit?.impactos??p.stats?.impactos],["Armadura",unit?.armadura??p.stats?.armadura],
    ["Mando",p.mando||unit?.mando],["Peanas",p.character?"1":(p.stands||3)+"/"+(p.initial||p.stands||3)],["Paso",normal+" cm"],["Peana",p.character?"Ø 2,5 cm":(p.front||4)+" × "+geometry.standDepth(p)+" cm"]];
  const desc=[tr(army?.nombre),tr(p.tipo),p.copy?tr("Copia")+" "+p.copy:null].filter(Boolean).join(" · ");
  const gear=(p.gear||[]).map(g=>{
    const item=g.magic&&MAGIC.byId[g.magic];
    if(item)return (english?item.en:tr(item.es))+" (+"+g.points+" pts) · "+(english?item.fxEn:tr(item.fx));
    const support=army?.unidades.find(u=>u.nombre===g.name);
    const bonus=support?.ataques&&support.ataques!=="–"?" · "+tr("Ataques")+" "+support.ataques:"";
    return (support?unitName(support):g.name)+" (+"+g.points+" pts)"+(g.support&&p.supportLost?(english?" · Removed":tr(" · Retirado")):bonus);
  });
  const points=battle.cost(p);
  if(points!==(p.points||0))gear.unshift((p.points||0)+" pts base + "+(points-(p.points||0))+(english?" pts in upgrades":tr(" pts de mejoras")));
  return `<div class="row"><strong>${esc(pieceLabel(p))}</strong><b>${points} pts</b></div>
    <small>${esc(desc||tr("Pieza manual"))}</small>
    <dl>${stats.map(([name,value])=>"<div><dt>"+tr(name)+"</dt><dd>"+esc(value??"–")+"</dd></div>").join("")}</dl>
    <small>${tr(unit?"Perfil base por peana":p.stats?"Perfil manual":"Sin perfil de catálogo")} · ${p.hits||0} ${tr("impactos recibidos")}${p.status?" · "+esc(tr(p.status)):""}</small>
    ${gear.map(line=>"<small>"+esc(line)+"</small>").join("")}`;
}
function openProfile(p){
  if(p?.kind!=="unit")return;
  $("profile-content").innerHTML=unitCard(p);
  $("profile-dialog").showModal();
}
$("profile-open").onclick=()=>openProfile(selPiece());
function renderProfile(){
  const p=selPiece();
  $("unit-profile").hidden=p?.kind!=="unit";
  const show=p?.kind==="unit"&&tool==="move";
  $("unit-strip").hidden=$("piece-actions").hidden=$("profile-open").hidden=!show;
  if(show){
    const u=profileOf(p).unit||p.stats;
    $("strip-name").textContent=tr("Perfil")+" › "+pieceLabel(p)+" · "+battle.cost(p)+" pts";
    $("strip-stats").textContent=[tr("At.")+" "+(attackText(u?.ataques)||"–"),tr("Imp.")+" "+(u?.impactos||"–"),
      tr("Arm.")+" "+(u?.armadura||"–"),p.character?tr("Mdo.")+" "+(p.mando||"–"):tr("Pean.")+" "+(p.stands||3)].join("  ·  ");
    $("shoot-open").classList.toggle("active",!!shootingProfile(p).attacks);
    $("magic-open").classList.toggle("active",p.tipo==="Hechicero");
  }
  $("manual-profile").hidden=p?.kind!=="unit"||!!profileOf(p).unit;
  if(!$("manual-profile").hidden)for(const key of manualStats)$("manual-"+key).value=p.stats?.[key]||"";
  if(p?.kind==="unit")$("unit-profile").innerHTML=unitCard(p);
}
const manualStats=["ataques","impactos","armadura"];
for(const key of manualStats)$("manual-"+key).onchange=e=>{
  const p=selPiece();
  if(p?.kind!=="unit"||profileOf(p).unit)return;
  p.stats={...p.stats,[key]:e.target.value.trim()||undefined};
  renderBoard();
};

// Las dos pistas se cargan solo al solicitar reproducción.
const music=$("music"),track=$("music-track"),volume=$("music-volume");
const tracks=["fortis","fortis-v2"];
const savedTrack=store.get("wm-track",tracks[0]);
track.value=tracks.includes(savedTrack)?savedTrack:tracks[0];
volume.value=store.get("wm-volume",28);
music.volume=Number(volume.value)/100;
volume.oninput=()=>{music.volume=Number(volume.value)/100;store.set("wm-volume",Number(volume.value))};
// La pista elegida se repite en bucle. El botón de la cabecera y el de Dados hacen lo mismo.
music.loop=true;
function musicState(){
  const label=tr(music.paused?"Activar música":"Pausar música");
  $("music-toggle").textContent=label;
  $("music-toggle").setAttribute("aria-pressed",!music.paused);
  const quick=$("music-quick");
  quick.setAttribute("aria-pressed",!music.paused);quick.title=label;quick.setAttribute("aria-label",label);
  quick.classList.toggle("active",!music.paused);
}
music.onplay=music.onpause=musicState;
async function playMusic(){
  if(!music.getAttribute("src"))music.src="assets/"+track.value+".mp3";
  try{await music.play()}
  catch(error){
    if(error.name!=="AbortError"){
      musicState();notify("No se pudo reproducir la pista. Comprueba el audio y la conexión.");
    }
  }
}
function selectTrack(play){
  store.set("wm-track",track.value);
  music.pause();music.removeAttribute("src");music.load();
  if(play)playMusic();
}
track.onchange=()=>selectTrack(!music.paused);
// Recordar si el jugador quiere música. Los navegadores no reproducen sin un gesto previo,
// así que se reanuda con la primera pulsación en la página.
function toggleMusic(){
  const on=music.paused;
  store.set("wm-music",on);
  on?playMusic():music.pause();
}
$("music-toggle").onclick=$("music-quick").onclick=toggleMusic;
if(store.get("wm-music",false)){
  const resume=e=>{
    document.removeEventListener("pointerdown",resume,true);
    if(e.target.closest?.("#music-quick,#music-toggle"))return;
    if(music.paused&&store.get("wm-music",false))playMusic();
  };
  document.addEventListener("pointerdown",resume,true);
}
musicState();

// Ráfagas cortas de ruido filtrado y resonancia para simular los rebotes sobre madera.
let diceContext;
const sound=$("dice-sound");
sound.checked=store.get("wm-dice-sound",true)===true;
sound.onchange=()=>store.set("wm-dice-sound",sound.checked);
function readyAudio(){
  if(!sound.checked||!window.AudioContext)return;
  try{
    diceContext??=new AudioContext();
    if(diceContext.state==="suspended")diceContext.resume().catch(()=>{});
  }catch{diceContext=null}
}
for(const id of ["room-start","command-roll","dice-roll","cast-confirm","fight-roll","save-roll","shot-fire","shot-review","zone-roll","event-roll"])$(id).addEventListener("click",readyAudio,true);
function soundDice(count){
  if(!sound.checked)return;
  readyAudio();
  const context=diceContext;
  if(!context||context.state==="closed")return;
  const n=Math.min(count,7);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const when=context.currentTime+.015+i*.032+j*.125+Math.random()*.05;
    const length=Math.floor(context.sampleRate*.048);
    const buffer=context.createBuffer(1,length,context.sampleRate),samples=buffer.getChannelData(0);
    const hz=530+Math.random()*490;
    for(let k=0;k<length;k++){
      const t=k/context.sampleRate;
      samples[k]=((Math.random()-.5)*Math.exp(-210*t)+.34*Math.sin(t*hz*6.283)*Math.exp(-110*t))*
        (.75-j*.18)/Math.sqrt(n);
    }
    const source=context.createBufferSource();
    source.buffer=buffer;source.connect(context.destination);source.start(when);
  }
}
