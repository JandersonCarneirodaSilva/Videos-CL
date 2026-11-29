// world.js — mundo 3D de brinquedo do video "E se chovesse por um ano?"
// API: createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) -> { render(t), info }
// Tudo e funcao pura de t (sem estado acumulado, sem Math.random). Tempos vem da timeline.
export async function createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) {
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const sm=t=>{t=clamp(t);return t*t*(3-2*t)}, eo=t=>1-Math.pow(1-clamp(t),3);
const eb=t=>{t=clamp(t);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
try{await document.fonts.load('900 90px Inter')}catch(e){}

// ------------------------------------------------------------------ timeline
const TL=timeline||{}; const SCN=(TL.cenas&&TL.cenas.length)?TL.cenas:[{id:'hook',t0:0,t1:60}];
const CUES=TL.cues||[];
const cueT=(re,def,t0=-1e9,t1=1e9)=>{const c=CUES.find(c=>c.t>=t0&&c.t<=t1&&re.test((c.texto||'')+' '+(c.nome||'')));return c?c.t:def};
// estacoes (centros no mundo; combinado com o editor)
const ST={CIDADE:[0,0,0],ENCOSTA:[-150,0,0],LAVOURA:[150,0,0],PLANETA:[0,0,-170],REGUA:[0,0,170],BARRAS:[60,0,170]};
const STATION_OF={hook:'CIDADE',pedido:'CIDADE',mes1:'CIDADE',mes3:'ENCOSTA',mes6:'LAVOURA',mes12:'REGUA',realidade_a:'PLANETA',realidade_b:'BARRAS',gatilho:'CIDADE'};
// extras por cena (so usados se a timeline nao trouxer o campo em clima/luz); [de,para] = rampa na cena
const DEFS={
 hook:{regua:[0,26.46],poca:[0,.25],nuv:[.35,.7],derrete:0},
 pedido:{regua:[26.46,0],poca:[.15,.85],nuv:[.4,1],derrete:[.1,.5]},
 mes1:{regua:[0,2.2],poca:1,nuv:1,derrete:[.55,.85]},
 mes3:{deslize:[0,1],afunda:[0,1],nuv:1},
 mes6:{apodrece:[.05,1],nuv:1},
 mes12:{regua:[14,26.46],nuv:1},
 realidade_a:{cobertura:[0,1]},
 realidade_b:{},
 gatilho:{poca:[.5,0],nuv:[.5,0],seca:[0,1],derrete:1},
};
const CAM_FIX={ // ajustes de camera do cenografo (a timeline manda, salvo onde indicado aqui)
 realidade_b:{de:{pos:[60,15,216],olhar:[60,6,170],fov:48},para:{pos:[60,13,210],olhar:[60,6,170],fov:48}},
 gatilho:{para:{pos:[50,17,46],olhar:[22,2,0],fov:50}},
 mes3:{de:{pos:[-118,17,44],olhar:[-152,5,-4],fov:48},para:{pos:[-124,14,38],olhar:[-152,5,-4],fov:48}},
 mes6:{de:{pos:[178,17,36],olhar:[150,1,0],fov:48},para:{pos:[172,14,30],olhar:[150,1,0],fov:48}},
};
const D={ceu:'#a9dcff',hemi:1.1,sol:2.3,neblina:[70,150],chuva:0,agua_m:0,relampago:false,nuv:0,regua:0,poca:0,deslize:0,afunda:0,apodrece:0,cobertura:0,seca:0,derrete:0};
const val=(x,u)=>Array.isArray(x)?lerp(x[0],x[1],u):(x&&typeof x==='object'&&'de' in x)?lerp(x.de,x.para,u):x;
const sceneIdx=t=>{for(let i=0;i<SCN.length;i++)if(t>=SCN[i].t0&&t<SCN[i].t1)return i;return t<SCN[0].t0?0:SCN.length-1};
const stationName=sc=>STATION_OF[sc.id]||'CIDADE';
const col=new THREE.Color(), col2=new THREE.Color();
function envOf(i,u){
  const sc=SCN[i],L=sc.luz||{},C=sc.clima||{},df=DEFS[sc.id]||{};
  const g=(k)=>{const v=(C[k]!==undefined&&typeof C[k]!=='boolean')?C[k]:(L[k]!==undefined?L[k]:(df[k]!==undefined?df[k]:D[k]));return val(v,u)};
  const neb=L.neblina||D.neblina;
  return {ceu:new THREE.Color(Array.isArray(L.ceu)?L.ceu[0]:(L.ceu||D.ceu)).lerp(new THREE.Color(Array.isArray(L.ceu)?L.ceu[1]:(L.ceu||D.ceu)),Array.isArray(L.ceu)?u:0),
   hemi:g('hemi'),sol:g('sol'),nebN:neb[0],nebF:neb[1],chuva:g('chuva'),nuv:g('nuv'),agua:g('agua_m'),regua:g('regua'),poca:g('poca'),
   deslize:g('deslize'),afunda:g('afunda'),apodrece:g('apodrece'),cobertura:g('cobertura'),seca:g('seca'),derrete:g('derrete'),rel:!!C.relampago};
}
function plan(t){
  const i=sceneIdx(t),sc=SCN[i],u=clamp((t-sc.t0)/Math.max(.001,sc.t1-sc.t0));
  const st=stationName(sc); let stage=null,stageU=u;
  if(sc.id==='realidade_a')stage='globo';
  else if(sc.id==='realidade_b'){
    const tb=cueT(/evaporar/i,lerp(sc.t0,sc.t1,.45),sc.t0,sc.t1);
    stage=t>=tb?'barras':'gotas'; stageU=stage==='barras'?clamp((t-tb)/Math.max(.5,cueT(/^5x/i,sc.t1-1.5,sc.t0,sc.t1)-tb+.4)):clamp((t-sc.t0)/Math.max(.3,tb-sc.t0));
  }
  return {i,sc,u,st,stage,stageU};
}

// ------------------------------------------------------------------ renderer / cena
const R=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(W,H);
R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(); S.background=new THREE.Color(0x9fd8ff); S.fog=new THREE.Fog(0x9fd8ff,70,150);
const CAM=new THREE.PerspectiveCamera(46,W/H,0.1,1200);
const HEMI=new THREE.HemisphereLight(0xe8f4ff,0x7f8f9f,1.1); S.add(HEMI);
const SUN=new THREE.DirectionalLight(0xfff1d6,2.3); SUN.castShadow=true; SUN.shadow.mapSize.set(2048,2048);
Object.assign(SUN.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:140}); SUN.shadow.bias=-0.0004; S.add(SUN); S.add(SUN.target);
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:0,...o});
const RB=(w,h,d,c,r=.14,o={})=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.01,h/2-.01,d/2-.01)),M(c,o));m.castShadow=m.receiveShadow=true;return m};
const CY=(rt,rb,h,c,seg=10,o={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),M(c,{flatShading:true,...o}));m.castShadow=m.receiveShadow=true;return m};
const SP=(r,c,o={},d=1)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,d),M(c,{flatShading:true,...o}));m.castShadow=true;return m};
const G=()=>new THREE.Group();
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
const DUM=new THREE.Object3D();
function txtTex(text,{w=256,h=128,fg='#fff',bg=null,font='900 90px Inter, Arial, sans-serif',stroke=null}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}
  x.font=font;x.textAlign='center';x.textBaseline='middle';
  if(stroke){x.lineWidth=16;x.strokeStyle=stroke;x.lineJoin='round';x.strokeText(text,w/2,h/2+4)}
  x.fillStyle=fg;x.fillText(text,w/2,h/2+4);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const spr=(text,sx,sy,o)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:txtTex(text,o),transparent:true,fog:false}));m.scale.set(sx,sy,1);return m};
