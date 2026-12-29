import {subtitle,release,version} from '../brand.js'
import {boundaryTotals} from '../core/review.js'
import React from 'react'
import {ShieldCheck,ChartSpline,Database,BookOpen,Search,Layers} from 'lucide-react'
import {Header,Ext,Filter,Empty,Btn,num,useLens} from './UI.jsx'
import cards from '../../data/sources.json'
const names={'实算':'本地计算','参考':'离线参考','在线':'按需联网','内置与在线':'内置及按需联网','索引':'资源链接'}
export function Methods(){
  const {state,set,catalog,io}=useLens()
  const {q,group}=state.library
  const change=patch=>set({library:{...state.library,...patch}})
  const rows=cards.filter(c=>(group==='all'||(group==='online'?c.mode.includes('在线'):group===c.mode))&&[c.name,c.area,c.note,c.permission,c.api,c.download].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const n= catalog.rows.filter(r=>r.role).length
  return <>
    <Header icon={BookOpen} title="数据与方法" sub={subtitle}><span className="pl-tag">{release}</span></Header>
    <section className="pl-resource-stats">
      {[
        [Database,'审阅蛋白',num(catalog.rows.length),'UniProtKB 2026_04 · 人和小鼠'],
        [Layers,'细胞组分注释',num(catalog.nGo),'GO 2026-08-05 · '+catalog.groups.length+' 个有命中的术语'],
        [BookOpen,'LLPS 分类记录',num(catalog.roles.rows.length),'其中 '+num(n)+' 条关联本地人鼠主编号'],
        [ChartSpline,'PSAP 参考集','20,372','同一批次的人类蛋白']
      ].map(([Icon,title,value,note])=><article className="pl-card" key={title}><div><Icon size={16}/>{title}</div><b>{value}</b><small>{note}</small></article>)}
    </section>
    <div className="pl-two-cols">
      <section className="pl-card pl-explain"><h2><ChartSpline size={18}/>分数怎么读</h2>
        <details open><summary>无序分数和无序区是两种统计</summary>
          <p>metapredict V3 计算逐残基分数。默认区段算法先平滑，然后填补部分间隙、合并或过滤短片段。覆盖率按区段总长度除以全长。V2 使用同系列算法，仅供对照。图谱可另选连续阈值筛选。</p></details>
        <details><summary>相分离倾向和 PSAP 参考排名</summary>
          <p>catGRANULE 2.0 使用序列分支。200 棵树投票给出全长分数。局部曲线经 21 残基平滑，再按自身峰值和蛋白级分数缩放。模型分数不是细胞内相分离概率。</p>
          <p>PSAP 原程序按同批序列归一化。对 16 个示例逐个单独调用，结果均为 0.004167。这里固定 20,372 条人类审阅标准序列一次计算，限同版同序列查阅。同分取平均名次，可能包含训练样本。</p></details>
        <details><summary>比较分数在参考集中的位置</summary><p>点击蛋白分析的相分离倾向卡片，可对照 20,372 条人类和 17,236 条小鼠审阅主序列。保留至少 21 aa 且仅含标准氨基酸的条目，各条目等权。覆盖率按 0.1 个百分点取整，四分位数按向上取整的顺序统计量计算。参考集含当前已收录蛋白，不按长度或功能校正。</p></details>
        <details><summary>组成、电荷与低复杂度</summary><p>NCPR 按 K、R 各 +1，D、E 各 −1，其他按 0。疏水性使用 Kyte–Doolittle 标度。与逐位组成熵均为 21 aa 居中窗口，末端按可用长度计算。低复杂度采用 20 aa 内残基种类不超过 7 的窗口并集，不等同于 SEG。</p></details>
        <details><summary>计算实现与复核</summary>
          <p>在 Windows 对照 37,608 条人鼠参考序列，共 21,223,316 个残基。与原程序相比，V3 和 V2 四位小数分数的最大差值为 0.0001，默认区段分别有 {boundaryTotals.v3} 条和 {boundaryTotals.v2} 条蛋白存在差异。相关条目可展开「Windows 原程序对照」核对位置。catGRANULE 全长分数一致。复核用于检查程序实现，无法估计生物学准确率。</p></details>
      </section>
      <section className="pl-card pl-explain"><h2><ShieldCheck size={18}/>来源和隐私</h2>
        <p>分析面板只在本地浏览器计算输入序列，默认读取插件包。未把自定义 FASTA 标题当作公开编号。最近分析仅位于当前会话内，可从右上角清空。</p>
        <p>{io.online?'点击联网查询时，DSH 所在主机会向所列来源发送公开编号或筛选项。使用远程 DSH 时，主机可以看到请求的公共资源。讨论草稿发出后才会交给对话模型。':'当前是离线试用页，不含 DSH 对话和联网检索。外部链接由浏览器另行打开。'}</p>
        <p>数据从 <Ext href="https://www.uniprot.org/help/license">UniProtKB</Ext> 和 <Ext href="https://doi.org/10.5281/zenodo.21844811">Gene Ontology</Ext> 选取、规范化及关联。遵循 <Ext href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Ext>。角色依据 <Ext href="https://github.com/PPMC-lab/llps-datasets">PPMC-lab</Ext> 的 MIT 数据集。请保留归属和版本。</p>
        <p className="pl-inline wrap"><Ext href={'https://github.com/gugewang76-ops/dsh-phaselens/blob/v'+version+'/METHODS.md'}>方法细节</Ext><Ext href={'https://github.com/gugewang76-ops/dsh-phaselens/blob/v'+version+'/SOURCES.md'}>引用清单</Ext><Ext href={'https://github.com/gugewang76-ops/dsh-phaselens/blob/v'+version+'/NOTICES.md'}>许可声明</Ext><Ext href={'https://github.com/gugewang76-ops/dsh-phaselens/blob/v'+version+'/PRIVACY.md'}>数据流向</Ext></p>
        <p className="pl-small">仅用于研究参考。数据库标注的角色可能因实验体系而异。定位、共同出现或体外液滴都不能单独确认体内驱动作用。</p>
      </section>
    </div>
    <section className="pl-card pl-resource-directory">
      <div className="pl-between wrap"><h2><Database size={18}/>资源目录 <span className="pl-count">{rows.length} / {cards.length}</span></h2>
      <div className="pl-inline wrap"><label className="pl-filterinput"><Search size={15}/><input type="search" aria-label="搜索资源" placeholder="名称、用途或许可" value={q} onChange={e=>change({q:e.target.value})}/></label>
        <Filter label="资源方式" value={group} onChange={group=>change({group})} options={[['all','全部方式'],['实算','本地计算'],['参考','离线参考'],['online','按需联网'],['索引','仅资源链接']]}/></div></div>
      <p className="pl-note">“资源链接”需到原站操作。下载与 API 栏说明上游提供的方式，转载和商业使用请核对官方条款。核查于 2026-12-27。</p>
      <div className="pl-resources">{rows.map(r=><article key={r.name}>
        <div><b>{r.name}</b><small>{r.area}</small></div>
        <div><span className={'pl-tag '+(r.mode==='索引'?'grey':r.mode==='在线'?'':'teal')}>{r.mode==='在线'&&!io.online?'DSH 联网功能':names[r.mode]}</span></div>
        <div className="pl-res-text"><p>{r.note}</p><small>数据与文件　{r.download}　·　API　{r.api}　·　许可　{r.permission}</small>
          <div className="pl-inline wrap">{r.links.map(([text,url])=><Ext key={url+text} href={url}>{text}</Ext>)}</div>
        </div>
      </article>)}</div>
      {!rows.length&&<Empty title="没有匹配的资源" action={<Btn onClick={()=>change({q:'',group:'all'})}>清除筛选</Btn>}/>}
    </section>
  </>
}
