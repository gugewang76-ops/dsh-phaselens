import './kernel.mjs'
import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {createEngine,encode} from '../src/core/engine.js'
const w=process.env.W||'build',refDir=process.env.PL_REF_HOME||'research/reference'
mkdirSync(w+'/reports',{recursive:true})
const g=path=>gunzipSync(read(path+'.gz'))
const model=path=>g('assets/corpus/'+path)
const files={v2:model('v2.f32'),v3:model('v3.f32'),mv:read('assets/corpus/mv.wasm'),catInfo:JSON.parse(model('cat.json')),cat:model('cat.bin')}
const engine=createEngine(files), scalar=createEngine({...files,mv:null})
assert(engine.simd)
const ref=JSON.parse(g(refDir+'/meta.json')),cat=JSON.parse(g(refDir+'/cat.json'))
const original=JSON.parse(g('research/reference/raw.json'))
assert.equal(Object.keys(original).length,16)
assert.equal(Object.keys(cat).length,294)
assert.equal(Object.keys(ref).length,294)
const metric=()=>({count:0,sum:0,max:0,maxAt:'',diff:0,overLimit:0})
const scores={v3:metric(),v2:metric(),cat:metric(),global:metric(),v3raw:metric(),jsVsSimd:metric()}
const domainErrors=[]
function collect(name,id,a,b,tol){
  const m=scores[name]
  assert.equal(a.length,b.length)
  for(let i=0;i<a.length;i++){
    assert(Number.isFinite(a[i])&&Number.isFinite(b[i]))
    const e=Math.abs(a[i]-b[i])
    if(e>m.max){m.max=e;m.maxAt=id+'@'+(i+1)}
    m.sum+=e;m.count++
    if(e>1e-10)m.diff++
    if(e>tol)m.overLimit++
  }
}
const start=performance.now()
let total=0
for(const [id,rec] of Object.entries(ref)){
  const seq=encode(rec.sequence)
  total+=seq.length
  for(const version of ['v3','v2']){
    const result=engine[version](seq), truth=rec[version.toUpperCase()]
    collect(version,id,result.scores,truth.values,0.0001001)
    if(JSON.stringify(result.spans)!==JSON.stringify(truth.domains))domainErrors.push([id,version,result.spans,truth.domains])
    if(original[id]){
      collect('jsVsSimd',id,scalar[version](seq).scores,result.scores,0)
      if(version==='v3')collect('v3raw',id,engine.v3(seq,false).scores,original[id],1e-5)
    }
  }
  const forest=engine.cat(seq)
  collect('cat',id,forest.local,cat[id].values,1e-9)
  collect('global',id,[forest.score],[cat[id].global],1e-9)
}
for(const m of Object.values(scores))m.mean=m.sum/m.count
const result={count:Object.keys(ref).length,total,wallMs:performance.now()-start,scores,domainErrors}
console.log(JSON.stringify({...result,domainErrors:[domainErrors.length,...domainErrors.slice(0,2)]},null,2))
writeFileSync(w+'/reports/parity.json',JSON.stringify(result,null,2))
assert.equal(domainErrors.length,0)
for(const [key,m] of Object.entries(scores))assert.equal(m.overLimit,0,key)