const stations={}; const mkSt=n=>{const g=G();g.position.set(...ST[n]);S.add(g);stations[n]=g;return g};
const TOWN=mkSt('CIDADE'),HILL=mkSt('ENCOSTA'),FARM=mkSt('LAVOURA'),PLAN=mkSt('PLANETA'),RUL=mkSt('REGUA'),BARS=mkSt('BARRAS');
const winMats=[];

// ------------------------------------------------------------------ regua (pluviometro gigante)
function makeRuler(h,{every=5,w=2.4,label=true,goal=null,frame=0xdff3ff}={}){
  const g=G();
  const body=new THREE.Mesh(new RoundedBoxGeometry(w,h+1.4,1.5,2,.3),new THREE.MeshStandardMaterial({color:frame,transparent:true,opacity:h>10?.3:.5,roughness:.1,depthWrite:false}));
  body.position.y=(h+1.4)/2-.2; g.add(body);
  const water=new THREE.Mesh(new THREE.BoxGeometry(w-.5,1,1.0),M(0x2f8fe8,{roughness:.25,emissive:0x1a4f90,emissiveIntensity:.9})); g.add(water);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(w-.45,.16,1.05),new THREE.MeshBasicMaterial({color:0xa9dcff})); g.add(cap);
  const n=Math.floor(h)+1, ticks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.09,.1),new THREE.MeshBasicMaterial({color:0x14202e}),n);
  for(let m=0;m<n;m++){const major=m%every===0;DUM.position.set(-w/2+.15+(major?.8:.45)/2*(major?1.6:1),m,.78);DUM.scale.set(major?1.5:.9,1,1);DUM.updateMatrix();ticks.setMatrixAt(m,DUM.matrix)}
  g.add(ticks);
  if(label)for(let m=every;m<=h;m+=every){const s=spr(String(m),h>10?2.2:1.0,h>10?1.1:.5,{fg:'#fff',stroke:'#14202e',w:200,h:100});s.position.set(w/2+1.5,m,.9);g.add(s)}
  if(h>10){const fun=CY(w*.62,.4,1.0,0xffd23c,12); fun.position.y=h+.9; g.add(fun);}
  if(goal){const gl=new THREE.Mesh(new THREE.BoxGeometry(w+1.6,.16,1.7),new THREE.MeshBasicMaterial({color:0xff3b3b}));gl.position.set(0,goal,0);g.add(gl);const s=spr('26 m',3.6,1.8,{fg:'#fff',stroke:'#b01818',w:260,h:130});s.position.set(-w/2-2.4,goal,.9);g.add(s)}
  g.userData.set=m=>{const l=Math.max(.001,m);water.scale.y=l;water.position.y=l/2;cap.position.y=l;cap.visible=m>.02;water.visible=m>.02};
  g.userData.set(0); return g;
}
function makeTower(){
  const g=G(); const FL=2.95; DUM.scale.set(1,1,1);
  for(let f=0;f<9;f++){g.add(at(RB(9,2.8,9,f%2?0xf6dfbb:0xefd0a0,.25),0,f*FL+1.4,0));g.add(at(RB(9.5,.22,9.5,0xffffff,.08),0,f*FL+2.85,0))}
  g.add(at(RB(9.8,.6,9.8,0xb5483a,.2),0,9*FL+.15,0)); g.add(at(RB(3,1.4,3,0x8a8f98,.2),-2,9*FL+1.1,-1));
  const wm=M(0xffd36e,{emissive:0xffb43c,emissiveIntensity:.3}); winMats.push(wm);
  const wi=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,1.4,.14),wm,9*3*2); let k=0;
  for(let f=0;f<9;f++)for(let c=-1;c<=1;c++){DUM.position.set(c*2.7,f*FL+1.6,4.5);DUM.rotation.set(0,0,0);DUM.updateMatrix();wi.setMatrixAt(k++,DUM.matrix);
    DUM.position.set(4.5,f*FL+1.6,c*2.7);DUM.rotation.set(0,Math.PI/2,0);DUM.updateMatrix();wi.setMatrixAt(k++,DUM.matrix)}
  DUM.rotation.set(0,0,0); g.add(wi);
  g.add(at(RB(2.2,3.2,.2,0x6b3f26,.06),0,1.6,4.55));
  return g;
}

// ------------------------------------------------------------------ CIDADE
const base=RB(34,1.6,34,0x7ec850,.6); base.position.y=-.8; TOWN.add(base);
TOWN.add(at(RB(34,.1,4.2,0x3b3f46,.04),0,.04,7));
for(let i=-7;i<=7;i++)TOWN.add(at(RB(1.4,.04,.22,0xffffff,.02),i*2.2,.11,7));
function house(x,z,wall,roofC){
  const g=G(); g.position.set(x,0,z); g.scale.setScalar(1.45);
  g.add(at(RB(6,4,6,wall,.25),0,2,0)); g.add(at(RB(1.2,2.2,.2,0x6b3f26,.08),0,1.1,3.05));
  for(const wx of[-2,2]){const m=M(0xffd36e,{emissive:0xffb43c,emissiveIntensity:.3});winMats.push(m);g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,.2),m),wx,2.4,3.05))}
  for(const sgn of[-1,1]){const slab=RB(3.7,.4,6.6,roofC,.12);const gr=G();gr.add(slab);slab.position.x=sgn*1.55;gr.position.set(0,4.3,0);gr.rotation.z=-sgn*.6;g.add(gr)}
  g.add(at(RB(.8,1.8,.8,0x8a8f98,.1),1.8,5.4,-1.6)); return g}
TOWN.add(house(-12,-3,0xf2b35e,0xb5483a)); TOWN.add(house(11.5,-4,0x7fb2e5,0x4a5fa8));
function signTex(txt,bg,fg){const c=document.createElement('canvas');c.width=512;c.height=160;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,160);x.fillStyle=fg;x.font='900 96px Inter, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,86);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
{const SCH=G();SCH.position.set(-1,0,-14);SCH.scale.setScalar(1.3);SCH.add(at(RB(10,3.6,5,0xe86a6a,.25),0,1.8,0));SCH.add(at(RB(10.6,.5,5.6,0x8e3b3b,.15),0,3.85,0));
 SCH.add(at(CY(.07,.07,3,0xcccccc,6),4.3,5.5,0));SCH.add(at(RB(1.2,.7,.05,0xffd23c,.02),4.9,6.5,0));
 SCH.add(at(new THREE.Mesh(new THREE.BoxGeometry(5,1.4,.15),new THREE.MeshStandardMaterial({map:signTex('ESCOLA','#fff7d6','#b3342f')})),0,4.7,2.6));SCH.add(at(RB(1.4,2.3,.15,0x6b3f26,.05),0,1.15,2.55));TOWN.add(SCH)}
const treeCones=[];
for(const [x,z,s] of [[-14,3,1.1],[13.5,2,1.0],[-14,-12,1.2],[14,-13,1.1],[-15,10,.9],[8,-11,.9]]){
  const t=G();t.position.set(x,0,z);t.scale.setScalar(s);t.add(at(CY(.35,.45,1.6,0x7a4b2a,6),0,.8,0));
  const c1=CY(0,2.1,3.2,0x2f9a46,8),c2=CY(0,1.6,2.6,0x38b050,8);treeCones.push(c1,c2);t.add(at(c1,0,3.1,0));t.add(at(c2,0,4.7,0));TOWN.add(t)}
