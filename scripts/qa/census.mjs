// Observer for a dedicated test renderer only. Verifies the unmodified published
// worker through FASTA import and reads each CSV back through DSH's real sidebar.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {domains} from '../../src/core/domains.js'

export function observe(){
 const Original=window.Worker
 window.plCheck=null
 window.Worker=class extends Original{
   constructor(...args){
     super(...args)
     if(args[1]?.name!=='PhaseLens · protein analysis')return
     this.sent=new Map()
     this.addEventListener('message',({data})=>{
       const sent=this.sent.get(data.id)
       this.sent.delete(data.id)
       if(!window.plCheck||!data.value?.v3)return
       const r=data.value
       function binary(a){
         const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
         let s=''
         for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
         return btoa(s)
       }
       window.plCheck.push({sent,v3:binary(r.v3.scores),v2:binary(r.v2.scores),
         local:binary(r.cat.local),score:r.cat.score,domains:[r.v3.spans,r.v2.spans]})
     })
   }
   postMessage(data,...args){
     if(this.sent&&data.seq&&window.plCheck)this.sent.set(data.id,data.seq)
     return super.postMessage(data,...args)
   }
 }
}

const dir=resolve(process.env.PL_CENSUS||'build/census')
const fingerprint=seq=>createHash('sha256').update(seq).digest('hex')
const file=async path=>gunzipSync(await readFile(path),{maxOutputLength:12e6})
async function block(which,i){
 const path=join(dir,which,'part-'+i+'.gz')
 let data
 const limit=Date.now()+300000
 while(!data){
   try{data=await file(path)}
   catch(e){if(e.code!=='ENOENT'||Date.now()>=limit)throw e;await delay(2500)}
 }
 const p=data.indexOf(10)
 assert(p>0)
 const [name,index,rows]=JSON.parse(data.toString('ascii',0,p))
 assert.equal(name,which);assert.equal(index,i)
 let at=p+1
 const parts=[]
 for(const row of rows){
   const size=row[3]*(name==='cat'?8:4)
   parts.push({row,buf:data.subarray(at,at+size)});at+=size
 }
 assert.equal(data.length,at)
 return parts
}

const stat=()=>({residues:0,different:0,max:0,at:null,overLimit:0})
const init=()=>({proteins:0,aa:0,v3:stat(),v2:stat(),local:stat(),globalDifferent:0,v3BoundaryDifferences:0,v2BoundaryDifferences:0})
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function checkCurve(metric,actual,expected,label,id){
 const a=Buffer.from(actual,'base64'),m=metric[label],local=label==='local'
 const width=local?8:2,n=expected.length/width
 assert.equal(a.length,n*8)
 let changed=0
 for(let i=0;i<n;i++){
    const x=a.readDoubleLE(8*i),y=local?expected.readDoubleLE(i*8):expected.readUInt16LE(i*2)/10000
    assert(Number.isFinite(x)&&Number.isFinite(y))
    const delta=Math.abs(x-y)
    if(delta>m.max){m.max=delta;m.at=id+'@'+(i+1)}
    if(delta>1e-10){m.different++;changed++}
    if(delta>(local?1e-9:0.0001001))m.overLimit++
    m.residues++
 }
 return changed
}

