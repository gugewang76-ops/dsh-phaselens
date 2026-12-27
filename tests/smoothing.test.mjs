import assert from 'node:assert/strict'
import {test} from 'node:test'
import {domains,smoothDomain} from '../src/core/domains.js'
import {getCatalog,getRecord,getEngine} from '../src/storage.js'

test('Savitzky–Golay preserves exact ties and cubics including endpoints',()=>{
  for(const n of [5,7,9,11,13,15,17,19,21,22,23,24,31,50,61,127,2000]){
    const half=Array(n).fill(0.5)
    const values=smoothDomain(half)
    assert(values.every(y=>y===0.5))
    if(n>=50)assert.deepEqual(domains(half),[])
    const cubic=Float64Array.from({length:n},(_,i)=>0.3+0.6*(i/n)**3)
    assert(smoothDomain(cubic).every((y,i)=>Math.abs(y-cubic[i])<2e-14))
  }
})

test('Pivotal examples stay on their correct sides of the strict threshold',async()=>{
  const catalog=await getCatalog(),e=await getEngine()
  const a=e.compute((await getRecord(catalog.byId.get('Q96CX6'))).seq)
  assert.equal(smoothDomain(a.v3.scores)[19],0.5)
  assert.deepEqual(a.v3.spans[0],[0,19])
  const b=e.compute((await getRecord(catalog.byId.get('Q13277'))).seq)
  const y=smoothDomain(b.v3.scores)[19]
  assert(y<0.5&&y>0.499999)
  assert.deepEqual(b.v3.spans[0],[0,19])
})
