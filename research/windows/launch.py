import time,os,sys,subprocess,json
from pathlib import Path
import psutil
root=Path(__file__).resolve().parents[1]
os.chdir(root)
for k in ('OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMEXPR_NUM_THREADS'):
    os.environ[k]='1'
os.environ.update(PYTHONUTF8='1',MPLBACKEND='Agg',MPLCONFIGDIR=str(root/'cache/mpl'),PYTHONNOUSERSITE='1',PYTHONDONTWRITEBYTECODE='1')
spec=sys.argv[1:] or ['meta:quick:0','cat-original-path:orig:0','cat:quick:0','psap:quick:0']
for arg in spec:
    mode,suffix,n=arg.split(':')
    tag=mode+suffix
    py=root/('env-'+('ps39' if mode=='psap' else mode.split('-')[0]))/'Scripts/python.exe'
    print('Running',arg,flush=True)
    log=root/'logs'/(tag+'.log')
    with log.open('wb') as file:
        start=time.perf_counter()
        child=subprocess.Popen([str(py),'bench/reference.py',mode,tag,n],stdout=file,stderr=subprocess.STDOUT,env={**os.environ,'PHASELENS_START_NS':str(time.time_ns())})
        proc=psutil.Process(child.pid)
        peak=0
        cpus={}
        while child.poll() is None:
            try:
                rss=0
                for p in [proc]+proc.children(recursive=True):
                    info=p.memory_info()
                    rss+=info.rss
                    c=p.cpu_times()
                    cpus[p.pid]=c.user+c.system
                peak=max(peak,rss)
            except psutil.Error:pass
            time.sleep(0.012)
        elapsed=time.perf_counter()-start
    info=dict(sec=round(elapsed,3),rss=peak,cpu=sum(cpus.values()),processes=len(cpus),code=child.returncode)
    (root/'logs'/(tag+'.json')).write_text(json.dumps(info),'utf8')
    print(tag,info,flush=True)
    tail=log.read_text('utf8',errors='replace').replace('\r','\n').splitlines()
    print('\n'.join(tail[-6:])[-900:],flush=True)
