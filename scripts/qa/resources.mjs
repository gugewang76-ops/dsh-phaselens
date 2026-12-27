import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Explicit Windows development test. Never included in the installed package.
export async function createProbe(){
 if(process.platform!=='win32'||!process.env.PL_PYTHON||!process.env.PL_HOST_PID)throw Error('Set PL_PYTHON to an isolated interpreter with psutil and run host.mjs resources on Windows')
 const proc=spawn(process.env.PL_PYTHON,['-I','research/windows/measure_browser.py',process.env.PL_HOST_PID,String(process.pid)],{stdio:['pipe','pipe','inherit'],windowsHide:true})
 const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const next=async()=>{
    const {value,done}=await lines.next()
    if(done)throw Error('Sampler terminated')
    return value
 }
 const send=async command=>{proc.stdin.write(command+'\n');return next()}
 const results=[]
 assert.equal(await next(),'ready')
 return {
   results,
   begin:async()=>assert.equal(await send('begin'),'ready'),
   end:async label=>{
     const values=JSON.parse(await send('end'))
     results.push({label,...values})
     console.log('private MiB',label,'Edge + DSH',values.total.join('/'),values.samples)
   },
   close:()=>proc.stdin.end('quit\n')
 }
}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
export async function exercise({probe,el,btn,click,nav,label,hidden,seen,dialog,ready,calls,record,dest,prefix}){
 const {begin,end,results}=probe
 await end('first-view')
 const steady=async name=>{await begin();await delay(1400);await end(name)}
 const reset=async()=>{
    await nav('蛋白分析')
    await click('最近分析');await click('清空会话记录',dialog);await click('确认清空',dialog)
    await seen('G3BP1',el('h1'));await hidden(el('.pl-toast.progress'));await ready()
 }
 await steady('g3bp1')
 await begin()
 await nav('批量比较');await click('载入 16 条示例');await click('分析 15 条')
 await btn('已全部完成').waitFor({timeout:30000});await ready()
 await end('examples')
 await steady('examples-stable')
 await reset()
 const base='ACDEFGHIKLMNPQRSTVWY'.repeat(84)
 const raw=Array.from({length:120},(_,i)=>'>Private-test-'+i+'\n'+base.slice(0,i<119?1667:1627)+'\n').join('')
 const sent=calls.length
 for(let round=1;round<=4;round++){
   await nav('批量比较');await click('添加蛋白')
   await dialog.locator('input[type="file"]').setInputFiles({name:'batch.fasta',mimeType:'text/plain',buffer:Buffer.from(raw)})
   await seen('可用 120 条 · 200,000 aa',dialog)
   await click(/^加入比较/,dialog);await hidden(dialog)
   await begin()
   await click('分析 120 条')
   await btn('已全部完成').waitFor({timeout:100000});await ready()
   assert.match(await el('.pl-batch-status strong').innerText(),/120 \/ 120/)
   await end('batch-'+round)
   await reset()
   await steady('reset-'+round)
 }
 await click('输入序列');await label('输入氨基酸序列').fill('>Private-test-long\n'+base.repeat(30).slice(0,50000))
 await begin()
 await click('开始分析',dialog)
 await seen('Private-test-long',el('h1'))
 assert.equal(await el('.pl-graph').getAttribute('aria-valuemax'),'50000')
 await ready()
 await end('single-50000')
 await reset()
 await steady('final')
 await delay(10000)
 await steady('idle-10s')
 assert.equal(calls.length,sent,'Raw FASTA analysis triggered a request')
 const report={fieldOrder:['min','median','max','last'],unit:'MiB of process private bytes, not working set',sampleIntervalMs:100,results}
 await writeFile(join(dest,'reports',prefix+'-private.json'),JSON.stringify(report,null,2)+'\n')
 record('PASS repeat memory sample windows',results.length)
}
