import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const file=pathToFileURL(resolve('build/PhaseLens.html')).href,w=process.env.W||'.work'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true})
const page=await browser.newPage({viewport:{width:1360,height:938}})
page.on('pageerror',e=>console.log('error',e.message.slice(0,500),e.stack?.slice(0,490)))
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,210))})
page.on('worker',w=>console.log('worker live'))
try{
 const t=Date.now()
 await page.goto(file)
 await page.locator('.pl-graph').waitFor({timeout:12000}).catch(()=>{})
 console.log('boot',Date.now()-t,'ms', (await page.locator('body').innerText()).slice(0,280))
 for(const s of process.argv.slice(2)){
   const [key,width,height,theme]=s.split(':')
   await page.setViewportSize({width:Number(width)||1360,height:Number(height)||938})
   if(theme&&(await page.locator('.pl').getAttribute('data-theme'))!==theme)await page.locator('.pl-bar-actions button').nth(1).click()
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   await page.screenshot({path:w+'/shots/'+key+'.png',animations:'disabled'})
 }
}finally{await browser.close()}
