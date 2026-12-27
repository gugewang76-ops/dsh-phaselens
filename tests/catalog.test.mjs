import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {getCatalog,getRecord,getEngine,readData} from '../src/storage.js'
import {makeCatalog,extractRecord,exact,search,getMembers,compareSets,accession,evidenceMatches,experimental,pmids,ROLE} from '../src/core/library.js'
import {analyse,checkSequence,describeRange} from '../src/core/sequences.js'
import {createEngine} from '../src/core/engine.js'
import {modelFiles} from '../src/core/assets.js'
import {definitions} from '../src/server.js'
import {makeSummary,residueRows,evidenceRows} from '../src/panel/reports.js'
const c=await getCatalog()
test('consistent reviewed catalog, GO and role coverage',()=>{
 assert.equal(c.byId.size,37714);assert.equal(c.rows.length,c.byId.size)
 assert.equal(c.nGo,9702);assert.equal(c.groups.length,21)
 assert.deepEqual(c.versions,{uniprot:'2026_04',go:'2026-08-05',roles:'94728fa',psap:'d44b551'})
 assert.equal(c.rows.filter(p=>p.tax===9606).length,20429)
 assert.equal(c.rows.filter(p=>p.tax===10090).length,17285)
 assert.equal(c.rows.filter(p=>p.disprot).length,1513)
 assert.equal(c.rows.filter(p=>p.usable).length,37608)
 assert.equal(c.rows.filter(p=>p.match===-1).length,3)
 assert.equal(c.rows.filter(p=>p.match===1).length,671)
 assert.equal(c.rows.filter(p=>p.go.length).length,3826)
 assert.equal(c.rows.flatMap(p=>p.go).filter(g=>g.negative).length,66)
 for(const p of c.rows){
   assert(accession.test(p.id),p.id)
   if(p.role)assert(Object.hasOwn(ROLE,p.role))
   if(p.psap)assert(p.tax===9606&&p.usable)
   for(const i of p.sites)assert(c.terms[i].ids.has(p.id)&&p.go.some(g=>g.i===i&&!g.negative))
 }
 assert.throws(()=>makeCatalog(null))
 assert.throws(()=>extractRecord(c.byId.get('Q13283'),[]))
})
test('all 295 sequence blocks have unique complete records and valid feature coordinates',async()=>{
 const found=new Set()
 let count=0
 for(let i=0;i<295;i++){
   const entries=await readData('part-'+i)
   for(const [id,seq,marks] of entries){
     assert(!found.has(id));found.add(id)
     const r=c.byId.get(id)
     assert.equal(i,r.part)
     assert.equal(r.n,seq.length)
     assert.equal(r.usable,!checkSequence(seq))
     for(const [a,b] of marks){
       assert(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a>=1&&b>=a&&b<=r.n,id+' '+a+'-'+b)
       count++
     }
   }
 }
 assert.equal(found.size,c.rows.length);assert.equal(count,380384)
})
test('PSAP fixed population, exact average rank for ties',()=>{
 const included=c.rows.filter(r=>r.psap).map(r=>r.psap).sort((a,b)=>b[0]-a[0])
 assert.equal(included.length,20372)
 assert.equal(c.byId.get('Q13283').psap[1],25)
 assert.equal(c.byId.get('P35637').psap[1],9)
 for(let i=0;i<included.length;){
   const v=included[i][0]
   assert(v>=0&&v<=1)
   let j=i+1;while(j<included.length&&included[j][0]===v)j++
   for(let k=i;k<j;k++)assert.equal(included[k][1],(i+1+j)/2)
   i=j
 }
})
test('identifier and alias resolution do not silently collapse taxa',()=>{
 assert.equal(exact(c,'q13283')[0].gene,'G3BP1')
 assert.equal(exact(c,' q13283 ',10090).length,0)
 assert.equal(search(c,'G3BP1',9606)[0].id,'Q13283')
 assert.equal(search(c,'G3BP1',10090)[0].gene,'G3bp1')
 assert.equal(exact(c,'g3bp1').length,2)
 assert.equal(search(c,'FUS_HUMAN')[0].id,'P35637')
 assert.equal(search(c,'ras gtpase-activating protein-binding protein 1')[0].id,'Q13283')
 assert.deepEqual(search(c,' '),[])
 assert.deepEqual(exact(c,'Q13283-2'),[])
 assert.equal(search(c,'p53')[0].gene,'TP53')
 assert(exact(c,'HBA1',9606).some(x=>x.id==='P69905'))
 assert(exact(c,'HBA2',9606).some(x=>x.id==='P69905'))
})
test('exact GO memberships, NOT, references and two set partitions',()=>{
 const a=getMembers(c,0,{tax:9606}),b=getMembers(c,1,{tax:9606})
 const {onlyA,onlyB,both}=compareSets(a,b)
 assert.deepEqual([a.length,b.length,onlyA.length,both.length,onlyB.length],[98,95,75,23,72])
 assert.equal(new Set([...a,...b].map(r=>r.id)).size,170)
 assert.equal(getMembers(c,'llps').length,674)
 assert.equal(c.roles.rows.length,2876)
 assert.equal(c.roles.byAccession.size,2876)
 assert.equal(getMembers(c,'llps',{extended:true,origin:'LLPSDB'}).length,170)
 assert.equal(getMembers(c,'llps',{extended:true,role:'CE'}).length,363)
 assert.equal(getMembers(c,'llps',{extended:true,role:'C_D'}).length,55)
 assert.equal(getMembers(c,'llps',{extended:true,role:'DE'}).length,337)
 assert.equal(getMembers(c,'llps',{extended:true}).filter(x=>x.referenceOnly&&!x.usable&&!x.seq&&!x.tax).length,2202)
 assert.deepEqual(c.byId.get('Q13283').sourceLabels,['D2','D3','D4','D5'])
 assert.equal(getMembers(c,'llps',{role:'DE'}).length,170)
 assert.equal(getMembers(c,0,{tax:9606,q:'Q13283'})[0].gene,'G3BP1')
 for(const term of c.groups){
   const ids=new Set(c.rows.filter(p=>p.go.some(r=>r.i===term.i&&!r.negative)).map(r=>r.id))
   assert.deepEqual(ids,term.ids)
   for(const p of getMembers(c,term.i,{evidence:'experimental'}))assert(p.go.some(r=>r.i===term.i&&!r.negative&&experimental.has(r.code)))
 }
 assert(evidenceMatches({code:'IDA'},'direct'))
 assert(!evidenceMatches({code:'IEA'},'experimental'))
 assert.deepEqual(pmids('PMID:123; PubMed:123|PMID:321'),['123','321'])
})
test('Windows Python reference scores and domain boundaries for all 16 proteins',async()=>{
 const input=(await readFile('research/windows/results/scores.tsv','utf8')).trim().split(/\r?\n/).slice(1)
 assert.equal(input.length,16)
 const engine=await getEngine()
 const pure=createEngine({...await modelFiles(readData),mv:null})
 let n=0
 for(const row of input){
   const [id,entry,len,hash,mean,fraction,bounds,cat]=row.split('\t')
   const p=await getRecord(c.byId.get(id)),d=analyse(engine,p.seq)
   assert.equal(p.entry,entry)
   assert.equal(createHash('sha256').update(p.seq).digest('hex'),hash)
   assert.equal(p.n,Number(len))
   assert.equal(d.cat.score,Number(cat))
   assert(Math.abs(d.summary.mean-Number(mean))<1e-5)
   assert(Math.abs(d.summary.fraction-Number(fraction))<1e-6)
   assert.equal(d.v3.spans.map(([a,b])=>(a+1)+'-'+b).join(','),bounds)
   const other=analyse(pure,p.seq)
   assert.deepEqual(d.v2,other.v2);assert.deepEqual(d.v3,other.v3);assert.deepEqual(d.cat,other.cat)
   assert.equal(d.v3.scores.length,p.n);assert.equal(d.v2.scores.length,p.n)
   assert(Math.abs(Math.max(...d.cat.local)-d.cat.score)<1e-10)
   n+=p.n
 }
 assert.equal(n,7521)
})
test('1-based report, selected region, flags and export sizes',async()=>{
 const p=await getRecord(c.byId.get('Q13283')),d=analyse(await getEngine(),p.seq)
 const value=describeRange(p.seq,d,[140,342])
 assert.equal(value.n,203)
 assert.equal(value.v3.count,[...d.v3.scores].slice(139,342).filter(v=>v>=.5).length)
 const data={p,d,selection:[140,342],spans:d.v3.spans,spec:{auto:true},live:{},records:[]}
 const rows=residueRows(data)
 assert.equal(rows.length,p.n+1);assert.equal(rows[140][5],1);assert.equal(rows[139][5],0);assert.equal(rows[466][5],1)
 assert.equal(rows.map(r=>r.length===rows[0].length).every(Boolean),true)
 const report=makeSummary(data,c)
 assert(report.includes('140–342')&&report.includes('0.3025')&&!report.includes(p.seq))
 assert.equal(evidenceRows(p,c).length,p.go.length+1)
})
test('DSH tools enforce parameters, shape, scientific qualifications and result limits',async()=>{
 assert.equal(definitions.length,4)
 const call=async(name,a)=>JSON.parse(await definitions.find(x=>x.name==='phaselens_'+name).execute(a))
 const found=await call('lookup',{query:'G3BP1',taxon:9606})
 assert.equal(found.items[0].accession,'Q13283')
 assert.equal((await call('lookup',{query:'A'})).items.length,10)
 const m=await call('analyze',{accession:'q13283'})
 assert.equal(m.psap.rank,25);assert.equal(m.catGRANULE2.score,.9)
 assert.equal(m.referenceDistribution.cat.atLeast,1433)
 assert.equal(m.metapredictV3.segments[0][0],140)
 assert.equal((await call('atlas',{term:'应激颗粒',other:'GO:0000932',taxon:9606})).resultTotal,23)
 assert.equal((await call('atlas',{})).terms.length,21)
 assert.equal((await call('atlas',{term:'LLPS',origin:'PhaSePro'})).total,53)
 assert.equal((await call('atlas',{term:'LLPS',role:'CE'})).total,363)
 assert.equal((await call('atlas',{term:'LLPS',role:'DE',other:'应激颗粒'})).ok,false)
 assert((await call('evidence',{accession:'Q13283'})).rows.some(r=>r.go==='GO:0010494'))
 for(const [name,args] of [['analyze',{}],['lookup',{query:'q',taxon:0}],['analyze',{accession:'Q13283-1'}],['evidence',{accession:'Q13283',page:0}],['analyze',{accession:'Q13283',seq:'MQE'}],['analyze',{accession:'Q8WZ42'}],['atlas',{page:1.1}],['atlas',{evidence:'fake'}]]){
   assert.equal((await call(name,args)).ok,false)
 }
 await assert.rejects(definitions[0].execute({query:'a'},{signal:AbortSignal.abort()}))
})
