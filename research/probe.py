import os,requests,time,sys,json,re
from pathlib import Path
from urllib.parse import urlparse
w=Path(os.environ['W'])/'tests'/'api'
w.mkdir(parents=True,exist_ok=True)
def probe(name,url,params=None,accept='application/json',timeout=27):
    try:
        path=w/(name+'.json' if 'json' in accept else name+'.tsv')
        if not path.exists():
            r=requests.get(url,params=params,headers={'Accept':accept,'User-Agent':'PhaseLens-compatibility/0.1 (public protein record queries)'},timeout=timeout)
            print(name,r.status_code,len(r.content),round(r.elapsed.total_seconds(),2),flush=True)
            if r.status_code!=200: print(r.text[:225],flush=True);return
            path.write_bytes(r.content)
            (w/(name+'.meta')).write_text(json.dumps({'url':r.url,'received':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'headers':{k:v for k,v in r.headers.items() if k.lower() in {'date','content-type','x-uniprot-release','link','x-total-results','last-modified'}}}))
        if 'json' in accept:
            data=json.loads(path.read_text())
            print(name,list(data)[:14] if isinstance(data,dict) else str(data)[:110],flush=True)
            return data
        return path.read_text()
    except Exception as exc:
        print(name,str(exc)[:220],flush=True)
terms='0010494,0000932,0005730,0016607,0015030,0016605,0043186,0036464,0016604,0045495,0043185,0000931,0005813,0000785,0043197,0033391,0016606,0043187,0005720,0043189,0005719,0071254,0044732,0034068,0005721,0005722,0000784'
go='https://www.ebi.ac.uk/QuickGO/services'
if __name__=='__main__':
    d=probe('terms',go+'/ontology/go/terms/'+','.join('GO:'+x for x in terms.split(',')))
    if d:
        print([(x['id'],x['name']) for x in d['results']],flush=True)
    params={'goId':'GO:0010494','taxonId':'9606,10090','goUsage':'exact','taxonUsage':'exact','geneProductType':'protein','geneProductSubset':'Swiss-Prot','limit':'2'}
    probe('ann',go+'/annotation/search',params)
    print((probe('down',go+'/annotation/downloadSearch',params,'text/tsv') or '')[:375],flush=True)
    probe('mlo','https://mlos.leloir.org.ar/api/protein/Q13283')
    probe('mlos','https://mlos.leloir.org.ar/api/mlos')
    probe('mloSearch','https://mlos.leloir.org.ar/api/proteins',{'taxon_id':9606,'mlo':'stress_granule','per_page':5,'page':2})
    probe('phase','https://phasepro.elte.hu/rest/P35637.json')
    probe('mobi','https://mobidb.org/api/v1/protein/Q13283/features')
    probe('dis','https://disprot.org/api/v2/proteins/DP00086')
    probe('interpro','https://www.ebi.ac.uk/interpro/api/entry/interpro/protein/uniprot/Q13283/')
    probe('uniprot','https://rest.uniprot.org/uniprotkb/Q13283.json')
    probe('pmc','https://www.ebi.ac.uk/europepmc/webservices/rest/search',{'query':'EXT_ID:32302571 AND SRC:MED','format':'json'})
