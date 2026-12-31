"""Puts finished phone films into the repository: film and poster beside the computer's, and `phone` in the guide's front matter.
usage: put.py <clone> <work> <out> [slug …]   Takes the films whose proof is good and of the plan as it stands. Writes nothing else in a
guide than video.phone. Ends with 1 when it puts nothing in place."""
import sys,os,re,glob,shutil,hashlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from proved import read
clone,work,out=sys.argv[1:4]; only=set(sys.argv[4:]); sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest(); todo=[]
for j in sorted(glob.glob(f'{out}/proof/*.json')):
    s=os.path.basename(j)[:-5]
    if only and s not in only: continue
    q,why=read(j,f'{work}/plans/{s}.plan')
    if why: raise SystemExit(f'{s}: {why}; nothing was put in place')
    app=q['app']
    film,poster=(f'{out}/{d}/{app}--{s}-phone.{e}' for d,e in (('films','mp4'),('posters','webp')))
    if sha(film)!=q['sha256']: raise SystemExit(f'{s}: not the film that was proved; nothing was put in place')
    if sha(f'{clone}/videos/{app}/{s}.mp4')[:8]!=q['madeFrom']: raise SystemExit(f"{s}: the computer's film has changed since; make the phone film again")
    md=f'{clone}/articles/{app}/{s}.md'; t=open(md,newline='').read()
    # quotes round madeFrom: eight digits, or 1234e567, would be read as a number
    block=f'  phone:\n    src: {s}-phone.mp4\n    poster: {s}-phone.webp\n    madeFrom: "{q["madeFrom"]}"\n'
    m=re.search(r'^video:\n(?:  .*\n)+',t,re.M)
    if not m: raise SystemExit(f'{s}: its front matter has no video with files')
    v=re.sub(r'^  phone:\n(?:    .*\n)+','',m[0],flags=re.M); v,n=re.subn(r'^(  chapters:)',lambda x:block+x[1],v,count=1,flags=re.M)
    if n!=1: raise SystemExit(f'{s}: its video has no chapters line to stand before')
    todo.append((film,poster,app,s,md,t[:m.start()]+v+t[m.end():]))
if only-{x[3] for x in todo}: raise SystemExit(f'no proof for {sorted(only-{x[3] for x in todo})}; nothing was put in place')
if not todo: raise SystemExit('no film has a proof; nothing was put in place')
for film,poster,app,s,md,t in todo:
    shutil.copyfile(film,f'{clone}/videos/{app}/{s}-phone.mp4'); shutil.copyfile(poster,f'{clone}/videos/{app}/{s}-phone.webp'); open(md,'w',newline='').write(t)
print(len(todo),'phone films in place')
