import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
T=json.load(open('/home/user/Videos-CL/mil/timeline.json'))
st=[c for c in T['cues'] if c['tipo']=='adesivo']
tiles=[]
for c in st:
    t=c['t']+min(0.9,c['dur']*0.55)
    p='/tmp/s.png';subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',V,'-frames:v','1',p])
    im=cv2.imread(p)[1240:1800,420:1080]
    # bbox do contorno branco (>245) dos pixels do adesivo: coluna mais a direita com muito branco
    im=cv2.resize(im,(330,280));cv2.putText(im,'%.1f %s'%(t,c['texto'][:18]),(3,272),cv2.FONT_HERSHEY_SIMPLEX,0.45,(0,0,255),1);tiles.append(im)
while len(tiles)%6:tiles.append(np.zeros_like(tiles[0]))
rows=[np.hstack(tiles[i:i+6]) for i in range(0,len(tiles),6)]
for j in range(0,len(rows),5):cv2.imwrite('quadros/adesivos_%d.jpg'%(j//5+1),np.vstack(rows[j:j+5]),[cv2.IMWRITE_JPEG_QUALITY,85])
print(len(st))
