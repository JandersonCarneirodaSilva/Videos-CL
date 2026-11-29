import numpy as np,json
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
cap=np.load(S+'dec.npz')['cap'].astype(np.int16)
L=json.load(open('pulo/legendas/legendas.json'));G=L['grupos']
vo=json.load(open('pulo/voz/words.json'))
b,g,r=cap[...,0],cap[...,1],cap[...,2]
m=((r>225)&(g>200)&(b<90))|((r>100)&(r<160)&(g>195)&(b>235))
N=len(m)
# per-column-bin signature
sig=m.reshape(N,m.shape[1],-1,5).any(3).sum(1)  # (N, 108 bins) counts
d=np.r_[0,np.abs(np.diff(sig.astype(float),axis=0)).sum(1)]
tot=m.sum((1,2))
# word onsets: first frame in [i0-6,i0+8] where d > 25% of max d in that window and >= 8
offs=[];firstw=[]
words=[(gi,k,w) for gi,gr in enumerate(G) for k,w in enumerate(gr['palavras'])]
for gi,k,w in words:
    i0=int(round(w['t0']*30))
    lo,hi=max(1,i0-6),min(N,i0+9)
    seg=d[lo:hi]
    if seg.max()<8: offs.append(None);continue
    on=lo+int(np.argmax(seg>=0.5*seg.max()))
    offs.append((on-i0)*33.3)
v=np.array([o for o in offs if o is not None])
print('palavras',len(words),'com transicao detectada',len(v))
print('onset destaque - t0 (ms): mediana %.0f p10 %.0f p90 %.0f min %.0f max %.0f'%(np.median(v),np.percentile(v,10),np.percentile(v,90),v.min(),v.max()))
print('fora de +-80 ms:',int((np.abs(v)>80).sum()),' fora de +-100:',int((np.abs(v)>100).sum()))
bad=[(words[i][2]['w'],round(words[i][2]['t0'],2),o) for i,o in enumerate(offs) if o is not None and abs(o)>80]
print(bad[:20])
# aparecer/sumir do grupo: primeiro/ultimo quadro com texto de destaque
ap=[];su=[]
for gr in G:
    i0=int(round(gr['exibir_t0']*30));i1=int(round(gr['exibir_t1']*30))
    seg=np.where(tot[max(0,i0-6):i1+8]>60)[0]
    if len(seg)==0:continue
    ap.append((max(0,i0-6)+seg[0]-i0)*33.3); su.append((max(0,i0-6)+seg[-1]+1-i1)*33.3)
print('grupo aparece vs exibir_t0 (ms): mediana %.0f min %.0f max %.0f ; some vs exibir_t1: mediana %.0f min %.0f max %.0f'%(np.median(ap),min(ap),max(ap),np.median(su),min(su),max(su)))
# legendas.json vs words.json
wj=[w for w in vo]
lw=[w for _,_,w in words]
print('n words.json',len(wj),'n legenda',len(lw))
dd=[]
import re
for w in lw:
    c=[x for x in wj if x['w'].strip(',.?!').lower()==w['w'].strip(',.?!').lower() and abs(x['t0']-w['t0'])<0.5]
    if c:dd.append((w['t0']-c[0]['t0'])*1000)
print('legendas.json t0 - words.json t0 (ms): n',len(dd),'max abs',max(abs(x) for x in dd))
# texto na faixa: pixels yellow/blue fora do y 1118-1268 ?
ys=np.where(m.any((0,2)))[0]
print('linhas (y) com destaque: de',1100+ys.min()*2,'a',1100+ys.max()*2)
xs=np.where(m.any((0,1)))[0]
print('x destaque de',xs.min()*2,'a',xs.max()*2)
