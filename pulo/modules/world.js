// world.js — mundo 3D de brinquedo do video "E se todo mundo pulasse ao mesmo tempo?"
// API: createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) -> { render(t), info }
// Tudo e funcao pura de t (sem estado acumulado, sem Math.random; so rnd(seed) deterministico).
// Estacoes: GLOBO (0,14,-170) espaco | CIDADE (0,0,0) | MULTIDAO (150,0,0) | + niveis de zoom (pessoa, atomo).
export async function createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) {
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const sm=t=>{t=clamp(t);return t*t*(3-2*t)}, eo=t=>1-Math.pow(1-clamp(t),3);
const eb=t=>{t=clamp(t);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};

// ------------------------------------------------------------------ timeline
const TL=timeline||{}; const SCN=(TL.cenas&&TL.cenas.length)?TL.cenas:[{id:'hook',t0:0,t1:60}];
const CUES=TL.cues||[];
const cueT=(re,def,t0=-1e9,t1=1e9)=>{const c=CUES.find(c=>c.t>=t0&&c.t<=t1&&re.test((c.texto||'')+' '+(c.nome||'')));return c?c.t:def};
const firstClima=(k)=>{for(const s of SCN)if(s.clima&&typeof s.clima[k]==='number')return s.clima[k];return null};
const PT=firstClima('pulo_t')??cueT(/^pulo$/,null);          // inicio do salto
const IT=firstClima('impacto_t')??cueT(/^thump$/,null);      // pouso
const HJ_M=firstClima('pulo_h_m')??.3;                       // 0,3 m (exagerado visualmente, ver HJ)
const CEN={GLOBO:[0,14,-170],CIDADE:[0,0,0],MULTIDAO:[150,0,0]};
const RG=12;                                                 // raio do globo (timeline sugeria 22; 12 cabe na largura)
const val=(x,u)=>(x&&typeof x==='object'&&'de' in x)?lerp(x.de,x.para,u):Array.isArray(x)?lerp(x[0],x[1],u):x;
const sceneIdx=t=>{for(let i=0;i<SCN.length;i++)if(t>=SCN[i].t0&&t<SCN[i].t1)return i;return t<SCN[0].t0?0:SCN.length-1};
function stationOf(sc){ // inferida da camera (olhar), nada de tabela por id
  const c=sc.camera&&sc.camera.de&&sc.camera.de.olhar; if(!c)return 'CIDADE';
  if(c[2]<-100)return 'GLOBO'; if(c[0]>100)return 'MULTIDAO'; return 'CIDADE';
}
// ajustes de camera do cenografo (a timeline manda onde nao ha entrada aqui)
const CAM_FIX={
 premissa:{de:{pos:[50,13,78],olhar:[0,5.5,2],fov:48},para:{pos:[38,10,62],olhar:[0,5,2],fov:46}},
 juntar:{de:{pos:[240,76,96],olhar:[150,2,4],fov:52},para:{pos:[192,20,52],olhar:[150,1,6],fov:48}},
 pulo:{de:{pos:[206,18,68],olhar:[150,1.5,2],fov:48},para:{pos:[192,13,58],olhar:[150,1.5,4],fov:45}},
 no_ar:{de:{pos:[168,1.5,41],olhar:[150,2.3,17],fov:48},para:{pos:[161,1.7,37],olhar:[150,2.5,17],fov:45}},
 pouso:{de:{pos:[172,3.5,44],olhar:[150,1.8,10],fov:48},para:{pos:[180,6,46],olhar:[150,1.5,10],fov:46}},
 cancelam:{de:{pos:[-30,16,-130],olhar:[0,12,-170],fov:46},para:{pos:[30,16,-130],olhar:[0,12,-170],fov:46}},
 gatilho:{de:{pos:[32,12,60],olhar:[2,7,0],fov:50},para:{pos:[40,18,62],olhar:[16,9,-6],fov:55}},
};
const D={ceu:'#a9dcff',hemi:1.1,sol:2.3,neblina:[70,150],escala:0,multidao:0,pulo:0,slowmo:0,poeira:0,energia_pulso:0,terra_tremor:0,cancelam:0,pessoas_globo:0};
function envOf(i,u){
  const sc=SCN[i],L=sc.luz||{},C=sc.clima||{};
  const g=k=>{const v=(C[k]!==undefined)?C[k]:(L[k]!==undefined?L[k]:D[k]);return typeof v==='boolean'?+v:val(v,u)};
  const neb=L.neblina||D.neblina;
  return {ceu:new THREE.Color(Array.isArray(L.ceu)?L.ceu[0]:(L.ceu||D.ceu)).lerp(new THREE.Color(Array.isArray(L.ceu)?L.ceu[1]:(L.ceu||D.ceu)),Array.isArray(L.ceu)?u:0),
   hemi:g('hemi'),sol:g('sol'),nebN:neb[0],nebF:neb[1],escala:g('escala'),multidao:g('multidao'),pulo:g('pulo'),slowmo:g('slowmo'),poeira:g('poeira'),
   pulso:g('energia_pulso'),tremor:g('terra_tremor'),cancelam:g('cancelam'),pg:g('pessoas_globo'),hasCancel:C.cancelam!==undefined};
}

// ------------------------------------------------------------------ renderer / cena
const R=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(W,H);
R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap; R.autoClear=false;
const S=new THREE.Scene(); S.background=null; S.fog=new THREE.Fog(0x9fd8ff,70,150);
const CAM=new THREE.PerspectiveCamera(46,W/H,0.1,1500); S.add(CAM);
const HEMI=new THREE.HemisphereLight(0xe8f4ff,0x7f8f9f,1.1); HEMI.layers.enableAll(); S.add(HEMI);
const SUN=new THREE.DirectionalLight(0xfff1d6,2.3); SUN.layers.enableAll(); SUN.castShadow=true; SUN.shadow.mapSize.set(1024,1024);
Object.assign(SUN.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:140}); SUN.shadow.bias=-0.0004; S.add(SUN); S.add(SUN.target);
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:0,...o});
const RB=(w,h,d,c,r=.14,o={})=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.01,h/2-.01,d/2-.01)),M(c,o));m.castShadow=m.receiveShadow=true;return m};
const CY=(rt,rb,h,c,seg=10,o={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),M(c,{flatShading:true,...o}));m.castShadow=m.receiveShadow=true;return m};
const SP=(r,c,o={},d=1)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,d),M(c,{flatShading:true,...o}));m.castShadow=true;return m};
const G=()=>new THREE.Group();
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
const DUM=new THREE.Object3D();
const setLayer=(o,l)=>o.traverse(c=>c.layers.set(l));
const stations={}; const mkSt=n=>{const g=G();g.position.set(...CEN[n]);S.add(g);stations[n]=g;return g};
const GLOBO=mkSt('GLOBO'),TOWN=mkSt('CIDADE'),CROWDST=mkSt('MULTIDAO');

// ------------------------------------------------------------------ pessoa de brinquedo (geometria compartilhada)
function mergeG(list){const pos=[],nor=[],col=[];
  for(const {g,c} of list){const ng=g.index?g.toNonIndexed():g;const p=ng.attributes.position,n=ng.attributes.normal;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));const cc=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i)):c;col.push(cc[0],cc[1],cc[2])}}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));m.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return m}
