import numpy as np,json,wave
def argrelextrema(x,cmp,order=1):
    out=[]
    for i in range(order,len(x)-order):
        w=x[i-order:i+order+1]
        if np.all(x[i]<w[np.arange(len(w))!=order]) if cmp is np.less else False: out.append(i)
    return np.array(out),
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
R='/home/user/Videos-CL/mil/'
vo=json.load(open(R+'voz/words.json'))
def rd(p):
    w=wave.open(p);x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.;return x.reshape(-1,w.getnchannels()).mean(1)
vz=rd(R+'audio/voz_n.wav');SR=48000;hop=SR//200   # 5 ms
n=len(vz)//hop;E=np.sqrt((vz[:n*hop].reshape(n,hop)**2).mean(1))+1e-9
Ed=20*np.log10(E);Es=np.convolve(Ed,np.ones(5)/5,'same')
floor=np.percentile(Es,8);peak=np.percentile(Es,90);thr=floor+0.25*(peak-floor)
print('piso %.1f dB, p90 %.1f dB, limiar %.1f dB'%(floor,peak,thr))
# (a) palavras apos pausa: onset = 1o cruzamento do limiar apos silencio
a=[];A=[]
for k,w in enumerate(vo):
    i0=int(round(w['t0']*200));lo=max(0,i0-30)
    pre=Es[lo:i0-4]
    if len(pre)<10 or pre.min()>=thr-3: continue   # sem pausa antes
    # achar ultimo quadro abaixo do limiar antes de i0+30 e 1o acima depois
    seg=Es[i0-30:i0+40];above=np.where(seg>thr)[0]
    # 1o cruzamento ascendente
    cr=[j for j in range(1,len(seg)) if seg[j]>thr>=seg[j-1]]
    if not cr:continue
    j=min(cr,key=lambda j:abs(j-30));a.append((j-30)*5);A.append((w['w'],w['t0'],(j-30)*5))
a=np.array(a)
print('(a) ONSET apos pausa: n=%d |dif|<=80ms: %.1f%% <=50: %.1f%% <=150: %.1f%% mediana %.0f ms p10 %.0f p90 %.0f'%(len(a),100*(np.abs(a)<=80).mean(),100*(np.abs(a)<=50).mean(),100*(np.abs(a)<=150).mean(),np.median(a),np.percentile(a,10),np.percentile(a,90)))
print('    piores:',[(w,round(t,2),d) for w,t,d in sorted(A,key=lambda x:-abs(x[2]))[:12]])
# (b) todas as fronteiras: distancia ao vale de energia mais proximo (min local em janela 60ms)
Esm=np.convolve(Ed,np.ones(9)/9,'same')
vl=argrelextrema(Esm,np.less,order=6)[0]
d=[]
for w in vo[1:]:
    i0=int(round(w['t0']*200));c=vl[np.argmin(np.abs(vl-i0))];d.append((c-i0)*5)
d=np.array(d)
print('(b) FRONTEIRA t0 vs vale de energia mais proximo: n=%d |dif|<=80: %.1f%% <=150: %.1f%% mediana %.0f'%(len(d),100*(np.abs(d)<=80).mean(),100*(np.abs(d)<=150).mean(),np.median(d)))
# (c) cobertura: t0 cai dentro de trecho com fala? e fim de palavra com silencio
sil=[w for w in vo if Es[int(round(w['t0']*200))+10]<floor+6]
print('(c) palavras cujo t0+50ms ainda e silencio (energia<piso+6dB):',len(sil),[ (w['w'],w['t0']) for w in sil][:15])
# (d) lacunas: pausas longas (>250ms) em que ha palavra "falada" segundo words.json
gaps=[(vo[k]['t1'],vo[k+1]['t0']) for k in range(len(vo)-1) if vo[k+1]['t0']-vo[k]['t1']>0.25]
print('pausas>250ms em words.json:',len(gaps))
