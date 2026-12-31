"""Runs one step for every film. usage: all.py <read|plan> clone work [jobs]"""
import sys,glob,os,subprocess,concurrent.futures as cf
step,clone,work=sys.argv[1:4]; J=int(sys.argv[4]) if len(sys.argv)>4 else 2; [os.makedirs(f'{work}/{d}',exist_ok=True) for d in ('all','plans')]; here=os.path.dirname(os.path.abspath(__file__))
def one(f):
    app,s=f.split('/')[-2],os.path.basename(f)[:-4]
    r=subprocess.run(['nice',sys.executable,f'{here}/{step}.py',clone,app,s,work],capture_output=True,text=True,env=dict(os.environ,OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1'))
    open(f'{work}/all/{s}.{step}.txt','w').write(r.stdout+r.stderr); return s,r.returncode
L=set(glob.glob(f'{clone}/videos/*/*.mp4')); L=sorted(f for f in L if not (f.endswith('-phone.mp4') and f[:-10]+'.mp4' in L))      # a guide's own name may end in -phone
with cf.ThreadPoolExecutor(J) as x: r=list(x.map(one,L))
print(step,sum(c==0 for _,c in r),'of',len(L),'· failed:',[s for s,c in r if c])
