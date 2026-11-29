// node world_render.js t1,t2,...  (amostras em world_amostras/) | cenas (1 quadro por cena, meio) | det | bench | bench2
// Sem servidor HTTP: Playwright page.route em http://render.local (como pulo/render.js).
const {chromium}=require('/opt/node-tools/node_modules/playwright'); const fs=require('fs'); const path=require('path'); const crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..'); const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
(async()=>{
  const arg=process.argv[2]||'0', out=__dirname+'/world_amostras'; fs.mkdirSync(out,{recursive:true});
  const tl=JSON.parse(fs.readFileSync(ROOT+'/mil/timeline.json','utf8'));
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  p.on('console',m=>{const t=m.text(); if(!/GPU stall|ReadPixels/.test(t))console.log('[page]',t.slice(0,300))}); p.on('pageerror',e=>console.log('[erro]',e.message.slice(0,600)));
  await p.route('http://render.local/**',r=>{const u=new URL(r.request().url()); const f=path.join(ROOT,decodeURIComponent(u.pathname));
    if(fs.existsSync(f)&&fs.statSync(f).isFile())r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'}); else r.fulfill({status:404,body:'nf'})});
  await p.goto('http://render.local/mil/modules/world_test.html'+((process.argv[3]&&process.argv[3][0]==='?'?process.argv[3]:''))); await p.waitForFunction(()=>window.__ready||window.__err,null,{timeout:180000});
  const nm=t=>`t_${String(t).replace('.','_')}.jpg`;
  const shot=async(t,name)=>{await p.evaluate(t=>window.renderAt(t),t); await p.screenshot({path:`${out}/${name}`,type:'jpeg',quality:86})};
  const mids=tl.cenas.map(c=>+(c.t0+(c.t1-c.t0)*0.55).toFixed(2));
  if(arg==='det'){const h=b=>crypto.createHash('md5').update(b).digest('hex'); let ok=0,n=0;
    for(const t of [3,10,19,24,28.5,33,37,44,48.5,51,55,63,70,74,80,85,92,95,99,101,106,112,118,124,130]){const sh=async tt=>{await p.evaluate(t=>window.renderAt(t),tt);return h(await p.screenshot({type:'png'}))};
      const a=await sh(t);await sh(t+7.3);const b=await sh(t);n++;if(a===b)ok++;console.log('t',t,a===b?'IGUAL':'DIFERENTE')}console.log('determinismo',ok+'/'+n)}
  else if(arg==='bench'||arg==='bench2'){const ts=arg==='bench'?mids:[1,5,20,24,48,52,62,74,84,100,112,119,128];let tot=0,mx=0;
    for(const t of ts){const t0=Date.now();await p.evaluate(t=>window.renderAt(t),t);const sh=await p.screenshot({type:'jpeg',quality:86});const d=Date.now()-t0;tot+=d;mx=Math.max(mx,d);console.log('t',t,d+'ms')}console.log('media',(tot/ts.length).toFixed(0)+'ms','max',mx+'ms')}
  else if(arg==='cenas'){const sel=(process.argv[4]||'').split(',').filter(Boolean);
    for(let i=0;i<tl.cenas.length;i++){const c=tl.cenas[i]; if(sel.length&&!sel.includes(c.id))continue; await shot(mids[i],`c${String(i+1).padStart(2,'0')}_${c.id}.jpg`)}}
  else for(const t of arg.split(',').map(Number))await shot(t,nm(t));
  await br.close();
})();
