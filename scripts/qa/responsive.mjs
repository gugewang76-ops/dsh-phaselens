import assert from 'node:assert/strict'
export async function exercise({page,root,el,click,nav,seen,ready,frame,picture,record,target,label,search,dialog}){
 const issues=[]
 async function check(tag){
   await ready()
   const found=await root.evaluate((app)=>{
      const out=[],r=app.getBoundingClientRect()
      const sel=['.pl-main','.pl-inner','.pl-plot','.pl-toolbar','.pl-bar','.pl-main-id','.pl-member-table','.pl-workbench','.pl-id-actions','.pl-modal','.pl-menu','.pl-graph','.pl-ev-pane','.pl-filter-line','.pl-resource-directory','.pl-ev-tabs','.pl-role-summary','.pl-plot-tools','.pl-plot-foot','.pl-page-header','.pl-members','.pl-sites','.pl-dist','.pl-scatter','.pl-reference','.pl-modal-foot','.pl-export-choices','.pl-tablebox','.pl-metrics','.pl-legend','.pl-metric','.pl-modal-body','.pl-card'].join(',')
      for(const item of app.querySelectorAll(sel)){
        if(item.matches('table'))continue
        const a=item.getBoundingClientRect(),k=item.getAttribute('class')
        if(a.width===0)continue
        if(a.left<r.left-3||a.right>r.right+3)out.push([k,'bounds',Math.round(a.left-r.left),Math.round(a.right-r.right)])
        if(!item.matches('.pl-tablebox,.pl-sites,.pl-ev-tabs')&&item.scrollWidth>item.clientWidth+3)out.push([k,'scroll',item.scrollWidth-item.clientWidth])
      }
      return out
   })
   if(found.length)issues.push([tag,...found])
 }
 await nav('蛋白分析')
 await search('Q13283','G3BP1')
 for(const w of [1440,1100,1024,940,820,768,720,640,556,480,414,390,360,320]){
   await frame(w,820)
   await check('protein-'+w)
   await click('轨道');await check('track-menu-'+w)
   if(w===320||w===820)await picture('menu-'+w)
   await click('轨道')
 }
 await frame(360,746)
 await el('.pl-metric.purple').click();await check('reference-360')
 await click('返回图谱',dialog)
 await click('输入序列');await check('input-360')
 await click('取消',dialog)
 await click('导出结果');await check('export-360');await click('取消',dialog)
 for(const name of ['凝聚体图谱','数据与方法','批量比较']){
   await nav(name)
   if(name==='凝聚体图谱')await click('比较集合')
   if(name==='批量比较'){await click('载入 16 条示例');await click(/^分析 \d+ 条/);await seen('已全部完成')}
   for(const w of [1190,940,810,700,560,414,390,360,320]){
     await frame(w,844)
     await check(name+'-'+w)
     if(name==='批量比较'){if(w===320||w===810){await click('筛选散点范围');await check('scatter-bounds-'+w);await click('取消',dialog)}await click('轨道对照');await check('profiles-'+w);await click('散点图')}
   }
 }
 record('layout deviations',issues.length,JSON.stringify(issues).slice(0,800))
 assert.equal(issues.length,0)
 await frame(1360)
 await nav('蛋白分析')
 record('PASS responsive layouts at 14 protein widths, 9 per other page, five dialogs')
}
