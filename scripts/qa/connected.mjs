import assert from 'node:assert/strict'
export async function exercise({page,el,btn,click,txt,label,nav,ready,picture,seen,search,record,target,calls}){
 await nav('蛋白分析')
 await search('Q13283','G3BP1')
 await click('跨库检索')
 const results=[]
 const card=name=>el('.pl-source-grid article').filter({hasText:name}).first()
 const request=async (act,kind)=>{
   const watch=page.waitForResponse(r=>r.url().endsWith('/api/phaselens/references-v1')&&JSON.parse(r.request().postData()).kind===kind,{timeout:32000})
   const t=Date.now()
   await act()
   const resp=await watch
   assert.equal(resp.status(),200)
   const row=await resp.json()
   assert.equal(row.kind,kind)
   assert(['ok','empty','timeout','failed','limited','not_found','mismatch','malformed'].includes(row.state))
   results.push({kind,id:row.id,status:row.state,n:row.rows?.length,ms:Date.now()-t})
   console.log('API',kind,row.state,row.rows?.length||0)
   await ready()
   return row
 }
 async function query(name,kind){
   const element=card(name)
   const r=await request(()=>click(/^(查询|刷新)$/,element),kind)
   if(r.state==='ok'){
     await seen(/已获取/,element)
     await el('.pl-selected-db .pl-net-results').waitFor()
   }
   return r
 }
 const mlo=await query('MLOsMetaDB','mlo')
 if(mlo.state==='ok'){
   assert(mlo.rows.some(r=>r.mlo==='stress_granule'))
   await seen(/物种和全长序列一致/)
   await el('.pl-selected-db').evaluate(e=>e.scrollIntoView({block:'start'}))
   await picture('mlo')
   await click(/^文献 \d+/)
   const refs=await request(()=>click('用本页 PMID 查 Europe PMC'),'papers')
   if(refs.state==='ok')await seen(/PMID \d+ · /,el('.pl-paper').first().locator('..'))
   await click('跨库检索')
 }
 const phase=await query('PhaSePro','phase')
 if(phase.state==='empty')await seen(/未命中不能作为阴性证据/)
 if(target!=='review'){
   const af=await query('AlphaFold DB','af')
   if(af.state==='ok')await seen('pLDDT',el('.pl-graph'))
   const mobi=await query('MobiDB','mobi')
   if(mobi.state==='ok'){await label('筛选注释',el('.pl-selected-db')).waitFor();assert(mobi.rows[0].a>=1)}
   await query('InterPro','interpro')
 }
 await search('P35637','FUS')
 await click('跨库检索')
 const fus=await query('PhaSePro','phase')
 if(fus.state==='ok'){assert(fus.rows[0].phase>0);await seen(/来源区段/,el('.pl-selected-db'));await picture('phase')}
 await search('P04637','TP53')
 await click('跨库检索')
 const dis=await query('DisProt','dis')
 if(dis.state==='ok'){
    await seen(/全长序列一致/)
    assert(dis.rows.length>0)
    const qualified=dis.rows.filter(r=>r.confirmed&&r.term==='IDPO:0000002'&&r.name.toLowerCase()==='disorder')
    if(qualified.length){
      assert((await el('.pl-graph').textContent()).includes('DisProt'))
      const ranges=await el('[data-series="dis"] [data-interval]').evaluateAll(els=>els.map(e=>e.dataset.interval.split(':').map(Number)))
      const union=r=>new Set(r.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)))
      assert.deepEqual(union(qualified.map(v=>[v.a,v.b])),union(ranges))
      assert(ranges.every(([a],i)=>!i||ranges[i-1][1]<a))
      await seen(/重叠范围合并显示/)
      record('DisProt non-overlapping display spans',ranges.length)
    }
    record('DisProt matched disorder',qualified.length)
 }
 await nav('凝聚体图谱')
 await click('在线专库')
 if(target!=='review')await request(()=>click('联网读取完整目录'),'list')
 await label('筛选物种').selectOption('9606')
 await label('在线角色').selectOption('driver')
 await txt('stress_granule',el('.pl-sites')).click()
 await seen('MLOsMetaDB · stress_granule',el('.pl-members'))
 const r=await request(()=>click('联网查成员'),'members')
 assert.equal(calls.at(-1).mlo,'stress_granule')
 if(r.state==='ok'){
   await seen(/个匹配 · 已载入第 1 页/)
   assert(r.rows.length<=25&&r.rows.length>0&&r.mlo==='stress_granule'&&r.role==='driver'&&r.tax===9606)
   await picture('members')
   if(r.total>25&&target==='remote'){
     const next=await request(()=>click('下一页'),'members')
     if(next.state==='ok'){
       assert.equal(next.page,2);assert.notEqual(next.rows[0].id,r.rows[0].id)
       const alt=next.rows.find(x=>x.id==='P22626-2')
       if(alt){
         assert.equal(alt.supported,true)
         const cell=el('.pl-members tr').filter({hasText:'P22626-2'})
         const iso=await request(()=>click('查 UniProt',cell),'uni')
         if(iso.state==='ok'){
           assert.equal(iso.rows[0].n,341)
           await seen('P22626-2',el('.pl-line-title'));await seen('不适用',el('.pl-metric.amber'))
           await click('跨库检索')
           const hit=await query('MLOsMetaDB','mlo')
           if(hit.state==='ok')assert.equal(hit.seq,iso.rows[0].seq)
           record('PASS isoform exact id, separate 341-aa sequence and no inherited PSAP')
         }
       }
     }
   }
 }
 if(target!=='review'){
   await nav('蛋白分析')
   await el('input[role="combobox"]').fill('P00549')
   await seen('联网查 UniProt')
   const q=await request(()=>click('联网查 UniProt'),'uni')
   if(q.state==='ok'){
     await seen('P00549',el('.pl-line-title'))
     await seen(/这是本次从 UniProtKB/)
     await seen('不适用',el('.pl-metric.amber'))
   }
 }
 for(const obj of calls)assert(Object.keys(obj).every(k=>['asset','kind','id','dp','mlo','page','tax','role','ids'].includes(k)))
 record('live UI',JSON.stringify(results))
 if(process.env.PL_STRICT_LIVE==='1')assert(results.every(x=>x.status==='ok'||x.status==='empty'&&x.kind==='phase'&&x.id==='Q13283'))
}
