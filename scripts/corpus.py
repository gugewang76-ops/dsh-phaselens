"""Build the offline catalog from the frozen, public, attributed sources listed in SOURCES.md.
Product content is derived at build time. No upstream connection is necessary at install or during use.
"""
import json,os,csv,gzip,re,hashlib,collections,math,time,io
from pathlib import Path
root=Path(__file__).resolve().parents[1]
W=Path(os.environ.get('W',root/'.work'))
src=W/'public-data'
out=root/'assets/corpus'
out.mkdir(parents=True,exist_ok=True)
terms=json.loads((root/'data/terms.json').read_text(encoding='utf8'))
keys={('GO:'+t[0]):i for i,t in enumerate(terms)}
stats=collections.Counter()
counts=collections.Counter()
checks={}
def record(path):
    checks[path.name]=hashlib.sha256(path.read_bytes()).hexdigest()
    return path
def read(path):
    with record(path).open(encoding='utf8') as f:
        next(f)
        for ln in f:
            yield ln.rstrip('\r\n').split('\t')
def pack(name,data):
    content=json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    result=gzip.compress(content,compresslevel=7,mtime=0)
    (out/(name+'.json.gz')).write_bytes(result)
    stats['bytesCatalogAndBlocks']+=len(result)
    if not name.startswith('part-'):print(name,'encoded',len(content),'->',len(result),flush=True)
def header(tax,extra=''):
    head=(src/(str(tax)+extra+'.headers')).read_text(encoding='utf8')
    assert re.search(r'(?im)^x-uniprot-release:\s*2026_04\b',head)
def roles():
    d={}
    for uid,gene,labels,go,fo,fd,seq in read(src/'llps-datasets/datasets.tsv'):
        key=[x for x in labels.split(';') if x in {'CE','DE','C_D','NP','ND'}]
        assert len(key)==1 and uid not in d,(uid,labels)
        d[uid]=[key[0],seq]
    assert len(d)==2876
    return d
def psap():
    d={}
    for uid,n,version,sha,val,rank in read(W/'win/out/human/results.tsv'):
        assert uid not in d
        d[uid]=(int(n),int(version),sha,round(float(val),10),float(rank))
    assert len(d)==20372
    return d
def annotations(uid,n,fields):
    marks=[]
    # Keep only exact canonical UniProt positions; never guess an endpoint.
    for field in fields:
        if not field: continue
        for v in re.split(r'; (?=[A-Z][A-Z_]+ [^\s;])',field):
            m=re.match(r'([A-Z_]+) (\d+)(?:\.\.(\d+))?(?=;|$)',v)
            if not m:
                stats['featureUnknownOrIsoform']+=1
                continue
            name=m[1]
            a,b=int(m[2]),int(m[3] or m[2])
            assert name in {'DOMAIN','REGION','COMPBIAS','REPEAT','COILED','MOTIF','TRANSMEM','MOD_RES','DNA_BIND','ZN_FING'}
            if not 1<=a<=b<=n:
                stats['featureRangeOmitted']+=1
                continue
            label=re.search(r'/note="((?:[^"\\]|\\.)*)"',v)
            label=label[1].replace('\\"','"') if label else ''
            provenance=re.search(r'/evidence="([^"]*)"',v)
            evidence=provenance[1] if provenance else ''
            marks.append([a,b,name,label,evidence])
            counts[name]+=1
    return sorted(marks)
