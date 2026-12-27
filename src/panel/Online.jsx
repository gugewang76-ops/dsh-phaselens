import React,{useState} from 'react'
import {Cloud,ChevronRight,RotateCcw,FileSearch,ShieldCheck,ArrowRight} from 'lucide-react'
import {RoleEvidence} from './RoleEvidence.jsx'
import {availableSources,linksFor,matchRemote,readableMlo,readableRole,stateText,translated} from '../core/references.js'
import {Btn,Ext,Alert,Empty,PMIDs,Filter,Pager,fmt,textRange,useLens} from './UI.jsx'
function MloData({r}){
  const {go,state}=useLens()
  const groups=[...new Set(r.rows.map(x=>x.mlo))]
  const all=r.rows.flatMap(x=>x.refs)
  return <div className="pl-mlo-groups">
    <p className="pl-small">{groups.length} 种标签 · {r.rows.length} 条关联 · {all.length} 次引用 · {new Set(all).size} 篇文献。各来源可对同一蛋白给出多种角色。</p>
    {groups.sort((a,b)=>r.rows.filter(x=>x.mlo===b).length-r.rows.filter(x=>x.mlo===a).length).map((k,i)=>{
      const items=r.rows.filter(x=>x.mlo===k),refs=[...new Set(items.flatMap(a=>a.refs))]
      const roles=[...new Set(items.map(x=>x.role))]
      return <details className="pl-ev-group" key={k} open={i===0}>
        <summary><ChevronRight size={16}/><strong>{readableMlo(k)}</strong>
          {roles.map((role,j)=><span key={j} className={'pl-tag '+(role==='driver'?'teal':'grey')}>{readableRole(role)}</span>)}
          <small>{items.length} 条 · {new Set(items.map(a=>a.source)).size} 库 · {refs.length} 篇</small>
        </summary>
        <div className="pl-ev-detail">
          <div className="pl-between wrap"><span className="pl-small">{k==='in_vitro_droplet'?'体外液滴单列，不能推断细胞内定位。':k}</span>
            <button className="pl-link" onClick={()=>go('atlas',{atlas:{...state.atlas,mode:'online',remote:k,tax:[9606,10090].includes(r.tax)?r.tax:0,role:'',query:'',compare:false}})}>反查成员 <ArrowRight size={13}/></button></div>
          {items.map((x,n)=><div className="pl-db-line" key={n}>
            <div><b>{x.source}</b><small>{x.original}</small></div>
            <div>{readableRole(x.role)}<small>{x.originalRole?'原标签 '+x.originalRole:'无原始角色'}{x.subtype?' · '+x.subtype:''}</small></div>
            <div title={[x.evidence,x.context].filter(Boolean).join(' · ')}>{translated(x.evidence)||'未列证据类型'}<small>{[translated(x.context),x.cell,...x.classes].filter(Boolean).join(' · ')}</small></div>
            <div>{x.refs.length?<PMIDs ids={x.refs} limit={3}/>:<small>未列 PMID</small>}</div>
          </div>)}
        </div>
      </details>
    })}
  </div>
}
function Fields({r}){
  const [source,filter]=useState(''),[page,set]=useState(1)
  const isMobi=r.kind==='mobi',isInter=r.kind==='interpro'
  const key=v=>isMobi?v.annotation:v.name
  const kindNames=[...new Set(r.rows.map(key))]
  const rows=r.rows.filter(v=>!source||source===key(v))
  return <>
    {!isInter&&<div className="pl-inline wrap">
      <Filter label="筛选注释" options={[[ '', '全部记录'],...kindNames.map(v=>[v,v])]} value={source} onChange={v=>{filter(v);set(1)}}/>
      <span className="pl-small">{rows.length} 条 · 按来源分行，重叠区段不累加</span>
    </div>}
    <div className="pl-tablebox"><table><thead><tr><th>位置</th><th>类别</th><th>注释与依据</th><th>来源</th></tr></thead><tbody>
      {rows.slice((page-1)*10,page*10).map((x,i)=><tr key={i}>
        <td>{isInter?x.spans.map(s=>textRange(s)).join('、')||'未列位置':textRange([x.a,x.b])}</td>
        <td>{isMobi?x.kind:isInter?x.type:x.name}</td>
        <td>{isMobi?<>{x.annotation}<small>{x.evidence==='curated'?'整理来源':x.evidence==='homology'?'同源转移':x.evidence==='prediction'?'计算预测':x.evidence}</small></>:isInter?x.title:<>{x.method}<small>{x.term} · {x.region}</small></>}</td>
        <td>{isMobi?x.source:isInter?<Ext href={'https://www.ebi.ac.uk/interpro/entry/InterPro/'+x.id+'/'}>{x.id}</Ext>:<PMIDs ids={x.refs}/>}</td>
      </tr>)}
    </tbody></table></div><Pager page={page} set={set} size={10} total={rows.length}/>
  </>
}
function DatabaseResult({r,p}){
  if(!r||r.state!=='ok')return null
  const match=matchRemote(p,r)
  const af=r.kind==='af'?r.rows[0]:null
  return <div className="pl-net-results">
    {r.truncated&&<Alert kind="warn">本页仅列出部分记录，请回原站查看完整数据。</Alert>}
    {r.seq&&!match&&<Alert kind="warn">数据库的序列或物种与当前记录不一致。单列原始结果，不叠加坐标或合并文献。</Alert>}
    {r.seq&&match&&<div className="pl-match"><ShieldCheck size={14}/>物种和全长序列一致{r.kind==='dis'?' · 已将核对通过的无序证据标在图谱上':r.kind==='af'?' · 可在图谱中显示 pLDDT':''}</div>}
    {!r.seq&&<p className="pl-small">以返回的来源坐标为准。缺少完整序列核对，这些区段不会叠加到当前图谱。</p>}
    {r.kind==='mlo'&&<MloData r={r}/>}
    {r.kind==='phase'&&r.rows.map((v,i)=><section className="pl-phase" key={i}>
      <div className="pl-inline wrap"><strong>PhaSePro · {v.phase}</strong>{v.vivo&&<span className="pl-tag">体内记录</span>}{v.vitro&&<span className="pl-tag teal">体外记录</span>}</div>
      <p>来源区段　{v.bounds||'未列出'} · {v.forms||'未列形态'}</p><p>{v.organelles}</p><PMIDs ids={v.refs}/>
    </section>)}
    {['dis','mobi','interpro'].includes(r.kind)&&<Fields r={r}/>}
    {af&&<div><p><strong>{af.model} · v{af.version}</strong>　全长平均 pLDDT {fmt(af.mean,1)} / 100。</p>
      <p>pLDDT 表示模型对局部结构的置信度。低置信度可能与无序、柔性或建模困难有关，无法直接确认无序。</p></div>}
  </div>
}
export function Online({p,live,keyId}){
  const {lookup,requests}=useLens()
  const [inspect,set]=useState(()=>Object.keys(live).find(k=>k!=='papers')||'mlo')
  const links=linksFor(p)
  return <div className="pl-ev-pane">
    {p.source==='remote'&&<RoleEvidence p={p}/>}
    <Alert>点选来源才联网。向所选站点发送公开编号 {p.id}{p.disprot?' 或 '+p.disprot:''}，不提交序列。不同库的角色、体系与覆盖范围各不相同。</Alert>
    <div className="pl-source-grid">{availableSources(p).map(([key,name,summary,domain])=>{
      const r=live[key],waiting=r?.state==='loading'
      return <article key={key} className={inspect===key?'selected':''}>
        <div className="pl-between wrap"><button className="pl-link" onClick={()=>set(key)}>{name}</button>
        <Btn sm icon={r?RotateCcw:Cloud} spin={waiting} onClick={()=>{
          if(waiting){requests.current.get(keyId+':'+key)?.abort();return}
          set(key);lookup(p,key)
        }}>{waiting?'取消':r?'刷新':'查询'}</Btn></div>
        <small>{summary}</small><small>{domain}</small>
        {r&&<button className="pl-link" onClick={()=>set(key)}>{stateText[r.state]}{r.state==='ok'?' · '+r.rows.length+(key==='af'?' 个模型':' 条'):''} <ChevronRight size={14}/></button>}
      </article>
    })}</div>
    {availableSources(p).filter(([k])=>k===inspect).map(([k,title])=>{
      const r=live[k]
      return <div key={k} className="pl-selected-db">
        <div className="pl-between wrap"><h3>{title} <span className="pl-small">{r?.at?new Date(r.at).toLocaleString('zh-CN',{hour12:false}):''}</span></h3>
          <Ext href={links[k]}>{k==='mlo'||k==='phase'?'查看来源数据':'打开原站'}</Ext></div>
        {!r?<Empty title="尚未查询" icon={FileSearch}>点击上方的“查询”按钮，读取此来源的记录。</Empty>:r.state==='ok'?<DatabaseResult r={r} p={p}/>:<>
          {r.state==='loading'?<p className="pl-muted">正在向 {title} 请求公开记录…</p>:<Alert kind={['empty','not_found','cancelled'].includes(r.state)?'note':'warn'}>{title} · {stateText[r.state]}。{r.state==='empty'||r.state==='not_found'?'未命中不能作为阴性证据。':'可稍后重试或前往来源核对。'}</Alert>}
          {r.previous&&<details><summary>查看上次成功结果（{new Date(r.previous.at).toLocaleString('zh-CN')}）</summary><DatabaseResult r={r.previous} p={p}/></details>}
        </>}
      </div>
    })}
  </div>
}
