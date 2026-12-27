// Derive display-only metadata from the complete independent Windows comparison.
// This file never alters inference, segmentation, or population statistics.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {getCatalog,getRecord,getEngine} from '../src/storage.js'
const path=process.argv.slice(2).find(v=>v!=='--write')||'research/qa/win32-011-census-residues.json'
const summary=JSON.parse(await readFile(path,'utf8'))
const catalog=await getCatalog()
assert.equal(summary.version,'0.1.1')
assert.equal(catalog.versions.uniprot,'2026_04')
assert.equal(summary.blocks,295);assert.equal(summary.remaining,0)
assert.equal(summary.rows,37608);assert.equal(summary.residues,21223316)
assert(['Node','browser'].includes(summary.surface))
assert.equal(summary.csvRows,summary.surface==='Node'?0:summary.rows)
assert.equal(summary.globals.length,0)
assert.equal(summary.external,0)
assert.equal(summary.localRequests,0)
const entries={},counts={v3:0,v2:0}
for(const t of Object.values(summary.taxa)){
   for(const v of ['v3','v2','local']){
      assert.equal(t[v].residues,t.aa)
      assert.equal(t[v].overLimit,0)
   }
   counts.v3+=t.v3BoundaryDifferences
   counts.v2+=t.v2BoundaryDifferences
}
assert.equal(summary.boundaries.length,counts.v2+counts.v3)
const engine=await getEngine()
for(const item of summary.boundaries){
 const {id,n,tax,key,original,actual}=item
 assert(['v3','v2'].includes(key))
 const p=await getRecord(catalog.byId.get(id))
 assert.equal(p.n,n);assert.equal(p.tax,tax)
 const d=engine.compute(p.seq,{compare:true})
 assert.deepEqual(d[key].spans,actual)
 assert.notDeepEqual(actual,original)
 const record=entries[id]??={tax,n,sv:p.version}
 assert(!(key in record))
 record[key]=original.map(([a,b],i)=>{
   assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<=n)
   if(i)assert(a>original[i-1][1])
   return [a+1,b]
 })
}
const frozen={uniprot:catalog.versions.uniprot,source:'metapredict 3.1.1 / Windows CPU',coordinates:'1-based inclusive',counts,entries}
const data=JSON.stringify(frozen,null,2)+'\n'
if(process.argv.includes('--write'))await writeFile('data/windows.json',data)
else assert.equal(await readFile('data/windows.json','utf8'),data)
console.log('Windows domain comparison metadata verified',Object.keys(entries).length,counts)
