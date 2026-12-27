// Disposable DSH profile only. Neither read nor mutate the user's DSH profile.
import {spawn} from 'node:child_process'
import {mkdir,writeFile,stat,mkdtemp} from 'node:fs/promises'
import {join,resolve} from 'node:path'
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
const ver='0.1.0',file='dsh-phaselens-'+ver+'.tgz'
const target=process.argv[2]||'smoke'
const src=process.argv[3]||resolve('build',file)
const publicFile='https://github.com/gugewang76-ops/dsh-phaselens/releases/download/v'+ver+'/'+file
assert(src===publicFile||(/\.tgz$/.test(src)&&(await stat(src)).isFile()))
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
let host,added=false
const fixture=await serveFixture(run)
env.DEEPSEEK_BASE_URL=fixture.url
env.DEEPSEEK_API_KEY='fixture-only-local'
let log=''
try{
 const version=(await runCLI('--version')).trim()
 console.log('Isolated DSH',version,process.platform,'node',process.version,run.split(/[\\/]/).at(-1))
 const empty=await runCLI('--profile',profile,'--from-default-profile','web','--dump-config')
 assert(!empty.includes('# == dsh-phaselens'))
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
 const active=await runCLI('--profile',profile,'--dump-config')
 assert(active.includes('# == dsh-phaselens'),'Plugin patch missing')
 console.log('PASS installed',src===publicFile?'release URL':'tgz',Date.now()-started,'ms including config')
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
 const child=spawn(process.execPath,['scripts/ui.mjs',target],{windowsHide:true,env:{...orig,W,RUN_DIR:run,PL_LABEL:orig.PL_LABEL||process.platform+'-'+version.replaceAll(/[^a-zA-Z.0-9-]/g,'')+'-'+target},stdio:'inherit'})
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
 if(added){
   await runCLI('plugin','--profile',profile,'remove','dsh-phaselens')
   const after=await runCLI('--profile',profile,'--dump-config')
   assert(!after.includes('# == dsh-phaselens'),'Removal did not clean up patch')
   console.log('PASS isolated uninstall')
 }
}
