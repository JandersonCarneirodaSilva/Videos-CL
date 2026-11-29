import numpy as np,json
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
cap=np.load(S+'dec.npz')['cap'].astype(np.int16)   # y1100..1290 step2, x step2, BGR
L=json.load(open('chuva/legendas/legendas.json'));G=L['grupos']
b,g,r=cap[...,0],cap[...,1],cap[...,2]
yel=((r>225)&(g>200)&(b<90));blu=((r>100)&(r<160)&(g>195)&(b>235))
ny=yel.sum((1,2));nb=blu.sum((1,2));N=len(ny)
ey=np.zeros(N);eb=np.zeros(N)
for gr in G:
    for w in gr['palavras']:
        i0,i1=int(round(w['t0']*30)),int(round(w['t1']*30))
        (eb if w['chave'] else ey)[i0:i1]=1
ob=(nb>120).astype(float);oy=(ny>120).astype(float)
print('quadros: amarelo esperado',int(ey.sum()),'obs',int(oy.sum()),'| azul esperado',int(eb.sum()),'obs',int(ob.sum()))
for nm,e,o in (('amarelo',ey,oy),('azul',eb,ob),('qualquer',np.clip(ey+eb,0,1),np.clip(oy+ob,0,1))):
    best=max(range(-8,9),key=lambda k:(np.roll(o,-k)==e).mean())
    print(nm,'melhor atraso obs-esp:',best*33.3,'ms; concordancia %.3f (lag0 %.3f)'%((np.roll(o,-best)==e).mean(),(o==e).mean()))
# onset de cada palavra: primeiro quadro em que qualquer destaque aparece/muda de centroide
cx=np.zeros(N)
for i in range(N):
    m=(yel[i]|blu[i])
    xs=np.where(m.any(0))[0]
    cx[i]=xs.mean() if len(xs)>20 else np.nan
lat=[]
words=[w for gr in G for w in gr['palavras']]
for w in words:
    i0=int(round(w['t0']*30))
    # esperado: destaque aparece (valor nao-nan) e centroide em torno da palavra durante [t0,t1]; medir 1o quadro >= i0-6 com destaque ativo e com centroide estavel
    seg=[(i,(yel[i]|blu[i]).sum()) for i in range(max(0,i0-6),min(N,i0+9))]
    on=next((i for i,c in seg if c>120),None)
    lat.append(None if on is None else (on-i0)*33.3)
v=[x for x in lat if x is not None]
print('palavras',len(words),'com destaque achado',len(v),'latencia (ms) mediana',np.median(v),'p90',np.percentile(v,90),'max',max(v),'min',min(v))
print('latencia >80ms:',sum(1 for x in v if x>80),' <-80ms:',sum(1 for x in v if x<-80))
# sobreposicao/intervalos nos grupos
ov=[(a['id'],b['id']) for a,b in zip(G,G[1:]) if a['exibir_t1']>b['exibir_t0']+1e-6]
print('sobreposicao de grupos:',ov)
print('largura max %.0f; esq_min %.0f dir_max %.0f (margem lateral 1080)'%(max(x['largura_px'] for x in G),L['estatisticas']['esq_min'],L['estatisticas']['dir_max']))
# legenda x voz real (whisper)
wh=json.load(open('chuva/qa/whisper_words.json'))
vo=json.load(open('chuva/voz/words.json'))
print('whisper n',len(wh),'words.json n',len(vo))
import re,unicodedata
nm=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
# casar palavras iguais em ordem
j=0;d=[]
for w in vo:
    for k in range(j,min(j+4,len(wh))):
        if nm(wh[k]['w'])==nm(w['w']) and nm(w['w']) not in ('e','o','a'):
            d.append((wh[k]['t0']-w['t0'])*1000);j=k+1;break
print('whisper-vs-words.json (inicio) n=%d mediana %.0f ms p10 %.0f p90 %.0f'%(len(d),np.median(d),np.percentile(d,10),np.percentile(d,90)))
