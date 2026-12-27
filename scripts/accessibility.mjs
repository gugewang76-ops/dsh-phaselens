import {chromium} from 'playwright-core'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const w=resolve(process.env.W||'build')
await mkdir(resolve(w,'reports'),{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true})
const axe=await readFile(resolve(process.env.LINT_HOME||'.','node_modules/axe-core/axe.min.js'),'utf8')
const page=await browser.newPage({viewport:{width:1280,height:920},locale:'zh-CN'})
const url=pathToFileURL(resolve('build/PhaseLens.html')).href
const all=[]
async function audit(tag){
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 const v=await page.evaluate(async()=>{
   const {violations}=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']})
   return violations.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>[n.target,n.failureSummary,n.html])}))
 })
 all.push({tag,v});console.log(tag,JSON.stringify(v.map(x=>[x.id,x.nodes.length,String(x.nodes[0]?.[0]).slice(-80)])))
}
async function compact(tag,width=320){
 await page.setViewportSize({width,height:780})
 await audit(tag+'-'+width)
 await page.setViewportSize({width:1280,height:920})
}
try{
 await page.goto(url)
 await page.locator('.pl-graph').waitFor({timeout:55000})
 await page.addScriptTag({content:axe})
 const click=async name=>page.getByRole('button',{name,exact:typeof name==='string'}).first().click()
 await audit('protein');await compact('protein')
 await click('切换深色');await audit('dark')
 await click('切换浅色')
 await click('输入序列');await audit('dialog');await compact('dialog');await click('取消')
 await page.locator('.pl-searchfield input').fill('tp53')
 await audit('search');await compact('search');await page.keyboard.press('Escape')
 await page.locator('.pl-metric.purple').click();await audit('reference');await compact('reference');await click('返回图谱')
 const query=page.locator('.pl-searchfield input')
 await query.fill('Q13277');await query.press('Enter')
 await page.locator('.pl-review summary').click()
 await audit('comparison')
 await click('切换深色');await audit('comparison-dark');await click('切换浅色')
 await page.setViewportSize({width:320,height:780})
 await audit('comparison-narrow')
 const tableFits=await page.locator('.pl-window table').evaluate(t=>t.scrollWidth<=t.clientWidth+1&&[...t.querySelectorAll('th,td')].every(c=>c.scrollWidth<=c.clientWidth+1))
 if(!tableFits)throw Error('Comparison exceeds layout')
 await page.setViewportSize({width:1280,height:920})
 await query.fill('Q13283');await query.press('Enter')
 await page.getByRole('heading',{name:'G3BP1',exact:true}).waitFor()
 await click('凝聚体图谱');await click('比较集合');await audit('atlas');await compact('atlas')
 await click('LLPS 角色');await audit('roles');await compact('roles')
 await click('批量比较');await click('载入 16 条示例');await click(/^分析 \d+ 条/)
 await page.getByText('已全部完成',{exact:true}).waitFor({timeout:30000})
 await audit('batch');await compact('batch')
 await click('筛选散点范围');await audit('scatter-bounds');await compact('scatter-bounds');await click('取消')
 await click('轨道对照');await audit('profiles');await compact('profiles')
 await click('数据与方法');await audit('methods');await compact('methods')
 await writeFile(resolve(w,'reports',process.platform+'-axe.json'),JSON.stringify(all,null,2))
 console.log('detected',all.reduce((s,c)=>s+c.v.length,0),'rule/view pairs')
 if(all.some(c=>c.v.length))process.exitCode=1
}finally{await browser.close()}
