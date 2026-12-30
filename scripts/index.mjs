// The index must point at a released commit, so it is generated after that commit.
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const pkg=JSON.parse(await readFile('package.json','utf8'))
const repo='https://github.com/gugewang76-ops/dsh-phaselens'
const url='https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/main/index.json'
const commit=process.argv[2],publishTimestamp=Number(process.argv[3])
assert(/^[0-9a-f]{40}$/.test(commit),'A full release commit is required')
assert(Number.isSafeInteger(publishTimestamp)&&publishTimestamp>0&&publishTimestamp<=Date.now()/1000,'Provide publication time in Unix seconds')
assert(pkg.dsh?.bundle&&!pkg.private&&pkg.name==='dsh-phaselens'&&pkg.author==='gugewang76-ops')
// DSH Market accepts only HTTPS raster icons. Pin to the same immutable release as the plugin.
const icon='https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/'+commit+'/assets/icon.png'
const displayName='相分离实验室 · PhaseLab'
const title={zh:displayName,en:displayName}
const data={
 format:1,title:{zh:'相分离实验室 · 作者索引',en:'PhaseLab · Author index'},
 description:{zh:'由 gugewang76-ops 发布的相分离实验室 DSH 插件。',en:'Public PhaseLab releases by gugewang76-ops.'},
 metadata:{
   categories:{tools:{title:{zh:'工具与能力',en:'Tools'}}},
   labels:{protein:{title:{zh:'蛋白质',en:'Proteins'}},research:{title:{zh:'生物信息学',en:'Bioinformatics'}}}
 },
 plugins:[{
   name:pkg.name,title,description:{
      zh:'相分离实验室 · PhaseLab，蛋白质无序区与生物分子相分离分析平台。用 metapredict 和 catGRANULE 2.0 在本地分析固有无序区（IDR）与液液相分离（LLPS）倾向，批量比较 FASTA，查看人源 PSAP 参考值、无膜细胞器和凝聚体成员。',
      en:'PhaseLab (相分离实验室) predicts protein disorder (IDR) and LLPS propensity with metapredict V3/V2 and sequence-based catGRANULE 2.0. Check human PSAP reference scores, search membraneless organelles and compare profiles.'
   },
   keywords:[...new Set([...pkg.keywords,'无序区','液液相分离','凝聚体','相分离预测','无序预测','PSAP','GO','MLOsMetaDB','UniProt','FASTA','disorder','MLO'])],
   author:pkg.author,icon,homepage:pkg.homepage,repository:{url:repo},
   metadata:{category:'tools',labels:['protein','research']},
   versions:[{version:pkg.version,publishTimestamp,source:{type:'git',url:repo,commit},engines:pkg.engines}]
 }]
}
const validator=process.env.PL_MARKET_VALIDATOR||resolve(process.env.W||'.work','runtime/node_modules/@deepseek-ai/dsh-plugin-market-index/lib/index.js')
const {parseMarketIndex,marketInstallTarget}=await import(pathToFileURL(validator).href)
const checked=parseMarketIndex(data,url),p=checked.plugins[0]
const target=marketInstallTarget(p.name,p.versions[0])
assert.equal(target.spec,'git+'+repo+'.git#'+commit)
// The community market indexes package names and descriptions, not the localized title.
for(const term of ['相分离实验室','PhaseLab','FASTA','液液相分离','凝聚体','LLPS','IDR','PSAP','metapredict','catGRANULE','相分离','无膜细胞器','蛋白质','固有无序区']){
  assert(data.plugins[0].description.zh.includes(term))
}
console.log('DSH index validated',pkg.version,target.spec)
if(!process.argv.includes('--check-only'))await writeFile('index.json',JSON.stringify(data,null,2)+'\n')
