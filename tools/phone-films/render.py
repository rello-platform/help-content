"""Makes the phone version of a film from its plan, with ffmpeg alone. usage: render.py plan.json out.mp4 [width] [band colour] [threads] [crf]"""
import json,sys,math,subprocess
P=json.load(open(sys.argv[1])); out=sys.argv[2]; OW=int(sys.argv[3]) if len(sys.argv)>3 else 1080; BAND=sys.argv[4] if len(sys.argv)>4 else '0x111827'; TH=sys.argv[5] if len(sys.argv)>5 else '4'; CRF=sys.argv[6] if len(sys.argv)>6 else '24'
A=P['aspect']; CW=1440; CH=int(round(CW/A/2)*2); PAD=(CH-900)//2; OH=int(round(OW/A/2)*2)
x,y,w=P['first']; X=[f'{x:.3f}']; Y=[f'{y+PAD:.3f}']; W=[f'{w:.3f}']
for m in P['moves']:
    a,b,v=m['to']; s,d=m['at'],m['for']
    u=f'clip(((on-1)/30-{s})/{d},0,1)'; e=f'(st(0,{u})*0+ld(0)*ld(0)*ld(0)*(ld(0)*(ld(0)*6-15)+10))'      # still at both ends
    r=v/w; k=e if abs(r-1)<1e-6 else f'((pow({r:.6f},{e})-1)/{r-1:.6f})'                                      # an even zoom, not one that races at its end
    if a!=x: X.append(f'{a-x:.3f}*{k}')
    if b!=y: Y.append(f'{b-y:.3f}*{k}')
    if v!=w: W.append(f'{v-w:.3f}*{k}')
    x,y,w=a,b,v
X,Y,W=['+'.join(t).replace('+-','-') for t in(X,Y,W)]; H=f'({W})*{CH/CW:.6f}'
f=(f"[0:v]pad={CW}:{CH}:0:{PAD}:color={BAND},perspective=x0='{X}':y0='{Y}':x1='{X}+{W}':y1='{Y}':x2='{X}':y2='{Y}+{H}':x3='{X}+{W}':y3='{Y}+{H}':interpolation=cubic:sense=source:eval=frame,"
   f"scale={OW}:{OH}:flags=lanczos,format=yuv420p[v]")
open(out+'.filter','w').write(f)
# the same encoder settings as the film (record-core.ts X264_ARGS); the sound is copied, not made again
subprocess.run(['nice','ffmpeg','-v','error','-y','-threads','2','-filter_complex_threads',TH,'-i',P['film'],'-/filter_complex',out+'.filter','-map','[v]','-map','0:a?','-c:a','copy','-threads',TH,'-c:v','libx264','-preset','slow','-tune','stillimage','-crf',CRF,'-profile:v','high','-level:v','4.0','-movflags','+faststart',out],check=True)
