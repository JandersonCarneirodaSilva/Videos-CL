import subprocess,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-a-humanidade-sumisse-1000-anos.mp4'
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
W,H=1080,1920
p=subprocess.Popen(['ffmpeg','-v','error','-i',V,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=10**8)
crop=[];small=[];cap=[];top=[]
n=0
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3:break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)
    crop.append(cv2.cvtColor(f[1330:1730,100:520],cv2.COLOR_BGR2GRAY))
    small.append(f[::8,::8].copy())
    cap.append(f[1100:1290,:,:][::2,::2].copy())
    n+=1
np.savez(S+'dec.npz',crop=np.array(crop),small=np.array(small),cap=np.array(cap))
print(n)
