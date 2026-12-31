"""A film's proof belongs to the plan it was made from. Python's own library only: make.py, proof.py and put.py read proofs here."""
import os,json,hashlib
def digest(path):
    with open(path,'rb') as f: return hashlib.sha256(f.read()).hexdigest()
def read(proof,plan):
    """(the proof, None) when it is a good one of the plan as it stands now; else (None, why not). Unreadable is not the same as missing."""
    if not os.path.exists(proof): return None,'no proof'
    try:
        with open(proof) as f: q=json.load(f)
        now=digest(plan)
    except (OSError,ValueError): return None,"its proof or its plan can't be read"
    if not isinstance(q,dict) or q.get('plan')!=now: return None,'a proof of another plan'
    if q.get('good') is not True: return None,'not good'
    return q,None
