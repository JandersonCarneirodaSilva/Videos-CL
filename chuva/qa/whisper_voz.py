import subprocess,numpy as np,json,sys
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8')
for name,path in [('voz_pura','/home/user/Videos-CL/chuva/voz/voz_completa.mp3'),('mix_final.wav','/home/user/Videos-CL/chuva/audio/final.wav')]:
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-vn','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.float32)
    seg,_=m.transcribe(a,language='pt',beam_size=5)
    print(name,':',' '.join(s.text.strip() for s in seg));print()
