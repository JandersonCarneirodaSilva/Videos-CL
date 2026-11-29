import numpy as np,json
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
M=np.load(S+'skin.npy');N=len(M)
T=json.load(open('/home/user/Videos-CL/mil/timeline.json'))
# mudanca em relacao a 3 quadros antes (movimento continuo pequeno -> baixo; troca de pose -> alto)
ch=np.zeros(N)
for i in range(3,N):
    a,b=M[i],M[i-3];ch[i]=np.abs(a-b).sum()/(np.maximum(a.sum(),b.sum())+50)
thr=0.35
ev=[i for i in range(3,N) if ch[i]>thr and ch[i]>=ch[max(0,i-3):i+4].max()]
# funde eventos a <5 quadros
ev2=[]
for i in ev:
    if not ev2 or i-ev2[-1]>=5:ev2.append(i)
t=np.array(ev2)/30
print('trocas de pose detectadas no video:',len(t),' media 1 troca a cada %.2f s'%(134/len(t)))
gaps=np.diff(np.r_[0,t,134]);print('maior permanencia sem troca: %.2f s'%gaps.max(),'em %.1f'%np.r_[0,t][np.argmax(gaps)])
print('top permanencias',[(round(float(np.r_[0,t][i]),1),round(float(gaps[i]),2)) for i in np.argsort(-gaps)[:8]])
print('permanencias >2.4s:',[(round(float(np.r_[0,t][i]),1),round(float(gaps[i]),2)) for i in range(len(gaps)) if gaps[i]>2.4])
print('media entre trocas %.2f s  mediana %.2f'%(gaps.mean(),np.median(gaps)))
# comparacao com timeline: cada troca da timeline tem evento detectado em +-0.2s?
tl=[g['t0'] for g in T['gestos'][1:]]
hit=sum(1 for x in tl if np.min(np.abs(t-x))<0.25)
print('t0 de gestos da timeline com troca visivel no video (+-0,25 s): %d/%d'%(hit,len(tl)))
extra=[round(float(x),1) for x in t if np.min(np.abs(np.array(tl)-x))>0.25]
print('trocas no video SEM gesto na timeline:',len(extra),extra[:40])