const CAR=G();CAR.position.set(-5,0,7);
CAR.add(at(RB(3.4,.9,1.7,0xd93636,.3),0,.75,0));CAR.add(at(RB(1.8,.8,1.5,0xf2f2f2,.3),-.15,1.5,0));
for(const [wx,wz] of[[-1.1,.85],[1.1,.85],[-1.1,-.85],[1.1,-.85]]){const w=CY(.38,.38,.3,0x222222,12);w.rotation.x=Math.PI/2;CAR.add(at(w,wx,.38,wz))}
TOWN.add(CAR);
const lampBulb=new THREE.MeshStandardMaterial({color:0xfff2b0,emissive:0xffe27a,emissiveIntensity:.3});
{const lamp=G();lamp.position.set(-9,0,4.4);lamp.add(at(CY(.12,.16,5,0x4a4f58,8),0,2.5,0));lamp.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.4,1),lampBulb),0,5.2,0));TOWN.add(lamp)}
// criancas com guarda-chuva
const kids=[];for(let i=0;i<3;i++){const k=G(),cc=[0xff6b6b,0x46b3ff,0xffd23c][i];k.add(at(CY(.28,.34,.9,cc,8),0,.55,0));k.add(at(SP(.26,0xf5c9a0,{},1),0,1.2,0));
  const um=G();um.add(at(CY(.03,.03,.9,0x333333,5),0,.45,0));um.add(at(CY(0,.95,.45,[0xffd23c,0xff6b6b,0x46b3ff][i],10),0,1.0,0));um.position.y=1.15;k.add(um);k.userData.um=um;TOWN.add(k);kids.push(k)}
// boneco de neve derretendo
const SNOWMAN=G();SNOWMAN.position.set(11,0,4.8);
SNOWMAN.add(at(SP(.95,0xffffff,{},2),0,.95,0));SNOWMAN.add(at(SP(.7,0xffffff,{},2),0,2.2,0));SNOWMAN.add(at(SP(.5,0xffffff,{},2),0,3.05,0));
{const nose=CY(0,.09,.7,0xff8a1f,6);nose.rotation.x=Math.PI/2;SNOWMAN.add(at(nose,0,3.05,.5));SNOWMAN.add(at(SP(.07,0x111111,{},0),-.18,3.2,.42));SNOWMAN.add(at(SP(.07,0x111111,{},0),.18,3.2,.42))}
TOWN.add(SNOWMAN);
const SNOWPUD=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshStandardMaterial({color:0xcfe6f5,roughness:.2}));SNOWPUD.rotation.x=-Math.PI/2;SNOWPUD.position.set(11,.14,4.8);TOWN.add(SNOWPUD);
// predio de 9 andares + regua de 26 m (escala TS: 26,46 m "de mentira" cabem no quadro)
const TS=.8;
const TWR=G();TWR.position.set(0,0,-3);TWR.scale.setScalar(TS);TWR.add(makeTower());TOWN.add(TWR);
const RULT=makeRuler(26.46,{every:5,goal:26.46});RULT.position.set(7,0,1.5);RULT.scale.setScalar(TS);TOWN.add(RULT);
const RUL3=makeRuler(3,{every:1,label:true,w:2.6});RUL3.position.set(3.2,.7,10.5);RUL3.scale.setScalar(1.8);TOWN.add(RUL3);TOWN.add(at(RB(3.6,.7,2.4,0xffffff,.2),3.2,.35,10.5));
// rio na frente + poças
const RIVER=new THREE.Mesh(new THREE.BoxGeometry(34,1,1),M(0x3f8fe0,{transparent:true,opacity:.8,roughness:.15}));TOWN.add(RIVER);
const PUD=[[-3,7.8,1.8],[4,6.2,1.5],[-8,5,1.2],[8.5,9,1.6],[-1,2.5,1.1],[3,-6,1.3],[-6,-8,1.4],[12,-1,1.1],[-12,0,1.2],[6,11,1.3],[-13,8,1.0],[0,10.5,1.5]];
const pudMat=new THREE.MeshStandardMaterial({color:0x5aa8e8,roughness:.1,transparent:true,opacity:.88,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const puds=PUD.map((p,i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1,22),pudMat);m.rotation.x=-Math.PI/2;m.position.set(p[0],.13+i*.002,p[1]);m.userData.r=p[2];TOWN.add(m);return m});
// ------------------------------------------------------------------ terra seca ao lado (gatilho)
const DRY=G();DRY.position.set(38,0,0);TOWN.add(DRY);
DRY.add(at(RB(34,1.6,34,0xd9b77a,.6),0,-.8,0));
{const n=220,cr=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.1,1),new THREE.MeshBasicMaterial({color:0x5a3b1f}),n);let k=0;
 for(let a=0;a<14&&k<n;a++){let x=(rnd(a*7+1)-.5)*20,z=(rnd(a*7+2)-.5)*20,ang=rnd(a*7+3)*6.28;
  for(let s=0;s<12&&k<n;s++){const len=1.6+rnd(a*40+s)*1.8;ang+=(rnd(a*40+s+99)-.5)*1.2;const w=.5*(1-s/16)+.12;
   DUM.position.set(x+Math.cos(ang)*len/2,.07,z+Math.sin(ang)*len/2);DUM.rotation.set(0,-ang,0);DUM.scale.set(len,1,w);DUM.updateMatrix();cr.setMatrixAt(k++,DUM.matrix);
   x+=Math.cos(ang)*len;z+=Math.sin(ang)*len;if(Math.abs(x)>16||Math.abs(z)>16)break}}
 cr.count=k;DRY.add(cr);DUM.rotation.set(0,0,0)}
{const tr=G();tr.position.set(-6,0,-4);tr.add(at(CY(.3,.5,5,0x6b4b32,6),0,2.5,0));for(const [a,l,y] of [[.9,2.6,3.6],[-1,2.2,4.2],[.5,1.6,4.9]]){const b=CY(.12,.2,l,0x6b4b32,5);b.position.set(Math.sin(a)*l*.5,y+l*.3,0);b.rotation.z=-a;tr.add(b)}DRY.add(tr);
 const cc=G();cc.position.set(7,0,5);cc.add(at(CY(.7,.8,3.2,0x4a9a4a,8),0,1.6,0));for(const sx of[-1,1]){cc.add(at(CY(.3,.3,1.2,0x4a9a4a,6),sx*1.1,2,0));cc.add(at(CY(.3,.3,1.4,0x4a9a4a,6),sx*1.1,2.8,0))}DRY.add(cc);
 DRY.add(at(SP(1.4,0xbfa06a,{},1),-8,.5,8));DRY.add(at(SP(1,0xbfa06a,{},1),10,.4,-8))}
// sol de brinquedo + raios pontilhados
const SUNB=G();const sunCore=SP(2.1,0xffd23c,{emissive:0xffb400,emissiveIntensity:1.2},2);sunCore.castShadow=false;SUNB.add(sunCore);
const rays=[];for(let i=0;i<12;i++){const r=RB(.35,1.3,.35,0xffc21a,.1,{emissive:0xffb400,emissiveIntensity:.8});const a=i/12*Math.PI*2;r.position.set(Math.cos(a)*3.1,Math.sin(a)*3.1,0);r.rotation.z=a-Math.PI/2;r.castShadow=false;SUNB.add(r)}
SUNB.position.set(30,17,-6);TOWN.add(SUNB);
const dotGeo=new THREE.IcosahedronGeometry(.2,0);
const RAYD=new THREE.InstancedMesh(dotGeo,new THREE.MeshBasicMaterial({color:0xffc21a}),90);RAYD.frustumCulled=false;TOWN.add(RAYD);

