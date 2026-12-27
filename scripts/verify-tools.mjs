// Full local scan of the built DSH tools. Use only a verified, trusted extracted release.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {getCatalog,getRecord,getEngine} from '../src/storage.js'
import {analyse,checkSequence,spanLength} from '../src/core/sequences.js'
import {referenceFor} from '../src/core/population.js'

const {definitions}=await import(pathToFileURL(resolve(process.env.PL_CHECK_PACKAGE||'.','lib','server.js')).href)
const catalog=await getCatalog()
const invoke=async(name,args)=>JSON.parse(await definitions.find(t=>t.name==='phaselens_'+name).execute(args))
const start=Date.now()
const summary={reviewed:0,toolSuccess:0,notApplicable:0,sidebarOnly:0,residues:0,psap:0,go:0,negated:0,truncated:0,fullRows:0,realTimeSeconds:0}
const hist={}
for(const tax of [9606,10090])hist[tax]={cat:Array(201).fill(0),idr:Array(1001).fill(0),n:0}
const previous=new Map()
if(process.env.PL_PRIOR_RESULTS){
 const ref=JSON.parse(await readFile(process.env.PL_PRIOR_RESULTS,'utf8'))
 assert.equal(ref.uniprot,catalog.versions.uniprot)
 for(const [id,...r] of ref.records)previous.set(id,r)
 assert.equal(previous.size,37608)
}
const valid=x=>Number.isFinite(x)&&x>=0&&x<=1
const result=process.env.W||'build'
await mkdir(join(result,'reports'),{recursive:true})
let last=''
try{
 for(const r of catalog.rows){
   last=r.id
   const arg={accession:r.id}
   const evidence=await invoke('evidence',arg)
   assert(evidence.ok&&evidence.accession===r.id&&evidence.taxon===r.tax&&evidence.aa===r.n)
   assert.equal(evidence.total,r.go.length)
   const rows=[...evidence.rows]
   for(let page=2;rows.length<r.go.length;page++){
     const ext=await invoke('evidence',{...arg,page})
     assert(ext.ok&&ext.rows.length>0)
     rows.push(...ext.rows)
   }
   assert.equal(rows.length,r.go.length)
   for(const [i,q] of rows.entries()){
     const g=r.go[i]
     assert(q.go===catalog.terms[g.i].code&&q.reference===g.ref&&q.evidence===g.code&&q.negated===g.negative)
     summary.go++
     if(q.negated)summary.negated++
   }
   const out=await invoke('analyze',arg)
   summary.reviewed++
   if(!r.usable){
     assert(!out.ok&&out.message===checkSequence((await getRecord(r)).seq))
     summary.notApplicable++
     continue
   }
   let v,k,length,score
   if(r.n>10000){
     assert(!out.ok&&out.message.includes('侧栏'))
     const item=await getRecord(r)
     const d=analyse(await getEngine(),item.seq)
     assert.equal(d.v3.scores.length,r.n);assert.equal(d.v2.scores.length,r.n)
     score=d.cat.score;k=d.v3.spans.length;length=spanLength(d.v3.spans)
     summary.sidebarOnly++
   }else{
     assert(out.ok&&out.accession===r.id&&out.taxon===r.tax&&out.aa===r.n&&out.sequenceVersion===r.version)
     assert(out.coordinates==='1-based inclusive'&&out.catGRANULE2.branch==='sequence-only')
     const m=out.metapredictV3
     assert(valid(m.mean)&&valid(m.fractionAtLeast05)&&valid(m.segmentCoverage))
     k=m.total
     assert.equal(m.segments.length,Math.min(80,k))
     let prev=0
     length=0
     for(const [a,b] of m.segments){
        assert(Number.isInteger(a)&&Number.isInteger(b)&&prev<a&&a<=b&&b<=r.n)
        length+=b-a+1;prev=b
     }
     if(k>80){summary.truncated++;length=Math.round(m.segmentCoverage*r.n)}
     assert.equal(m.segmentCoverage,Number((length/r.n).toFixed(5)))
     score=out.catGRANULE2.score
     assert(out.referenceDistribution.tax===r.tax)
     assert(out.referenceDistribution.cat.level===score&&out.referenceDistribution.idr.level===Math.round(1000*length/r.n)/1000)
     for(const [metric,index] of [['cat',Math.round(score*200)],['idr',Math.round(1000*length/r.n)]]){
       const counts=referenceFor(r.tax)[metric].counts, dist=out.referenceDistribution[metric]
       assert.equal(dist.equal,counts[index])
       let atLeast=0
       for(let j=index;j<counts.length;j++)atLeast+=counts[j]
       assert.equal(dist.atLeast,atLeast)
     }
     if(r.tax===9606)assert(out.psap&&out.psap.score===r.psap[0]&&out.psap.rank===r.psap[1]&&out.psap.population===20372)
     else assert.equal(out.psap,null)
     assert(valid(out.properties.aromatic)&&valid(out.properties.FCR)&&Math.abs(out.properties.NCPR)<=1&&Math.abs(out.properties.meanHydropathy)<=4.5)
     summary.toolSuccess++
   }
   if(r.psap){assert(r.tax===9606);summary.psap++}
   assert(valid(score))
   v=Math.round(score*200)
   if(previous.size){
     assert.deepEqual(previous.get(r.id),[r.tax,r.n,length,k,v])
     summary.fullRows++
   }
   hist[r.tax].cat[v]++
   hist[r.tax].idr[Math.round(1000*length/r.n)]++
   hist[r.tax].n++
   summary.residues+=r.n
   if(summary.reviewed%2500===0)console.log('scan',summary.reviewed,'/',catalog.rows.length,((Date.now()-start)/1000).toFixed(1),'s')
 }
 for(const t of [9606,10090]){
    const q=referenceFor(t)
    assert.equal(hist[t].n,q.n)
    assert.deepEqual(hist[t].cat,q.cat.counts)
    assert.deepEqual(hist[t].idr,q.idr.counts)
 }
 assert.equal(summary.reviewed,37714)
 assert.equal(summary.notApplicable,106)
 assert.equal(summary.sidebarOnly+summary.toolSuccess,37608)
 assert.equal(summary.go,9702)
 assert.equal(summary.psap,20372)
 assert.equal(summary.negated,66)
 if(previous.size)assert.equal(summary.fullRows,previous.size)
 summary.realTimeSeconds=(Date.now()-start)/1000
 console.log('PASS every built DSH analysis and evidence result',summary)
 await writeFile(join(result,'reports','all-proteins.json'),JSON.stringify(summary,null,2)+'\n')
}catch(e){
 console.error('Scan stopped at',last,summary)
 throw e
}
