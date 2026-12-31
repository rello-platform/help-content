"""One check for each point of the rule, on plans made by any version of it. usage: judge.py clone work <folder with .plan files> [-v]"""
import sys,glob,os,json,math
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from common import *
clone,work,plans=sys.argv[1:4]; V='-v' in sys.argv; ALL={}
def largest_empty(c):
    """the share of the frame that its largest empty rectangle takes"""
    h=np.zeros(c.shape[1],int);best=0
    for row in c:
        h=np.where(row,0,h+1);st=[]
        for i,v in enumerate(list(h)+[0]):
            j=i
            while st and st[-1][1]>=v: j,u=st.pop(); best=max(best,u*(i-j))
            st.append((j,v))
    return best/c.size
for f in sorted(glob.glob(f'{plans}/*.plan')):
    s=os.path.basename(f)[:-5]; P=json.load(open(f)); app=json.load(open(f'{work}/all/{s}.read'))['app']; d=film(clone,app,s,work); T=d['T']; N=len(T); r={'min':N/FPS/60,'note':[]}
    st=d['stills']; at=lambda t:min(range(len(st)),key=lambda k:max(st[k][0]/FPS-t,t-st[k][1]/FPS,0))
    # 1a the frame holds the place before the pointer gets there
    i=0;n=m=0
    while i<N:
        j=i
        while j<N and abs(T[j][0]-T[i][0])<=2 and abs(T[j][1]-T[i][1])<=2: j+=1
        if j-i>=15 and not(abs(T[i][0]-START[0])<4 and abs(T[i][1]-START[1])<4):
            n+=1
            if not inside(view(P,i/FPS),(T[i][0],T[i][1],0,0),0): m+=1; r['note'].append('pointer %.1f s'%(i/FPS))
        i=max(j,i+1)
    r['place']=(n-m,n)
    # 1b … and the thing before the voice names it, large enough to read
    n=m=0; S=said(d); cue={}
    for c,nm,t in S:
        k=at(t+.2); p=places(nm,d['facts'][k]['W'])
        if not p: continue
        n+=1; v=view(P,t+.2); ok=any(inside(v,q) and q[4]*PHONE/v[2]>=7.9 for q in p); cue.setdefault(c,[]).append((nm,p,t)); r['strict']=r.get('strict',0)+ok
        # it also counts when the reader saw it earlier in the same line, for half a second or more: many are pressed before the voice is done
        ok=ok or sum(any(inside(view(P,u),q) and q[4]*PHONE/view(P,u)[2]>=7.9 for q in places(nm,d['facts'][at(u)]['W'])) for u in np.arange(d['cues'][c][0]-.3,t+.2,.1))>=5
        if not ok: m+=1; r['note'].append('%s, said %.1f s (%s)'%(nm,t,'letters %.1f'%(max(q[4] for q in p)*PHONE/v[2]) if any(inside(v,q) for q in p) else 'there at %.1f'%next((u for u in np.arange(t+.2,t+6,.1) if any(inside(view(P,u),q) for q in p)),99)))
    r['name']=(n-m,n)
    # 2 calm
    mv=P['moves']; r['moves']=len(mv); x=P['first']; fast=0
    for q in mv: a=q['to']; fast=max(fast,max(abs(a[0]+a[2]/2-x[0]-x[2]/2),abs(a[1]+a[2]/1.6-x[1]-x[2]/1.6))/math.sqrt(a[2]*x[2])*1.875/q['for']); x=a
    r['fast']=fast
    # 3 words cut at a side, and 4 frames with nothing in more than two fifths at one side: over the time the frame rests
    cut=see=fit=0.;half=0;nr=0
    for a,b,(x,y,w) in rests(P):
        if w>=SW or b-a<.8: continue
        nr+=1;h=w/ASP;U=None;I=slice(max(0,int(y/10)),int((y+h)/10)+1),slice(max(0,int(x/10)),int((x+w)/10)+1)
        for k,(p,q) in enumerate(st):
            o=min(b,q/FPS)-max(a,p/FPS)
            if o<=.2: continue
            for t,bx,by,bw,bh,_ in d['facts'][k]['W']:
                if by+bh/2<y or by+bh/2>y+h or bx+bw<x or bx>x+w: continue
                see+=o; y_=(bx<x-3 and bx+bw>x+3) or (bx<x+w-3 and bx+bw>x+w+3); cut+=o*y_; fit+=o*(y_ and bw<.8*w)
            U=d['facts'][k]['C'][I] if U is None else U|d['facts'][k]['C'][I]      # a menu that opens during the rest fills the frame
        if U is not None and largest_empty(U)>.4: half+=1; r['note'].append('half empty %.1f s'%a)
    r['cut']=(cut,see); r['fit']=(fit,see); r['half']=(half,nr)
    # 5 a line that names several things: all of them at some moment of the line, unless no frame could hold them with letters of 8 px
    n=m=0
    for c,L in cue.items():
        if len(L)<2: continue
        a,b,_=d['cues'][c]; Bx=[min(p,key=lambda q:q[0]+q[1]) for _,p,_ in L]; x0=min(q[0] for q in Bx);x1=max(q[0]+q[2] for q in Bx);y0=min(q[1] for q in Bx);y1=max(q[1]+q[3] for q in Bx)
        w=max(x1-x0,(y1-y0)*ASP)+12
        if min(q[4] for q in Bx)*PHONE/w<8: continue
        n+=1; ok=any(all(any(inside(view(P,t),q) and q[4]*PHONE/view(P,t)[2]>=7.9 for q in p) for _,p,_ in L) for t in np.arange(a,b+.6,.2)); 
        if not ok: m+=1; r['note'].append('list at %.1f s: %s'%(a,', '.join(x[0] for x in L)))
    r['list']=(n-m,n); ALL[s]=r
