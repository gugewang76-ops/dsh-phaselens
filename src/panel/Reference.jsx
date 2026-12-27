import React,{useState} from 'react'
import {ChartColumnIncreasing,ArrowUpRight} from 'lucide-react'
import {Modal,Btn,Choices,num,pct,fmt,Alert} from './UI.jsx'
import {taxText} from '../core/library.js'
import {distribution,referenceFor} from '../core/population.js'
export function Spark({s}){
 const max=Math.max(...s.bars)
 return <span className="pl-spark" aria-hidden="true">{s.bars.map((n,i)=><i key={i} className={i===s.index?'on':''} style={{height:pct(n/max,3)}}/>)}</span>
}
function Histogram({metric,tax,value}){
 const s=distribution(tax,metric,value)
 const [over,point]=useState(null)
 const cat=metric==='cat',label=cat?'catGRANULE 2.0 · 全长分数':'metapredict V3 · 默认无序区覆盖率'
 const show=x=>cat?fmt(x):pct(x)
 const axis=x=>cat?fmt(x,2):pct(x,0)
 const max=Math.max(...s.bars),i=over??s.index
 const interval=k=>axis(k/20)+' ≤ x '+(k===19?'≤':'<')+' '+axis((k+1)/20)
 return <div className={'pl-dist '+metric}>
  <div className="pl-between wrap"><h3>{label}</h3><strong>{show(s.level)}</strong></div>
  <div className="pl-dist-chart" role="group" aria-label={label+'的参考分布'} onMouseLeave={()=>point(null)} onBlur={()=>point(null)}>
    <div className="pl-dist-caption"><span>{interval(i)}</span><b>{num(s.bars[i])} 条</b></div>
    <div className="pl-barplot" onKeyDown={e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
      e.preventDefault()
      const next=e.key==='Home'?0:e.key==='End'?19:Math.max(0,Math.min(19,i+(e.key==='ArrowLeft'?-1:1)))
      e.currentTarget.children[next]?.focus()
    }}>
      {s.bars.map((n,k)=><button key={k} type="button" aria-label={interval(k)+'，'+num(n)+' 条'} tabIndex={k===s.index?0:-1} className={(k===s.index?'on ':'')+(i===k?'over':'')}
        onFocus={()=>point(k)} onMouseEnter={()=>point(k)} onClick={()=>point(k)}><span style={{height:pct(n/max,3)}}/></button>)}
      <div className="pl-dist-pin" style={{left:pct(s.level,3)}}/>
    </div>
    <div className="pl-between"><span>{axis(0)}</span><span>{axis(.25)}</span><span>{axis(.5)}</span><span>{axis(.75)}</span><span>{axis(1)}</span></div>
  </div>
  <p>参考集中 <b>{pct(s.fraction,2)}</b> 达到或超过当前值（{num(s.atLeast)} 条，含同分 {num(s.equal)} 条）。</p>
  <div className="pl-small">中位数 {show(s.quartiles[1])}　中间 50% 范围 {show(s.quartiles[0])}–{show(s.quartiles[2])}</div>
 </div>
}
export function Reference({p,d,spec,close,methods}){
  const [tax,choose]=useState(referenceFor(p.tax)?p.tax:9606)
  const human=tax===9606
  return <Modal title="分数在参考集中的位置" close={close} icon={ChartColumnIncreasing} wide footer={<><Btn icon={ArrowUpRight} onClick={methods}>数据与方法</Btn><Btn kind="primary" onClick={close}>返回图谱</Btn></>}>
    <div className="pl-between wrap"><h3 className="pl-break">{p.gene} · {num(p.n)} aa</h3><Choices label="选择参考物种" choices={[[9606,'人'],[10090,'小鼠']]} value={tax} onChange={choose}/></div>
    <p className="pl-small">UniProtKB 2026_04 · {taxText(tax)}的 {num(referenceFor(tax).n)} 条审阅蛋白。柱高表示条目数，竖线表示当前值。{!spec.auto?'无序区始终按默认规则比较。':''}</p>
    <div className="pl-distributions">
      <Histogram metric="cat" value={d.cat.score} tax={tax}/>
      <Histogram metric="idr" value={d.summary.idr} tax={tax}/>
    </div>
    <p className="pl-small">覆盖率按 0.1 个百分点取整后比较。参考集限标准氨基酸、长度至少 21 aa 的主序列，未按蛋白长度或功能校正，可能含模型训练样本。{p.source==='catalog'&&tax===p.tax?'当前蛋白计入参考集。':'仅作跨集合对照。'}</p>
    {human&&p.psap&&<p><b>PSAP</b>　同一人类集合一次归一化，分数 {fmt(p.psap[0],6)}，按降序排第 {num(p.psap[1])} 名。同分取平均名次。</p>}
    <Alert>这些比例表示分数在参考蛋白中的分布，不能解释为显著性、准确率或细胞内发生相分离的概率。</Alert>
  </Modal>
}
