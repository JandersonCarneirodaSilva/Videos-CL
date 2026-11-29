import numpy as np,json
S='/tmp/claude-0/-home-user-Videos-CL/fe6af1d3-e265-5b91-bf0a-29e55cd5ba6a/scratchpad/'
sm=np.load(S+'dec.npz')['small'].astype(np.float32)   # 240x135 /8, regiao toda
T=json.load(open('/home/user/Videos-CL/mil/timeline.json'))
top=sm[:,:120]  # metade superior (mundo, sem boneco/legenda)
print('cena t0 t1 | dif inicio-fim (mundo, metade sup, 0-255) | dif media quadro-a-quadro | cor media')
for c in T['cenas']:
    i0,i1=int(c['t0']*30)+3,int(c['t1']*30)-3
    a,b=top[i0],top[i1]
    d=np.abs(a-b).mean();m=np.mean([np.abs(top[i]-top[i-1]).mean() for i in range(i0+1,i1)])
    verde=((top[i0:i1,...,1]>top[i0:i1,...,0]+15)&(top[i0:i1,...,1]>top[i0:i1,...,2]+15)).mean()
    print('%-11s %6.1f %6.1f | %5.1f | %5.2f | verde %.0f%%'%(c['id'],c['t0'],c['t1'],d,m,100*verde))
