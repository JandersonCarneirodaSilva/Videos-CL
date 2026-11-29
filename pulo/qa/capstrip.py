import subprocess,sys,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-todo-mundo-pulasse.mp4'
def strip(ts,out,labels=None):
    rows=[]
    for t in ts:
        p=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.4f}','-i',V,'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True).stdout
        im=cv2.imdecode(np.frombuffer(p,np.uint8),1)[1100:1290,:]
        im=cv2.resize(im,(540,95));cv2.putText(im,f'{t:.2f}',(4,14),cv2.FONT_HERSHEY_SIMPLEX,0.5,(0,0,255),2);rows.append(im)
    cv2.imwrite(out,np.vstack(rows))
if __name__=='__main__':
    ts=[float(x) for x in sys.argv[2:]];strip(ts,sys.argv[1])
