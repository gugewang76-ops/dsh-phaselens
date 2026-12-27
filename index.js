import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {definitions,localRoute,onlineRoute} from './lib/server.js?phaselens=0.1.1'
export const name='phaselens'
export const inject=['tools','skills']
export function apply(ctx){
  const location=new URL('./skills/phaselens/SKILL.md',import.meta.url)
  const src=readFileSync(location,'utf8').replaceAll('\r\n','\n')
  const skill=/^---\nname: phaselens\ndescription: (.+)\n---\n([\s\S]*)$/.exec(src)
  if(!skill)throw Error('Invalid PhaseLens skill')
  const provider='dsh-phaselens'
  const info={name,provider,description:skill[1],source:'bundled',invocation:{userInvocable:true,modelInvocable:true},
    resourceBase:{kind:'directory',path:fileURLToPath(new URL('.',location)).replaceAll('\\','/')}}
  ctx.skills.registerProvider(()=>({
    name:provider,
    async list(){return {complete:true,candidates:[{...info,rank:600,locator:fileURLToPath(location)}]}},
    async get(candidate){if(candidate.name===name)return {...info,content:skill[2]}}
  }))
  for(const t of definitions)ctx.tools.register(t)
  ctx.inject?.(['connection'],c=>{
    c.effect(()=>c.connection.fetch.register(localRoute()),'PhaseLens local resources')
    c.effect(()=>c.connection.fetch.register(onlineRoute()),'PhaseLens reference lookups')
  })
}
