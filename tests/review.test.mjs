import {test} from 'node:test'
import assert from 'node:assert/strict'
import {getCatalog,getRecord,getEngine} from '../src/storage.js'
import {definitions} from '../src/server.js'
import {analyse} from '../src/core/sequences.js'
import {makeSummary} from '../src/panel/reports.js'
import {positions,rangeDifference,windowsComparison,reviewCell} from '../src/core/review.js'
import recorded from '../data/windows.json' with {type:'json'}

test('inclusive ranges cover both ends, overlaps and touching intervals',()=>{
  assert.deepEqual(rangeDifference(10,[[1,3],[7,10]],[[3,7]]),[[1,2],[4,6],[8,10]])
  assert.deepEqual(rangeDifference(10,[[1,10]],[[2,9]]),[[1,1],[10,10]])
  assert.deepEqual(rangeDifference(10,[[4,7]],[[4,7]]),[])
  assert.equal(positions([[1,1],[5,10]]),'1、5–10')
  assert.equal(positions([]),'无')
})

test('every frozen Windows comparison matches its version and never modifies predictions',async()=>{
 const catalog=await getCatalog(),e=await getEngine()
 let checked=0
 for(const id of Object.keys(recorded.entries)){
   const p=await getRecord(catalog.byId.get(id))
   const d=analyse(e,p.seq), before=JSON.stringify([d.v3.spans,d.v2.spans])
   const rows=windowsComparison(p,d)
   assert(rows.length>0)
   checked+=rows.length
   for(const row of rows)assert(row.total>0)
   assert.equal(windowsComparison({...p,source:'input'},d).length,0)
   assert.equal(windowsComparison({...p,source:'remote'},d).length,0)
   assert.equal(windowsComparison({...p,version:p.version+1},d).length,0)
   assert.equal(windowsComparison({...p,n:p.n-1},d).length,0)
   assert.equal(reviewCell(p,null),'')
   const report=makeSummary({p,d,spans:d.v3.spans,spec:{auto:true},records:[],live:{}},catalog)
   assert(report.includes('Windows 原程序对照'))
   assert.equal(JSON.stringify([d.v3.spans,d.v2.spans]),before)
   if(p.n<=10000){
      const tool=definitions.find(q=>q.name==='phaselens_analyze')
      const out=JSON.parse(await tool.execute({accession:id}))
      assert.deepEqual(out.windowsComparison??[],rows.filter(r=>r.model==='V3'))
   }
 }
 assert.equal(checked,recorded.counts.v3+recorded.counts.v2)
 const p=await getRecord(catalog.byId.get('Q13277'))
 const d=analyse(e,p.seq)
 assert.deepEqual(windowsComparison(p,d)[0].difference,[[20,20]])
 assert.equal(reviewCell(p,d),'V3 20')
 assert.equal(reviewCell({...p,source:'input'},d),'')
})
