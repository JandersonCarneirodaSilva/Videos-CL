import numpy as np,json
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
cap=np.load(S+'dec.npz')['cap'].astype(np.int16)
G=json.load(open('/home/user/Videos-CL/mil/legendas/legendas.json'))['grupos']
b,g,r=cap[...,0],cap[...,1],cap[...,2]
yel=((r>225)&(g>200)&(b<90));blu=((r>100)&(r<160)&(g>195)&(b>235))
ny=yel.sum((1,2));nb=blu.sum((1,2));N=len(ny)
ey=np.zeros(N);eb=np.zeros(N)
for gr in G:
    for w in gr['words']:
        i0,i1=int(round(w['t0']*30)),int(round(w['t1']*30))
        (eb if w['key'] else ey)[i0:i1]=1
oy=(ny>120).astype(float);ob=(nb>120).astype(float)
print('quadros amarelo esperado',int(ey.sum()),'obs',int(oy.sum()),'| azul esp',int(eb.sum()),'obs',int(ob.sum()))
for nm,e,o in (('amarelo',ey,oy),('azul',eb,ob),('qualquer',np.clip(ey+eb,0,1),np.clip(oy+ob,0,1))):
    best=max(range(-8,9),key=lambda k:(np.roll(o,-k)==e).mean())
    print(nm,'melhor atraso obs-esp: %.0f ms; concordancia %.3f (lag0 %.3f)'%(best*33.3,(np.roll(o,-best)==e).mean(),(o==e).mean()))
# destaque por palavra: centroide x do amarelo/azul; salto
cx=np.full(N,np.nan)
for i in range(N):
    mm=yel[i]|blu[i];xs=np.where(mm.any(0))[0]
    if len(xs)>10:cx[i]=xs.mean()
lat=[];first=[]
for gr in G:
    for k,w in enumerate(gr['words']):
        i0=int(round(w['t0']*30))
        lo,hi=max(1,i0-6),min(N-1,i0+9)
        if k==0:
            on=next((i for i in range(lo,hi) if (ny[i]+nb[i])>120),None)
        else:
            seg=[abs(cx[i]-cx[i-1]) if not(np.isnan(cx[i]) or np.isnan(cx[i-1])) else 0 for i in range(lo,hi)]
            on=lo+int(np.argmax(seg)) if max(seg)>15 else None
        if on is not None:lat.append((on-i0)*33.3)
lat=np.array(lat)
print('onset do destaque - t0 (centroide/aparicao): n=%d mediana %.0f p10 %.0f p90 %.0f min %.0f max %.0f; |x|>80ms: %d (%.1f%%)'%(len(lat),np.median(lat),np.percentile(lat,10),np.percentile(lat,90),lat.min(),lat.max(),(np.abs(lat)>80).sum(),100*(np.abs(lat)>80).mean()))
