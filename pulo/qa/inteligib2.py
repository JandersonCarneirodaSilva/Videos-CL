import numpy as np,wave,json
def L(n):
    w=wave.open('/home/user/Videos-CL/pulo/audio/'+n+'.wav');x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.
    return x.reshape(-1,w.getnchannels()).mean(1)
v=L('voz_n');bed=L('_bed');n=min(len(v),len(bed));v=v[:n];bed=bed[:n]
def f(x):
    X=np.fft.rfft(x);fr=np.fft.rfftfreq(len(x),1/48000);X[(fr<300)|(fr>3400)]=0;return np.fft.irfft(X,len(x))
W=4800
def rms(x):
    k=len(x)//W;return np.sqrt((x[:k*W].reshape(k,W)**2).mean(1))+1e-9
V=rms(f(v));B=rms(f(bed))
words=json.load(open('/home/user/Videos-CL/pulo/voz/words.json'))
fala=np.zeros(len(V),bool)
for w in words:
    fala[int(w['t0']*10):int(np.ceil(w['t1']*10))]=True
fala&=V>0.01
r=20*np.log10(V/B)
print('janelas com fala (words.json, voz>0,01)',fala.sum())
rf=r[fala]
print('voz/bed 300-3400 Hz: mediana %.1f p5 %.1f min %.1f dB; <10 dB: %d; <6 dB: %d; <3 dB: %d'%(np.median(rf),np.percentile(rf,5),rf.min(),(rf<10).sum(),(rf<6).sum(),(rf<3).sum()))
idx=np.where(fala)[0];idx=idx[np.argsort(r[idx])][:10]
print('piores:',[(round(i*0.1,1),round(float(r[i]),1)) for i in sorted(idx)])
T=json.load(open('/home/user/Videos-CL/pulo/timeline.json'))
for c in T['cenas']:
    m=fala&(np.arange(len(V))*0.1>=c['t0'])&(np.arange(len(V))*0.1<c['t1'])
    print(c['id'],'mediana %.1f min %.1f'%(np.median(r[m]),r[m].min()))
