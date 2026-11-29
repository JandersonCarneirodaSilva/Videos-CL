// Uso: node render.js W H outDir start end [q]   -> quadros f=start..end-1 (30 fps)   |   node render.js W H outDir t1,t2,... (amostras)
const {chromium}=require('playwright'); const fs=require('fs'); const path=require('path');
const ROOT=path.resolve(__dirname,'..'); const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.css':'text/css'};
(async()=>{
  const [W,H,out,a,b,q]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await br.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1});
  p.on('console',m=>{const t=m.text(); if(!/GPU stall|ReadPixels/.test(t))console.log('[page]',t.slice(0,220))}); p.on('pageerror',e=>console.log('[erro]',e.message.slice(0,400)));
  await p.route('http://render.local/**',r=>{const u=new URL(r.request().url()); let f=path.join(ROOT,decodeURIComponent(u.pathname)); if(u.pathname.startsWith('/neve/node_modules/')||fs.existsSync(f)&&fs.statSync(f).isFile()){r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})}else r.fulfill({status:404,body:'nf'})});
  await p.goto(`http://render.local/pulo/scene.html?w=${W}&h=${H}`); await p.waitForFunction(()=>window.__ready,null,{timeout:120000});
  const shot=async(t,name)=>{await p.evaluate(t=>window.renderAt(t),t); await p.screenshot({path:name,type:'jpeg',quality:+(q||92)})};
  if(b===undefined){ for(const t of a.split(',').map(Number)) await shot(t,`${out}/t_${String(t).replace('.','_')}.jpg`); }
  else { const t0=Date.now(); for(let f=+a;f<+b;f++){await shot(f/30,`${out}/${String(f).padStart(5,'0')}.jpg`); if((f-a)%60===0)console.log('quadro',f,'/',b,((Date.now()-t0)/1000).toFixed(0)+'s',flush=true)} }
  await br.close();
})();
