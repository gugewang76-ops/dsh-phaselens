from reference import BASE,D,IDS,read_data,init
import gzip, json,sys,csv,re,hashlib,time
from pathlib import Path
def extra():
    candidates=[]
    with (D/'9606.tsv').open(encoding='utf8') as f:
        for acc,entry,gene,protein,n,seq,sv in list(csv.reader(f,delimiter='\t',quoting=csv.QUOTE_NONE))[1:]:
            if re.fullmatch(r'[ACDEFGHIKLMNPQRSTVWY]{21,}',seq) and acc not in IDS:
                candidates.append((acc,entry,seq))
    by_len=sorted(candidates,key=lambda x:(len(x[2]),x[0]))
    natural=sorted(candidates,key=lambda x:hashlib.sha256(('phase-v1:'+x[0]).encode()).hexdigest())[:256]
    natural+=by_len[:4]+by_len[-2:]
    data=read_data()
    data.update({a:(b,c) for a,b,c in natural})
    for n in (21,22,23,24,25,30,31,32,50,63,64,127,128,255,256,499):
        key='len'+str(n)
        data[key]=(key,data['P35637'][1][:n])
    return data
def run(which):
    data=extra()
    t=time.perf_counter()
    print('Start',which,len(data),sum(len(v[1]) for v in data.values()),max(len(v[1]) for v in data.values()),flush=True)
    dest=D/'check'
    dest.mkdir(exist_ok=True)
    call=init(which,dest)
    res={}
    if which=='meta':
        import metapredict as m
        for i,(id_,(name,seq)) in enumerate(data.items()):
            rec={'sequence':seq}
            for v in ['V3','V2']:
                obj=m.predict_disorder(seq,version=v,device='cpu',return_domains=True,round_values=True)
                assert len(obj.disorder)==len(seq)
                rec[v]={'values':[round(float(x),4) for x in obj.disorder],'domains':obj.disordered_domain_boundaries}
            res[id_]=rec
            if i%50==0: print(i,round(time.perf_counter()-t,1),flush=True)
    if which=='cat':
        entries=list(data.items())
        for i in range(0,len(entries),12):
            r=call(dict(entries[i:i+12]))
            for k,d in r.items():
                res[k]={'global':d['globalScore'],'values':[round(x,12) for x in d['scores']]}
            if i%48==0: print(i,round(time.perf_counter()-t,1),flush=True)
    temp=dest/(which+'.json.gz')
    with gzip.open(temp,'wt',encoding='utf8',compresslevel=4) as f:
        json.dump(res,f,default=lambda x:x.item(),allow_nan=False,separators=(',',':'))
    print('done',which,round(time.perf_counter()-t,1),temp.stat().st_size,flush=True)
if __name__=='__main__': run(sys.argv[1])
