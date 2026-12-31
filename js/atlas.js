"use strict";

// El álbum se guarda aparte. Las ilustraciones son SVG comprimidos, sin cámara, selección ni herramientas.
const battleAtlas=(()=>{
  let database,queue=Promise.resolve(),current=null;
  function open(){
    return database??=new Promise((resolve,reject)=>{
      const req=indexedDB.open("wm-illustrated",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("albums");
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(new Error("IndexedDB"));
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function storage(id,book){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("albums",book===undefined?"readonly":"readwrite");
      const store=tx.objectStore("albums"),read=store.get(id);
      // Otra pestaña puede estar grabando la misma mesa. No sobreescribir su copia.
      read.onsuccess=()=>{
        if(book===null)store.delete(id);
        else if(book){
          if((read.result?.version||0)!==book.version)return tx.abort();
          try{store.put({...book,version:book.version+1},id)}catch{tx.abort()}
        }
      };
      tx.oncomplete=()=>{if(book)book.version++;resolve(read.result)};
      tx.onabort=()=>reject(tx.error);
    });
  }
  function picture(b,lang){
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 "+b.w+" "+b.h);
    svg.setAttribute("width",b.w*12);svg.setAttribute("height",b.h*12);
    svg.setAttribute("font-family","sans-serif");
    svg.innerHTML=terrainPatterns("table")+landscapeSvg(b,"table")+gridSvg(b)+pieceLayer(b,{clean:true,lang});
    for(const g of svg.querySelectorAll(".piece")){g.removeAttribute("data-id");g.removeAttribute("class")}
    return new XMLSerializer().serializeToString(svg);
  }
  async function compress(xml){
    const raw=new Blob([xml],{type:"image/svg+xml"});
    if(!window.CompressionStream||!window.DecompressionStream)return raw;
    const gz=raw.stream().pipeThrough(new CompressionStream("gzip"));
    return new Blob([await new Response(gz).arrayBuffer()],{type:"application/gzip"});
  }
  async function image(blob){
    if(blob.type==="application/gzip"){
      const raw=blob.stream().pipeThrough(new DecompressionStream("gzip"));
      blob=new Blob([await new Response(raw).arrayBuffer()],{type:"image/svg+xml"});
    }
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reject;reader.readAsDataURL(blob);
    });
  }
  function empty(){return {version:0,seq:0,pages:[],open:[],images:[],cover:0}}
  function status(){
    const a=current;
    $("atlas-status").textContent=a?.error?tr("Capturas en pausa. Descarga el informe antes de cerrar o libera espacio.") :
      a?.book?.pages.length?tr("Capturas")+" · "+a.book.pages.length+" · "+(a.book.images.reduce((n,i)=>n+i.size,0)/1048576).toFixed(2)+" MB":"";
  }
  function run(a,fn,force=false){
    queue=queue.then(async()=>{
      if(a.error&&!force)return;
      if(await fn(a.book)!==false)await storage(a.id,a.book);
    }).catch(()=>{a.error=true;database=null}).finally(()=>{if(current===a)status()});
  }
  function select(id){
    if(current?.id===id)return;
    const a=current=id?{id,book:empty()}:null;
    status();
    if(a)run(a,async()=>{a.book=await storage(id)||a.book;return false});
  }
  function remove(){
    const old=current;select(null);
    if(old)run(old,async()=>{await storage(old.id,null);return false},true);
  }
  function record({before,b,meta,labels,mode,rev,reason,note=""}){
    const a=current;
    if(!a)return;
    run(a,async book=>{
      let dirty=false;
      const last=()=>book.pages.at(-1);
      async function snap(state,kind){
        const xml=picture(state,labels.lang);
        let index=last()?.image;
        if(!last()||a.xml!==xml){
          const blob=await compress(xml);
          if(!last()||book.images[index].size!==blob.size||await image(book.images[index])!==await image(blob)){
            index=book.images.push(blob)-1;
          }
          a.xml=xml;
        }
        const t=state.turn,scores=labels.scores(state);
        if(["end","resume"].includes(kind)&&last()?.image===index&&!book.open.length&&
          JSON.stringify(scores)===JSON.stringify(last().scores))return;
        book.pages.push({image:index,w:state.w,h:state.h,title:labels.title(t,mode),
          kind,key:atlasEvents.key(t),scores,note,events:book.open});
        book.open=[];dirty=true;
      }
      if(reason==="reconnect"){
        if(book.rev===rev)return false;
        reason="gap";
      }
      if(rev!==undefined){
        if(!reason&&book.rev>=rev)return false;
        if(!reason&&book.rev!=null&&rev!==book.rev+1)reason="gap";
        book.rev=rev;dirty=true;
      }else delete book.rev;
      if(!last())await snap(b,reason==="reveal"?"reveal":"start");
      else if(reason==="resume"&&book.open.length){
        // Recarga: continuar el turno abierto sin interpretar el salto como un movimiento.
        if(last().key!==atlasEvents.key(b.turn)&&book.open[0].context.split("/").slice(0,3).join("/")!==atlasEvents.key(b.turn))await snap(b,"gap");
      }else if(reason){
        if(reason==="gap"&&before&&book.open.length)await snap(before,"turn");
        await snap(b,reason);
      }
      else if(before){
        if(before.w!==b.w||before.h!==b.h){
          await snap(before,"turn");
          await snap(b,"resume");
          return true;
        }
        if(atlasEvents.boundary(before.turn,b.turn,mode))await snap(before,"turn");
        const events=atlasEvents.collect(before,b,meta,labels);
        if(events.length){
          atlasEvents.add(book,events,meta,b.turn);
          dirty=true;
        }
      }
      return dirty;
    });
  }
  function checkpoint(){
    if(current)run(current,book=>{
      book.checkpoint={pages:book.pages.length,images:book.images.length,open:structuredClone(book.open)};
    });
  }
  function rewind(){
    const a=current;
    if(a)run(a,book=>{
      const c=book.checkpoint;
      if(!c){book.open=[];return}
      book.pages.length=c.pages;book.images.length=c.images;book.open=c.open;
      if(book.cover>=c.pages)book.cover=book.coverPart=0;
      delete book.checkpoint;a.xml=null;
    });
  }
  function edit(fn){
    if(current)run(current,fn,true);
    return queue;
  }
  return {select,remove,record,edit,status,checkpoint,rewind,image,ready:()=>queue,get book(){return current?.book}};
})();
