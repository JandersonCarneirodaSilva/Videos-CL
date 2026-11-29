// Uso: node host_medir.js <modo> <dirSaida> [args]   (sem servidor HTTP: Playwright page.route em http://render.local, como pulo/render.js)
//  quadros <dir> [t0=0] [t1=134]   -> grava quadros jpg da região do boneco + poses.json (pose dominante) + stats.json (nº poses visíveis, deslocamento)
//  amostras <dir> t1,t2,...        -> recortes 720x820 em cada t
//  troca <dir> t1,t2,...           -> 12 quadros (1/30 s) ao redor de cada t
const {chromium}=require('playwright'); const fs=require('fs'); const path=require('path');
const ROOT=path.resolve(__dirname,'../..'); const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
(async()=>{
  const [modo,out,a,b]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch(); const p=await br.newPage({viewport:{width:1080,height:1920}});
  p.on('pageerror',e=>console.log('[erro]',e.message.slice(0,300)));
  await p.route('http://render.local/**',r=>{const u=new URL(r.request().url()); const f=path.join(ROOT,decodeURIComponent(u.pathname));
    if(fs.existsSync(f)&&fs.statSync(f).isFile())r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'}); else r.fulfill({status:404,body:'nf'})});
  await p.goto('http://render.local/mil/modules/host_test.html'); await p.waitForFunction(()=>window.__ready,null,{timeout:60000});
  if(modo==='quadros'){
    const f0=Math.round(+(a||0)*30), f1=Math.round(+(b||134)*30); const poses=[]; const st={maxPoses:0,quadrosMulti:0,deslocFace:0,deslocBusto:0,deslocFaceSemEntrada:0};
    for(let f=f0;f<f1;f++){ const t=f/30;
      const r=await p.evaluate(t=>{window.renderAt(t);const n=[...document.querySelectorAll('#root canvas')].filter(c=>c.parentNode.style.display!=='none').length;
        return {d:window.host.debug(t).dominante,n,df:window.host.desloc(t),db:window.host.desloc(t,{x:300,y:1700})}},t);
      poses.push(r.d); st.maxPoses=Math.max(st.maxPoses,r.n); if(r.n>1)st.quadrosMulti++; st.deslocFace=Math.max(st.deslocFace,r.df); st.deslocBusto=Math.max(st.deslocBusto,r.db); if(t>1)st.deslocFaceSemEntrada=Math.max(st.deslocFaceSemEntrada,r.df);
      await p.evaluate(t=>window.renderAt(t),t); // desloc() chama update; reaplica
      await p.screenshot({path:`${out}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:70,clip:{x:0,y:1230,width:620,height:690}}); }
    fs.writeFileSync(out+'/poses.json',JSON.stringify(poses)); fs.writeFileSync(out+'/stats.json',JSON.stringify(st)); console.log(JSON.stringify(st));
  } else if(modo==='amostras'){
    for(const t of a.split(',').map(Number)){await p.evaluate(t=>window.renderAt(t),t); await p.screenshot({path:`${out}/t${String(t).replace('.','_')}.jpg`,type:'jpeg',quality:88,clip:{x:0,y:1100,width:720,height:820}});}
  } else if(modo==='troca'){
    for(const t0 of a.split(',').map(Number)) for(let k=-3;k<9;k++){const t=t0+k/30; await p.evaluate(t=>window.renderAt(t),t); await p.screenshot({path:`${out}/t${String(t0).replace('.','_')}_${String(k+3).padStart(2,'0')}.png`,clip:{x:0,y:1100,width:720,height:820}});}
  }
  await br.close();
})();