const tr=(g,x,y,z,rz=0)=>{if(rz)g.rotateZ(rz);g.translate(x,y,z);return g};
const BODYG=mergeG([
 {g:tr(new THREE.CylinderGeometry(.17,.21,.5,7),0,.63,0),c:[1,1,1]},
 {g:tr(new THREE.CylinderGeometry(.07,.075,.4,4,1,true),-.085,.2,0),c:[.22,.24,.34]},
 {g:tr(new THREE.CylinderGeometry(.07,.075,.4,4,1,true),.085,.2,0),c:[.22,.24,.34]},
 {g:tr(new THREE.CylinderGeometry(.055,.05,.42,4,1,true),-.27,.62,0,.18),c:[.95,.95,.95]},
 {g:tr(new THREE.CylinderGeometry(.055,.05,.42,4,1,true),.27,.62,0,-.18),c:[.95,.95,.95]}]);
const HEADG=mergeG([
 {g:tr(new THREE.SphereGeometry(.16,8,6),0,1.03,0),c:(x,y,z)=>(y>1.1||(y>1.03&&z<-.07))?[.38,.34,.32]:[1,1,1]},
 {g:tr(new THREE.SphereGeometry(.022,3,2),-.06,1.04,.152),c:[0,0,0]},
 {g:tr(new THREE.SphereGeometry(.022,3,2),.06,1.04,.152),c:[0,0,0]}]);
const SHIRT=[0xff6b6b,0x46b3ff,0xffd23c,0x7ed957,0xb084f5,0xff9f43,0xffffff,0x2ec4b6,0xf06ab0,0x5b6bd6].map(h=>new THREE.Color(h));
const SKIN=[0xf5c9a0,0xe3a977,0xc58a5c,0x8d5a3b,0xf8d8bd,0x6b4429].map(h=>new THREE.Color(h));
const personMats=()=>[new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:true})];
// Multidao: body + head compartilham o mesmo instanceMatrix; blobs de sombra num 3o mesh
function makeCrowd(N,parent){
  const [mb,mh]=personMats();
  const body=new THREE.InstancedMesh(BODYG,mb,N),head=new THREE.InstancedMesh(HEADG,mh,N),shd=new THREE.InstancedMesh(new THREE.CircleGeometry(.34,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x14301a,transparent:true,opacity:.28,depthWrite:false}),N);
  head.instanceMatrix=body.instanceMatrix; for(const m of[body,head,shd]){m.frustumCulled=false;m.castShadow=false}
  body.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);head.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);
  shd.renderOrder=-1; for(const a of[body.instanceMatrix.array,shd.instanceMatrix.array])for(let k=0;k<N;k++)a[k*16+15]=1;
  body.count=head.count=shd.count=0; parent.add(shd,body,head);
  return {N,body,head,shd,bx:new Float32Array(N),bz:new Float32Array(N),th:new Float32Array(N),hf:new Float32Array(N),amp:new Float32Array(N),sc:new Uint8Array(N),sk:new Uint8Array(N)};
}
const FR=new THREE.Frustum(),PVM=new THREE.Matrix4(),SPH=new THREE.Sphere(new THREE.Vector3(),1.4);
// st(i,k) devolve via closure; aqui o laco generico
function crowdDraw(cr,C,cfg){ // cfg: {prog(i) -> 0..1, y(i), sy(i), sx(i), runOut(i)}
  const bm=cr.body.instanceMatrix.array,sm_=cr.shd.instanceMatrix.array,bc=cr.body.instanceColor.array,hc=cr.head.instanceColor.array;
  let k=0; const dmax=cfg.dmax||160;
  for(let i=0;i<cr.N;i++){
    const p=cfg.prog(i); if(p<=0)continue;
    let x=cr.bx[i],z=cr.bz[i];
    if(p<1){const l=Math.hypot(x,z)||1,o=(1-sm(p))*cfg.runOut;x+=x/l*o;z+=z/l*o}
    SPH.center.set(C[0]+x,.6,C[2]+z); if(!FR.intersectsSphere(SPH))continue;
    const dx=C[0]+x-CAM.position.x,dz=C[2]+z-CAM.position.z; if(dx*dx+dz*dz>dmax*dmax)continue;
    const y=cfg.y(i,p,x,z),[sx,sy]=cfg.sq(i,p),hf=cr.hf[i],o=k*16;
    const ssx=sx*(.92+.08*hf),ssy=sy*hf;
    bm[o]=ssx;bm[o+5]=ssy;bm[o+10]=ssx;bm[o+12]=x;bm[o+13]=y;bm[o+14]=z;
    const sh=Math.max(.35,1-y*.7)*(.9+.1*hf)*Math.min(1,p*3);sm_[o]=sh;sm_[o+5]=1;sm_[o+10]=sh;sm_[o+12]=x;sm_[o+13]=.03;sm_[o+14]=z;
    const a=SHIRT[cr.sc[i]],b=SKIN[cr.sk[i]];bc[k*3]=a.r;bc[k*3+1]=a.g;bc[k*3+2]=a.b;hc[k*3]=b.r;hc[k*3+1]=b.g;hc[k*3+2]=b.b;k++;
  }
  cr.body.count=cr.head.count=cr.shd.count=k;
  cr.body.instanceMatrix.needsUpdate=cr.shd.instanceMatrix.needsUpdate=cr.body.instanceColor.needsUpdate=cr.head.instanceColor.needsUpdate=true;
  return k;
}

// ------------------------------------------------------------------ GLOBO (espaco)
const stars=(()=>{const n=520,p=new Float32Array(n*3),c=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=rnd(i*3+1)*6.283,b=Math.acos(2*rnd(i*3+2)-1),r=520;p[i*3]=r*Math.sin(b)*Math.cos(a);p[i*3+1]=r*Math.cos(b);p[i*3+2]=r*Math.sin(b)*Math.sin(a);
   const w=.55+.45*rnd(i+9),tint=rnd(i+77);c[i*3]=w;c[i*3+1]=w*(tint<.3?.9:1);c[i*3+2]=w*(tint>.7?.8:1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({size:2.6,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false}));m.frustumCulled=false;S.add(m);return m})();
