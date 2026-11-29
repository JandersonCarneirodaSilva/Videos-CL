// world.js — mundo 3D de brinquedo do video "E se a humanidade sumisse por 1000 anos?"
// API: createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) -> { render(t), state(t), proj(x,y,z), info }
// Tudo e funcao pura de t (sem estado acumulado, sem Math.random; so rnd(seed) deterministico).
// Cidade de brinquedo em (0,0,0) raio ~30; rua principal (avenida) z 12..20; boca do metro (0,0,10); subsolo y -8..-1;
// usina+barragem em (70,0,-30); Rushmore em (-90,22,-40); mar z>=42; rio x -27..-17; ponte x -31..-13.
export async function createWorld({THREE, RoundedBoxGeometry, canvas, W, H, timeline}) {
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const sm=t=>{t=clamp(t);return t*t*(3-2*t)}, eo=t=>1-Math.pow(1-clamp(t),3), ei=t=>{t=clamp(t);return t*t};
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const rn2=(i,j)=>rnd(i*7.13+j*3.77+j*j*.31);
const TAU=Math.PI*2;

// ------------------------------------------------------------------ timeline / clima
const TL=timeline||{}; const SCN=(TL.cenas&&TL.cenas.length)?TL.cenas:[{id:'hook',t0:0,t1:60,camera:{de:{pos:[40,20,50],olhar:[0,6,0],fov:46},para:{pos:[30,14,40],olhar:[0,6,0],fov:46}}}];
const CUES=TL.cues||[];
const val=(x,u)=>(x&&typeof x==='object'&&!Array.isArray(x)&&'de' in x)?lerp(x.de,x.para,u):Array.isArray(x)?lerp(x[0],x[1],u):(typeof x==='boolean'?+x:x);
const sceneIdx=t=>{let k=0;for(let i=0;i<SCN.length;i++){if(t>=SCN[i].t0)k=i}return k};
const CARRY=new Set(['ano','luzes','gente','vegetacao','mato','rachaduras','ruina','ferrugem','animais','lixo','plastico_po','rios','co2']);
const DEFS={ano:0,luzes:1,gente:.8,vegetacao:.05,mato:0,rachaduras:0,ruina:0,ferrugem:0,animais:.05,lixo:.1,plastico_po:0,rios:0,co2:1,noite:null,estrelas:0,via_lactea:0,calor:0,agua_metro:null,corte_subsolo:0,fogo:0,relampago:0,chuva:0,neve:0,reator:null,radioatividade:0};
const KEYS=Object.keys(DEFS);
function climaAt(i,u){ // todos os 25 campos de clima, com carry da cena anterior para os "de estado"
  const o={};
  const get=k=>{const C=SCN[i].clima||{}; if(C[k]!==undefined)return val(C[k],u);
    if(CARRY.has(k)){for(let j=i-1;j>=0;j--){const c=SCN[j].clima||{};if(c[k]!==undefined)return val(c[k],1)}}
    return undefined};
  for(const k of KEYS){const v=get(k);o[k]=(v===undefined)?DEFS[k]:v}
  const hora=(SCN[i].luz&&SCN[i].luz.hora)||'dia';
  if(o.noite===null||o.noite===undefined)o.noite=(hora==='noite'||hora==='noite_estrelada')?1:0;
  if(o.agua_metro===null)o.agua_metro=o.ano>=.5?1:0;
  if(o.reator===null)o.reator=o.ano<=.004?1:0;
  return o;
}
const NIGHTC=new THREE.Color(0x0a1030);
const LFIX={ano1000:{hora:'anoitecer',ceu:'#f0b878',hemi:.9,sol:1.7,neblina:[40,120]},rushmore:{ceu:'#ffd7a0',hemi:1,sol:2,neblina:[90,220]},plastico:{ceu:'#a7b4ba',hemi:.95,sol:1,neblina:[26,80]},aviso:{ceu:'#b9a898',hemi:.85,sol:.9,neblina:[22,70]}};
function luzAt(i,u){
  const L=LFIX[SCN[i].id]?{...(SCN[i].luz||{}),...LFIX[SCN[i].id]}:(SCN[i].luz||{}); const p=L.para; const k=p?sm(u):0;
  const c0=new THREE.Color(L.ceu||'#a9dcff'), c1=p?new THREE.Color(p.ceu||L.ceu||'#a9dcff'):c0;
  const n0=L.neblina||[70,150], n1=p&&p.neblina?p.neblina:n0;
  return {hora:L.hora||'dia',ceu:c0.clone().lerp(c1,k),hemi:lerp(L.hemi??1.1,p&&p.hemi!==undefined?p.hemi:(L.hemi??1.1),k),sol:lerp(L.sol??2.3,p&&p.sol!==undefined?p.sol:(L.sol??2.3),k),nebN:lerp(n0[0],n1[0],k),nebF:lerp(n0[1],n1[1],k)};
}
function stateAt(t){
  const i=sceneIdx(t),sc=SCN[i],u=clamp((t-sc.t0)/Math.max(.001,sc.t1-sc.t0));
  return {i,u,id:sc.id,sc,C:climaAt(i,u),L:luzAt(i,u),t};
}

// ------------------------------------------------------------------ renderer / cena
const R=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(W,H);
R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFShadowMap;
const S=new THREE.Scene(); S.background=new THREE.Color(0xa9dcff); S.fog=new THREE.Fog(0xa9dcff,70,150);
const CAM=new THREE.PerspectiveCamera(46,W/H,0.15,1800); S.add(CAM);
const HEMI=new THREE.HemisphereLight(0xe8f4ff,0x7f8f9f,1.1); S.add(HEMI);
const SUN=new THREE.DirectionalLight(0xfff1d6,2.3); SUN.castShadow=true; SUN.shadow.mapSize.set(1024,1024);
Object.assign(SUN.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:220}); SUN.shadow.bias=-0.0005; SUN.shadow.normalBias=.04; S.add(SUN); S.add(SUN.target);
const FLASHL=new THREE.DirectionalLight(0xcfe0ff,0); FLASHL.position.set(-30,80,20); S.add(FLASHL);
const FIREL=new THREE.PointLight(0xff8a2a,0,60,2); S.add(FIREL);
const TUNL=new THREE.PointLight(0xbfe0ff,0,40,2); TUNL.position.set(0,-4.5,10); S.add(TUNL);
const TUNL2=new THREE.PointLight(0x9fd0ff,0,30,2); TUNL2.position.set(0,-4.5,-14); S.add(TUNL2);

// ------------------------------------------------------------------ helpers de geometria / materiais
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.82,metalness:0,...o});
const MB=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
const RB=(w,h,d,c,r=.14,o={},sh=true)=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2-.01,h/2-.01,d/2-.01)),(c&&c.isMaterial)?c:M(c,o));m.castShadow=m.receiveShadow=sh;return m};
const BX=(w,h,d,c,o={},sh=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),(c&&c.isMaterial)?c:M(c,o));m.castShadow=m.receiveShadow=sh;return m};
const CY=(rt,rb,h,c,seg=10,o={},sh=true)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),(c&&c.isMaterial)?c:M(c,{flatShading:true,...o}));m.castShadow=m.receiveShadow=sh;return m};
const SP=(r,c,o={},d=1,sh=true)=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,d),(c&&c.isMaterial)?c:M(c,{flatShading:true,...o}));m.castShadow=sh;m.receiveShadow=sh;return m};
const G=()=>new THREE.Group();
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
const DUM=new THREE.Object3D(), TMP=new THREE.Matrix4(), TMP2=new THREE.Matrix4(), TMPC=new THREE.Color(), TQ=new THREE.Quaternion(), TV=new THREE.Vector3(), TV2=new THREE.Vector3();
const hex=h=>new THREE.Color(h);
const add=(o,p=S)=>{p.add(o);return o};
function mergeG(list){const pos=[],nor=[],col=[];
  for(const {g,c} of list){const ng=g.index?g.toNonIndexed():g;const p=ng.attributes.position,n=ng.attributes.normal;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));const cc=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i)):c;col.push(cc[0],cc[1],cc[2])}}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));m.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return m}
const hc=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b]};
const bxg=(w,h,d,x,y,z,c,r=0)=>({g:(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2-.005,h/2-.005,d/2-.005)):new THREE.BoxGeometry(w,h,d)).translate(x,y,z),c:typeof c==='number'?hc(c):c});
const cyg=(rt,rb,h,x,y,z,c,seg=7,rx=0,rz=0)=>{const g=new THREE.CylinderGeometry(rt,rb,h,seg);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return {g,c:typeof c==='number'?hc(c):c}};
const spg=(r,x,y,z,c,sx=1,sy=1,sz=1,d=1)=>{const g=new THREE.IcosahedronGeometry(r,d);g.scale(sx,sy,sz);g.translate(x,y,z);return {g,c:typeof c==='number'?hc(c):c}};

// instanced mesh helper
const INSTS=[];
function inst(geo,mat,N,o={}){
  const m=new THREE.InstancedMesh(geo,mat,N); m.frustumCulled=false; m.castShadow=!!o.shadow; m.receiveShadow=o.receive!==false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if(o.color){m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage)}
  m.count=0; S.add(m); INSTS.push(m); return m}
const _ix=new THREE.Euler();
function put(m,k,x,y,z,sx,sy=sx,sz=sx,ry=0,rx=0,rz=0){
  DUM.position.set(x,y,z);DUM.rotation.set(rx,ry,rz);DUM.scale.set(sx,sy,sz);DUM.updateMatrix();m.setMatrixAt(k,DUM.matrix)}
function putc(m,k,c){const a=m.instanceColor.array;a[k*3]=c.r;a[k*3+1]=c.g;a[k*3+2]=c.b}
function done(m,k){m.count=k;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
// frustum
const FR=new THREE.Frustum(),PVM=new THREE.Matrix4(),SPH=new THREE.Sphere(new THREE.Vector3(),1);
const vis=(x,y,z,r)=>{SPH.center.set(x,y,z);SPH.radius=r;return FR.intersectsSphere(SPH)};

// texturas procedurais (canvas)
function cvs(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// ------------------------------------------------------------------ ceu (cupula com gradiente, estrelas, via lactea)
const SKYM=new THREE.ShaderMaterial({uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()}},side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor;varying vec3 vP;void main(){float h=clamp(normalize(vP).y,0.,1.);gl_FragColor=vec4(mix(hor,top,pow(h,.5)),1.);\n#include <colorspace_fragment>\n}'});
const SKY=new THREE.Mesh(new THREE.SphereGeometry(900,24,14),SKYM); SKY.renderOrder=-10; SKY.frustumCulled=false; S.add(SKY);
// Via Lactea: textura equiretangular procedural (faixa diagonal, poeira, estrelas densas)
const MWN=new THREE.Vector3(.78,-.38,-.3).normalize();
const MWT=cvs(1024,512,(x,w,h)=>{
  const im=x.createImageData(w,h),d=im.data; const nz=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};
  const vn=(a,b)=>{const ia=Math.floor(a),ib=Math.floor(b),fa=a-ia,fb=b-ib,u=fa*fa*(3-2*fa),v=fb*fb*(3-2*fb);return lerp(lerp(nz(ia,ib),nz(ia+1,ib),u),lerp(nz(ia,ib+1),nz(ia+1,ib+1),u),v)};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const th=(i/w)*TAU, ph=(j/h)*Math.PI; const dx=Math.sin(ph)*Math.cos(th),dy=Math.cos(ph),dz=Math.sin(ph)*Math.sin(th);
    const s=dx*MWN.x+dy*MWN.y+dz*MWN.z; const wd=.19; let b=Math.exp(-(s*s)/(wd*wd));
    const n1=vn(i/18,j/18),n2=vn(i/6+50,j/6),n3=vn(i/2.2,j/2.2); const dust=Math.max(0,n1-.55)*2.2*Math.exp(-(s*s)/(.09*.09));
    let v=b*(.55+.6*n2)*(.7+.5*n3)-dust*.6; v=Math.max(0,v); const core=Math.exp(-(s*s)/(.07*.07))*(.5+.5*n1);
    const o=(j*w+i)*4; d[o]=clamp((.55*v+.5*core)*255+(n3>.93?40:0),0,255);d[o+1]=clamp((.5*v+.42*core)*255+(n3>.93?40:0),0,255);d[o+2]=clamp((.85*v+.35*core)*255+(n3>.93?50:0),0,255);d[o+3]=255}
  x.putImageData(im,0,0)});
const MWM=new THREE.MeshBasicMaterial({map:MWT,transparent:true,opacity:0,blending:THREE.AdditiveBlending,side:THREE.BackSide,depthWrite:false,fog:false});
const MW=new THREE.Mesh(new THREE.SphereGeometry(880,48,24),MWM); MW.renderOrder=-9; MW.frustumCulled=false; S.add(MW);
const NST=1800, STG=new THREE.BufferGeometry();
{const p=new Float32Array(NST*3),c=new Float32Array(NST*3);for(let i=0;i<NST;i++){const a=rnd(i*3+1)*TAU,y=.02+.98*Math.pow(rnd(i*3+2),.8),r=Math.sqrt(1-y*y)*860;p[i*3]=Math.cos(a)*r;p[i*3+1]=y*860;p[i*3+2]=Math.sin(a)*r;
  const w=.55+.45*rnd(i+9),tint=rnd(i+77);c[i*3]=w*(tint>.8?1:.85);c[i*3+1]=w*(tint<.3?.9:.95);c[i*3+2]=w*(tint<.15?.75:1)}
  STG.setAttribute('position',new THREE.BufferAttribute(p,3));STG.setAttribute('color',new THREE.BufferAttribute(c,3))}
const STARS=new THREE.Points(STG,new THREE.PointsMaterial({size:2.8,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false})); STARS.renderOrder=-8; STARS.frustumCulled=false; S.add(STARS);

// ------------------------------------------------------------------ terreno: chao, mar, rio, colinas, ruas
const MT={}; // materiais com tint dinamico
const grassTex=cvs(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){const a=rnd(i*3+1),b=rnd(i*3+2),r=6+rnd(i*3+3)*22;x.fillStyle=`rgba(${190+rnd(i)*50|0},${200+rnd(i+5)*55|0},${170+rnd(i+9)*60|0},.55)`;x.beginPath();x.arc(a*w,b*h,r,0,TAU);x.fill()}});
grassTex.wrapS=grassTex.wrapT=THREE.RepeatWrapping; grassTex.repeat.set(26,26);
MT.grass=M(0x7ec850,{map:grassTex,roughness:.95});
MT.sand=M(0xe6d6a2,{roughness:1}); MT.dirt=M(0x8a6a48,{roughness:1});
MT.asph=M(0x3b3f46,{roughness:.9}); MT.walk=M(0xb9bcc2,{roughness:.9}); MT.plaza=M(0xcfc7b4,{roughness:.95});
MT.conc=M(0xa9adb3,{roughness:.9}); MT.steel=M(0x8a97a8,{roughness:.5,metalness:.35});
const ZCUT=23, SEAZ=42;
const rectShape=(x0,x1,z0,z1)=>{const s=new THREE.Shape();s.moveTo(x0,-z0);s.lineTo(x1,-z0);s.lineTo(x1,-z1);s.lineTo(x0,-z1);s.lineTo(x0,-z0);return s};
// shape no plano XY com y=-z ; depois rotateX(-PI/2) leva y->-z... (usamos rotateX(-PI/2): (x,y,0)->(x,0,-y) => z=-y)
const flat=(shape,y=0)=>{const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,y,0);return g};
const grassMesh=(x0,x1,z0,z1,hole)=>{const s=rectShape(x0,x1,z0,z1);if(hole){const h=new THREE.Path();const [a,b,c,d]=hole;h.moveTo(a,-c);h.lineTo(a,-d);h.lineTo(b,-d);h.lineTo(b,-c);h.lineTo(a,-c);s.holes.push(h)}
  const g=flat(s);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/60,p.getZ(i)/60);
  const m=new THREE.Mesh(g,MT.grass);m.receiveShadow=true;return m};
const WELL=[-2.4,2.4,7.4,11.8], RIV=[-27,-17];
add(grassMesh(-130,RIV[0],-150,ZCUT)); add(grassMesh(RIV[1],130,-150,ZCUT,WELL));
const BGRP=G(); S.add(BGRP);
BGRP.add(grassMesh(-130,RIV[0],ZCUT,SEAZ)); BGRP.add(grassMesh(RIV[1],130,ZCUT,SEAZ));
{const sand=new THREE.Mesh(flat(rectShape(-130,RIV[0],36,SEAZ+.1),.03),MT.sand);sand.receiveShadow=true;BGRP.add(sand);const s2=new THREE.Mesh(flat(rectShape(RIV[1],130,36,SEAZ+.1),.03),MT.sand);s2.receiveShadow=true;BGRP.add(s2);
 // muro do poco de corte (visto de dentro do poco) e fundo do rio no trecho B
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(260,9).rotateY(0),M(0x6b5238,{side:THREE.FrontSide}));wall.rotation.y=Math.PI;wall.position.set(0,-4.5,SEAZ);BGRP.add(wall)}
// canal do rio
const chanMat=M(0x9a8458,{roughness:1}); const wallMat=M(0x6f9a46,{roughness:1});
{const f=BX(RIV[1]-RIV[0],.3,SEAZ+150,chanMat,{},false);f.position.set((RIV[0]+RIV[1])/2,-3.15,(SEAZ-150)/2);S.add(f);f.receiveShadow=true;
 for(const sx of[0,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(SEAZ+150,3),wallMat);w.rotation.y=sx?-Math.PI/2:Math.PI/2;w.position.set(sx?RIV[1]:RIV[0],-1.5,(SEAZ-150)/2);S.add(w)}}
const RIVW=add(new THREE.Mesh(new THREE.PlaneGeometry(1,SEAZ+150).rotateX(-Math.PI/2),M(0x4aa8e8,{roughness:.25,metalness:.1,transparent:true,opacity:.88})));RIVW.position.set(-22,-1.5,(SEAZ-150)/2);RIVW.scale.x=10;
// mar
const SEAM=M(0x3a8ad0,{roughness:.3,metalness:.1}); const SEA=add(new THREE.Mesh(new THREE.PlaneGeometry(1400,900).rotateX(-Math.PI/2),SEAM));SEA.position.set(0,-.6,SEAZ+450);SEA.receiveShadow=true;
const SEAF=inst(new THREE.BoxGeometry(1,.06,.22),MB(0xffffff,{transparent:true,opacity:.75}),200); 
// colinas de fundo
{const g=new THREE.IcosahedronGeometry(1,1);const hm=[0x6aae5a,0x5a9a58,0x78b868,0x4f8f6a].map(c=>M(c,{flatShading:true,roughness:1}));
 for(let i=0;i<40;i++){const a=i/40*TAU+rnd(i)*.1,r=230+rnd(i+3)*90;if(Math.sin(a)>.6&&Math.cos(a)<.5&&Math.cos(a)>-.5&&false)continue;
  const x=Math.cos(a)*r,z=Math.sin(a)*r-40; if(z>60)continue; const m=new THREE.Mesh(g,hm[i%4]);const s=40+rnd(i+9)*50;m.scale.set(s*1.6,s*(.55+rnd(i+2)*.5),s*1.2);m.position.set(x,-4,z);S.add(m)}}
// estradas / calcadas
const road=(x0,x1,z0,z1,m=MT.asph,y=.04,h=.08)=>{const b=BX(x1-x0,h,z1-z0,m,{},false);b.position.set((x0+x1)/2,y,(z0+z1)/2);b.receiveShadow=true;S.add(b);return b};
road(-60,-31,12,20); road(-13,60,12,20); road(11,15,-40,12); // avenida + rua R2
road(-60,-31,8,12,MT.walk,.07,.14); road(-13,60,8,12,MT.walk,.07,.14); road(-60,-31,20,ZCUT,MT.walk,.07,.14); road(-13,60,20,ZCUT,MT.walk,.07,.14);
road(-9,9,2,8,MT.plaza,.06,.12); road(-34,-31,-40,12,MT.walk,.06,.12);
{const L=inst(new THREE.BoxGeometry(2.2,.02,.28),MB(0xf4f4f4),60);let k=0;for(let x=-58;x<=58;x+=4.2){if(x>-33&&x<-11)continue;put(L,k++,x,.09,16,1,1,1)}
 for(let z=-38;z<8;z+=4.2)put(L,k++,13,.09,z,.1,1,.28/.28*1,Math.PI/2);done(L,k);L.userData.static=true}
{const Z=inst(new THREE.BoxGeometry(.7,.02,7.4),MB(0xf4f4f4),12);let k=0;for(let i=-4;i<=4;i++)put(Z,k++,21+i*1.15,.09,16,1,1,1);done(Z,k)}