roleBy=roles()
psapBy=psap()
registry={}
parts=[]
retained=[]
for tax in (9606,10090):
    head=str(tax)
    for x in ('','-ft','-gene'):header(tax,x)
    aliases={row[0]:row[1:] for row in read(src/(head+'-gene.tsv'))}
    visible={row[0]:row[1:] for row in read(src/(head+'-ft.tsv'))}
    for uid,entry,gene,title,length,seq,version in read(src/(head+'.tsv')):
        n,sv=int(length),int(version)
        assert len(seq)==n and re.fullmatch('[A-Z]+',seq) and uid not in registry
        fields=visible.pop(uid)
        synonyms,other=aliases.pop(uid)
        assert len(fields)==14 and fields[0]==version==other
        marks=annotations(uid,n,fields[3:13])
        dis=re.search(r'\bDP[0-9]+\b',fields[2])
        ens=sorted(set(re.findall(r'\bENSMUSG[0-9]+|\bENSG[0-9]+',fields[13])))
        extras=fields[1].strip(' ;')
        p=psapBy.pop(uid,None)
        allowed=bool(re.fullmatch('[ACDEFGHIKLMNPQRSTVWY]{21,}',seq))
        if not allowed: stats['notBothModels']+=1
        ps=None
        if p:
            assert tax==9606 and allowed and p[:3]==(n,sv,hashlib.sha256(seq.encode()).hexdigest())
            ps=list(p[3:])
            stats['psapRecords']+=1
        role,matched='',0
        if uid in roleBy:
            role,prev=roleBy[uid]
            matched=1 if prev==seq else -1
            stats['roleExact' if matched==1 else 'roleOtherSequence']+=1
            stats['role'+role]+=1
        title=title.split(' (')[0] or title
        registry[uid]=[uid,gene or entry.split('_')[0],tax,n,title,entry,sv,synonyms,role,matched,ps,len(parts)//128,dis[0] if dis else '',allowed]
        parts.append([uid,seq,marks,extras,ens])
        stats['reviewed'+head]+=1
        if dis: stats['disprotIds']+=1
    assert not aliases and not visible
    print('verified',tax,len(registry),flush=True)
assert not psapBy and len(registry)==37714
termsBy=collections.defaultdict(set)
for species,tax in [('HUMAN',9606),('MOUSE',10090)]:
    file=record(src/'go-20260805'/(species+'-uniprot.gaf.gz'))
    seen=set()
    with gzip.open(file,'rt',encoding='utf8') as f:
        for line in f:
            if not line.strip() or line.startswith('!'):continue
            r=line.rstrip('\r\n').split('\t')
            if r[4] not in keys or r[0]!='UniProtKB' or r[8]!='C' or r[1] not in registry:continue
            uid=r[1]
            if registry[uid][2]!=tax or r[12].split('|')[0].split(':')[-1]!=str(tax):
                stats['goTaxonOmitted']+=1
                continue
            if r[16] and r[16]!='UniProtKB:'+uid:
                stats['goFormOmitted']+=1
                continue
            x=(uid,keys[r[4]],r[3],r[6],r[5],r[14],r[13],r[7],r[15])
            if x in seen:continue
            seen.add(x)
            retained.append(list(x))
            if 'NOT' in r[3].split('|'):stats['goNot']+=1
            else:termsBy[r[4]].add(uid)
    stats['go'+str(tax)]=len(seen)
    print('linked GAF',tax,len(seen),flush=True)
print('GO membership',[(t[1],len(termsBy['GO:'+t[0]])) for t in terms],flush=True)
stats['goProteins']=len(set(x[0] for x in retained))
stats['space']=len(parts)
stats['terms']=sum(bool(v) for v in termsBy.values())
stats['features']=sum(counts.values())
for i in range(0,len(parts),128): pack('part-'+str(i//128),parts[i:i+128])
print('packed shards',math.ceil(len(parts)/128),flush=True)
manifest=dict(format=1,uniprot='2026_04',go='2026-08-05',roles='94728fa',psap='d44b551',count=len(registry),terms=terms,rows=list(registry.values()),annotations=sorted(retained))
pack('catalog',manifest)
report={'stats':dict(stats),'features':dict(counts),'sources':checks,'termCounts':{t[0]:len(termsBy['GO:'+t[0]]) for t in terms}}
(W/'reports/corpus.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(stats,counts)