const gN=p=>{const g=(x,y,z)=>Math.sin(2.1*x+1.3)*Math.sin(1.7*y+.4)+.8*Math.sin(3.1*z+x*2)*Math.cos(2.6*y)+.5*Math.sin(5.3*x+4.1*z)*Math.sin(4.7*y+1.2);return g(p.x,p.y,p.z)+g(-p.x,-p.y,-p.z)};
const GL=G();GLOBO.add(GL);                        // grupo do globo (gira / treme)
const GLQ=G();GL.add(GLQ);                         // orientacao base (foco de zoom de frente p/ a camera)
let FDIR=new THREE.Vector3(0,0,1),landThr=0;
const globeGeo=new THREE.IcosahedronGeometry(RG,4);
{ // classifica terra/mar por face
  const p=globeGeo.attributes.position,nf=p.count/3,v=[],ctr=new THREE.Vector3();
  for(let f=0;f<nf;f++){ctr.set(0,0,0);for(let j=0;j<3;j++)ctr.add(new THREE.Vector3(p.getX(f*3+j),p.getY(f*3+j),p.getZ(f*3+j)));v.push(gN(ctr.normalize()))}
  landThr=v.slice().sort((a,b)=>a-b)[Math.floor(nf*.64)];
  const col=new Float32Array(p.count*3),c=new THREE.Color();
  for(let f=0;f<nf;f++){ctr.set(0,0,0);for(let j=0;j<3;j++)ctr.add(new THREE.Vector3(p.getX(f*3+j),p.getY(f*3+j),p.getZ(f*3+j)));ctr.normalize();const h=v[f]-landThr,ay=Math.abs(ctr.y),r2=rnd(f*1.7+3);
    if(ay>.9)c.set(0xf4fbff).multiplyScalar(.96+.04*r2);
    else if(h<0){c.set(h>-.35?0x57b2f2:0x2f78dc).multiplyScalar(.94+.06*r2)}
    else{const dz=Math.sin(ctr.x*4+ctr.z*3)*.5+.5;c.set(ay<.38&&dz>.55?0xe6c874:(r2<.4?0x4fa33c:0x6cc24c)).multiplyScalar(.95+.05*r2);if(h>.9)c.set(0xb7a98f)}
    for(let j=0;j<3;j++){col[(f*3+j)*3]=c.r;col[(f*3+j)*3+1]=c.g;col[(f*3+j)*3+2]=c.b}}
  globeGeo.setAttribute('color',new THREE.BufferAttribute(col,3));
  // foco: direcao de TERRA mais proxima de +z (um pouco acima)
  let best=-9,tgt=new THREE.Vector3(0,.12,.993).normalize();
  for(let f=0;f<nf;f++){ctr.set(0,0,0);for(let j=0;j<3;j++)ctr.add(new THREE.Vector3(p.getX(f*3+j),p.getY(f*3+j),p.getZ(f*3+j)));ctr.normalize();
    if(v[f]-landThr<.6)continue;const sc=ctr.dot(tgt)*2-.0;if(sc>best){best=sc;FDIR.copy(ctr)}}
  GLQ.quaternion.setFromUnitVectors(FDIR,tgt); FDIR=tgt.clone();   // FDIR agora = normal do foco em coords do GL
}
const GMESH=new THREE.Mesh(globeGeo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.75}));GMESH.receiveShadow=false;GLQ.add(GMESH);
const ATMO=new THREE.Mesh(new THREE.SphereGeometry(RG*1.07,32,20),new THREE.MeshBasicMaterial({color:0x8cc8ff,transparent:true,opacity:.2,side:THREE.BackSide,depthWrite:false,fog:false}));GL.add(ATMO);
const GCL=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:1}),30);GCL.frustumCulled=false;GL.add(GCL);
const gcl=Array.from({length:30},(_,i)=>{const a=rnd(i*5+1)*6.283,b=Math.acos(2*rnd(i*5+2)-1);return {d:new THREE.Vector3(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)),s:.9+rnd(i)*1.3}});
// pessoas no globo (pares antipodais, so em terra): pontos (hook) / saltadores com setas (cancelam)
const NGP=240,GPD=[],GPC=[];
{const fib=[];const NN=2200;for(let i=0;i<NN;i++){const y=1-2*(i+.5)/NN,r=Math.sqrt(1-y*y),a=i*2.399963;fib.push(new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a)))}
 const land=fib.filter(d=>gN(d.clone().applyQuaternion(GLQ.quaternion.clone().invert()))-landThr>.05);
 // (gN em coords originais da malha; GLQ transforma malha->GL; invertemos para testar)
 const pick=[];for(let i=0;i<land.length&&pick.length<NGP/2;i+=Math.max(1,Math.floor(land.length/(NGP/2))))pick.push(land[i]);
 const FC=new THREE.Vector3(0,.8,.6).normalize();
 for(const d of pick){GPD.push(d.clone());GPD.push(d.clone().negate())}
 for(const d of GPD){const tg=d.clone().sub(FC.clone().multiplyScalar(d.dot(FC)));GPC.push(FC.clone().add(tg.multiplyScalar(.2)).normalize())}}
const [gmb,gmh]=personMats();
const GPB=new THREE.InstancedMesh(BODYG,gmb,NGP),GPH=new THREE.InstancedMesh(HEADG,gmh,NGP);GPH.instanceMatrix=GPB.instanceMatrix;
for(const m of[GPB,GPH]){m.frustumCulled=false;m.count=0;GL.add(m)}
GPB.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NGP*3),3);GPH.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NGP*3),3);
for(let i=0;i<NGP;i++){const a=SHIRT[Math.floor(rnd(i*3+1)*SHIRT.length)],b=SKIN[Math.floor(rnd(i*3+2)*SKIN.length)];GPB.setColorAt(i,a);GPH.setColorAt(i,b)}
const ARM=new THREE.MeshStandardMaterial({color:0xff5a3c,emissive:0xff3b1a,emissiveIntensity:.5,roughness:.5});
const ARS=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,1,.16).translate(0,.5,0),ARM,NGP),ARH=new THREE.InstancedMesh(new THREE.ConeGeometry(.42,.8,7),ARM,NGP);
for(const m of[ARS,ARH]){m.frustumCulled=false;m.count=0;GL.add(m)}
const NETM=new THREE.MeshStandardMaterial({color:0xffe14a,emissive:0xffc400,emissiveIntensity:.9,roughness:.4});
const NET=G();NET.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.5,1,.5).translate(0,.5,0),NETM),{name:'sh'}));NET.add(Object.assign(new THREE.Mesh(new THREE.ConeGeometry(1.2,2,10),NETM),{name:'hd'}));
const NETDOT=new THREE.Mesh(new THREE.SphereGeometry(.55,12,8),NETM);NET.add(NETDOT);GLOBO.add(NET);
const NETRING=new THREE.Mesh(new THREE.TorusGeometry(1.5,.07,6,28),new THREE.MeshBasicMaterial({color:0xffe14a,fog:false}));NETRING.rotation.x=Math.PI/2;NET.add(NETRING);
const jcyc=(t,ph)=>{const s=((t/1.7+ph)%1+1)%1,k=s/.55;return k<1?4*k*(1-k):0};

// ------------------------------------------------------------------ niveis de zoom: pessoa (camada 1) e atomo (camada 2)
const HERO=G();{ const hb=new THREE.Mesh(BODYG,new THREE.MeshStandardMaterial({vertexColors:true,color:0xff6b6b,roughness:.8,flatShading:true})),hh=new THREE.Mesh(HEADG,new THREE.MeshStandardMaterial({vertexColors:true,color:0xf5c9a0,roughness:.7,flatShading:true}));HERO.add(hb,hh);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(.5,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x14301a,transparent:true,opacity:.25,depthWrite:false}));fl.position.y=.01;HERO.add(fl);
  const kid=[[-.55,.2,0xffd23c,.8],[.6,.1,0x46b3ff,.9],[-1.1,-.3,0x7ed957,.75],[1.15,-.2,0xb084f5,.85]];
  for(const [x,z,c,s] of kid){const b=new THREE.Mesh(BODYG,new THREE.MeshStandardMaterial({vertexColors:true,color:c,roughness:.8,flatShading:true})),h=new THREE.Mesh(HEADG,new THREE.MeshStandardMaterial({vertexColors:true,color:0xe3a977,roughness:.7,flatShading:true}));const g=G();g.add(b,h);g.position.set(x,0,z);g.scale.setScalar(s);HERO.add(g)}
  GL.add(HERO);setLayer(HERO,1)}