export async function exercise({page,el,click,btn,nav,hidden,dialog,save,record,dest,prefix,calls,external,engine}){
 const corpus=resolve(process.env.PL_CORPUS||'assets/corpus')
 const manifest=JSON.parse(await file(join(corpus,'catalog.json.gz')))
 assert.equal(manifest.uniprot,'2026_04')
 const expected=new Map(manifest.rows.filter(r=>r[13]).map(r=>[r[0],r]))
 assert.equal(expected.size,37608)
 const limit=Number(process.env.PL_CENSUS_BLOCKS||295)
 assert(Number.isInteger(limit)&&limit>0&&limit<=295)
 const summary={version:'0.1.1',surface:engine?'Node':'browser',blocks:limit,batches:0,rows:0,residues:0,csvRows:0,activeMs:0,
   taxa:{9606:init(),10090:init()},boundaries:[],globals:[],localRequests:0,external:0}
 const seen=createHash('sha256'),output=join(dest,'reports',prefix+'-residues.json')
 const time=Date.now(),before=calls.length
 const saveStatus=async()=>writeFile(output,JSON.stringify({...summary,wallTime:Date.now()-time},null,2)+'\n')
 const buffer=[]
 let aa=0
 if(!engine)await nav('批量比较')
 async function checkBatch(){
    const size=buffer.length
    if(!size)return
    const start=Date.now()
    let actual,lines
    if(engine){
       const pack=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
       actual=buffer.map(b=>{
          const {v3,v2,cat}=engine.compute(b.seq,{compare:true})
          return {sent:b.seq,v3:pack(v3.scores),v2:pack(v2.scores),local:pack(cat.local),score:cat.score,domains:[v3.spans,v2.spans]}
       })
    }else{
       const fasta=buffer.map(v=>'>'+v.label+'\n'+v.seq+'\n').join('')
       await click('导入编号或 FASTA')
       await dialog.locator('input[type=file]').setInputFiles({name:'windows.fasta',mimeType:'text/plain',buffer:Buffer.from(fasta)})
       if(buffer.some(r=>/^[ACGT]+$/.test(r.seq)))await dialog.getByRole('checkbox',{name:'我已确认输入是蛋白质序列'}).check()
       await click(/^加入比较/,dialog);await hidden(dialog)
       assert.equal(await el('.pl-batch-list tbody tr').count(),size)
       await page.evaluate(()=>{window.plCheck=[]})
       await click('分析 '+size+' 条')
       await btn('已全部完成').waitFor({timeout:160000})
       actual=await page.evaluate(()=>{const s=window.plCheck;window.plCheck=null;return s})
       assert.equal(actual.length,size)
       const exported=await save(()=>click('导出 CSV'))
       lines=exported.trim().split(/\r?\n/).slice(1)
       assert.equal(lines.length,size)
    }
    for(const [j,b] of buffer.entries()){
       const {id,n,tax,seq,m,c,label}=b, r=actual[j],t=summary.taxa[tax]
       assert.equal(r.sent,seq)
       summary.rows++;summary.residues+=n
       t.aa+=n;t.proteins++
       for(const [v,key] of ['v3','v2'].entries()){
          const ref=m.buf.subarray(v*2*n,(v+1)*2*n)
          const changed=checkCurve(t,r[key],ref,key,id)
          if(!same(r.domains[v],m.row[5+v])){
             t[key+'BoundaryDifferences']++
             const x=Float64Array.from({length:n},(_,q)=>ref.readUInt16LE(2*q)/10000)
             summary.boundaries.push({id,tax,key,n,changed,
               original:m.row[5+v],actual:r.domains[v],matchesUsingOriginalScores:same(domains(x),m.row[5+v])})
          }
       }
       if(r.score!==c.row[5]){
          summary.globals.push({id,tax,n,original:c.row[5],actual:r.score})
          t.globalDifferent++
       }
       checkCurve(t,r.local,c.buf,'local',id)
       if(engine)continue
       const fields=lines[j].slice(1,-1).split('","')
       assert.equal(fields[0],label)
       assert.equal(fields[1],'');assert.equal(fields[2],'')
       assert.equal(+fields[3],n);assert.equal(fields[4],'ok')
       assert.equal(fields[8],r.domains[0].map(([a,b])=>(a+1)+'-'+b).join('|'))
       assert.equal(+fields[9],r.score)
       assert.equal(fields[10],'');assert.equal(fields[11],'')
       assert(fields[18].startsWith('PhaseLens '+summary.version+' / '))
       assert.equal(fields[19],'User input')
       assert.equal(fields.length,21);assert.equal(fields[20],'')
       summary.csvRows++
    }
    if(!engine){await click('清空');await click('清空列表',dialog);await hidden(dialog)}
    summary.batches++;summary.activeMs+=Date.now()-start
    summary.localRequests=calls.length-before;summary.external=external.length
    assert.equal(summary.localRequests,0);assert.equal(summary.external,0)
    if(summary.batches%10===0){
       console.log('Windows comparison',summary.batches,summary.rows,summary.residues,'boundaries',summary.boundaries.length,'global',summary.globals.length)
       await saveStatus()
    }
    buffer.length=0;aa=0
 }
 for(let i=0;i<limit;i++){
   const meta=await block('meta',i),cat=await block('cat',i)
   const table=JSON.parse(await file(join(corpus,'part-'+i+'.json.gz')))
   const part=table.filter(v=>expected.has(v[0]))
   assert.equal(part.length,meta.length);assert.equal(meta.length,cat.length)
   for(const [j,[id,seq]] of part.entries()){
     const n=seq.length,r=expected.get(id),tax=r[2],version=r[6],hash=fingerprint(seq)
     const m=meta[j],c=cat[j]
     assert.equal(r[11],i);assert.equal(r[3],n)
     for(const x of [m,c])assert.deepEqual(x.row.slice(0,5),[id,tax,version,n,hash])
     seen.update([id,tax,version,hash].join('\t')+'\n')
     expected.delete(id)
     if(buffer.length===120||aa+n>200000)await checkBatch()
     buffer.push({id,label:'Check-'+id,n,tax,seq,m,c});aa+=n
   }
 }
 await checkBatch()
 summary.fingerprint=seen.digest('hex')
 summary.remaining=expected.size
 await saveStatus()
 if(limit===295){
    assert.equal(summary.rows,37608)
    assert.equal(expected.size,0)
    assert.equal(summary.residues,21223316)
    assert.equal(summary.csvRows,engine?0:summary.rows)
 }
 record((engine?'Completed Node comparison for ':'Completed worker and CSV comparison for ')+limit+' blocks',summary.rows,summary.residues,summary.csvRows,summary.boundaries.length,summary.globals.length)
 assert.equal(summary.globals.length,0)
 for(const t of Object.values(summary.taxa)){
    for(const k of ['local','v3','v2'])assert.equal(t[k].overLimit,0)
 }
}
