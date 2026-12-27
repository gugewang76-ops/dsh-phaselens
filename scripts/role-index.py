"""Compact secondary index. Carries classifications, not upstream database tables."""
from pathlib import Path
import json,os,csv,re,hashlib,collections

root=Path(__file__).resolve().parents[1]
workspace=Path(os.environ.get('W',root/'.work'))
path=workspace/'public-data'/'llps-datasets'/'datasets.tsv'
key=hashlib.sha256(path.read_bytes()).hexdigest()
report=json.loads((root/'research/corpus.json').read_text(encoding='utf8'))
assert key==report['sources']['datasets.tsv']
rows=[]
counts=collections.Counter()
assigned=set()
with path.open(encoding='utf8',newline='') as f:
    reader=csv.DictReader(f,delimiter='\t')
    for record in reader:
        uid=record['UniProt.Acc']
        gene=record['Gene.Name'].strip()
        labels=record['Datasets'].split(';')
        primary=[x for x in labels if x in {'DE','CE','C_D','NP','ND'}]
        links=sorted(x for x in labels if re.fullmatch('D[1-5]|C[12]',x))
        assert uid not in assigned and len(primary)==1
        role=primary[0]
        assigned.add(uid)
        counts.update(links+[role])
        assert (role in {'ND','NP'}) == (len(links)==0)
        assert role!='C_D' or set(x[0] for x in links)=={'C','D'}
        n=len(record['Full.seq'].strip())
        rows.append([uid,gene if gene and gene!='NA' else uid,n,role,links])
assert len(rows)==2876
(root/'data'/'roles.json').write_text(json.dumps(sorted(rows),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print('role index',dict(counts),'max name',max(len(r[1]) for r in rows),'sequence length bounds',min(r[2] for r in rows),max(r[2] for r in rows))