const ATOM=G();ATOM.position.set(600,600,600);S.add(ATOM);
const ATC=new THREE.PerspectiveCamera(44,W/H,.1,200);
const nucl=[];for(let i=0;i<10;i++){const a=rnd(i*3+1)*6.28,b=Math.acos(2*rnd(i*3+2)-1),r=.2*Math.cbrt(rnd(i*3+3)+.2);const m=SP(.14,i%2?0xff5a5a:0x5aa2ff,{emissive:i%2?0x551010:0x102a55,emissiveIntensity:.5},1);m.position.set(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a));m.castShadow=false;ATOM.add(m)}
const ORB=[[1.3,.5,0],[1.9,-.4,1.0],[2.5,1.1,-.6]].map(([r,rx,rz],i)=>{const g=G();g.rotation.set(rx,0,rz);const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.035,6,60),new THREE.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:.55}));g.add(ring);
  const e=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,1),new THREE.MeshStandardMaterial({color:0xffe14a,emissive:0xffc400,emissiveIntensity:.8,flatShading:true}));g.add(e);ATOM.add(g);return {g,e,r,sp:1.1-.25*i}});
const CLOUDA=new THREE.Mesh(new THREE.SphereGeometry(2.9,24,16),new THREE.MeshBasicMaterial({color:0x4a7bff,transparent:true,opacity:.1,depthWrite:false}));ATOM.add(CLOUDA);
const EDOT=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),new THREE.MeshBasicMaterial({color:0xffe14a}));EDOT.position.set(1.5,1.35,.8);ATOM.add(EDOT);
const ERING=new THREE.Mesh(new THREE.RingGeometry(.28,.31,40),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,side:THREE.DoubleSide,depthWrite:false}));ERING.position.copy(EDOT.position);ATOM.add(ERING);
const ELINE=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1,5),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.7}));ATOM.add(ELINE);
{const n=240,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(rnd(i*3+1)-.5)*70;p[i*3+1]=(rnd(i*3+2)-.5)*90;p[i*3+2]=-8-rnd(i*3+3)*20}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({size:3,sizeAttenuation:false,color:0x8fb4ff,fog:false}));ATOM.add(m)}
setLayer(ATOM,2);
const FADE=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x050816,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false}));FADE.position.z=-.5;FADE.renderOrder=99;FADE.frustumCulled=false;CAM.add(FADE);FADE.layers.set(3);
S.add(ATC);

// ------------------------------------------------------------------ MULTIDAO (area "Rhode Island", x=150)
const GRN=80,SPC=.78,NCR=GRN*GRN;
const CROWD=makeCrowd(NCR,CROWDST);
for(let i=0;i<NCR;i++){const ix=i%GRN,iz=Math.floor(i/GRN);CROWD.bx[i]=(ix-(GRN-1)/2)*SPC+(rnd(i*3+1)-.5)*.14;CROWD.bz[i]=(iz-(GRN-1)/2)*SPC+(rnd(i*3+2)-.5)*.14;
  CROWD.th[i]=rnd(i*3+3);CROWD.hf[i]=.9+.2*rnd(i+5);CROWD.amp[i]=.88+.24*rnd(i+11);CROWD.sc[i]=Math.floor(rnd(i*7+1)*SHIRT.length);CROWD.sk[i]=Math.floor(rnd(i*7+2)*SKIN.length)}
const gtex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#7fcb55';x.fillRect(0,0,128,128);x.fillStyle='#74c24b';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(70,70);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t})();
const GROUND=new THREE.Mesh(new THREE.PlaneGeometry(700,700).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:gtex,roughness:.95}));GROUND.position.y=-.02;GROUND.receiveShadow=false;CROWDST.add(GROUND);
const AREA=new THREE.Mesh(new THREE.PlaneGeometry(GRN*SPC+2,GRN*SPC+2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc9e8a0,transparent:true,opacity:.35,depthWrite:false}));AREA.position.y=.01;CROWDST.add(AREA);
{const w=GRN*SPC+2,e=.7,mm=new THREE.MeshBasicMaterial({color:0xffd23c});for(const [sx,sz,lx,lz] of [[0,1,w,e],[0,-1,w,e],[1,0,e,w],[-1,0,e,w]]){const b=new THREE.Mesh(new THREE.BoxGeometry(lx,.12,lz),mm);b.position.set(sx*w/2,.06,sz*w/2);CROWDST.add(b)}}
const PRING=new THREE.Mesh(new THREE.RingGeometry(.975,1,96).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));PRING.position.y=.08;CROWDST.add(PRING);
const IRING=new THREE.Mesh(new THREE.RingGeometry(.965,1,96).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));IRING.position.y=.09;CROWDST.add(IRING);
const NDU=300,DUST=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xefe6cf,transparent:true,opacity:.34,depthWrite:false}),NDU);DUST.frustumCulled=false;CROWDST.add(DUST);
const NSPK=260,SPK=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16,0),new THREE.MeshBasicMaterial({color:0xffe14a}),NSPK);SPK.frustumCulled=false;CROWDST.add(SPK);

// ------------------------------------------------------------------ CIDADE
const base=RB(34,1.6,34,0x7ec850,.6); base.position.y=-.8; TOWN.add(base);
TOWN.add(at(RB(34,.1,4.2,0x3b3f46,.04),0,.04,7));
for(let i=-7;i<=7;i++)TOWN.add(at(RB(1.4,.04,.22,0xffffff,.02),i*2.2,.11,7));
function house(x,z,wall,roofC){
  const g=G(); g.position.set(x,0,z); g.scale.setScalar(1.45);
  g.add(at(RB(6,4,6,wall,.25),0,2,0)); g.add(at(RB(1.2,2.2,.2,0x6b3f26,.08),0,1.1,3.05));
  for(const wx of[-2,2])g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,.2),M(0xffd36e,{emissive:0xffb43c,emissiveIntensity:.3})),wx,2.4,3.05));
  for(const sgn of[-1,1]){const slab=RB(3.7,.4,6.6,roofC,.12);const gr=G();gr.add(slab);slab.position.x=sgn*1.55;gr.position.set(0,4.3,0);gr.rotation.z=-sgn*.6;g.add(gr)}
  g.add(at(RB(.8,1.8,.8,0x8a8f98,.1),1.8,5.4,-1.6)); return g}
TOWN.add(house(-12,-3,0xf2b35e,0xb5483a)); TOWN.add(house(11.5,-4,0x7fb2e5,0x4a5fa8));
function signTex(txt,bg,fg){const c=document.createElement('canvas');c.width=512;c.height=160;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,160);x.fillStyle=fg;x.font='900 96px Inter, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,86);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
{const SCH=G();SCH.position.set(-1,0,-14);SCH.scale.setScalar(1.3);SCH.add(at(RB(10,3.6,5,0xe86a6a,.25),0,1.8,0));SCH.add(at(RB(10.6,.5,5.6,0x8e3b3b,.15),0,3.85,0));
 SCH.add(at(CY(.07,.07,3,0xcccccc,6),4.3,5.5,0));SCH.add(at(RB(1.2,.7,.05,0xffd23c,.02),4.9,6.5,0));
 SCH.add(at(new THREE.Mesh(new THREE.BoxGeometry(5,1.4,.15),new THREE.MeshStandardMaterial({map:signTex('ESCOLA','#fff7d6','#b3342f')})),0,4.7,2.6));SCH.add(at(RB(1.4,2.3,.15,0x6b3f26,.05),0,1.15,2.55));TOWN.add(SCH)}
