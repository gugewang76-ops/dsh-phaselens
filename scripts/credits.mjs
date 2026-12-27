// Rebuild only when replacing third-party inputs. The checked-in notices suffice for normal builds.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const w=resolve(process.env.W||'.work')
const intro="# 第三方声明 / Third-party notices\n\n## 参考数据\n\n- [UniProtKB](https://www.uniprot.org/) © UniProt Consortium，2026_04。使用人和小鼠审阅主条目的选定字段、序列和注释，按编号关联并压缩成片。可受版权保护的数据库内容使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，见 [UniProt 许可](https://www.uniprot.org/help/license)。\n- [Gene Ontology](https://geneontology.org/) © Gene Ontology Consortium 及注释提供方，选取 [2026-08-05 版](https://doi.org/10.5281/zenodo.21844811) 的精确术语、人和小鼠 UniProt 注释。经筛选和格式转换，增加中文显示名，保留证据、关系、日期及原始提供方。数据遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，见 [署名要求](https://geneontology.org/docs/go-citation-policy/)。\n- [LLPS Datasets](https://github.com/PPMC-lab/llps-datasets) © PPMC-lab。选取 94728fa 版本的分类、编号、长度和来源标签并关联本地数据，MIT 声明见下。\n- 上述改编由本项目完成。上游没有为本插件背书。外部查询由用户启动，资料和原文遵循各自许可。关于重用方式、版本和原始论文请看 [SOURCES.md](SOURCES.md)。\n\n## 计算与界面\n\nmetapredict 的数值权重、区段规则和 catGRANULE 2.0 的序列森林已转换为本地实现。PSAP 用于一次离线参考计算。没有随插件安装原版 Python 程序或环境。插件界面使用 Lucide 图标与 DSH 提供的 React。独立 HTML 另包含 React、React DOM 和 scheduler。以下为上游各自的完整许可声明。"
const notices=[
 ['metapredict 3.1.1','win/numeric/LICENSE.metapredict'],
 ['catGRANULE 2.0 sequence model','win/numeric/LICENSE.catGRANULE'],
 ['PSAP','win/numeric/LICENSE.PSAP'],
 ['PPMC-lab LLPS Datasets','public-data/llps-datasets/LICENSE']
]
const parts=[intro]
for(const [title,path] of notices){
  parts.push('### '+title,'\x60\x60\x60text\n'+(await readFile(resolve(w,path),'utf8')).replaceAll('\r\n','\n').trim()+'\n\x60\x60\x60')
}
for(const mod of ['lucide-react','react','react-dom','scheduler']){
  const root=resolve('node_modules',mod)
  const version=JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version
  parts.push('### '+mod+' '+version,'\x60\x60\x60text\n'+(await readFile(resolve(root,'LICENSE'),'utf8')).replaceAll('\r\n','\n').trim()+'\n\x60\x60\x60')
}
await writeFile('NOTICES.md',parts.join('\n\n')+'\n')
