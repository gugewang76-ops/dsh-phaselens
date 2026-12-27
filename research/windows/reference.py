"""PhaseLens – reference inference harness. Only trusted, pinned upstream source trees.
No network. Includes PSAP's CSV reads and writes; catGRANULE sequence branch only.
"""
import time
epoch = time.perf_counter()
import sys, os, csv, json, glob, statistics, pathlib, hashlib
from pathlib import Path
BASE = Path(__file__).resolve().parents[1]
D = BASE/'bench'
IDS = ["Q13283","P35637","P06748","P04637","P37840","P69905","P68871","P60709","Q13148","P11142","P35527","P24928","P02768","P62258","P01112","P00338"]
def read_data():
    raw = json.loads((D/'uni.json').read_text('utf-8-sig'))
    index={row['primaryAccession']: row for row in raw['results']}
    return {acc:(index[acc]['uniProtkbId'],index[acc]['sequence']['value']) for acc in IDS}
def init(mode,out):
    if mode=='meta':
        sys.path.insert(0,str(BASE/'vendor/metapredict-3.1.1'))
        import torch, metapredict as meta
        torch.set_num_threads(1)
        def run(data):
            results={}
            for id_,(name,seq) in data.items():
                obj=meta.predict_disorder(seq,version='V3',device='cpu',return_domains=True,round_values=True)
                assert obj.sequence==seq
                assert len(obj.disorder)==len(seq)
                scores=obj.disorder.tolist()
                results[id_]=dict(scores=scores, domains=[[int(i),int(j)] for i,j in obj.disordered_domain_boundaries],
                    mean=sum(scores)/len(seq), fraction=sum(1 for v in scores if v>=0.5)/len(seq))
            return results
    elif mode.startswith('cat'):
        os.chdir(BASE/'vendor/cat')
        sys.path.insert(0,os.getcwd())
        from multiprocessing.pool import ThreadPool
        import catgranuleFunctions as cf
        import compute_profiles_and_predictions as ap
        # Pin the contents of the deserialized upstream model.
        model='src/TRAINED_MODELS/ONLY_PHYSCHEM/RandomForest/gridsearchCV_Object.pkl'
        assert hashlib.sha256(Path(model).read_bytes()).hexdigest()=='96bda84957d823780b6ffd505fb825aa0550bb61b99c496fbb6d9b70c2a9f7eb'
        if mode=='cat-spawn':
            import shutil
            for file in Path('ChemicalPhysicalScales_Py_dictionary').glob('*.json'):
                target=Path('src')/file
                target.parent.mkdir(exist_ok=True,parents=True)
                if not target.exists():shutil.copyfile(file,target)
            cf.glob=lambda pattern:[str(p).replace('\\','/') for p in glob.glob(pattern)]
        elif mode!='cat-original-path':
            def win_glob(pattern):
                fixed_pattern=pattern.replace('src/ChemicalPhysicalScales','ChemicalPhysicalScales')
                found=glob.glob(fixed_pattern)
                return [str(x).replace('\\','/').replace('./ChemicalPhysicalScales','./src/ChemicalPhysicalScales') for x in found]
            cf.glob=win_glob
            original=cf.trasformSeqFromJson
            def win_scale(seq,file_name,**kwargs):
                return original(seq,file_name.replace('src/ChemicalPhysicalScales','ChemicalPhysicalScales'),**kwargs)
            cf.trasformSeqFromJson=win_scale
        if mode!='cat-spawn':
            cf.mp.Pool=lambda threads:ThreadPool(1)
        else:
            cf.mp.cpu_count=lambda : 1
        def run(data):
            profiles,df=ap.compute_score_and_profile_from_text(''.join('>'+acc+'\n'+seq+'\n' for acc,(name,seq) in data.items()))
            results={}
            for acc in data:
                scores=profiles[acc].tolist()
                assert len(scores)==len(data[acc][1])
                results[acc]=dict(scores=scores,globalScore=float(df.loc[acc,'RandomForest']),mean=sum(scores)/len(scores))
            return results
    elif mode=='psap':
        sys.path.insert(0,str(BASE/'vendor/psap'))
        from psap import classifier
        import loguru
        loguru.logger.remove()
        fa=out/'in.fasta'
        def run(data):
            names={v[0]:k for k,v in data.items()}
            fa.write_text(''.join('>sp|'+acc+'|'+name+'\n'+seq+'\n' for acc,(name,seq) in data.items()),'ascii')
            classifier.predict(path=str(fa),prefix='test',out_dir=str(out))
            results={}
            with (out/'prediction_test.csv').open() as f:
                for row in csv.DictReader(f):
                    results[names[row['protein_name']]]=dict(globalScore=float(row['PSAP_score']),rank=float(row['rank']))
            assert len(results)==len(data)
            return results
    else:
        raise ValueError(mode)
    return run

def main():
    import psutil
    proc=psutil.Process()
    mode,tag=sys.argv[1:3]
    n=int(sys.argv[3]) if len(sys.argv)>3 else 0
    out=D/'out'/tag
    out.mkdir(exist_ok=True,parents=True)
    data=read_data()
    one={IDS[0]:data[IDS[0]]}
    res=dict(mode=mode,count=len(data),aa=sum(len(v[1]) for v in data.values()),python=sys.version.split()[0],times=[])
    before=time.perf_counter()
    run=init(mode,out)
    res['init']=time.perf_counter()-before
    def once(group,items):
        cpu=time.process_time()
        start=time.perf_counter()
        result=run(items)
        end=time.perf_counter()
        cpu=time.process_time()-cpu
        mem=proc.memory_info()
        res['times'].append(dict(label=group,sec=end-start,cpu=cpu,rss=mem.rss,peak=getattr(mem,'peak_wset',mem.rss)))
        return result
    res['first']=once('first',one)
    res['coldStart']=(time.time_ns()-int(os.environ['PHASELENS_START_NS']))/1e9
    print(mode,'startup',round(res['coldStart'],4),res['times'][-1],flush=True)
    for i in range(n):
        assert once('single',one)==res['first']
    res['profiles']=once('batch',data)
    print(mode,'batch',res['times'][-1],flush=True)
    for i in range(max(0,n-1)):
        assert once('batch',data)==res['profiles']
    if mode=='psap' and tag.endswith('0'):
        tests=[[x] for x in data]+[IDS[:2],IDS[:4],IDS[:8],IDS[::-1],[IDS[0],IDS[5]],[IDS[0],IDS[11]]]
        res['composition']=[dict(ids=t,values=once('composition',{x:data[x] for x in t})) for t in tests]
    if mode=='meta' and tag.endswith('0'):
        import metapredict as m
        res['raw']={k:m.predict_disorder(seq,version='V3',device='cpu',round_values=False).tolist() for k,(name,seq) in data.items()}
    res['cpuTotal']=time.process_time()
    (out/'result.json').write_text(json.dumps(res,allow_nan=False),'utf-8')
    print([(acc,round(v.get('globalScore',v.get('mean')),4)) for acc,v in res['profiles'].items()],flush=True)
if __name__=='__main__': main()
