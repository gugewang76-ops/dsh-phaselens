import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {name as id,apply} from '../index.js'
import {name,en,zh,subtitle,english,version,release} from '../src/brand.js'
import {filePrefix} from '../src/panel/reports.js'

const text=p=>readFile(new URL('../'+p,import.meta.url),'utf8')
const json=async p=>JSON.parse(await text(p))

test('PhaseLab display metadata and standalone export identity agree',async()=>{
  const pkg=await json('package.json')
  assert.equal(name,'相分离实验室 · PhaseLab')
  assert.equal(subtitle,'蛋白质无序区与生物分子相分离分析平台')
  assert.equal(release,'PhaseLab '+pkg.version)
  assert.equal(pkg.version,version)
  assert.equal(pkg.name,'dsh-phaselens')
  assert(pkg.description.includes(name)&&pkg.description.includes(subtitle))
  assert.equal((await json('package-lock.json')).packages[''].version,version)
  for(const [language,title,description] of [['zh',zh,subtitle],['en',en,english]]){
    const {meta}=await json('locale/'+language+'.json')
    assert.equal(meta.title,title)
    assert(meta.description.includes(description))
    assert(pkg.keywords.includes(title))
  }
  assert((await text('assets/icon.svg')).includes('aria-label="'+name+'"'))
  assert.equal(filePrefix({id:'Q13283'}),'PhaseLab-Q13283')
  assert.equal(filePrefix({source:'input',gene:'My protein'}),'PhaseLab-My-protein')
})

test('Upgrades reuse the installed DSH patch, skill and four callable tool identifiers',async()=>{
  assert.equal(id,'phaselens')
  assert.equal((await text('cordis.patch.yml')).replaceAll('\r','').trim(),'- insert:\n    - id: phaselens\n      name: dsh-phaselens')
  const providers=[],tools=[]
  apply({
    skills:{registerProvider:factory=>providers.push(factory())},
    tools:{register:spec=>tools.push(spec)}
  })
  assert.equal(providers.length,1)
  assert.equal(providers[0].name,'dsh-phaselens')
  const {candidates}=await providers[0].list()
  assert.deepEqual(candidates.map(x=>x.name),['phaselens'])
  const skill=await providers[0].get(candidates[0])
  assert(skill.description.includes(zh)&&skill.description.includes(en))
  assert(skill.content.includes(zh))
  assert.deepEqual(tools.map(x=>x.name).sort(),['phaselens_analyze','phaselens_atlas','phaselens_evidence','phaselens_lookup'])
  for(const t of tools)assert(t.description.includes(name))
})

test('Active public text and compiled modules use the current names',async()=>{
  const previousLabels=['凝聚'+'镜','Phase'+'Lens','PHASE'+'LENS']
  for(const f of ['README.md','METHODS.md','PRIVACY.md','LICENSE.md','NOTICES.md','SOURCES.md','docs/WINDOWS.md','docs/设计与验收.md','docs/QA.md','docs/RELEASE-QA.md','package.json','index.js','assets/icon.svg','locale/zh.json','locale/en.json','skills/phaselens/SKILL.md','lib/client.js','lib/server.js']){
    const content=await text(f)
    for(const legacy of previousLabels)assert(!content.includes(legacy),f)
    if(f==='README.md')assert(content.includes(subtitle)&&content.includes(name))
  }
})