// ------------------------------------------------------------------ subsolo: bloco de terra, corte, tunel do metro, poco da escada
const strataTex=cvs(512,512,(x,w,h)=>{const cols=['#8b6b49','#7a5c3d','#9a7a55','#6e5238','#a08560','#7a6a58'];let y=0,i=0;while(y<h){const hh=24+rnd(i*5+1)*50;x.fillStyle=cols[i%cols.length];x.fillRect(0,y,w,hh);y+=hh;i++}
  for(let k=0;k<900;k++){const a=rnd(k*3+1)*w,b=rnd(k*3+2)*h;x.fillStyle=rnd(k)<.5?'rgba(255,240,200,.35)':'rgba(40,25,10,.35)';x.beginPath();x.arc(a,b,1.5+rnd(k+7)*3.5,0,TAU);x.fill()}
  for(let k=0;k<40;k++){const a=rnd(k*7+1)*w,b=rnd(k*7+2)*h;x.fillStyle=rnd(k+3)<.5?'#c9b99a':'#5d4d3b';x.beginPath();x.ellipse(a,b,8+rnd(k)*12,5+rnd(k+2)*7,rnd(k)*3,0,TAU);x.fill()}});
strataTex.wrapS=strataTex.wrapT=THREE.RepeatWrapping;
const DIRTM=new THREE.MeshStandardMaterial({map:strataTex,roughness:1,side:THREE.BackSide,emissive:0xffffff,emissiveMap:strataTex,emissiveIntensity:.42}); strataTex.repeat.set(10,1.2);
const DB=add(new THREE.Mesh(new THREE.BoxGeometry(260,20,150+ZCUT),DIRTM)); DB.position.set(0,-10,(ZCUT-150)/2);
// face do corte (z=ZCUT) com buraco do tunel
const TUN={x:4.2,y0:-8.2,y1:-1.4,zA:-34,zB:ZCUT};
{const s=new THREE.Shape();s.moveTo(-130,-20);s.lineTo(130,-20);s.lineTo(130,0);s.lineTo(-130,0);s.lineTo(-130,-20);const h=new THREE.Path();const a=TUN.x+.5,b=-8.7,c=-.9;h.moveTo(-a,b);h.lineTo(-a,c);h.lineTo(a,c);h.lineTo(a,b);h.lineTo(-a,b);s.holes.push(h);
 const g=new THREE.ShapeGeometry(s);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/26,p.getY(i)/17);
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:strataTex,roughness:1,emissive:0xffffff,emissiveMap:strataTex,emissiveIntensity:.3}));m.position.z=ZCUT+.001;S.add(m)}
const TUNG=G(); S.add(TUNG); const tl_=(TUN.zB+TUN.zA)/2, tlen=TUN.zB-TUN.zA;
MT.lining=M(0x9a9ca0,{roughness:.9});
{const ly=M(0x9ea0a6,{roughness:.9});
 const pl=(w,h,rx,ry,x,y,z,m=ly)=>{const g=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);g.rotation.set(rx,ry,0);g.position.set(x,y,z);g.receiveShadow=true;TUNG.add(g);return g};
 pl(8.4,tlen,-Math.PI/2,0,0,-8.2,tl_,M(0x7d8087,{roughness:.9}));pl(8.4,tlen,Math.PI/2,0,0,-1.4,tl_,M(0xb4b6bc,{roughness:.9}));
 pl(tlen,6.8,0,Math.PI/2,-4.2,-4.8,tl_);pl(tlen,6.8,0,-Math.PI/2,4.2,-4.8,tl_);
 pl(8.4,6.8,0,0,0,-4.8,TUN.zA+.05,M(0x6c6e76));
 // plataformas + faixa amarela
 for(const sx of[-1,1]){const p=BX(2,1.2,tlen-4,M(0xc9c3b2));p.position.set(sx*3.2,-7.6,tl_);TUNG.add(p);const y=BX(.22,.04,tlen-4,MB(0xffc928),{},false);y.position.set(sx*2.28,-6.98,tl_);TUNG.add(y)}
 // colunas
 for(let z=-28;z<=20;z+=8)for(const sx of[-1,1]){const c=BX(.7,6.8,.7,M(0xb4b6ba));c.position.set(sx*2.0,-4.8,z);TUNG.add(c)}
 // trilhos + dormentes
 for(const sx of[-.75,.75]){const r=BX(.14,.18,tlen-3,MT.steel);r.position.set(sx,-8.0,tl_);TUNG.add(r)}
 const D=inst(new THREE.BoxGeometry(2.4,.12,.34),M(0x6b5b4a),40);let k=0;for(let z=TUN.zA+2;z<TUN.zB-1;z+=1.5)put(D,k++,0,-8.12,z,1,1,1);done(D,k);
 // tubulacoes no teto
 for(const [x,y,r,c] of[[-3.2,-1.9,.18,0x4f82c6],[-2.7,-2.1,.12,0xc84f4f],[3.3,-1.9,.2,0x8b8f96]]){const p=CY(r,r,tlen,c,8);p.rotation.x=Math.PI/2;p.position.set(x,y,tl_);TUNG.add(p)}
 // luminarias do teto (emissivas)
 MT.tlight=M(0xffffff,{emissive:0xffffff,emissiveIntensity:0});
 const TL2=[];for(let z=-30;z<=20;z+=7)for(const sx of[-1,1]){const l=BX(.5,.1,2.4,MT.tlight,{},false);l.position.set(sx*2.6,-1.55,z);TUNG.add(l);TL2.push([sx*2.6,-1.7,z])}
 TUNG.userData.lights=TL2;
 // trem de 3 carros
 const trem=G();MT.trem=M(0x3a82ea,{roughness:.5});MT.tremW=M(0x14202e,{emissive:0xffe9a8,emissiveIntensity:0,roughness:.3});
 for(let c=0;c<3;c++){const z=-4.3+c*7.9;const car=RB(3.5,3.3,7.4,MT.trem,.5);car.position.set(0,-6.2,z);trem.add(car);
  const st=RB(3.58,.35,7.45,0xfff4d0,.1);st.position.set(0,-6.7,z);trem.add(st);
  for(let w=0;w<5;w++)for(const sx of[-1,1]){const wn=BX(.06,1.0,.95,MT.tremW,{},false);wn.position.set(sx*1.77,-5.55,z-2.8+w*1.4);trem.add(wn)}
  const fl=RB(3.4,.5,.4,0x30343c,.1);fl.position.set(0,-7.9,z);trem.add(fl);if(c===2){const ws=BX(3.0,1.1,.06,0x0e1824,{},false);ws.position.set(0,-5.2,z+3.72);trem.add(ws);for(const sx of[-1,1]){const hl=SP(.22,0xfff2b0,{emissive:0xfff2b0,emissiveIntensity:1.2},1,false);hl.position.set(sx*1.2,-7.0,z+3.72);trem.add(hl)}}}
 TUNG.add(trem);
 // bombas (extremo norte) e sinal
 MT.pumpL=M(0x22cc55,{emissive:0x22cc55,emissiveIntensity:1});
 for(const sx of[-1,1]){const p=CY(.8,.8,1.8,0x4a78b8,12);p.position.set(sx*3.2,-6.4,-30);TUNG.add(p);const q=CY(.25,.25,3.6,0x8b8f96,8);q.position.set(sx*3.2,-3.6,-30);TUNG.add(q);
  const lamp=SP(.28,MT.pumpL,{},1,false);lamp.position.set(sx*3.2,-5.2,-29.1);TUNG.add(lamp)}
 // sinal "M" na parede do fundo
 const mt=cvs(256,256,(x,w,h)=>{x.fillStyle='#1b63c7';x.beginPath();x.arc(128,128,120,0,TAU);x.fill();x.fillStyle='#fff';x.font='900 150px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('M',128,138)});
 const sg=new THREE.Mesh(new THREE.CircleGeometry(1.6,24),MB(0xffffff,{map:mt}));sg.position.set(0,-3.2,TUN.zA+.25);TUNG.add(sg)}
// agua do tunel
MT.water=new THREE.MeshStandardMaterial({color:0x2f9ae6,roughness:.15,metalness:.1,transparent:true,opacity:.6,depthWrite:false});
const TWATER=add(new THREE.Mesh(new THREE.BoxGeometry(8.4,1,tlen-.4),MT.water),TUNG); TWATER.position.set(0,-8.2,tl_); TWATER.renderOrder=3;
const TSURF=add(new THREE.Mesh(new THREE.PlaneGeometry(8.4,tlen-.4).rotateX(-Math.PI/2),MB(0xcaf0ff,{transparent:true,opacity:.45,depthWrite:false})),TUNG); TSURF.renderOrder=4;
const TRIP=inst(new THREE.BoxGeometry(1,.03,.12),MB(0xffffff,{transparent:true,opacity:.7,depthWrite:false}),90);
const TLEAK=inst(new THREE.CylinderGeometry(.022,.022,1,5),MB(0x8fd0ff,{transparent:true,opacity:.75}),60);
const BUB=inst(new THREE.IcosahedronGeometry(.07,0),MB(0xdff6ff,{transparent:true,opacity:.7}),120);
// patinhos de borracha (as "piscinas")
const DUCKG=mergeG([spg(.5,0,.35,0,0xffd93a,1,.85,1.15,1),spg(.3,0,.9,.38,0xffd93a,1,1,1,1),{g:new THREE.ConeGeometry(.12,.3,5).rotateX(Math.PI/2).translate(0,.88,.78),c:hc(0xff8a1a)},spg(.16,-.5,.5,-.15,0xffe560,.5,1,1.4,0),spg(.16,.5,.5,-.15,0xffe560,.5,1,1.4,0)]);
DUCKG.computeVertexNormals();
const DUCKS=inst(DUCKG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,flatShading:true,emissive:0x8a6a00,emissiveIntensity:.55}),24,{color:true});
// poco da escada na superficie (entrada do metro)
const WELLG=G(); S.add(WELLG);
{const wm=M(0x8d9096,{roughness:.9});const dm=M(0x15171c);
 const wl=(w,h,d,x,y,z)=>{const b=BX(w,h,d,wm);b.position.set(x,y,z);WELLG.add(b)};
 wl(.3,3.6,4.4,-2.55,-1.8,9.6);wl(.3,3.6,4.4,2.55,-1.8,9.6);wl(5.4,3.6,.3,0,-1.8,7.25);wl(5.4,3.6,.3,0,-1.8,11.95);
 const fl=BX(4.8,.2,4.4,dm,{},false);fl.position.set(0,-3.55,9.6);WELLG.add(fl);
 for(let k=0;k<9;k++){const top=-.35*(k+1),st=BX(4.6,top+3.5,.46,M(k%2?0xb9bcc2:0xaeb1b8));st.scale.y=1;st.position.set(0,(top-3.5)/2,11.5-k*.46);WELLG.add(st)}
 // corrimao + cobertura + placa
 MT.rail=M(0x2a9d5a,{roughness:.5,metalness:.2});
 for(const sx of[-1,1]){const r=BX(.14,.14,4.4,MT.rail);r.position.set(sx*2.75,1.0,9.6);WELLG.add(r);for(let z=7.6;z<=11.8;z+=1.4){const p=BX(.14,1,.14,MT.rail);p.position.set(sx*2.75,.5,z);WELLG.add(p)}}
 const rb=BX(5.6,.14,.14,MT.rail);rb.position.set(0,1.0,7.2);WELLG.add(rb);
 for(const [x,z] of[[-2.5,7.6],[2.5,7.6],[-2.5,11.6],[2.5,11.6]]){const p=BX(.18,3.4,.18,MT.rail);p.position.set(x,1.7,z);WELLG.add(p)}
 const roof=RB(5.8,.32,4.9,0x2f6fd6,.12);roof.position.set(0,3.5,9.6);WELLG.add(roof);
 const mt2=cvs(256,256,(x,w,h)=>{x.fillStyle='#1b63c7';x.beginPath();x.arc(128,128,124,0,TAU);x.fill();x.fillStyle='#fff';x.font='900 160px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('M',128,140)});
 const sg=new THREE.Mesh(new THREE.CircleGeometry(1.5,28),MB(0xffffff,{map:mt2,side:THREE.DoubleSide}));sg.position.set(0,5.2,9.6);WELLG.add(sg);WELLG.userData.sign=sg;const pl=BX(.16,2.6,.16,MT.rail);pl.position.set(0,4.0,9.5);WELLG.add(pl)}
const WELLW=add(new THREE.Mesh(new THREE.PlaneGeometry(4.8,4.4).rotateX(-Math.PI/2),M(0x3aa5ee,{roughness:.2,metalness:.1,transparent:true,opacity:.85})),WELLG);WELLW.position.set(0,-3,9.6);

// ------------------------------------------------------------------ predios (3 segmentos + telhado, que envelhecem e desabam em etapas)
const PAL=[0xf2b35e,0x7fb2e5,0xe86a6a,0xf5e6a8,0x8fd18a,0xc9a0e8,0xf2c4a0,0x9ad6d0,0xe9d36b,0x9fb7e8];
// x,z,w,d,h,cor,tipo(0 predio,1 casa,2 loja),nucleo(grosso)
const BDEF=[[0,-1,9,9,26,0x7fb2e5,0,1],[-8.5,2.5,6.5,6,13,0xf2b35e,0],[8,2.5,6,6,17,0xf5e6a8,0],[-8,-9.5,7,7,19,0x9ad6d0,0],[7.5,-9.5,7,7,11,0xe86a6a,0],[0,-13.5,8,6,9,0xc9a0e8,0],
 [21,5,7,7,10,0xf2c4a0,0],[29,4,6,7,15,0x7fb2e5,0],[21,-8,7,8,16,0x8fd18a,0],[29,-9,6,7,12,0xf2b35e,0],[-6,-23,9,7,21,0xf5e6a8,0,1],[6,-24,8,8,14,0x9ad6d0,0],[21,-25,8,7,18,0xc9a0e8,0,1],
 [36,3,6,6,4.6,0xf2b35e,1],[36,-8,6,6,4.6,0x7fb2e5,1],[37,-29,6,6,4.6,0xe9d36b,1],[-36,2,6,6,4.6,0xf2c4a0,1],[-38,-11,6,6,4.6,0x9fb7e8,1],[-9,-31,6,6,4.6,0xf2b35e,1]];
const NB=BDEF.length;
const FRAC=[0,.4,.75,1];
const BL=BDEF.map((d,bi)=>{
  const [x,z,w,h0,h,col,kind,core]=[d[0],d[1],d[2],d[3],d[4],d[5],d[6]||0,d[7]||0]; const dd=h0; // dd = profundidade
  const o={i:bi,x,z,w,d:dd,h,col,kind,core};
  const rr=k=>rn2(bi+1,k);
  o.dir=[Math.cos(rr(1)*TAU),Math.sin(rr(1)*TAU)];
  o.roofTh=.14+.3*rr(2);
  if(kind===0){o.topTh=core?.62+.22*rr(3):.3+.4*rr(3);o.midTh=core?9:o.topTh+.12+.22*rr(4);o.lowTh=.86+.2*rr(5)}
  else{o.topTh=9;o.midTh=9;o.lowTh=.55+.25*rr(5)}
  o.lean=(.04+.1*rr(6))*(rr(7)<.5?-1:1);o.leanDir=rr(8)*TAU;
  o.mat=new THREE.MeshStandardMaterial({color:col,vertexColors:true,roughness:.82,flatShading:false});
  const r1=Math.min(.35,w*.05);
  o.segs=[];
  const nseg=kind===0?3:1;
  for(let s=0;s<nseg;s++){
    const y0=kind===0?FRAC[s]*h:0,y1=kind===0?FRAC[s+1]*h:h,hs=y1-y0;
    const parts=[bxg(w,hs,dd,0,y0+hs/2,0,[1,1,1],r1)];
    if(kind===0){parts.push(bxg(w+.34,.38,dd+.34,0,y1-.19,0,[.82,.82,.82],.1));if(s===0){parts.push(bxg(w+.2,1.1,dd+.2,0,.55,0,[.72,.72,.72],.1))}}
    else if(kind===2){parts.push(bxg(w+.3,.3,dd+.3,0,h-.15,0,[.8,.8,.8],.08));parts.push(bxg(w*.5,.9,.3,0,2.6,dd/2+.1,[1,.45,.35],.08))}
    const g=mergeG(parts);const m=new THREE.Mesh(g,o.mat);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;S.add(m);
    o.segs.push({m,y0,y1,hs})}
  // telhado
  const rp=[];const rc=kind===1?[.78,.3,.26]:[.9,.9,.92];
  if(kind===1){for(const sg of[-1,1]){const sl=new THREE.BoxGeometry(w*.62,.36,dd+1.2);sl.rotateZ(-sg*.62);sl.translate(sg*w*.27,h+w*.24,0);rp.push({g:sl,c:rc})}rp.push(bxg(.9,1.8,.9,w*.2,h+w*.55,-dd*.2,[.55,.55,.58],.1))}
  else{rp.push(bxg(w+.5,.5,dd+.5,0,h+.25,0,[.7,.72,.76],.14));
    if(w>5)rp.push(bxg(w*.28,1.1,dd*.3,-w*.2,h+1.05,dd*.1,[.88,.9,.92],.12));
    if(w>6&&kind===0)rp.push(cyg(.55,.55,1.7,w*.25,h+1.35,-dd*.2,[.75,.5,.4],8));}
  const rg=mergeG(rp);o.roof=new THREE.Mesh(rg,o.mat);o.roof.castShadow=o.roof.receiveShadow=true;o.roof.matrixAutoUpdate=false;S.add(o.roof);
  if(core){o.coreM=BX(w*.36,h*.82,dd*.36,M(0xb9bbbf,{roughness:.95}));o.coreM.position.set(x,h*.41,z);S.add(o.coreM)}
  return o});
// janelas (instancia unica)
const WIN=[]; // {b,s,lm(Matrix4),th,face}
for(const b of BL){
  const faces=[[0,1],[1,0],[-1,0]]; // normais +z,+x,-x
  if(b.kind===0||b.kind===2){const fh=3.1,y0=b.kind===2?3.4:2.2;
    for(const [nx,nz] of faces){const fw=nz?b.w:b.d;const cols=Math.max(1,Math.floor((fw-1.4)/2.5));const rows=Math.max(1,Math.floor((b.h-y0-.8)/fh));
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const u=(c-(cols-1)/2)*(fw-1.4)/Math.max(1,cols-1||1)*(cols>1?1:0);const y=y0+r*fh+.7;
        let s=0;if(b.kind===0){const f=y/b.h;s=f>=.75?2:f>=.4?1:0}
        const lm=new THREE.Matrix4();const pos=nz?[u,y,b.d/2+.05]:[nx*(b.w/2+.05),y,u];lm.compose(new THREE.Vector3(...pos),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),nz?0:nx*Math.PI/2),new THREE.Vector3(1.25,1.55,1));
        WIN.push({b:b.i,s,lm,th:rnd(WIN.length*3+1),rt:rnd(WIN.length*3+2),y})}}}
  else{for(const u of[-1.4,1.4]){const lm=new THREE.Matrix4().compose(new THREE.Vector3(u,2.2,b.d/2+.05),new THREE.Quaternion(),new THREE.Vector3(1.1,1.2,1));WIN.push({b:b.i,s:0,lm,th:rnd(WIN.length*3+1),rt:rnd(WIN.length*3+2),y:2.2})}}
}
const WINM=inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({vertexColors:false}),WIN.length+4,{color:true,receive:false});
WINM.material=new THREE.MeshBasicMaterial({color:0xffffff});
// vegetacao nas fachadas e telhados (blobs)
const VB=[]; // {b,s,lp(Vector3),r0,vt,col,roof}
for(const b of BL){const n=b.kind===1?10:Math.round(18+b.h*1.3);
  for(let k=0;k<n;k++){const face=Math.floor(rn2(b.i+9,k)*4),hh=Math.pow(rn2(b.i+11,k+50),1.7)*b.h*.97;const a=(rn2(b.i+13,k+20)-.5)*.9;
    let px,pz;if(face===0){px=a*b.w;pz=b.d/2}else if(face===1){px=b.w/2;pz=a*b.d}else if(face===2){px=-b.w/2;pz=a*b.d}else{px=a*b.w;pz=-b.d/2}
    let s=0;if(b.kind===0){const f=hh/b.h;s=f>=.75?2:f>=.4?1:0}
    VB.push({b:b.i,s,lp:new THREE.Vector3(px,hh+.3,pz),r0:.55+rn2(b.i+3,k)*.8,vt:clamp(.08+.75*(hh/b.h)*.8+rn2(b.i+5,k)*.3,0,.97),ci:Math.floor(rn2(b.i+7,k)*4),roof:0})}
  const nr=b.kind===1?3:5;for(let k=0;k<nr;k++){const px=(rn2(b.i+21,k)-.5)*b.w*.8,pz=(rn2(b.i+23,k)-.5)*b.d*.8;
    VB.push({b:b.i,s:b.kind===0?2:0,lp:new THREE.Vector3(px,b.h+.5,pz),r0:1.2+rn2(b.i+29,k)*1.3,vt:.4+.55*rn2(b.i+31,k),ci:Math.floor(rn2(b.i+33,k)*4),roof:1})}}