for(const [x,z,s] of [[-14,3,1.1],[13.5,2,1.0],[-14,-12,1.2],[14,-13,1.1],[-15,10,.9],[8,-11,.9]]){
  const t=G();t.position.set(x,0,z);t.scale.setScalar(s);t.add(at(CY(.35,.45,1.6,0x7a4b2a,6),0,.8,0));
  t.add(at(CY(0,2.1,3.2,0x2f9a46,8),0,3.1,0));t.add(at(CY(0,1.6,2.6,0x38b050,8),0,4.7,0));TOWN.add(t)}
{const CAR=G();CAR.position.set(-5,0,7);
CAR.add(at(RB(3.4,.9,1.7,0xd93636,.3),0,.75,0));CAR.add(at(RB(1.8,.8,1.5,0xf2f2f2,.3),-.15,1.5,0));
for(const [wx,wz] of[[-1.1,.85],[1.1,.85],[-1.1,-.85],[1.1,-.85]]){const w=CY(.38,.38,.3,0x222222,12);w.rotation.x=Math.PI/2;CAR.add(at(w,wx,.38,wz))}TOWN.add(CAR)}
{const lamp=G();lamp.position.set(-9,0,4.4);lamp.add(at(CY(.12,.16,5,0x4a4f58,8),0,2.5,0));lamp.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.4,1),new THREE.MeshStandardMaterial({color:0xfff2b0,emissive:0xffe27a,emissiveIntensity:.5})),0,5.2,0));TOWN.add(lamp)}
// nuvens brancas
const NCLD=26,CLD=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),M(0xffffff,{flatShading:true,roughness:1,emissive:0x303840}),NCLD);CLD.frustumCulled=false;TOWN.add(CLD);
for(let k=0;k<NCLD;k++){const grp=Math.floor(k/4),j=k%4;DUM.position.set(-44+grp*17+j*2.2+rnd(k)*2,24+rnd(k+3)*5+(j%2)*1.2,-30-rnd(k+7)*18);const s=3+rnd(k+9)*1.8-j*.3;DUM.scale.set(s*1.3,s*.75,s);DUM.updateMatrix();CLD.setMatrixAt(k,DUM.matrix)}
DUM.scale.set(1,1,1);
// terra seca ao lado (gatilho), sol e lua
const DRY=G();DRY.position.set(38,0,0);TOWN.add(DRY);
DRY.add(at(RB(34,1.6,34,0xd9b77a,.6),0,-.8,0));
{const n=220,cr=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.1,1),new THREE.MeshBasicMaterial({color:0x5a3b1f}),n);let k=0;
 for(let a=0;a<14&&k<n;a++){let x=(rnd(a*7+1)-.5)*20,z=(rnd(a*7+2)-.5)*20,ang=rnd(a*7+3)*6.28;
  for(let s=0;s<12&&k<n;s++){const len=1.6+rnd(a*40+s)*1.8;ang+=(rnd(a*40+s+99)-.5)*1.2;const w=.5*(1-s/16)+.12;
   DUM.position.set(x+Math.cos(ang)*len/2,.07,z+Math.sin(ang)*len/2);DUM.rotation.set(0,-ang,0);DUM.scale.set(len,1,w);DUM.updateMatrix();cr.setMatrixAt(k++,DUM.matrix);
   x+=Math.cos(ang)*len;z+=Math.sin(ang)*len;if(Math.abs(x)>16||Math.abs(z)>16)break}}
 cr.count=k;DRY.add(cr);DUM.rotation.set(0,0,0);DUM.scale.set(1,1,1)}
{const t=G();t.position.set(-6,0,-4);t.add(at(CY(.3,.5,5,0x6b4b32,6),0,2.5,0));for(const [a,l,y] of [[.9,2.6,3.6],[-1,2.2,4.2],[.5,1.6,4.9]]){const b=CY(.12,.2,l,0x6b4b32,5);b.position.set(Math.sin(a)*l*.5,y+l*.3,0);b.rotation.z=-a;t.add(b)}DRY.add(t);
 const cc=G();cc.position.set(7,0,5);cc.add(at(CY(.7,.8,3.2,0x4a9a4a,8),0,1.6,0));for(const sx of[-1,1]){cc.add(at(CY(.3,.3,1.2,0x4a9a4a,6),sx*1.1,2,0));cc.add(at(CY(.3,.3,1.4,0x4a9a4a,6),sx*1.1,2.8,0))}DRY.add(cc);
 DRY.add(at(SP(1.4,0xbfa06a,{},1),-8,.5,8));DRY.add(at(SP(1,0xbfa06a,{},1),10,.4,-8))}
const SUNB=G();SUNB.add(Object.assign(SP(2.1,0xffd23c,{emissive:0xffb400,emissiveIntensity:1.2},2),{castShadow:false}));
for(let i=0;i<12;i++){const r=RB(.35,1.3,.35,0xffc21a,.1,{emissive:0xffb400,emissiveIntensity:.8});const a=i/12*Math.PI*2;r.position.set(Math.cos(a)*3.1,Math.sin(a)*3.1,0);r.rotation.z=a-Math.PI/2;r.castShadow=false;SUNB.add(r)}
SUNB.position.set(30,17,-6);TOWN.add(SUNB);
const RAYD=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.2,0),new THREE.MeshBasicMaterial({color:0xffc21a}),90);RAYD.frustumCulled=false;TOWN.add(RAYD);
const MOON=G();{const mm=SP(7,0xe8e6dc,{emissive:0x3a3a40,emissiveIntensity:.6,roughness:1},2);mm.castShadow=false;MOON.add(mm);
 for(const [x,y,z,r] of [[2.6,2,6,1.6],[-3,3.2,5.6,1.1],[-.5,-2.8,6.3,1.4],[4.4,-2.2,5,.9],[-4.6,-1.2,4.9,1.2],[.4,3.8,5.6,.8]]){const c=SP(r,0xbdbab0,{roughness:1},1);c.scale.set(1,1,.35);c.position.set(x,y,z);c.lookAt(x*2,y*2,z*2+3);c.castShadow=false;MOON.add(c)}
 MOON.position.set(-14,16,-46);TOWN.add(MOON)}
// multidao rala na cidade (espalhada, evita casas/escola)
const NCC=700,CITYC=makeCrowd(NCC,TOWN);
{const boxes=[[-17.5,-7.5,-9,2.5],[6,17,-10,1.5],[-8,6.5,-18.5,-9.5],[-7.6,-2.6,5.4,8.6],[-10,-8,3,5.6]];let k=0,tries=0;
 while(k<NCC&&tries<20000){tries++;const x=(rnd(tries*3+1)-.5)*31,z=(rnd(tries*3+2)-.5)*31;if(boxes.some(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]))continue;
  CITYC.bx[k]=x;CITYC.bz[k]=z;CITYC.th[k]=rnd(tries*3+3);CITYC.hf[k]=.9+.2*rnd(tries+5);CITYC.amp[k]=1;CITYC.sc[k]=Math.floor(rnd(tries*7+1)*SHIRT.length);CITYC.sk[k]=Math.floor(rnd(tries*7+2)*SKIN.length);k++}}

