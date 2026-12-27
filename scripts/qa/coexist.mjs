import assert from 'node:assert/strict'

// User-supplied, digest-checked MouseHome 0.2.0. No downloads or external queries.
export async function exercise({isHost,nav,seen,search,click,el,frame,page,hidden,root,picture,record,external}){
 assert(isHost)
 await nav('数据与方法')
 await seen('PhaseLens 0.1.1')
 await nav('蛋白分析')
 await search('P35637','FUS')
 await click('切换深色')
 assert.equal(await el('.pl-metric.purple strong').innerText(),'0.930')
 const switcher=async(w,h)=>{
  await frame(w,h)
  await page.getByText('实验小鼠之家',{exact:true}).first().click()
  await hidden(root)
  await page.getByText(/品系/).first().waitFor({timeout:15000})
  await picture('mouse-'+w)
  const b=await page.locator('body').innerText()
  assert(b.includes('品系'))
  await page.getByText(/^(凝聚镜|PhaseLens · 凝聚镜)$/).first().click()
  await el('.pl-graph').waitFor()
  await hidden(el('.pl-toast.progress'))
  await picture('back-'+w)
  assert.equal(await el('h1').innerText(),'FUS')
  assert.equal(await el('.pl-metric.purple strong').innerText(),'0.930')
  assert.equal(await root.getAttribute('data-theme'),'dark')
  assert(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  record('PASS switch to companion and back, FUS, 0.930, dark theme, no horizontal overflow',w,h)
 }
 await switcher(1600,966)
 await switcher(1160,784)
 assert.equal(external.length,0)
}
