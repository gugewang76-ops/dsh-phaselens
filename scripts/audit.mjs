// Compare every regular file in a locally built npm tarball with the release tree.
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {names,safeFile} from '../src/core/assets.js'
const json=async path=>JSON.parse(await readFile(path,'utf8'))
const pkg=await json('package.json')
const tgz=process.argv[2]||'build/'+pkg.name+'-'+pkg.version+'.tgz'
const digest=file=>createHash('sha256').update(file).digest('hex')
assert.equal(pkg.name,'dsh-phaselens')
assert.equal(pkg.version,'0.2.0')
assert.equal((await json('package-lock.json')).packages[''].version,pkg.version)
const client=await readFile('lib/client.js','utf8')
for(const text of ['PhaseLab','相分离实验室',pkg.version,'蛋白质无序区与生物分子相分离分析平台'])assert(client.includes(text),text)
assert(pkg.dsh?.bundle?.patch===pkg.exports['./cordis.patch.yml'])
assert(pkg.dsh?.client?.platform==='web')
for(const k of ['dependencies','optionalDependencies','peerDependencies','bundledDependencies'])assert(!Object.keys(pkg[k]??{}).length,k)
for(const key of ['install','preinstall','postinstall','prepare','prepack','prepublish','postpack'])assert(!(key in pkg.scripts))
const permitted=new Set([
 'package.json','index.js','cordis.patch.yml','lib/client.js','lib/server.js','locale/zh.json','locale/en.json','assets/icon.svg','assets/icon.png',
 'skills/phaselens/SKILL.md','README.md','LICENSE.md','NOTICES.md','SOURCES.md','PRIVACY.md','METHODS.md','docs/WINDOWS.md',
 ...[...Object.values(names),...Array.from({length:295},(_,i)=>safeFile('part-'+i))].map(n=>'assets/corpus/'+n)
])
const bytes=await readFile(tgz)
assert(bytes.length>18e6&&bytes.length<24e6,'Unusual tarball size')
const tar=gunzipSync(bytes,{maxOutputLength:3e7})
let count=0,pos=0
for(;pos<tar.length;){
 const h=tar.subarray(pos,pos+512)
 if(h.every(v=>!v))break
 const field=(i,n)=>h.toString('utf8',i,i+n).split('\0')[0].trim()
 const full=field(0,100),path=full.slice(8)
 assert(full.startsWith('package/')&&permitted.delete(path),'Unknown or duplicate file '+path)
 assert(['0',''].includes(field(156,1))&&!field(157,100)&&!field(345,155),'Only plain files accepted')
 const size=parseInt(field(124,12),8),mode=parseInt(field(100,8),8)
 assert(!(mode&0o111),'Unexpected executable '+path)
 assert(Number.isSafeInteger(size)&&size>0)
 const start=pos+512,data=tar.subarray(start,start+size)
 assert(data.equals(await readFile(path)),'Changed file '+path)
 if(path.endsWith('.gz'))assert(gunzipSync(data,{maxOutputLength:24000000}).length)
 if(path.endsWith('.wasm')){
   const m=new WebAssembly.Module(data)
   assert.deepEqual(WebAssembly.Module.imports(m),[])
   assert.deepEqual(WebAssembly.Module.exports(m).map(x=>x.name).sort(),['accumulate','memory'])
 }
 if(path.endsWith('.js')){
   const text=data.toString()
   assert(!/node:(?:child_process|net|tls|vm|http|https)|\bprocess\.env\.|sourceMappingURL=|\beval\(|\blocalStorage\b|\bsessionStorage\b/.test(text),'Unexpected compiled capability '+path)
 }
 pos=start+Math.ceil(size/512)*512;count++
}
assert(tar.subarray(pos).every(v=>!v))
assert.deepEqual([...permitted],[])
const screenshots=await json('screenshots.json')
assert(screenshots.length>0&&screenshots.length<=8)
for(const [n,file] of ['assets/icon.png',...screenshots].entries()){
 assert(/^(assets|screenshots)\/[a-z0-9-]+\.png$/.test(file))
 const data=await readFile(file)
 assert.equal(data.readUInt32BE(0),0x89504e47)
 assert(data.readUInt32BE(16)>=(n?960:180)&&data.readUInt32BE(20)>=(n?640:180)&&data.length<2500000)
}
const html=await readFile('build/PhaseLab.html','utf8')
assert(html.includes("connect-src 'none'")&&html.includes('id="licenses"')&&html.includes('PPMC-lab')&&!/<script[^>]+\bsrc=/.test(html))
const found=new Set()
for(const [,k,data] of html.matchAll(/<script type="application\/octet-stream" id="data-([\w-]+)">([A-Za-z0-9+/=]+)<\/script>/g)){
   const path=safeFile(k)
   assert(path&&!found.has(path))
   assert(Buffer.from(data,'base64').equals(await readFile('assets/corpus/'+path)))
   found.add(path)
}
assert.equal(found.size,301)
for(const path of ['LICENSE.md','NOTICES.md','README.md','SOURCES.md','METHODS.md','PRIVACY.md','docs/WINDOWS.md','docs/QA.md','docs/RELEASE-QA.md']){
 const data=await readFile(path,'utf8')
 for(const [,relative] of data.matchAll(/\]\((?!https?:\/\/|#)([^)]+)\)/g)){
   const ref=relative.split('#')[0]
   assert(!ref.startsWith('/')&&!ref.includes('\\'))
   const f=new URL('../'+path,import.meta.url)
   assert((await stat(new URL(ref,f))).isFile(),'Missing link '+ref)
 }
}
const knownHosts=new Set()
for(const source of await json('data/sources.json')){
  assert(source.name&&source.links.length&&source.note)
  for(const [,u] of source.links){
   const url=new URL(u)
   assert(url.protocol==='https:'&&!url.username&&!url.password)
   knownHosts.add(url.hostname)
  }
}
console.log('Checked',count,'packaged files, 301 identical embedded assets,',screenshots.length,'screens and',knownHosts.size,'reference domains')
console.log(digest(bytes),tgz)
console.log(digest(html),'build/PhaseLab.html')
