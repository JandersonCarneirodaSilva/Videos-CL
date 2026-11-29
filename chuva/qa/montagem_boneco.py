import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-chovesse-por-um-ano.mp4'
W,H=1080,1920
T=json.load(open('/home/user/Videos-CL/chuva/timeline.json'))
tr=[g for g in T['gestos'][1:]]
want={}
for k,g in enumerate(tr):
    f0=round(g['t0']*30)
    for o in (-2,0,1,2,3,4,6):want[f0+o]=1
p=subprocess.Popen(['ffmpeg','-v','error','-i',V,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=10**8)
tiles={};i=0
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3:break
    if i in want:
        f=np.frombuffer(b,np.uint8).reshape(H,W,3)[1230:1920,0:620]
        tiles[i]=cv2.resize(f,(186,207),interpolation=cv2.INTER_AREA)
    i+=1
rows=[]
for k,g in enumerate(tr):
    f0=round(g['t0']*30)
    r=np.hstack([tiles[f0+o] for o in (-2,0,1,2,3,4,6)])
    cv2.putText(r,f"{g['t0']}s -> {g['pose']}",(4,20),cv2.FONT_HERSHEY_SIMPLEX,0.6,(0,0,255),2)
    rows.append(r)
out='/home/user/Videos-CL/chuva/qa/quadros/'
for j in range(0,len(rows),6):
    cv2.imwrite(out+f'trocas_{j//6+1}.jpg',np.vstack(rows[j:j+6]),[cv2.IMWRITE_JPEG_QUALITY,85])
print(len(rows))
