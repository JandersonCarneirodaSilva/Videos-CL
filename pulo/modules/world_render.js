// node world_render.js t1,t2,...   (amostras)  |  node world_render.js bench  (tempo por quadro)
const {chromium}=require('/opt/node-tools/node_modules/playwright'); const fs=require('fs');
(async()=>{
  const arg=process.argv[2]||'0', out=__dirname+'/world_amostras'; fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  p.on('console',m=>{const t=m.text(); if(!/GPU stall|ReadPixels/.test(t))console.log('[page]',t.slice(0,300))}); p.on('pageerror',e=>console.log('[erro]',e.message.slice(0,500)));
  await p.goto('http://localhost:8791/pulo/modules/world_test.html'+(process.argv[3]||'')); await p.waitForFunction(()=>window.__ready,null,{timeout:120000});
  if(arg==='det'){const crypto=require('crypto'),h=b=>crypto.createHash('md5').update(b).digest('hex');
    for(const t of [2,15,21.7,27,33.6,41,44,49,57]){const sh=async tt=>{await p.evaluate(t=>window.renderAt(t),tt);return h(await p.screenshot({type:'png'}))};
      const a=await sh(t);await sh(t+7.3);const b=await sh(t);console.log('t',t,a===b?'IGUAL':'DIFERENTE')}}
  else if(arg==='bench'){const ts=[1,3,6,10,14,18,20,21,23,26,28,31,33.5,35,39,42,45,46.5,50,56];let tot=0;
    for(const t of ts){const t0=Date.now();await p.evaluate(t=>window.renderAt(t),t);const sh=await p.screenshot({type:'jpeg',quality:90});const d=Date.now()-t0;tot+=d;console.log('t',t,d+'ms')}console.log('media',(tot/ts.length).toFixed(0)+'ms')}
  else for(const t of arg.split(',').map(Number)){await p.evaluate(t=>window.renderAt(t),t);await p.screenshot({path:`${out}/t_${String(t).replace('.','_')}.jpg`,type:'jpeg',quality:88})}
  await br.close();
})();
