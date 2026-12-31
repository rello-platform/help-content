"""Finds the drawn pointer in every frame of a help film, and how much each frame differs from the one before.
usage: track.py film.mp4 out.json"""
import sys, json, subprocess, numpy as np, cv2
W,H=1440,900
# The recorder's own pointer (record-core.ts POINTER_SVG), drawn 8x too large and shrunk.
P=np.array([(4,2),(4,22),(9.5,17),(13.5,26),(17,24.5),(13,15.8),(20.5,15.8)])
S=8
fill=np.zeros((28*S,28*S),np.uint8); halo=fill.copy()
cv2.fillPoly(fill,[np.int32(P*S)],255)
cv2.polylines(halo,[np.int32(P*S)],True,255,int(1.6*S),cv2.LINE_AA)
f=cv2.resize(fill,(28,28),interpolation=cv2.INTER_AREA)/255.; h=cv2.resize(halo,(28,28),interpolation=cv2.INTER_AREA)/255.
tpl=(24*f*(1-h)+255*h).astype(np.float32); mask=np.clip(np.maximum(f,h),0,1).astype(np.float32)
dark=((f>.9)&(h<.1)); 
mask[mask<.6]=0
TIP=(5,3) # the svg is laid with margin -3px 0 0 -5px: its hot spot is at 5,3
def find(g,near=None):
    x0=y0=0; r=g
    if near:
        x0=max(0,near[0]-60);y0=max(0,near[1]-60); r=g[y0:y0+150,x0:x0+150]
    if r.shape[0]<28 or r.shape[1]<28: return None
    s=cv2.matchTemplate(r.astype(np.float32),tpl,cv2.TM_SQDIFF,mask=mask)/mask.sum()
    _,_,loc,_=cv2.minMaxLoc(s)
    return x0+loc[0]+TIP[0], y0+loc[1]+TIP[1], float(np.sqrt(max(0,s[loc[1],loc[0]])))
p=subprocess.Popen(['nice','ffmpeg','-v','error','-threads','2','-i',sys.argv[1],'-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
out=[];prev=None;last=None
while True:
    b=p.stdout.read(W*H)
    if len(b)<W*H: break
    g=np.frombuffer(b,np.uint8).reshape(H,W)
    d=0 if prev is None else int((cv2.absdiff(g,prev)>24).sum())
    if prev is not None and d==0 and last: q=last
    else:
        q=find(cv2.copyMakeBorder(g,0,28,0,28,cv2.BORDER_REPLICATE))
    out.append([q[0],q[1],round(q[2],1),d]); last=q; prev=g
json.dump(out,open(sys.argv[2],'w'))
r=np.array([o[2] for o in out]); print(len(out),'frames; match error median %.1f, 95%% %.1f, max %.1f; over 40: %d'%(np.median(r),np.percentile(r,95),r.max(),(r>40).sum()))