// ------------------------------------------------------------------ estado do pulo (funcao pura de t)
const HJ=.75; // altura visual do salto (unidades; pessoa = 1,15 u = 1,7 m -> 0,3 m real seriam .2 u; exagerado p/ aparecer)
function jstate(t,E){
  if(PT===null||IT===null){return {h:E.pulo,crouch:0,sq:0,st:0,air:E.pulo>.02}}
  let h=0,crouch=0,sq=0,st=0,air=false;
  if(t<PT){crouch=sm((t-(PT-.85))/.85)}
  else if(t<IT){const s=(t-PT)/(IT-PT),x=Math.abs(2*s-1);h=1-Math.pow(x,3.4);st=1-sm(s*14);air=true;crouch=1-sm(s*60)}
  else{const d=t-IT;sq=.55*Math.exp(-d*4.2)*(.5+.5*Math.cos(d*9));}
  return {h,crouch,sq,st,air};
}

// ------------------------------------------------------------------ camera
const LK=new THREE.Vector3(),TMP=new THREE.Vector3(),TMP2=new THREE.Vector3();
function camTL(i,u){
  const sc=SCN[i],c=sc.camera||{},fx=CAM_FIX[sc.id]||{};
  const de=fx.de||c.de||{pos:[32,14,42],olhar:[0,2,-2],fov:46},pa=fx.para||c.para||de,k=sm(u);
  return {pos:[0,1,2].map(j=>lerp(de.pos[j],pa.pos[j],k)),look:[0,1,2].map(j=>lerp(de.olhar[j],pa.olhar[j],k)),fov:lerp(de.fov||46,pa.fov||46,k)};
}
function shakeAmt(t){let a=0;if(IT!==null&&t>=IT){const d=t-IT;a=.16*Math.exp(-d*5.5)}
  if(PT!==null&&t>=PT&&t<PT+.8){const d=t-PT;a=Math.max(a,.05*Math.exp(-d*5))}return a}
const info={estacao:null,zoom:0,visiveis:0,scene:S,stations};