const VBM=inst(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:1}),VB.length+4,{color:true});
const GREENS=[0x3f9a3f,0x58b049,0x2f8a4a,0x6cc24c].map(hex); const DRYS=[0xb8a548,0xc9b15a,0x9a8a3c,0xd0b868].map(hex); const DRY_S=[0xb8a548,0xc9b15a,0x9a8a3c,0xd0b868].map(hex),DRY_A=[0xd9822b,0xc2491d,0xe0a830,0xa8571f].map(hex);
// entulho
const RUB=inst(new THREE.DodecahedronGeometry(1,0),M(0xffffff,{flatShading:true,roughness:1}),NB*14,{color:true});
const RUBP=BL.map(b=>Array.from({length:14},(_,k)=>({a:rn2(b.i+41,k)*TAU,r:b.w*.5+.5+rn2(b.i+43,k)*(b.kind?3:6),s:.5+rn2(b.i+47,k)*1.5*(b.kind?.6:1),ry:rn2(b.i+49,k)*3,c:rn2(b.i+51,k)})));
// poeira de desabamento
const DUST=inst(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xcdbb9c,roughness:1,flatShading:true,transparent:true,opacity:.8}),NB*14,{color:true});
// fios dos blocos que caem: matrizes
const LEANM=new THREE.Matrix4(),FALLM=new THREE.Matrix4(),SEGM=Array.from({length:3},()=>new THREE.Matrix4()),ROOFM=new THREE.Matrix4();
function fallMat(out,b,y0,p,rest){ // out = T(pos)*R*S*T(-pivot)
  const [dx,dz]=b.dir,th=p*1.5,ax=TV.set(dz,0,-dx);
  const pivY=y0*(1-Math.pow(p,1.5))+.4*p, off=p*(b.d*.5+(y0>0?4:1));
  const s=1-.8*rest;
  out.makeTranslation(-0,0,0);
  TMP.makeTranslation(dx*off,pivY,dz*off); TMP2.makeRotationAxis(ax,th); out.copy(TMP).multiply(TMP2); TMP.makeScale(s,s,s); out.multiply(TMP);
  TMP.makeTranslation(0,-y0,0); out.multiply(TMP); return out}
const SEGINFO=BL.map(()=>({p:[0,0,0],rest:[0,0,0],lowK:0,roofP:0,gone:[false,false,false]}));
function updBuildings(C,E){
  const r=C.ruina, dustOn=E.dustOn;
  let wk=0,vk=0,rk=0,dk=0;
  const lightsOn=C.luzes, amb=E.amb;
  const sootB=E.sootB;
  for(const b of BL){
    const info=SEGINFO[b.i];
    const lk=sm((r-.2)/.55)+sm((r-.9)/.1)*.7; LEANM.makeTranslation(b.x,0,b.z);
    TMP.makeRotationFromEuler(new THREE.Euler(Math.sin(b.leanDir)*b.lean*lk,0,Math.cos(b.leanDir)*b.lean*lk)); LEANM.multiply(TMP);
    // grime / neve / fuligem
    const grime=clamp(r*.5+Math.min(1,C.ano/60)*.18+(C.vegetacao>.5?(C.vegetacao-.5)*.2:0)); TMPC.set(b.col).lerp(hex(0x6f7d66),grime*.8).lerp(hex(0xffffff),C.neve*(b.kind?.5:.6)); 
    if(sootB.has(b.i))TMPC.multiplyScalar(1-clamp(C.fogo*1.6,0,.6)); b.mat.color.copy(TMPC);
    if(b.kind===0){
      const pt=sm((r-b.topTh)/.1),pm=sm((r-b.midTh)/.1);
      info.p[2]=pt;info.p[1]=pm;
      info.rest[2]=sm((r-b.topTh-.2)/.25);info.rest[1]=sm((r-b.midTh-.2)/.25);
      const lowK=sm((r-b.lowTh)/.12);info.lowK=lowK;
      // segmento 0
      SEGM[0].copy(LEANM); if(lowK>0){TMP.makeScale(1,1-.55*lowK*(b.core?.3:1),1);SEGM[0].multiply(TMP)}
      b.segs[0].m.matrix.copy(SEGM[0]);b.segs[0].m.matrixWorldNeedsUpdate=true;
      for(const s of[1,2]){const pp=info.p[s];const sg=b.segs[s];
        if(pp<=0){SEGM[s].copy(LEANM)}else{fallMat(FALLM,b,sg.y0,pp,info.rest[s]);SEGM[s].copy(LEANM).multiply(FALLM)}
        sg.m.matrix.copy(SEGM[s]);sg.m.matrixWorldNeedsUpdate=true;sg.m.visible=info.rest[s]<.97}
      b.segs[0].m.visible=true;
      // telhado: acompanha o segmento do topo + cai antes
      const rp=sm((r-b.roofTh)/.1); info.roofP=rp;
      ROOFM.copy(SEGM[2]); if(rp>0&&pp0(info.p[2])){ // ainda no topo: inclina e desliza
        const ang=rp*.5;TMP.makeTranslation(b.dir[0]*rp*b.w*.35,-rp*.35,b.dir[1]*rp*b.w*.35);TMP2.makeRotationAxis(TV.set(b.dir[1],0,-b.dir[0]),ang);
        TMP.multiply(TMP2);ROOFM.multiply(TMP)}
      b.roof.matrix.copy(ROOFM);b.roof.matrixWorldNeedsUpdate=true;b.roof.visible=info.rest[2]<.97&&!(rp>=1&&r>b.roofTh+.5&&info.p[2]<=0&&false);
    }else{
      const lowK=sm((r-b.lowTh)/.14);info.lowK=lowK; SEGM[0].copy(LEANM);TMP.makeScale(1,1-.62*lowK,1);SEGM[0].multiply(TMP);
      b.segs[0].m.matrix.copy(SEGM[0]);b.segs[0].m.matrixWorldNeedsUpdate=true;
      const rp=sm((r-b.roofTh)/.12);info.roofP=rp;ROOFM.copy(LEANM);
      if(rp>0){const ang=rp*.9;TMP.makeTranslation(b.dir[0]*rp*b.w*.5,-rp*b.h*.55,b.dir[1]*rp*b.d*.5);TMP2.makeRotationAxis(TV.set(b.dir[1],0,-b.dir[0]),ang);TMP.multiply(TMP2);ROOFM.multiply(TMP)}
      b.roof.matrix.copy(ROOFM);b.roof.matrixWorldNeedsUpdate=true;
      info.p[2]=0;info.p[1]=0;info.rest[1]=info.rest[2]=0;
    }
    if(b.coreM){b.coreM.rotation.set(Math.sin(b.leanDir)*b.lean*lk,0,Math.cos(b.leanDir)*b.lean*lk);b.coreM.position.set(b.x,b.h*.41*(1-.12*sm((r-.9)/.1)),b.z)}
    // janelas
  }
  // janelas e vegetacao em uma passada
  const cull=E.hide;
  for(const w of WIN){const b=BL[w.b],info=SEGINFO[w.b];
    let M0;if(b.kind===0){if(w.s===0){M0=SEGM[0];}else{ if(info.rest[w.s]>.9)continue;}}
    // recomputa matriz do segmento sem armazenar (barato): reutiliza matrizes do mesh
    const sm_=b.kind===0?b.segs[w.s].m.matrix:b.segs[0].m.matrix;
    if(b.kind===0&&w.s===0&&info.lowK>0&&w.y>b.segs[0].y1*(1-.55*info.lowK))continue;
    if(b.kind!==0&&info.lowK>0&&w.y>b.h*(1-.62*info.lowK))continue;
    TMP.multiplyMatrices(sm_,w.lm); WINM.setMatrixAt(wk,TMP);
    let lit=lightsOn*(C.noite>.3||E.dusk?.78:.5)>w.th; let c;
    const broken=r>.35&&w.rt<(r-.3)*1.1;
    if(broken)c=TMPC.setRGB(.08,.09,.12).multiplyScalar(amb); else if(lit)c=TMPC.set(0xffe08a); else c=TMPC.set(w.rt<.3?0x5c6f8e:0x44546e).multiplyScalar(.45+.55*amb);
    if(C.vegetacao>.6&&w.th>.6&&!lit)c.lerp(hex(0x3f6b3a),(C.vegetacao-.6)*.8);
    putc(WINM,wk,c);wk++}
  done(WINM,wk);
  const vg=C.vegetacao;
  for(const v of VB){if(vg<=v.vt)continue;const b=BL[v.b],info=SEGINFO[v.b];const k=sm((vg-v.vt)/.3);if(k<.02)continue;
    let mm;if(b.kind===0){if(info.rest[v.s]>.9)continue;mm=b.segs[v.s].m.matrix}else mm=b.segs[0].m.matrix;
    if(b.kind===0&&v.s===0&&info.lowK>0&&v.lp.y>b.segs[0].y1*(1-.55*info.lowK))continue;if(b.kind!==0&&info.lowK>0&&v.lp.y>b.h*.6)continue;
    if(v.roof){ if(b.kind===0&&info.p[2]>.2)continue; }
    TV2.copy(v.lp).applyMatrix4(mm); if(!vis(TV2.x,TV2.y,TV2.z,3))continue;
    const s=v.r0*(.35+.65*k)*(1+.5*(vg>.8?(vg-.8):0)); put(VBM,vk,TV2.x,TV2.y,TV2.z,s,s*.8,s,rn2(v.b,vk)*3);
    TMPC.copy(GREENS[v.ci]).lerp(DRYS[v.ci],C.dry*.9).lerp(hex(0xffffff),C.neve*.55); putc(VBM,vk,TMPC);vk++}
  done(VBM,vk);
  // entulho
  for(const b of BL){const info=SEGINFO[b.i];let lvl=b.kind?sm((r-b.lowTh+.1)/.2)*.7:Math.max(sm((r-b.topTh)/.15)*.6,sm((r-b.midTh)/.15));if(b.kind===0&&b.core)lvl=sm((r-b.topTh)/.15)*.9;
    if(lvl<=.02)continue;const pcs=RUBP[b.i];for(let k=0;k<pcs.length;k++){if(k/pcs.length>lvl)continue;const q=pcs[k];const s=q.s*Math.min(1,(lvl-k/pcs.length)*3+.3)*(b.kind?.7:1);
      const x=b.x+Math.cos(q.a)*q.r,z=b.z+Math.sin(q.a)*q.r;if(!vis(x,s,z,s*2))continue;put(RUB,rk,x,s*.5,z,s*1.2,s*.8,s,q.ry,q.c*.6,q.c);
      TMPC.set(q.c<.55?0x9a9ca2:q.c<.8?0x7d7f86:b.col).lerp(hex(0x6f8a5c),clamp((vg-.6)*1.5)*.6).lerp(hex(0xffffff),C.neve*.5);putc(RUB,rk,TMPC);rk++}}
  done(RUB,rk);
  // poeira
  if(dustOn>.01){for(const b of BL){for(const [th,ni] of[[b.topTh,0],[b.midTh,1]]){if(th>2)continue;const a=(r-(th+.06))/.07;if(a<0||a>1)continue;
      for(let k=0;k<7;k++){const ang=rn2(b.i+61+ni,k)*TAU,rr=(.3+rn2(b.i+63+ni,k))*b.w*.7*(.5+a);const s=(1.4+2.2*a)*(.7+rn2(b.i+65,k)*.8)*(1-a*a*.7);
        const x=b.x+Math.cos(ang)*rr,z=b.z+Math.sin(ang)*rr,y=.8+a*(3+rn2(b.i+67,k)*4);if(!vis(x,y,z,s))continue;put(DUST,dk,x,y,z,s,s*.85,s);putc(DUST,dk,TMPC.set(0xcdbb9c).lerp(hex(0x8a8070),a*.5));dk++}}}}
  done(DUST,dk);
}
function pp0(p){return p<=0}
// manchas de ferrugem (armacao) e rachaduras nas fachadas
const FAD=[];for(const b of BL){if(b.kind)continue;for(let k=0;k<16;k++){const face=k%3;const len=2.2+rn2(b.i+71,k)*3,y=2.5+rn2(b.i+73,k)*(b.h-6),a=(rn2(b.i+75,k)-.5)*.8;const crack=k%2===1;
  let pos,ry;if(face===0){pos=new THREE.Vector3(a*b.w,y,b.d/2+.07);ry=0}else if(face===1){pos=new THREE.Vector3(b.w/2+.07,y,a*b.d);ry=Math.PI/2}else{pos=new THREE.Vector3(-b.w/2-.07,y,a*b.d);ry=-Math.PI/2}
  const s=b.kind===0?(y/b.h>=.75?2:y/b.h>=.4?1:0):0;FAD.push({b:b.i,s,pos,ry,len,crack,th:rn2(b.i+77,k)*.8,rz:(crack?(rn2(b.i+79,k)-.5)*1.4:0)})}}
const FADM=inst(new THREE.BoxGeometry(1,1,1),MB(0xffffff),FAD.length*2,{color:true});
function updFacade(C){let k=0;const fe=C.ferrugem,ra=C.rachaduras;
  for(const f of FAD){const lvl=f.crack?ra:fe;if(lvl<=f.th)continue;const b=BL[f.b],info=SEGINFO[f.b];if(info.rest[f.s]>.9)continue;const g=sm((lvl-f.th)/.25);
    const mm=b.segs[f.s].m.matrix;TV2.copy(f.pos).applyMatrix4(mm);if(!vis(TV2.x,TV2.y,TV2.z,3))continue;
    TMP.copy(mm);DUM.position.copy(TV2);DUM.quaternion.setFromRotationMatrix(TMP);TQ.setFromAxisAngle(TV.set(0,1,0),f.ry);DUM.quaternion.multiply(TQ);TQ.setFromAxisAngle(TV.set(0,0,1),f.rz);DUM.quaternion.multiply(TQ);
    DUM.scale.set(f.crack?.22+.18*ra:.45+.3*fe,f.len*g,.08);DUM.updateMatrix();FADM.setMatrixAt(k,DUM.matrix);putc(FADM,k,f.crack?TMPC.set(0x16181c):TMPC.set(0xb0501f));k++}
  DUM.quaternion.identity();done(FADM,k)}

// ------------------------------------------------------------------ ponte de aco sobre o rio (x -31..-13, avenida)
MT.truss=M(0x6f93b8,{roughness:.55,metalness:.3}); MT.deck=M(0x4a4e57,{roughness:.9}); MT.pier=M(0xb4b2a6,{roughness:.95});
const bxr=(w,h,d,x,y,z,rz,c=[1,1,1])=>{const g=new THREE.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);g.translate(x,y,z);return {g,c}};
const BRG=[];
for(const sd of[0,1]){ // metade local: ponto de apoio em x=0 (margem), vao para +x
  const L=9.2,Wd=8.4,parts=[bxr(L,.55,Wd,L/2,0,0,0,[.62,.62,.65])];
  const tr=[];for(const sz of[-1,1]){const z=sz*(Wd/2-.1);tr.push(bxr(L,.2,.2,L/2,2.9,z,0),bxr(L,.2,.2,L/2,.35,z,0));
    for(let k=0;k<=6;k++){tr.push(bxr(.14,2.6,.14,k*L/6,1.6,z,0));if(k<6)tr.push(bxr(.12,3.1,.12,(k+.5)*L/6,1.6,z,k%2?.6:-.6))}}
  const mg=new THREE.Group();const dm=new THREE.Mesh(mergeG(parts),MT.deck);dm.castShadow=dm.receiveShadow=true;
  const tm=new THREE.Mesh(mergeG(tr),MT.truss);tm.castShadow=true;
  const asf=new THREE.Mesh(new THREE.BoxGeometry(L,.04,Wd-.8).translate(L/2,.3,0),M(0x2f3238));asf.receiveShadow=true;
  mg.add(dm,tm,asf);mg.userData.truss=tm;S.add(mg);BRG.push(mg)}
for(const x of[-28.4,-15.6]){const p=BX(3.2,3.6,9.4,MT.pier);p.position.set(x,-1.35,16);S.add(p);const c=BX(3.4,.4,9.6,MT.pier);c.position.set(x,.2,16);S.add(c)}
function updBridge(C){
  const r=C.ruina,k0=sm((r-.58)/.12),k1=sm((r-.68)/.1),rest=sm((r-.8)/.12);
  const a=BRG[0],b=BRG[1];
  a.position.set(-31,.45,16);a.rotation.set(0,0,-(k0*.42+rest*.2));a.position.y-=rest*.9*k0;
  b.position.set(-13,.45,16);b.rotation.set(0,Math.PI,(k1*.42+rest*.2));b.position.y-=rest*.9*k1;
  const ts=1-sm((r-.9)/.07);for(const g of BRG)g.userData.truss.scale.set(1,ts,1);
  MT.truss.color.set(0x6f93b8).lerp(hex(0xa0562d),C.ferrugem);
}
// ------------------------------------------------------------------ roda-gigante
const WH={x:30,y:8.2,z:-17,R:6.5};
const WHG=G();S.add(WHG);WHG.position.set(WH.x,0,WH.z);
MT.wheel=M(0xe05a5a,{roughness:.6,metalness:.2});
{const wp=[];const rim=new THREE.TorusGeometry(WH.R,.2,6,36);const r1=rim.clone().translate(0,0,.7),r2=rim.clone().translate(0,0,-.7);wp.push({g:r1,c:[1,1,1]},{g:r2,c:[1,1,1]});
 for(let k=0;k<12;k++){const a=k/12*TAU;for(const zz of[.7,-.7]){const sp=new THREE.BoxGeometry(WH.R,.1,.1);sp.translate(WH.R/2,0,0);sp.rotateZ(a);sp.translate(0,0,zz);wp.push({g:sp,c:[.95,.95,.95]})}}
 wp.push({g:new THREE.CylinderGeometry(.6,.6,2.2,10).rotateX(Math.PI/2),c:[.8,.8,.82]});
 const m=new THREE.Mesh(mergeG(wp),new THREE.MeshStandardMaterial({vertexColors:true,color:0xe05a5a,roughness:.55,metalness:.2}));m.position.set(0,WH.y,0);m.castShadow=true;WHG.add(m);WHG.userData.rim=m;
 for(const sz of[-1,1]){for(const sx of[-1,1]){const l=BX(.35,WH.y+.6,.35,0x9aa0a8);l.position.set(sx*2.6,WH.y/2,sz*1.2);l.rotation.z=-sx*.33;WHG.add(l)}}}
const GOND=inst(new RoundedBoxGeometry(1.5,1.3,1.6,2,.2),M(0xffffff,{roughness:.6}),12,{color:true,shadow:true});
const GCOL=[0xffd23c,0x46b3ff,0xff6b6b,0x7ed957].map(hex);
function updWheel(C,t,E){
  const r=C.ruina; const spin=r<.3?t*.07:.0+(.3*(t*0)); // gira ate enferrujar (depois trava, angulo fixo)
  const ang=r<.3?t*.07:.3*3000*.07*0+ (4.1);
  const tilt=sm((r-.7)/.22)*.35;
  WHG.rotation.set(tilt,0,0);WHG.userData.rim.rotation.z=ang;
  MT.wheel.color.set(0xe05a5a).lerp(hex(0x8a5a3a),C.ferrugem*.8+r*.4);
  let k=0;WHG.updateMatrixWorld(true);
  for(let g=0;g<12;g++){const th=ang+g/12*TAU; const drop=sm((r-.45-rnd(g+5)*.35)/.12); if(drop>=1)continue;
    TV.set(Math.cos(th)*WH.R,WH.y+Math.sin(th)*WH.R-.95,0).applyMatrix4(WHG.matrixWorld); TV.y-=drop*(WH.y+Math.sin(th)*WH.R-.3);
    if(!vis(TV.x,TV.y,TV.z,3))continue;put(GOND,k,TV.x,TV.y,TV.z,1,1,1,drop*2,0,drop*.8);
    TMPC.copy(GCOL[g%4]).lerp(hex(0x8a5a3a),C.ferrugem*.7);putc(GOND,k,TMPC);k++}
  done(GOND,k)}
