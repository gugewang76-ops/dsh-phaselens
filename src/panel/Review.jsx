import React from 'react'
import {ChevronRight,ScanLine} from 'lucide-react'
import {positions,windowsComparison} from '../core/review.js'
import {useLens} from './UI.jsx'

function BoundaryWindow({p,r}){
  const center=r.difference[0][0],width=center>=1000?5:7
  const first=Math.max(1,Math.min(p.n-width+1,center-Math.floor(width/2)))
  const columns=Array.from({length:width},(_,i)=>first+i)
  const inside=(spans,i)=>spans.some(([a,b])=>i>=a&&i<=b)
  const changed=i=>inside(r.difference,i)
  return <div className="pl-window">
    <table aria-label={r.model+' 无序区边界对照，首个差异位置附近'}>
      <thead><tr><th scope="col">位置</th>
        {columns.map(i=><th key={i} scope="col" className={changed(i)?'diff':''}>{i}<b>{p.seq[i-1]}</b></th>)}
      </tr></thead>
      <tbody>{[['本次',r.current],['原程序',r.upstream]].map(([label,spans])=><tr key={label}>
        <th scope="row">{label}</th>
        {columns.map(i=>{
           const hit=inside(spans,i)
           return <td key={i} className={(hit?'in':'out')+(changed(i)?' diff':'')}>{hit?'内':'外'}</td>
        })}
      </tr>)}</tbody>
    </table>
    <p>内、外分别表示该残基位于默认无序区内或区外。</p>
  </div>
}
export function Review({p,d,spec,focus}){
  const {set}=useLens()
  const rows=windowsComparison(p,d)
  if(!rows.length)return null
  const aim=(r,span)=>{
    if(r.model==='V2')set(s=>({tracks:{...s.tracks,v2:true}}))
    focus(span)
  }
  return <details key={p.id} className="pl-review">
    <summary>
      <ChevronRight size={16}/>
      <b>Windows 原程序对照</b>
      <span>{rows.map(r=>r.model+' 有 '+r.total+' 个残基的区段归属不同').join('，')}</span>
    </summary>
    <div className="pl-review-body">
      <p>此条目与 metapredict 3.1.1 的 Windows CPU 复算结果有差异。接近阈值时，微小的分数变化会影响区段边界。以下对照默认区段，位置从 1 开始。</p>
      {rows.map(r=><section key={r.model}><div className="pl-compare-coordinates">
        <h3>{r.model} 默认区段</h3>
        <div className="pl-review-coordinates"><b>本次计算</b><span>{positions(r.current)}</span><b>原程序</b><span>{positions(r.upstream)}</span></div>
        <div className="pl-inline wrap"><span>定位差异</span>
          {r.difference.map(t=><button type="button" className="pl-chip" key={t[0]} onClick={()=>aim(r,t)}><ScanLine size={13}/>{r.model} · 第 {positions([t])} 位</button>)}
        </div>
      </div><BoundaryWindow p={p} r={r}/></section>)}
      <p>{!spec.auto?'当前图谱使用自定义区段规则。':''}点击位置可放大图谱。此对照不改写预测值，也不代表实验误差范围。</p>
    </div>
  </details>
}
