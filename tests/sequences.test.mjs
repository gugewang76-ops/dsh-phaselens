import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encode,AA,createEngine} from '../src/core/engine.js'
import {smoothDomain,domains} from '../src/core/domains.js'
import {parseFasta,checkSequence,checkBatch,parseRange,parseImported,composition,localProperties,spansWhere,spanLength,numbers,highlightSpans} from '../src/core/sequences.js'
import {fitSpan,zoomed,ticks,samples,seriesPath} from '../src/core/geometry.js'
import {csv,tsv,tabField,filePrefix} from '../src/panel/reports.js'
import {distribution,referenceFor,contextFor} from '../src/core/population.js'
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-10)
const seq=AA.repeat(3)
test('FASTA, blank lines, lowercase and terminal stop preserve 1-based residue order',()=>{
 const rows=parseFasta('\uFEFF >sp|Q13283|G3BP1_HUMAN test\r\n'+AA.toLowerCase()+'  \r\n'+AA+'*\r\n>Q13283 duplicate\n'+seq)
 assert.equal(rows[0].seq,AA+AA)
 assert.equal(rows[1].n,60)
 assert.equal(rows[0].gene,'Q13283')
 assert.equal(rows[1].gene,'Q13283 · 2')
 assert.equal(rows[0].tax,0)
 assert.equal(rows[0].source,'input')
 assert.equal(new Set(rows.map(x=>x.id)).size,2)
 assert.equal(rows[0].warnings.length,1)
 checkBatch(rows)
 assert.deepEqual(parseFasta('  \t  '),[])
 assert.equal(parseFasta(AA+'\n'+AA)[0].seq,AA+AA)
 assert(parseFasta('CATG'.repeat(10))[0].warnings[0].includes('仅见'))
 assert.ok(parseFasta('>x\n>y\n'+seq)[0].error)
})
test('reject gaps, ambiguous residues, embedded stops and oversize inputs explicitly',()=>{
 for(const c of ['-','.', '*','X','B','Z','U','J','O','ß','1','>']){
   const x=parseFasta(AA+c+AA)[0]
   assert(x.error.includes('21'))
   assert.equal(x.n,41)
   assert.throws(()=>checkBatch([x]))
   assert.throws(()=>encode(x.seq))
 }
 assert.throws(()=>parseFasta(('>s\n'+seq+'\n').repeat(121)),/120/)
 assert.throws(()=>parseFasta('A'.repeat(2000001)),/2 MB/)
 assert.throws(()=>checkBatch([]))
 assert(checkSequence(AA))
 assert(!checkSequence(AA+'A'))
 assert(!checkSequence('M'.repeat(50000)))
 assert(checkSequence('M'.repeat(50001)))
 assert.equal(checkSequence(seq),'')
 assert.throws(()=>createEngine({v3:new Uint8Array(1)}))
 assert.throws(()=>encode(''))
 assert.deepEqual([...encode(AA)],Array.from({length:20},(_,i)=>i))
 const many=parseFasta(('>p\n'+'M'.repeat(50000)+'\n').repeat(5))
 assert(many[4].error.includes('200,000'))
 assert.throws(()=>checkBatch(many))
})
test('coordinate parser rejects reversed/out-of-bounds inputs and preserves single residues',()=>{
 for(const sep of ['至','到','-','—',':','..','–','~','…'])assert.deepEqual(parseRange(' 1 '+sep+' 60 ',60),[1,60])
 for(const val of ['1e3','0','1:61','1.5','10:2','++2','0x30','-2','a20','1 2'])assert.equal(parseRange(val,60),null)
 assert.deepEqual(parseRange('60',60),[60,60])
})
test('import requires full position, AA and value agreement',()=>{
 const s='MQY'
 assert.deepEqual([...parseImported('\uFEFFposition\tAA\tscore\n# ignored\n1,m,0\n2 Q 0.7\n3\tY\t1e0',s)],[0,.7,1])
 for(const v of ['2 M 0','1 X .9','1 M -1','1 M NaN','1 M 1.0001','1 M 0 4','1 M','1 M 0x1','1 M 2e4','1 M .']){
   assert.throws(()=>parseImported(v+'\n2 Q 0\n3 Y 1',s))
 }
 assert.throws(()=>parseImported('1 M 0',s))
})
test('composition and terminal windows agree with a direct recount at all positions',()=>{
 const c=composition(seq)
 assert.equal(c.n,60);assert.equal(c.net,0);same(c.fcr,.2);same(c.aromatic,.15);same(c.entropy,Math.log2(20))
 for(const s of [seq,'A'.repeat(26),AA+'R'.repeat(27)+AA+'Y','M'+AA,'MTEYKLVVVGAGGVGKSALTIQLIQNHFVDEYDPTIEDSYRKQV']){
   const result=localProperties(s)
   const union=new Set()
   for(let i=0;i<s.length;i++){
     const f=composition(s.slice(Math.max(0,i-10),i+11))
     for(const name of ['hydro','ncpr','entropy'])same(result[name][i],f[name])
     if(i>=19&&new Set(s.slice(i-19,i+1)).size<=7)for(let j=i-19;j<=i;j++)union.add(j)
   }
   assert.equal(spanLength(result.low),union.size)
   for(const [a,b] of result.low)for(let j=a;j<b;j++)assert(union.has(j))
 }
})
test('interval definition and short-sequence edges',()=>{
 const vals=[.7,.5,.2,1,.7,0,.8]
 const hits=spansWhere(vals,v=>v>=.5)
 assert.deepEqual(hits,[[0,2],[3,5],[6,7]])
 assert.equal(spanLength(hits),5)
 const d={v3:{scores:vals,spans:[[0,7]]}}
 assert.deepEqual(highlightSpans(d,{auto:false,limit:.5,min:2}),[[0,2],[3,5]])
 assert.deepEqual(highlightSpans(d,{auto:true}),[[0,7]])
 assert.equal(numbers(vals,1,6).count,3)
 assert.equal(numbers(vals,1,6).peak,4)
 for(const n of [21,22,23,30,31,35,49,50,125,466]){
  const flat=Array(n).fill(.73)
  assert.deepEqual(domains(flat),[[0,n]])
  assert.deepEqual(domains(flat.map(()=>0)),[])
  for(const p of smoothDomain(flat))same(p,.73)
 }
})
test('zoom and tick invariants on both short and long proteins',()=>{
 for(const n of [21,39,255,466,34350,50000])for(const x of [1,2,Math.round(n/2),n-1,n]){
   const [a,b]=fitSpan([x,x],n)
   assert(a>=1&&b<=n&&a<=x&&x<=b&&b-a>=9)
   assert.deepEqual(zoomed([a,b],n,1e4),[1,n])
   for(const w of [145,202,245,499,700,1400]){
     const t=ticks(a,b,w)
     assert.equal(t[0],a);assert.equal(t.at(-1),b)
     assert(t.every((v,i)=>!i||v>t[i-1]))
   }
 }
 const data=new Float64Array(50000)
 data[12345]=1;data[12342]=-1;data[45000]=.5
 const pos=samples(data,1,data.length,150)
 assert(pos.includes(12346)&&pos.includes(12343)&&pos.includes(45001))
 assert(pos.length<=302&&pos.every((v,i)=>!i||v>pos[i-1]))
 assert(!seriesPath(data,[500,800],a=>a,x=>x,25).includes('NaN'))
})
test('spreadsheet formula escapes distinguish text from signed numeric columns',()=>{
 for(const str of ['  =1+2','-12','+1','@name','＝a','\r\n＠hidden','\t=2'])assert.equal(tabField(str)[0],"'")
 assert.equal(tabField(-.05),'-0.05')
 assert.equal(tabField(NaN),'')
 assert.equal(tsv([['a\nb','x\ty']]),'a b\tx y\r\n')
 assert.equal(csv([['a,b','"n"']]),'"a,b","""n"""\r\n')
 assert(!filePrefix({source:'input',gene:'../../x\\y<name>'}).includes('/'))
})
test('reference histograms and exact tied counts',()=>{
 assert.equal(referenceFor(1),null)
 assert.equal(contextFor({source:'input'},{}),null)
 for(const [tax,n,n90] of [[9606,20372,1433],[10090,17236,1119]]){
  for(const metric of ['cat','idr']){
   const min=distribution(tax,metric,0),max=distribution(tax,metric,1)
   assert.equal(min.atLeast,n)
   assert.equal(max.higher,0)
   assert.equal(max.index,19)
   assert.equal(max.bars.reduce((a,b)=>a+b),n)
   assert.equal(distribution(tax,metric,NaN),null)
  }
  const q=distribution(tax,'cat',.9)
  assert.equal(q.index,18);assert.equal(q.atLeast,n90)
  assert.equal(q.equal+q.higher,q.atLeast)
 }
})
