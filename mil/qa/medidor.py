import subprocess,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
ts=[76.9,77.9,78.9,79.9,80.9,81.9,82.7, 100.2,101.2,102.2,103.2, 103.6,105,107,108.5]
tiles=[]
for t in ts:
    p='/tmp/x.png';subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',V,'-frames:v','1',p])
    im=cv2.imread(p)
    im=cv2.resize(im[0:1000,300:1080],(390,500));cv2.putText(im,'%.1f'%t,(5,490),cv2.FONT_HERSHEY_SIMPLEX,0.9,(0,0,255),2);tiles.append(im)
while len(tiles)%5:tiles.append(np.zeros_like(tiles[0]))
cv2.imwrite('quadros/medidor.jpg',np.vstack([np.hstack(tiles[i:i+5]) for i in range(0,len(tiles),5)]))
