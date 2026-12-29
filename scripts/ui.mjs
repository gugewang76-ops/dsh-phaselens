import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
const run=process.env.RUN_DIR,isHost=!!run
const dest=resolve(process.env.W||'build')
const target=process.argv[2]||'full'
if(!['coexist','upgrade','census','resources','market','full','visual','fallback','mobile','smoke','stress','host','remote','review','benchmark','quick','failure','parity'].includes(target))throw Error('Invalid UI suite')
const prefix=process.env.PL_LABEL||(isHost?'host':'file')+'-'+target
const origin=isHost?(await readFile(join(run,'dsh.log'),'utf8')).match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[a-zA-Z0-9._~%+-]+/)[0]:pathToFileURL(resolve('build/PhaseLab.html')).href
const sanitize=v=>String(v).replace(/token=[^\s&#]+/gi,'token=[redacted]').replace(/file:\/\/\/[^:\s]+/gi,'local')
const external=[],calls=[],failures=[],workers=[],warnings=[],logs=[]
const record=(...args)=>{logs.push(args);console.log(...args)}
for(const dir of ['shots','reports','transfer'])await mkdir(join(dest,dir),{recursive:true})
if(isHost){
  assert.equal((await fetch(new URL('/',origin))).status,401)
  assert.equal((await fetch(new URL('/api/phaselens/catalog-v1',origin),{method:'POST',headers:{'Content-Type':'application/json'},body:'{"asset":"catalog"}'})).status,401)
}
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--disable-dev-shm-usage']})
const startWidth=target==='mobile'?390:isHost?1600:1360
const page=await browser.newPage({viewport:{width:startWidth,height:target==='mobile'?844:966},deviceScaleFactor:1,locale:'zh-CN',acceptDownloads:true})
page.setDefaultTimeout(8000)
page.on('pageerror',err=>{const m=sanitize(err.stack||err.message).slice(0,600);failures.push(m);console.error('page error',m)})
page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning'){const s=sanitize(msg.text()).slice(0,220);warnings.push(s);if(warnings.length<=5)console.log('console',s)}})
page.on('worker',w=>{if(w.url().startsWith('blob:'))workers.push(Date.now())})
page.on('request',r=>{
  if(!/^https?:/.test(r.url()))return
  const u=new URL(r.url())
  if(!isHost||u.origin!==new URL(origin).origin)external.push(u.host)
  else if(u.pathname.includes('/api/phaselens/')){
    const body=r.postData()||''
    assert(!body.includes('Private-test')&&!body.includes('ACDEFGHIKLMNPQ'))
    calls.push(JSON.parse(body))
  }
})
const root=page.locator('.pl')
const el=selector=>root.locator(selector)
const btn=(name,parent=root)=>parent.getByRole('button',{name,exact:typeof name==='string'}).first()
const click=(name,parent)=>btn(name,parent).click()
const label=(key,parent=root)=>parent.getByLabel(key,{exact:typeof key==='string'}).first()
const txt=(t,parent=root)=>parent.getByText(t,{exact:typeof t==='string'}).first()
const nav=name=>click(name,el('nav'))
const ready=async()=>{await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
const seen=async(t,parent=root)=>{await txt(t,parent).waitFor({state:'visible'})}
const hidden=locator=>locator.waitFor({state:'hidden'})
const box=async loc=>{const v=await loc.boundingBox();assert(v,'Expected visible element');return v}
const frame=async(w,h=938)=>{await page.setViewportSize({width:w,height:h});await ready()}
const picture=async(name,{move=true}={})=>{
 if(move)await page.mouse.move(2,2)
 await ready()
 await page.screenshot({path:join(dest,'shots',prefix+'-'+name+'.png'),animations:'disabled'})
}
const save=async(action,{binary=false,match,copy}={})=>{
  const [d]=await Promise.all([page.waitForEvent('download',{timeout:12000}),action()])
  const f=d.suggestedFilename()
  assert(f.startsWith('PhaseLab-'),f)
  if(match)assert.match(f,match)
  if(copy)await d.saveAs(join(dest,'shots',prefix+'-'+copy))
  const bytes=await readFile(await d.path())
  assert(bytes.length>8)
  return binary?bytes:bytes.toString('utf8')
}
const dialog=el('[role="dialog"]')
const mainTop=async()=>{await el('.pl-main').evaluate(e=>e.scrollTo(0,0));await ready()}
const search=async(text,expected)=>{
 const input=el('input[role="combobox"]')
 await input.fill(text)
 await el('button[role="option"]').first().waitFor()
 await input.press('Enter')
 await seen(expected,el('.pl-line-title'))
 await hidden(el('.pl-toast.progress'))
}
const exportData=async(title,opts={})=>{
 await click('导出结果')
 await click(title,dialog)
 const result=await save(()=>click('下载文件',dialog),opts)
 await hidden(dialog)
 return result
}
const env={page,root,btn,click,el,label,txt,nav,seen,ready,hidden,box,frame,picture,save,dialog,mainTop,search,exportData,record,external,calls,failures,workers,warnings,isHost,dest,prefix,target,run}
async function onboard(){
 const next=btn(/^(继续|Continue)$/,page)
 if(await next.waitFor({timeout:30000}).then(()=>true,()=>false))await next.click()
 await page.getByText(/^(开始使用|Get started)$/).first().waitFor({timeout:8500}).catch(()=>{})
 await page.keyboard.press('Escape')
 const ready=page.getByText(/^(默认工作区|Default workspace)$/).first()
 if(process.env.PL_NO_GIT==='1'){
   assert.equal(target,'smoke')
   record('Isolated Windows host without Git on PATH, opening the installed sidebar without setting up a workspace')
 }else if(!await ready.isVisible()){
   await btn(/^(添加工作区|Add workspace)$/,page).click()
   const open=btn(/^(打开|Open)$/,page)
   await open.or(ready).first().waitFor()
   if(await next.isVisible())await next.click()
   if(await open.isVisible())await open.click({timeout:25000})
 }
 if(target==='market')await (await import('./qa/discovery.mjs')).discover(env)
 if(target==='resources'){
   env.probe=await (await import('./qa/resources.mjs')).createProbe()
   await env.probe.begin()
   await page.waitForTimeout(1600)
   await env.probe.end('baseline')
   await env.probe.begin()
 }
 await page.getByText(/^(相分离实验室|PhaseLab)$/).first().click()
}
try{
 if(target==='census')await page.addInitScript((await import('./qa/census.mjs')).observe)
 if(target==='parity')await page.addInitScript((await import('./qa/parity.mjs')).observe)
 if(target==='fallback')await page.addInitScript(()=>{
   window.Worker=class Denied{constructor(){throw new DOMException('Worker unavailable')}}
   window.WebAssembly=undefined
 })
 const t0=Date.now()
 await page.goto(origin,{waitUntil:'domcontentloaded'})
 if(isHost)await onboard()
 const time=Date.now()
 await el('.pl-graph').waitFor({timeout:55000})
 const graphReady=Date.now()
 await ready()
 const afterFrames=Date.now()
 assert.equal(await el('h1').innerText(),'G3BP1')
 assert.equal(await el('.pl-metric.blue strong').innerText(),'55.4%')
 assert.equal(await el('.pl-metric.purple strong').innerText(),'0.900')
 assert.match(await el('.pl-metric.amber strong').innerText(),/^25/)
 const rendered=Date.now(),dims=await box(root)
 record('PASS',prefix,'initial',Math.round(dims.width)+'x'+Math.round(dims.height),'startup ms',rendered-t0,'to graph after DOM/open',graphReady-time,'two frames',afterFrames-graphReady,'worker events',workers.length)
 assert(!failures.length)
 if(target==='fallback')assert.equal(workers.length,0)
 if(!isHost&&target!=='fallback')assert(workers.length)
 if(isHost){assert(calls.length>0);assert.equal(calls.filter(c=>c.kind).length,0)}
 if(!isHost)assert.equal(external.length,0)
 if(!['benchmark','quick'].includes(target))await picture('start')
 const exercise=async file=>(await import('./qa/'+file+'.mjs')).exercise(env)
 if(['full','visual','mobile','smoke','fallback','host','quick'].includes(target))await exercise('explore')
 if(['full','host'].includes(target)){await exercise('detail');await exercise('batch')}
 if(['mobile','full'].includes(target))await exercise('responsive')
 if(['coexist','census','stress','benchmark','failure','parity'].includes(target))await exercise(target)
 if(['host','remote','review'].includes(target))await exercise('connected')
 if(target==='upgrade'){
    assert.equal(await page.locator('.pl .pl-wordmark>span').first().innerText(),'相分离实验室')
    assert.equal(await page.locator('.pl .pl-english').innerText(),'PhaseLab')
    assert.equal(await page.locator('.pl h1').innerText(),'G3BP1')
    assert.equal(await el('.pl-metric.purple strong').innerText(),'0.900')
    await click('使用帮助')
    await seen('蛋白质无序区与生物分子相分离分析平台',dialog)
    await page.keyboard.press('Escape')
    await hidden(dialog)
    await nav('数据与方法')
    await seen('PhaseLab 0.2.0')
    await picture('version')
    await nav('蛋白分析')
    await search('P50481','Lhx3')
    assert.equal(await el('.pl-metric.blue strong').innerText(),'50.8%')
    await search('Q13277','STX3')
    await el('.pl-review summary').click()
    await seen('1–20',el('.pl-review'))
    record('PASS upgrade to 0.2.0, Lhx3, STX3')
 }
 if(target==='market')await exercise('discovery')
 if(target==='resources')await exercise('resources')
 if(target==='host'||target==='review')await exercise('discuss')
 if(failures.length)throw Error('Unexpected exceptions '+failures.length)
 if(!isHost)assert.equal(external.length,0)
 record('PASS finished',prefix,'errors',failures.length,'warnings',warnings.length,'transport calls',calls.length,'external domains',new Set(external).size)
}catch(err){
 const body=await page.locator('body').innerText().catch(()=>'unavailable')
 console.error('FAIL',prefix,sanitize(err?.stack||err).slice(0,1150),'\n',sanitize(body).slice(0,180),'\n',sanitize(body).slice(-490))
 await picture('failure').catch(()=>{})
 process.exitCode=1
}finally{
 env.probe?.close()
 const report={prefix,target,logs,workerEvents:workers.length,external:[...new Set(external)],requests:calls.length,warnings:warnings.slice(0,15),failures,ok:!process.exitCode}
 await writeFile(join(dest,'reports',prefix+'.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
