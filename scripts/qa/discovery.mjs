// User-invoked network test, always in a temporary DSH profile.
// Confirm both the trusted project and immutable release commit before installation.
import assert from 'node:assert/strict'
import pinned from '../../index.json' with {type:'json'}
const index='https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json'
const repo='https://github.com/gugewang76-ops/dsh-phaselens'
// The local copy on main is pinned after the release commit is created.
const expected=pinned.plugins.find(p=>p.name==='dsh-phaselens')?.versions.find(v=>v.version==='0.2.0')
assert(expected?.source?.type==='git'&&expected.source.url===repo)
const commit=expected.source.commit
assert.match(commit,/^[a-f0-9]{40}$/)
const terms=['相分离实验室','PhaseLab','LLPS','PSAP','metapredict','catGRANULE','无膜细胞器','IDR','相分离','蛋白质','固有无序区']

export async function discover({page,record,picture,isHost}){
 assert(isHost,'Run with scripts/host.mjs market')
 await page.getByText(/^(插件|Plugins)$/).first().click()
 const title=page.getByText('自定义插件索引',{exact:true}).first()
 await title.waitFor({timeout:18000})
 const setting=title.locator('xpath=ancestor::*[.//*[@role="switch"]][1]').getByRole('switch')
 if(await setting.count()===1){
   if(await setting.getAttribute('aria-checked')!=='true')await setting.click()
 }else{
   await title.click()
   await page.waitForTimeout(600)
   await picture('custom-index')
   const enable=page.getByText('启用插件',{exact:true}).first()
   await enable.click()
 }
 const discover=page.getByRole('tab',{name:'发现',exact:true})
 await discover.waitFor({timeout:20000})
 await discover.click()
 await page.getByText('添加索引源',{exact:true}).first().click()
 const modal=page.getByRole('dialog',{name:'索引源'})
 await modal.getByRole('textbox',{name:'源地址'}).fill(index)
 await picture('index')
 await modal.getByRole('button',{name:'添加',exact:true}).click()
 const install=page.getByRole('button',{name:'安装 相分离实验室 · PhaseLab',exact:true})
 await install.waitFor({state:'visible',timeout:36000})
 await modal.getByRole('button',{name:'关闭',exact:true}).click()
 const search=page.getByRole('searchbox',{name:'搜索插件'})
 for(const q of terms){
   await search.fill('zzzcatalog-no-hit-2468101214')
   await install.waitFor({state:'hidden'})
   await search.fill(q)
   await install.waitFor({state:'visible'})
   if(q==='LLPS'||q==='相分离实验室')await picture(q==='LLPS'?'find-llps':'find-zh')
 }
 record('PASS real discovery queries',terms)
 await search.fill('相分离实验室')
 await install.click()
 const confirm=page.getByRole('dialog',{name:/安装「相分离实验室/})
 await confirm.waitFor()
 assert.deepEqual(await confirm.locator('code').allTextContents(),[repo,commit])
 assert((await confirm.innerText()).includes(expected.version))
 await picture('confirmation')
 const start=Date.now()
 await confirm.getByRole('button',{name:'安装',exact:true}).click()
 const enable=page.getByRole('button',{name:'立即启用',exact:true})
 await enable.waitFor({timeout:240000})
 await picture('installed')
 await enable.click()
 await page.getByText(/^(相分离实验室|PhaseLab)$/).first().waitFor({timeout:28000})
 record('PASS enabled from fixed Git revision',commit,'install and enable ms',Date.now()-start)
}

export async function exercise({page,el,record,search,picture,nav,seen}){
 await nav('数据与方法')
 await seen('PhaseLab '+expected.version)
 await nav('蛋白分析')
 await search('P50481','Lhx3')
 assert.equal(await el('.pl-metric.blue strong').innerText(),'50.8%')
 await search('Q13277','STX3')
 await el('.pl-review summary').waitFor()
 await search('P35637','FUS')
 assert.equal(await el('.pl-metric.purple strong').innerText(),'0.930')
 await picture('fus')
 await page.reload({waitUntil:'domcontentloaded'})
 const logo=page.getByText(/^(相分离实验室|PhaseLab)$/).first()
 await logo.waitFor({timeout:25000})
 await logo.click()
 await el('.pl-graph').waitFor({timeout:40000})
 assert.equal(await el('h1').innerText(),'G3BP1')
 record('PASS market installation, '+expected.version+', Lhx3, STX3, FUS, reload and G3BP1')
}
