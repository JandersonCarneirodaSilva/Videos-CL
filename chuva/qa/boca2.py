import json,numpy as np
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
d=np.load(S+'dec.npz');crop=d['crop'].astype(np.float32)
env=np.array(json.load(open('chuva/voz/env.json')));env=np.pad(env,(0,1716-len(env)))[:1716]
T=json.load(open('chuva/timeline.json'));N=1716
bound=[g['t0'] for g in T['gestos']]
ok=np.array([min(abs(i/30-b) for b in bound)>0.35 for i in range(N)])
def sl(cx,cy,w,h):return slice(cy-1330-h//2,cy-1330+h//2),slice(cx-100-w//2,cx-100+w//2)
def metric(cx,cy,w=130,h=70):
    ys,xs=sl(cx,cy,w,h);b=crop[:,ys,xs]
    dif=np.r_[0,np.abs(b[1:]-b[:-1]).mean((1,2,3))]
    # openness: std of luminance inside box
    g=b.mean(3);std=g.reshape(N,-1).std(1)
    return dif,std
c=lambda a,b:float(np.corrcoef(a,b)[0,1])
for name,(cx,cy) in {'boca (300,1478)':(300,1478),'rosto/olhos (300,1400)':(300,1400),'hint (300,1440)':(300,1440),'peito (300,1700)':(300,1700),'fundo (500,1400)':(520,1400)}.items():
    dif,std=metric(cx,cy)
    # remove slow trends: high-pass std by subtracting 15-frame median? use diff of std
    sd=np.r_[0,np.abs(np.diff(std))]
    print(f'{name:24s} corr(dif,env)={c(dif[ok],env[ok]):+.2f} corr(std,env)={c(std[ok],env[ok]):+.2f} corr(|dstd|,env)={c(sd[ok],env[ok]):+.2f}')
# per-pose within-pose correlation using std detrended
dif,std=metric(300,1478)
ctl,stdc=metric(300,1700)
rows=[]
for g in T['gestos']:
    i0,i1=int(g['t0']*30)+8,int(g['t1']*30)-3
    if i1-i0<12:continue
    e=env[i0:i1];s=std[i0:i1];sc=stdc[i0:i1]
    if e.std()<1e-3:continue
    rows.append((g['t0'],g['pose'],c(s,e),c(sc,e),c(dif[i0:i1],e)))
    print(f"{g['t0']:5.1f} {g['pose']:18s} corr(std boca,env)={c(s,e):+.2f} ctrl={c(sc,e):+.2f} corr(dif)={c(dif[i0:i1],e):+.2f}")
print('mediana within-pose std corr',np.median([r[2] for r in rows]),'ctrl',np.median([r[3] for r in rows]),'dif',np.median([r[4] for r in rows]))
fala=env>0.15
print('std boca fala',std[ok&fala].mean(),'silencio',std[ok&~fala].mean(),'ctrl',stdc[ok&fala].mean(),stdc[ok&~fala].mean())
