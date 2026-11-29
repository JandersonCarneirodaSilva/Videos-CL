import numpy as np,json,wave,re,unicodedata,subprocess
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
R='/home/user/Videos-CL/mil/'
cap=np.load(S+'dec.npz')['cap'].astype(np.int16)   # y1100..1290 step2, x step2, BGR
G=json.load(open(R+'legendas/legendas.json'))['grupos']
vo=json.load(open(R+'voz/words.json'))
wh=json.load(open(R+'qa/whisper_words.json'))
b,g,r=cap[...,0],cap[...,1],cap[...,2]
yel=((r>225)&(g>200)&(b<90));blu=((r>100)&(r<160)&(g>195)&(b>235))
m=yel|blu
N=len(m)
# texto branco/amarelo/azul: pixels claros (>235 todos) tb, p/ extensao da legenda
wht=(r>235)&(g>235)&(b>235)
anyc=m|wht
print('quadros',N)
# 1) legenda renderizada vs legendas.json (onset do destaque)
sig=m.reshape(N,m.shape[1],-1,5).any(3).sum(1)
d=np.r_[0,np.abs(np.diff(sig.astype(float),axis=0)).sum(1)]
words=[(gi,k,w) for gi,gr in enumerate(G) for k,w in enumerate(gr['words'])]
offs=[]
for gi,k,w in words:
    i0=int(round(w['t0']*30));lo,hi=max(1,i0-6),min(N,i0+9);seg=d[lo:hi]
    if seg.max()<8:offs.append(None);continue
    offs.append((lo+int(np.argmax(seg>=0.5*seg.max()))-i0)*33.3)
v=np.array([o for o in offs if o is not None])
print('RENDER: palavras',len(words),'transicao detectada',len(v),'mediana %.0f p10 %.0f p90 %.0f min %.0f max %.0f ms'%(np.median(v),np.percentile(v,10),np.percentile(v,90),v.min(),v.max()))
print('  fora de +-80ms:',int((np.abs(v)>80).sum()),'  fora de +-100:',int((np.abs(v)>100).sum()))
# legendas.json vs words.json
lw=[w for _,_,w in words]
dd=[]
for w in lw:
    c=[x for x in vo if x['w'].strip(',.?!').lower()==w['w'].strip(',.?!').lower() and abs(x['t0']-w['t0'])<0.5]
    if c:dd.append((w['t0']-c[0]['t0'])*1000)
print('legendas.json vs words.json: n',len(dd),'de',len(lw),'max |dif| %.0f ms'%max(abs(x) for x in dd))
# 2) faixa/margens/sobreposicao
ov=[(a['i'],b2['i']) for a,b2 in zip(G,G[1:]) if a['end']>b2['start']+1e-6]
print('grupos',len(G),'sobreposicao:',ov,'largura max',max(x['width'] for x in G))
ys=np.where(anyc.any((0,2)))[0];xs=np.where(m.any((0,1)))[0]
print('destaque y de',1100+ys.min()*2,'a',1100+ys.max()*2,'(faixa 1118-1268) x de',xs.min()*2,'a',xs.max()*2)
# colunas extremas por quadro com destaque: margem
tot=m.sum((1,2));has=tot>60
L_=np.array([np.where(m[i].any(0))[0].min()*2 for i in range(N) if has[i]]);R_=np.array([np.where(m[i].any(0))[0].max()*2 for i in range(N) if has[i]])
print('  x min dos destaques por quadro: %d ; x max: %d (1080)'%(L_.min(),R_.max()))
gw=max(x['width'] for x in G);print('  maior grupo',max(G,key=lambda x:x['width'])['text'],gw)
# 3) words.json vs voz real
def rd(p):
    w=wave.open(p);x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.;return x.reshape(-1,w.getnchannels()).mean(1)
vz=rd(R+'audio/voz_n.wav');SR=48000
hop=SR//100  # 10 ms
n=len(vz)//hop;E=np.sqrt((vz[:n*hop].reshape(n,hop)**2).mean(1))+1e-9
Ed=20*np.log10(E);Es=np.convolve(Ed,np.ones(3)/3,'same')
thr=np.percentile(Es[Es>-70],35)
dif=np.r_[0,np.diff(Es)]
res=[]
for w in vo:
    i0=int(round(w['t0']*100));lo,hi=max(1,i0-20),min(n,i0+21)
    seg=dif[lo:hi];k=lo+int(np.argmax(seg))
    prev=Es[max(0,i0-25):max(0,i0-8)]
    res.append(((k-i0)*10,float(seg.max()),bool(len(prev) and prev.min()<thr and Es[i0:i0+12].max()>thr)))
dE=np.array([x[0] for x in res]);pause=np.array([x[2] for x in res]);strong=np.array([x[1]>3 for x in res])
print('ENERGIA (voz_n.wav): palavras',len(vo))
for nm_,sel in (('todas',np.ones(len(vo),bool)),('apos pausa (onset limpo)',pause),('onset forte (>3 dB/10ms)',strong)):
    a=dE[sel];print('  %-26s n=%3d  |dif|<=80ms: %.1f%%  <=150ms: %.1f%%  mediana %.0f ms'%(nm_,sel.sum(),100*(np.abs(a)<=80).mean(),100*(np.abs(a)<=150).mean(),np.median(a)))
# 4) whisper vs words.json
nm=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
j=0;dw=[];det=[]
for w in vo:
    for k in range(j,min(j+4,len(wh))):
        if nm(wh[k]['w'])==nm(w['w']):
            dw.append((wh[k]['t0']-w['t0'])*1000);det.append((w['w'],w['t0'],wh[k]['t0']));j=k+1;break
dw=np.array(dw)
print('WHISPER (MP4) vs words.json: casadas %d/%d  |dif|<=80: %.1f%%  <=150: %.1f%%  <=250: %.1f%%  mediana %.0f p10 %.0f p90 %.0f ms'%(len(dw),len(vo),100*(np.abs(dw)<=80).mean(),100*(np.abs(dw)<=150).mean(),100*(np.abs(dw)<=250).mean(),np.median(dw),np.percentile(dw,10),np.percentile(dw,90)))
bad=[(a,round(b,2),round(c,2)) for (a,b,c),x in zip(det,dw) if abs(x)>200]
print('  piores (>200ms):',bad[:30])
# 5) cues vs palavras: t do cue vs t0 de palavra mais proxima
T=json.load(open(R+'timeline.json'))
print('CUES: cue.t - t0 da palavra mais proxima (ms) [adesivo/numero]')
rows=[]
for c in T['cues']:
    if c['tipo'] in('adesivo','numero_grande'):
        wd=min(vo,key=lambda w:abs(w['t0']-c['t']));rows.append((c['t'],c.get('texto'),wd['w'],round((c['t']-wd['t0'])*1000)))
dv=np.array([r_[3] for r_ in rows])
print('  n',len(rows),'|dif|<=80ms:',int((np.abs(dv)<=80).sum()),' <=150ms:',int((np.abs(dv)<=150).sum()),'max',np.abs(dv).max())
for r_ in rows:
    if abs(r_[3])>80:print('  ',r_)
