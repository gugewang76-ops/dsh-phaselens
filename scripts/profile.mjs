import {chromium} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dest=resolve(process.env.W||'build','reports')
await mkdir(dest,{recursive:true})
const exec=process.env.CHROME_BIN||'/usr/bin/google-chrome'
const browser=await chromium.launch({executablePath:exec,headless:true})
try{
 const result=[]
 for(let i=0;i<5;i++){
   const page=await browser.newPage({viewport:{width:1300,height:880},locale:'zh-CN'})
   await page.addInitScript(()=>{
     window.timing={loadStates:[]}
     const worker=window.Worker
     window.Worker=class Wrapped extends worker{
       constructor(...args){
         super(...args)
         window.timing.worker=performance.now()
         this.addEventListener('message',()=>{if(!window.timing.initialized)window.timing.initialized=performance.now()})
       }
     }
     const t0=performance.now()
     new MutationObserver(function(_,obs){
       const node=document.querySelector('.pl-loading')
       if(node&&window.timing.loadStates.at(-1)?.[0]!==node.innerText)window.timing.loadStates.push([node.innerText,Math.round(performance.now()-t0)])
       if(document.querySelector('.pl-graph')){window.timing.graph=performance.now();obs.disconnect()}
     }).observe(document,{childList:true,subtree:true,characterData:true})
   })
   const started=Date.now()
   await page.goto(pathToFileURL(resolve('build/PhaseLens.html')).href,{waitUntil:'domcontentloaded'})
   await page.locator('.pl-graph').waitFor({timeout:60000})
   const graphFound=Date.now()-started
   const t=await page.evaluate(async()=>{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     const p=performance.getEntriesByType('navigation')[0]
     return {dom:Math.round(p.domInteractive),...window.timing,twoFrames:Math.round(performance.now()),paints:performance.getEntriesByType('paint').map(x=>[x.name,Math.round(x.startTime)]),memoryMiB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)}
   })
   const vals={...t,graphFound,wall:Date.now()-started};result.push(vals)
   console.log(i,JSON.stringify(vals))
   await page.close()
 }
 await writeFile(resolve(dest,process.platform+'-load.json'),JSON.stringify(result,null,2))
}finally{await browser.close()}
