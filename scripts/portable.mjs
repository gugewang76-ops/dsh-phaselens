import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const root=resolve(process.env.W||'build')
const ref=process.env.PL_REF_HOME||resolve('research/reference')
const output=resolve(root,'reports')
mkdirSync(output,{recursive:true})
const t0=performance.now()
const {getCatalog,getEngine,getRecord}=await import('../src/storage.js')
const {analyse}=await import('../src/core/sequences.js')
const a=performance.now()
const engine=await getEngine(),t1=performance.now()
const catalog=await getCatalog(),t2=performance.now()
const first=await getRecord(catalog.byId.get('Q13283')),t3=performance.now()
const z=analyse(engine,first.seq),t4=performance.now()
const ids=["Q13283","P35637","P06748","P04637","P37840","P69905","P68871","P60709","Q13148","P11142","P35527","P24928","P02768","P62258","P01112","P00338"]
const rows=await Promise.all(ids.map(id=>getRecord(catalog.byId.get(id))))
assert.deepEqual(z.v3.spans,[[139,342],[411,466]])
assert.equal(z.cat.score,.9)
const check=kind=>JSON.parse(gunzipSync(readFileSync(resolve(ref,kind+'.json.gz'))))
const timing={loadingModules:a-t0,model:t1-a,lookup:t2-t1,firstRead:t3-t2,firstCompute:t4-t3,all:t4-t0}
const stats={node:process.version,simd:engine.simd,platform:process.platform,timing}
function median(a){const x=[...a].sort((a,b)=>a-b);return {median:x[Math.floor(x.length/2)],p95:x[Math.ceil(x.length*.95)-1]}}

for(const [key,inputs,n] of [['single',[first],21],['batch',rows,21]]){
 const times=[],cpuStart=process.cpuUsage()
 for(let i=0;i<n;i++){
  const start=performance.now()
  for(const p of inputs)analyse(engine,p.seq)
  times.push(performance.now()-start)
 }
 const cpu=process.cpuUsage(cpuStart)
 stats[key]={...median(times),times,cpu,ratio:(cpu.user+cpu.system)/1000/times.reduce((a,b)=>a+b,0)}
}
stats.peak16MiB=process.resourceUsage().maxRSS/1024
console.log(JSON.stringify({timing,single:stats.single.median,batch:stats.batch.median,peak:stats.peak16MiB}))
if(existsSync(resolve(ref,'meta.json.gz'))){
const meta=check('meta'),cat=check('cat')
let seqs=0,aa=0,maxV3=0,maxV2=0,maxCat=0,slow=0,slowLen=0
const t5=performance.now()
for(const [id,r] of Object.entries(meta)){
 const start=performance.now()
 const d=analyse(engine,r.sequence)
 const dt=performance.now()-start
 if(dt>slow){slow=dt;slowLen=r.sequence.length}
 seqs++
 aa+=r.sequence.length
 assert.deepEqual(d.v3.spans,r.V3.domains,id)
 assert.deepEqual(d.v2.spans,r.V2.domains,id)
 assert.equal(d.cat.score,cat[id].global)
 for(let i=0;i<r.sequence.length;i++){
  maxV3=Math.max(maxV3,Math.abs(r.V3.values[i]-d.v3.scores[i]))
  maxV2=Math.max(maxV2,Math.abs(r.V2.values[i]-d.v2.scores[i]))
  maxCat=Math.max(maxCat,Math.abs(cat[id].values[i]-d.cat.local[i]))
 }
}
stats.validation={seqs,aa,maxV3,maxV2,maxCat,slow,slowLen,elapsed:performance.now()-t5,peakMiB:process.resourceUsage().maxRSS/1024,cpu:process.cpuUsage()}
console.log(stats.validation)
assert(maxV3<0.000101&&maxV2<0.000101&&maxCat<1e-9)
}
const id=process.argv[2]||'1'
assert(/^\d{1,2}$/.test(id))
writeFileSync(resolve(output,'portable-'+process.platform+'-'+id+'.json'),JSON.stringify(stats,null,2)+'\n')
