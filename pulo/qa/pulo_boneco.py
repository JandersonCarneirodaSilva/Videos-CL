import subprocess,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-todo-mundo-pulasse.mp4'
def fr(t):
    p=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.4f}','-i',V,'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(p,np.uint8),1)
def row(ts,out):
    tiles=[]
    for t in ts:
        im=fr(t)[1130:1920,0:640];im=cv2.resize(im,(240,296))
        cv2.putText(im,f'{t:.2f}',(4,16),cv2.FONT_HERSHEY_SIMPLEX,0.55,(0,0,255),2);tiles.append(im)
    n=len(tiles)//2
    cv2.imwrite(out,np.vstack([np.hstack(tiles[:n]),np.hstack(tiles[n:])]))
row([20.2,20.32,20.43,20.5,20.57,20.65,20.75,20.85,20.95,21.05,21.15,21.3],'quadros/pulinho_20_55.jpg')
row([33.1,33.2,33.27,33.33,33.4,33.47,33.55,33.65,33.75,33.9,34.1,34.4],'quadros/reacao_33_3.jpg')
