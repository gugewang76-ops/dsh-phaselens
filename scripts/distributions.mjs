// Summarize precomputed reference results without including any training data.
import {getCatalog} from '../src/storage.js'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const raw=JSON.parse(await readFile((process.env.W||'.work')+'/public-data/pop.json','utf8'))
const c=await getCatalog()
assert.equal(raw.uniprot,c.versions.uniprot)
const each=new Set()
for(const [id,tax,n,len,k,v] of raw.records){
 const r=c.byId.get(id)
 assert(r.usable&&!each.has(id)&&tax===r.tax&&n===r.n&&len>=0&&len<=n&&k>=0&&v>=0&&v<=200&&Number.isInteger(v))
 each.add(id)
}
assert.equal(each.size,c.rows.filter(r=>r.usable).length)
const reference={}
function summarize(values,limit){
 const a=Array(limit+1).fill(0)
 for(const v of values)a[v]++
 values.sort((a,b)=>a-b)
 return {counts:a,quartiles:[.25,.5,.75].map(q=>values[Math.ceil(values.length*q)-1]/limit)}
}
for(const tax of [9606,10090]){
 const records=raw.records.filter(r=>r[1]===tax)
 const n=records.length
 const idr=summarize(records.map(row=>Math.round(1000*row[3]/row[2])),1000)
 const cat=summarize(records.map(row=>row[5]),200)
 reference[tax]={n,cat,idr}
 console.log({tax,n,cat:cat.quartiles,idr:idr.quartiles,cat90:cat.counts.slice(180).reduce((a,b)=>a+b)})
}
await writeFile('data/reference.json',JSON.stringify(reference)+'\n')