// ------------------------------------------------------------------ torre de radio/antena
const MAST={x:-14.5,z:-14};MT.mast=M(0xe8e8ea,{roughness:.6,metalness:.2});MT.mastR=M(0xe04040,{roughness:.6,metalness:.2});
const MASTL=G(),MASTU=G();S.add(MASTL);MASTL.add(MASTU);MASTL.position.set(MAST.x,0,MAST.z);MASTU.position.set(0,19,0);
{const mk=(y0,y1,r0,r1,grp,off)=>{const sec=y1-y0;for(let k=0;k<3;k++){const a=k/3*TAU;const l=CY(.1,.1,Math.hypot(sec,r0-r1)+.1,(Math.floor(y0/4)%2)?MT.mastR:MT.mast,5);const mx=(r0+r1)/2*Math.cos(a),mz=(r0+r1)/2*Math.sin(a);l.position.set(mx,(y0+y1)/2-off,mz);l.lookAt(mx+(r1-r0)/2*Math.cos(a)*0,0,0);
     const dx=(r1-r0)*Math.cos(a),dz=(r1-r0)*Math.sin(a);l.rotation.set(0,0,0);l.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,sec,dz).normalize());grp.add(l)}
    for(const f of[0,.5,1]){const rr=lerp(r0,r1,f);const ring=new THREE.Mesh(new THREE.TorusGeometry(rr,.06,4,3),MT.mast);ring.rotation.x=Math.PI/2;ring.rotation.z=Math.PI/6;ring.position.y=y0+sec*f-off;grp.add(ring)}};
  for(let y=0;y<19;y+=4.75)mk(y,y+4.75,2.6*(1-y/40),2.6*(1-(y+4.75)/40),MASTL,0);
  for(let y=19;y<35;y+=4)mk(y,y+4,2.6*(1-y/40),2.6*(1-(y+4)/40),MASTU,19);
  const top=SP(.45,M(0xff2020,{emissive:0xff2020,emissiveIntensity:0}),{},1,false);top.position.set(0,17,0);MASTU.add(top);MASTU.userData.beacon=top;
  for(const [y,w] of[[8,3],[11,2.2]]){const d=RB(w,.15,.15,MT.mast,.04);d.position.set(.4,y,0);MASTU.add(d)}
  const dish=SP(.9,0xf2f2f2,{},1,false);dish.scale.set(1,.35,1);dish.rotation.x=1.2;dish.position.set(1.1,9,0);MASTU.add(dish)}
function updMast(C,t){const r=C.ruina,lean=sm((r-.5)/.3)*.14+sm((r-.9)/.1)*.1,fall=sm((r-.72)/.14);
  MASTL.rotation.set(lean*.4,0,lean);MASTU.rotation.set(0,0,0);MASTU.position.set(0,19,0);
  MASTU.rotation.set(fall*1.35,0,0);MASTU.position.y=19-fall*17.2;MASTU.position.z=fall*8;
  MASTU.visible=sm((r-.95)/.04)<.9;
  const rs=C.ferrugem;MT.mast.color.set(0xe8e8ea).lerp(hex(0xa8663a),rs);MT.mastR.color.set(0xe04040).lerp(hex(0x7a3a22),rs);
  MASTU.userData.beacon.material.emissiveIntensity=(C.luzes>.1&&(Math.floor(t*1.4)%2===0))?2:0}
// ------------------------------------------------------------------ estatua de bronze
const STAT=G();S.add(STAT);STAT.position.set(-9.5,0,10);
MT.bronze=M(0x9a6b32,{roughness:.4,metalness:.55});MT.stone=M(0xc8c4b8,{roughness:.95});
for(const [x,z,w,h,d,ry] of[[-6.1,9,2.2,1.1,1.6,.3],[-12.9,11.2,1.8,.8,1.4,-.4],[-7.7,11.5,1.4,.7,1.2,.9]]){const b=RB(w,h,d,MT.stone,.15);b.position.set(x,h/2,z);b.rotation.y=ry;S.add(b)}
{const pl=RB(3.2,1.6,3.2,MT.stone,.2);pl.position.y=.8;STAT.add(pl);const pl2=RB(2.4,.7,2.4,MT.stone,.15);pl2.position.y=1.95;STAT.add(pl2);
 const B=(o,x,y,z)=>{o.position.set(x,y,z);STAT.add(o);return o};
 B(CY(.45,.55,1.6,MT.bronze,8),0,3.1,0);B(SP(.5,MT.bronze,{},2),0,4.35,0);B(CY(.38,.5,1.6,MT.bronze,8),0,3.3,0);
 const arm=CY(.16,.2,1.5,MT.bronze,6);arm.position.set(.6,4.5,0);arm.rotation.z=-.5;STAT.add(arm);B(SP(.28,MT.bronze,{},1),1.0,5.25,0);
 const cape=RB(1.2,1.9,.12,MT.bronze,.05);cape.position.set(0,3.4,-.55);cape.rotation.x=.12;STAT.add(cape);
 STAT.scale.setScalar(1.5)}
// garrafas de vidro semienterradas ao lado
const GLASS=inst(new THREE.CylinderGeometry(.22,.26,1,7),new THREE.MeshStandardMaterial({color:0x9fe0d0,transparent:true,opacity:.62,roughness:.1,metalness:.1}),10);
// ------------------------------------------------------------------ usina nuclear + barragem
const PL=G();S.add(PL);const PLK=.45,PLO=[38.5,0,-16.5];PL.scale.setScalar(PLK);PL.position.set(PLO[0],0,PLO[2]);
MT.reactor=M(0xdfe3e8,{roughness:.6});MT.glowR=M(0x66ccff,{emissive:0x66ccff,emissiveIntensity:0,transparent:true,opacity:.95});MT.plWin=M(0xffe9a8,{emissive:0xffe9a8,emissiveIntensity:0});
{const pad=BX(64,.3,54,M(0xb5b8be),{},false);pad.position.set(70,.15,-34);pad.receiveShadow=true;PL.add(pad);
 const rc=CY(5.6,5.6,11,MT.reactor,24);rc.position.set(70,5.5,-30);PL.add(rc);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(5.6,24,10,0,TAU,0,Math.PI/2),MT.reactor);dome.position.set(70,11,-30);dome.castShadow=true;PL.add(dome);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(5.7,.28,8,32),MT.glowR);ring.rotation.x=Math.PI/2;ring.position.set(70,7.6,-30);PL.add(ring);
 const hall=RB(28,9,11,0xaab4c4,.4);hall.position.set(48,4.5,-30);PL.add(hall);
 const strip=BX(27,1,.2,MT.plWin,{},false);strip.position.set(48,6,-24.4);PL.add(strip);const strip2=BX(.2,1,10,MT.plWin,{},false);strip2.position.set(74,6,-24);strip2.visible=false;PL.add(strip2);
 const ctl=RB(9,6,8,0xe8c9a0,.3);ctl.position.set(90,3,-34);PL.add(ctl);const cs=BX(8,.9,.2,MT.plWin,{},false);cs.position.set(90,3.6,-29.9);PL.add(cs);
 for(const [x,z] of[[54,-50],[84,-46]]){const pts=[];for(let k=0;k<=24;k++){const y=k;const r=y<14?6+3.8*Math.pow(1-y/14,2):6+1.3*Math.pow((y-14)/10,2);pts.push(new THREE.Vector2(r,y))}
  const tw=new THREE.Mesh(new THREE.LatheGeometry(pts,28),M(0xd9d6cf,{roughness:.85,side:THREE.DoubleSide}));tw.position.set(x,0,z);tw.castShadow=tw.receiveShadow=true;PL.add(tw);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(7.3,.3,6,28),M(0x9a9892));rim.rotation.x=Math.PI/2;rim.position.set(x,24,z);PL.add(rim);PL.userData.tw=PL.userData.tw||[];PL.userData.tw.push([x,24,z])}
 // pilones de transmissao
 for(const [x,z] of[[44,-14],[30,-6],[14,-30]]){const p=G();p.position.set(x,0,z);p.add(at(CY(.25,.45,15,MT.steel,6),0,7.5,0));for(const y of[12,9]){p.add(at(BX(8,.28,.28,MT.steel),0,y,0));}p.add(at(BX(.28,.28,6,MT.steel),0,14.4,0));PL.add(p)}
 // grade e placa de radiacao
 const tf=cvs(256,256,(x,w,h)=>{x.fillStyle='#ffd21a';x.fillRect(0,0,w,h);x.strokeStyle='#111';x.lineWidth=14;x.strokeRect(10,10,236,236);x.fillStyle='#111';x.translate(128,128);for(let k=0;k<3;k++){x.rotate(TAU/3);x.beginPath();x.moveTo(0,0);x.arc(0,0,86,-Math.PI/2-.5,-Math.PI/2+.5);x.closePath();x.fill()}x.beginPath();x.arc(0,0,16,0,TAU);x.fill()});
 MT.trefoil=MB(0xffffff,{map:tf});
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),MT.trefoil);sg.position.set(77,3.6,-22);sg.rotation.y=.5;PL.add(sg);const sp=BX(.16,3.5,.16,MT.steel);sp.position.set(77,1.75,-22);PL.add(sp);
 // barris
 MT.barrel=M(0xe0b82c,{roughness:.6,emissive:0x44ff66,emissiveIntensity:0});PL.userData.barrels=[];
 for(let k=0;k<9;k++){const b=CY(.5,.5,1.2,MT.barrel,10);b.position.set(66+(k%3)*1.2+(Math.floor(k/3)%2)*.4,.6,-22+Math.floor(k/3)*1.2);PL.add(b);const bd=new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.35,10),MT.trefoil);bd.position.copy(b.position);PL.add(bd)}}
// barragem + lago
MT.dam=M(0xb8b6ae,{roughness:.95});
{const wall=BX(48,13,5,MT.dam);wall.position.set(70,6.5,-75);PL.add(wall);
 for(let k=0;k<7;k++){const bt=BX(1.6,11,2.4,MT.dam);bt.position.set(50+k*6.7,5.5,-72);PL.add(bt)}
 const top=BX(50,.6,6,M(0x8a8c90));top.position.set(70,13.2,-75);PL.add(top);
 for(let k=0;k<4;k++){const g=BX(3.6,2.4,.6,M(0x3b3e46));g.position.set(58+k*8,11.4,-72.4);PL.add(g)}
 const hill=(x,w)=>{const h=BX(w,14,60,M(0x5e9a52,{flatShading:true}));h.position.set(x,7,-105);PL.add(h)};hill(34,30);hill(106,30);
 const back=BX(80,13,60,M(0x5e9a52));back.position.set(70,6.5,-120+8);back.visible=false;
 const lake=new THREE.Mesh(new THREE.PlaneGeometry(52,56).rotateX(-Math.PI/2),M(0x3f9ad8,{roughness:.2,metalness:.1}));lake.position.set(70,12.6,-105);PL.add(lake);
 const bank=BX(52,13,2,M(0x5e9a52));bank.position.set(70,6.5,-135);PL.add(bank);
 MT.fall=MB(0xe6f6ff,{transparent:true,opacity:.7});PL.userData.fall=[];
 for(let k=0;k<4;k++){const f=new THREE.Mesh(new THREE.BoxGeometry(2.2,9,.3),MT.fall);f.position.set(58+k*8,6.6,-72.2);PL.add(f);PL.userData.fall.push(f)}}
const SPLASH=inst(new THREE.IcosahedronGeometry(.28,0),MB(0xffffff),48);
function updPlant(C,t,E){
  const rv=C.reator; MT.glowR.emissiveIntensity=rv*2.4; MT.plWin.emissiveIntensity=rv*1.6+ (C.luzes>.2?.2:0);
  MT.glowR.color.set(0x66ccff);MT.plWin.color.set(0x222a33).lerp(hex(0xffe9a8),rv);
  const tint=clamp(C.ano/400); MT.dam.color.set(0xb8b6ae).lerp(hex(0x7f9a70),C.vegetacao*.55); MT.reactor.color.set(0xdfe3e8).lerp(hex(0x93a98a),tint*C.vegetacao*.6).lerp(hex(0xffffff),C.neve*.5);
  MT.barrel.emissiveIntensity=(C.radioatividade>0?.7+.5*Math.sin(t*3):0);
  for(const f of PL.userData.fall){f.scale.set(1,1,1+.4*Math.sin(t*9+f.position.x));f.material.opacity=.5+.2*Math.sin(t*7)}
  // cachoeira de pontos
  let k=0;for(let i=0;i<48;i++){const lane=i%4,ph=((t*1.7+i*.137)%1);const x=58+lane*8+(rnd(i)-.5)*1.6;put(SPLASH,k++,x*PLK+PLO[0],(12-ph*11.6)*PLK,-72*PLK+PLO[2],(.5-.2*ph)*PLK*1.6,.5*PLK*1.6,.5*PLK*1.6)}done(SPLASH,k);
}
// ------------------------------------------------------------------ monte "Rushmore" (monumento de pedra)
const RUSH=G();S.add(RUSH);RUSH.position.set(-90,0,-40);RUSH.rotation.y=Math.atan2(30,50);RUSH.scale.setScalar(.6);RUSH.position.y=7;
MT.rock=M(0xa59a8c,{roughness:1,flatShading:true});MT.rock2=M(0xb7ab9b,{roughness:1,flatShading:true});
{const mt=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),MT.rock);mt.scale.set(40,34,30);mt.position.set(0,6,-16);mt.castShadow=mt.receiveShadow=true;RUSH.add(mt);
 const face=RB(60,38,30,MT.rock,2);face.position.set(0,19,-15);RUSH.add(face);
 for(const [x,y,z,s] of[[-30,4,-6,8],[34,3,-8,9],[0,2,6,6],[-18,2,4,5],[20,2,3,6]]){const r=SP(s,MT.rock2,{},1);r.position.set(x,y,z);r.scale.y=.7;RUSH.add(r)}
 const faceM=M(0xc6b9a6,{roughness:.95,flatShading:true});
 for(let k=0;k<4;k++){const hx=-19+k*12.7,hy=29;const hd=G();hd.position.set(hx,hy,.6);
  const sk=new THREE.Mesh(new THREE.IcosahedronGeometry(5.3,2),faceM);sk.scale.set(1,1.22,.88);sk.castShadow=true;hd.add(sk);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.95,3,5),faceM);nose.rotation.x=Math.PI/2+.25;nose.position.set(0,-.5,4.7);hd.add(nose);
  for(const sx of[-1,1]){const br=BX(2.4,.8,1.1,0xaa9e8c);br.position.set(sx*1.9,1.7,4.4);hd.add(br);const ey=SP(.45,0x5b5247,{},0,false);ey.position.set(sx*1.9,.9,4.7);hd.add(ey)}
  const mouth=BX(3.2,.38,.7,0x6a5f52);mouth.position.set(0,-2.7,4.45);hd.add(mouth);
  if(k===2){for(const sx of[-1,1]){const gl=new THREE.Mesh(new THREE.TorusGeometry(.95,.12,5,12),M(0x4a4338));gl.position.set(sx*1.9,.9,4.9);hd.add(gl)}}
  if(k===3){const hat=CY(3.4,4.6,2.6,0x8c8070,10);hat.position.set(0,5,.3);hd.add(hat)}
  if(k===1){const st=BX(2.6,.45,.7,0x6a5f52);st.position.set(0,-1.8,4.5);hd.add(st)}
  RUSH.add(hd)}}
// pinheiros ao redor do Rushmore (estaticos)
{const PN=inst(new THREE.ConeGeometry(1,1,7),M(0x2f7a45,{flatShading:true}),90,{color:true,shadow:true});let k=0;for(let i=0;i<90;i++){const a=rnd(i*3+1)*TAU,rr=18+rnd(i*3+2)*70;const lx=Math.cos(a)*rr*1.2,lz=Math.sin(a)*rr*.5+8;if(Math.abs(lx)<45&&lz<-4)continue;
  const wx=-90+lx*.6*Math.cos(RUSH.rotation.y)+lz*.6*Math.sin(RUSH.rotation.y),wz=-40-lx*.6*Math.sin(RUSH.rotation.y)+lz*.6*Math.cos(RUSH.rotation.y);const s=2+rnd(i+4)*2.4;put(PN,k,wx,s*1.6,wz,s*.9,s*3.2,s*.9);putc(PN,k,TMPC.set(i%3?0x2f7a45:0x3b8f4f).multiplyScalar(.85+rnd(i)*.3));k++}done(PN,k)}

// ------------------------------------------------------------------ amostragem de pavimento (ruas/calcadas/praca)
const PAVE=[[-45,-31,12,20,.1,1.2],[-13,45,12,20,.1,5],[3.6,45,8,12,.16,2.4],[-13,-3.6,8,12,.16,.9],[-13,45,20,23,.16,2.4],[-9,9,2,7,.14,1.8],[11,15,-40,8,.1,2.2],[-45,-31,8,12,.16,.4]];
const PAVEW=PAVE.reduce((a,r)=>a+r[5],0);
function pavePt(i,j=0){let q=rn2(i,j+101)*PAVEW,rc=PAVE[0];for(const r of PAVE){if(q<r[5]){rc=r;break}q-=r[5]}
  return [lerp(rc[0],rc[1],rn2(i,j+103)),lerp(rc[2],rc[3],rn2(i,j+107)),rc[4]]}
const inBld=(x,z,m=1.2)=>{for(const b of BL){if(Math.abs(x-b.x)<b.w/2+m&&Math.abs(z-b.z)<b.d/2+m)return b.i}return -1};
const inRiver=(x,m=1)=>x>RIV[0]-m&&x<RIV[1]+m;
const nearWell=(x,z,m=.5)=>x>WELL[0]-m&&x<WELL[1]+m&&z>WELL[2]-m&&z<WELL[3]+m;
// ------------------------------------------------------------------ arvores
const TR_N=380, TRD=[];
for(let i=0;i<TR_N;i++){let x,z,bi=-1,tries=0;
  if(i>=300){const b=BL[Math.floor(rn2(i,1)*13)];bi=b.i;x=b.x+(rn2(i,2)-.5)*b.w*.8;z=b.z+(rn2(i,3)-.5)*b.d*.8;
    TRD.push({x,z,thr:.6+rn2(i,4)*.3,bi,H:5+rn2(i,5)*4,ci:Math.floor(rn2(i,6)*4)});continue}
  do{const q=rn2(i,tries*5+7);x=(rn2(i,tries*5+8)-.5)*100+3;z=(rn2(i,tries*5+9)-.5)*82-8;tries++;
    if(inBld(x,z,1.6)<0&&!inRiver(x,2)&&!nearWell(x,z,2.5)&&!(x>10.5&&x<15.5&&z<12)&&!(Math.abs(x-14)<3&&Math.abs(z-21.5)<3)&&!(Math.hypot(x-WH.x,z-WH.z)<9)&&z<24&&!(x>-36&&x<-8&&z>6&&z<24)&&!(Math.hypot(x-MAST.x,z-MAST.z)<3)&&!(z>12&&z<20&&rn2(i,3)<.55)&&!(x<-45&&z>0))break}while(tries<30);
  TRD.push({x,z,thr:Math.pow(rn2(i,10),1.35)*.92,bi,H:3.6+rn2(i,11)*6.5,ci:Math.floor(rn2(i,12)*4)})}
const TRK=inst(new THREE.CylinderGeometry(.16,.3,1,6),M(0x6b4b32,{flatShading:true}),TR_N+360);
const CRW=inst(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:1}),(TR_N+360)*2,{color:true});
// floresta externa (fixa)
const FORN=340,FORP=[];for(let i=0;i<FORN;i++){const a=rnd(i*3+1)*TAU,rr=56+Math.pow(rnd(i*3+2),.7)*110;const x=Math.cos(a)*rr+8,z=Math.sin(a)*rr*.9-30;
  if(z>SEAZ-4||inRiver(x,3)||(x>38&&x<108&&z<-6&&z>-130)||(x<-52&&x>-132&&z<20&&z>-100)||Math.hypot(x-70,z+30)<50)continue;FORP.push([x,z,3.5+rnd(i+5)*5.5,Math.floor(rnd(i+9)*4)])}
