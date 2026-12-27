import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
export async function exercise({page,el,click,nav,seen,dialog,hidden,btn,record,isHost,dest,prefix}){
 const cases=[]
 for(let i=0;i<5;i++){
    await click('最近分析');await click('清空会话记录',dialog);await click('确认清空',dialog)
    await seen('G3BP1',el('h1'));await hidden(el('.pl-toast.progress'))
    const single=await page.evaluate(async()=>{
      const start=performance.now()
      const b=Array.from(document.querySelectorAll('.pl-examples button')).find(x=>x.textContent.trim()==='FUS')
      const finish=new Promise(resolve=>{
        const ob=new MutationObserver(()=>{
         if(document.querySelector('.pl h1')?.textContent==='FUS'&&document.querySelector('.pl-graph')){
           ob.disconnect();requestAnimationFrame(()=>resolve(performance.now()-start))
         }
        })
        ob.observe(document.querySelector('.pl'),{childList:true,subtree:true})
      })
      b.click()
      return finish
    })
    assert.equal(await el('.pl-metric.purple strong').innerText(),'0.930')
    await click('最近分析');await click('清空会话记录',dialog);await click('确认清空',dialog)
    await seen('G3BP1',el('h1'));await hidden(el('.pl-toast.progress'))
    await nav('批量比较')
    await click('载入 16 条示例')
    await btn('分析 15 条').waitFor()
    const group=await page.evaluate(async()=>{
      const start=performance.now()
      const finish=new Promise(resolve=>{
        const ob=new MutationObserver(()=>{
          if(document.querySelector('.pl-batch-status strong')?.textContent.includes('16 / 16')){
            ob.disconnect();requestAnimationFrame(()=>resolve(performance.now()-start))
          }
        })
        ob.observe(document.querySelector('.pl-batch-status'),{childList:true,subtree:true,characterData:true})
      })
      document.querySelector('.pl-batch-status .primary').click()
      return finish
    })
    await btn('已全部完成').waitFor()
    await nav('蛋白分析')
    cases.push({fusMs:+single.toFixed(2),batch15Ms:+group.toFixed(2)})
 }
 const median=k=>cases.map(x=>x[k]).sort((a,b)=>a-b)[2]
 const medians={fus:median('fusMs'),batch15:median('batch15Ms')}
 const result={cases,medians,environment:await page.evaluate(()=>navigator.userAgent),isHost}
 await writeFile(join(dest,'reports',prefix+'-timings.json'),JSON.stringify(result,null,2))
 record('PASS timings · cached assets, click to requestAnimationFrame for FUS and 15/16 new records',JSON.stringify(result))
}
