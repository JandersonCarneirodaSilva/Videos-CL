// Uso: node host_troca.js <dirSaida> t1,t2,... [porta]  -> 12 quadros (1/30 s) ao redor de cada troca + prova de "1 pose visível por quadro" em 0..duração
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const [out,ts,porta='8780']=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch(); const p=await br.newPage({viewport:{width:1080,height:1920}});
  await p.goto(`http://localhost:${porta}/chuva/modules/host_test.html?tl=oficial`); await p.waitForFunction(()=>window.__ready);
  const bad=await p.evaluate(()=>{let m=0,max=0;const d=window.host.duracao;for(let f=0;f<d*30;f++){window.renderAt(f/30);const n=[...document.querySelectorAll('#root canvas')].filter(c=>c.parentNode.style.display!=='none').length;if(n>1)m++;max=Math.max(max,n)}return {quadros_com_mais_de_uma_pose:m,max_poses_visiveis:max}});
  console.log(JSON.stringify(bad));
  for(const t0 of ts.split(',').map(Number)) for(let k=-3;k<9;k++){const t=t0+k/30; await p.evaluate(t=>window.renderAt(t),t);
    await p.screenshot({path:`${out}/t${String(t0).replace('.','_')}_${String(k+3).padStart(2,'0')}.png`,clip:{x:0,y:1100,width:720,height:820}});}
  await br.close(); })();