const FRT=inst(new THREE.CylinderGeometry(.16,.3,1,6),M(0x6b4b32,{flatShading:true}),FORP.length);
const FRC=inst(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:1}),FORP.length*2,{color:true});
function vegC(ci,C,k=0){TMPC.copy(GREENS[ci]).multiplyScalar(.9+.2*k).lerp(DRYS[ci],C.dry*.9).lerp(hex(0xf2f6fa),C.neve*.5);return TMPC}
function updTrees(C,E){
  const v=C.vegetacao;let k=0,kc=0;const hideB=E.hideB;
  for(let ti=0;ti<TRD.length;ti++){const T=TRD[ti];if(rn2(ti,77)>E.dens)continue;if(hideB&&T.z>ZCUT)continue;
    let g;if(T.bi>=0){const info=SEGINFO[T.bi],b=BL[T.bi];const fell=Math.max(info.p[2],info.lowK*.8,b.kind?info.lowK:0);if(v<T.thr||fell<.5||C.ruina<.5)continue;g=sm((v-T.thr)/.25)*sm((fell-.5)/.4)}
    else{if(v<=T.thr)continue;g=sm((v-T.thr)/.4)}
    if(g<.03)continue; if(!vis(T.x,T.H*g*.5,T.z,T.H*.6*g+2))continue;
    const dx=T.x-CAM.position.x,dz=T.z-CAM.position.z,dc=Math.hypot(dx,dz);if(dc<9)continue;if(dc>E.far)continue;
    const H=T.H*g*(.55+.45*clamp(C.ano/60+v*.4)), y0=0;
    put(TRK,k++,T.x,y0+H*.22,T.z,H*.16,H*.5,H*.16);
    TMPC.copy(vegC(T.ci,C,rn2(k,3)));
    put(CRW,kc,T.x,H*.62,T.z,H*.34,H*.3,H*.34,k);putc(CRW,kc,TMPC);kc++;put(CRW,kc,T.x+H*.05,H*.86,T.z-H*.03,H*.24,H*.22,H*.24,k*2);putc(CRW,kc,TMPC);kc++}
  done(TRK,k);done(CRW,kc);
  let f=0,fc=0;const vv=.6+.4*Math.max(v,.4);
  for(let i=0;i<FORP.length;i++){const [x,z,H0,ci]=FORP[i];if(!vis(x,H0,z,H0*1.2))continue;const dd=Math.hypot(x-CAM.position.x,z-CAM.position.z);if(dd<9||dd>E.far*1.3)continue;const H=H0*vv;
    put(FRT,f++,x,H*.22,z,H*.16,H*.5,H*.16);TMPC.copy(vegC(ci,C,rn2(i,3)));put(FRC,fc,x,H*.62,z,H*.34,H*.3,H*.34,i);putc(FRC,fc++,TMPC);put(FRC,fc,x,H*.86,z,H*.24,H*.22,H*.24,i*2);putc(FRC,fc++,TMPC)}
  done(FRT,f);done(FRC,fc);
}
// ------------------------------------------------------------------ mato, arbustos, flores, rachaduras, raizes
const TUFTG=mergeG([0,1,2,3].map(k=>{const g=new THREE.ConeGeometry(.09,.9,4);g.rotateZ((k-1.5)*.28);g.rotateY(k*1.57);g.translate(0,.4,0);return {g,c:[1,1,1]}}));
const GT_N=1200,GTD=Array.from({length:GT_N},(_,i)=>{const p=pavePt(i,3);return {x:p[0],z:p[1],y:p[2],thr:rn2(i,5),s:.7+rn2(i,6)*.9,ci:Math.floor(rn2(i,7)*4)}}).filter(p=>!nearWell(p.x,p.z,.3));
const GTM=inst(TUFTG,M(0xffffff,{flatShading:true,roughness:1,side:THREE.DoubleSide}),GTD.length,{color:true});
const BS_N=200,BSD=Array.from({length:BS_N},(_,i)=>{let x,z;if(i%2){const p=pavePt(i,9);x=p[0];z=p[1]}else{const b=BL[Math.floor(rn2(i,1)*NB)];const a=rn2(i,2)*TAU;x=b.x+Math.cos(a)*(b.w/2+.8+rn2(i,3)*1.5);z=b.z+Math.sin(a)*(b.d/2+.8+rn2(i,4)*1.5)}return {x,z,thr:rn2(i,5)*.75,s:.5+rn2(i,6)*1.0,ci:Math.floor(rn2(i,7)*4)}}).filter(p=>!nearWell(p.x,p.z,1.2)&&!inRiver(p.x,1));
const BSM=inst(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:1}),BSD.length,{color:true});
const FLW=inst(new THREE.IcosahedronGeometry(.13,0),MB(0xffffff),BSD.length*3,{color:true});
const FLC=[0xffffff,0xffe14a,0xff7aa8,0xb084f5].map(hex);
const CR_N=70,CRKD=Array.from({length:CR_N},(_,i)=>{const p=i<10?[1.5+(rn2(i,20)-.5)*5,13.2+(rn2(i,21)-.5)*3,.1]:pavePt(i,15);return {x:p[0],z:p[1],y:p[2]+.008,a:rn2(i,1)*Math.PI,l:(i<10?3:1.4)+rn2(i,2)*2.6}}).filter(p=>!nearWell(p.x,p.z,.3));
// rachadura = 3 segmentos em zigue-zague
const CRKM=inst(new THREE.BoxGeometry(1,.02,1),MB(0x6a5438),CR_N*3);
const RTM=inst(new THREE.CylinderGeometry(.5,.65,1,6),M(0x6b4b32,{flatShading:true}),CR_N);
const SLB=inst(new THREE.BoxGeometry(1.7,.2,1.2),M(0x52565d,{flatShading:true}),CR_N);
function updGround(C,E){
  const m=C.mato,v=C.vegetacao,ra=C.rachaduras;
  let k=0,gi=0;for(const p of GTD){if(m<=p.thr||rn2(gi++,78)>E.dens)continue;if(E.hideB&&p.z>ZCUT)continue;const g=sm((m-p.thr)/.3);if(!vis(p.x,.5,p.z,1.5))continue;if(Math.hypot(p.x-CAM.position.x,p.z-CAM.position.z)>E.far||Math.hypot(p.x-CAM.position.x,p.z-CAM.position.z)<2.8)continue;
    const s=p.s*g*(.5+m*.35);put(GTM,k,p.x,p.y,p.z,s,s*(1+m*.4),s,rn2(k,1)*6);TMPC.copy(GREENS[p.ci]).lerp(DRYS[p.ci],C.dry).lerp(hex(0xf2f6fa),C.neve*.45);putc(GTM,k,TMPC);k++}done(GTM,k);
  k=0;let kf=0;let bi_=0;for(const p of BSD){if(v<=p.thr||rn2(bi_++,79)>E.dens)continue;if(E.hideB&&p.z>ZCUT)continue;const g=sm((v-p.thr)/.3);if(g<.03||!vis(p.x,.5,p.z,2))continue;if(Math.hypot(p.x-CAM.position.x,p.z-CAM.position.z)<5)continue;
    const s=p.s*(.5+g*(.7+v*.5));put(BSM,k,p.x,s*.45,p.z,s,s*.72,s,k);TMPC.copy(GREENS[p.ci]).lerp(DRYS[p.ci],C.dry).lerp(hex(0xf2f6fa),C.neve*.5).multiplyScalar(.85);putc(BSM,k,TMPC);k++;
    if(C.mato>.25&&C.calor<.2&&C.neve<.2&&p.thr<.45){for(let q=0;q<3;q++){const a=rn2(k,q)*TAU;put(FLW,kf,p.x+Math.cos(a)*s*.6,s*.8+.1*q,p.z+Math.sin(a)*s*.6,1,1,1);putc(FLW,kf,FLC[(k+q)%4]);kf++}}}
  done(BSM,k);done(FLW,kf);
  // rachaduras
  k=0;let kr=0,ks=0;const nCr=Math.floor(CRKD.length*clamp(ra*1.15));
  for(let i=0;i<nCr;i++){const c=CRKD[i];if(E.hideB&&c.z>ZCUT)continue;if(!vis(c.x,0,c.z,4))continue;const g=sm(ra*1.2-i/CRKD.length*.8);let x=c.x,z=c.z,a=c.a;
    for(let s=0;s<3;s++){const l=c.l*g*(.5+.5*(s===1))*.55;const w=.18+.3*ra;put(CRKM,k,x+Math.cos(a)*l/2,c.y,z+Math.sin(a)*l/2,l,1,w,-a);k++;x+=Math.cos(a)*l;z+=Math.sin(a)*l;a+=(rn2(i,s+30)-.5)*1.3}
    if(ra>.35&&i%2===0){put(RTM,kr,c.x,c.y+.12*g,c.z,.28*g,.5*g*ra+.1,.28*g,0);kr++}
    if(ra>.5&&i%3===0){put(SLB,ks,c.x+.6,c.y+.12*ra,c.z-.4,g,1+ra*2,g,c.a,0,.1+.22*ra);ks++}}
  done(CRKM,k);done(RTM,kr);done(SLB,ks);
}
// ------------------------------------------------------------------ lixo e plastico
const TRS=[[3,12.9],[-4.8,13],[9.5,9.6],[-8,21.4],[6,21.5],[19,21.5],[-9,6],[26,13],[34,10],[16,19],[-2,19.2],[11,5]];
const TB_N=TRS.length*8;const TBD=[];for(let s=0;s<TRS.length;s++)for(let j=0;j<8;j++){const a=rn2(s,j)*TAU,r=Math.sqrt(rn2(s,j+9))*1.8;TBD.push({x:TRS[s][0]+Math.cos(a)*r,z:TRS[s][1]+Math.sin(a)*r*.7,thr:rn2(s,j+20),s:.22+rn2(s,j+30)*.32,t:Math.floor(rn2(s,j+40)*3),ci:Math.floor(rn2(s,j+50)*4)})}
const BAGM=inst(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{flatShading:true,roughness:.7}),TB_N,{color:true});
const BOXM=inst(new RoundedBoxGeometry(1,.8,.8,2,.08),M(0xffffff,{roughness:.9}),TB_N,{color:true});
const TBC=[0x1d1f24,0x2c7a4a,0xf2f2f2,0x3a5ec8].map(hex),BXC=[0xb8905e,0xc9a36f,0x9b7a4e,0xd9d2c0].map(hex);
const PZ={x0:-2,x1:5,z0:8.2,z1:13.2}; const PI_N=34,PF_N=620;
const PID=Array.from({length:PI_N},(_,i)=>({x:lerp(PZ.x0,PZ.x1,rn2(i,1)),z:lerp(PZ.z0,PZ.z1,rn2(i,2)),t:i%3,ci:Math.floor(rn2(i,3)*5),a:rn2(i,4)*TAU})).filter(p=>!nearWell(p.x,p.z,.6));
const PLC=[0x2f8de8,0xff5a5a,0xffd23c,0xf2f2f2,0x5ad06a].map(hex);
const PLB=inst(new THREE.CylinderGeometry(.16,.16,.75,7),M(0xffffff,{roughness:.35}),PI_N,{color:true});
const PLG=inst(new THREE.IcosahedronGeometry(.3,0),M(0xffffff,{roughness:.5,flatShading:true}),PI_N,{color:true});
const PLF=inst(new THREE.BoxGeometry(1,.14,1),M(0xffffff,{roughness:.6}),PF_N,{color:true});
function updTrash(C,E){
  let kb=0,kx=0;const L=E.noTrash?0:C.lixo;
  for(const p of TBD){if(p.thr>L)continue;if(E.hideB&&p.z>ZCUT)continue;if(!vis(p.x,.4,p.z,1.2))continue;
    const g=Math.min(1,(L-p.thr)*5+.3);const y=(p.z>8&&p.z<12.5&&p.x<4&&p.x>-4)?0:.1;
    if(p.t===2){put(BOXM,kx,p.x,.3+y,p.z,p.s*1.4*g,p.s*1.2*g,p.s*1.2*g,rn2(kx,5)*3);putc(BOXM,kx++,TMPC.copy(BXC[p.ci]).lerp(hex(0x55584a),clamp(C.ano/80)*.6))}
    else{put(BAGM,kb,p.x,.25*p.s*3+y,p.z,p.s*g,p.s*.8*g,p.s*g,kb);putc(BAGM,kb++,TMPC.copy(TBC[p.ci]).lerp(hex(0x6a6f60),clamp(C.ano/80)*.5))}}
  done(BAGM,kb);done(BOXM,kx);
  // plastico
  const pp=C.plastico_po;let ki=0,kg=0,kf=0;
  if(pp>0||L>.15){const sc=1-sm(pp*1.7);
    for(let i=0;i<PID.length;i++){const p=PID[i];if(sc<.03)break;if(!vis(p.x,.4,p.z,1))continue;
      if(p.t===0){put(PLB,ki,p.x,.3*sc,p.z,sc*1.9,sc*1.9,sc*1.9,0,0,Math.PI/2+p.a*.2);putc(PLB,ki++,PLC[p.ci])}else{put(PLG,kg,p.x,.2*sc,p.z,sc*2,sc*.8,sc*1.8,p.a);putc(PLG,kg++,PLC[p.ci])}}
    if(pp>0){const n=Math.floor(PF_N*sm(pp*1.2));
      for(let j=0;j<n;j++){const p=PID[j%PID.length];if(!p)break;const a=rn2(j,41)*TAU,sp=(.15+rn2(j,42)*1.2)*(.6+pp*3.2);const s=(.5-.34*pp)*(.6+rn2(j,43)*.8);
        const x=p.x+Math.cos(a)*sp,z=p.z+Math.sin(a)*sp;if(z>ZCUT||nearWell(x,z,.2)||!vis(x,0,z,.6))continue;put(PLF,kf,x,.09+s*.5*.0,z,s,1,s*(.7+.6*rn2(j,44)),rn2(j,45)*3);putc(PLF,kf++,PLC[p.ci])}}}
  done(PLB,ki);done(PLG,kg);done(PLF,kf);
}

// ------------------------------------------------------------------ brilhos (billboards aditivos)
const glowTex=cvs(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
const GLW=inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),220,{color:true,receive:false});
let GLK=0;const glow=(x,y,z,s,c,a=1)=>{if(GLK>=218||!vis(x,y,z,s))return;DUM.position.set(x,y,z);DUM.quaternion.copy(CAM.quaternion);DUM.scale.set(s,s,s);DUM.updateMatrix();GLW.setMatrixAt(GLK,DUM.matrix);const cc=TMPC.copy(c).multiplyScalar(a);putc(GLW,GLK,cc);GLK++;DUM.quaternion.identity()};
// ------------------------------------------------------------------ postes
const LAMPG=mergeG([cyg(.1,.16,5,0,2.5,0,[1,1,1],6),bxg(1.4,.12,.12,.6,5.05,0,[1,1,1]),bxg(.5,.2,.35,1.2,4.95,0,[.8,.8,.8],.05)]);
const LP=[];for(const z of[8.5,21.8])for(let x=-44;x<=46;x+=9){if(x>-34&&x<-10)continue;if(Math.abs(x)<4&&z<10)continue;LP.push({x,z,s:z<10?-1:1,th:.45+.5*rn2(x+99,z),az:rn2(x,z)*TAU,li:rn2(x,z+3)})}
const LAMPM=inst(LAMPG,M(0xffffff,{roughness:.55,metalness:.3}),LP.length,{color:true});
const BULB=inst(new THREE.IcosahedronGeometry(.28,1),MB(0xffffff),LP.length,{color:true});
function updLamps(C,E){let k=0,kb=0;const lit=C.luzes,night=E.night;
  for(const L of LP){if(E.hideB&&L.z>ZCUT)continue;if(!vis(L.x,2.5,L.z,6))continue;if(Math.hypot(L.x-CAM.position.x,L.z-CAM.position.z)<4.5)continue;const f=sm((C.ruina-L.th)/.15);const ry=L.s>0?Math.PI:0;
    DUM.position.set(L.x,0,L.z);DUM.rotation.set(0,ry,0);DUM.quaternion.setFromEuler(DUM.rotation);
    if(f>0){TQ.setFromAxisAngle(TV.set(Math.cos(L.az),0,Math.sin(L.az)),f*1.35);DUM.quaternion.premultiply(TQ);DUM.position.y=-f*.0}
    DUM.scale.set(1,1,1);DUM.updateMatrix();LAMPM.setMatrixAt(k,DUM.matrix);TMPC.set(0x4a4f58).lerp(hex(0x8a4f2a),C.ferrugem*.9).lerp(hex(0x5f7a4a),clamp(C.vegetacao-.6)*.7);putc(LAMPM,k,TMPC);k++;
    if(f<.4){TV.set(1.2*(L.s>0?-1:1),4.85,0);TV.applyQuaternion(DUM.quaternion).add(DUM.position);const on=lit>L.li&&C.ruina<L.th;put(BULB,kb,TV.x,TV.y,TV.z,1,1,1);putc(BULB,kb,on?TMPC.set(0xfff2b0):TMPC.set(0x6a6c70));kb++;
      if(on&&(night>.1||E.dusk))glow(TV.x,TV.y,TV.z,5.5,hex(0xffd878),.55*Math.max(night,E.dusk*.5))}}
  DUM.quaternion.identity();DUM.rotation.set(0,0,0);done(LAMPM,k);done(BULB,kb)}
// ------------------------------------------------------------------ carros
const CARP_G=mergeG([bxg(3.5,.85,1.7,0,.72,0,[1,1,1],.3),bxg(1.9,.78,1.5,-.2,1.46,0,[.97,.97,.97],.28)]);
const CARD_G=mergeG([bxg(1.75,.5,1.54,-.2,1.5,0,[.2,.28,.38],.15),...[[-1.1,.8],[1.1,.8],[-1.1,-.8],[1.1,-.8]].map(([x,z])=>cyg(.38,.38,.3,x,.38,z,[.08,.08,.08],10,Math.PI/2)),bxg(.18,.2,1.4,1.78,.55,0,[.9,.9,.5],.04),bxg(.18,.2,1.4,-1.78,.55,0,[.9,.3,.3],.04)]);
const CARP=inst(CARP_G,M(0xffffff,{roughness:.45,metalness:.25,vertexColors:true}),40,{color:true});
const CARD=inst(CARD_G,M(0xffffff,{roughness:.6,vertexColors:true}),40);
const CPAL=[0xd93636,0x2f6fd6,0xf2c230,0xf2f2f2,0x2e9e5b,0x7a4fd1,0xff8a1a].map(hex);
const CPK=[];for(let k=0;k<16;k++){const x=-9+k*3.6;if((x>-6&&x<6))continue;CPK.push({x,z:k%2?19.2:12.8,h:k%2?0:Math.PI,c:k%7,th:rn2(k,2)})}
CPK.push({x:12.9,z:-5,h:Math.PI/2,c:2,th:.2},{x:13.2,z:-18,h:Math.PI/2,c:5,th:.3},{x:24,z:13,h:Math.PI,c:4,th:.5});
const CMV=Array.from({length:8},(_,k)=>({z:k%2?17.8:14.2,d:k%2?-1:1,sp:3.2+rn2(k,1)*2.4,x0:rn2(k,2)*88,c:(k*3)%7,thr:.1+k*.085}));
function updCars(C,t,E){let k=0;const r=C.ruina,rust=hex(0x7a4a2e),moss=hex(0x5f7a4a);
  const paint=(c)=>TMPC.copy(c).lerp(rust,clamp(C.ferrugem*.8+r*.4)).lerp(moss,clamp((C.vegetacao-.4)*.9)*clamp(C.ano/40)).lerp(hex(0xffffff),C.neve*.4);
  const out=[];
  for(const q of CPK){if(E.hideB&&q.z>ZCUT)continue;if(!vis(q.x,1,q.z,3)||Math.hypot(q.x-CAM.position.x,q.z-CAM.position.z)<3.5)continue;const sink=Math.min(.3,r*.35*(.5+q.th)),roll=(q.th-.5)*r*.35;out.push([q.x,.0-sink,q.z,q.h,roll,CPAL[q.c],1,0])}
  for(const q of CMV){const vis_=C.gente>q.thr;if(!vis_&&!(C.gente>q.thr-.06))continue;const s=sm((C.gente-q.thr)/.06);const L=90;let x=((q.x0+q.d*q.sp*t)%L+L)%L-45;if(x>-31&&x<-13)continue;
    if(!vis(x,1,q.z,3))continue;out.push([x,.0,q.z,q.d>0?0:Math.PI,0,CPAL[q.c],s,0])}
  for(const o of out){DUM.position.set(o[0],o[1],o[2]);DUM.rotation.set(0,o[3],o[4]);DUM.scale.setScalar(o[6]);DUM.updateMatrix();CARP.setMatrixAt(k,DUM.matrix);CARD.setMatrixAt(k,DUM.matrix);putc(CARP,k,paint(o[5]));k++}
  DUM.rotation.set(0,0,0);done(CARP,k);done(CARD,k)}