// ------------------------------------------------------------------ ENCOSTA (deslizamento)
const HX0=-26,HZ0=-26,HNX=52,HNZ=44;
const hillH=(x,z)=>{const s=clamp(-z/19);return 13*s*s*(3-2*s)+Math.sin(x*.37+z*.21)*.6*s};
const hg=new THREE.PlaneGeometry(HNX,HNZ,HNX,HNZ);hg.rotateX(-Math.PI/2);
const hp=hg.attributes.position,hn=hp.count,hbase=new Float32Array(hn*3),hcol=new Float32Array(hn*3);
for(let i=0;i<hn;i++){const x=hp.getX(i),z=hp.getZ(i)-4;hp.setZ(i,z);hbase[i*3]=x;hbase[i*3+1]=hillH(x,z);hbase[i*3+2]=z;hp.setY(i,hbase[i*3+1])}
hg.setAttribute('color',new THREE.BufferAttribute(hcol,3));
const HILLM=new THREE.Mesh(hg,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9}));HILLM.receiveShadow=true;HILLM.castShadow=true;HILL.add(HILLM);
HILL.add(at(RB(52,3,44,0x5a4630,.3),0,-1.7,-4));
const slideC=z=>-3+.14*(z+16), slideW=z=>3+.3*(z+16);
const G0=new THREE.Color(0x7ec850),G1=new THREE.Color(0x4f9f3c),BR=new THREE.Color(0x9a6a38),MUD=new THREE.Color(0x6e4a2a),cc_=new THREE.Color();
function paintHill(p){
  const zf=lerp(-12,10,sm(p*1.1));
  for(let i=0;i<hn;i++){const x=hbase[i*3],z=hbase[i*3+2],y0=hbase[i*3+1];
    const inS=1-sm((Math.abs(x-slideC(z))-slideW(z))/1.4);
    const zone=z<-16?0:1; const mScar=inS*zone*(z<-3?1:0)*sm(p*8); const mRun=inS*(z>=-6&&z<=zf?1:0)*sm(p*4);
    cc_.copy(G0).lerp(G1,clamp(y0/13)*.8+rnd(i)*.15);
    if(mRun>0)cc_.lerp(MUD,mRun*.95); if(mScar>0)cc_.lerp(BR,mScar);
    hcol[i*3]=cc_.r;hcol[i*3+1]=cc_.g;hcol[i*3+2]=cc_.b;
    hp.setY(i,y0-.9*mScar+.55*mRun*(1-clamp((z-zf+3)/3)*0));}
  hg.attributes.color.needsUpdate=true;hp.needsUpdate=true}
const slideB=[];for(let i=0;i<24;i++){const z0=-15+rnd(i*5+1)*9,s=.9+rnd(i*5+2)*1.5;const b=RB(s,s*.8,s*1.1,i%3?0x8a5a2b:0x6e4a2a,.25);b.userData={x0:slideC(z0)+(rnd(i*5+3)-.5)*slideW(z0)*1.3,z0,s,ze:1+rnd(i*5+4)*11,a:rnd(i*5+5)*.45,xe:(rnd(i*5+6)-.5)*18};HILL.add(b);slideB.push(b)}
const hillTrees=[];for(let i=0;i<13;i++){const t=G();const s=.9+rnd(i+40)*.5;t.scale.setScalar(s);t.add(at(CY(.3,.4,1.4,0x7a4b2a,6),0,.7,0));t.add(at(CY(0,1.8,3,i%2?0x2f9a46:0x38b050,8),0,2.8,0));
  const sl=i<5; const z=sl?-14+rnd(i*3)*8:-18+rnd(i+70)*14; const x=sl?slideC(z)+(rnd(i+9)-.5)*slideW(z)*1.2:((i%2)?1:-1)*(slideW(z)+4+rnd(i+11)*8)+slideC(z);
  t.userData={sl,x0:x,z0:z,ze:2+rnd(i+20)*8,a:rnd(i+30)*.4,xe:x*.6+(rnd(i+50)-.5)*8};HILL.add(t);hillTrees.push(t)}
{const h=house(-17,-4,0xf2b35e,0xb5483a);h.scale.setScalar(1.0);h.position.y=hillH(-17,-4);HILL.add(h)}
const roadSeg=[];for(let i=0;i<13;i++){const s=RB(4.2,.5,5,0x3b3f46,.1);s.position.set((i-6)*4.1,.2,9);s.userData.x=(i-6)*4.1;HILL.add(s);roadSeg.push(s)}
const roadDash=[];for(let i=0;i<13;i++){const d=RB(1.6,.06,.25,0xffffff,.02);d.position.set((i-6)*4.1,.5,9);HILL.add(d);roadDash.push(d)}
const cracks=[];for(let i=0;i<7;i++){const c=RB(.25,.1,2.6+rnd(i)*2,0x14100c,.04);c.position.set(-6+i*2.1+rnd(i+3),.5,9+(rnd(i+5)-.5)*2);c.rotation.y=(rnd(i+7)-.5)*.9;HILL.add(c);cracks.push(c)}
const cones=[];for(let i=0;i<3;i++){const c=CY(0,.45,1,0xff7a1a,8);c.userData.x=-3+i*3;HILL.add(c);cones.push(c)}

// ------------------------------------------------------------------ LAVOURA
FARM.add(at(RB(30,1.4,30,0x6b4b32,.5),0,-.7,0));
const crops=[];for(let r=0;r<5;r++)for(let c=0;c<6;c++){const g=G();g.position.set(-7.5+c*3,0,-7+r*3.4);const st=CY(.08,.1,1.4,0x3d8f3a,5);st.position.y=.7;g.add(st);
  const lf=CY(0,.7,1.3,0x46c04a,6);lf.position.y=1.7;g.userData.lf=lf;g.add(lf);const lf2=CY(0,.5,.9,0x58d65a,6);lf2.position.set(0,1.0,0);lf2.rotation.z=.6;g.userData.lf2=lf2;g.add(lf2);FARM.add(g);crops.push(g)}
for(let i=-5;i<=5;i++)for(const z of[-11.5,11.5])FARM.add(at(RB(.25,1.4,.25,0x9a7b52,.05),i*2.6,.7,z));
FARM.add(at(RB(.2,.3,23,0x9a7b52,.05),-14,1.1,0));
{const b=G();b.position.set(-9,0,-12.5);b.add(at(RB(5,3.2,4,0xc8453a,.25),0,1.6,0));for(const s of[-1,1]){const sl=RB(3,.35,4.6,0x7a2f28,.1);sl.position.set(s*1.3,3.7,0);sl.rotation.z=-s*.5;b.add(sl)}b.add(at(RB(1.4,2,.15,0xf2f2f2,.05),0,1,2.05));FARM.add(b)}
const debrisF=[];for(let i=0;i<14;i++){const d=RB(.4+rnd(i)*.7,.2,.4+rnd(i+3)*.7,i%2?0x9a7b52:0x5a4630,.06);FARM.add(d);debrisF.push(d)}
const bubbles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.18,0),new THREE.MeshBasicMaterial({color:0xb8a06a}),50);bubbles.frustumCulled=false;FARM.add(bubbles);
const LEAF0=new THREE.Color(0x46c04a),LEAF1=new THREE.Color(0xd9c34a),LEAF2=new THREE.Color(0x6a4a2a);

// ------------------------------------------------------------------ PLANETA
const pgeo=new THREE.IcosahedronGeometry(12,5),pn=pgeo.attributes.position.count,pcol=new Float32Array(pn*3);
{const vn=(x,y,z)=>{const f=(a,b,c)=>Math.sin(a*1.7+b*1.3)*Math.cos(c*1.9-a*.7)+Math.sin(b*2.3+c*1.1)*.6;return f(x,y,z)*.6+f(x*2.1,y*2.1,z*2.1)*.3};
 for(let i=0;i<pn;i++){const x=pgeo.attributes.position.getX(i),y=pgeo.attributes.position.getY(i),z=pgeo.attributes.position.getZ(i),l=Math.hypot(x,y,z);
  const land=vn(x/l*3,y/l*3,z/l*3)>.15, ice=Math.abs(y/l)+rnd(i)*.1>.93;const c=ice?[.95,.98,1]:land?[.30,.66,.32]:[.16,.46,.86];pcol.set(c,i*3)}
 pgeo.setAttribute('color',new THREE.BufferAttribute(pcol,3))}
