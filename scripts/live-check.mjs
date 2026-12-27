import {queryOnline} from '../src/live.js'
import {getCatalog,getRecord} from '../src/storage.js'
import {matchRemote,combinePapers} from '../src/core/references.js'
import {writeFile} from 'node:fs/promises'
const catalog=await getCatalog(),checks=[]
const queries=[{kind:'mlo',id:'Q13283'},{kind:'phase',id:'Q13283'},{kind:'phase',id:'P35637'},
 {kind:'dis',id:'P04637',dp:'DP00086'},{kind:'af',id:'Q13283'},{kind:'uni',id:'Q13283'},
 {kind:'mobi',id:'Q13283'},{kind:'interpro',id:'Q13283'},
 {kind:'list'},{kind:'members',mlo:'stress_granule',tax:9606,role:'driver',page:1},
 {kind:'members',mlo:'stress_granule',tax:9606,role:'',page:2},
 {kind:'papers',ids:['32302571','32302572']}]
async function worker(){
 while(queries.length){
  const q=queries.shift()
  const a=performance.now()
  const result=await queryOnline(q)
  const row=q.id?await getRecord(catalog.byId.get(q.id)):null
  const check={q,state:result.state,at:result.at,ms:Math.round(performance.now()-a),hits:result.rows?.length,total:result.total,match:result.seq?matchRemote(row,result):undefined}
  if(result.kind==='mlo'&&result.rows){
    check.times=result.rows.flatMap(r=>r.refs).length
    check.papers=combinePapers({},{mlo:result}).length
  }
  if(q.kind==='uni')check.match=result.rows?.[0]?.seq===row.seq
  if(q.kind==='list')check.invalid=catalog.groups.filter(t=>t.remote&&!result.rows?.some(x=>x.mlo===t.remote)).map(x=>x.name)
  checks.push(check)
  console.log(JSON.stringify(check))
 }
}
await Promise.all([worker(),worker()])
await writeFile((process.env.W||'.work')+'/reports/api-check.json',JSON.stringify(checks,null,2))
