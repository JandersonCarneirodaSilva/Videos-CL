import numpy as np,json,wave
A='/home/user/Videos-CL/pulo/audio/'
def L(n):
    w=wave.open(A+n+'.wav');ch=w.getnchannels();sw=w.getsampwidth();raw=w.readframes(w.getnframes())
    if sw==2:x=np.frombuffer(raw,np.int16)/32768.
    elif sw==4:x=np.frombuffer(raw,np.int32)/2147483648.
    else:raise SystemExit('sw %d'%sw)
    return x.reshape(-1,ch).mean(1)
v=L('voz_n');ch=L('ambiente');mu=L('musica_duck');sx=L('sfx')
n=max(len(ch),len(v),len(mu),len(sx));ch,v,mu,sx=[np.pad(x,(0,n-len(x))) for x in (ch,v,mu,sx)]
def f(x):
    X=np.fft.rfft(x);fr=np.fft.rfftfreq(len(x),1/48000);X[(fr<300)|(fr>3400)]=0
    return np.fft.irfft(X,len(x))
W=int(0.1*48000)
def rms(x):
    k=len(x)//W;return 20*np.log10(np.sqrt((x[:k*W].reshape(k,W)**2).mean(1))+1e-9)
V=rms(f(v));parts={'ambiente':rms(f(ch)),'musica':rms(f(mu)),'sfx':rms(f(sx))}
R=rms(f(ch+mu+sx))
fala=V>np.percentile(V,95)-22
print('janelas de fala',fala.sum(),'de',len(V))
snr=V-R
print('razao voz/resto (300-3400Hz) em fala: media %.1f dB, mediana %.1f, p5 %.1f, min %.1f'%(snr[fala].mean(),np.median(snr[fala]),np.percentile(snr[fala],5),snr[fala].min()))
for k,x in parts.items():print(' voz/',k,'mediana %.1f dB  p5 %.1f'%(np.median((V-x)[fala]),np.percentile((V-x)[fala],5)))
print('%% janelas de fala com voz/resto <6 dB: %.1f ; <3 dB: %.1f ; <0 dB: %.1f'%tuple(100*(snr[fala]<x).mean() for x in (6,3,0)))
# piores janelas e culpado
idx=np.where(fala)[0];bad=idx[np.argsort(snr[idx])[:25]]
for i in sorted(bad):
    cul=max(parts,key=lambda k:parts[k][i])
    print(f'  t={i*0.1:5.1f}s razao={snr[i]:+5.1f} dB culpado={cul} (amb {parts["ambiente"][i]:.0f} musica {parts["musica"][i]:.0f} sfx {parts["sfx"][i]:.0f} voz {V[i]:.0f})')
# por cena
T=json.load(open('/home/user/Videos-CL/pulo/timeline.json'))
for c in T['cenas']:
    m=fala&(np.arange(len(V))*0.1>=c['t0'])&(np.arange(len(V))*0.1<c['t1'])
    print(c['id'],'razao media %.1f dB'%snr[m].mean())