const PLANET=new THREE.Mesh(pgeo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9}));PLAN.add(PLANET);
const atm1=new THREE.Mesh(new THREE.IcosahedronGeometry(12.55,4),new THREE.MeshBasicMaterial({color:0x7fc4ff,transparent:true,opacity:.38,depthWrite:false}));PLAN.add(atm1);
const atm2=new THREE.Mesh(new THREE.IcosahedronGeometry(13.1,3),new THREE.MeshBasicMaterial({color:0x7fc4ff,transparent:true,opacity:.16,side:THREE.BackSide,depthWrite:false}));PLAN.add(atm2);
const stars=new THREE.Points((()=>{const g=new THREE.BufferGeometry(),a=[];for(let i=0;i<500;i++){const u=rnd(i)*6.28,v=Math.acos(2*rnd(i+500)-1),r=110;a.push(r*Math.sin(v)*Math.cos(u),r*Math.cos(v)*.8,r*Math.sin(v)*Math.sin(u))}g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return g})(),new THREE.PointsMaterial({color:0xffffff,size:.9,fog:false}));PLAN.add(stars);
const NPC=170,pclouds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),M(0xdfe6ee,{flatShading:true,roughness:1}),NPC);PLAN.add(pclouds);
const pdirs=Array.from({length:NPC},(_,i)=>{const u=rnd(i*3+1)*6.28,v=Math.acos(2*rnd(i*3+2)-1);return new THREE.Vector3(Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u))});
const NPD=360,pdrops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.2,0),new THREE.MeshBasicMaterial({color:0x6fc0ff}),NPD);pdrops.frustumCulled=false;PLAN.add(pdrops);
const pdd=Array.from({length:NPD},(_,i)=>{const u=rnd(i*5+1)*6.28,v=Math.acos(2*rnd(i*5+2)-1);return new THREE.Vector3(Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u))});

// ------------------------------------------------------------------ REGUA (mes12): predio + regua 26 m + pilha de 26 x 1 m
RUL.add(at(RB(40,1.6,40,0x7ec850,.6),0,-.8,0));
const TWR2=G();TWR2.position.set(-8,0,-2);TWR2.scale.setScalar(TS);TWR2.add(makeTower());RUL.add(TWR2);
const RULB=makeRuler(26.46,{every:5,goal:26.46});RULB.position.set(1.5,0,2);RULB.scale.setScalar(TS);RUL.add(RULB);
const STK=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.96,1.5),M(0x4da3f5,{roughness:.4,emissive:0x1a3a6a,emissiveIntensity:1}),26);STK.castShadow=true;STK.setColorAt(0,col.set(0xffd23c));for(let i=1;i<26;i++)STK.setColorAt(i,col.set(i%2?0x4da3f5:0x7fc4ff));RUL.add(STK);
const RULS=makeRuler(1,{every:1,label:false,w:2,frame:0xfff3b0});RULS.position.set(11,0,6);RULS.scale.setScalar(TS*1.3);RUL.add(RULS);RULS.userData.set(1);
const smallLbl=spr('1 m',3,1.5,{fg:'#ffe500',stroke:'#14202e',w:220,h:110});smallLbl.position.set(11,2.6,6);RUL.add(smallLbl);
const RTREES=[[-16,8],[15,-8],[-14,-14]];for(const [x,z] of RTREES){const t=G();t.position.set(x,0,z);t.add(at(CY(.35,.45,1.6,0x7a4b2a,6),0,.8,0));t.add(at(CY(0,2.1,3.2,0x2f9a46,8),0,3.1,0));t.add(at(CY(0,1.6,2.6,0x38b050,8),0,4.7,0));RUL.add(t)}

// ------------------------------------------------------------------ BARRAS (realidade_b): 9 dias + 5x
BARS.add(at(RB(30,1,14,0xeef2f7,.4),0,-.5,0));
const U=2.6; const YB=G();YB.position.set(1.2,0,0);YB.add(at(RB(3.6,U*.96,3.6,0xffd23c,.35,{emissive:0xffb400,emissiveIntensity:.35}),0,U/2,0));
const ysun=SP(.75,0xffd23c,{emissive:0xffb400,emissiveIntensity:1},1);ysun.position.y=U+1.2;YB.add(ysun);BARS.add(YB);
const BB=G();BB.position.set(6.6,0,0);const bcubes=[];for(let k=0;k<6;k++){const h=k<5?U*.96:U*.5-.04;const b=RB(3.6,h,3.6,k%2?0x2f8fe8:0x4da3f5,.3);b.position.y=k*U+h/2;b.userData.h=h;BB.add(b);bcubes.push(b)}
const bdrop=G();{const s=SP(.9,0x3a9bff,{},2);s.position.y=0;bdrop.add(s);const c=CY(0,.7,1.4,0x3a9bff,10);c.position.y=1.0;bdrop.add(c)}bdrop.scale.setScalar(.7);bdrop.position.y=5.5*U+1.6;BB.add(bdrop);BARS.add(BB);
const dgrid=G();dgrid.position.set(-5.6,0,0);BARS.add(dgrid);const dtiles=[];
for(let i=0;i<9;i++){const g=G();g.position.set((i%3-1)*2.1,0,(Math.floor(i/3)-1)*2.1);g.add(at(RB(2.0,.3,2.0,0xffffff,.1),0,.15,0));
  const dr=G();dr.add(at(SP(.55,0x3a9bff,{},2),0,.95,0));dr.add(at(CY(0,.42,.85,0x3a9bff,10),0,1.65,0));g.add(dr);
  const n=spr(String(i+1),.9,.9,{w:128,h:128,fg:'#14202e',font:'900 100px Inter, Arial, sans-serif'});n.position.set(0,.4,1.15);g.add(n);g.userData.dr=dr;dgrid.add(g);dtiles.push(g)}

// ------------------------------------------------------------------ nuvens
const NPUF=44,CLM=M(0xf1f5f9,{flatShading:true,roughness:1,emissive:0x000000});const clouds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),CLM,NPUF);clouds.frustumCulled=false;S.add(clouds);
const cl=Array.from({length:NPUF},(_,i)=>({x:(rnd(i*3+1)-.5)*70,z:(rnd(i*3+2)-.5)*50-8,y:rnd(i*3+3)*5,r:3.2+rnd(i+90)*3.2,s:.5+rnd(i+30)*.5}));
const CLY={CIDADE:27,ENCOSTA:30,LAVOURA:24,REGUA:34,PLANETA:-999,BARRAS:-999};

