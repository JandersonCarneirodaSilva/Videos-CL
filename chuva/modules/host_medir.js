// Uso: NODE_PATH=<global node_modules> node host_medir.js <tl: oficial|vazio|rascunho> <dirSaida> [t0=0] [t1=30] [porta=8780]
// Renderiza update(t) a 30 fps (região do boneco) e grava quadros + poses.json (pose dominante por quadro).
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{
  const [tl,out,a='0',b='30',porta='8780']=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch(); const p=await br.newPage({viewport:{width:1080,height:1920}});
  p.on('pageerror',e=>console.log('[erro]',e.message.slice(0,300)));
  await p.goto(`http://localhost:${porta}/chuva/modules/host_test.html?tl=${tl}`); await p.waitForFunction(()=>window.__ready,null,{timeout:60000});
  const poses=[]; const f0=Math.round(+a*30), f1=Math.round(+b*30);
  for(let f=f0;f<f1;f++){ const t=f/30; poses.push(await p.evaluate(t=>{window.renderAt(t);return window.host.debug(t).dominante},t));
    await p.screenshot({path:`${out}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:80,clip:{x:0,y:1230,width:620,height:690}}); }
  fs.writeFileSync(out+'/poses.json',JSON.stringify(poses)); await br.close();
})();
