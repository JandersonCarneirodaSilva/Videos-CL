# detecta trocas de pose NO VIDEO (mascara de pele do tronco/bracos, x0-620,y1500-1920) e mede permanencia
import subprocess,numpy as np,cv2,json
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
W,H=1080,1920
p=subprocess.Popen(['ffmpeg','-v','error','-i',V,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=10**8)
M=[];n=0
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3:break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)[1500:1920,0:620]
    hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)
    h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    skin=((h>=3)&(h<=20)&(s>=60)&(s<=190)&(v>=170)).astype(np.uint8)   # pele clara/alaranjada
    M.append(cv2.resize(skin,(155,105),interpolation=cv2.INTER_AREA))
    n+=1
M=np.array(M).astype(np.float32);np.save(S+'skin.npy',M);print(n,M.shape)
