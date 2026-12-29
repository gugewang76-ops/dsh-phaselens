// Disposable DSH profile only. Neither read nor mutate the user's DSH profile.
import {spawn,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile,stat,mkdtemp} from 'node:fs/promises'
import {join,resolve,dirname} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {serveFixture} from './qa/fixture.mjs'
const W=resolve(process.env.W||'.work'),dir=join(W,'host')
const win=process.platform==='win32'
await mkdir(dir,{recursive:true})
const run=await mkdtemp(join(dir,'p-'))
const home=join(run,'home'),cwd=join(run,'work'),temp=join(run,'tmp')
for(const path of [home,cwd,temp,join(home,'AppData','Local'),join(home,'AppData','Roaming')])await mkdir(path,{recursive:true})
// Keep Node self-reference resolution out of a surrounding development checkout.
await writeFile(join(run,'package.json'),JSON.stringify({name:'phaselens-verification-home',private:true}))
const orig=process.env
const env={}
for(const key of ['PATH','WINDIR','SystemRoot','SystemDrive','COMSPEC','PATHEXT','PROCESSOR_ARCHITECTURE','PROGRAMFILES','ProgramFiles(x86)','ProgramW6432','ALLUSERSPROFILE','ProgramData','CommonProgramFiles','CommonProgramFiles(x86)','NUMBER_OF_PROCESSORS','LD_LIBRARY_PATH','NODE_EXTRA_CA_CERTS']){
 if(orig[key])env[key]=orig[key]
}
Object.assign(env,{HOME:home,TMPDIR:temp,TEMP:temp,TMP:temp,DSH_HOME:join(home,'.dsh'),NO_COLOR:'1',CI:'true',LANG:'C.UTF-8',TZ:'UTC'})
if(win)Object.assign(env,{USERPROFILE:home,APPDATA:join(home,'AppData','Roaming'),LOCALAPPDATA:join(home,'AppData','Local'),HOMEDRIVE:home.slice(0,2),HOMEPATH:home.slice(2)})
const cli=orig.PL_DSH_CLI||join(W,'runtime','node_modules','@deepseek-ai','dsh','lib','bin.js')
const desktop=orig.PL_DSH_DESKTOP
const program=desktop||process.execPath
const prefix=desktop?['--expose-internals',cli]:[cli]
if(desktop)env.ELECTRON_RUN_AS_NODE='1'
const ver='0.2.0',file='dsh-phaselens-'+ver+'.tgz'
const target=process.argv[2]||'smoke'
const publicFile='https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v'+ver+'/'+file
const src=process.argv[3]===publicFile?publicFile:resolve(process.argv[3]||join('build',file))
if(target==='market')assert(!process.argv[3],'Discovery tests only use the pinned public Git release')
else assert(src===publicFile||(/\.tgz$/.test(src)&&(await stat(src)).isFile()))
const profile='phaselens-qa'
const safe=str=>String(str).replace(/token=[^\s&]+/g,'token=[redacted]').replace(/Bearer \S+/ig,'Bearer [redacted]')
function invoke(args,options={}){
  return spawn(program,[...prefix,...args],{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe'],...options})
}
async function runCLI(...args){
 const proc=invoke(args)
 let out='',error=''
 proc.stdout.setEncoding('utf8');proc.stderr.setEncoding('utf8')
 proc.stdout.on('data',s=>{out+=s});proc.stderr.on('data',s=>{error+=s})
 const timeout=setTimeout(()=>{proc.kill()},180000)
 try{
   const [status]=await once(proc,'close')
   if(status!==0)throw Error('DSH CLI '+args[0]+' status '+status+'\n'+safe(out+error).slice(-1200))
 }finally{clearTimeout(timeout)}
 return out
}
let host,added=false,companionAdded=false
const companion=target==='coexist'?resolve(orig.PL_COMPANION||''):null
if(companion){
  assert(orig.PL_COMPANION,'Set PL_COMPANION to a trusted local MouseHome 0.2.0 package')
  assert.equal(createHash('sha256').update(await readFile(companion)).digest('hex'),'ddc5a3bce139b1d2430e844cedde7aa38b5603167321955b3fbfeeca0d9cb8c5')
}
if(orig.PL_NO_GIT==='1'){
  assert(win&&target==='smoke','Use smoke to test the sidebar without a Git workspace')
  env.PATH=[join(env.SystemRoot,'System32'),env.SystemRoot,dirname(process.execPath),dirname(program)].join(';')
  const check=spawnSync(join(env.SystemRoot,'System32','where.exe'),['git'],{env,cwd,windowsHide:true})
  assert.equal(check.status,1,'Expected no git on the isolated host PATH')
  console.log('PASS isolated host has no git executable on PATH')
}
async function addCompanion(){
   await runCLI('plugin','--profile',profile,'add',companion)
   companionAdded=true
}
const fixture=await serveFixture(run)
env.DEEPSEEK_BASE_URL=fixture.url
env.DEEPSEEK_API_KEY='fixture-only-local'
let log=''
try{
 const version=(await runCLI('--version')).trim()
 console.log('Isolated DSH',version,process.platform,'node',process.version,run.split(/[\\/]/).at(-1))
 const empty=await runCLI('--profile',profile,'--from-default-profile','web','--dump-config')
 assert(!empty.includes('# == dsh-phaselens'))
 if(companion&&orig.PL_SECOND!=='1')await addCompanion()
 if(target!=='market'){
   if(target==='upgrade'){
     const legacy=orig.PL_FROM_VERSION??'0.1.1'
     const digest={'0.1.0':'49f5c6fd7078d307a41f5889b9b642ff22fbf822471312a99436cb3d1e410831','0.1.1':'abfe3fe6e2381cb01c39cf4718a927e5a7c3bda948ddb5e9c5eadbb54d0ead22'}
     assert(Object.hasOwn(digest,legacy))
     const first=resolve('build','dsh-phaselens-'+legacy+'.tgz')
     assert.equal(createHash('sha256').update(await readFile(first)).digest('hex'),digest[legacy])
     await runCLI('plugin','--profile',profile,'add',first)
     assert((await runCLI('--profile',profile,'--dump-config')).includes('# == dsh-phaselens'))
     added=true
     console.log('PASS '+legacy+' installed, checking update to '+ver)
   }
   const started=Date.now()
   await runCLI('plugin','--profile',profile,'add',src)
   if(target==='host'){
     assert((await runCLI('--profile',profile,'--dump-config')).includes('# == dsh-phaselens'))
     await runCLI('plugin','--profile',profile,'remove','dsh-phaselens')
     assert(!(await runCLI('--profile',profile,'--dump-config')).includes('# == dsh-phaselens'))
     await runCLI('plugin','--profile',profile,'add',src)
     console.log('PASS install, remove and reinstall in one temporary profile')
   }
   added=true
   if(companion&&!companionAdded)await addCompanion()
   const active=await runCLI('--profile',profile,'--dump-config')
   if(companion)assert(active.includes('# == dsh-mousehome'))
   assert.equal(active.split('# == dsh-phaselens').length,2,'Expected one plugin patch')
   console.log('PASS installed',src===publicFile?'release URL':'tgz',Date.now()-started,'ms including config')
 }
 host=invoke(['--profile',profile,'--host','127.0.0.1','--port','0','--no-open'])
 for(const stream of [host.stdout,host.stderr]){
   stream.setEncoding('utf8');stream.on('data',s=>{log=(log+s).slice(-30000)})
 }
 const href=/http:\/\/127\.0\.0\.1:\d+\/\?token=[a-zA-Z0-9._~%+-]+/
 for(let j=0;j<400&&host.exitCode===null&&!href.test(log);j++)await pause(150)
 const url=log.match(href)?.[0]
 if(!url)throw Error('Host did not start '+safe(log).slice(-500))
 await writeFile(join(run,'dsh.log'),url,{mode:0o600})
 console.log('PASS loopback host ready')
 const child=spawn(process.execPath,['scripts/ui.mjs',target],{windowsHide:true,env:{...orig,W,RUN_DIR:run,PL_HOST_PID:String(host.pid),PL_LABEL:orig.PL_LABEL||process.platform+'-'+version.replaceAll(/[^a-zA-Z.0-9-]/g,'')+'-'+target},stdio:'inherit'})
 const [result]=await once(child,'close')
 if(result!==0)throw Error('UI test failed '+result)
} catch(err){
 console.error(safe(err.message).slice(-1250))
 if(log)console.error(safe(log).split('\n').filter(v=>/phase|error|failed/i.test(v)).slice(-4).join('\n').slice(-700))
 process.exitCode=1
}finally{
 if(host&&host.exitCode===null){
   host.kill('SIGTERM')
   for(let j=0;j<60&&host.exitCode===null&&!host.signalCode;j++)await pause(100)
   if(host.exitCode===null&&!host.signalCode)host.kill('SIGKILL')
 }
 fixture.close()
 await writeFile(join(run,'dsh.log'),'')
 if(target==='market')added=(await runCLI('--profile',profile,'--dump-config')).includes('# == dsh-phaselens')
 if(added){
   await runCLI('plugin','--profile',profile,'remove','dsh-phaselens')
   const after=await runCLI('--profile',profile,'--dump-config')
   assert(!after.includes('# == dsh-phaselens'),'Removal did not clean up patch')
   if(companionAdded)assert(after.includes('# == dsh-mousehome'))
   console.log('PASS isolated uninstall')
 }
 if(companionAdded){
   await runCLI('plugin','--profile',profile,'remove','dsh-mousehome')
   assert(!(await runCLI('--profile',profile,'--dump-config')).includes('# == dsh-mousehome'))
   console.log('PASS companion retained and removed separately')
 }
}
