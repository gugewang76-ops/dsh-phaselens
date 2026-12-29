// Isolated DSH acceptance test. No requests to a model provider.
import {createServer} from 'node:http'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'
export async function serveFixture(dir){
 const sample='Q13283'
 const cases=[
  ['lookup',{query:'G3BP1',taxon:9606},'G3BP1_HUMAN'],
  ['analyze',{accession:sample},'0.3025'],
  ['evidence',{accession:sample},'GO:0010494'],
  ['atlas',{term:'应激颗粒',other:'P 小体',taxon:9606},'resultTotal']
 ]
 let i=0
 const report={tools:[],validated:[],skill:false}
 const model='deepseek-v4-flash'
 const server=createServer(async(req,res)=>{
   const reply=v=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v))}
   if(req.method==='GET')return reply({object:'list',data:[{id:model,type:'model',object:'model',display_name:'Local test',owned_by:'deepseek',created_at:'2026-01-01T00:00:00Z'}],has_more:false})
   try{
     const chunks=[]
     for await(const part of req)chunks.push(part)
     const body=JSON.parse(Buffer.concat(chunks).toString())
     const names=(body.tools||[]).map(v=>v.name).filter(n=>n?.startsWith('phaselens_'))
     const ready=cases.every(([key])=>names.includes('phaselens_'+key))
     const history=JSON.stringify(body.messages)
     const task=ready&&cases[i]
     if(ready){
       report.tools=names
       report.skill ||= JSON.stringify(body.system||'').includes('phaselens')||history.includes('使用相分离实验室 PhaseLab 查询人和小鼠')
       if(i&&i<=cases.length&&history.includes(cases[i-1][2]))report.validated.push(cases[i-1][0])
       writeFileSync(join(dir,'mock-report.json'),JSON.stringify(report))
       i++
     }
     const text=ready?'相分离实验室四项本地联调完成。':'临时测试'
     const usage={input_tokens:160,output_tokens:15,cache_creation_input_tokens:0,cache_read_input_tokens:0}
     const msg={id:'msg_qa'+i,model:body.model||model,type:'message',role:'assistant',content:[],stop_reason:null,stop_sequence:null,usage}
     const block=task?{type:'tool_use',id:'toolu_qa'+i,name:'phaselens_'+task[0],input:{}}:{type:'text',text:''}
     const reason=task?'tool_use':'end_turn'
     if(!body.stream)return reply({...msg,content:[task?{...block,input:task[1]}:{type:'text',text}],stop_reason:reason})
     res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'})
     const emit=(type,v={})=>res.write('event: '+type+'\ndata: '+JSON.stringify({type,...v})+'\n\n')
     emit('message_start',{message:msg})
     emit('content_block_start',{index:0,content_block:block})
     emit('content_block_delta',{index:0,delta:task?{type:'input_json_delta',partial_json:JSON.stringify(task[1])}:{type:'text_delta',text}})
     emit('content_block_stop',{index:0})
     emit('message_delta',{delta:{stop_reason:reason,stop_sequence:null},usage:{output_tokens:15}})
     emit('message_stop');res.end()
   }catch{res.writeHead(400);res.end()}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return {url:'http://127.0.0.1:'+server.address().port+'/anthropic',close(){server.close();server.closeAllConnections()}}
}