// ------------------------------------------------------------------ chuva
const NR1=900,NR2=1500;
const rainNear=new THREE.InstancedMesh(new THREE.BoxGeometry(.06,1.2,.06),new THREE.MeshBasicMaterial({color:0xcfe8ff,transparent:true,opacity:.85,depthWrite:false}),NR1);
const rainFar=new THREE.InstancedMesh(new THREE.BoxGeometry(.03,.8,.03),new THREE.MeshBasicMaterial({color:0xa8d4ff,transparent:true,opacity:.55,depthWrite:false}),NR2);
for(const m of[rainNear,rainFar]){m.frustumCulled=false;m.renderOrder=3;S.add(m)}
const rr=Array.from({length:NR1+NR2},(_,i)=>({x:rnd(i*5+1),y:rnd(i*5+2),z:rnd(i*5+3),v:.8+rnd(i*5+4)*.4}));
const NSP=140,splash=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13,0),new THREE.MeshBasicMaterial({color:0xeaf6ff}),NSP);splash.frustumCulled=false;S.add(splash);
const NRG=90,rings=new THREE.InstancedMesh(new THREE.RingGeometry(.8,1,18).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}),NRG);rings.frustumCulled=false;rings.renderOrder=2;S.add(rings);
for(let i=0;i<NRG;i++)rings.setColorAt(i,col.set(0xffffff));
// agua de enchente (uma lamina que migra de estacao)
const WATER=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x3f8fe0,transparent:true,opacity:.74,roughness:.15,depthWrite:false}));WATER.renderOrder=1;S.add(WATER);
const WSC={CIDADE:1,REGUA:.75,ENCOSTA:.6,LAVOURA:.5};
const WCOL={CIDADE:0x3f8fe0,REGUA:0x3b82d0,ENCOSTA:0x8a6a3c,LAVOURA:0x8a6a3c};
const FOOT={CIDADE:[0,0,33.6,33.6],REGUA:[0,0,39,39],ENCOSTA:[0,8,50,22],LAVOURA:[0,0,29,29]};
// ------------------------------------------------------------------ relampagos
const flashes=[];
for(const c of CUES)if(c.tipo==='relampago')flashes.push({t:c.t,seed:flashes.length*7+3});
for(const sc of SCN)if(sc.clima&&sc.clima.relampago){const dur=sc.t1-sc.t0;for(let k=0;sc.t0+1.3+k*3.1<sc.t1-.4;k++){const t=sc.t0+1.3+k*3.1+rnd(k+sc.t0)*1.0;if(!flashes.some(f=>Math.abs(f.t-t)<1.4))flashes.push({t,seed:Math.floor(t*10)})}}
flashes.sort((a,b)=>a.t-b.t);
const BOLT=[];for(let i=0;i<11;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xfffbd0,fog:false}));m.visible=false;S.add(m);BOLT.push(m)}
const GLOW=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:0xdfe8ff,transparent:true,opacity:.4,fog:false,depthWrite:false}));GLOW.visible=false;S.add(GLOW);
function flashAt(t){let f=null;for(const x of flashes){const dt=t-x.t;if(dt>=0&&dt<1.2){f=x}}return f}
function bolt(f,dt,lk,top,seed){
  const vis=dt<.1||(dt>.17&&dt<.32);
  const bx=lk.x+(rnd(seed)-.5)*26,bz=lk.z-4-rnd(seed+1)*10;let px=bx,py=top,pz=bz;const n=8,dy=top/n;
  for(let i=0;i<9;i++){const m=BOLT[i];m.visible=vis;if(!vis)continue;
    const nx=i<8?bx+(rnd(seed*13+i)-.5)*5*(1-i/n*.4):bx,nz=bz+(rnd(seed*17+i)-.5)*2,ny=Math.max(0,top-(i+1)*dy);
    const a=new THREE.Vector3(px,py,pz),b=new THREE.Vector3(nx,ny,nz),mid=a.clone().add(b).multiplyScalar(.5),len=a.distanceTo(b);
    m.position.copy(mid);m.scale.set(.5,len,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());px=nx;py=ny;pz=nz}
  for(let i=9;i<11;i++){const m=BOLT[i];m.visible=vis;if(!vis)continue;const sx=bx+(rnd(seed*13+3)-.5)*3,sy=top-3*dy;
    const a=new THREE.Vector3(sx,sy,bz),b=new THREE.Vector3(sx+(i===9?3.5:-3.5),sy-dy*1.8,bz),mid=a.clone().add(b).multiplyScalar(.5);
    m.position.copy(mid);m.scale.set(.32,a.distanceTo(b),.32);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())}
  GLOW.visible=vis;GLOW.position.set(bx,top-1,bz-2);GLOW.scale.setScalar(5)}

// ------------------------------------------------------------------ camera
const V=new THREE.Vector3(),LK=new THREE.Vector3(),cur={pos:[0,0,0],look:[0,0,0],fov:46};
function camTL(i,u){
  const sc=SCN[i],c=sc.camera||{},fx=CAM_FIX[sc.id]||{};
  const de=fx.de||c.de||{pos:[32,14,42],olhar:[0,2,-2],fov:46},pa=fx.para||c.para||de,k=sm(u);
  return {pos:[0,1,2].map(j=>lerp(de.pos[j],pa.pos[j],k)),look:[0,1,2].map(j=>lerp(de.olhar[j],pa.olhar[j],k)),fov:lerp(de.fov||46,pa.fov||46,k)};
}
function camera(t,P){
  let c=camTL(P.i,P.u);
  if(P.i>0&&t-P.sc.t0<.7&&stationName(SCN[P.i-1])===P.st){const pc=camTL(P.i-1,1),k=sm((t-P.sc.t0)/.7);
    c={pos:c.pos.map((v,j)=>lerp(pc.pos[j],v,k)),look:c.look.map((v,j)=>lerp(pc.look[j],v,k)),fov:lerp(pc.fov,c.fov,k)}}
  const dist=Math.hypot(c.pos[0]-c.look[0],c.pos[1]-c.look[1],c.pos[2]-c.look[2]),dr=dist/60;
  CAM.position.set(c.pos[0]+Math.sin(t*.37)*.35*dr,c.pos[1]+Math.sin(t*.27+1)*.22*dr,c.pos[2]+Math.cos(t*.31)*.3*dr);
  LK.set(c.look[0]+Math.sin(t*.21+2)*.15*dr,c.look[1],c.look[2]);CAM.lookAt(LK);CAM.fov=c.fov;CAM.aspect=W/H;CAM.updateProjectionMatrix();
  CAM.setViewOffset(W,H,0,.2*H,W,H);
}

