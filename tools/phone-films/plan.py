"""Decides where the phone version of a help film looks, from the film itself (read.py). usage: plan.py <clone> <app> <slug> <work> [-v]
Every cost is in seconds of trouble for a reader; the plan is the cheapest path through the film."""
import sys,json,math,os
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from common import *
np.seterr(all='raise')               # a cost that isn't a number must stop the tool, not steer it
clone,app,slug,work=sys.argv[1:5]; V='-v' in sys.argv
OPEN_S=1.3                           # how long the whole screen shows when a page opens
GOOD,LEAST=11.0,8.0                  # letters read without effort; the smallest for a list (CSS px on the phone)
LATE,NAMED,LEAD,LET,CUT,LONE,NUDGE,REST=12,4,1.6,.42,.3,4,3,2.2     # what weighs how much: see README.md
CALM=10.0                            # moves a minute, at most
d=film(clone,app,slug,work); T,ev,cues=d['T'],d['ev'],d['cues']; N=len(T)
HAND=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/by-hand.json')).get(slug,{}) if os.path.exists(os.path.dirname(os.path.abspath(__file__))+'/by-hand.json') else {}
class S: pass
Q=[]
for (a,b),f in zip(d['stills'],d['facts']):
    q=S(); q.a,q.b=a,b; q.p=tuple(T[(a+b)//2][:2]); q.f=f; q.words=f['W']; q.lit=f['lit']; q.whole=False
    q.parked=abs(q.p[0]-START[0])<4 and abs(q.p[1]-START[1])<4; Q.append(q)
# 1. a new page is shown whole for a moment: at the start, and when under two fifths of the words were there the last time
def switched(q):
    e=[i for i in ev if q.a-6<=i<=q.a+1]; return bool(e) and not any(i!=e[-1] and abs(i-e[-1])<=6 for i in ev)
def scroll(k):
    if k==0: return False
    e=[i for i in ev if Q[k-1].b-1<=i<=Q[k].a+1]; return sum(j-i<=6 for i,j in zip(e,e[1:]))>=3
def free(k):
    """seconds until the pointer sets off again or the picture changes"""
    e=k
    while e+1<len(Q) and Q[e+1].a==Q[e].b and Q[e+1].p==Q[k].p and not any(i>Q[k].a+1 and Q[e].b-1<=i<=Q[e+1].a+1 for i in ev): e+=1
    return (Q[e].b-Q[k].a)/FPS
SC=[scroll(k) for k in range(len(Q))]; TOP=[np.frombuffer(bytes.fromhex(q.f['top']),np.uint8).astype(int) for q in Q]; FREE=[free(k) for k in range(len(Q))]
SAID=said(d)
bag=lambda q:{clean(w[0]).lower() for w in q.words if len(clean(w[0]))>3}
new=[];seen=ptr=None;stale=gone=scrolled=False;since=0
for k,q in enumerate(Q):
    c=bag(q); j=len(c&seen)/max(1,len(c|seen)) if seen else 0; sw=k==0 or switched(q); moved=ptr is None or abs(ptr[0]-q.p[0])>4 or abs(ptr[1]-q.p[1])>4
    if moved: since=q.a
    # a pointer that pressed something that is gone, or that rested through a whole line, no longer says where to look
    stale=False if moved else stale or (sw and k>0) or (q.a-since)/FPS>4; gone=False if moved else gone or (sw and k>0); q.idle=q.parked or stale; q.field=not q.parked and not gone; q.came=moved and not q.parked; ptr=q.p
    if SC[k]: scrolled=True
    if sw and k and (abs(TOP[k]-TOP[k-1])>24).mean()>.02: scrolled=False       # the page's own top is new: another page, at its top
    seen=c; q.fresh=sw and k>0
    if k==0 or (sw and j<.4 and not scrolled):
        # not while the voice names something on it, and not when the pointer sets off at once
        if k==0 or FREE[k]>=OPEN_S+1.0 and not any(q.a/FPS-.2<=t<=q.a/FPS+OPEN_S+.6 and places(n,q.words) for _,n,t in SAID):
            r=S(); r.__dict__.update(q.__dict__); r.whole=True; r.b=q.b if (q.b-q.a)/FPS<OPEN_S+.4 else q.a+int(OPEN_S*FPS); new.append(r)
            if r.b<q.b: q.a=r.b; q.came=False; q.fresh=False
            else: continue
    new.append(q)
Q=new
LINE,BESIDE,CARD=(float(os.environ.get(k,v)) for k,v in (('LINE',560),('BESIDE',3.6),('CARD',1.2)))
# 2. what each still is about: the control under the pointer, and the things its line names, from the moment they are said
def near_line(q):
    """the words the pointer stands at: those in its own row first, even far to the side, then the nearest"""
    x,y=q.p; d=lambda w:max(w[1]-x,x-w[1]-w[3],0); v=lambda w:max(0,abs(w[2]+w[4]/2-y)-w[4]/2)
    o=sorted(q.words,key=lambda w:d(w)*.25 if v(w)<=5 else d(w)+3*v(w))[:1]
    return o if o and abs(o[0][2]+o[0][4]/2-y)<60 else []
def card(q):
    """top and foot of the card the pointer stands in: the narrowest pair of side edges round it that begin and end together"""
    x,y=q.p; V=[v for v in q.f['v'] if v[1]<=y<=v[2] and v[2]-v[1]<SH*.95]
    p=[(b[0]-a[0],max(a[1],b[1]),min(a[2],b[2])) for a in V for b in V if a[0]<x<b[0] and 250<=b[0]-a[0]<=1000 and abs(a[1]-b[1])<12 and abs(a[2]-b[2])<12]
    return min(p)[1:] if p else None
def label(q):
    """the words that say what the field under the pointer is: where its top edge starts, above it or, with none there, inside it"""
    e=[h for h in q.f['h'] if -6<=q.p[1]-h[0]<=45 and h[1]<q.p[0]<h[2] and h[2]-h[1]<1000]
    if not e: return []
    y,a,_=max(e); w=[w for w in q.words if abs(w[1]-a)<=30 and y-48<=w[2]<=y+45]
    w.sort(key=lambda w:(w[2]>y,-w[2] if w[2]<=y else w[2])); return [(x[1],x[2],min(x[3],200),x[4],x[5]) for x in w[:2] if w[0][2]>y or x[2]<=y][:2]
for q in Q:
    A,B=q.a/FPS,q.b/FPS; q.named=[]
    for c,n,t in SAID:
        a,b,_=cues[c]; o=min(b,B)-max(a,A)
        if o<min(.3,(b-a)/3): continue
        p=places(n,q.words)
        if not p: continue
        p.sort(key=lambda r:0 if q.idle else math.hypot(r[0]+r[2]/2-q.p[0],r[1]+r[3]/2-q.p[1]))
        q.named.append((n,p[0],1.0 if A-.2<=t+.2<=B+.1 else .55 if t<A else .3,t,c))      # said now, said before, still to be said
    q.beside=[] if not q.field else [(w[1],w[2],min(w[3],LINE),w[4],w[5]) for w in near_line(q)]; q.card=card(q) if q.field else None; q.label=[] if not q.field else label(q)
    q.focus=[n[1][4] for n in q.named] or ([float(np.median([w[5] for w in q.words] or [14]))] if q.idle else [max(w[4] for w in q.beside+q.label)] if q.beside+q.label else [])      # a small grey caption doesn't set the size
    q.many=max([sum(1 for m in q.named if m[4]==c) for c in {m[4] for m in q.named}] or [0])>1
# 3. every frame there could be, and what it costs a reader to look there during a still
WID=[400,440,480,520,560,600,660,720,860]; pos=lambda v:np.maximum(0,v)
CH=SW/ASP; WHOLE=(0.,(SH-CH)/2,float(SW))
G=[(float(x),float(y),float(W)) for W in WID for x in np.unique(np.clip(np.arange(0,SW-W+10,10),0,SW-W)) for y in (np.unique(np.clip(np.arange(0,SH-W/ASP+20,20),0,SH-W/ASP)) if W/ASP<=SH else [(SH-W/ASP)/2])]+[WHOLE]
GA=np.array(G); X,Y,W=GA.T; H=W/ASP; ISW=W==SW
def bare(C):
    """for every frame, the share of its width at one side (and of its height at the foot or the top) with nothing in it"""
    o=np.zeros(len(GA)); u=np.zeros(len(GA)); cs=np.vstack([np.zeros((1,144),int),C.cumsum(0)]); rs=np.hstack([np.zeros((90,1),int),C.cumsum(1)])
    y0=(Y/10).astype(int).clip(0,89); y1=((Y+H)/10).astype(int).clip(1,90); x0=(X/10).astype(int).clip(0,143); x1=((X+W)/10).astype(int).clip(1,144)
    for a,b in {(a,b) for a,b in zip(y0,y1)}:
        m=(y0==a)&(y1==b); z=np.flatnonzero(cs[b]-cs[a]>0)
        if not len(z): o[m]=1; continue
        i=np.searchsorted(z,x0[m]); j=np.searchsorted(z,x1[m])-1; none=i>j
        l=np.where(none,1e3,z[i.clip(0,len(z)-1)]-x0[m]); r=np.where(none,1e3,x1[m]-1-z[j.clip(0,len(z)-1)]); o[m]=np.minimum(1,np.maximum(l,r)/(x1[m]-x0[m]))
    for a,b in {(a,b) for a,b in zip(x0,x1)}:
        m=(x0==a)&(x1==b); z=np.flatnonzero(rs[:,b]-rs[:,a]>0)
        if not len(z): u[m]=1; continue
        i=np.searchsorted(z,y0[m]); j=np.searchsorted(z,y1[m])-1; none=i>j
        l=np.where(none,1e3,z[i.clip(0,len(z)-1)]-y0[m]); r=np.where(none,1e3,y1[m]-1-z[j.clip(0,len(z)-1)]); u[m]=np.minimum(1,np.maximum(l,r)/(y1[m]-y0[m]))
    return o,u
def lonely(C):
    """for every frame, the share of it that lies farther than 40 px from anything"""
    n=np.pad(C,4).astype(int).cumsum(0).cumsum(1); n=np.pad(n,((1,0),(1,0))); near=(n[9:,9:]-n[:-9,9:]-n[9:,:-9]+n[:-9,:-9])>0
    n=np.pad(near.astype(int).cumsum(0).cumsum(1),((1,0),(1,0)))
    y0=np.maximum(0,Y/10).astype(int).clip(0,89); y1=((Y+H)/10).astype(int).clip(1,90); x0=(X/10).astype(int).clip(0,143); x1=((X+W)/10).astype(int).clip(1,144)
    return 1-(n[y1,x1]-n[y0,x1]-n[y1,x0]+n[y0,x0])/((y1-y0)*(x1-x0))
kept={}
def still_cost(f):
    """the part that is the same for every still on one picture: cut words, card edges, bare sides. Per second."""
    k=f['cells']+str(len(f['words']))
    if k in kept: return kept[k]
    e=np.zeros(len(GA)); L=None
    if f['W']:
        B=np.array([w[1:5] for w in f['W']],float); bx,by,bw,bh=[v[:,None] for v in B.T]; vis=~((by+bh/2<Y)|(by+bh/2>Y+H))
        l=(bx<X-3)&(bx+bw>X+3)&vis; r=(bx<X+W-3)&(bx+bw>X+W+3)&vis&~l; L=(l,r,by+bh/2,(l|r)&(bw<.8*W))
        e-=np.minimum(.5,6*((bx>=X)&(bx+bw<=X+W)&(by>=Y)&(by+bh<=Y+H)).__mul__(bw*bh).sum(0)/(W*H))
    for x,a,b in f['v']:      # the side of a card, a dialog or a column: stand just outside it, not just inside
        o=pos(np.minimum(b,Y+H)-np.maximum(a,Y))/H; g=x-X; h=X+W-x
        e+=.45*o*(((g<4)&(g>-60)&(X>0)).astype(float)-((g>=4)&(g<=30)))+.45*o*(((h<4)&(h>-60)&(X+W<SW)).astype(float)-((h>=4)&(h<=30)))
    for y,a,b in f['h']:
        o=pos(np.minimum(b,X+W)-np.maximum(a,X))/W; g=y-Y; h=Y+H-y
        e-=.12*o*(((g>=4)&(g<=30))|((h>=4)&(h<=30)))
    o,u=bare(f['C']); e+=2.0*pos(o-.28)+.8*pos(u-.45)+LONE*pos(lonely(f['C'])-.2)
    kept[k]=(e,L); return kept[k]
def costs(q):
    s=(q.b-q.a)/FPS; c=np.zeros(len(GA))
    if q.whole: return np.where(ISW,0.,40.)
    if not q.idle:
        m=.09*W; px,py=q.p
        out=pos(np.maximum(np.where(X>0,X+m-px,X-px),np.where(X+W<SW,px-(X+W-m),px-X-W)))+pos(np.maximum(np.where(Y>0,Y+m-py,Y-py),np.where(Y+H<SH,py-(Y+H-m),py-Y-H)))
        c+=np.where(out>0,max(s,.6)*(4+out/40),0)+np.where((px<X)|(px>X+W)|(py<Y)|(py>Y+H),60,0)
    lx,ly,lw,lh=q.lit
    if lw<SW: c+=np.where(ISW,0,s*2.0*(1-pos(np.minimum(lx+lw,X+W)-np.maximum(lx,X))/np.minimum(W,lw)))    # the dimmed page beside a dialog says nothing
    for (nx,ny,nw,nh,_),g in [(n[1],NAMED*n[2]) for n in q.named]+[(n,BESIDE*(.5 if q.idle else 1)) for n in q.beside]+[(n,(1.2 if q.idle else 2.4)/len(q.label)) for n in q.label]:
        ix=pos(np.minimum(nx+nw+6,X+W)-np.maximum(nx-6,X))/(nw+12); iy=pos(np.minimum(ny+nh,Y+H)-np.maximum(ny,Y))/nh
        c+=max(s,.8)*g*(1-np.where(ix*iy>.98,1,.6*ix*iy))
    if q.card: a,b=q.card; c+=np.where(ISW,0,s*CARD*(1-pos(np.minimum(b,Y+H)-np.maximum(a,Y))/np.minimum(H,b-a)))      # its own card, not the neighbour's
    if q.focus:
        px=min(q.focus)*PHONE/W; c+=s*((.16*pos(GOOD-px)+3.5*pos(LEAST+.1-px)) if q.many else (LET*pos(GOOD-px)+1.1*pos(9-px)+2*pos(LEAST-px)))
    e,L=still_cost(q.f); e=s*e
    if L is not None:
        near=1.0 if q.idle else np.maximum(.35,1-np.abs(L[2]-q.p[1])/250); e=e+s*np.minimum(4,((.24*L[0]+.13*L[1]+CUT*L[3])*near).sum(0))      # words that would fit and are cut read worst
    if not q.idle: e=e+s*.2*(np.abs((q.p[0]-X)/W-.5)+np.abs((q.p[1]-Y)/H-.45))
    return c+np.where(ISW,0,e)
KQ=[costs(q) for q in Q]
C={len(G)-1}
for n in (1,2,3,4,6):
    for k in range(len(Q)-n+1):
        if not any(q.whole for q in Q[k:k+n]): C.update(int(i) for i in np.argsort(sum(KQ[k:k+n])[:-1],kind='stable')[:5])
IDX=sorted(C); C=[G[i] for i in IDX]; A=np.array(C); K0=np.array([k[IDX] for k in KQ])
# 4. when a frame has to be there, and from when the one before may be left
def due(k,w,v):
    """the second by which frame w must stand for still k, coming from frame v"""
    q=Q[k]; t=[q.a/FPS] if q.came else []
    for n,b,g,s,_ in q.named:
        if s>q.a/FPS-.3 and inside(w,b) and not inside(v,b): t.append(max(q.a/FPS,s))
    return min(t) if t else q.a/FPS+.8
def left(k):
    """the earliest second at which the frame of still k may be left: after what was pressed there has shown"""
    q=Q[k]
    if q.whole:
        t=[s for _,n,s in SAID if s>q.a/FPS and places(n,q.words)]; return min(q.b/FPS,q.a/FPS+min(OPEN_S,max(.7,min(t)-q.a/FPS-.9) if t else OPEN_S))
    e=[i for i in ev if q.a-3<=i<q.b]; r=k
    while r>0 and Q[r-1].p==Q[r].p and Q[r-1].b==Q[r].a and not Q[r-1].whole: r-=1
    shown=0 if not e or e[-1]<=Q[r].a+3 else e[-1]/FPS+(.15 if q.fresh or k+1<len(Q) and Q[k+1].fresh else .35)
    return max(Q[r].a/FPS+min(.8,(q.b-Q[r].a)/FPS),shown,q.b/FPS-LEAD)
cx=A[:,0]+A[:,2]/2; cy=A[:,1]+A[:,2]/ASP/2; lw=np.log(A[:,2]); D=np.hypot(cx[:,None]-cx,cy[:,None]-cy)/np.sqrt(A[:,2][:,None]*A[:,2]); Z=np.abs(lw[:,None]-lw)
FASTEST=np.maximum(.6,np.maximum(.95*D,.6+.5*Z)); EYE=np.eye(len(C),dtype=bool)
DUE=[None]+[q.a/FPS+(0 if q.came else .8) for q in Q[1:]]
def path(base,K):
    """the cheapest way through, stop by stop: a stop costs what its stills cost there, and more when it is too short to look around in"""
    n=len(Q); M=base+.55*D+1.5*pos(D-1.2)+.7*Z+NUDGE*((D<.35)&(Z<.3)); M[EYE]=1e6      # a nudge shows nothing new
    S_=np.vstack([np.zeros(len(C)),K.cumsum(0)]); E=np.zeros_like(K); B=np.zeros(K.shape,int); V_=np.zeros_like(K); I_=np.zeros(K.shape,int)
    t0=np.array([q.a for q in Q])/FPS; t1=np.array([q.b for q in Q])/FPS; short=np.array([0. if w==WHOLE else 1. for w in C])
    for k in range(n):
        if k:
            have=DUE[k]-left(k-1) if not Q[k].whole else 2.
            x=V_[k-1][:,None]+M+LATE*pos(FASTEST+.1-have)+1.5*(FASTEST+.1>have+.05); B[k]=x.argmin(0); E[k]=x.min(0)
        r=REST*pos(2.8-(t1[k]-t0[:k+1])) if k<n-1 else np.zeros(k+1)
        y=E[:k+1]+S_[k+1]-S_[:k+1]+r[:,None]*short; I_[k]=y.argmin(0); V_[k]=y.min(0)
    c=int(V_[-1].argmin()); o=[0]*n; k=n-1
    while k>=0:
        i=int(I_[k][c])
        for j in range(i,k+1): o[j]=C[c]
        if i==0: break
        c=int(B[i][c]); k=i-1
    return o
def movesof(p): return sum(a!=b for a,b in zip(p,p[1:]))
# 5. the calmest path: a move costs more and more until there are few enough; then the look at a whole new page is given up too
K=K0; tries=[(b,False) for b in (1.8,2.6,3.6,5,7,9)]+[(b,True) for b in (3.6,5,7,9,12,16,22)]
for base,plain in tries:
    if plain and not any(q.whole for q in Q[1:]) and base<12: continue
    if plain:
        for k,q in enumerate(Q):
            if q.whole and k: q.whole=False; KQ[k]=costs(q); q.was=True
        K=np.array([k[IDX] for k in KQ])
    P=path(base,K)
    if movesof(P)<=CALM*N/FPS/60: break
# 6. the moves: there when the pointer gets there or the voice names the place
holds=[]
for k,w in enumerate(P):
    if holds and holds[-1]['w']==w: holds[-1]['b']=Q[k].b; holds[-1]['k'].append(k)
    else: holds.append({'w':w,'a':Q[k].a,'b':Q[k].b,'k':[k]})
moves=[]
for h,g in zip(holds,holds[1:]):
    a,b=h['w'],g['w']; k=g['k'][0]; dist=math.hypot(a[0]+a[2]/2-b[0]-b[2]/2,a[1]+a[2]/ASP/2-b[1]-b[2]/ASP/2)/math.sqrt(a[2]*b[2]); zoom=abs(math.log(a[2]/b[2]))
    calm=min(2.0,max(.8,1.3*dist,.8+.55*zoom)); quick=max(.6,.95*dist,.6+.5*zoom)
    t=due(k,b,a)-.1; l=left(h['k'][-1]); prev=moves[-1]['at']+moves[-1]['for'] if moves else 0.; l=max(l,prev+(.6 if moves else 0))
    if Q[k].whole: l=max(prev,Q[k].a/FPS-.1); t=l+calm           # to the whole screen: when the new page is there, not before
    if Q[k].fresh and not Q[k].whole: l=max(prev,min(l,Q[k].a/FPS)) if Q[k].came else max(prev,Q[k].a/FPS-.1); t=max(t,l+quick)
    room=t-l; dur=calm if room>=calm else max(quick,room); st=max(l,t-dur)
    if st+dur>g['b']/FPS-.15: dur=max(.6,g['b']/FPS-.15-st)
    moves.append({'at':round(st,3),'for':round(dur,3),'to':b})
# 7. what the rule can't do for a single film: by-hand.json, each entry with its reason. An entry whose move is no longer planned stops the run
for e in HAND.get('moves',[]):
    m=[m for m in moves if abs(m['at']-e['was'])<.02]
    if len(m)!=1: raise SystemExit(f"{slug}: by-hand.json names a move at {e['was']} s that isn't planned")
    if e.get('drop'): moves.remove(m[0])
    else: m[0].update({k:e[k] for k in ('at','for','to') if k in e})
json.dump({'film':f'{clone}/'+d['film'],'frames':N,'aspect':ASP,'first':holds[0]['w'],'moves':moves,'price':base,'plain':plain,'cues':[[k for k in h['k']] for h in holds]},open(f"{os.environ.get('OUT',work+'/plans')}/{slug}.plan",'w'),indent=1)
if V:
    for h in holds:
        w=h['w']; print('%6.2f-%6.2f %s w%4d (%4d,%4d) %s'%(h['a']/FPS,h['b']/FPS,'WHOLE' if w==WHOLE else '     ',w[2],w[0],w[1],sorted({n[0] for k in h['k'] for n in Q[k].named})))
print(f'{slug}: {len(Q)} stills, {len(holds)} rests, {len(moves)} moves, {len(moves)/N*FPS*60:.1f} a minute, price of a move {base}{" without the looks at a whole page" if plain else ""}')
