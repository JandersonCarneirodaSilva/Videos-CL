import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
W,H=1080,1920
T=json.load(open('/home/user/Videos-CL/mil/timeline.json'))
tr=T['gestos'][1:]
offs=(-2,0,1,2,3,5)
want={}
for g in tr:
    f0=round(g['t0']*30)
    for o in offs:want[f0+o]=1
p=subprocess.Popen(['ffmpeg','-v','error','-i',V,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=10**8)
tiles={};i=0
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3:break
    if i in want:
        f=np.frombuffer(b,np.uint8).reshape(H,W,3)[1230:1920,0:620]
        tiles[i]=cv2.resize(f,(155,172),interpolation=cv2.INTER_AREA)
    i+=1
rows=[]
for g in tr:
    f0=round(g['t0']*30)
    r=np.hstack([tiles[f0+o] for o in offs])
    cv2.putText(r,"%.2fs %s"%(g['t0'],g['pose']),(3,16),cv2.FONT_HERSHEY_SIMPLEX,0.5,(0,0,255),2)
    rows.append(r)
out='/home/user/Videos-CL/mil/qa/quadros/'
for j in range(0,len(rows),10):
    cv2.imwrite(out+f'trocas_{j//10+1:02d}.jpg',np.vstack(rows[j:j+10]),[cv2.IMWRITE_JPEG_QUALITY,80])
print(len(rows))
