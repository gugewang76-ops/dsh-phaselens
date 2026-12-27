"""One fixed reference cohort, assessed with the authors' CLI code. No training or fitting of model weights."""
from reference import BASE,D,IDS
import re,csv,hashlib,sys,time,os,json
from pathlib import Path
start=time.perf_counter()
out=D/'out'/'human'
out.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(BASE/'vendor/psap'))
from psap import classifier
import psutil, loguru
proc=psutil.Process()
loguru.logger.remove()
loguru.logger.add(sys.stdout,level='INFO')
raw=D/'9606.tsv'
index={}
skipped=[]
with raw.open('r',encoding='utf-8') as f,(out/'panel.fasta').open('w',encoding='ascii') as g:
    for a,b,c,d,l,sq,v in sorted(list(csv.reader(f,delimiter='\t',quoting=csv.QUOTE_NONE))[1:]):
        assert int(l)==len(sq)
        assert b not in index
        if not re.fullmatch(r'[ACDEFGHIKLMNPQRSTVWY]{21,}',sq):
            skipped.append([a,l,sorted(set(sq)-set('ACDEFGHIKLMNPQRSTVWY'))])
            continue
        index[b]=[a,int(l),int(v),hashlib.sha256(sq.encode('ascii')).hexdigest()]
        g.write('>sp|'+a+'|'+b+'\n'+sq+'\n')
check=time.perf_counter()
print('prepared',len(index),'entries, omitted',len(skipped),flush=True)
classifier.predict(path=str(out/'panel.fasta'),out_dir=str(out),prefix='human')
end=time.perf_counter()
used=proc.memory_info()
records={}
with (out/'prediction_human.csv').open() as src,(out/'results.tsv').open('w',encoding='ascii',newline='') as dest:
    w=csv.writer(dest,delimiter='\t')
    w.writerow(['UniProt','aa','sv','sha256','psap','rank'])
    for row in csv.DictReader(src):
        ref=index[row['protein_name']]
        value=[float(row['PSAP_score']),float(row['rank'])]
        assert 0<=value[0]<=1 and 1<=value[1]<=len(index)
        assert ref[0] not in records
        records[ref[0]]=value
        w.writerow([*ref,*value])
assert len(records)==len(index)
report=dict(dataset='UniProtKB reviewed human 2026_04, canonical standard 20 AA, length >=21, all in one run',
    n=len(index),omitted=skipped,source_sha256=hashlib.sha256(raw.read_bytes()).hexdigest(),sample={k:records[k] for k in IDS},
    initSec=check-start,inferenceSec=end-check,peakMiB=used.peak_wset/2**20,cpu=time.process_time(),result_sha256=hashlib.sha256((out/'results.tsv').read_bytes()).hexdigest())
(out/'report.json').write_text(json.dumps(report,indent=2),'utf8')
print({k:v for k,v in report.items() if k!='omitted'})