// ------------------------------------------------------------------ render(t)
const info={lastStation:null};
function render(t){
  const P=plan(t),{i,sc,u,st,stage,stageU}=P,id=sc.id,C=ST[st];
  let E=envOf(i,u);
  if(i>0&&t-sc.t0<.7){const k=sm((t-sc.t0)/.7),pe=envOf(i-1,1);E.ceu=pe.ceu.clone().lerp(E.ceu,k);for(const f of['hemi','sol','nebN','nebF','chuva','nuv'])E[f]=lerp(pe[f],E[f],k)}
  // agua de enchente: sobe ate o valor da cena
  const prevSame=i>0&&stationName(SCN[i-1])===st; const wsc=WSC[st]||1; const w1=E.agua*wsc, w0=prevSame?envOf(i-1,1).agua*wsc:w1*.3; const water=lerp(w0,w1,sm(u*1.25));
  camera(t,P);
  // relampago
  const F=flashAt(t); let fl=0,fdt=9;if(F){fdt=t-F.t;fl=Math.max(Math.exp(-fdt*14),fdt>.17?.75*Math.exp(-(fdt-.17)*11):0)}
  col.copy(E.ceu);if(fl>0)col.lerp(col2.set(0xe6efff),clamp(.7*fl));
  S.background.copy(col);S.fog.color.copy(col);S.fog.near=E.nebN;S.fog.far=E.nebF;
  HEMI.intensity=E.hemi+2.2*fl;SUN.intensity=E.sol+1.2*fl;
  const dark=clamp(1-E.hemi/1.1+E.chuva*.3);
  const night=st==='PLANETA'; SUN.color.set(night?0xffffff:0xfff1d6);
  if(night){HEMI.color.set(0xcfe0ff);HEMI.groundColor.set(0x1a2040)}else{HEMI.color.set(0xe8f4ff);HEMI.groundColor.set(0x7f8f9f)}
  // visibilidade das estacoes
  for(const n in stations)stations[n].visible=n===st; DRY.visible=id==='gatilho';
  info.lastStation=st;
  // ---- CIDADE
  if(st==='CIDADE'){
    const lit=lerp(.2,1.5,clamp(dark*1.5)); winMats.forEach(m=>m.emissiveIntensity=lit);lampBulb.emissiveIntensity=lerp(.2,1.8,clamp(dark*1.5));
    RULT.userData.set(id==='hook'?26.46*eo(clamp((t-sc.t0-.15)/3.3)):id==='pedido'?E.regua*1:0);
    if(id==='pedido'){const k=sm((t-sc.t0)/1.2);RULT.userData.set(lerp(26.46,0,sm((t-sc.t0-.3)/3.5)))}
    RUL3.visible=id==='mes1';RUL3.userData.set(E.regua);RULT.visible=id!=='mes1'||true;
    // poças
    const pk=E.poca;puds.forEach((p,k)=>{const r=p.userData.r*pk*(.5+.5*rnd(k+2));p.scale.set(Math.max(.001,r),Math.max(.001,r),1);p.visible=r>.05&&water<.1});
    // rio
    const rl=.05+water*.8+E.poca*.25+(id==='mes1'?.5*sm(u):0);RIVER.scale.set(1,Math.max(.1,rl+.6),lerp(2.4,5.4,clamp(E.poca*.5+sm(u)*(id==='mes1'?.6:0))));RIVER.position.set(0,rl/2-.3,13.6);RIVER.visible=true;
    // criancas
    const kv=id==='pedido'||id==='mes1'||id==='gatilho';
    kids.forEach((k,j)=>{k.visible=kv;const a=t*.5+j*2.1;k.position.set(-4+j*5+Math.cos(a)*2.2,Math.abs(Math.sin(t*6+j))*.15+Math.min(water,.4)*0,3.2+Math.sin(a)*1.2);k.userData.um.visible=E.chuva>.2||id==='mes1';k.rotation.y=Math.cos(a)*.6});
    // boneco de neve derretendo
    const me=E.derrete,sv=id==='gatilho'?Math.max(0,1-sm((t-sc.t0)/1.2)):1;SNOWMAN.visible=id!=='hook'&&sv>.02&&water<.5;SNOWMAN.scale.set(lerp(1,1.35,me)*sv,lerp(1,.4,me)*sv,lerp(1,1.35,me)*sv);
    SNOWPUD.visible=SNOWMAN.visible;SNOWPUD.scale.setScalar(.5+me*2.4);
    base.material.color.setHex(0x7ec850);
    treeCones.forEach(c=>c.material.color.setHex(0x2f9a46));
    // sol / raios (gatilho)
    const sv2=id==='gatilho'?1:0;SUNB.visible=sv2>0||id==='hook'&&E.chuva<.2&&false;RAYD.visible=SUNB.visible;
    if(SUNB.visible){const gk=sm((t-sc.t0)/1.5);SUNB.scale.setScalar(lerp(1,1.9,sm(u*1.2))*gk);SUNB.rotation.z=t*.35;
      for(let b=0;b<6;b++)for(let j=0;j<15;j++){const f=((j/15)+t*.5+b*.13)%1,sx=SUNB.position.x+Math.cos(b*1.05)*4,sz=SUNB.position.z+Math.sin(b*1.05)*3,gx=sx-6-b*3.2,gz=2+b*2.5;
        DUM.position.set(lerp(sx,gx,f),lerp(15,.4,f),lerp(sz,gz,f));DUM.scale.setScalar(gk*.6*(1-.5*f));DUM.updateMatrix();RAYD.setMatrixAt(b*15+j,DUM.matrix)}RAYD.instanceMatrix.needsUpdate=true}
    if(id==='gatilho'){const dk=E.seca;base.material.color.setHex(0x7ec850);}
  }
  // ---- ENCOSTA
  if(st==='ENCOSTA'){
    const p=E.deslize,sk=E.afunda;paintHill(p);
    slideB.forEach((b,k)=>{const d=b.userData,q=clamp((p-d.a)/.55),q2=q*q*(1.6-.6*q);b.visible=p>d.a&&p>.01;
      const z=lerp(d.z0,d.ze,q2),x=lerp(d.x0,d.xe,q2)+Math.sin(q*9+k)*.5*(1-q);const y=(z<0?hillH(x,z):0)+d.s*.45+Math.abs(Math.sin(q*14+k))*.35*(1-q)*(q>0?1:0);
      b.position.set(x,y,z);b.rotation.set(q*7*rnd(k),q*5,q*6*rnd(k+1));b.scale.setScalar(clamp(q*6+.15)*1)});
    hillTrees.forEach((tr,k)=>{const d=tr.userData;let x=d.x0,z=d.z0,tilt=0;if(d.sl){const q=clamp((p-d.a)/.55),q2=q*q*(1.6-.6*q);z=lerp(d.z0,d.ze,q2);x=lerp(d.x0,d.xe,q2);tilt=sm(q*1.5)*1.3}
      tr.position.set(x,(z<0?hillH(x,z):0)-(d.sl?clamp(p*2)*.3:0),z);tr.rotation.set(tilt*.5,0,tilt)});
    roadSeg.forEach((s,k)=>{const d=Math.max(0,1-Math.abs(s.userData.x-1)/11),dep=sk*sm(d*1.6)*(1.4+rnd(k)*.6);s.position.y=.2-dep;s.rotation.z=(s.userData.x-1)*.035*sk*d;s.rotation.x=(rnd(k+5)-.5)*.25*sk*d;roadDash[k].position.y=.5-dep;roadDash[k].rotation.copy(s.rotation);roadDash[k].visible=d<.3||sk<.2});
    cracks.forEach((c,k)=>{c.scale.set(1,1,clamp(sk*3-k*.2));c.visible=sk>.1});
    cones.forEach((c,k)=>{c.position.set(c.userData.x*2+6,.4-sk*.9,12.4);c.rotation.z=sk*.8*(k-1);c.visible=true});
  }
  // ---- LAVOURA
  if(st==='LAVOURA'){
    const wl=E.apodrece;
    crops.forEach((g,k)=>{g.rotation.z=(rnd(k)-.5)*1.0*wl;g.scale.y=lerp(1,.5+rnd(k+1)*.25,wl);
      const c=wl<.5?col.copy(LEAF0).lerp(LEAF1,wl*2):col.copy(LEAF1).lerp(LEAF2,(wl-.5)*2);g.userData.lf.material.color.copy(c);g.userData.lf2.material.color.copy(c)});
    debrisF.forEach((d,k)=>{const a=t*.15*(.5+rnd(k))+k*2;d.visible=water>.3;d.position.set(Math.cos(a)*(5+rnd(k+4)*8),water+.05+Math.sin(t*1.5+k)*.06,Math.sin(a*1.1)*(5+rnd(k+6)*8));d.rotation.y=a*2});
    for(let k=0;k<50;k++){const f=(t*.35+rnd(k))%1;DUM.position.set((rnd(k+3)-.5)*24,water+.05+f*.5,(rnd(k+4)-.5)*24);DUM.scale.setScalar(water>.3?Math.sin(f*Math.PI):0.001);DUM.updateMatrix();bubbles.setMatrixAt(k,DUM.matrix)}bubbles.instanceMatrix.needsUpdate=true;
  }
  // ---- PLANETA
  if(st==='PLANETA'){
    const cv=E.cobertura;PLANET.rotation.set(.3,t*.12,0);atm1.rotation.y=t*.05;
    const n=Math.floor(NPC*sm(cv*1.2));pclouds.count=Math.max(1,n);
    for(let k=0;k<n;k++){const d=pdirs[k];DUM.position.copy(d).multiplyScalar(12.35).applyEuler(PLANET.rotation);DUM.lookAt(DUM.position.x*2,DUM.position.y*2,DUM.position.z*2);DUM.scale.set(1.0+rnd(k)*.9,1.0+rnd(k+2)*.9,.4);DUM.updateMatrix();pclouds.setMatrixAt(k,DUM.matrix)}pclouds.instanceMatrix.needsUpdate=true;
    CLM.color.setRGB(lerp(.95,.45,cv),lerp(.96,.5,cv),lerp(.97,.58,cv));
    const nd=Math.floor(NPD*clamp(cv*1.5-.1));pdrops.count=Math.max(1,nd);
    for(let k=0;k<nd;k++){const f=((t*.9+rnd(k+8)*3)%1),d=pdd[k];DUM.position.copy(d).multiplyScalar(lerp(14.6,12.2,f)).applyEuler(PLANET.rotation);DUM.lookAt(0,0,0);DUM.scale.set(.8,.8,2.2);DUM.updateMatrix();pdrops.setMatrixAt(k,DUM.matrix)}pdrops.instanceMatrix.needsUpdate=true;
    DUM.rotation.set(0,0,0);DUM.scale.set(1,1,1);
  }
  // ---- REGUA (mes12)
  if(st==='REGUA'){
    RULB.userData.set(lerp(E.regua,26.46,sm((t-sc.t0)/1.6)));
    const t26=cueT(/^26x/i,sc.t0+3.3,sc.t0,sc.t1),k=clamp((t-(t26-1.6))/2.4),n=Math.ceil(26*k);STK.count=n;
    for(let q=0;q<n;q++){const a=eb((k*26-q)/1.2);DUM.position.set(6.2,(q+.5)*TS*1.0*a/ (1),2);DUM.scale.set(TS,TS*a,TS);DUM.position.y=(q+.5)*TS;DUM.updateMatrix();STK.setMatrixAt(q,DUM.matrix)}
    STK.instanceMatrix.needsUpdate=true;DUM.scale.set(1,1,1);
    const sp=eb((t-cueT(/planeta/i,sc.t0+4.2,sc.t0,sc.t1+3)+.2)/.4);RULS.scale.setScalar(TS*1.3*clamp(sp+(t>sc.t0+3?0:0),0,1.2)||.001);smallLbl.visible=true;
    smallLbl.scale.set(3*Math.min(1,sp),1.5*Math.min(1,sp),1);RULS.visible=sp>0;smallLbl.visible=sp>.05;
  }
  // ---- BARRAS
  if(st==='BARRAS'){
    dtiles.forEach((g,k)=>{const f=stage==='gotas'?eb((stageU*1.25-k*.1)/.25):1;g.scale.setScalar(Math.max(.001,f));g.userData.dr.position.y=Math.sin(t*2+k)*.08});
    const showB=stage==='barras';YB.visible=showB;BB.visible=showB;
    const yk=eb(stageU/.15);YB.scale.set(1,Math.max(.001,yk),1);ysun.rotation.y=t;
    bcubes.forEach((b,k)=>{const f=eb((stageU-.18-k*.11)/.16);b.scale.set(1,Math.max(.001,f),1);b.position.y=k*U+b.userData.h*f/2;b.visible=f>.01});
    bdrop.scale.setScalar(Math.max(.001,eb((stageU-.18-5*.11-.1)/.2)));bdrop.position.y=5*U+U*.5+1.1+Math.sin(t*2)*.12;
    ysun.scale.setScalar(Math.max(.001,yk));
  }
  // ---- nuvens
  const cY=CLY[st],nv=E.nuv;clouds.visible=cY>0&&nv>.02;
  if(clouds.visible){const dk=clamp(E.chuva*1.15+dark*.35);CLM.color.setRGB(lerp(.95,.34,dk),lerp(.96,.39,dk),lerp(.98,.45,dk));CLM.emissive.setRGB(.5*fl,.5*fl,.55*fl);
    const arr=lerp(-95,0,eo(nv));
    for(let k=0;k<NPUF;k++){const c=cl[k];DUM.position.set(C[0]+c.x+Math.sin(t*.25+k)*1.2,cY+c.y,C[2]+c.z+arr);DUM.scale.set(c.r*(.5+.7*nv)*1.3,c.r*.55*(.4+.6*nv),c.r*(.5+.7*nv));DUM.updateMatrix();clouds.setMatrixAt(k,DUM.matrix)}
    clouds.instanceMatrix.needsUpdate=true}
  // ---- chuva (so onde ha mundo de chao)
  const rainOn=(st==='CIDADE'||st==='ENCOSTA'||st==='LAVOURA'||st==='REGUA');const rk=rainOn?clamp(E.chuva):0;
  const SPAN=st==='REGUA'||id==='hook'?44:36, XZ=58,tanA=.16;
  const nN=Math.floor(NR1*rk),nF=Math.floor(NR2*rk);rainNear.count=nN;rainFar.count=nF;
  const base0=LK.y-SPAN*.55;
  for(let k=0;k<nN+0;k++){const f=rr[k];const wy=((f.y-t*f.v*.75)%1+1)%1;DUM.position.set(LK.x+(f.x-.5)*XZ+(1-wy)*SPAN*tanA,base0+wy*SPAN,LK.z+(f.z-.5)*XZ);DUM.rotation.set(0,0,tanA);DUM.scale.set(1,1,1);DUM.updateMatrix();rainNear.setMatrixAt(k,DUM.matrix)}
  for(let k=0;k<nF;k++){const f=rr[NR1+k];const wy=((f.y-t*f.v*.6)%1+1)%1;DUM.position.set(LK.x+(f.x-.5)*XZ*1.5+(1-wy)*SPAN*tanA,base0+wy*SPAN,LK.z+(f.z-.5)*XZ*1.5);DUM.rotation.set(0,0,tanA);DUM.scale.set(1,1,1);DUM.updateMatrix();rainFar.setMatrixAt(k,DUM.matrix)}
  rainNear.instanceMatrix.needsUpdate=rainFar.instanceMatrix.needsUpdate=true;DUM.rotation.set(0,0,0);
  rainNear.visible=rainFar.visible=rainOn&&rk>.01;
  // ---- agua / respingos / aneis
  const fo=FOOT[st];const wv=rainOn&&water>.03&&fo;WATER.visible=!!wv;
  if(wv){WATER.scale.set(fo[2],water,fo[3]);WATER.position.set(C[0]+fo[0],water/2,C[2]+fo[1]);WATER.material.color.setHex(WCOL[st]);WATER.material.opacity=st==='LAVOURA'?.6:st==='ENCOSTA'?.78:.74}
  const wy0=wv?water:(st==='CIDADE'?.13:0);const spOn=rainOn&&rk>.05&&fo&&(wv||st==='CIDADE');
  splash.visible=rings.visible=!!spOn;
  if(spOn){
    const nS=Math.floor(NSP*rk),nRg=Math.floor(NRG*rk);splash.count=Math.max(1,nS);rings.count=Math.max(1,nRg);
    for(let k=0;k<nS;k++){const ph=(t*2.2*(.7+rnd(k+1)*.6)+rnd(k+2))%1;const x=C[0]+fo[0]+(rnd(k*3+11)-.5)*fo[2]*.8,z=C[2]+fo[1]+(rnd(k*3+12)-.5)*fo[3]*.8;
      DUM.position.set(x,wy0+.05+Math.sin(ph*Math.PI)*.35,z);DUM.scale.setScalar(Math.max(.001,Math.sin(ph*Math.PI)*(.8+rnd(k)*.6)));DUM.updateMatrix();splash.setMatrixAt(k,DUM.matrix)}
    for(let k=0;k<nRg;k++){let ph=(t*.9*(.7+rnd(k+21)*.6)+rnd(k+22))%1;let x,z;
      if(!wv&&st==='CIDADE'){const pi=k%PUD.length,p=PUD[pi],r=puds[pi].userData.r*E.poca*(.5+.5*rnd(pi+2));x=p[0]+(rnd(k+31)-.5)*r*1.2;z=p[1]+(rnd(k+32)-.5)*r*1.2;x+=C[0];z+=C[2];if(r<.2)ph=-1}
      else{x=C[0]+fo[0]+(rnd(k*3+41)-.5)*fo[2]*.85;z=C[2]+fo[1]+(rnd(k*3+42)-.5)*fo[3]*.85}
      const s=ph<0?.001:(.2+ph*.95);DUM.position.set(x,wy0+.04,z);DUM.scale.set(s,1,s);DUM.updateMatrix();rings.setMatrixAt(k,DUM.matrix);
      const rc=col.set(0xffffff).lerp(col2.setHex(WCOL[st]||0x3f8fe0),ph);rings.setColorAt(k,rc)}
    splash.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;rings.instanceColor.needsUpdate=true}
  // ---- relampago visual
  const lkx=LK;
  if(F&&fdt<.34&&CLY[st]>0)bolt(F,fdt,LK,CLY[st]-1.5,F.seed);else{BOLT.forEach(b=>b.visible=false);GLOW.visible=false}
  // ---- sombra segue o alvo
  SUN.position.set(LK.x+10,LK.y+24,LK.z+9);SUN.target.position.copy(LK);SUN.target.updateMatrixWorld();
  R.render(S,CAM);
}
return {render,info,estacoes:ST,renderer:R};
}
