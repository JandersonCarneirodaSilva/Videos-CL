import subprocess,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-todo-mundo-pulasse.mp4'
W,H=1080,1920
def frames(t0,t1):
    p=subprocess.Popen(['ffmpeg','-v','error','-ss',str(t0),'-t',str(t1-t0),'-i',V,'-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE,bufsize=10**8)
    out=[]
    while True:
        b=p.stdout.read(W*H*3)
        if len(b)<W*H*3:break
        out.append(np.frombuffer(b,np.uint8).reshape(H,W,3)[:1100].copy())
    return out
def top_edge(f):
    # topo da multidao: primeira linha (a partir de y=250) em que a saturacao/variancia horizontal e alta
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32)
    v=np.abs(np.diff(g,axis=1)).mean(1)   # textura por linha
    ys=np.where(v[200:]>12)[0]
    return 200+int(ys[0]) if len(ys) else -1
for name,(a,b) in {'pulo 20.0-22.0':(20.0,22.0),'no ar 27.5-29.5':(27.5,29.5),'pouso 32.6-34.6':(32.6,34.6)}.items():
    fs=frames(a,b)
    te=[top_edge(f) for f in fs]
    d=[np.abs(fs[i].astype(np.float32)-fs[i-1].astype(np.float32)).mean() for i in range(1,len(fs))]
    print(name,'n',len(fs),'topo multidao y min..max',min(te),max(te),'amplitude px',max(te)-min(te),' var media entre quadros',round(float(np.mean(d)),2),'max',round(float(np.max(d)),2))
    print([ (round(a+i/30,2),te[i]) for i in range(0,len(te),4)])