// ------------------------------------------------------------------ pessoas (somem / voltam)
const PBODY=mergeG([cyg(.17,.21,.5,0,.63,0,[1,1,1],7),cyg(.075,.07,.4,-.085,.2,0,[.22,.24,.34],4),cyg(.075,.07,.4,.085,.2,0,[.22,.24,.34],4),cyg(.055,.05,.42,-.27,.62,0,[1,1,1],4,0,.18),cyg(.055,.05,.42,.27,.62,0,[1,1,1],4,0,-.18)]);
const PHEAD=mergeG([spg(.16,0,1.03,0,[1,1,1],1,1,1,1),spg(.17,0,1.1,-.02,[.38,.34,.32],1,.7,1,1)]);
const PBM=inst(PBODY,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true}),80,{color:true});
const PHM=inst(PHEAD,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:true}),80,{color:true});
const POOF=inst(new THREE.IcosahedronGeometry(.07,0),MB(0xffffff),80*8,{color:true});
const SHIRT=[0xff6b6b,0x46b3ff,0xffd23c,0x7ed957,0xb084f5,0xff9f43,0xffffff,0x2ec4b6,0xf06ab0,0x5b6bd6].map(hex),SKIN=[0xf5c9a0,0xe3a977,0xc58a5c,0x8d5a3b,0xf8d8bd,0x6b4429].map(hex);
const NPL=72, PPD=Array.from({length:NPL},(_,i)=>{const ty=i%6;let o={ty,thr:i/NPL*.8,ph:rn2(i,1)*TAU,v:.7+rn2(i,2)*.9,sh:Math.floor(rn2(i,3)*10),sk:Math.floor(rn2(i,4)*6),d:rn2(i,5)<.5?1:-1,o:rn2(i,6)};
  if(ty===0){o.x0=3.8;o.x1=44;o.z=9.4+o.o*2}else if(ty===1){o.x0=-12.6;o.x1=-3.8;o.z=9.4+o.o*2}else if(ty===2){o.x0=-12.6;o.x1=44;o.z=20.8+o.o*1.6}
  else if(ty===3){o.x0=-8;o.x1=8;o.z=2.6+o.o*3.6}else if(ty===4){o.x0=-36;o.x1=6;o.z=10.1;o.alt=1}else{o.x0=12;o.x1=20;o.z=0;o.cw=1}
  return o});
const PORTAL={x:0,z:14.5};
function personAt(p,t,i,C,E){ // devolve [x,z,heading,bob]
  if(E.portalMode){const a=i*.62+p.ph*.1,rr=3.2+(i%5)*.95+.35*Math.sin(t*.7+i);return [PORTAL.x+Math.cos(a)*rr,PORTAL.z+Math.sin(a)*rr*.7+.0,a+Math.PI/2,Math.abs(Math.sin(t*3+i))*.1]}
  const sp=p.v*1.1;
  if(p.alt){const L2=36;const s2=((p.ph*5+p.d*sp*t)%(2*L2)+2*L2)%(2*L2);const zz=s2<L2?-30+s2:-30+(2*L2-s2);return [10.3,zz,s2<L2?0:Math.PI,Math.abs(Math.sin(t*5.5+p.ph))*.12]}
  if(p.cw){const zz=12.4+((p.ph*5+t*p.v*.8)%1)*7.4;const xx=21+(p.o<.5?-3.5:3.5)+(p.o-.5)*1.5;return [xx,zz,0,Math.abs(Math.sin(t*5.5+p.ph))*.12]}
  const L=p.x1-p.x0;let s=((p.ph*5+p.d*sp*t)%(L*2)+L*2)%(L*2);const x=s<L?p.x0+s:p.x1-(s-L);const dir=(s<L?1:-1);
  return [x,p.z+(p.ty===3?Math.sin(t*.4+p.ph)*.8:0),dir>0?Math.PI/2:-Math.PI/2,Math.abs(Math.sin(t*5.5+p.ph))*.12]}
function updPeople(C,t,E){let k=0,kp=0;const g=C.gente;const SCL=1.3;
  for(let i=0;i<NPL;i++){const p=PPD[i];const s=(p.thr-g)/.09; // s<0 visivel; 0..1 sumindo; >1 sumiu
    if(E.portalMode){ if(i>=NPL*.4)continue; const ap=sm((g*(2.6)-(i/NPL*1.5))/.2); if(ap<=0)continue; }
    else if(s>1)continue;
    const [x,z,h,b]=personAt(p,t,i,C,E);if(E.hideB&&z>ZCUT)continue;if(!vis(x,.8,z,2)||Math.hypot(x-CAM.position.x,z-CAM.position.z)<2.2)continue;
    let sc=SCL; if(E.portalMode){const ap=clamp((g*2.6-(i/NPL*1.5))/.2);sc=SCL*1.5*(.3+.7*ap)} else if(s>0)sc=SCL*(1-s)*(1-s*.0);
    if(sc<.02)continue;
    put(PBM,k,x,b,z,sc,sc,sc,h);putc(PBM,k,SHIRT[p.sh]);put(PHM,k,x,b,z,sc,sc,sc,h);putc(PHM,k,SKIN[p.sk]);k++;
    if(!E.portalMode&&s>0&&s<1){for(let j=0;j<8;j++){const a=j/8*TAU+p.ph,rr=.25+1.5*s,yy=.5+s*1.6+(j%2)*.3;put(POOF,kp,x+Math.cos(a)*rr,yy,z+Math.sin(a)*rr,(1-s)*1.6,(1-s)*1.6,(1-s)*1.6);putc(POOF,kp,j%3?TMPC.set(0xffffff):TMPC.set(0xffe14a));kp++}}}
  done(PBM,k);done(PHM,k);done(POOF,kp)}
// ------------------------------------------------------------------ animais
function quad(o){const {L,Wd,Hb,leg,hs,snout=.5,tail=.45,neck=0,spots=0,horns=0,antler=0,mane=0,ear=.3,tailUp=0,thin=0}=o;const p=[];const by=leg+Hb/2;
  p.push(bxg(Wd,Hb,L,0,by,0,[1,1,1],Hb*.4));
  for(const sx of[-1,1])for(const sz of[-1,1])p.push(bxg(Wd*.28,leg+.06,Wd*.28,sx*Wd*.3,leg/2,sz*L*.36,[.55,.55,.55],.02));
  const hy=by+Hb*.35+neck,hz=L*.46+hs*.5;
  if(neck>0)p.push(bxg(Wd*.5,neck+Hb*.5,Wd*.55,0,by+Hb*.15+neck*.5,L*.42,[1,1,1],.08));
  p.push(bxg(hs*.95,hs*.9,hs*1.05,0,hy,hz,[1,1,1],hs*.28));
  p.push(bxg(hs*.55,hs*.5,hs*snout*2,0,hy-hs*.12,hz+hs*(.5+snout*.5),[.88,.84,.8],hs*.15));
  for(const sx of[-1,1])p.push(bxg(hs*.2,hs*(.3+ear),hs*.16,sx*hs*.3,hy+hs*.55,hz-hs*.15,[.6,.6,.6],.02));
  p.push(bxg(Wd*(thin?.1:.2),Wd*(thin?.1:.2),L*tail,0,by+Hb*.1+tailUp*L*tail*.4,-L*.5-L*tail*.4,[.6,.6,.6],.03));
  if(spots)for(let k=0;k<spots;k++)p.push(bxg(Wd*1.02,Hb*.45,L*.17,0,by+(k%2?.12:-.05)*Hb,(k-(spots-1)/2)*L*.22,[.14,.14,.14],.03));
  if(horns)for(const sx of[-1,1])p.push(bxg(hs*.12,hs*.35,hs*.12,sx*hs*.4,hy+hs*.6,hz-hs*.05,[.95,.92,.8],.02));
  if(antler)for(const sx of[-1,1]){p.push(bxg(hs*.1,hs*1.0,hs*.1,sx*hs*.3,hy+hs*.95,hz-hs*.2,[.55,.4,.3],.01));p.push(bxg(hs*.1,hs*.1,hs*.7,sx*hs*.3,hy+hs*1.1,hz-hs*.2+hs*.25,[.55,.4,.3],.01))}
  if(mane)p.push(bxg(Wd*.18,Hb*.5+neck,L*.28,0,by+Hb*.45+neck*.5,L*.4,[.3,.3,.3],.03));
  return mergeG(p)}
const SPC=[ // especies: n,N,thr0,thr1,sc,spd,r,zonas,tints
 {n:'cao',N:8,t0:.05,t1:.4,sc:1.5,spd:1.3,g:quad({L:.9,Wd:.38,Hb:.36,leg:.3,hs:.27,tail:.4,tailUp:1}),z:[[-6,16.5],[5,18.2],[-2,22],[9,10],[14,15],[-10,10],[1,6.5]],tint:[0xb07a4a,0x2a2a2e,0xf2f2f2,0xc9a06a,0x8a5a3a]},
 {n:'gato',N:6,t0:.08,t1:.45,sc:1.6,spd:.9,g:quad({L:.55,Wd:.24,Hb:.24,leg:.2,hs:.2,ear:.5,tail:.8,tailUp:1.4,thin:1}),z:[[-9,9.5],[3,21.5],[12,9.4],[-12,21.6],[18,21.2],[7,5]],tint:[0xe0a050,0x3a3a3e,0xf0f0f0,0x9a9a9e,0xd88a3a]},
 {n:'rato',N:26,t0:.06,t1:.3,sc:2.1,spd:2.4,g:quad({L:.34,Wd:.15,Hb:.14,leg:.05,hs:.13,snout:1,tail:1.1,ear:.2,tailUp:0,thin:1}),z:[[3,12.9],[3.4,13.4],[-4.8,13],[0.6,11.5],[9.5,9.6],[-8,21.4],[6,21.5],[2,12.2]],tint:[0xa8a39c,0x8a847c,0xc0b4a4,0x9a9088]},
 {n:'vaca',N:5,t0:.38,t1:.6,sc:1.15,spd:.5,g:quad({L:2,Wd:.85,Hb:.85,leg:.7,hs:.5,snout:.35,horns:1,spots:4,tail:.45,tailUp:.2}),z:[[24,16.5],[31,15],[38,17],[21,6],[28,0]],tint:[0xffffff,0xf2e6d6,0xd8c0a0]},
 {n:'cavalo',N:6,t0:.48,t1:.78,sc:1.15,spd:1.2,g:quad({L:1.9,Wd:.5,Hb:.8,leg:1.05,hs:.45,snout:.75,neck:.7,mane:1,tail:.7,tailUp:-.2}),z:[[7,16],[-7,17.5],[12,14.2],[-3,9.8],[17,19]],tint:[0x8a5a3a,0x2e2420,0xf0e8dc,0xb07040,0x6a4a30]},
 {n:'lobo',N:7,t0:.56,t1:.92,sc:1.4,spd:1.5,g:quad({L:1.3,Wd:.42,Hb:.5,leg:.55,hs:.35,snout:.85,tail:.7,tailUp:-.3}),z:[[-3,14],[2,16],[-6,11],[4,10.5],[0,18],[-1,13]],tint:[0x8a8e96,0x6e727a,0xa3a6ad,0x5c5f66]},
 {n:'cervo',N:7,t0:.6,t1:.96,sc:1.3,spd:.8,g:quad({L:1.3,Wd:.38,Hb:.5,leg:.85,hs:.3,snout:.6,neck:.35,antler:1,tail:.2,tailUp:.5}),z:[[-6,4.8],[5,5],[16,-1],[13,-14],[-12,-3],[0,-8],[-4,22]],tint:[0xc89a62,0xb88a52,0xd8ac76]}];
const ANIM=SPC.map(s=>{const o={...s};o.mesh=inst(s.g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true}),s.N,{color:true});
  o.list=Array.from({length:s.N},(_,i)=>{const zz=s.z[Math.floor(rn2(i+7,s.n.length)*s.z.length)];const hot=s.n==='rato'?(i<18?s.z[i%2*1+0]:zz):zz;return {cx:hot[0]+(rn2(i,3)-.5)*3.2,cz:hot[1]+(rn2(i,4)-.5)*2.4,R:.5+rn2(i,5)*(s.n==='rato'?1.4:2.6),w:(.5+rn2(i,6))*s.spd/(.6+rn2(i,5)*1.4)*(rn2(i,7)<.5?1:-1),ph:rn2(i,8)*TAU,thr:lerp(s.t0,s.t1,i/s.N),tn:Math.floor(rn2(i,9)*s.tint.length),patrol:s.n==='lobo'||s.n==='cavalo'||s.n==='vaca',A:3+rn2(i,10)*4}});return o});
const BRD={N:36};
const BIRDG=(up)=>mergeG([spg(.25,0,0,0,[1,1,1],.8,.7,1.5,1),spg(.14,0,.12,.34,[.9,.9,.9],1,1,1,1),{g:new THREE.ConeGeometry(.05,.18,4).rotateX(Math.PI/2).translate(0,.1,.5),c:hc(0xffa31a)},
  ...[-1,1].map(s=>({g:(()=>{const g=new THREE.BoxGeometry(.9,.03,.4);g.translate(s*.45,0,0);g.rotateZ(s*(up?.7:-.55));return g})(),c:[.7,.7,.7]}))]);
const BRD0=inst(BIRDG(true),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true}),BRD.N,{color:true}),BRD1=inst(BIRDG(false),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true}),BRD.N,{color:true});
const BRDD=Array.from({length:BRD.N},(_,i)=>({cx:(rn2(i,1)-.5)*50+5,cz:(rn2(i,2)-.5)*40-5,y:9+rn2(i,3)*22,R:6+rn2(i,4)*20,w:(.25+rn2(i,5)*.35)*(rn2(i,6)<.5?1:-1),ph:rn2(i,7)*TAU,thr:.1+.7*i/BRD.N,tn:Math.floor(rn2(i,8)*4)}));
const BTINT=[0x555a66,0xe8e8ea,0x7a6a5a,0x2e3340].map(hex);
function updAnimals(C,t,E){const a=E.noAnimals?0:C.animais;
  for(const sp of ANIM){let k=0;for(const q of sp.list){if(a<=q.thr)continue;const g=sm((a-q.thr)/.08);let x,z,hd,bob;
    if(q.patrol){const s=Math.sin(q.w*t*.5+q.ph);x=q.cx+s*q.A;z=q.cz+Math.sin(q.ph*3)*.8;hd=Math.cos(q.w*t*.5+q.ph)*q.w>0?Math.PI/2:-Math.PI/2;bob=Math.abs(Math.sin(t*5*sp.spd+q.ph))*.06}
    else{const an=q.w*t+q.ph;x=q.cx+Math.cos(an)*q.R;z=q.cz+Math.sin(an)*q.R*.7;hd=Math.atan2(-Math.sin(an)*q.R*q.w,Math.cos(an)*q.R*.7*q.w);bob=Math.abs(Math.sin(t*7*sp.spd+q.ph))*(sp.n==='rato'?.04:.07)}
    if(E.hideB&&z>ZCUT)continue;if(nearWell(x,z,.4))continue;if(!vis(x,1,z,2)||Math.hypot(x-CAM.position.x,z-CAM.position.z)<(sp.sc>1.2&&sp.n!=='rato'?E.animCull:1.8))continue;
    const sc=sp.sc*g*(sp.n==='rato'?(1+(.8*Math.sin(t*9+q.ph))*0):1);put(sp.mesh,k,x,bob,z,sc,sc,sc,hd);putc(sp.mesh,k,TMPC.set(sp.tint[q.tn]).lerp(hex(0xf2f6fa),C.neve*.15));k++}done(sp.mesh,k)}
  let k0=0,k1=0;for(let i=0;i<BRD.N;i++){const b=BRDD[i];if(a<=b.thr)continue;const an=b.w*t+b.ph;const x=b.cx+Math.cos(an)*b.R,z=b.cz+Math.sin(an)*b.R*.8,y=b.y+Math.sin(t*1.3+b.ph)*1.2;
    if(!vis(x,y,z,2))continue;const hd=Math.atan2(-Math.sin(an)*b.w,Math.cos(an)*b.w*.8),up=Math.sin(t*9+b.ph)>0;const sc=1.9*sm((a-b.thr)/.1);
    if(up){put(BRD0,k0,x,y,z,sc,sc,sc,hd);putc(BRD0,k0++,BTINT[b.tn])}else{put(BRD1,k1,x,y,z,sc,sc,sc,hd);putc(BRD1,k1++,BTINT[b.tn])}}
  done(BRD0,k0);done(BRD1,k1)}

// ------------------------------------------------------------------ nuvens, chuva, neve, calor
const CLN=46,CLD=Array.from({length:CLN},(_,i)=>{const g=Math.floor(i/3),j=i%3;return {x:-150+rn2(g,1)*300+j*7.5,y:38+rn2(g,2)*16+(j%2)*2,z:-150+rn2(g,3)*190+j*2,s:7+rn2(i,4)*8}});
const CLM=inst(new THREE.IcosahedronGeometry(1,2),M(0xffffff,{flatShading:true,roughness:1,emissive:0x2a303a}),CLN);
function updClouds(C,E){let k=0;const storm=clamp(C.chuva*1.3+(C.relampago?.8:0));MT.cloud=CLM.material;CLM.material.color.set(0xffffff).lerp(hex(0x4d5560),storm);CLM.material.emissive.set(0x2a303a).lerp(hex(0x0a0c10),storm);
  const share=(C.noite>.5?.45:1)*(1-.85*C.calor);const nn=E.noCloud?0:Math.floor(CLN*(storm>.2?1:share));
  for(let i=0;i<nn;i++){const c=CLD[i];if(Math.hypot(c.x-CAM.position.x,c.z-CAM.position.z)<22&&Math.abs(c.y-CAM.position.y)<16)continue;const sy=storm>.2?.55:.7;put(CLM,k,c.x,c.y,c.z,c.s*1.4,c.s*sy,c.s,i);k++}done(CLM,k)}
const RAIN=inst(new THREE.BoxGeometry(.022,1,.022),MB(0xcfe6ff,{transparent:true,opacity:.8}),900);
const RIPL=inst(new THREE.RingGeometry(.7,1,14).rotateX(-Math.PI/2),MB(0xffffff,{transparent:true,opacity:.75,side:THREE.DoubleSide}),170);
const PUDD=inst(new THREE.CircleGeometry(1,14).rotateX(-Math.PI/2),M(0x6fa0c8,{roughness:.1,metalness:.3,transparent:true,opacity:.85}),30);
const PUDL=Array.from({length:30},(_,i)=>{const p=pavePt(i,77);return {x:p[0],z:p[1],y:p[2],s:.8+rn2(i,1)*1.8,thr:rn2(i,2)}}).filter(p=>!nearWell(p.x,p.z,.6));
const SNOW=inst(new THREE.IcosahedronGeometry(.07,0),MB(0xffffff),700);
const HEATD=inst(new THREE.IcosahedronGeometry(.14,0),MB(0xfff2b0,{transparent:true,opacity:.8}),160);
function camBasis(){CAM.getWorldDirection(TV);const fx=TV.x,fz=TV.z;const l=Math.hypot(fx,fz)||1;return [fx/l,fz/l]}
function updWeather(C,t,E){
  const [fx,fz]=camBasis(),rx=-fz,rz=fx; const cp=CAM.position;
  // chuva
  if(C.chuva>.02){const n=Math.floor(900*Math.min(1,C.chuva*1.5));let k=0;
    for(let i=0;i<n;i++){const lz=7+rn2(i,1)*40,lx=(rn2(i,2)-.5)*(lz*.95+8);const H=16;const y=(((rn2(i,3)*H-t*(16+rn2(i,4)*6))%H)+H)%H;
      put(RAIN,k++,cp.x+fx*lz+rx*lx,y,cp.z+fz*lz+rz*lx,1,.9+rn2(i,5)*.8,1,0,0,.14)}
    done(RAIN,k);k=0;const nr=Math.floor(170*Math.min(1,C.chuva*1.4));
    for(let i=0;i<nr;i++){const lz=7+rn2(i,6)*30,lx=(rn2(i,7)-.5)*(lz*.8+6);const x=cp.x+fx*lz+rx*lx,z=cp.z+fz*lz+rz*lx;if(z>ZCUT&&z<SEAZ-1)continue;if(inRiver(x,-1)||nearWell(x,z,0)||z>SEAZ-1||Math.abs(x)>60)continue;
      const a=((t*1.4+rn2(i,8))%1);const s=(.15+.65*a)*(1-a*a*.6)*(lz*.04+.8);put(RIPL,k++,x,.16,z,s,1,s)}
    done(RIPL,k);k=0;for(const p of PUDL){if(C.chuva<p.thr*.6)continue;put(PUDD,k++,p.x,p.y+.01,p.z,p.s*sm(C.chuva*2),1,p.s*sm(C.chuva*2)*.7)}done(PUDD,k)}
  else{done(RAIN,0);done(RIPL,0);done(PUDD,0)}
  if(C.neve>.02){const n=Math.floor(700*Math.min(1,C.neve*1.7));let k=0;for(let i=0;i<n;i++){const lz=6+rn2(i,1)*38,lx=(rn2(i,2)-.5)*(lz*.95+8);const H=18;const y=(((rn2(i,3)*H-t*(1.4+rn2(i,4)*1.2))%H)+H)%H;
      const sw=Math.sin(t*.8+i)*.5;put(SNOW,k++,cp.x+fx*lz+rx*lx+sw,y,cp.z+fz*lz+rz*lx+Math.cos(t*.7+i)*.4,1+rn2(i,5)*.9)}done(SNOW,k)}else done(SNOW,0);
  if(C.calor>.05){const n=Math.floor(160*C.calor);let k=0;for(let i=0;i<n;i++){const lz=3+rn2(i,1)*45,lx=(rn2(i,2)-.5)*(lz*.9+8);const ph=((t*.25+rn2(i,3))%1);
      put(HEATD,k++,cp.x+fx*lz+rx*lx+Math.sin(t*2+i)*.4,.5+ph*9,cp.z+fz*lz+rz*lx,.7+ph*.6*(1-ph))}done(HEATD,k)}else done(HEATD,0);
}
// ------------------------------------------------------------------ fogo, fumaca, brasas, vapor, raios
const FSIT=[];{const b0=BL[0],b2=BL[2],b1=BL[1];
  for(let j=0;j<46;j++)FSIT.push({bi:0,lp:new THREE.Vector3((rn2(j,1)-.5)*b0.w*.82,9+rn2(j,2)*16.5,b0.d/2+.15),th:j/46});
  for(let j=0;j<22;j++)FSIT.push({bi:2,lp:new THREE.Vector3((rn2(j,3)-.5)*b2.w*.8,10+rn2(j,4)*6.8,b2.d/2+.15),th:.15+j/22*.85});
  for(let j=0;j<12;j++)FSIT.push({bi:1,lp:new THREE.Vector3((rn2(j,5)-.5)*b1.w*.8,b1.h+.3,(rn2(j,6)-.5)*b1.d*.8),th:.3+j/12*.7})}
