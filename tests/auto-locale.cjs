"use strict";
const assert=require("node:assert/strict");
module.exports=async(browser,url)=>{
  const errors=[];
  for(const [language,expected] of [["pt-BR","pt-PT"],["en-GB","en"],["es-MX","es"],["fr-FR","es"]]){
    const p=await browser.newPage({locale:language,viewport:{width:320,height:680},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(6000);
    p.on("pageerror",e=>errors.push(e.message));
    try{
      await p.goto(url);
      const html=()=>p.getAttribute("html","lang");
      const choose=async sel=>{await p.tap("#language");await p.tap(sel)};
      assert.equal(await html(),expected);
      assert.equal(await p.evaluate(()=>localStorage.getItem("wm-language")),null);
      if(language!=="pt-BR")continue;
      assert.equal(await p.innerText("#tab-armies"),"Exércitos");
      await choose('[data-locale="pt"]');
      assert.equal(await p.evaluate(()=>localStorage.getItem("wm-language")),"pt");
      await choose('[data-locale="es"]');
      await p.reload();assert.equal(await html(),"es");
      await choose("#language-auto");
      assert.equal(await html(),"pt-PT");
      assert.equal(await p.evaluate(()=>localStorage.getItem("wm-language")),null);
      await p.reload();assert.equal(await html(),"pt-PT");
    }finally{await p.close()}
  }
  const p=await browser.newPage({locale:"de-DE"});
  p.on("pageerror",e=>errors.push(e.message));
  try{
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,"languages",{value:["de-DE","pt-AO","en-US"]});
      localStorage.setItem("wm-language","xx");
    });
    await p.goto(url);
    assert.equal(await p.getAttribute("html","lang"),"pt-PT");
  }finally{await p.close()}
  const fallback=await browser.newPage({locale:"en-US"});
  fallback.on("pageerror",e=>errors.push(e.message));
  try{
    await fallback.addInitScript(()=>{
      Object.defineProperty(navigator,"languages",{value:[]});
      for(const key of ["getItem","setItem","removeItem"]){
        const fn=Storage.prototype[key];
        Storage.prototype[key]=function(...args){
          if(args[0]==="wm-language")throw new DOMException("Blocked","SecurityError");
          return fn.apply(this,args);
        };
      }
    });
    await fallback.goto(url);
    assert.equal(await fallback.getAttribute("html","lang"),"en");
    await fallback.click("#language");await fallback.click('[data-locale="es"]');
    assert.equal(await fallback.getAttribute("html","lang"),"es");
    await fallback.reload();assert.equal(await fallback.getAttribute("html","lang"),"en");
  }finally{await fallback.close()}
  assert.deepEqual(errors,[]);
  console.log("Idioma del navegador, variantes regionales, preferencia manual y vuelta al modo automático OK");
};
