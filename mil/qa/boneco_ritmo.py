import json,numpy as np
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
R='/home/user/Videos-CL/mil/'
T=json.load(open(R+'timeline.json'));G=T['gestos']
d=[g['t1']-g['t0'] for g in G]
print('gestos',len(G),'media %.2f s/gesto, max %.2f, >2.4: %d; cobertura %.1f -> %.1f'%(np.mean(d),max(d),sum(1 for x in d if x>2.4+1e-6),G[0]['t0'],G[-1]['t1']))
# corridas da mesma pose
runs=[];cur=[G[0]['pose'],G[0]['t0'],G[0]['t1']]
for g in G[1:]:
    if g['pose']==cur[0] and abs(g['t0']-cur[2])<1e-6:cur[2]=g['t1']
    else:runs.append(tuple(cur));cur=[g['pose'],g['t0'],g['t1']]
runs.append(tuple(cur))
rl=[(round(b-a,2),p,a) for p,a,b in runs]
print('mesma pose seguida (corridas) max %.2f s'%max(x[0] for x in rl),sorted(rl,reverse=True)[:5])
print('lacunas/sobreposicao na timeline:',[(a['t1'],b['t0']) for a,b in zip(G,G[1:]) if abs(a['t1']-b['t0'])>1e-6])
print('poses distintas:',len(set(g['pose'] for g in G)),sorted(set(g['pose'] for g in G)))
# no video: variacao frame a frame na silhueta do boneco (x 0-620,y1230-1920), mascara = pixels escuros/pele? usa gray crop
crop=np.load(S+'dec.npz')['crop'].astype(np.float32)
dif=np.r_[0,np.abs(np.diff(crop,axis=0)).mean((1,2))]
tr=[g['t0'] for g in G[1:]]
# amplitude de variacao na janela [t0,t0+0.15] vs mediana geral
med=np.median(dif);print('variacao mediana frame-a-frame %.2f ; media nos 5 quadros apos troca %.2f'%(med,np.mean([dif[int(t*30):int(t*30)+5].max() for t in tr])))
pk=[dif[int(t*30)-1:int(t*30)+6].max() for t in tr]
print('trocas com pico < 2x mediana (troca "invisivel"?):',[(round(t,2),round(float(p),2)) for t,p in zip(tr,pk) if p<2*med][:20])
# maior intervalo sem pico significativo (>3x mediana)
thr=3*med;pks=np.where(dif>thr)[0]/30
gaps=np.diff(pks);print('maior intervalo entre picos de variacao (>%.1f): %.2f s em %.1f'%(thr,gaps.max(),pks[np.argmax(gaps)]))
big=[(round(pks[i],1),round(gaps[i],2)) for i in np.argsort(-gaps)[:6]];print('top intervalos',big)
