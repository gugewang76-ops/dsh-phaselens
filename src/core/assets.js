// Only static catalog fragments and numeric weights. No arbitrary path argument.
export const LOCAL='/api/phaselens/catalog-v1'
export const ONLINE='/api/phaselens/references-v1'
export const names={catalog:'catalog.json.gz',cat:'cat.bin.gz',catInfo:'cat.json.gz',v3:'v3.f32.gz',v2:'v2.f32.gz',mv:'mv.wasm'}
export function safeFile(k){
  if(typeof k!=='string')return
  if(Object.hasOwn(names,k))return names[k]
  if(/^part-(?:0|[1-9]\d{0,2})$/.test(k)&&Number(k.slice(5))<295)return k+'.json.gz'
}
export const modelKeys=['cat','catInfo','v3','v2','mv']
export function decodeAsset(key,bytes){
  if(safeFile(key)?.endsWith('.json.gz'))return JSON.parse(new TextDecoder().decode(bytes))
  return bytes
}
export async function modelFiles(read){
  return Object.fromEntries(await Promise.all(modelKeys.map(async k=>[k,await read(k)])))
}
