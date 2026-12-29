import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
export async function exercise({page,root,click,nav,seen,search,dialog,record,run,hidden,picture}){
 await nav('蛋白分析')
 await search('Q13283','G3BP1')
 await click('导出结果')
 await click(/在 DSH 中讨论/,dialog)
 await click('打开草稿',dialog)
 await hidden(root)
 const draft=page.getByText(/请用相分离实验室的本地工具分析 Q13283/).first()
 await draft.waitFor();await page.getByText(/预测、实验记录与推断的局限/).first().waitFor()
 await draft.click()
 await page.keyboard.press('Enter')
 await page.getByText(/相分离实验室四项本地联调完成/).first().waitFor({timeout:42000})
 const r=JSON.parse(await readFile(join(run,'mock-report.json'),'utf8'))
 record('DSH fixture',r)
 assert.equal(r.tools.length,4)
 assert.deepEqual(r.validated,['lookup','analyze','evidence','atlas'])
 assert(r.skill)
 await picture('chat')
 await page.getByText(/^(相分离实验室|PhaseLab)$/).first().click()
 await seen('G3BP1')
 record('PASS real DSH sidebar, draft, skill, four tool round trips with local mock and panel re-entry')
}
