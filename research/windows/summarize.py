import json,statistics,math,hashlib,collections,csv
from reference import BASE,D,IDS,read_data
med=statistics.median
def q95(vals):
    return sorted(vals)[math.ceil(len(vals)*.95)-1]
def summarize(mode):
    stats=[]
    for i in range(3):
        r=json.loads((D/f'out/{mode}run{i}/result.json').read_text())
        stats.append(r)
        assert stats[0]['profiles']==r['profiles']
    ss=stats[0]
    result=dict(algorithm=mode,version=ss['python'],n=ss['count'],aa=ss['aa'])
    for k in ('coldStart','init'):
        result[k+'Ms']=round(med([s[k] for s in stats])*1000,3)
    rows=[row for s in stats for row in s['times'] if row['label']!='composition']
    for label in ['first','single','batch']:
        group=[v for v in rows if v['label']==label]
        ms=[v['sec']*1000 for v in group]
        result[label]=dict(n=len(group),medMs=round(med(ms),3),p95ms=round(q95(ms),3),cpuMedMs=round(med([v['cpu']*1000 for v in group]),3),coreRatio=round(sum(v['cpu'] for v in group)/sum(v['sec'] for v in group),3),peakMiB=round(max(v['peak'] for v in group)/2**20,2))
    result['peakMiB']=round(max(v['peak'] for v in rows)/2**20,2)
    result['venvMiB']=round(sum(x.stat().st_size for x in (BASE/('env-'+('ps39' if mode=='psap' else mode))).rglob('*') if x.is_file())/2**20,2)
    result['logs']=[dict(coldSec=f['coldStart'],init=f['init'],timings=[v for v in f['times'] if v['label']!='composition']) for f in stats]
    print({k:v for k,v in result.items() if k!='logs'})
    return result,ss
if __name__=='__main__':
    allm={k:summarize(k) for k in ('meta','cat','psap')}
    meta,cat,psap=(allm[k][1] for k in allm)
    raw=read_data()
    report=D/'summary'
    report.mkdir(exist_ok=True)
    (report/'runs.json').write_text(json.dumps([v[0] for v in allm.values()],indent=2),'utf8')
    with (report/'scores.tsv').open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter='\t')
        w.writerow(['UniProt','Entry','aa','SHA256','meanDisorder','fraction_ge_0.5','domains_1based_inclusive','catG2_seq','PSAP_16','PSAP_single'])
        for i,x in enumerate(IDS):
            name,seq=raw[x]
            mm=meta['profiles'][x]
            w.writerow([x,name,len(seq),hashlib.sha256(seq.encode()).hexdigest(),round(mm['mean'],6),round(mm['fraction'],6),','.join(f'{a+1}-{b}' for a,b in mm['domains']),cat['profiles'][x]['globalScore'],round(psap['profiles'][x]['globalScore'],7),round(psap['composition'][i]['values'][x]['globalScore'],7)])
    (report/'cohorts.json').write_text(json.dumps(psap['composition'],indent=2),'utf8')
    for name,r in [('meta',meta),('cat',cat),('psap',psap)]:
        (report/(name+'.json')).write_text(json.dumps({k:r[k] for k in ['profiles','raw'] if k in r}),'utf8')
    print('Batch invariant for opposite order',psap['composition'][19]['values']==psap['profiles'])
