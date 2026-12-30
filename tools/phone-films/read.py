"""Reads one help film once and keeps what the rule needs: the pointer's track, the stills, and in each still the words, the lit part,
where there is anything to see, and the long straight edges of cards and columns. No picture is kept.
usage: read.py <clone> <app> <slug> <work dir>"""
import sys,json,re,os,subprocess
import numpy as np, cv2
clone,app,slug,work=sys.argv[1:5]; SW,SH,FPS,EVENT=1440,900,30,25000
film=f'{clone}/videos/{app}/{slug}.mp4'; trk=f'{work}/all/{slug}.json'; out=f'{work}/all/{slug}.read'
if not os.path.exists(trk): subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/track.py',film,trk],check=True)
T=json.load(open(trk)); N=len(T)
sec=lambda s:sum(float(x)*60**i for i,x in enumerate(reversed(s.split(':'))))
cues=[(sec(a),sec(b),t.replace('&amp;','&').strip()) for a,b,t in re.findall(r'([\d:.]+) --> ([\d:.]+)\n(.+?)(?:\n\n|\n*$)',open(f'{clone}/videos/{app}/{slug}.vtt').read(),re.S)]
# stills: stretches with the pointer at rest and no new picture, cut where a new line of the voice starts
near=lambda a,b:abs(T[a][0]-T[b][0])<=2 and abs(T[a][1]-T[b][1])<=2
rest=[near(i,min(N-1,i+3)) or near(i,max(0,i-3)) for i in range(N)]
ev=[i for i in range(N) if T[i][3]>EVENT]; evs=set(ev); stills=[]; s=0
for i in range(1,N+1):
    if i==N or i in evs or not rest[i] or not rest[i-1] or not near(i,i-1):
        if i-s>=6: stills.append([s,i])
        s=i
cut=[]
for a,b in stills:
    for c in cues:
        f=round(c[0]*FPS)
        if a+24<=f<=b-24: cut.append([a,f]); a=f
    cut.append([a,b])
stills=cut; cap=cv2.VideoCapture(film); d=f'{work}/s-{slug}'; os.makedirs(d,exist_ok=True); fs=[]; facts=[]; prev=None
def lit(g):
    edge=np.concatenate([g[:,:6].ravel(),g[:,-6:].ravel(),g[-6:].ravel()])
    if np.median(edge)>200 or np.median(edge)<60: return [0,0,SW,SH]
    n,_,st,_=cv2.connectedComponentsWithStats((cv2.blur(g,(5,5))>225).astype(np.uint8))
    if n<2: return [0,0,SW,SH]
    x,y,w,h,_=max(st[1:],key=lambda v:v[4]); return [int(x),int(y),int(w),int(h)] if w*h>60000 else [0,0,SW,SH]
def runs(m,least):
    """long straight edges: for each column of m, runs of at least `least`, neighbours merged. [[column, from, to], …]"""
    o=[]
    for x in np.flatnonzero(m.sum(0)>=least):
        z=np.flatnonzero(np.diff(np.r_[0,m[:,x],0])); o+=[[int(x),int(a),int(b)] for a,b in zip(z[::2],z[1::2]) if b-a>=least]
    k=[]
    for r in o:
        for q in k:
            if 0<=r[0]-q[0]<=4 and min(r[2],q[2])-max(r[1],q[1])>.5*(r[2]-r[1]): q[1]=min(q[1],r[1]); q[2]=max(q[2],r[2]); break
        else: k.append(r)
    return k
for k,(a,b) in enumerate(stills):
    cap.set(cv2.CAP_PROP_POS_FRAMES,(a+b)//2); ok,g=cap.read()
    if not ok: raise SystemExit(f'{slug}: frame {(a+b)//2} could not be read')
    y=cv2.cvtColor(g,cv2.COLOR_BGR2GRAY); px,py=T[(a+b)//2][:2]; f=f'{d}/{k:03}.png'
    if prev is not None and (cv2.absdiff(y,prev)>24).sum()==0: facts.append(dict(facts[-1])); fs.append(fs[-1]); continue
    prev=y; cv2.imwrite(f,g); fs.append(f)
    z=y.copy(); z[max(0,py-6):py+30,max(0,px-8):px+22]=int(np.median(y))      # the pointer itself is nothing to look at
    e=((cv2.absdiff(z[:,1:],z[:,:-1])>14)[:-1]|(cv2.absdiff(z[1:],z[:-1])>14)[:,:-1]).astype(np.uint8)
    cells=cv2.resize(e*255,(144,90),interpolation=cv2.INTER_AREA)>8
    full=cv2.resize(z,(144,90),interpolation=cv2.INTER_AREA)<215; lx,ly,lw,lh=lit(y); m=np.zeros_like(full); m[ly//10:(ly+lh+9)//10,lx//10:(lx+lw+9)//10]=True; full&=m
    v=(cv2.absdiff(y[:,2:],y[:,:-2])>5).astype(np.int8); h=(cv2.absdiff(y[2:],y[:-2])>5).astype(np.int8).T
    facts.append({'lit':lit(y),'cells':np.packbits(cells).tobytes().hex(),'full':np.packbits(full).tobytes().hex(),'v':runs(v,90),'h':runs(h,160),
        'top':cv2.resize(y[:60],(360,15),interpolation=cv2.INTER_AREA).tobytes().hex()})
R={}; u=sorted(set(fs))
for i in range(0,len(u),40):
    for l in subprocess.run([f'{work}/ocr',*u[i:i+40]],capture_output=True,text=True,check=True).stdout.splitlines(): j=json.loads(l); R[j['file']]=j['words']
for f,x in zip(fs,facts): x['words']=R[f]
for f in u: os.remove(f)
os.rmdir(d)
json.dump({'film':f'videos/{app}/{slug}.mp4','app':app,'slug':slug,'frames':N,'cues':cues,'ev':ev,'stills':stills,'facts':facts},open(out,'w'))
print(slug,N,'frames',len(stills),'stills',len(u),'pictures',sum(len(x['words']) for x in facts),'lines of words')
