"""All films together: every plan has its film, every film its proof, and each film where it is kept is the one that was proved. usage: proof.py clone work out <folder with films>"""
import sys,os,glob,json,hashlib
clone,work,out,keep=sys.argv[1:5]; P=sorted(os.path.basename(p)[:-5] for p in glob.glob(f'{work}/plans/*.plan')); bad=[]; tot=old=0; most=(0,''); crf={}
F={os.path.basename(f) for f in glob.glob(f'{keep}/*.mp4')}
for s in P:
    j=f'{out}/proof/{s}.json'
    if not os.path.exists(j): bad.append((s,'no proof')); continue
    q=json.load(open(j)); f=f"{q['app']}--{s}-phone.mp4"; h=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
    if f not in F: bad.append((s,'no film')); continue
    F.discard(f); src=f"{clone}/videos/{q['app']}/{s}.mp4"
    for ok,what in((q['good'],'not good'),(h(f'{keep}/{f}')==q['sha256'],'another film than the one proved'),(h(src)[:8]==q['madeFrom'],"the computer's film has changed"),(q['moves']==len(json.load(open(f'{work}/plans/{s}.plan'))['moves']),'another plan'),(q['frames'][0]==q['frames'][1],'frames'),(q['length'][0]==q['length'][1],'length'),(q['sound'][0]==q['sound'][1],'sound'),(q['bytes'][1]<=10_000_000,'size')):
        if not ok: bad.append((s,what))
    tot+=q['bytes'][1]; old+=q['bytes'][0]; most=max(most,(q['bytes'][1],s)); crf[q.get('crf',24)]=crf.get(q.get('crf',24),0)+1
print(f'{len(P)} plans, {len(P)-len({b[0] for b in bad})} proved; films without a plan: {sorted(F)}; not in order: {bad}'); print(f'{tot/1e6:.1f} MB ({old/1e6:.1f} for a computer), largest {most[0]} {most[1]}; packed at {crf}')
