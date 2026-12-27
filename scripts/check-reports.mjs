// Offline consistency check for the archived v0.1.1 reports. Does not contact the services.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const read=async name=>JSON.parse(await readFile('research/qa/'+name+'.json','utf8'))
const launcher=await read('win32-011-launcher')
assert(launcher.ok&&launcher.removed&&!launcher.gitOnPath)
assert.equal(launcher.patchCount,1)
const release=await read('build-011')
assert.equal(launcher.sha256,release.package.sha256)
if(process.argv.includes('--artifacts')){
  for(const item of [release.package,release.viewer]){
    const b=await readFile('build/'+item.file)
    assert.equal(b.length,item.bytes)
    assert.equal(createHash('sha256').update(b).digest('hex'),item.sha256)
  }
}
const a=await read('win32-011-reference-meta')
const c=await read('win32-011-reference-cat')
const p=await read('win32-011-reference-psap')
assert.deepEqual([a.checked,a.reviewed,a.residues,a.excluded],[37608,37714,21223316,106])
for(const k of ['reviewed','excluded','checked','residues','fingerprint','sequencesByTaxon','residuesByTaxon'])assert.deepEqual(a[k],c[k])
assert.deepEqual([p.checked,p.residues],[a.sequencesByTaxon[9606],a.residuesByTaxon[9606]])
const canonical=await read('win32-011-kernel-residues')
for(const file of ['linux-011-kernel-residues','win32-011-kernel-residues','win32-011-census-residues']){
  const row=await read(file)
  assert.equal(row.fingerprint,a.fingerprint)
  assert.equal(row.surface,file.includes('census')?'browser':'Node')
  assert.deepEqual([row.rows,row.residues,row.remaining,row.batches,row.csvRows],[a.checked,a.residues,0,314,row.surface==='Node'?0:a.checked])
  assert.equal(row.localRequests+row.external,0)
  assert.equal(row.globals.length,0)
  assert.deepEqual(row.boundaries,canonical.boundaries)
  assert.equal(row.boundaries.length,1)
  const b=row.boundaries[0]
  assert.deepEqual([b.id,b.key,b.original,b.actual,b.matchesUsingOriginalScores],['Q13277','v3',[[0,20]],[[0,19]],true])
  for(const tax of [9606,10090]){
    const t=row.taxa[tax]
    assert.deepEqual([t.aa,t.proteins,t.globalDifferent],[a.residuesByTaxon[tax],a.sequencesByTaxon[tax],0])
    for(const k of ['v3','v2','local']){
      assert.equal(t[k].residues,t.aa)
      assert.equal(t[k].overLimit,0)
      assert(t[k].max<=(k==='local'?1e-12:0.000100001))
    }
  }
}
const scan=await read('all-proteins')
assert.deepEqual([scan.reviewed,scan.fullRows,scan.toolSuccess+scan.sidebarOnly,scan.notApplicable,scan.psap,scan.residues],[a.reviewed,a.checked,a.checked,a.excluded,p.checked,a.residues])
assert.deepEqual([scan.go,scan.negated,scan.truncated],[9702,66,0])
const ui=[
  "linux-011-smoke",
  "linux-011-parity",
  "linux-011-rc3",
  "file-011-benchmark",
  "file-011-full",
  "file-011-mobile",
  "file-011-parity",
  "file-011-stress",
  "file-011-fallback",
  "win32-011-benchmark",
  "win32-011-upgrade",
  "win32-011-failure",
  "win32-011-parity",
  "win32-011-no-git",
  "win32-011-coexist",
  "win32-011-coexist-reverse",
  "win32-011-host",
  "win32-011-remote",
  "win32-011-census",
  "win32-011-memory-1",
  "win32-011-memory-2",
  "win32-011-memory-3"
]
for(const file of ui){
  const report=await read(file)
  assert(report.ok&&!report.failures.length&&!report.external.length,file)
  assert.equal(report.prefix,file)
  assert(report.logs.some(row=>row[0]==='PASS finished'),file)
  if(file.startsWith('file-'))assert.equal(report.requests,0,file)
}
const live=JSON.parse((await read('win32-011-remote')).logs.find(row=>row[0]==='live UI')[1])
assert.equal(live.length,14)
assert(live.every(row=>row.status==='ok'||(row.status==='empty'&&row.kind==='phase'&&row.id==='Q13283')))
assert.equal(live.filter(row=>row.id==='P22626-2').length,2)
const fixture=(await read('win32-011-host')).logs.find(row=>row[0]==='DSH fixture')[1]
assert(fixture.skill)
assert.deepEqual(fixture.validated.slice().sort(),['analyze','atlas','evidence','lookup'])
const axe=await read('file-011-axe')
assert.equal(axe.length,24)
assert(axe.every(c=>!c.v.length))
for(const i of [1,2,3]){
 const results=(await read('win32-011-memory-'+i+'-private')).results
 assert.equal(results.length,16)
 assert(results.every(v=>v.samples>0&&v.total[1]>=v.total[0]&&v.total[1]<=v.total[2]))
}
console.log('PASS archived 0.1.1 reports',ui.length,'UI runs,',a.checked,'proteins,',a.residues,'positions,',live.length,'public queries,',axe.length,'accessibility views')
