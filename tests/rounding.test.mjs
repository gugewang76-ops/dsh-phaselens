import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fractionTicks,percentage} from '../src/core/fractions.js'
import {distribution} from '../src/core/population.js'
import {definitions} from '../src/server.js'
import {getCatalog,getRecord,getEngine} from '../src/storage.js'
import {analyse} from '../src/core/sequences.js'
import {makeSummary} from '../src/panel/reports.js'

test('Lhx3 coverage midpoint has the same threshold in display, distribution, Markdown and tool',async()=>{
 const catalog=await getCatalog(),p=await getRecord(catalog.byId.get('P50481'))
 const d=analyse(await getEngine(),p.seq)
 assert.equal(p.n,400)
 assert.equal(d.summary.idr,203/400)
 assert.equal(percentage(d.summary.idr),'50.8%')
 assert.equal(percentage(d.summary.idr,2),'50.75%')
 const bucket=distribution(10090,'idr',203/400)
 assert.equal(bucket.level,0.508)
 assert.equal(bucket.atLeast,3824)
 const tool=definitions.find(x=>x.name==='phaselens_analyze')
 const r=JSON.parse(await tool.execute({accession:p.id}))
 assert.equal(r.metapredictV3.segmentCoverage,0.5075)
 assert.deepEqual(r.metapredictV3.segments,[[1,24],[222,400]])
 assert.equal(r.referenceDistribution.idr.level,bucket.level)
 assert.equal(r.referenceDistribution.idr.atLeast,bucket.atLeast)
 const markdown=makeSummary({p,d,spec:{auto:true},spans:d.v3.spans,records:[],live:{}},catalog)
 assert.match(markdown,/覆盖 50\.75%/)
 assert.match(markdown,/3824 条/)
})

test('every midpoint at the 0.1 percentage point scale, and both sides',()=>{
 for(let tick=0;tick<1000;tick++){
   const mid=(2*tick+1)/2000
   for(const [x,expected] of [[mid,tick+1],[mid-1e-10,tick],[mid+1e-10,tick+1]]){
     assert.equal(fractionTicks(x,1000),expected)
     assert.equal(percentage(x),(expected/10).toFixed(1)+'%')
   }
 }
 assert.equal(percentage(null),'—')
 assert.equal(percentage(NaN),'—')
 assert.equal(percentage(-1/8,0),'-13%')
 assert.equal(percentage(0),'0.0%')
 assert.equal(percentage(1),'100.0%')
})

test('integer cross-check at every supported sequence length and all tree vote counts',()=>{
 for(let n=21;n<=50000;n++){
   const k=(n*3017+109)%(n+1)
   for(const a of [0,1,k,Math.floor(n/2),n-1,n])
      assert.equal(fractionTicks(a/n,1000),Math.floor((2000*a+n)/(2*n)))
 }
 for(let v=0;v<=200;v++)assert.equal(fractionTicks(v/200,200),v)
})
