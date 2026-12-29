import {LOCAL,ONLINE,modelFiles,decodeAsset} from '../core/assets.js'
import {makeCatalog,extractRecord} from '../core/library.js'
import {createEngine} from '../core/engine.js'
import {analyse} from '../core/sequences.js'
import workerText from 'phaselens:worker'

function fail(status){
  if(status===401||status===403)return '请重新连接你的 DSH 会话。'
  if(status===404)return '尚未连接到相分离实验室的本地服务，请完全退出 DSH 并重新打开。'
  if(status===429)return '查询频率较高，请稍后再试。'
  if(status===400||status===415)return '查询参数未通过核验。'
  return '服务未能响应，请检查插件安装和连接。'
}
export async function transport(route,payload,signal){
  const carrier=globalThis.__DSH_TRANSPORT__?.fetch??globalThis.fetch.bind(globalThis)
  const cutoff=AbortSignal.timeout(route===LOCAL?30000:23500)
  const stop=signal?AbortSignal.any([signal,cutoff]):cutoff
  const res=await carrier(new URL(route,document.baseURI),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:stop})
  if(!res.ok)throw Object.assign(Error(fail(res.status)),{status:res.status})
  return res.json()
}
export async function fromBase64(key,b64){
  if(!b64||typeof b64!=='string'||b64.length>10000000)throw Error('资源不可用，请检查版本。')
  const binary=atob(b64),bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  if(key==='mv')return bytes
  const data=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return decodeAsset(key,new Uint8Array(await new Response(data).arrayBuffer()))
}
export const getLocalAsset=async key=>{
  const r=await transport(LOCAL,{asset:key})
  if(r.asset!==key)throw Error('DSH 返回的资源与请求不一致。')
  return fromBase64(key,r.base64)
}
export function createIO(read=getLocalAsset,online=(req,signal)=>transport(ONLINE,req,signal)){
  const parts=new Map()
  let catalog,files
  const getCatalog=()=>catalog??=read('catalog').then(makeCatalog).catch(e=>{catalog=null;throw e})
  const getFiles=()=>files??=modelFiles(read).catch(e=>{files=null;throw e})
  async function getRecord(row){
    const part=row.part
    if(!parts.has(part)){
      parts.set(part,read('part-'+part).catch(e=>{parts.delete(part);throw e}))
      if(parts.size>10)parts.delete(parts.keys().next().value)
    }
    return extractRecord(row,await parts.get(part))
  }
  return {getCatalog,getRecord,getFiles,online,createRunner:()=>runner(getFiles)}
}
function runner(getFiles){
  let worker,engine,init,closed=false,serial=0
  const waits=new Map()
  function shut(error){
    worker?.terminate();worker=null
    for(const x of waits.values())x.reject(error)
    waits.clear()
  }
  function post(data){
    return new Promise((resolve,reject)=>{
      const id=++serial
      waits.set(id,{resolve,reject})
      try{worker.postMessage({id,...data})}catch(error){waits.delete(id);reject(error)}
    })
  }
  async function start(){
    const files=await getFiles()
    if(closed)throw new DOMException('已取消','AbortError')
    try{
      const url=URL.createObjectURL(new Blob([workerText],{type:'text/javascript'}))
      try{worker=new Worker(url,{name:'PhaseLab · protein analysis'})}finally{URL.revokeObjectURL(url)}
      worker.onmessage=({data})=>{
        const j=waits.get(data.id)
        if(!j)return
        waits.delete(data.id)
        if(data.error)j.reject(Error(data.error))
        else j.resolve(data.value)
      }
      worker.onerror=e=>{e.preventDefault();shut(Error('工作线程启动失败。'))}
      const boot=post({files})
      let timer
      try{
        await Promise.race([boot,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('工作线程加载超时。')),6000)})])
      }finally{clearTimeout(timer)}
    }catch(error){
      shut(error)
      if(closed)throw error
      engine=createEngine(files)
    }
  }
  return {
    async compute(seq,compare=true){
      if(closed)throw new DOMException('已取消','AbortError')
      try{await(init??=start())}catch(e){init=null;throw e}
      if(closed)throw new DOMException('已取消','AbortError')
      if(worker)return post({seq,compare})
      await new Promise(r=>setTimeout(r,1))
      if(closed)throw new DOMException('已取消','AbortError')
      if(!engine)engine=createEngine(await getFiles())
      return analyse(engine,seq,{compare})
    },
    dispose(){closed=true;shut(new DOMException('已取消','AbortError'));engine=null},
    get backend(){return worker?'worker':engine?'inline':'idle'}
  }
}
