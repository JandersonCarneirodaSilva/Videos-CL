import subprocess,numpy as np,cv2
V='/home/user/Videos-CL/export/e-se-todo-mundo-pulasse.mp4'
L=[(0.1,'hook 0,1'),(0.9,'PULA!'),(1.8,'hook'),(2.8,'hook'),(3.3,'adesivo atomo'),(4.0,'atomo'),(4.7,'transicao premissa'),(5.5,'adesivo neve/chuva'),(7.3,'Premissa'),(8.6,'todo mundo'),(10.6,'um pulinho'),(11.4,'30 cm'),(12.6,'juntar'),(13.9,'8 bi'),(15.3,'o mundo todo'),(17.2,'Rhode Island'),(18.6,'3 por m2'),(19.85,'antes do pulo'),(20.25,'agacha'),(20.55,'PULO t=20,55'),(20.7,'no ar'),(20.9,'no ar'),(21.2,'pouso1'),(21.6,'quique'),(22.4,'energia'),(23.4,'360 t'),(26.3,'TNT'),(27.5,'0,5 s'),(29.0,'no ar'),(30.3,'No ar'),(31.0,'ninguem no chao'),(32.6,'antes pouso'),(33.0,'antes thump'),(33.3,'thump 33,3'),(33.45,'reacao'),(33.9,'9 km/h'),(35.3,'degrau'),(36.2,'degrau adesivo'),(38.0,'realidade'),(38.8,'Terra gigante'),(40.0,'12 tri'),(41.5,'zoom'),(42.5,'zoom'),(43.4,'mal se mexe'),(44.5,'2000x'),(45.6,'escala atomo'),(46.5,'atomo adesivo'),(47.2,'cancelam'),(48.2,'espalhados'),(49.4,'globo'),(50.2,'globo'),(51.2,'cancelam'),(52.4,'nada acontece'),(53.2,'gatilho'),(54.2,'e se agora'),(55.5,'calor'),(57.0,'lua'),(58.6,'comenta'),(59.25,'final')]
out='/home/user/Videos-CL/pulo/qa/quadros/'
tiles=[]
for t,lab in L:
    p=out+'a_%05.2f.png'%t
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',V,'-frames:v','1',p])
    im=cv2.imread(p);im=cv2.resize(im,(405,720),interpolation=cv2.INTER_AREA)
    cv2.putText(im,'%.2fs %s'%(t,lab),(4,712),cv2.FONT_HERSHEY_SIMPLEX,0.5,(0,0,255),2)
    tiles.append(im)
print(len(L))
for j in range(0,len(tiles),8):
    g=tiles[j:j+8]
    while len(g)<8:g.append(np.zeros_like(tiles[0]))
    cv2.imwrite(out+'amostra_%d.jpg'%(j//8+1),np.vstack([np.hstack(g[:4]),np.hstack(g[4:])]),[cv2.IMWRITE_JPEG_QUALITY,88])
