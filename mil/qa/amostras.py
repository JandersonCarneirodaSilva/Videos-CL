import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
T=json.load(open('/home/user/Videos-CL/mil/timeline.json'))
L=[]
for c in T['cenas']:
    d=c['t1']-c['t0']
    L.append((c['t0']+0.25,c['id']+' ini'))
    L.append(((c['t0']+c['t1'])/2,c['id']+' meio'))
    L.append((c['t1']-0.25,c['id']+' fim'))
for c in T['cues']:
    if c['tipo']=='numero_grande':L.append((c['t']+0.5,'NUM '+c['texto']))
L.sort()
out='/home/user/Videos-CL/mil/qa/quadros/'
tiles=[]
for t,lab in L:
    p=out+'a_%06.2f.png'%t
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',V,'-frames:v','1',p])
    im=cv2.imread(p);im=cv2.resize(im,(405,720),interpolation=cv2.INTER_AREA)
    cv2.putText(im,'%.2fs %s'%(t,lab),(4,712),cv2.FONT_HERSHEY_SIMPLEX,0.55,(0,0,255),2)
    tiles.append(im)
print(len(L))
for j in range(0,len(tiles),8):
    g=tiles[j:j+8]
    while len(g)<8:g.append(np.zeros_like(tiles[0]))
    cv2.imwrite(out+'amostra_%02d.jpg'%(j//8+1),np.vstack([np.hstack(g[:4]),np.hstack(g[4:])]),[cv2.IMWRITE_JPEG_QUALITY,88])
