"""Native grouped mode and version sensitivity, with actual 16 public UniProt sequences."""
import time
t0=time.perf_counter()
from reference import BASE,D,read_data
import sys,json,statistics,psutil
sys.path.insert(0,str(BASE/'vendor/metapredict-3.1.1'))
import torch,metapredict as meta
torch.set_num_threads(1)
proc=psutil.Process()
data={a:seq for a,(name,seq) in read_data().items()}
out={}
for version in ['V3','V2']:
    opts=dict(version=version,device='cpu',return_domains=True,silence_warnings=True,show_progress_bar=False)
    individual={k:meta.predict_disorder(seq,**opts) for k,seq in data.items()}
    timing={}
    for key,seq in [('batch',data),('one',data['Q13283'])]:
        durations=[]
        for i in range(12):
            t=time.perf_counter()
            scores=meta.predict_disorder(seq,**opts)
            dt=time.perf_counter()-t
            if i>0:durations.append(dt*1000)
        timing[key]={'ms':durations,'medianMs':statistics.median(durations),'peakMiB':proc.memory_info().peak_wset/2**20}
        if key=='batch':
            timing[key]['maxError']=max(abs(a-b) for k in data for a,b in zip(scores[k].disorder,individual[k].disorder))
            timing[key]['domainsMatch']=all(scores[k].disordered_domain_boundaries==individual[k].disordered_domain_boundaries for k in data)
    print(version,str(timing)[:540],flush=True)
    out[version]={'timing':timing,'profiles':{k:{'scores':v.disorder.tolist(),'domains':v.disordered_domain_boundaries} for k,v in individual.items()}}
(D/'summary/versions.json').write_text(json.dumps(out,default=lambda x:x.item()),'utf8')
