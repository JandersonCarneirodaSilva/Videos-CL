import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-chovesse-por-um-ano.mp4'
T=json.load(open('/home/user/Videos-CL/chuva/timeline.json'))
L=[]
for c in T['cenas']:L.append((c['t0']+0.5 if c['id']!='hook' else 0.6,'cena '+c['id']))
for t in (20.93,31.33,35.23):L.append((t,'relampago %.2f'%t))
for c in T['cues']:
    if c['tipo']=='numero_grande':L.append((c['t']+min(0.7,c['dur']/2),'num '+c['texto']))
    if c['tipo']=='adesivo':L.append((c['t']+min(0.5,c['dur']/2),'adesivo '+c['texto']))
L.append((57.1,'final'));L.sort()
out='/home/user/Videos-CL/chuva/qa/quadros/'
tiles=[]
for t,lab in L:
    p=out+'a_%05.2f.png'%t
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',V,'-frames:v','1',p])
    im=cv2.imread(p);im=cv2.resize(im,(405,720),interpolation=cv2.INTER_AREA)
    cv2.putText(im,'%.2fs %s'%(t,lab),(4,712),cv2.FONT_HERSHEY_SIMPLEX,0.5,(0,0,255),2)
    tiles.append(im)
print(len(L))
for j in range(0,len(tiles),8):
    g=tiles[j:j+8]
    while len(g)<8:g.append(np.zeros_like(tiles[0]))
    cv2.imwrite(out+'amostra_%d.jpg'%(j//8+1),np.vstack([np.hstack(g[:4]),np.hstack(g[4:])]),[cv2.IMWRITE_JPEG_QUALITY,88])
