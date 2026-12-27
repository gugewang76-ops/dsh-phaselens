// DSH transport error tests with responses local to the isolated browser.
import assert from 'node:assert/strict'
export async function exercise({page,isHost,el,txt,btn,click,seen,nav,label,record,search,hidden,dialog,calls}){
 assert(isHost,'Use scripts/host.mjs failure')
 const timeout=ms=>new Promise(r=>setTimeout(r,ms))
 const fake=(kind,id,ref,seq='ACDEFGHIKLMNPQRSTVWYY')=>({kind,id,at:new Date().toISOString(),state:'ok',seq,tax:9606,rows:[
   {mlo:'stress_granule',source:'fixture',classes:[],role:'component',refs:[ref]}
 ]})
 let mode='mismatch'
 let release
 const route='**/api/phaselens/references-v1'
 const seenIds=[]
 await page.route(route,async request=>{
    const q=JSON.parse(request.request().postData())
    seenIds.push(q.id)
    const {kind,id}=q
    if(mode==='cancel'||mode==='slow'){
      await new Promise(r=>{release=r;setTimeout(r,5000)})
      return request.fulfill({json:fake(kind,id,'123454321')}).catch(()=>{})
    }
    if(mode==='tooMany')return request.fulfill({status:429,json:{ok:false}})
    if(mode==='wrongName')return request.fulfill({json:fake(kind,'P35637','123454321')})
    if(mode==='empty')return request.fulfill({json:{kind,id,state:'empty',rows:[]}})
    if(mode==='offline')return request.abort('failed')
    if(mode==='timeout')return request.fulfill({json:{kind,id,state:'timeout',rows:[]}})
    if(mode==='malformed')return request.fulfill({json:{kind,id,state:'malformed'}})
    return request.fulfill({json:fake(kind,id,'987654321')})
 })
 const toggle=async()=>{
   await click('跨库检索')
   await el('.pl-source-grid').waitFor()
 }
 const card=el('.pl-source-grid article').first()
 const refresh=async()=>click(/^(刷新|查询)$/,card)
 await toggle()
 await refresh();await seen(/数据库的序列或物种与当前记录不一致/)
 await click(/^文献 \d+/)
 assert(!await el('.pl-paper').allTextContents().then(rows=>rows.some(t=>t.includes('987654321'))))
 await toggle()
 mode='timeout';await refresh();await seen(/请求超时/,card)
 await seen(/查看上次成功结果/)
 mode='malformed';await refresh();await seen(/数据格式异常/,card)
 mode='offline';await refresh();await seen(/暂时不可达/,card)
 mode='wrongName';await refresh();await seen(/暂时不可达/,card)
 mode='empty';await refresh();await seen(/本次未命中/,card)
 mode='tooMany';await refresh()
 await seen(/服务限流|暂时不可达/,card)
 mode='cancel';await refresh()
 await btn('取消',card).waitFor()
 await click('取消',card)
 await seen(/已取消/,card)
 release?.()
 mode='slow';release=null;await refresh()
 await btn('取消',card).waitFor()
 await search('P35637','FUS')
 await toggle()
 release?.()
 await timeout(170)
 assert(await btn('查询',card).isVisible())
 assert.equal(await txt(/987654321|123454321/).count(),0)
 await search('Q13283','G3BP1')
 await toggle()
 await seen(/已获取/,card)
 mode='slow';release=null;await refresh();await btn('取消',card).waitFor()
 await click('最近分析');await click('清空会话记录',dialog);await click('确认清空',dialog)
 release?.()
 await seen('G3BP1',el('h1'));await hidden(el('.pl-toast.progress'))
 await toggle()
 await timeout(180)
 assert(await btn('查询',card).isVisible())
 const count=calls.length
 await nav('凝聚体图谱');await click('在线专库')
 await label('在线角色').selectOption('component')
 await label('筛选物种').selectOption('10090')
 await nav('蛋白分析')
 assert.equal(calls.length,count,'navigation/filtering must not trigger upstream queries')
 assert(seenIds.every(x=>x==='Q13283'))
 await page.unroute(route)
 record('PASS mismatched record, malformed, timeout, rate limit, offline, cancel, stale results and session reset',seenIds.length)
}