const FLO=inst(new THREE.ConeGeometry(1,1,6).translate(0,.5,0),MB(0xffffff),FSIT.length,{color:true}),FLI=inst(new THREE.ConeGeometry(1,1,5).translate(0,.5,0),MB(0xfff2a0),FSIT.length);
const EMB=inst(new THREE.IcosahedronGeometry(.13,0),MB(0xffb347),90);
const SMK=inst(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,transparent:true,opacity:.88}),80,{color:true});
const STM=inst(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,transparent:true,opacity:.9,emissive:0x555a60}),60);
const BOLT=inst(new THREE.BoxGeometry(1,1,1),MB(0xf4f8ff,{fog:false}),20);
const flameCols=[0xff3b12,0xff6a1a,0xff8f1f,0xffb02a].map(hex);
function bmat(bi,y){const b=BL[bi];return b.kind===0?b.segs[y>=b.h*.75?2:y>=b.h*.4?1:0].m.matrix:b.segs[0].m.matrix}
function updFire(C,t,E){const f=C.fogo;let ok=0,ek=0,sk=0;
  if(f>.01){for(let j=0;j<FSIT.length;j++){const s=FSIT[j];if(s.th>f*1.1)continue;const info=SEGINFO[s.bi];const b=BL[s.bi];if(b.kind===0&&info.rest[s.lp.y>=b.h*.75?2:1]>.7)continue;
      TV2.copy(s.lp).applyMatrix4(bmat(s.bi,s.lp.y));const fl=.78+.22*Math.sin(t*11+j*1.7)+.12*Math.sin(t*23+j*3.1);const H=(.9+1.5*rn2(j,9))*fl*clamp(f*1.4+.1,0,1.1),Wd=(.35+.4*rn2(j,10))*clamp(f*1.2+.2,0,1);
      if(!vis(TV2.x,TV2.y,TV2.z,5))continue;put(FLO,ok,TV2.x+Math.sin(t*6+j)*.12,TV2.y,TV2.z+.3,Wd,H,Wd,t*2+j);putc(FLO,ok,flameCols[j%4]);put(FLI,ok,TV2.x+Math.sin(t*6+j)*.12,TV2.y,TV2.z+.45,Wd*.55,H*.62,Wd*.55,t*3+j);ok++;
      if(j%2===0&&ek<88){const a=((t*.7+rn2(j,11))%1);put(EMB,ek++,TV2.x+Math.sin(j+t*2)*1.2+a*3,TV2.y+a*13,TV2.z+.6+Math.cos(j)*.6,1-a*.8)}}
    const ns=Math.min(80,Math.floor(80*clamp(f*1.3+.1)));for(let i=0;i<ns;i++){const s=FSIT[(i*7)%FSIT.length];if(s.th>f*1.1+.1)continue;const a=((t*.16+rn2(i,12))%1);const b=BL[s.bi];if(b.kind===0&&SEGINFO[s.bi].rest[2]>.7&&s.lp.y>b.h*.75)continue;TV2.copy(s.lp).applyMatrix4(bmat(s.bi,s.lp.y));
      const sc=(.8+a*3.6)*(1-a*a*a)*(.6+.6*clamp(f));put(SMK,sk,TV2.x+a*14+Math.sin(i)*.8,TV2.y+2+a*30,TV2.z+.8+a*2,sc,sc*.9,sc);putc(SMK,sk,TMPC.set(0x4a4a52).lerp(hex(0xb4b4bc),a*.9));sk++}}
  done(FLO,ok);done(FLI,ok);done(EMB,ek);done(SMK,sk);
  FIREL.intensity=f>.02?(520*f*(.8+.2*Math.sin(t*13)+.1*Math.sin(t*31))):0;FIREL.position.set(1,17,9);FIREL.color.set(0xff8a2a);
  // vapor das torres
  let vk=0;const rv=C.reator;if(rv>.02&&(E.plantNear)){const n=Math.floor(56*rv);for(let i=0;i<n;i++){const [px0,py0,pz0]=PL.userData.tw[i%2];const px=px0*PLK+PLO[0],py=py0*PLK,pz=pz0*PLK+PLO[2];const a=((t*.11+i*.0715)%1);const sc=(2.2+a*6.5)*(1-a*a*a*.9)*.7;
      put(STM,vk++,px+a*7+Math.sin(i)*1,py+1+a*14,pz+Math.cos(i*1.3)*1.2,sc,sc*.8,sc)}}
  done(STM,vk);
}
function lightningAt(st){const C=st.C;if(!C.relampago)return null;const sc=st.sc,t=st.t;const k=Math.floor((t-sc.t0-.35)/1.15);let best=null;
  for(const kk of[k,k-1]){if(kk<0)continue;const te=sc.t0+.35+kk*1.15,dt=t-te;if(dt<0||dt>1)continue;let f=dt<.06?1:dt<.12?.18:dt<.2?.95:Math.exp(-(dt-.2)*7)*.55;const bolt=dt<.09||(dt>.12&&dt<.2);if(!best||f>best.f)best={f,bolt,kk,dt}}
  return best}
function updBolt(Lg){let k=0;if(Lg&&Lg.bolt){const kk=Lg.kk;const tx=kk%2?8:0,ty=kk%2?17.6:26.4,tz=kk%2?2.5:-1;const sx=tx+(rn2(kk,1)-.5)*20,sz=tz-6+(rn2(kk,2)-.5)*8;let px=sx,py=80,pz=sz;
    for(let j=1;j<=16;j++){const a=j/16;const nx=lerp(sx,tx,a)+(j<16?(rn2(kk+j,3)-.5)*5*(1-a):0),ny=lerp(80,ty,a),nz=lerp(sz,tz,a)+(j<16?(rn2(kk+j,4)-.5)*4*(1-a):0);
      TV.set(nx-px,ny-py,nz-pz);const len=TV.length();DUM.position.set((px+nx)/2,(py+ny)/2,(pz+nz)/2);DUM.quaternion.setFromUnitVectors(TV2.set(0,1,0),TV.normalize());DUM.scale.set(.55,len,.55);DUM.updateMatrix();BOLT.setMatrixAt(k++,DUM.matrix);px=nx;py=ny;pz=nz}
    DUM.quaternion.identity()}
  done(BOLT,k)}
const MOLG=mergeG([spg(.5,0,0,0,[.12,.12,.14],1,1,1,1),spg(.42,-.85,0,0,[.9,.2,.2],1,1,1,1),spg(.42,.85,0,0,[.9,.2,.2],1,1,1,1)]);
const MOLM=inst(MOLG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,flatShading:true}),70);
function updMol(on,C,t){let k=0;if(on){for(let i=0;i<70;i++){const ph=((t*.1+rn2(i,1))%1);const x=(rn2(i,2)-.5)*60,z=54+rn2(i,3)*36;const y=18*(1-ph)+.8;const s=1.6*(1-sm((ph-.82)/.18));if(s<.05)continue;put(MOLM,k++,x,y,z,s,s,s,t*.5+i,0,t*.8+i)}}done(MOLM,k)}
// ------------------------------------------------------------------ sol, lua, portal, instrumentos
const SUNG=G();S.add(SUNG);
{const sd=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),MB(0xffd23c,{fog:false}));SUNG.add(sd);SUNG.userData.disc=sd;
 const hl=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,color:0xffe9a0}));hl.scale.set(5.4,5.4,1);hl.userData.halo=1;SUNG.add(hl);SUNG.userData.halo=hl;
 const rays=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07,0),MB(0xffc21a,{fog:false}),48);rays.frustumCulled=false;SUNG.add(rays);SUNG.userData.rays=rays;SUNG.visible=false}
const MOONG=G();S.add(MOONG);{const mm=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),MB(0xe8e6dc,{fog:false}));MOONG.add(mm);for(const [x,y,r] of[[.3,.25,.22],[-.35,.1,.16],[.05,-.4,.2],[.45,-.25,.12]]){const c=new THREE.Mesh(new THREE.CircleGeometry(r,10),MB(0xc0bdb0,{fog:false}));c.position.set(x,y,.9);MOONG.add(c)}
  const hl=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,color:0x9fb4ff,opacity:.5}));hl.position.z=-.2;MOONG.add(hl);MOONG.visible=false}
function skyPos(nx,ny,d){TV.set(nx,ny,.5).unproject(CAM).sub(CAM.position).normalize();return TV2.copy(CAM.position).addScaledVector(TV,d)}
function updSunMoon(C,E,t){
  const dayFactor=E.sunVis; SUNG.visible=false;MOONG.visible=false;
  if(dayFactor>.05){skyPos(.52,.66,700);const dirY=(TV2.y-CAM.position.y)/700;if(dirY>.05){SUNG.visible=true;SUNG.position.copy(TV2);const sc=(C.calor>0?60+50*C.calor:52);SUNG.scale.setScalar(sc*.28);SUNG.userData.disc.material.color.set(0xffd23c).lerp(hex(0xff9a1a),C.calor*.6);
      SUNG.lookAt(CAM.position);SUNG.userData.halo.scale.set(9+C.calor*5,9+C.calor*5,1);const rays=SUNG.userData.rays;for(let i=0;i<48;i++){const a=i/48*TAU+t*.06,ring=i%2?1:1.35,rr=(2.1+C.calor*.7)*ring+(i%3)*.12;DUM.position.set(Math.cos(a)*rr,Math.sin(a)*rr,0);DUM.scale.setScalar(1.25+C.calor*.8);DUM.rotation.set(0,0,0);DUM.updateMatrix();rays.setMatrixAt(i,DUM.matrix)}rays.instanceMatrix.needsUpdate=true;rays.visible=C.calor>0||E.sunVis>.7}}
  if(E.moonVis>.05&&C.via_lactea<.5){skyPos(-.5,.7,700);if((TV2.y-CAM.position.y)/700>.05){MOONG.visible=true;MOONG.position.copy(TV2);MOONG.scale.setScalar(26);MOONG.lookAt(CAM.position)}}
}
const HOLE_N=70,SPK=inst(new THREE.IcosahedronGeometry(.1,0),MB(0xfff2b0,{fog:false}),HOLE_N);
const PORT=G();S.add(PORT);PORT.position.set(PORTAL.x,0,PORTAL.z);
{const rg=new THREE.Mesh(new THREE.TorusGeometry(3.9,.28,10,40),MB(0xfff0b0,{fog:false}));rg.position.y=4.3;PORT.add(rg);
 const disc=new THREE.Mesh(new THREE.CircleGeometry(3.7,32),new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));disc.position.y=4.3;PORT.add(disc);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.6,60,24,1,true),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));beam.position.y=30;PORT.add(beam);
 const gr=new THREE.Mesh(new THREE.CircleGeometry(5.2,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));gr.position.y=.12;PORT.add(gr);PORT.userData.parts=[rg,disc,beam,gr];PORT.visible=false}
function updPortal(C,E,t){PORT.visible=E.portalOn;let k=0;if(E.portalOn){const a=sm(C.gente/.05);PORT.scale.setScalar(.4+.6*a);PORT.userData.parts[1].material.opacity=.28*a;PORT.userData.parts[2].material.opacity=.1*a;PORT.userData.parts[3].material.opacity=.32*a;
  for(let i=0;i<HOLE_N;i++){const p=((t*.35+rn2(i,1))%1),an=rn2(i,2)*TAU+t*.4,rr=1.2+rn2(i,3)*3.4;put(SPK,k++,PORTAL.x+Math.cos(an)*rr,.2+p*24,PORTAL.z+Math.sin(an)*rr*.8,(1-p)*1.3*a+.1)}}done(SPK,k)}
// instrumentos (medidor de radiacao, termometro, CO2) ancorados no mundo
MT.gfill=M(0x44ff66,{emissive:0x44ff66,emissiveIntensity:1});
const GAUGE=G();S.add(GAUGE);GAUGE.visible=false;
{const pn=RB(1.9,6,.4,0x2b3038,.14);pn.position.y=3.8;GAUGE.add(pn);const fc=BX(1.5,5.2,.1,0x14181e,{},false);fc.position.set(0,3.8,.22);GAUGE.add(fc);
 const fl=new THREE.Mesh(new THREE.BoxGeometry(.9,1,.14).translate(0,.5,0),MT.gfill);fl.position.set(0,1.5,.3);GAUGE.add(fl);GAUGE.userData.fill=fl;
 for(let i=0;i<9;i++){const tk=BX(i%4===0?.7:.45,.07,.1,0xf2f2f2,{},false);tk.position.set(-.55,1.5+i*.5,.3);GAUGE.add(tk)}
 const dsk=new THREE.Mesh(new THREE.CircleGeometry(.8,24),MT.trefoil);dsk.position.set(0,7.5,.12);GAUGE.add(dsk);const bk=RB(1.9,.2,.4,0x2b3038,.05);bk.position.set(0,6.9,0);GAUGE.add(bk);
 for(const sx of[-.6,.6]){const lg=BX(.3,.8,.3,0x2b3038);lg.position.set(sx,.4,0);GAUGE.add(lg)}}
const THERM=G();S.add(THERM);THERM.visible=false;MT.merc=M(0xff2a1a,{emissive:0xff2a1a,emissiveIntensity:.8});
{const bk=RB(2.2,9.4,.4,0xf4f1e4,.14);bk.position.set(0,4.5,-.3);THERM.add(bk);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.95,16,12),MT.merc);bulb.position.y=.95;THERM.add(bulb);
 const tube=new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,7.2,12),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.45,roughness:.1}));tube.position.y=4.6;THERM.add(tube);
 const mer=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,1,10).translate(0,.5,0),MT.merc);mer.position.y=1.0;THERM.add(mer);THERM.userData.mer=mer;
 for(let i=0;i<9;i++){const tk=BX(i%2?.5:.8,.08,.1,0x555555,{},false);tk.position.set(.8,1.4+i*.75,.0);THERM.add(tk)}}
const COM=G();S.add(COM);COM.visible=false;MT.cfill=M(0x6b6a70,{emissive:0x222226,emissiveIntensity:.5});
{const pn=RB(1.9,5.2,.4,0x2b3038,.14);pn.position.y=3.2;COM.add(pn);const fc=BX(1.4,4.6,.1,0x14181e,{},false);fc.position.set(0,3.2,.22);COM.add(fc);
 const fl=new THREE.Mesh(new THREE.BoxGeometry(.8,1,.14).translate(0,.5,0),MT.cfill);fl.position.set(0,1.0,.3);COM.add(fl);COM.userData.fill=fl;
 for(let i=0;i<9;i++){const tk=BX(i%4===0?.6:.4,.07,.1,0xf2f2f2,{},false);tk.position.set(-.5,1.0+i*.5,.3);COM.add(tk)}
 const lb=cvs(256,128,(x,w,h)=>{x.fillStyle='#2b3038';x.fillRect(0,0,w,h);x.fillStyle='#e8e8e8';x.font='900 84px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('CO₂',128,68)});
 const lbm=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.85),MB(0xffffff,{map:lb}));lbm.position.set(0,6.3,.22);COM.add(lbm);const dsk=RB(1.9,.2,.4,0x2b3038,.05);dsk.position.set(0,5.8,0);COM.add(dsk)}
const HAZG=G();S.add(HAZG);HAZG.visible=false;
{const tri=cvs(256,256,(x,w,h)=>{x.fillStyle='rgba(0,0,0,0)';x.fillRect(0,0,w,h);x.fillStyle='#ffd21a';x.strokeStyle='#111';x.lineWidth=16;x.beginPath();x.moveTo(128,18);x.lineTo(240,226);x.lineTo(16,226);x.closePath();x.fill();x.stroke();x.fillStyle='#111';x.font='900 140px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('!',128,150)});
 for(const [x,z,ry] of[[7,18.4,-.5],[-4.5,17.2,.4],[1.5,8.6,0]]){const g=G();g.position.set(x,0,z);g.rotation.y=ry;const sg=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),MB(0xffffff,{map:tri,transparent:true,side:THREE.DoubleSide}));sg.position.y=3.4;g.add(sg);g.add(at(BX(.14,3,.14,MT.steel),0,1.5,0));g.rotation.z=.0;HAZG.add(g)}
 for(const [x,z,rz] of[[3.4,16.3,.0],[4.6,17,.5],[2.6,17.4,1.2]]){const b=CY(.5,.5,1.2,MT.barrel,10);b.position.set(x,rz>1?.5:.6,z);b.rotation.z=rz>1?Math.PI/2:rz*.2;HAZG.add(b);const bd=new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.35,10),MT.trefoil);bd.position.copy(b.position);bd.rotation.copy(b.rotation);HAZG.add(bd)}}
const ANCH={};
const CAMFIX={
 hook:{de:{pos:[20,12,44],olhar:[0,0,12],fov:46},para:{pos:[7,3.6,28],olhar:[0,-.5,11],fov:44}},
 raizes:{de:{pos:[9,3.2,21],olhar:[1.5,.3,13.2],fov:42},para:{pos:[6,2.2,18.5],olhar:[1.5,.2,13.2],fov:40}},
 pripyat:{de:{pos:[47,14,3],olhar:[28,8,-14],fov:50},para:{pos:[45,13,-1],olhar:[28,8,-14],fov:46}},
 lobos:{de:{pos:[-11,3,27],olhar:[0,1.3,14],fov:48},para:{pos:[-7,2.4,24],olhar:[0,1.2,14],fov:44}},
 concreto:{de:{pos:[27,7,23],olhar:[8,9,2.5],fov:44},para:{pos:[22,5.5,18],olhar:[8,9,2.5],fov:40}},
 ano1000:{de:{pos:[-17,3.6,24],olhar:[-9.5,6.2,10],fov:44},para:{pos:[-14,3.2,20],olhar:[-9.5,6.2,10],fov:42}},
 rushmore:{de:{pos:[-53,27,22],olhar:[-90,24.4,-40],fov:46},para:{pos:[-56,26,17],olhar:[-90,24.4,-40],fov:46}},
 plastico:{de:{pos:[6,3.6,17],olhar:[1,.2,10.5],fov:40},para:{pos:[4,2.6,15],olhar:[1,.2,10.5],fov:36}},
 oceano:{de:{pos:[10,9,96],olhar:[0,5,60],fov:50},para:{pos:[6,7,86],olhar:[0,5,56],fov:46}},
 aviso:{de:{pos:[12,3.5,27],olhar:[4,1.8,14],fov:46},para:{pos:[9,3,23],olhar:[3.5,1.6,15],fov:42}}};
