import subprocess,numpy as np,json
from faster_whisper import WhisperModel
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
raw=subprocess.run(['ffmpeg','-v','error','-i',V,'-vn','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8')
seg,_=m.transcribe(a,language='pt',word_timestamps=True,vad_filter=False,beam_size=5)
W=[]
for s in seg:
    for w in s.words:W.append({'w':w.word.strip(),'t0':round(w.start,2),'t1':round(w.end,2)})
json.dump(W,open('/home/user/Videos-CL/mil/qa/whisper_words.json','w'),ensure_ascii=False,indent=0)
print(' '.join(x['w'] for x in W))
