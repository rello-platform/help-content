"""What the rule and its checks both need: a film's facts, the names its captions say, and where a plan looks at a moment."""
import json,re,math,os
import numpy as np
from difflib import SequenceMatcher
from PIL import ImageFont
SW,SH,FPS,PHONE,ASP=1440,900,30,343,.8
START=(1370,450)                     # the recorder parks the pointer here, over nothing, when a scene opens
F=ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',100)
size=lambda t,w:w/max(1,F.getlength(t))*100/1.06     # letter size from the width of the words; the apps' type runs 6% wider than Helvetica
clean=lambda s:re.sub(r'\s+',' ',re.sub(r'[^\w:&\' ]',' ',s)).strip()
def dialog(f):
    """the whole of a dialog over a dimmed page: its white part, as far up and down as its sides go"""
    lx,ly,lw,lh=f['lit']; V=[v for v in f['v'] if v[2]-v[1]<SH*.95]
    if lw<SW:
        s=[v for v in V if min(abs(v[0]-lx),abs(v[0]-lx-lw))<=8 and v[1]<ly+lh and v[2]>ly]
        a,b=min([ly]+[v[1] for v in s]),max([ly+lh]+[v[2] for v in s]); return [lx,a,lw,b-a]
    if np.unpackbits(np.frombuffer(bytes.fromhex(f['full']),np.uint8))[:12960].mean()<.6: return f['lit']      # the page isn't dimmed
    p=[(b[0]-a[0],a,b) for a in V for b in V if 250<=b[0]-a[0]<=900 and a[2]-a[1]>=200 and min(a[2],b[2])-max(a[1],b[1])>.9*max(a[2]-a[1],b[2]-b[1])]
    p=[x for x in p if not any(abs(v[1]-x[1][1])<9 and abs(v[2]-x[1][2])<9 and v is not x[1] and v is not x[2] for v in V)]
    if not p: return f['lit']
    # one that floats, before a panel that runs to the foot of the screen
    w,a,b=max(p,key=lambda x:(x[1][2]<SH-6,x[0]*(x[1][2]-x[1][1])))
    return [a[0],min(a[1],b[1]),w,max(a[2],b[2])-min(a[1],b[1])]
def film(clone,app,slug,work):
    d=json.load(open(f'{work}/all/{slug}.read')); d['T']=json.load(open(f'{work}/all/{slug}.json'))
    md=open(f'{clone}/articles/{app}/{slug}.md').read()   # the names a guide sets in bold are the names of things on the screen
    n={clean(re.sub(r'\{\{app\}\}','Rallyroo' if app=='rello' else 'PathfinderPro',b)) for b in re.findall(r'\*\*(.+?)\*\*',md)}
    d['names']=sorted((x for x in n if len(x)>2),key=lambda x:(-len(x),x))
    for f in d['facts']:
        lx,ly,lw,lh=f['lit']=dialog(f); f['W']=[(t,x,y,w,h,size(t,w)) for t,x,y,w,h in f['words'] if len(t)>1 and lx<=x+w/2<=lx+lw and ly<=y+h/2<=ly+lh]
        C=np.unpackbits(np.frombuffer(bytes.fromhex(f['cells']),np.uint8))[:12960].reshape(90,144).astype(bool); f['all']=C.copy()
        for x,a,b in f['v']: C[a//10:b//10+1,max(0,x//10-1):x//10+1]=False        # the outline of a card is nothing to look at by itself
        for y,a,b in f['h']: C[max(0,y//10-1):y//10+1,a//10:b//10+1]=False
        for _,x,y,w,h,_ in f['W']: C[int(y//10):int((y+h)//10)+1,int(x//10):int((x+w)//10)+1]=True
        if 'full' in f: C|=np.unpackbits(np.frombuffer(bytes.fromhex(f['full']),np.uint8))[:12960].reshape(90,144).astype(bool)     # a filled area is something, not an empty one
        f['C']=C
    return d
def said(d):
    """[(cue number, name, second it is said)]: the place of the name in its line gives the moment. A name inside a longer one isn't said"""
    o=[]
    for i,(a,b,t) in enumerate(d['cues']):
        c=clean(t); taken=[]
        for n in d['names']:
            for m in re.finditer(r'(?<!\w)'+re.escape(n)+r'(?!\w)',c):
                if any(m.start()<e and s<m.end() for s,e in taken): continue
                taken.append((m.start(),m.end())); o.append((i,n,a+(b-a)*m.start()/max(1,len(c)))); break
    return sorted(o,key=lambda x:x[2])
def places(n,words):
    """every place where the name n stands among these lines of words: [(x,y,w,h,letter size)]"""
    o=[]
    for t,x,y,w,h,s in words:
        c=clean(t); i=c.lower().find(n.lower())
        if i<0 and len(n)>6 and SequenceMatcher(None,c.lower(),n.lower()).ratio()>.78: i=0; c=n
        if i<0 or len(c)>len(n)*2+4: continue
        u=w/max(1,len(c)); o.append((x+u*i,y,u*len(n),h,s))
    return o
def view(P,t):
    x,y,w=P['first']
    for m in P['moves']:
        u=min(1,max(0,(t-m['at'])/m['for']))
        if u<=0: break
        e=u*u*u*(u*(u*6-15)+10); a,b,v=m['to']; r=v/w; k=e if abs(r-1)<1e-6 else (r**e-1)/(r-1)
        x,y,w=x+(a-x)*k,y+(b-y)*k,w+(v-w)*k
        if u<1: break
    return x,y,w
inside=lambda v,p,slack=3:p[0]>=v[0]-slack and p[0]+p[2]<=v[0]+v[2]+slack and p[1]>=v[1]-slack and p[1]+p[3]<=v[1]+v[2]/ASP+slack
def rests(P):
    o=[];a=0.;v=P['first']
    for m in P['moves']: o.append((a,m['at'],v)); a=m['at']+m['for']; v=m['to']
    return o+[(a,P['frames']/FPS,v)]
