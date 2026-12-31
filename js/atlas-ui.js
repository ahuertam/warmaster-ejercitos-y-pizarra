"use strict";

const atlasUI=(()=>{
  let report,pages=[],index=0,request=0,base,placing=null;
  const word=k=>translate(k,report.lang);
  const types={move:"Movimiento",turn:"Giro",brigade:"Brigada",charge:"Carga",support:"Apoyo de infantería",retreat:"Retroceso",shot:"Disparo",spell:"Magia",loss:"Baja"};
  const kinds={start:"Posición inicial",highlight:"Momento destacado",end:"Cierre",gap:"Corte de conexión",resume:"Registro reanudado",reveal:"Despliegue"};
  const label=p=>[kinds[p.kind]&&word(kinds[p.kind]),p.title,p.part].filter(Boolean).join(" · ");
  const legend=()=>["➜ "+word("Movimiento"),"✹ "+word("Carga"),"┄ "+word("Disparo"),"◇ "+word("Magia"),"⇢ "+word("Retroceso"),"✕ "+word("Baja")].join("　");
  function summary(e){
    const who=e.actor&&battle.names[e.actor]?[word(battle.names[e.actor])]:[];
    if(e.actor&&battle.team(e.actor)!==e.actor)who.push(word("Bando")+" "+word(battle.names[battle.team(e.actor)]));
    const reply=e.reply&&[e.defender&&word(battle.names[e.defender]),e.reply].filter(Boolean).join(" · ");
    const isShot=e.kind==="shot"&&e.roll!=null;
    return [who.join(" / "),!isShot&&word(types[e.style||e.kind]),!isShot&&e.name,e.distance>.001&&e.distance.toFixed(1)+" cm",
      e.turn&&Math.round(e.turn*10)/10+"°",e.description,reply,e.applied&&word("Efecto aplicado"),e.comment].filter(Boolean).join(" · ");
  }
  function split(book){
    return book.pages.flatMap((source,i)=>{
      const count=Math.max(1,Math.ceil(source.events.length/5));
      return Array.from({length:count},(_,n)=>({...source,source,i,n,part:count>1?(n+1)+"/"+count:"",
        events:source.events.slice(n*5,n*5+5)}));
    });
  }
  const pt=p=>p.x+","+p.y;
  function star(p,r){
    return Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8,d=i%2?r*.54:r;
      return pt({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)});
    }).join(" ");
  }
  function overlay(page){
    const {w,h}=page,r=Math.max(1.7,Math.max(w,h)/66),used=[],badges=[];
    const marks=page.events.map((e,i)=>{
      if(e.hidden)return "";
      const k=e.style||e.kind,a=e.from,b=e.to;
      const color=({spell:"#ccabff",charge:"#ff8153",loss:"#ff715e",shot:"#fff8ce",retreat:"#90e6ec"})[k]||"#ffdb78";
      const dark="#19191e",size=k==="charge"?1.25:.72;
      let s=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><title>${esc(summary(e))}</title>`;
      for(const poly of e.shape||[])s+=`<polygon points="${poly.map(pt).join(" ")}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width=".34" stroke-dasharray=".8 .55"/>`;
      if(e.radius)s+=`<circle cx="${a.x}" cy="${a.y}" r="${e.radius}" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-width=".65" stroke-dasharray="2 1"/>`;
      if(k==="loss")s+=`<path d="M${b.x-2} ${b.y-2}l4 4m0 -4l-4 4" stroke="${color}" stroke-width="1.25"/>`;
      if(a&&geometry.distance(a,b)>.1){
        const dist=geometry.distance(a,b),angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
        const head=Math.min(dist*.42,r*1.25),dash=k==="shot"?"2 1":k==="spell"?".4 1.1":k==="retreat"?"3 1":"none";
        s+=`<g transform="translate(${a.x} ${a.y}) rotate(${angle})" stroke-dasharray="${dash}">
          <path d="M0 0H${dist-head*.65}" stroke="${dark}" stroke-width="${size+.48}"/>
          <path d="M0 0H${dist-head*.65}" stroke="${color}" stroke-width="${size}"/>
          <path transform="translate(${dist} 0) scale(${head})" d="M0 0L-1 .52 -.76 0 -1 -.52Z" stroke-dasharray="none"
            stroke="${k==="retreat"?color:dark}" fill="${k==="retreat"?dark:color}" stroke-width=".1"/></g>`;
      }
      if(e.turn){
        const t=Math.sign(e.turn);
        s+=`<g transform="translate(${b.x} ${b.y}) rotate(${b.rot||0}) scale(${t} 1)" stroke="${color}" stroke-width=".6">
          <path d="M-3 0a3 3 0 0 1 6 0m-1.6 -1.5L3 0l1 -1.8"/></g>
          <text x="${b.x}" y="${b.y+3.8}" fill="white" text-anchor="middle" stroke="${dark}" stroke-width=".6" paint-order="stroke" font-size="2.1">${Math.round(e.turn*10)/10}°</text>`;
      }
      if(k==="charge")s+=`<polygon points="${star(e.contact||b,r*1.26)}" fill="#ff8042" stroke="#fff1bc" stroke-width=".42"/>`;
      if(k==="spell")s+=`<path d="M${b.x} ${b.y-2}l1.5 2 -1.5 2 -1.5 -2Z" stroke="${color}" stroke-width=".62"/>`;
      const anchor=k==="charge"?e.contact||b:a?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:b;
      const fit=p=>({x:Math.min(w-r-.6,Math.max(r+.6,p.x)),y:Math.min(h-r-.6,Math.max(r+.6,p.y))});
      let pos=fit(e.pos||anchor);
      if(!e.pos)for(let j=0;j<20;j++){
        const d=r*(2.25+Math.floor(j/8)*2),angle=j*Math.PI/4;
        pos=fit({x:anchor.x+d*Math.cos(angle),y:anchor.y+d*Math.sin(angle)});
        if(geometry.distance(pos,anchor)>r*1.6&&used.every(p=>geometry.distance(pos,p)>r*2.15))break;
      }
      used.push(pos);
      badges.push(`<path d="M${pt(anchor)}L${pt(pos)}" stroke="#fff1cc" stroke-width=".3"/>
        <circle cx="${pos.x}" cy="${pos.y}" r="${r}" fill="${dark}" stroke="${color}" stroke-width=".45"/>
        <text x="${pos.x}" y="${pos.y+r*.43}" fill="white" font-size="${r*1.24}" font-weight="bold" text-anchor="middle">${i+1}</text>`);
      return s+"</g>";
    }).join("");
    return marks+badges.join("");
  }
  function map(page,src){
    const {w,h}=page;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w*10}" height="${h*10}" role="img" font-family="sans-serif" aria-label="${esc(label(page))}"><image href="${src}" width="${w}" height="${h}"/>${overlay(page)}</svg>`;
  }
  function save(content,type,name){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([content],{type}));
    link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  }
  function editor(e,i){
    const changeable=["move","retreat","charge"].includes(e.kind);
    return `<li><strong>${esc(summary(e))}</strong>
      <details><summary>${tr("Editar acción")}</summary>
      <div class="row wrap">
        ${changeable?'<select data-edit="style" aria-label="'+tr("Tipo de maniobra")+'">'+["move","charge","retreat"].map(t=>'<option value="'+t+'" '+((e.style||e.kind)===t?"selected":"")+'>'+tr(types[t])+'</option>').join("")+'</select>':""}
        <button data-place="${i}">${tr("Mover número")}</button>
        <label class="inline"><input type="checkbox" data-edit="hidden" ${e.hidden?"checked":""}>${tr("Ocultar marca")}</label>
        ${e.kind==="spell"&&e.success&&!e.dispelled?'<label class="inline"><input type="checkbox" data-edit="applied" '+(e.applied?"checked":"")+'>'+tr("Efecto aplicado")+'</label>':""}
      </div>
      <input data-edit="comment" maxlength="240" placeholder="${tr("Comentario")}" aria-label="${tr("Comentario")}" value="${esc(e.comment)}">
      </details></li>`;
  }
  function feedback(t){$("atlas-feedback").textContent=tr(t)}
  function refresh(page){
    $("atlas-canvas").innerHTML=map(page,base);
    $("atlas-canvas").classList.toggle("placing",placing!==null);
    $("atlas-guide").textContent=placing===null?legend():tr("Toca el mapa para situar el número.");
  }
  async function render(n){
    const token=++request;
    placing=null;base=null;
    index=Math.max(0,Math.min(n,pages.length-1));
    const page=pages[index];
    $("atlas-prev").disabled=index===0;$("atlas-next").disabled=index>=pages.length-1;
    $("atlas-pages").selectedIndex=index;
    $("atlas-sheet").replaceChildren();
    $("atlas-download").disabled=$("atlas-map").disabled=true;
    if(!page)return feedback("Todavía no hay capturas.");
    const src=await battleAtlas.image(battleAtlas.book.images[page.image]);
    if(token!==request)return;
    base=src;
    $("atlas-sheet").innerHTML=`<div class="atlas-left">
      <div id="atlas-canvas"></div><small id="atlas-guide"></small>
      <div class="row wrap"><button id="atlas-zoom">${tr("Ampliar mapa")}</button>
      <button id="atlas-cover" class="${isCover(page)?"active":""}">★ ${tr("Portada")}</button></div>
      <label>${tr("Comentario del general")}<textarea id="atlas-note" maxlength="600" rows="2">${esc(page.source.note)}</textarea></label>
      </div><div class="atlas-details"><h3>${esc(label(page))}</h3>
      <ol>${page.events.map(editor).join("")}</ol>
      <small>${page.scores.map(esc).join("<br>")}</small></div>`;
    refresh(page);
    $("atlas-download").disabled=$("atlas-map").disabled=false;
    $("atlas-zoom").onclick=()=>{
      const large=$("atlas-canvas").classList.toggle("large");
      $("atlas-zoom").textContent=tr(large?"Ajustar mapa":"Ampliar mapa");
    };
    $("atlas-cover").onclick=()=>{
      battleAtlas.edit(book=>{book.cover=page.i;book.coverPart=page.n});
      $("atlas-cover").classList.add("active");
    };
    $("atlas-note").onchange=e=>battleAtlas.edit(()=>{page.source.note=e.target.value});
    const rows=[...$("atlas-sheet").querySelectorAll("li")];
    rows.forEach((row,i)=>{
      const event=page.events[i];
      for(const field of row.querySelectorAll("[data-edit]"))field.onchange=()=>{
        event[field.dataset.edit]=field.type==="checkbox"?field.checked:field.value;
        row.querySelector("strong").textContent=summary(event);
        refresh(page);battleAtlas.edit(()=>{});
      };
      row.querySelector("[data-place]").onclick=()=>{
        placing=placing===i?null:i;refresh(page);
        $("atlas-canvas").scrollIntoView({block:"center"});
      };
    });
    $("atlas-canvas").onclick=e=>{
      if(placing===null)return;
      const svg=$("atlas-canvas").firstChild;
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      const event=page.events[placing];event.pos={x,y};event.hidden=false;
      rows[placing].querySelector('[data-edit="hidden"]').checked=false;
      placing=null;refresh(page);battleAtlas.edit(()=>{});
    };
  }
  async function show(on,info){
    report=info;
    $("report-dialog").classList.toggle("illustrated",!!on);
    $("atlas-content").hidden=!on;
    $("report-content").hidden=$("report-download").hidden=!!on;
    $("atlas-view").classList.toggle("active",!!on);$("atlas-text").classList.toggle("active",!on);
    const token=++request;
    $("atlas-sheet").replaceChildren();
    if(!on)return;
    feedback("");
    await battleAtlas.ready();
    if(token!==request)return;
    pages=split(battleAtlas.book);
    $("atlas-pages").replaceChildren(...pages.map((p,i)=>new Option((i+1)+" / "+pages.length+" · "+label(p),i)));
    await render(pages.length-1);
  }
  $("atlas-prev").onclick=()=>render(index-1);
  $("atlas-next").onclick=()=>render(index+1);
  $("atlas-pages").onchange=e=>render(+e.target.value);
  $("atlas-map").onclick=()=>save(map(pages[index],base),"image/svg+xml","Warmaster-"+(index+1)+".svg");
  function isCover(page){
    const book=battleAtlas.book;
    return book.cover===page.i&&(book.coverPart||0)===page.n;
  }
  // El HTML autónomo comparte cada mapa entre portada, láminas y galería. Sin scripts.
  async function download(){
    await battleAtlas.ready();
    const book=battleAtlas.book,{log,lang,markup}=report;
    const sheets=split(book);
    const cover=Math.max(0,sheets.findIndex(isCover));
    const view=(p,i)=>`<svg viewBox="0 0 ${p.w} ${p.h}" aria-label="${esc(label(p))}"><use href="#plate${i}"/></svg>`;
    function detail(p,i){
      if(p.kind!=="highlight")return "";
      const e=p.events.find(e=>!e.hidden&&(e.style||e.kind)==="charge")||p.events.findLast(e=>!e.hidden);
      if(!e)return "";
      const centre=e.contact||e.to,w=p.w*.42,h=p.h*.35;
      const x=Math.max(0,Math.min(p.w-w,centre.x-w/2)),y=Math.max(0,Math.min(p.h-h,centre.y-h/2));
      return `<svg class="detail" viewBox="${x} ${y} ${w} ${h}" aria-label="${esc(summary(e))}"><use href="#plate${i}"/></svg>`;
    }
    const blocks=s=>s.map(t=>"<p>"+esc(t)+"</p>").join("");
    const html=[`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
      <title>Warmaster · ${esc(log.name)}</title><style>
      *{box-sizing:border-box}body{margin:auto;max-width:1180px;background:#eee7d7;color:#292521;font:16px/1.5 system-ui;overflow-wrap:anywhere}
      header,article,footer,details{padding:4%;border-block-start:5px solid #6c3125}
      h1,h2,h3{font: bold 2em Georgia,serif;color:#682a21;margin:.3em 0}h1{font-size:clamp(2rem,6vw,4rem)}
      p{margin:.5em 0}svg{display:block;width:100%;height:auto}figure{margin:0;min-width:0;overflow:auto}
      .detail{overflow:hidden;margin-top:1em;border:2px solid #ad7b4e;max-height:30vh}
      @media print{.detail{display:none}}
      header{text-align:center}header svg{max-height:58vh;margin:auto}small,a{color:#643a24}li{margin-bottom:1em;break-inside:avoid}
      li::marker{font-weight:bold;color:#8a2c1e}aside{font:italic 1.3em Georgia,serif;border-left:3px solid #ad7b4e;padding:.6em;white-space:pre-wrap}
      nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:16px}nav a{break-inside:avoid}
      @media screen and (min-width:860px){.story{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:1em}.story:has(ol:empty){display:block}}
      @media screen{figure input:checked+div{overflow:auto;max-height:80vh}figure input:checked+div svg{width:210%;min-width:880px}
      figure label{color:#682a21;cursor:pointer;text-decoration:underline}figure input:focus-visible+div{outline:2px solid #682a21}}
      figure input{position:absolute;width:1px;height:1px;opacity:0}
      @page{size:A4;margin:13mm}@media print{body{background:white;font-size:10pt}article,footer{break-before:page}
      svg,header svg{max-height:126mm}header,article,footer{padding:2mm}aside{font-size:11pt}nav{grid-template-columns:repeat(3,1fr)}details,figure label,figure input{display:none}}
      </style></head><body><svg width="0" height="0" style="position:absolute;width:0;height:0"><defs>`];
    for(const [i,blob] of book.images.entries()){
      const p=book.pages.find(x=>x.image===i);
      if(p)html.push(`<image id="base${i}" width="${p.w}" height="${p.h}" href="${await battleAtlas.image(blob)}"/>`);
    }
    sheets.forEach((p,i)=>html.push(`<g id="plate${i}"><use href="#base${p.image}"/>${overlay(p)}</g>`));
    html.push(`</defs></svg><header><small>WARMASTER　✦　${word("Informe de batalla ilustrado")}</small>
      <h1>${esc(log.name)}</h1>${esc(log.started)} · ${esc(log.scene)}
      ${blocks(log.roster)}${view(sheets[cover],cover)}<a href="#gallery">${word("Galería")}</a></header>`);
    sheets.forEach((p,i)=>html.push(`<article id="map${i}"><small>WARMASTER　/　${i+1}　✦　${p.w} × ${p.h} cm</small>
      <h2>${esc(label(p))}</h2><div class="story"><figure><input type="checkbox" id="zoom${i}"><div>${view(p,i)}</div>
      <label for="zoom${i}">${word("Ampliar mapa")} / ${word("Ajustar mapa")}</label><br><small>${legend()}</small></figure>
      <div><ol>${p.events.map(e=>"<li>"+esc(summary(e))+"</li>").join("")}</ol>${detail(p,i)}</div></div>
      ${p.note?"<aside>"+esc(p.note)+"</aside>":""}${blocks(p.scores)}</article>`));
    html.push(`<footer><h2>${word("Último marcador registrado")}</h2>${blocks(log.scores)}<h2 id="gallery">${word("Galería")}</h2><nav>`);
    sheets.forEach((p,i)=>html.push(`<a href="#map${i}">${view(p,i)}${i+1}. ${esc(label(p))}</a>`));
    html.push("</nav></footer><details><summary>"+word("Registro")+"</summary>"+markup()+"</details></body></html>");
    save(html.join(""),"text/html;charset=utf-8",word("Informe - ")+log.name+".html");
  }
  $("atlas-download").onclick=async()=>{
    $("atlas-download").disabled=true;
    try{await download()}catch{feedback("No se pudo exportar la mesa.")}
    finally{$("atlas-download").disabled=false}
  };
  return {show};
})();
