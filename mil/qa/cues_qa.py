import json,re,unicodedata
R='/home/user/Videos-CL/mil/'
vo=json.load(open(R+'voz/words.json'));wh=json.load(open(R+'qa/whisper_words.json'))
T=json.load(open(R+'timeline.json'))
nm=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
# mapa words.json -> whisper t0
j=0;mp={}
for i,w in enumerate(vo):
    for k in range(j,min(j+4,len(wh))):
        if nm(wh[k]['w'])==nm(w['w']):mp[i]=wh[k]['t0'];j=k+1;break
big=0
for c in T['cues']:
    if c['tipo'] not in('adesivo','numero_grande'):continue
    i=min(range(len(vo)),key=lambda i:abs(vo[i]['t0']-c['t']))
    ctx=' '.join(w['w'] for w in vo[max(0,i-1):i+3])
    wt=mp.get(i);d=None if wt is None else round((c['t']-wt)*1000)
    print('%7.3f %-14s %-22s palavra "%s" [%s]  vs whisper: %s ms'%(c['t'],c['tipo'][:6],c['texto'],vo[i]['w'],ctx,d))
