// Uso: NODE_PATH=$(npm root -g) node mil/modules/captions_run.js  -> legendas.json, stats e amostras (sem servidor HTTP)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.otf':'font/otf','.woff2':'font/woff2','.ttf':'font/ttf'};
(async()=>{const br=await chromium.launch();const p=await br.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('[erro]',e.message));
await p.route('http://render.local/**',r=>{const u=new URL(r.request().url());const f=path.join(ROOT,decodeURIComponent(u.pathname));
 if(fs.existsSync(f)&&fs.statSync(f).isFile())r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'});else r.fulfill({status:404,body:'nf'})});
await p.goto('http://render.local/mil/modules/captions_test.html');await p.waitForFunction(()=>window.__ready,null,{timeout:60000});
const words=JSON.parse(fs.readFileSync(ROOT+'/mil/voz/words.json'));
const G=await p.evaluate(()=>window.cap.groups.map(g=>({text:g.text,start:g.start,end:g.end,words:g.words})));
const M=await p.evaluate(()=>window.measure());
const out=G.map((g,i)=>({i,text:g.text,start:+g.start.toFixed(3),end:+g.end.toFixed(3),width:M[i].width,words:g.words.map(w=>({w:w.w.replace(/[.,:;]+$/,''),t0:w.t0,t1:w.t1,key:!!w.key}))}));
fs.mkdirSync(ROOT+'/mil/legendas',{recursive:true});fs.writeFileSync(ROOT+'/mil/legendas/legendas.json',JSON.stringify({estilo:{font:'Inter Black 84px',faixa:[1118,1268],amarelo:'#FFE500',azul:'#7fd6ff',pop_s:0.18},grupos:out}));
let overlap=0,early=0,cut=0,single=0,maxc=0,maxw=0;
G.forEach((g,i)=>{if(i&&g.start<G[i-1].end-1e-6)overlap++;if(g.start<g.words[0].t0-0.04-1e-6)early++;if(g.end<g.words.at(-1).t1-1e-6)cut++;if(g.words.length===1)single++;maxc=Math.max(maxc,g.text.length);});
M.forEach(m=>maxw=Math.max(maxw,m.width));
let wps=0,wl='';for(let t=0;t<words.length;t++){}
const tk=G.flatMap(g=>g.words);for(let i=0;i<tk.length;i++){let n=0;for(let j=i;j<tk.length&&tk[j].t0<tk[i].t0+1;j++)n++;if(n>wps){wps=n;wl=tk[i].w;}}
const wide=M.slice().sort((a,b)=>b.width-a.width).slice(0,3);
console.log(JSON.stringify({grupos:G.length,tokens:tk.length,falado:words.length,overlap,early,cut,single,maxChars:maxc,maxWords:Math.max(...G.map(g=>g.words.length)),maxWps:wps,at:wl,maxWidth:maxw,wide,minLeft:Math.min(...M.map(m=>m.left)),maxRight:Math.max(...M.map(m=>m.right))}));
console.log(G.map(g=>g.text).join(' | '));
const ts=[0.3,4.6,27.3,55.5,60,81.9,83.3,100.8,113,124,133];
for(const t of ts){await p.evaluate(t=>window.renderAt(t),t);await p.screenshot({path:`${ROOT}/mil/modules/captions_amostras/t_${String(t).replace('.','_')}.jpg`,type:'jpeg',quality:85,clip:{x:0,y:1050,width:1080,height:300}});}
await br.close();})();
