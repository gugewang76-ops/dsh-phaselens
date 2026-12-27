// Descriptive background of reviewed human/mouse canonical proteins, no fitting.
import {getCatalog,getEngine,readData} from '../src/storage.js'
import {encode} from '../src/core/engine.js'
import {spanLength} from '../src/core/sequences.js'
import {writeFile,readFile,rename} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const c=await getCatalog(),e=await getEngine()
const base=(process.env.W||'.work')+'/public-data'
const fp=createHash('sha256')
for(const k of ['src/core/engine.js','src/core/domains.js','assets/corpus/v3.f32.gz','assets/corpus/cat.bin.gz','assets/corpus/catalog.json.gz'])fp.update(await readFile(k))
const dir=base+'/background-'+fp.digest('hex').slice(0,12)
const {mkdir}=await import('node:fs/promises')
await mkdir(dir,{recursive:true})
const start=Date.now(),nPart=Math.max(...c.rows.map(r=>r.part))+1
const all=[]
for(let idx=0;idx<nPart;idx++){
  const file=dir+'/part-'+idx+'.json'
  let group
  try{group=JSON.parse(await readFile(file))}catch{
    group=[]
    for(const [id,seq] of await readData('part-'+idx)){
      const r=c.byId.get(id)
      if(!r.usable)continue
      const q=encode(seq),mp=e.v3(q),cat=e.cat(q)
      group.push([id,r.tax,r.n,spanLength(mp.spans),mp.spans.length,Math.round(200*cat.score)])
    }
    await writeFile(file+'.part',JSON.stringify(group))
    await rename(file+'.part',file)
  }
  all.push(...group)
  if(idx%10===0)console.log(idx,nPart,all.length,(Date.now()-start)/1000)
}
if(all.length!==c.rows.filter(r=>r.usable).length)throw Error('Missing rows')
const report={uniprot:c.versions.uniprot,refIdr:'metapredict V3 default domains',refCat:'catGRANULE 2.0 sequence only',records:all,elapsed:(Date.now()-start)/1000}
await writeFile(base+'/pop.json.new',JSON.stringify(report))
await rename(base+'/pop.json.new',base+'/pop.json')
console.log('complete',all.length,report.elapsed)
