# Uso: python3 host_medir.py <dirQuadros> [fps=30]  -> trocas de pose, tempo max na mesma pose, variação média de pixels
import sys,json,glob,numpy as np
from PIL import Image
d=sys.argv[1]; poses=json.load(open(d+'/poses.json'))
fs=sorted(glob.glob(d+'/*.jpg')); A=[np.asarray(Image.open(f).convert('L'),dtype=np.int16) for f in fs]
tr=[i for i in range(1,len(poses)) if poses[i]!=poses[i-1]]
runs=[];s=0
for i in range(1,len(poses)+1):
    if i==len(poses) or poses[i]!=poses[s]: runs.append(((i-s)/30,));s=i
d1=[np.abs(A[i]-A[i-1]).mean() for i in range(1,len(A))]
d15=[np.abs(A[i]-A[i-15]).mean() for i in range(15,len(A))]
fr=[(np.abs(A[i]-A[i-1])>8).mean()*100 for i in range(1,len(A))]
print(f"quadros={len(A)} ({len(A)/30:.1f}s) trocas_de_pose={len(tr)} poses_distintas={len(set(poses))} tempo_max_mesma_pose={max(r[0] for r in runs):.2f}s tempo_medio={np.mean([r[0] for r in runs]):.2f}s")
print(f"var_media_pixel_quadro_a_quadro={np.mean(d1):.3f} (0-255) min_janela_1s={min(np.convolve(d1,np.ones(30)/30,'valid')):.3f} | var_media_a_cada_0.5s={np.mean(d15):.2f} min={min(d15):.2f} | % pixels mudando>8 por quadro={np.mean(fr):.2f}")
