import json,re,unicodedata,difflib
R='/home/user/Videos-CL/mil/'
s=json.load(open(R+'roteiro/script.json'))
ref=' '.join(l['texto'] for l in s['linhas'])
hyp=open(R+'qa/whisper_mp4.txt').read()
rep=[('2003','dois mil e três'),('1986','mil novecentos e oitenta e seis'),('400','quatrocentos'),('20 piscinas','vinte piscinas'),('40 anos','quarenta anos'),('100 anos','cem anos'),('300 anos','trezentos anos'),('0 ,1%','zero vírgula um por cento'),('97 %','noventa e sete por cento'),('1 terço','um terço'),('Nova Iorque','Nova York')]
for a,b in rep:hyp=hyp.replace(a,b)
nm=lambda t:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()).split()
r,h=nm(ref),nm(hyp)
sm=difflib.SequenceMatcher(None,r,h,autojunk=False)
print('palavras roteiro',len(r),'whisper',len(h),'similaridade %.3f'%sm.ratio())
for op,i1,i2,j1,j2 in sm.get_opcodes():
    if op!='equal':print(op,'ROTEIRO:',' '.join(r[i1:i2]),'| WHISPER:',' '.join(h[j1:j2]))
wer=sum(max(i2-i1,j2-j1) for op,i1,i2,j1,j2 in sm.get_opcodes() if op!='equal')/len(r)
print('WER aprox (sem normalizar sinonimos) %.1f%%'%(100*wer))