function poseAt(i,u,t){const sc=SCN[i],fixc=CAMFIX[sc.id],cm=fixc||sc.camera||{de:{pos:[40,20,50],olhar:[0,6,0],fov:46}};const a=cm.de,b=cm.para||cm.de;const e=lerp(u,sm(u),.55);
  const pos=new THREE.Vector3(lerp(a.pos[0],b.pos[0],e),lerp(a.pos[1],b.pos[1],e),lerp(a.pos[2],b.pos[2],e)),look=new THREE.Vector3(lerp(a.olhar[0],b.olhar[0],e),lerp(a.olhar[1],b.olhar[1],e),lerp(a.olhar[2],b.olhar[2],e));
  {const d=pos.distanceTo(look);if(!fixc&&look.y<30&&look.y>-1){const aer=clamp((pos.y-4)/8);const f=Math.max(1,Math.min(1+.55*sm((d-16)/36)*(.45+.55*aer),100/d));const dx=pos.x-look.x,dy=pos.y-look.y,dz=pos.z-look.z;pos.set(look.x+dx*f,look.y+dy*(1+(f-1)*.6),look.z+dz*f)}}
  const dist=pos.distanceTo(look),da=Math.min(1.6,Math.max(.25,dist/14))*.16;
  if(t!==undefined){pos.x+=Math.sin(t*.55+i)*da*1.1;pos.y+=Math.sin(t*.43+i*2)*da*.6;pos.z+=Math.cos(t*.5+i*3)*da*1.1;look.x+=Math.sin(t*.37)*da*.5;look.y+=Math.cos(t*.31)*da*.3}
  return {pos,look,fov:lerp(a.fov||46,b.fov||46,e)}}
function applyPose(p){CAM.position.copy(p.pos);CAM.fov=p.fov;CAM.setViewOffset(W,H,0,.2*H,W,H);CAM.updateProjectionMatrix();CAM.lookAt(p.look);CAM.updateMatrixWorld(true);CAM.matrixWorldInverse.copy(CAM.matrixWorld).invert()}
function anchor(key,i,sx,sy,d,Hpx,h0){if(!ANCH[key]){const p=poseAt(i,.5);applyPose(p);TV.set(sx/W*2-1,1-sy/H*2,.5).unproject(CAM).sub(CAM.position).normalize();
  const pos=CAM.position.clone().addScaledVector(TV,d);const sc=Hpx*(2*d*Math.tan(p.fov*Math.PI/360)/H)/h0;ANCH[key]={pos,sc}}return ANCH[key]}
function placeInstr(C,st){GAUGE.visible=THERM.visible=COM.visible=HAZG.visible=false;const i=st.i;
  if(C.radioatividade>0){const a=anchor('g'+i,i,850,860,20,440,8.2);GAUGE.visible=true;GAUGE.position.copy(a.pos);GAUGE.position.y=Math.max(0,a.pos.y-4*a.sc);GAUGE.scale.setScalar(a.sc);
    let lv=clamp((Math.log10(Math.max(C.radioatividade,.001))+3)/3,.04,1);if(st.id==='radio')lv=lerp(1,.03,sm(clamp(st.u/.66)));const plu=st.id==='plutonio';if(plu)lv=.97;GAUGE.userData.fill.scale.y=lv*4.6;MT.gfill.color.set(0x44ff66).lerp(hex(0xffd21a),clamp(lv*2)).lerp(hex(0xff3b2a),clamp(lv*2-1));if(plu)MT.gfill.color.set(0x9a7cff);MT.gfill.emissive.copy(MT.gfill.color);MT.gfill.emissiveIntensity=.8+.35*Math.sin(st.t*7)}
  if(C.calor>.01){const a=anchor('t'+i,i,880,720,22,560,9.4);THERM.visible=true;THERM.position.copy(a.pos);THERM.position.y=Math.max(0,a.pos.y-4.5*a.sc);THERM.scale.setScalar(a.sc);THERM.userData.mer.scale.y=.3+C.calor*6.2}
  if(SCN[i].clima&&SCN[i].clima.co2!==undefined){const a=anchor('c'+i,i,860,820,20,380,6.6);COM.visible=true;COM.position.copy(a.pos);COM.position.y=Math.max(0,a.pos.y-3*a.sc);COM.scale.setScalar(a.sc);
    const lv=clamp((C.co2-.3)/.9,.04,1);COM.userData.fill.scale.y=lv*3.9;MT.cfill.color.set(0x8a8a90).lerp(hex(0x5fbf6a),1-clamp((C.co2-.6)/.4))}
  HAZG.scale.setScalar(.7);HAZG.visible=C.rachaduras>.95&&C.lixo>0&&C.ano>=1000;
}

// ------------------------------------------------------------------ agua: tunel, rio, mar
const RVF=inst(new THREE.BoxGeometry(.18,.03,1),MB(0xffffff,{transparent:true,opacity:.8}),70);
const NRV=inst(new THREE.BoxGeometry(1,.06,1),M(0x4aa8e8,{roughness:.2,metalness:.1}),70),NRB=inst(new THREE.BoxGeometry(1,.05,1),M(0xc9b27a,{roughness:1}),70);
const rpath=z=>13+Math.sin(z*.12)*2.2;
function updWater(C,t,E){
  // mar
  let k=0;for(let i=0;i<200;i++){const x=(((rn2(i,1)*700+t*(1+rn2(i,2)*1.4)*.9)%700)+700)%700-350,z=SEAZ+3+rn2(i,3)*130;if(!vis(x,0,z,3))continue;put(SEAF,k++,x,-.55,z,1+rn2(i,4)*3,1,1+rn2(i,5)*.4)}done(SEAF,k);
  // rio antigo
  const w=1-.72*C.rios;RIVW.scale.x=10*w;RIVW.position.y=-1.5-1.2*C.rios;k=0;
  if(C.rios<.95)for(let i=0;i<70;i++){const z=(((rn2(i,1)*190+t*(2.4+rn2(i,2)*1.6))%190)+190)%190-148;if(z>SEAZ-1||(E.hideB&&z>ZCUT))continue;const x=-22+(rn2(i,3)-.5)*8.4*w;if(!vis(x,-1.4,z,2))continue;put(RVF,k++,x,-1.43-1.2*C.rios,z,1,1,.8+rn2(i,4)*1.6)}done(RVF,k);
  // rio novo
  k=0;const nw=C.rios*6.4;if(C.rios>.02){for(let j=0;j<70;j++){const z0=-42+j*84/70,z1=z0+84/70,x0=rpath(z0),x1=rpath(z1);const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)*1.25;const ang=Math.atan2(dx,dz);if(E.hideB&&z0>ZCUT)continue;if(!vis(x0,.2,z0,5))continue;
      put(NRB,k,(x0+x1)/2,.12,(z0+z1)/2,nw+1.4,1,len,ang);put(NRV,k,(x0+x1)/2,.17,(z0+z1)/2,nw,1,len,ang);k++}}done(NRV,k);done(NRB,k);
}
const FLOOD=add(new THREE.Mesh(new THREE.CircleGeometry(.5,28).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x4aa8e8,roughness:.15,metalness:.1,transparent:true,opacity:.8,depthWrite:false})));FLOOD.visible=false;FLOOD.renderOrder=3;
function updTunnel(C,t,E){
  const cut=C.corte_subsolo;TUNG.visible=cut>.01||CAM.position.y<1.2;BGRP.position.y=-9*cut;
  const ag=C.agua_metro,wl=-8.2+6.8*clamp(ag);const h=Math.max(.02,wl+8.2);TWATER.scale.y=h;TWATER.position.y=-8.2+h/2;TWATER.visible=ag>.003;TSURF.visible=ag>.003&&wl<-1.45;TSURF.position.y=wl+.01;
  MT.water.opacity=.55+.1*ag;
  const lights=C.luzes;MT.tlight.emissiveIntensity=lights*1.8;MT.tlight.color.set(lights>.05?0xffffff:0x442222);MT.tlight.emissive.set(lights>.05?0xffffff:0xaa2222);if(lights<.05)MT.tlight.emissiveIntensity=.35+.25*Math.sin(t*3);
  MT.tremW.emissiveIntensity=lights*1.3;MT.pumpL.emissive.set(C.ano<.004?0x22cc55:0xff2a1a);MT.pumpL.color.set(C.ano<.004?0x22cc55:0xff2a1a);MT.pumpL.emissiveIntensity=C.ano<.004?1:(.5+.5*Math.sin(t*4));
  TUNL.intensity=cut>.01?420*cut:0;TUNL2.intensity=cut>.01?380*cut:0;TUNL.color.set(lights>.5?0xfff4d8:0xa8d0ff);TUNL2.color.copy(TUNL.color);
  WELLW.visible=ag>.02;WELLW.position.y=C.ano<.5?-3.45+3.45*sm(clamp(ag*2.2)):-3.45+3.4*sm(ag);{const f=C.ano<.5?ag:0;FLOOD.visible=f>.03;FLOOD.scale.set(5+34*f,1,3+7*f);FLOOD.position.set(0,.14,14.5)}
  let k=0;if(TUNG.visible&&ag>.003&&wl<-1.5){for(let i=0;i<90;i++){const x=(rn2(i,1)-.5)*7.6,z=-30+rn2(i,2)*52;const dir=i%2?1:-1;const xx=((x+4.2+dir*t*.35*(.5+rn2(i,3)))%8.4+8.4)%8.4-4.2;put(TRIP,k++,xx,wl+.03,z,1+rn2(i,4)*1.5,1,1)}}done(TRIP,k);
  k=0;if(TUNG.visible&&ag>.003&&ag<.97&&wl<-1.8){for(let i=0;i<60;i++){const src=i%10,sx=(rn2(src,1)-.5)*7,sz=-4+rn2(src,2)*22;const ph=((t*1.7+i*.137)%1);const top=-1.45,bot=wl;const y=top-ph*(top-bot);put(TLEAK,k++,sx+(rn2(i,3)-.5)*.3,y,sz,1,.7+ph*.5,1)}}done(TLEAK,k);
  k=0;if(TUNG.visible&&ag>.003&&wl>-7.8){for(let i=0;i<120;i++){const ph=((t*.45+rn2(i,1))%1);const y=-8+ph*Math.max(0,wl+8);put(BUB,k++,(rn2(i,2)-.5)*7.6+Math.sin(t*2+i)*.1,y,-30+rn2(i,3)*52,.5+rn2(i,4)*1.2)}}done(BUB,k);
  k=0;const nd=Math.round(20*clamp((ag-.1)/.45));if(TUNG.visible&&wl<-1.7)for(let i=0;i<nd;i++){const ph=rn2(i,5)*TAU;const x=(rn2(i,1)-.5)*6.6+Math.sin(t*.5+ph)*.35,z=-12+rn2(i,2)*32+Math.cos(t*.4+ph)*.5;put(DUCKS,k,x,wl-.15+.06*Math.sin(t*2.3+ph),z,.8,.8,.8,ph+t*.2,Math.sin(t*1.7+ph)*.06,Math.cos(t*1.3+ph)*.05);putc(DUCKS,k++,TMPC.set(0xffffff))}
  done(DUCKS,k)}
// ------------------------------------------------------------------ render(t)
const NIGHTW=hex(0x03050f), WHITE=hex(0xffffff);
const info={sceneAt:t=>SCN[sceneIdx(t)].id};
let LASTPOSE=null;
function render(t){
  const st=stateAt(t),C=st.C,L=st.L,i=st.i,u=st.u;
  placeInstr(C,st);
  const pose=poseAt(i,u,t);applyPose(pose);LASTPOSE=pose;
  PVM.multiplyMatrices(CAM.projectionMatrix,CAM.matrixWorldInverse);FR.setFromProjectionMatrix(PVM);
  for(const g of[GAUGE,THERM,COM]){if(g.visible)g.rotation.y=Math.atan2(CAM.position.x-g.position.x,CAM.position.z-g.position.z)}
  const hora=L.hora;
  // --- ambiente
  const lum=L.ceu.r*.3+L.ceu.g*.59+L.ceu.b*.11;
  const ceu=L.ceu.clone();
  if(C.noite>0&&lum>.08)ceu.lerp(NIGHTC,C.noite*.85*clamp(lum*3));
  const hasCo2=SCN[i].clima&&SCN[i].clima.co2!==undefined;if(hasCo2)ceu.lerp(hex(0xcdb98a),.28*clamp((C.co2-.55)/.45));
  let hemi=L.hemi*(C.noite>0&&lum>.08?1-.5*C.noite:1),sol=L.sol*(C.noite>0&&lum>.08?1-.55*C.noite:1);
  const Lg=lightningAt(st);const fl=Lg?Lg.f:0;
  ceu.lerp(WHITE,fl*.5);
  const amb=clamp((hemi*.6+sol*.25)/1.4,.15,1);const night=clamp((.62-amb)/.4);
  const DENS={raizes:.12,pripyat:.1,lobos:.22,concreto:.12,ano1000:.1,plastico:.05,oceano:.6,seculos:.75,ceu:.5,reencontro:.3,aviso:.2,gatilho:.5,radio:.6,plutonio:.8,ano300:.8};const AUTM={ano1000:.75,plastico:.55,aviso:.8,rushmore:.25};
  C.dry=Math.max(C.calor,AUTM[st.id]||0);for(let q=0;q<4;q++)DRYS[q].copy(C.calor<.1&&C.dry>0?DRY_A[q]:DRY_S[q]);
  const E={noCloud:st.id==='rushmore',noAnimals:st.id==='plastico'||st.id==='ano1000',animCull:st.id==='ano1000'?11:5.5,noTrash:st.id==='plastico',dens:DENS[st.id]??1,amb,night,dusk:hora==='anoitecer'?1:0,far:L.nebF*1.05,hideB:C.corte_subsolo>.02,hide:false,sootB:new Set([0,1,2]),
    dustOn:0,portalOn:false,portalMode:false,sunVis:(hora==='dia'||hora==='dia_quente')?1:(hora==='anoitecer'?.8:0),moonVis:night>.5?1:0,plantNear:true};
  {const c=SCN[i].clima||{};const rr=c.ruina;if(rr&&typeof rr==='object'&&'de' in rr)E.dustOn=clamp(Math.abs(rr.para-rr.de)/.04)}
  E.portalOn=C.ano>=500&&SCN[i].clima&&SCN[i].clima.gente!==undefined&&C.gente>0;E.portalMode=C.ano>=500&&C.gente>0&&C.gente<.5;
  S.background.copy(ceu);S.fog.color.copy(ceu);S.fog.near=L.nebN;S.fog.far=L.nebF;
  SKYM.uniforms.hor.value.copy(ceu);SKYM.uniforms.top.value.copy(ceu).multiplyScalar(.8).lerp(hex(0x5aa4f0),clamp(lum*1.3-.1)*.22).lerp(NIGHTW,night*.5);
  SKY.position.copy(CAM.position);MW.position.copy(CAM.position);STARS.position.copy(CAM.position);
  HEMI.color.copy(ceu).lerp(WHITE,.45);HEMI.groundColor.set(0x6d7f5a).lerp(hex(0x1c2438),night*.8);HEMI.intensity=hemi*(1+1.3*night)+fl*3.5+C.corte_subsolo*.9;HEMI.groundColor.lerp(hex(0x9aa8bc),C.corte_subsolo*.8);
  SUN.intensity=sol*(1+1.2*night);SUN.color.set(0xfff1d6);
  if(hora==='anoitecer')SUN.color.set(0xffb27a);if(night>.5)SUN.color.set(0xa9b9ff);
  const el=night>.5?.95:lerp(.3,1.05,clamp((sol-.6)/1.9)),dirx=hora==='anoitecer'?.85:.5,dirz=hora==='anoitecer'?.52:.86;
  const fx=pose.look.x,fz=pose.look.z;const sx=Math.round(fx/6)*6,sz=Math.round(fz/6)*6;
  SUN.target.position.set(sx,0,sz);SUN.position.set(sx+Math.cos(el)*dirx*120,Math.sin(el)*120,sz+Math.cos(el)*dirz*120);SUN.target.updateMatrixWorld();
  FLASHL.intensity=fl*3;
  // estrelas, via lactea
  const ne=Math.floor(NST*clamp(C.estrelas));STG.setDrawRange(0,ne);STARS.visible=ne>0;MWM.opacity=clamp(C.via_lactea)*.95;MW.visible=C.via_lactea>.01;
  // materiais com tint
  {const gr=hex(0x7ec850).lerp(hex(0x5aa844),C.vegetacao*.35).lerp(hex(0xd8c070),C.calor*.9).lerp(hex(0xf4f8fc),C.neve*.8).multiplyScalar(1-.22*C.chuva);MT.grass.color.copy(gr);
   const as=hex(0x3b3f46).lerp(hex(0x585d62),clamp(C.ano/250)*.6).lerp(hex(0xe8eef4),C.neve*.6).multiplyScalar(1-.2*C.chuva);MT.asph.color.copy(as);
   MT.walk.color.set(0xb9bcc2).lerp(hex(0x8a9488),clamp(C.ano/200)*.5).lerp(hex(0xf4f8fc),C.neve*.6);MT.plaza.color.set(0xcfc7b4).lerp(hex(0x9a9a82),clamp(C.ano/200)*.5).lerp(hex(0xf4f8fc),C.neve*.6);
   MT.sand.color.set(0xe6d6a2).lerp(hex(0xf4f8fc),C.neve*.6);MT.stone.color.set(0xc8c4b8).lerp(hex(0x93a086),clamp(C.vegetacao-.5)*.5);
   MT.bronze.color.set(0x9a6b32).lerp(hex(0x4fae92),clamp(C.ano/350));MT.rail.color.set(0x2a9d5a).lerp(hex(0x8a5a30),C.ferrugem);MT.steel.color.set(0x8a97a8).lerp(hex(0x9a5a30),C.ferrugem*.8);
   MT.trem.color.set(0x2f6fd6).lerp(hex(0x6b5a48),clamp(C.ano/60));MT.barrel.color.set(0xe0b82c).lerp(hex(0x8a6a2a),clamp(C.ano/400));MT.rock.color.set(0xa59a8c).lerp(hex(0x7a8a6a),C.vegetacao*.25).lerp(hex(0xf4f8fc),C.neve*.5);
   SEAM.color.set(0x3a8ad0).lerp(hex(0x6e5a3a),0).lerp(hex(0x5aa0c8),C.neve*.2);}
  // --- atualizacoes
  GLK=0;
  updBuildings(C,E);updFacade(C);WELLG.userData.sign.visible=st.id!=='pripyat';updBridge(C);updWheel(C,t,E);updMast(C,t);updPlant(C,t,E);
  STAT.visible=true;{const g=GLASS;let k=0;if(true){for(let q=0;q<10;q++){const a=q*.7;put(g,k++,-9.7+Math.cos(a)*3.4,.45,11.6+Math.sin(a)*.9,1.8,1.9,1.8,0,0,Math.PI/2*(q%2)+.3)}}done(g,k)}
  updTrees(C,E);updGround(C,E);updTrash(C,E);updLamps(C,E);updCars(C,t,E);updPeople(C,t,E);updAnimals(C,t,E);
  updClouds(C,E);updWeather(C,t,E);updMol(hasCo2,C,t);updFire(C,t,E);updBolt(Lg);updWater(C,t,E);updTunnel(C,t,E);updPortal(C,E,t);updSunMoon(C,E,t);
  // brilhos do tunel e da usina
  if(C.corte_subsolo>.3&&C.luzes>.05&&TUNG.visible){for(const [x,y,z] of TUNG.userData.lights)glow(x,y,z,3.2,hex(0xfff0c0),.5*C.luzes)}
  if(C.reator>.02){glow(70,3.4,-30,8,hex(0x66ccff),.7*C.reator);glow(60.1,2.7,-27.5,7,hex(0xffe9a8),.5*C.reator)}
  if(C.fogo>.05){glow(1,16,9,26,hex(0xff7a22),.55*C.fogo);}
  if(E.portalOn)glow(PORTAL.x,4.3,PORTAL.z+1,16,hex(0xfff0b0),.5);
  done(GLW,GLK);
  R.render(S,CAM);
}
for(const g of[TUNG,PL,RUSH,WELLG,STAT,WHG,MASTL])g.traverse(o=>{if(o.isMesh)o.castShadow=false});
function proj(x,y,z){TV.set(x,y,z).project(CAM);return [(TV.x*.5+.5)*W,(1-(TV.y*.5+.5))*H]}
return {render,state:t=>{const s=stateAt(t);return {id:s.id,mes:SCN[s.i].mes,pilula:SCN[s.i].hud&&SCN[s.i].hud.pilula,clima:s.C}},proj,info,renderer:R,scene:S,camera:CAM};
}
