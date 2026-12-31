"""How long can the viewer read a thing the voice names? usage: glimpse.py clone work plans [seconds]   From one second before its line to two after it, while the film shows it."""
import sys,glob,os,json
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from common import *
clone,work,plans=sys.argv[1:4]; MIN=float(sys.argv[4]) if len(sys.argv)>4 else 1.
n=0; bad=[]
for f in sorted(glob.glob(f'{plans}/*.plan')):
    s=os.path.basename(f)[:-5]; P=json.load(open(f)); app=json.load(open(f'{work}/all/{s}.read'))['app']; d=film(clone,app,s,work); st=d['stills']
    at=lambda t:min(range(len(st)),key=lambda k:max(st[k][0]/FPS-t,t-st[k][1]/FPS,0))
    for c,nm,t in said(d):
        a,b,_=d['cues'][c]; there=seen=0.
        for u in np.arange(max(0,a-1),min(len(d['T'])/FPS,b+2),.1):
            p=places(nm,d['facts'][at(u)]['W'])
            if not p: continue
            there+=.1; v=view(P,u); seen+=.1*any(inside(v,q) and q[4]*PHONE/v[2]>=7.4 for q in p)
        if there<.5: continue
        n+=1
        if seen<min(MIN,.7*there): bad.append((s,nm,t,seen,there))
print(n,'named things on the screen;',len(bad),'readable for less than %.1f s (or 70 %% of a shorter showing)'%MIN)
for b in bad: print('%-58s %-30s said %6.1f  readable %.1f of %.1f s'%b)
