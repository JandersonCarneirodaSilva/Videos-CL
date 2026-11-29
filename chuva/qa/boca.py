import json,numpy as np
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
d=np.load(S+'dec.npz');crop=d['crop'].astype(np.float32).mean(3)  # y1330.., x100..
env=np.array(json.load(open('chuva/voz/env.json')));env=env if len(env)>=1716 else np.pad(env,(0,1716-len(env)))
P=json.load(open('assets/personagem/poses.json'))['poses']
T=json.load(open('chuva/timeline.json'))
pose_at=lambda t:next(g['pose'] for g in T['gestos'] if g['t0']<=t<g['t1']) if t<57.2 else 'tchau'
print('env len',len(env),'max',env.max())
def box(cx,cy,w=150,h=90):
    return slice(cy-1330-h//2,cy-1330+h//2),slice(cx-100-w//2,cx-100+w//2)
def corr(a,b):
    return float(np.corrcoef(a,b)[0,1])
res={}
N=1716
diff=np.zeros((N,3))
for i in range(1,N):
    p=P[pose_at(i/30)]
    s=p['escala_aplicada']
    mx=300+(p['boca']['cx']-p['centro_do_rosto']['x'])*s
    my=1440+(p['boca']['cy']-p['centro_do_rosto']['y'])*s
    for k,(cx,cy) in enumerate([(int(mx),int(my)),(300,1440),(300,1650)]):
        ys,xs=box(cx,cy)
        diff[i,k]=np.abs(crop[i][ys,xs]-crop[i-1][ys,xs]).mean()
e=env[:N]
for k,n in enumerate(['boca prevista','hint (300,1440)','camisa/controle']):
    print(n,'corr diff~env',round(corr(diff[1:,k],e[1:]),3), 'corr com env suavizado 3q',round(corr(diff[1:,k],np.convolve(e,np.ones(3)/3,'same')[1:]),3))
# lag scan boca prevista
for lag in range(-4,5):
    print(lag,round(corr(diff[5:-5,0],np.roll(e,lag)[5:-5]),3),end=' | ')
print()
# only frames with no pose change (>=0.3s from gesture boundary)
bound=[g['t0'] for g in T['gestos']]
ok=np.array([min(abs(i/30-b) for b in bound)>0.4 for i in range(N)])
print('frames estaveis',ok.sum(),'corr boca',round(corr(diff[ok,0],e[ok]),3),'ctrl',round(corr(diff[ok,2],e[ok]),3))
# fala vs silencio
fala=e>0.15
print('diff medio fala',diff[ok&fala,0].mean(),'silencio',diff[ok&~fala,0].mean(), 'n',(ok&fala).sum(),(ok&~fala).sum())
print('controle fala',diff[ok&fala,2].mean(),'sil',diff[ok&~fala,2].mean())
# media por pose
for pn in sorted(set(g['pose'] for g in T['gestos'])):
    idx=[i for i in range(1,N) if pose_at(i/30)==pn and ok[i]]
    if len(idx)>10: print(pn,len(idx),'corr',round(corr(diff[idx,0],e[idx]),2))
np.save(S+'diff.npy',diff)
