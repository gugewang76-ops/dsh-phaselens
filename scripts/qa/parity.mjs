// Observe messages in our isolated QA renderer, never enabled by the production plugin.
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
export function observe(){
 const Standard=window.Worker
 window.plReference=null
 window.Worker=class Watched extends Standard{
   constructor(...args){
     super(...args)
     if(args[1]?.name!=='PhaseLens · protein analysis')return
     this.addEventListener('message',({data})=>{
       const context=window.plReference,r=data.value
       if(!context||!r?.v3)return
       const {rows,stats}=context
       const ref=rows[stats.n++]
       if(!ref){stats.errors.push('Extra result');return}
       stats.aa+=r.v3.scores.length
       function compare(metric,actual,truth){
         if(actual?.length!==truth.length){stats.errors.push('Length '+ref.id+' '+metric);return}
         for(let i=0;i<truth.length;i++){
           const diff=Math.abs(actual[i]-truth[i])
           if(!Number.isFinite(diff)){stats.errors.push('Nonfinite '+ref.id);return}
           const counter=stats.scores[metric]
           if(diff>counter.max){counter.max=diff;counter.at=ref.id+'@'+(i+1)}
           if(diff>1e-10)counter.diff++
         }
       }
       for(const v of ['v2','v3']){
          const target=ref[v]
          if(JSON.stringify(r[v]?.spans)!==JSON.stringify(target.domains))stats.errors.push(ref.id+' '+v+' boundaries')
          compare(v,r[v]?.scores,target.values)
       }
       if(r.cat.score!==ref.cat.global)stats.errors.push(ref.id+' whole protein')
       compare('cat',r.cat.local,ref.cat.values)
     })
   }
 }
}
export async function exercise({page,el,btn,click,nav,hidden,dialog,record,save,calls,external,dest}){
 const dir=process.env.PL_REF_HOME||resolve('research/reference')
 const get=async name=>JSON.parse(gunzipSync(await readFile(resolve(dir,name+'.json.gz'))).toString())
 const meta=await get('meta'),cat=await get('cat')
 const all=Object.keys(meta)
 assert.equal(all.length,294)
 await nav('批量比较')
 const before=calls.length
 const since=Date.now()
 const key=()=>({max:0,diff:0,at:''})
 let stats={aa:0,n:0,scores:{v3:key(),v2:key(),cat:key()},errors:[]}
 for(let start=0;start<all.length;start+=100){
   const ids=all.slice(start,start+100)
   const rows=ids.map(id=>({id,v3:meta[id].V3,v2:meta[id].V2,cat:cat[id]}))
   const fasta=ids.map(id=>'>Case-'+id+'\n'+meta[id].sequence+'\n').join('')
   await click('导入编号或 FASTA')
   await dialog.locator('input[type=file]').setInputFiles({name:'parity.fasta',mimeType:'text/plain',buffer:Buffer.from(fasta)})
   await click(/^加入比较/,dialog);await hidden(dialog)
   const count=await el('.pl-batch-list tbody tr').count()
   assert.equal(count,ids.length)
   await page.evaluate(data=>{window.plReference=data},{rows,stats:{...stats,n:0}})
   const t=Date.now()
   await click('分析 '+count+' 条')
   await btn('已全部完成').waitFor({timeout:120000})
   const next=await page.evaluate(()=>{const s=window.plReference.stats;window.plReference=null;return s})
   record('Browser worker comparison',next.n,'items, elapsed ms',Date.now()-t)
   assert.equal(next.n,count)
   next.n+=stats.n;stats=next
   assert.deepEqual(stats.errors,[])
   const table=await save(()=>click('导出 CSV'))
   const lines=table.trim().split(/\r?\n/).slice(1)
   assert.equal(lines.length,ids.length)
   for(const [i,id] of ids.entries()){
     const values=lines[i].slice(1,-1).split('","')
     assert.equal(values[0],'Case-'+id)
     assert.equal(+values[9],cat[id].global)
     assert.equal(values[8],meta[id].V3.domains.map(([a,b])=>(a+1)+'-'+b).join('|'))
   }
   await click('清空');await click('清空列表',dialog);await hidden(dialog)
 }
 record('PASS browser parity, complete export',JSON.stringify(stats),'wall ms',Date.now()-since)
 assert.equal(stats.n,294)
 assert.equal(stats.aa,196896)
 assert(stats.scores.v2.max<.0001001&&stats.scores.v3.max<.0001001&&stats.scores.cat.max<1e-9)
 assert.equal(calls.length,before);assert.equal(external.length,0)
}
