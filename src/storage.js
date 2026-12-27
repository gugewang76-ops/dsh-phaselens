import {readFile} from 'node:fs/promises'
import {gunzip} from 'node:zlib'
import {promisify} from 'node:util'
import {makeCatalog,extractRecord} from './core/library.js'
import {createEngine} from './core/engine.js'
import {modelFiles,decodeAsset,safeFile,LOCAL} from './core/assets.js'
const inflate=promisify(gunzip)
const folder=new URL('../assets/corpus/',import.meta.url)
export function assetBytes(k){
  const name=safeFile(k)
  if(!name)throw Error('资源键不合法。')
  return readFile(new URL(name,folder))
}
export async function readData(k){
  const bytes=await assetBytes(k)
  return decodeAsset(k,k==='mv'?bytes:await inflate(bytes))
}
let catalogTask,engineTask
export const getCatalog=()=>catalogTask??=readData('catalog').then(makeCatalog).catch(e=>{catalogTask=null;throw e})
export const getEngine=()=>engineTask??=modelFiles(readData).then(createEngine).catch(e=>{engineTask=null;throw e})
export const getRecord=async row=>extractRecord(row,await readData('part-'+row.part))
export function reply(value,status=200){
  return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
export async function jsonBody(request,max=512){
  if(request.method!=='POST'||request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw Error('仅接受 JSON 请求。')
  if(Number(request.headers.get('Content-Length'))>max)throw Error('请求过长。')
  const text=await request.text()
  if(text.length>max)throw Error('请求过长。')
  const data=JSON.parse(text)
  if(!data||Array.isArray(data)||typeof data!=='object')throw Error('参数类型不匹配。')
  return data
}
export function localRoute(){
  return {path:LOCAL,methods:['POST'],requestBody:'buffered',async fetch(request){
    let k
    try{
      const data=await jsonBody(request,100)
      if(Object.keys(data).length!==1||!safeFile(data.asset))return reply({ok:false},400)
      k=data.asset
    }catch{return reply({ok:false},400)}
    try{
      const bytes=await assetBytes(k)
      return reply({asset:k,base64:bytes.toString('base64')})
    }catch{return reply({ok:false},503)}
  }}
}
