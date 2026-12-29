import {chromium} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {zh,en,subtitle,name,release} from '../src/brand.js'
const dest=resolve(process.env.W||'.work')
const target=process.env.PL_LABEL||process.platform+'-brand'
for(const dir of ['shots','reports'])await mkdir(join(dest,dir),{recursive:true})
const result={version:release,states:0,widths:[],deviations:[],outbound:[],errors:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'})
const page=await browser.newPage({viewport:{width:1390,height:900},locale:'zh-CN'})
const shot=async suffix=>page.screenshot({path:join(dest,'shots',target+'-'+suffix+'.png'),animations:'disabled'})
const btn=label=>page.getByRole('button',{name:label,exact:true}).first()
page.on('pageerror',err=>result.errors.push(String(err).slice(0,160)))
page.on('request',r=>{if(/^https?:/.test(r.url()))result.outbound.push(new URL(r.url()).host)})
try{
  await page.goto(pathToFileURL(resolve('build/PhaseLab.html')).href)
  await page.locator('.pl-graph').waitFor()
  assert.equal(await page.title(),name)
  assert.equal(await page.locator('meta[name=description]').getAttribute('content'),subtitle)
  assert.match(await page.locator('link[rel=icon]').getAttribute('href'),/^data:image\/svg\+xml/)
  const brand=page.locator('.pl-brand')
  assert.equal(await brand.locator('.pl-wordmark>span').first().innerText(),zh)
  assert.equal(await brand.locator('[lang=en]').innerText(),en)
  assert.equal(await brand.locator('small').innerText(),subtitle)
  await brand.locator('img').evaluate(img=>img.decode())
  const widths=[320,328,344,360,366,375,390,400,401,455,456,490,599,600,601,702,779,780,781,782,790,811,840,900,919,920,921,922,940,1000,1080,1119,1120,1121,1122,1160,1280,1366,1440,1600]
  result.widths=widths
  const check=async(theme,w)=>{
   await page.setViewportSize({width:w,height:w<=400?768:912})
   const fail=await page.locator('.pl-bar').evaluate((e,w)=>{
    const check=['.pl-brand','.pl-wordmark','.pl-english','.pl-brand img','.pl-bar-actions','nav','nav button','.pl-bar-actions button']
    const bad=[]
    if(e.scrollWidth>e.clientWidth+1)bad.push('header')
    for(const x of e.querySelectorAll(check.join(','))){
     const r=x.getBoundingClientRect()
     if(!r.height||!r.width||r.x<-.5||r.right>w+1||x.scrollWidth>x.clientWidth+2)bad.push(x.className+' '+r.x.toFixed(1)+'–'+r.right.toFixed(1))
    }
    const rects=Array.from(e.children,x=>x.getBoundingClientRect())
    for(let i=0;i<rects.length;i++)for(let j=0;j<i;j++){
      const a=rects[i],b=rects[j]
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+.5&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.5)bad.push('overlap')
    }
    if((e.querySelector('small').getBoundingClientRect().height>0)!==(w>1120))bad.push('subtitle')
    return bad
   },w)
   result.states++
   if(fail.length){result.deviations.push([theme,w,fail]);if(result.deviations.length<4)await shot(theme+w+'-bounds')}
   if([320,781,1121,1440].includes(w))await shot(theme+w)
   if(w<490||[781,1121,1440].includes(w)){
    await btn('使用帮助').click()
    const m=page.getByRole('dialog')
    await m.getByText(subtitle,{exact:true}).waitFor()
    assert((await m.innerText()).includes(name))
    assert(await m.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    const oneRow=await m.locator('.pl-modal-top').evaluate(e=>{
      const h=e.querySelector('h2').getBoundingClientRect()
      const c=e.querySelector('button').getBoundingClientRect()
      return h.right<c.left&&h.height<31&&Math.abs(h.top+h.height/2-c.top-c.height/2)<2
    })
    if(!oneRow){result.deviations.push([theme,w,'help top']);await shot(theme+w+'-wrap')}
    if(w===320||w===1440)await shot(theme+w+'-help')
    await page.keyboard.press('Escape')
    await m.waitFor({state:'hidden'})
   }
  }
  for(const theme of ['light','dark']){
    if(theme==='dark')await btn('切换深色').click()
    for(const w of widths)await check(theme,w)
    await btn('数据与方法').click()
    await page.getByText(release,{exact:true}).waitFor()
    await brand.focus()
    await page.keyboard.press('Enter')
    await page.locator('.pl-graph').waitFor()
  }
  assert.deepEqual(result.deviations,[])
  assert.deepEqual(result.outbound,[])
  assert.deepEqual(result.errors,[])
  result.ok=true
  console.log('PASS',release,result.states,'header states in Edge/Chromium, help, identity, version, keyboard return')
}catch(e){await shot('failure').catch(()=>{});throw e}
finally{await writeFile(join(dest,'reports',target+'.json'),JSON.stringify(result,null,2)+'\n');await browser.close()}
