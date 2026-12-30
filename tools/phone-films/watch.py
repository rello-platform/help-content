"""Frames of a phone film at the width a phone shows it (343 px), <n> a second, to watch it go by. usage: watch.py film.mp4 out_prefix n [from to]"""
import sys,cv2,numpy as np
f,o,n=sys.argv[1],sys.argv[2],float(sys.argv[3]); c=cv2.VideoCapture(f); N=int(c.get(7)); a,b=(float(x) for x in sys.argv[4:6]) if len(sys.argv)>4 else (0,N/30)
T=[];k=0;i=int(a*30); c.set(1,i)
while i<min(N,int(b*30)):
    ok,g=c.read()
    if not ok: break
    if (i-int(a*30))%round(30/n)==0: g=cv2.resize(g,(343,429),interpolation=cv2.INTER_AREA); cv2.rectangle(g,(0,0),(62,20),(0,0,0),-1); cv2.putText(g,'%.1f'%(i/30),(4,15),0,.5,(255,255,255),1,cv2.LINE_AA); T.append(g)
    i+=1
for p in range(0,len(T),20):
    t=T[p:p+20]; t+=[np.full((429,343,3),255,np.uint8)]*(-len(t)%5); cv2.imwrite('%s-%02d.jpg'%(o,p//20+1),np.vstack([np.hstack([np.hstack([x,np.full((429,8,3),255,np.uint8)]) for x in t[r:r+5]]) for r in range(0,len(t),5)]),[1,80])
print(len(T),'frames')
