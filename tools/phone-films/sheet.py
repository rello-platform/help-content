"""A sheet for one film: a still for each stop of the frame (more for a long one) beside the words said there.
usage: sheet.py <clone> <app> <slug> <work> <plan> <out.jpg> [phone film]   With no phone film the stills are cut from the computer film."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from common import *
import cv2,textwrap
from PIL import Image,ImageDraw
clone,app,slug,work,plan,out=sys.argv[1:7]; phone=sys.argv[7] if len(sys.argv)>7 else None
P=json.load(open(plan)); d=film(clone,app,slug,work); c=cv2.VideoCapture(phone or f'{clone}/'+d['film']); W,H_,TX,N=228,285,92,8; PAD=(1800-900)//2; tiles=[]
def still(t):
    c.set(1,min(P['frames']-1,int(t*FPS))); ok,g=c.read()
    if not ok: raise SystemExit(f'{slug}: no picture at {t:.1f} s')
    if phone: return cv2.resize(g,(W,H_),interpolation=cv2.INTER_AREA)
    x,y,w=view(P,t); g=cv2.copyMakeBorder(g,PAD,PAD,0,0,cv2.BORDER_CONSTANT,value=(39,24,17)); M=np.float32([[W/w,0,-x*W/w],[0,W/w,-(y+PAD)*W/w]])
    k=max(1,int(w/W)); return cv2.warpAffine(cv2.blur(g,(k,k)) if k>1 else g,M,(W,H_),flags=cv2.INTER_AREA)
for i,(a,b,v) in enumerate(rests(P)):
    L=b-a; n=1 if L<4.5 else 2 if L<11 else 3
    for j in range(n):
        p,q=a+L*j/n,a+L*(j+1)/n; t=q-.12 if n>1 or L<1 else a+L*.7
        # a still just after the pointer has come to rest says most
        words=' '.join(x[2] for x in d['cues'] if min(x[1],q+(.4 if j==n-1 else 0))-max(x[0],p-(.6 if j==0 else 0))>min(.5,(x[1]-x[0])/2))
        tiles.append((still(t),i+1,t,words))
F1=ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',12); rows=(len(tiles)+N-1)//N; I=Image.new('RGB',(N*(W+8),22+rows*(H_+TX+6)),'white'); D=ImageDraw.Draw(I)
D.text((4,4),f'{slug}  ·  {len(P["moves"])} moves in {P["frames"]/FPS:.0f} s',fill='black',font=F1)
for k,(g,i,t,w) in enumerate(tiles):
    x,y=(k%N)*(W+8)+4,22+(k//N)*(H_+TX+6); I.paste(Image.fromarray(g[:,:,::-1]),(x,y)); D.rectangle((x-1,y-1,x+W,y+H_),outline=(120,120,120)); D.rectangle((x,y,x+58,y+15),fill=(20,20,20)); D.text((x+3,y+1),f'{i} · {t:.1f}',fill='white',font=F1)
    D.multiline_text((x,y+H_+3),'\n'.join(textwrap.wrap(w,40)[:6]),fill='black',font=F1,spacing=2)
I.save(out,quality=80)
