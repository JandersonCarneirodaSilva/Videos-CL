// Uso: node host_amostras.js <dirSaida> [porta]  -> quadros de amostra (pulo 20.55, thump 33.3, geral) + deslocamento vertical do pulo
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const [out,porta='8792']=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch(); const p=await br.newPage({viewport:{width:1080,height:1920}});
  await p.goto(`http://localhost:${porta}/pulo/modules/host_test.html?tl=oficial`); await p.waitForFunction(()=>window.__ready);
  console.log(JSON.stringify(await p.evaluate(()=>{const r={};for(const t of [20.35,20.55,20.7,20.86,21.0,21.17,21.3,33.3,33.37,33.45,33.6])r[t]=window.host.acaoCue(t);return r})));
  for(const t of [0.3,5,20.35,20.55,20.86,21.17,33.3,33.4,45,58.8]){await p.evaluate(t=>window.renderAt(t),t);
    await p.screenshot({path:`${out}/t${t}.jpg`,type:'jpeg',quality:85,clip:{x:0,y:1100,width:720,height:820}});}
  await br.close();})();
