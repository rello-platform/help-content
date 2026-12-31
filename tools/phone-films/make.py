"""Makes phone films one after another and proves each against its computer film. Goes on where it stopped.
usage: make.py <clone> <work> <out> <minutes>   Stops starting new films after <minutes>.
Ends with 1 when a film can't be made or its proof is not good."""
import sys,os,json,glob,time,math,hashlib,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from common import *
from proved import read,digest
import cv2
LIMIT=10_000_000                     # VIDEO_LIMITS.mp4 of help-content
clone,work,out,mins=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4]); here=os.path.dirname(os.path.abspath(__file__)); t0=time.time()
for f in ('films','sheets','posters','proof'): os.makedirs(f'{out}/{f}',exist_ok=True)
run=lambda *a:subprocess.run([str(x) for x in a],capture_output=True,text=True)
def probe(f):
    r=json.loads(run('ffprobe','-v','error','-count_packets','-show_entries','stream=codec_type,codec_name,profile,width,height,nb_read_packets,duration','-of','json',f).stdout)['streams']; return {s['codec_type']:s for s in r}
sound=lambda f:run('ffmpeg','-v','error','-i',f,'-map','0:a','-c','copy','-f','md5','-').stdout.strip()
def shift(P,film,phone):
    """the same place cut out of the computer film by another program: the largest shift, in dots of the recording"""
    a,b=cv2.VideoCapture(film),cv2.VideoCapture(phone); N=P['frames']; d=[]; G=lambda i:cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),(0,0),2).astype(np.float32)
    for n in sorted({int(N*x) for x in np.linspace(.01,.99,10)}|{int((m['at']+m['for']/2)*FPS) for m in P['moves']}):
        a.set(1,n); b.set(1,n); _,g=a.read(); _,h=b.read(); x,y,w=view(P,n/FPS); H,W=h.shape[:2]; s=W/w
        c=cv2.copyMakeBorder(g,450,450,0,0,cv2.BORDER_CONSTANT,value=(39,24,17)); e=cv2.warpAffine(c,np.float32([[s,0,-x*s],[0,s,-(y+450)*s]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        (dx,dy),q=cv2.phaseCorrelate(G(e),G(h),cv2.createHanningWindow((W,H),cv2.CV_32F)); d.append((math.hypot(dx,dy)/s,float(np.abs(G(e)-G(h)).mean())))
    return round(max(x[0] for x in d),2),round(max(x[1] for x in d),1),len(d)
L=sorted(glob.glob(f'{work}/plans/*.plan')); n=0; failed=[]
for p in L:
    s=os.path.basename(p)[:-5]; proof=f'{out}/proof/{s}.json'
    q,why=read(proof,p)
    if q or why=='not good': continue      # made from this plan already: it would only come out the same
    if time.time()-t0>mins*60: break
    plan=digest(p); P=json.load(open(p)); app=json.load(open(f'{work}/all/{s}.read'))['app']; film=f'{clone}/videos/{app}/{s}.mp4'; o=f'{out}/films/{app}--{s}-phone.mp4'; t=time.time()
    for crf in ('24','25','26','27'):      # a film over the limit is packed one step tighter; every other film as the computer's
        r=run(sys.executable,f'{here}/render.py',p,o,'1080','0x111827','4',crf)
        if r.returncode or os.path.getsize(o)<=LIMIT: break
    if r.returncode: print('FAILED render',s,r.stderr[-300:]); failed.append(s); continue
    A,B=probe(film),probe(o); q={'plan':plan,'crf':int(crf),'app':app,'slug':s,'moves':len(P['moves']),'frames':[int(A['video']['nb_read_packets']),int(B['video']['nb_read_packets'])],'length':[A['video']['duration'],B['video']['duration']],
       'sound':[sound(film),sound(o)],'size':[B['video']['width'],B['video']['height']],'codec':B['video']['codec_name'],'bytes':[os.path.getsize(film),os.path.getsize(o)],'madeFrom':hashlib.sha256(open(film,'rb').read()).hexdigest()[:8],'sha256':hashlib.sha256(open(o,'rb').read()).hexdigest()}
    q['shift'],q['difference'],q['looked']=shift(P,film,o)
    b=open(o,'rb').read(4000000); q['faststart']=0<b.find(b'moov')<b.find(b'mdat')
    c=cv2.VideoCapture(o); a,e,_=[x for x in rests(P) if x[2][2]<SW][0]; c.set(1,int((a+(e-a)*.75)*FPS)); ok,g=c.read(); cv2.imwrite(f'{out}/posters/{app}--{s}-phone.webp',g,[cv2.IMWRITE_WEBP_QUALITY,82]); q['poster']=os.path.getsize(f'{out}/posters/{app}--{s}-phone.webp')
    k=run(sys.executable,f'{here}/sheet.py',clone,app,s,work,p,f'{out}/sheets/{s}.jpg',o); q['sheet']=k.returncode==0
    q['good']=q['frames'][0]==q['frames'][1]==P['frames'] and q['length'][0]==q['length'][1] and q['sound'][0]==q['sound'][1]!='' and q['size']==[1080,1350] and q['codec']=='h264' and q['bytes'][1]<=LIMIT and q['poster']<=1_000_000 and q['faststart'] and q['shift']<=1 and q['sheet']
    q['seconds']=round(time.time()-t); json.dump(q,open(proof,'w'),indent=1); n+=1; print('good' if q['good'] else 'LOOK',s,q['frames'][1],'frames',q['bytes'][1],'bytes, shift',q['shift'],'·',q['seconds'],'s',flush=True)
print(n,'made now;',len(glob.glob(f'{out}/proof/*.json')),'of',len(L))
failed+=[os.path.basename(p)[:-5] for p in L if read(f'{out}/proof/{os.path.basename(p)[:-5]}.json',p)[1]=='not good']
if failed: print('NOT GOOD:',failed); sys.exit(1)