// ------------------------------------------------------------------ render(t)
function render(t){
  const i=sceneIdx(t),sc=SCN[i],u=clamp((t-sc.t0)/Math.max(.001,sc.t1-sc.t0)),id=sc.id,st=stationOf(sc),C=CEN[st];
  const E=envOf(i,u);
  if(i>0&&t-sc.t0<.5){const k=sm((t-sc.t0)/.5),pe=envOf(i-1,1);E.ceu=pe.ceu.clone().lerp(E.ceu,k);for(const f of['hemi','sol','nebN','nebF'])E[f]=lerp(pe[f],E[f],k)}
  const space=st==='GLOBO';
  for(const n in stations)stations[n].visible=n===st; stars.visible=space;
  // ---------- camera base
  let c=camTL(i,u); const dr=Math.hypot(c.pos[0]-c.look[0],c.pos[1]-c.look[1],c.pos[2]-c.look[2])/60;
  CAM.up.set(0,1,0);
  let pass=0, fade=0, zoomE=0;
  const GLW=TMP2.set(...CEN.GLOBO);
  // globo: giro lento (hook/cancelam), treme, quica no "PULA!"
  const spin=(id==='realidade')?0:(id==='hook'?t*.18:1.1+t*.12);
  GL.rotation.y=spin;
  const tre=E.tremor*8, jx=Math.sin(t*61)*tre,jy=Math.cos(t*53)*tre;
  const tPula=cueT(/pula/i,.84,0,3);const bq=id==='hook'?Math.exp(-Math.max(0,t-tPula)*5)*Math.sin(Math.max(0,t-tPula)*18)*.06*(t>=tPula?1:0):0;
  GL.position.set(jx,jy-(E.hasCancel?2:0),0);const gs=E.hasCancel?.66:1;GL.scale.set(gs*(1+bq),gs*(1-bq),gs*(1+bq));
  GL.updateMatrixWorld(true);
  // zoom de escala (realidade): planeta -> pessoa -> atomo
  const zoomOn=id==='realidade'||(E.escala>0.01&&space&&!E.hasCancel&&id!=='hook');
  let camPos=new THREE.Vector3(...c.pos),camLook=new THREE.Vector3(...c.look),camFov=c.fov;
  if(zoomOn){
    zoomE=E.escala; const Nw=FDIR.clone().applyQuaternion(GL.quaternion).applyQuaternion(GLOBO.quaternion).normalize();
    const Fw=new THREE.Vector3(...CEN.GLOBO).addScaledVector(Nw,RG*GL.scale.x).add(new THREE.Vector3(jx,jy,0));
    const e=zoomE,w1=sm((e-.45)/.8),dTL=camPos.distanceTo(Fw),dEnd=.46;
    const s=clamp((e-.5)/2.3),d=dTL*Math.pow(dEnd/dTL,sm(s)*.9+s*.1);
    const k2=sm((e-1.1)/1.4);
    const T=TMP.set(0,1,0).addScaledVector(Nw,-Nw.y).normalize();
    const dirA=Nw.clone().multiplyScalar(1).normalize(),dirB=T.clone().multiplyScalar(.9).addScaledVector(Nw,.32).normalize();
    const dir=dirA.clone().lerp(dirB,k2).normalize();
    const posZ=Fw.clone().addScaledVector(dir,d);
    camPos.lerp(posZ,w1);
    const look0=new THREE.Vector3(...CEN.GLOBO),look1=Fw.clone().addScaledVector(Nw,.055);
    camLook.copy(look0).lerp(look1,sm((e-.3)/1.3));
    CAM.up.set(0,1,0).lerp(Nw,k2).normalize();
    const hd=e>1.3&&e<3.1; HERO.visible=hd;
    if(hd){HERO.position.copy(FDIR).multiplyScalar(RG);HERO.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),FDIR);HERO.scale.setScalar(.1)}
    pass=e>=3.05?2:(e>1.3?1:0);
    fade=e<2.75?0:(e<3.05?sm((e-2.75)/.3):(1-sm((e-3.05)/.35)));
    info.zoom=e; camFov=lerp(c.fov,36,sm((e-1)/1.5));
  }else{HERO.visible=false;}
  // deriva leve + tremor
  const shk=(st==='MULTIDAO'||st==='CIDADE')?shakeAmt(t):0;
  const dsc=zoomOn?Math.max(.002,camPos.distanceTo(camLook)*.01):dr;
  CAM.position.set(camPos.x+Math.sin(t*.37)*.35*dsc+Math.sin(t*53)*shk,camPos.y+Math.sin(t*.27+1)*.22*dsc+Math.sin(t*47+1)*shk*1.3,camPos.z+Math.cos(t*.31)*.3*dsc);
  LK.set(camLook.x+Math.sin(t*.21+2)*.15*dsc,camLook.y,camLook.z); CAM.lookAt(LK); CAM.fov=camFov; CAM.aspect=W/H;
  const dFoc=CAM.position.distanceTo(LK);
  CAM.near=zoomOn?Math.max(.004,dFoc*.03):.1; CAM.far=zoomOn?900:1500; CAM.updateProjectionMatrix(); CAM.setViewOffset(W,H,0,.2*H,W,H);
  CAM.updateMatrixWorld(true); PVM.multiplyMatrices(CAM.projectionMatrix,CAM.matrixWorldInverse); FR.setFromProjectionMatrix(PVM);

  // ---------- luz / ceu
  const bg=E.ceu; R.setClearColor(bg,1); S.fog.color.copy(bg); S.fog.near=zoomOn?500:E.nebN; S.fog.far=zoomOn?900:E.nebF;
  HEMI.intensity=E.hemi; SUN.intensity=E.sol;
  if(space){HEMI.color.set(0xcfe0ff);HEMI.groundColor.set(0x1a2040);SUN.color.set(0xffffff);SUN.position.set(CEN.GLOBO[0]+46,CEN.GLOBO[1]+26,CEN.GLOBO[2]+56);SUN.target.position.set(...CEN.GLOBO);SUN.castShadow=false}
  else{HEMI.color.set(0xe8f4ff);HEMI.groundColor.set(0x7f8f9f);SUN.color.set(0xfff1d6);SUN.position.set(C[0]+25,C[1]+40,C[2]+20);SUN.target.position.set(...C);SUN.castShadow=st==='CIDADE'}
  SUN.target.updateMatrixWorld();

  // ---------- GLOBO
  if(space){
    // nuvens do globo
    for(let k=0;k<30;k++){const g=gcl[k];DUM.position.copy(g.d).multiplyScalar(RG*1.045);DUM.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),g.d);DUM.scale.set(g.s*1.1,g.s*.8,.28);DUM.updateMatrix();GCL.setMatrixAt(k,DUM.matrix)}
    DUM.quaternion.identity();GCL.instanceMatrix.needsUpdate=true;GCL.rotation.y=t*.02;GCL.visible=!zoomOn||zoomE<1.0;
    ATMO.visible=!zoomOn||zoomE<1.8;
    // pessoas / saltadores
    const dots=id==='hook', jump=E.hasCancel&&E.pg>0;
    let netv=TMP.set(0,0,0);
    if(dots||jump){
      const cc=dots?1:clamp(E.cancelam),Mx=dots?NGP:NGP; let nA=0,nP=0;
      const am=ARS.instanceMatrix.array,hm=ARH.instanceMatrix.array;
      const tv=new THREE.Vector3(),qv=new THREE.Quaternion(),yv=new THREE.Vector3(0,1,0),side=new THREE.Vector3(),nvec=new THREE.Vector3(),sumv=new THREE.Vector3();
      for(let k=0;k<Mx;k++){
        const pop=dots?eb((t-.15-rnd(k*3+5)*2.3)/.4):1; if(pop<=.001)continue;
        nvec.copy(GPC[k]).lerp(GPD[k],sm(cc)).normalize();
        const ph=cc*rnd(k*5+2), h=jump?jcyc(t,ph):(.5+.5*Math.sin(t*2.2+k*1.9))*.12;
        const sy=jump?(1+.15*h-.2*(h===0?0:0)):1;
        DUM.position.copy(nvec).multiplyScalar(RG+h*1.1);DUM.quaternion.setFromUnitVectors(yv,nvec);{const q=(dots?1.05:1.35)*pop;DUM.scale.set(q,q*sy,q)};DUM.updateMatrix();GPB.setMatrixAt(nP,DUM.matrix);
        GPB.setColorAt(nP,SHIRT[Math.floor(rnd(k*3+1)*SHIRT.length)]);GPH.setColorAt(nP,SKIN[Math.floor(rnd(k*3+2)*SKIN.length)]);nP++;
        if(jump&&h>.02){ // seta para o centro da Terra (reacao do chao), tamanho ~ altura do pulo
          const La=1.0+3.2*h; side.crossVectors(nvec,new THREE.Vector3(0,0,1)).normalize().multiplyScalar(.75);
          qv.setFromUnitVectors(yv,nvec.clone().negate());const o=side.clone().addScaledVector(nvec,RG+.2+La);
          DUM.position.copy(o);DUM.quaternion.copy(qv);DUM.scale.set(1,La-.8,1);DUM.updateMatrix();ARS.setMatrixAt(nA,DUM.matrix);
          const hp=o.clone().addScaledVector(nvec,-(La-.8)-.4);DUM.position.copy(hp);DUM.scale.set(1,1,1);DUM.updateMatrix();ARH.setMatrixAt(nA,DUM.matrix);nA++;
          sumv.addScaledVector(nvec,-h)}
        else if(jump)sumv.addScaledVector(nvec,0)}
      DUM.quaternion.identity();DUM.scale.set(1,1,1);
      GPB.count=GPH.count=nP;ARS.count=ARH.count=nA;GPB.instanceMatrix.needsUpdate=true;GPB.instanceColor.needsUpdate=GPH.instanceColor.needsUpdate=true;ARS.instanceMatrix.needsUpdate=ARH.instanceMatrix.needsUpdate=true;
      GPB.visible=GPH.visible=true;ARS.visible=ARH.visible=jump;
      if(jump){netv.copy(sumv).divideScalar(Mx*.12); // media do empurrao liquido (normalizada por ~altura media do ciclo)
        netv.applyQuaternion(GL.quaternion);}
    }else{GPB.visible=GPH.visible=ARS.visible=ARH.visible=false}
    // seta liquida acima do globo + deslocamento da Terra
    const nm=netv.length(),showNet=E.hasCancel&&E.pg>0;NET.visible=showNet;
    if(showNet){NET.position.set(0,7.4,0);const dir=nm>1e-4?netv.clone().normalize():new THREE.Vector3(0,-1,0);const len=Math.min(2.6,nm*1.0);
      NET.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);const sh=NET.getObjectByName('sh'),hd=NET.getObjectByName('hd');
      const L=Math.max(.001,len);sh.visible=hd.visible=len>.3;sh.scale.set(1,L,1);hd.position.set(0,L+.9,0);NETDOT.visible=true;NETDOT.scale.setScalar(len>.3?.8:1+.15*Math.sin(t*6));
      NETRING.visible=len<=.3;NETRING.scale.setScalar(1+.08*Math.sin(t*5));
      GL.position.add(new THREE.Vector3(0,0,0).addScaledVector(dirOf(netv),Math.min(.8,nm*.9)));info.net=nm}
    GL.updateMatrixWorld(true);
  }
  // ---------- CIDADE
  if(st==='CIDADE'){
    const gat=id==='gatilho';
    DRY.visible=gat; SUNB.visible=gat; RAYD.visible=gat; MOON.visible=false;
    CLD.visible=true;
    if(gat){const gk=sm((t-sc.t0)/1.2);SUNB.scale.setScalar(lerp(1,1.7,sm(u*1.2))*gk);SUNB.rotation.z=t*.35;
      for(let b=0;b<6;b++)for(let j=0;j<15;j++){const f=((j/15)+t*.5+b*.13)%1,sx=SUNB.position.x+Math.cos(b*1.05)*4,sz=SUNB.position.z+Math.sin(b*1.05)*3,gx=sx-6-b*3.2,gz=2+b*2.5;
        DUM.position.set(lerp(sx,gx,f),lerp(15,.4,f),lerp(sz,gz,f));DUM.scale.setScalar(gk*.6*(1-.5*f));DUM.updateMatrix();RAYD.setMatrixAt(b*15+j,DUM.matrix)}DUM.scale.set(1,1,1);RAYD.instanceMatrix.needsUpdate=true;
      const tm=cueT(/lua/i,sc.t1-2,sc.t0,sc.t1+1),mk=eb((t-tm)/.9);MOON.visible=mk>.01;MOON.scale.setScalar(Math.max(.001,mk));MOON.rotation.y=-.5+t*.05}
    const shown=clamp(E.multidao/.15)*.4;
    const dens=E.multidao>.001; CITYC.body.visible=CITYC.head.visible=CITYC.shd.visible=dens;
    if(dens){const j=jstate(t,E);const pr=i2=>{const pp=eb((t-sc.t0-.1-CITYC.th[i2]*1.4)/.45);return (CITYC.th[i2]<shown)?clamp(pp):0};
      const idle=(i2)=>Math.abs(Math.sin(t*2.2+i2*1.7))*.035;
      info.visiveis=crowdDraw(CITYC,C,{prog:pr,runOut:0,y:(i2)=>idle(i2),sq:()=>[1,1]})}
  } else {CITYC.body.visible=CITYC.head.visible=CITYC.shd.visible=false}
  // ---------- MULTIDAO
  if(st==='MULTIDAO'){
    const j=jstate(t,E),m=clamp(E.multidao),W_=.35;
    const arriving=m<.999&&id==='juntar'?1:0;
    const pr=i2=>clamp((m*(1+W_)-CROWD.th[i2])/W_);
    const yfn=(i2,p)=>{
      let y=0;
      if(p<1)y=Math.abs(Math.sin(t*9+i2*1.7))*.16*(1-p);                       // correndo
      else y=Math.abs(Math.sin(t*2.1+i2*2.3))*.012;                            // respirando
      if(j.h>0)y+=j.h*HJ*CROWD.amp[i2];
      return y};
    const sqf=(i2,p)=>{const sy=1-.34*j.crouch-.34*j.sq+.2*j.st+.06*Math.min(1,j.h*4)*(j.h<.999?1:0),sx=1/Math.sqrt(sy);return [sx,sy]};
    info.visiveis=crowdDraw(CROWD,C,{prog:pr,runOut:30,y:yfn,sq:sqf,dmax:200});
    // pulso de energia e poeira
    const dp=PT===null?-1:t-PT;
    PRING.material.opacity=(E.pulso>0&&dp>=0&&dp<1.6)?.85*(1-sm(dp/1.6)):0;PRING.visible=PRING.material.opacity>0;if(PRING.visible)PRING.scale.setScalar(2+eo(dp/1.6)*40);
    const di=IT===null?-1:t-IT;
    IRING.material.opacity=(E.poeira>0&&di>=0&&di<1.8)?.8*(1-sm(di/1.8)):0;IRING.visible=IRING.material.opacity>0;if(IRING.visible)IRING.scale.setScalar(2+eo(di/1.8)*38);
    let nd=0;
    const puffs=(t0,n0,n1,amp)=>{const d=t-t0;if(d<0||d>3.2)return;for(let k=n0;k<n1;k++){const a=rnd(k*3+1)*6.283,r0=3+Math.sqrt(rnd(k*3+2))*24,sp=1.5+rnd(k*3+3)*5.5,rr=r0+eo(d/2.4)*sp*1.4,life=sm(d/.5)*(1-sm((d-1.4)/1.8));
      DUM.position.set(Math.cos(a)*rr,.3+d*.5*rnd(k+2)+life*.9,Math.sin(a)*rr);{const sz=Math.max(.001,(.35+rnd(k+4)*.6)*(.6+1.6*sm(d/1.2))*life*amp);DUM.scale.set(sz*1.5,sz*.7,sz*1.5)}DUM.updateMatrix();DUST.setMatrixAt(nd++,DUM.matrix)}};
    if(E.poeira>0)puffs(IT??1e9,0,NDU-60,E.poeira); if(E.pulso>0)puffs(PT??1e9,NDU-60,NDU,.5);
    DUM.scale.set(1,1,1);DUST.count=Math.max(1,nd);if(nd===0){DUM.scale.setScalar(.0001);DUM.updateMatrix();DUST.setMatrixAt(0,DUM.matrix);DUM.scale.set(1,1,1)}DUST.instanceMatrix.needsUpdate=true;
    // faiscas (pontilhados) subindo com o pulso
    let ns=0;if(E.pulso>0&&dp>=0&&dp<3){for(let k=0;k<NSPK;k++){const a=rnd(k*3+1)*6.283,r=Math.sqrt(rnd(k*3+2))*26,v=1.2+rnd(k*3+3)*3.2,y=dp*v,l=1-sm((dp-1.2)/1.8);
      DUM.position.set(Math.cos(a)*r,.4+y,Math.sin(a)*r);DUM.scale.setScalar(Math.max(.001,l*(.5+rnd(k+8)*.9)));DUM.updateMatrix();SPK.setMatrixAt(ns++,DUM.matrix)}}
    DUM.scale.set(1,1,1);SPK.count=Math.max(1,ns);if(ns===0){DUM.scale.setScalar(.0001);DUM.updateMatrix();SPK.setMatrixAt(0,DUM.matrix);DUM.scale.set(1,1,1)}SPK.instanceMatrix.needsUpdate=true;
  }
  info.estacao=st;

  // ---------- atomo
  if(pass===2){
    ATOM.visible=true;const a=clamp((zoomE-3.05)/.95);
    ORB.forEach((o,k)=>{const ang=t*o.sp*2.2+k*2.1;o.e.position.set(Math.cos(ang)*o.r,0,Math.sin(ang)*o.r)});
    ATOM.rotation.y=t*.12;CLOUDA.scale.setScalar(1+.03*Math.sin(t*3));
    const ev=sm((zoomE-3.45)/.3);EDOT.visible=ERING.visible=ELINE.visible=ev>.01;EDOT.scale.setScalar(Math.max(.01,ev));ERING.scale.setScalar(Math.max(.01,ev)*(1+.25*Math.sin(t*5)));
    ERING.lookAt(ATC.position.clone().sub(ATOM.position).applyAxisAngle(new THREE.Vector3(0,1,0),-ATOM.rotation.y).add(ATOM.position));
    // linha do dot ate o nucleo (indica "tao pequeno")
    const dpv=EDOT.position.clone();ELINE.position.copy(dpv).multiplyScalar(.5);ELINE.scale.set(1,dpv.length(),1);ELINE.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dpv.clone().normalize());ELINE.material.opacity=.45*ev;
    ATC.position.set(ATOM.position.x+Math.sin(t*.2)*.8,ATOM.position.y+.8,ATOM.position.z+lerp(10.5,8,a));ATC.lookAt(ATOM.position);ATC.fov=44;ATC.aspect=W/H;ATC.updateProjectionMatrix();ATC.setViewOffset(W,H,0,.2*H,W,H);
  } else ATOM.visible=false;

  // ---------- passes
  R.setClearColor(pass===2?0x050816:bg,1); R.clear(true,true,true);
  FADE.material.opacity=fade;
  if(pass===2){ATC.layers.set(2);R.render(S,ATC)}
  else{
    CAM.layers.set(0);R.render(S,CAM);
    if(pass===1){ // nivel pessoa: limpa a profundidade e redesenha so a camada 1 com near/far proprios
      R.clearDepth();CAM.layers.set(1);const d=CAM.position.distanceTo(LK);CAM.near=Math.max(.003,d*.04);CAM.far=d*80+5;CAM.setViewOffset(W,H,0,.2*H,W,H);CAM.updateProjectionMatrix();R.render(S,CAM)}
  }
  if(fade>.002){R.clearDepth();CAM.layers.set(3);CAM.near=.1;CAM.far=2;CAM.updateProjectionMatrix();CAM.setViewOffset(W,H,0,.2*H,W,H);CAM.updateMatrixWorld(true);R.render(S,CAM)}
}
function dirOf(v){return v.length()>1e-6?v.clone().normalize():new THREE.Vector3(0,-1,0)}
const proj=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(CAM);return [Math.round((v.x+1)/2*W),Math.round((1-v.y)/2*H)]};
return {render,info,PT,IT,proj};
}
