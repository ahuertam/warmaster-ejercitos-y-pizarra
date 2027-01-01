"use strict";

(()=>{
  const dialog=$("missions"),catalog=training.catalog,letters="ABC";
  const t=(es,en,pt)=>locale==="pt"?pt:english?en:es;
  const key="wm-training-v1";
  let book,mission,index,step,solved;
  const completed=()=>new Set(store.get(key,[]).filter(id=>catalog.some(m=>m.id===id)));
  const distanceLabel=text=>english?text:text.replace(/(\d)\.(\d)/,"$1,$2");
  function focus(el){
    dialog.scrollTop=0;
    el.focus({preventScroll:true});
  }
  function home(){
    book=missionText(locale);
    const done=completed();
    $("mission-title").textContent=tr("Misiones de aprendizaje")+" · "+done.size+"/"+catalog.length;
    $("mission-home").hidden=false;$("mission-run").hidden=true;
    $("mission-intro").textContent=t("Elige una maniobra. Resolverás una situación en una mesa aparte, con tiradas de ejemplo y tantos intentos como necesites.",
      "Choose a manoeuvre. Practise on a separate table with example rolls and as many attempts as you need.",
      "Escolhe uma manobra. Pratica numa mesa separada com lançamentos de exemplo e tantas tentativas quantas precisares.");
    $("mission-list").replaceChildren(...catalog.map(({id,landscape},i)=>{
      const b=document.createElement("button"),m=book[id];
      b.dataset.mission=id;
      b.classList.toggle("complete",done.has(id));
      const badge=done.has(id)?"✓":String(i+1).padStart(2,"0");
      b.innerHTML=`<span class="mission-emblem" style="--land:${landscapes[landscape][1]}">${badge}</span>
        <span><strong>${esc(m.title)}</strong><small>${esc(m.topic)} · ${m.steps.length} ${t("pasos","steps","passos")}</small></span><span>›</span>`;
      b.onclick=()=>begin(i);
      return b;
    }));
    focus($("mission-title"));
  }
  function begin(i){
    index=i;step=0;
    mission=training.build(catalog[i].id);
    $("mission-home").hidden=true;$("mission-run").hidden=false;
    $("mission-title").textContent=book[mission.id].title;
    $("mission-rule").href="https://warmaster.info/en/revolution/"+(mission.id==="magic"?"armies/empire":"rules/"+mission.rule);
    present();
  }
  const text=(x,y,s,size=1.85,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="#fff9df" font-size="${size}" font-weight="700" stroke="#141716" stroke-width=".58" paint-order="stroke">${esc(s)}</text>`;
  function trace({a,b,text:caption,style},compare){
    const color={target:"#ffb555",move:"#93ffe0",measure:"#fff6dc",spell:"#edb2ff"}[style];
    const dash=style==="measure"?'stroke-dasharray=".9 .65"':"";
    const [x,y]=a,[u,v]=b;
    // Aparta las cifras hacia el exterior cuando se comparan varios blancos.
    const side=compare&&style==="measure"?(u>x?1:-1):0;
    const anchor=side>0?"start":side<0?"end":"middle";
    const d=`M${x} ${y}L${u} ${v}`;
    const end=style==="measure"?"":`<path d="M0 0L-2 1 -1.5 0 -2 -1Z" transform="translate(${u} ${v}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})" fill="${color}" stroke="#162524" stroke-width=".18"/>`;
    return `<g ${dash}><path d="${d}" stroke="#20201d" stroke-width=".65"/><path d="${d}" stroke="${color}" stroke-width=".34"/></g>${end}`+
      (caption?text((x+u)/2+side*.7,(y+v)/2+.45,distanceLabel(caption),1.95,anchor):"");
  }
  function chart(s,copy,trial=null){
    const state=trial?.state||(solved?s.after:s.before),svg=$("mission-map"),art=unitIllustrations(true,locale,"lesson-mini-");
    let g=terrainPatterns("lesson")+landscapeSvg(state,"lesson");
    const units=state.pieces.filter(p=>p.kind==="unit");
    for(const p of state.pieces.filter(p=>p.kind==="terrain")){
      g+=`<g transform="translate(${p.x} ${p.y})">${shapeSvg(p,p.w,p.h,terrainFill(p),"lesson")}</g>`;
    }
    const marks=trial?.marks||(solved&&s.result.length?s.result:s.marks);
    if(solved&&!trial)for(const p of s.before.pieces.filter(p=>p.kind==="unit")){
      const dest=units.find(q=>q.id===p.id);
      if(dest&&dest.stands<p.stands){
        const remaining=geometry.stands(dest);
        for(const stand of geometry.stands(p)){
          if(!remaining.some(q=>geometry.distance(stand,q)<.01))g+=text(stand.x,stand.y+.8,"×",2.5);
        }
        continue;
      }
      if(dest&&geometry.distance(dest,p)<.01)continue;
      g+=`<polygon points="${geometry.contour(p).map(q=>q.x+","+q.y).join(" ")}" fill="#16252455" stroke="#fff1bc" stroke-width=".24" stroke-dasharray=".6 .45"/>`;
      if(!dest)g+=text(p.x,p.y+1,"×",3.5);
    }
    g+=marks.map(mark=>trace(mark,marks.length>1)).join("");
    if(!solved)for(const [x,y,dy] of s.pins)if(dy)g+=`<path d="M${x} ${y}v${dy}" stroke="#fff1bc" stroke-width=".34"/>`;
    for(const p of units){
      const [w,h]=dims(p),name=pieceLabel(p);
      const color=sideColor(p.side),fill=p.side==="a"?"#a8ddff":"#ffbaad";
      const option=solved?-1:s.pins.findIndex(([x,y])=>p.x===x&&p.y===y);
      g+=`<g ${option>=0?'data-answer="'+option+'"':""} transform="translate(${p.x} ${p.y}) rotate(${p.rot})"><title>${esc(name)}</title>
        ${trial?.hits?.includes(p)?`<rect x="${-w/2-.6}" y="${-h/2-.6}" width="${w+1.2}" height="${h+1.2}" fill="#ffdc65"/>`:""}
        <rect x="${-w/2-.16}" y="${-h/2-.16}" width="${w+.32}" height="${h+.32}" fill="${fill}" rx="${p.character?1.5:.4}"/>
        ${shapeSvg(p,w,h,color,"lesson")}${art.draw(p)}
        ${p.character?"":standMarks(p,w,h)}</g>`;
      const symbol=p.confused?"!":p.character?(p.tipo==="General"?"G":t("M","W","M")):p.brigade?"B":"";
      if(symbol)g+=text(p.x,p.y+.6,symbol,1.8);
    }
    // Se muestra la distancia entre peanas. Los números nunca dependen del zoom de la mesa principal.
    g+='<path d="M14 54v1h10v-1" stroke="#fff5ce" stroke-width=".32" fill="none"/>'+text(19,53.35,"10 cm",1.65);
    svg.setAttribute("aria-label",copy.topic+" · "+units.map(p=>pieceLabel(p)).join(", "));
    svg.innerHTML=art.defs()+g;
    const pins=$("mission-pins");pins.replaceChildren();
    for(const g of svg.querySelectorAll("[data-answer]"))g.onclick=()=>answer(+g.dataset.answer);
    if(!solved)s.pins.forEach(([x,y,dy=0],i)=>{
      const pin=document.createElement("button");
      pin.textContent=letters[i];pin.dataset.choice=i;
      pin.tabIndex=-1;
      pin.setAttribute("aria-label",letters[i]+" · "+copy.steps[step].options[i]);
      pin.style.left=(x-11)/68*100+"%";pin.style.top=(y+dy-15)/43*100+"%";
      pin.onclick=()=>answer(i);
      pins.append(pin);
    });
  }
  function experiment(){
    const spec={
      orders:[1,18,53,22,t("Mueve al general","Move the General","Move o general")],
      flank:[0,-90,90,0,t("Cambia el ángulo","Change the angle","Muda o ângulo")],
      magic:[0,-50,50,37,t("Apunta el rayo","Aim the beam","Aponta o raio")],
      support:[0,0,10,0,t("Separa las filas","Separate the ranks","Separa as filas")]
    }[mission.id];
    if(!spec||spec[0]!==step)return;
    const [,min,max,value,label]=spec,slider=$("mission-slider");
    $("mission-adjust").textContent=label;
    Object.assign(slider,{min,max,value});
    $("mission-lab").hidden=false;
    $("mission-reading").textContent=t("Prueba otras posiciones con el deslizador.","Try other positions with the slider.","Experimenta outras posições com o controlo.");
    slider.oninput=()=>{
      const trial=training.explore(mission,step,+slider.value);
      let reading;
      if(trial.zone)reading=slider.value+"° · "+tr(trial.zone.name)+(trial.zone.tie?" / "+tr(trial.zone.tie)+" · 1D6":"");
      else if(trial.hits)reading=slider.value+"° · "+(trial.hits.map(p=>tr(battle.names[p.side])+" · "+pieceLabel(p)).join(", ")||t("Sin blancos","No targets","Sem alvos"));
      else if(trial.total!=null)reading=trial.distance.toFixed(1)+" cm · "+tr("Mando")+" "+trial.total+" · 2D6";
      else reading=slider.value+" cm · "+tr("Apoyos propios")+" +"+trial.count;
      slider.setAttribute("aria-valuetext",distanceLabel(reading));
      $("mission-reading").textContent=t("Prueba","Experiment","Teste")+" · "+distanceLabel(reading);
      chart(mission.steps[step],book[mission.id],trial);
      $("mission-restore").hidden=false;
    };
    slider.removeAttribute("aria-valuetext");
    $("mission-restore").hidden=true;
    $("mission-restore").onclick=()=>{
      chart(mission.steps[step],book[mission.id]);
      experiment();
      slider.focus();
    };
  }
  function present(){
    solved=false;
    $("mission-practice").hidden=true;
    const copy=book[mission.id],s=mission.steps[step],task=copy.steps[step];
    $("mission-count").textContent=copy.topic+" · "+(step+1)+"/"+mission.steps.length;
    $("mission-question").textContent=task.question;
    $("mission-direction").textContent=t("▲ Frente","▲ Front","▲ Frente");
    $("mission-side").textContent=t("Azul · tus tropas","Blue · your troops","Azul · as tuas tropas");
    $("mission-feedback").replaceChildren();
    $("mission-lab").hidden=true;
    $("mission-next").hidden=true;$("mission-hint").hidden=false;
    $("mission-options").replaceChildren(...task.options.map((label,i)=>{
      const b=document.createElement("button");
      const distance=s.pins.length===s.marks.length&&s.marks[i]?.text;
      b.innerHTML="<span>"+letters[i]+"</span>"+esc(label)+(distance?" · "+esc(distanceLabel(distance)):"");
      b.onclick=()=>answer(i);
      return b;
    }));
    chart(s,copy);
    focus($("mission-question"));
  }
  function message(title,explanation,kind){
    const el=$("mission-feedback");
    el.className=kind;
    el.innerHTML="<strong>"+esc(title)+"</strong> "+esc(explanation);
    $("mission-hint").hidden=true;
  }
  function answer(i){
    if(solved)return;
    const s=mission.steps[step],copy=book[mission.id],task=copy.steps[step];
    const btn=$("mission-options").children[i];
    if(i!==s.answer){
      btn.classList.add("miss");
      $("mission-pins").children[i]?.classList.add("miss");
      message(t("Prueba otra vez.","Try again.","Tenta outra vez."),task.hint,"retry");
      $("mission-feedback").scrollIntoView({block:"nearest"});
      return;
    }
    solved=true;
    const practice=$("mission-practice");
    practice.textContent=t("Practicar en mesa","Practise on the board","Praticar no tabuleiro");
    practice.hidden=detachedTable;
    practice.onclick=()=>{
      const frame=document.createElement("iframe"),sheet=document.createElement("dialog");
      sheet.id="practice-sheet";sheet.setAttribute("aria-label",practice.textContent);frame.title=copy.title;
      frame.src="index.html#practice="+mission.id;
      sheet.append(frame);document.body.append(sheet);
      sheet.onclose=()=>{sheet.remove();practice.focus()};
      sheet.showModal();
    };
    btn.classList.add("right-choice");
    for(const choice of $("mission-options").children)choice.hidden=btn!==choice;
    btn.disabled=true;
    chart(s,copy);
    experiment();
    const last=step===mission.steps.length-1,done=completed();
    if(last){done.add(mission.id);store.set(key,[...done])}
    message(last?t("Misión superada.","Mission complete.","Missão concluída."):t("Correcto.","Correct.","Correto."),task.why,"success");
    const next=$("mission-next");
    next.hidden=false;
    next.textContent=!last?t("Siguiente paso","Next step","Próximo passo"):
      index<catalog.length-1?t("Siguiente misión","Next mission","Próxima missão"):t("Ver misiones","View missions","Ver missões");
    const control=$("mission-lab").hidden?next:$("mission-slider");
    control.focus({preventScroll:true});
    $("mission-feedback").scrollIntoView({block:"nearest"});
    control.scrollIntoView({block:"nearest"});
  }
  $("mission-hint").onclick=()=>{
    message(t("Pista","Hint","Dica")+" ·",book[mission.id].steps[step].hint,"hint");
    $("mission-options").firstElementChild.focus({preventScroll:true});
    $("mission-feedback").scrollIntoView({block:"nearest"});
  };
  $("mission-next").onclick=()=>{
    if(!solved)return;
    if(step+1<mission.steps.length){step++;present()}
    else if(index+1<catalog.length)begin(index+1);
    else home();
  };
  $("mission-reset").onclick=()=>begin(index);
  $("mission-index").onclick=home;
  $("mission-file").onclick=()=>{
    const initial={...mission.steps[0].before,nombre:book[mission.id].title};
    const blob=new Blob([archive.write(initial)],{type:"application/json"});
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);link.download="warmaster-"+mission.id+".warmaster.json";
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  for(const entry of document.querySelectorAll("[data-lessons]")){
    entry.onclick=()=>{dialog.showModal();home()};
  }
})();
