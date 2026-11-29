import json,numpy as np
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
R='/home/user/Videos-CL/mil/'
crop=np.load(S+'dec.npz')['crop'].astype(np.float32)   # y1330..1730,x100..520 gray
N=len(crop)
env=np.array(json.load(open(R+'voz/env.json')));env=np.pad(env,(0,max(0,N-len(env))))[:N]
T=json.load(open(R+'timeline.json'))
bound=[g['t0'] for g in T['gestos']]
ok=np.array([min(abs(i/30-b) for b in bound)>0.35 for i in range(N)])
def sl(cx,cy,w,h):return slice(cy-1330-h//2,cy-1330+h//2),slice(cx-100-w//2,cx-100+w//2)
def metric(cx,cy,w=130,h=70):
    ys,xs=sl(cx,cy,w,h);b=crop[:,ys,xs]
    return b.reshape(N,-1).std(1)
c=lambda a,b:float(np.corrcoef(a,b)[0,1])
print('N',N,'env len',len(json.load(open(R+'voz/env.json'))),'env max',env.max())
for name,(cx,cy) in {'boca y1460':(300,1460),'boca y1478':(300,1478),'boca y1495':(300,1495),'olhos (300,1400)':(300,1400),'peito (300,1700)':(300,1700),'fundo (500,1400)':(500,1400)}.items():
    std=metric(cx,cy);sd=np.r_[0,np.abs(np.diff(std))]
    print(f'{name:20s} corr(std,env)={c(std[ok],env[ok]):+.2f} corr(|dstd|,env)={c(sd[ok],env[ok]):+.2f}')
std=metric(300,1478);stdc=metric(300,1700)
rows=[]
for g in T['gestos']:
    i0,i1=int(g['t0']*30)+8,int(g['t1']*30)-3
    if i1-i0<12:continue
    e=env[i0:i1];s=std[i0:i1];sc=stdc[i0:i1]
    if e.std()<1e-3:continue
    rows.append((g['t0'],g['pose'],c(s,e),c(sc,e)))
cs=np.array([r[2] for r in rows]);cc=np.array([r[3] for r in rows])
print('poses (>=12 quadros) %d: mediana corr boca %.2f | controle peito %.2f | corr>=0.3: %d (%.0f%%) | <0: %d'%(len(rows),np.median(cs),np.median(cc),(cs>=.3).sum(),100*(cs>=.3).mean(),(cs<0).sum()))
print('fracos (<0.3):',[(round(r[0],1),r[1],round(r[2],2)) for r in rows if r[2]<0.3])
fala=env>0.15
print('std boca fala %.1f silencio %.1f | controle fala %.1f silencio %.1f'%(std[ok&fala].mean(),std[ok&~fala].mean(),stdc[ok&fala].mean(),stdc[ok&~fala].mean()))
