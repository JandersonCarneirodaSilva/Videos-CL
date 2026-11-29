import numpy as np,wave,json
R='/home/user/Videos-CL/mil/'
w=wave.open(R+'audio/voz_n.wav');x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.;x=x.reshape(-1,w.getnchannels()).mean(1);SR=48000
hop=SR//50
n=len(x)//hop;E=20*np.log10(np.sqrt((x[:n*hop].reshape(n,hop)**2).mean(1))+1e-9)
wj=json.load(open(R+'voz/words.json'))
def show(t0,t1):
    print('janela %.2f-%.2f  (palavras words.json: %s)'%(t0,t1,' '.join('%s@%.2f'%(w['w'],w['t0']) for w in wj if t0<=w['t0']<=t1)))
    s=''
    for i in range(int(t0*50),int(t1*50)):
        s+='#' if E[i]>-35 else ('+' if E[i]>-50 else '.')
    print('   ',s,'(1 char=20ms)')
for a,b in [(11.9,13.5),(52.9,54.4),(69.1,70.2),(132.2,133.5),(33.0,33.9),(35.2,35.9)]:show(a,b)