A=list(ALL.items()); add=lambda k:(sum(r[k][0] for _,r in A),sum(r[k][1] for _,r in A)); rate=lambda r:r['moves']/r['min']
print(len(A),'films'); g=add
print('1a the place in the frame when the pointer gets there: %d of %d'%g('place')); print('1b the thing in the frame, 8 px or more, when the voice names it: %d of %d (at that very moment %d)'%(*g('name'),sum(r.get('strict',0) for _,r in A)))
print('2  moves a minute: all %.1f, most %.1f; films over 10: %d; films with a pan over 2 widths a second: %d'%(sum(r['moves'] for _,r in A)/sum(r['min'] for _,r in A),max(rate(r) for _,r in A),sum(rate(r)>10 for _,r in A),sum(r['fast']>2 for _,r in A)))
c=g('cut'); f_=g('fit'); print('3  lines of words cut at a side: %.1f%% of those in sight; of lines that would fit: %.1f%%'%(100*c[0]/c[1],100*f_[0]/f_[1])); print('4  rests with one empty area over two fifths of the frame: %d of %d'%g('half')); print('5  lines naming several things that could fit, with all in the frame: %d of %d'%g('list'))
if V:
    for s,r in A: print('%-62s place %d/%d name %d/%d moves/min %.1f fast %.1f cut %.0f%% half %d list %d/%d'%(s,*r['place'],*r['name'],rate(r),r['fast'],100*r['cut'][0]/max(1e-9,r['cut'][1]),r['half'][0],*r['list'])); print('      ',' · '.join(r['note'])) if r['note'] else None
json.dump({s:{**r,'rate':rate(r)} for s,r in A},open(f'{plans}/judge.json','w'))
n=t=0
for f in glob.glob(f'{plans}/*.plan'):
    P=json.load(open(f)); x=P['first']
    for m in P['moves']:
        a=m['to']; D=math.hypot(a[0]+a[2]/2-x[0]-x[2]/2,a[1]+a[2]/1.6-x[1]-x[2]/1.6)/math.sqrt(a[2]*x[2]); n+=D<.35 and abs(math.log(a[2]/x[2]))<.3; t+=1; x=a
print('2b moves so small that they show nothing new: %d of %d'%(n,t))
h=k=0
for f in glob.glob(f'{plans}/*.plan'):
    P=json.load(open(f)); R=rests(P)
    for i,(a,b,v) in enumerate(R[:-1]):
        if i and v[2]<SW: k+=1; h+=b-a<1.2
print('2c stops too short to look around in (under 1.2 s): %d of %d'%(h,k))
# 6 the pointer rests a while: the words in its own row in the frame (as much of them as fits), and its own card, not the neighbour's
n=m=k=l=0; bad=[]
for f in sorted(glob.glob(f'{plans}/*.plan')):
    s=os.path.basename(f)[:-5]; P=json.load(open(f)); d=film(clone,json.load(open(f'{work}/all/{s}.read'))['app'],s,work); T=d['T']
    for (a,b),q in zip(d['stills'],d['facts']):
        if b-a<1.5*FPS: continue
        x,y=T[(a+b)//2][:2]; v=view(P,(a+b)/2/FPS); W,H=v[2],v[2]/ASP
        if v[2]>=SW or abs(x-START[0])<4 and abs(y-START[1])<4 or not inside(v,(x,y,0,0),0): continue
        o=[w for w in q['W'] if w[2]-5<=y<=w[2]+w[4]+5]; o=sorted(o,key=lambda w:max(w[1]-x,x-w[1]-w[3],0))[:1]
        if o and o[0][3]<=560 and max(o[0][1]-x,x-o[0][1]-o[0][3],0)<300:
            w=o[0]; n+=1; g=(min(w[1]+w[3],v[0]+W)-max(w[1],v[0]))/w[3]
            if g<.5: m+=1; bad.append('%s %.1f row'%(s,a/FPS))
        E=[e for e in q['v'] if e[1]<=y<=e[2] and e[2]-e[1]<SH*.95]; c=[(r[0]-e[0],max(e[1],r[1]),min(e[2],r[2])) for e in E for r in E if e[0]<x<r[0] and 250<=r[0]-e[0]<=1000 and abs(e[1]-r[1])<12 and abs(e[2]-r[2])<12]
        if c:
            _,t,u=min(c); k+=1
            if (min(u,v[1]+H)-max(t,v[1]))/min(H,u-t)<.5: l+=1; bad.append('%s %.1f card'%(s,a/FPS))
print('6a rests of the pointer with less than half of the words in its row in the frame: %d of %d'%(m,n)); print('6b … with less than half of its own card: %d of %d'%(l,k))
if V: print('   ',' · '.join(bad))
