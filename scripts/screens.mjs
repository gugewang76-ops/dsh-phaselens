// Storefront gallery. Use the same local reader and prediction code as the sidebar.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const shots=JSON.parse(await readFile('screenshots.json','utf8'))
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:980},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'reduce'})
 page.setDefaultTimeout(12000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')})
 await mkdir('screenshots',{recursive:true})
 const b=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'}).first()
 const click=(name,root)=>b(name,root).click()
 const el=s=>page.locator(s)
 const capture=async(n,height=980,width=1440)=>{
    const path=shots[n-1]
    assert(/^screenshots\/\d\d-[a-z]+\.png$/.test(path))
    await page.setViewportSize({width,height})
    await page.mouse.move(1,1)
    await el('.pl-toast').first().waitFor({state:'hidden'})
    await page.evaluate(async()=>{
      await document.fonts.ready
      const main=document.querySelector('.pl-main')
      main.scrollTo({top:0,behavior:'instant'})
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    })
    const image=await page.screenshot({path,animations:'disabled'})
    console.log(path,image.length)
 }
 await page.goto(pathToFileURL(resolve('build/PhaseLens.html')).href)
 await el('.pl-graph').waitFor({timeout:55000})
 assert.equal(await el('h1').innerText(),'G3BP1')
 await capture(1,952)
 await el('.pl-regions>button').first().click()
 await page.getByText('选区解读',{exact:true}).waitFor()
 await capture(2,1030)
 await el('.pl-metric.purple').click()
 await capture(6,922,1300)
 await click('返回图谱')
 await click('凝聚体图谱')
 await click('比较集合')
 await b(/^交集 /).waitFor()
 await capture(3)
 await click('LLPS 角色')
 await el('.pl-sites button').filter({hasText:'驱动蛋白'}).first().click()
 await capture(7)
 await click('批量比较')
 await click('载入 16 条示例')
 await click(/^分析 \d+ 条/)
 await b('已全部完成').waitFor({timeout:42000})
 await el('.pl-scatter-plot').waitFor()
 await capture(4,1035)
 await click('轨道对照')
 await el('.pl-compare-plot').waitFor()
 await capture(5,1040)
 await click('蛋白分析',el('nav'))
 await click('FUS',el('.pl-examples'))
 await el('h1').getByText('FUS',{exact:true}).or(el('h1').filter({hasText:'FUS'})).first().waitFor()
 await click('轨道')
 await page.getByLabel(/叠加 V2/).check()
 await page.getByLabel('低复杂度区域').check()
 await click('轨道')
 await click('切换深色')
 await capture(8,992)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
