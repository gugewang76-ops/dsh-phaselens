import React,{useState,useMemo,useEffect} from 'react'
import {ArrowRight,BookOpen,Network,Cloud,StretchHorizontal,Dna,ChartColumn,ChevronRight} from 'lucide-react'
import {Btn,Ext,CopyButton,Filter as Select,Choices,PMIDs,Pager,Alert,Empty,fmt,num,pct,textRange,useLens} from './UI.jsx'
import {evidenceName,evidenceMatches,experimental,labelMap,pmids,sourceFor} from '../core/library.js'
import {goUrl,pmidUrl} from '../core/references.js'
import {RoleEvidence} from './RoleEvidence.jsx'
import {Online} from './Online.jsx'


const evidenceOptions=[['','全部依据'],['direct','直接测定 IDA'],['experimental','实验类'],['electronic','电子注释 IEA'],['other','其他依据']]
export function EvidenceFilter({value,onChange}){
  return <Select value={value} onChange={onChange} options={evidenceOptions} label="GO 证据类型"/>
}
function LocalGO({p,jump}){
  const {catalog,atlasOf,io}=useLens()
  const [filter,set]=useState('')
  if(p.source!=='catalog')return <Empty title="未关联离线注释">自定义输入和单独读取的在线条目不会自动合并到本地记录。</Empty>
  const matches=p.go.filter(g=>evidenceMatches(g,filter))
  const groups=[...new Set(matches.map(x=>x.i))]
  return <div className="pl-ev-pane">
    <div className="pl-between wrap"><div className="pl-inline wrap"><h3>GO 细胞组分</h3><span className="pl-count">{matches.length} 条记录</span></div>
      <div className="pl-inline wrap"><EvidenceFilter value={filter} onChange={set}/>{io.online&&<Btn sm icon={Cloud} onClick={()=>jump('online')}>查更多数据库</Btn>}</div></div>
    <RoleEvidence p={p}/>
    {!matches.length&&<Empty title={filter?'此筛选条件未命中':'所选 GO 术语未收录该蛋白'}>空结果不能作为不发生相分离的证据。</Empty>}
    {groups.map((i,index)=>{
      const term=catalog.terms[i],rows=matches.filter(r=>r.i===i),ex=rows.filter(r=>!r.negative&&experimental.has(r.code)).length
      const refs=[...new Set(rows.flatMap(r=>pmids(r.ref)))]
      const neg=rows.filter(r=>r.negative).length
      return <details key={filter+i} open={index===0} className="pl-ev-group"><summary>
        <ChevronRight size={16}/><strong>{term.name}</strong><span className="pl-small">{term.code}</span>
        {ex>0&&<span className="pl-tag teal">{ex} 条实验类</span>}{!!neg&&<span className="pl-tag amber">{neg} 条否定</span>}
        <small>{rows.length} 条注释 · {refs.length} 篇文献</small></summary>
        <div className="pl-ev-detail">
          <div className="pl-between wrap"><Ext href={goUrl(term.code)}>{term.en}</Ext>
            {!!term.ids.size&&<button className="pl-link" onClick={()=>atlasOf(i,p.tax)}>查同一细胞组分 <ArrowRight size={14}/></button>}</div>
          <div className="pl-tablebox"><table><thead><tr><th>关系</th><th>证据码</th><th>来源依据</th><th>提交机构</th><th>日期</th></tr></thead>
            <tbody>{[...rows].sort((a,b)=>Number(experimental.has(b.code))-Number(experimental.has(a.code))).map((g,j)=><tr key={j}>
              <td className={g.negative?'pl-warn':''}>{g.relation.replaceAll('_',' ')}</td>
              <td title={g.withFrom||''}><b>{g.code}</b> · {evidenceName(g.code)}</td>
              <td>{pmids(g.ref).length?<PMIDs ids={pmids(g.ref)}/>:g.ref}{(g.withFrom||g.extension)&&<details><summary>更多</summary><small className="pl-break">{g.withFrom} {g.extension}</small></details>}</td>
              <td>{g.provider}</td><td>{g.date.replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3')}</td>
            </tr>)}</tbody></table></div>
        </div>
      </details>
    })}
    <p className="pl-note">GO 2026-08-05 · 精确术语 · NOT 仅作否定记录。一个来源可贡献多条注释。<Ext href="https://doi.org/10.5281/zenodo.21844811">数据版本</Ext></p>
  </div>
}
function Features({p,pick,selection,dis,d}){
  const [type,filter]=useState(''),[inRange,range]=useState(false),[page,turn]=useState(1)
  const all=[...p.marks,...dis].sort((a,b)=>a.a-b.a||a.b-b.b)
  const hits=all.filter(m=>(!type||m.type===type)&&(!selection||!inRange||m.a<=selection[1]&&m.b>=selection[0]))
  const current=Math.max(1,Math.min(page,Math.ceil(hits.length/12)))
  if(!all.length)return <Empty title="暂时没有可叠加的区段注释">可在序列视图查看原始残基。</Empty>
  return <div className="pl-ev-pane">
    <div className="pl-between wrap"><div className="pl-inline wrap"><h3>位置注释 · {num(hits.length)}</h3>
      <Select label="注释类型" value={type} onChange={v=>{filter(v);turn(1)}} options={[['','全部类型'],...[...new Set(all.map(x=>x.type))].map(t=>[t,labelMap[t]||'DisProt'])]}/></div>
      {selection&&<label className="pl-check"><input type="checkbox" checked={inRange} onChange={e=>{range(e.target.checked);turn(1)}}/>仅与 {textRange(selection)} 重叠</label>}</div>
    <div className="pl-tablebox"><table><thead><tr><th>位置</th><th>类别</th><th>注释</th><th>依据</th><th>文献</th></tr></thead>
      <tbody>{hits.slice((current-1)*12,current*12).map((m,i)=><tr key={i}>
        <td><button disabled={!d} className="pl-link pl-nowrap" onClick={()=>pick([m.a,m.b])}>{textRange([m.a,m.b])}</button></td>
        <td>{m.label}</td><td>{m.note||'—'}</td><td>{sourceFor(m)}{m.evidence&&<details><summary>来源详情</summary><small className="pl-break">{m.evidence}</small></details>}</td><td><PMIDs ids={m.refs}/></td>
      </tr>)}</tbody></table></div>
    {!hits.length&&<Empty title="没有匹配的注释"/>}
    <Pager page={current} set={turn} size={12} total={hits.length}/>
    <p className="pl-note">位置从 1 起，两端计入。UniProt 整理条目也会引用算法和同源证据，请展开依据核对。</p>
  </div>
}
function Sequence({p,d,spans,pick,selection}){
  const [mode,set]=useState('idr'),[pos,jump]=useState(1)
  const pageSize=600
  const [search,query]=useState(''),[selected,cycle]=useState(0)
  useEffect(()=>{if(selection)jump(Math.ceil(selection[0]/pageSize))},[selection])
  const offsets=useMemo(()=>{
    const s=search.toUpperCase().trim(),indices=[]
    if(s)for(let at=p.seq.indexOf(s);at!==-1;at=p.seq.indexOf(s,at+1))indices.push(at+1)
    return indices
  },[search,p])
  const find=()=>{
    if(!offsets.length)return
    const a=offsets[selected%offsets.length];cycle(i=>i+1);jump(Math.ceil(a/pageSize))
    if(d)pick([a,a+search.trim().length-1])
  }
  const mask=useMemo(()=>{const flags=new Uint8Array(p.n);for(const [a,b] of spans)flags.fill(1,a,b);return flags},[p.n,spans])
  const start=(pos-1)*pageSize,end=Math.min(p.n,start+pageSize)
  return <div className="pl-ev-pane">
    <div className="pl-between wrap">
      <div className="pl-inline wrap"><h3>{num(p.n)} aa</h3>
        <CopyButton value={p.seq} label="复制完整蛋白序列"/>
        {d&&<Choices label="序列着色" value={mode} onChange={set} choices={[['idr','无序区'],['score','无序分数'],['charge','电荷']]}/>}</div>
      <form className="pl-inline" onSubmit={e=>{e.preventDefault();find()}}><input value={search} onChange={e=>{query(e.target.value);cycle(0)}} className="pl-text sm" maxLength={80} placeholder="查找序列片段" aria-label="查找序列片段"/>
        <Btn sm disabled={!offsets.length} onClick={find}>{search?offsets.length?'定位 · '+offsets.length:'未找到':'定位'}</Btn></form>
    </div>
    <div className="pl-seq-scroll"><div className="pl-seq-view">
      {Array.from({length:Math.ceil((end-start)/50)},(_,l)=>{
        const i=start+l*50,seq=p.seq.slice(i,i+50)
        return <div className="pl-seq-line" key={i}><span>{i+1}</span>
          {[...seq].map((aa,j)=>{
            const k=i+j,on=selection&&selection[0]<=k+1&&selection[1]>=k+1
            const cls=!d?'':mode==='idr'?(mask[k]?'high':''):mode==='charge'?'KR'.includes(aa)?'pos':'DE'.includes(aa)?'neg':'':'val'
            return <button key={j} tabIndex={j===0?0:-1} title={aa+(k+1)+(d?' · '+fmt(d.v3.scores[k]):'')} disabled={!d} onClick={()=>pick([k+1,k+1])} className={cls+(on?' chosen':'')} style={cls==='val'?{'--val':d.v3.scores[k]}:undefined}>{aa}</button>
          })}<small>{i+seq.length}</small>
        </div>
      })}
    </div></div>
    <div className="pl-between wrap"><span className="pl-small">{d?(mode==='idr'?'蓝色底为当前无序区':mode==='charge'?'青色为 K/R，橙色为 D/E':'蓝色越深代表 V3 分数越高')+' · 点击字母定位残基':'原始序列'}</span><Pager page={pos} set={jump} total={p.n} size={pageSize}/></div>
  </div>
}
function Properties({d}){
  const f=d.full
  const sorted=Object.entries(f.counts).sort((a,b)=>b[1]-a[1])
  return <div className="pl-ev-pane">
    <div className="pl-properties">
      {[[fmt(f.ncpr),'净电荷 / 残基','NCPR = (K + R − D − E) / N'],[pct(f.fcr),'带电残基比例','FCR = (K + R + D + E) / N'],[fmt(f.hydro),'平均疏水性','Kyte–Doolittle 标度'],[fmt(f.entropy),'序列组成熵','Shannon · bit'],[pct(f.aromatic),'芳香族残基','F、W、Y'],[pct(d.summary.low),'低复杂度覆盖率','20 aa 窗口，种类 ≤ 7']].map(([a,b,c])=><section key={b}><span>{b}</span><b>{a}</b><small>{c}</small></section>)}
    </div>
    <h3>氨基酸组成</h3>
    <div className="pl-composition">{sorted.map(([aa,n])=><div key={aa}><b>{aa}</b><span><i style={{width:pct(n/sorted[0][1],2)}}/></span><small>{num(n)} · {pct(n/f.n)}</small></div>)}</div>
    <p className="pl-note">电荷按标准侧链计数，未计入端基、组氨酸解离和修饰变化。低复杂度为符合条件窗口并集，仅作组成描述。</p>
  </div>
}
function Papers({records,p,live}){
  const {lookup,io}=useLens(),[page,turn]=useState(1)
  const current=Math.max(1,Math.min(page,Math.ceil(records.length/8)))
  const list=records.slice((current-1)*8,current*8)
  const refs=live.papers
  if(!records.length)return <Empty title="当前来源没有关联 PMID">在线资源按需查询。未列出文献不表示没有研究。</Empty>
  return <div className="pl-ev-pane">
    <div className="pl-between wrap"><h3>文献索引 · {records.length} 篇</h3>
      {io.online&&<Btn sm icon={Cloud} spin={refs?.state==='loading'} disabled={refs?.state==='loading'} onClick={()=>lookup(p,'papers',{ids:list.map(r=>r.id)})}>用本页 PMID 查 Europe PMC</Btn>}</div>
    <p className="pl-small">按 PMID 去重，保留来源。包括所载位置、细胞组分和已查专库的文献，部分研究仅涉及该蛋白的其他功能。</p>
    {refs&&!['loading','ok'].includes(refs.state)&&<Alert kind="warn">{refs.state==='empty'?'Europe PMC 本次未命中。':'暂时无法取得题录，可从编号进入 PubMed。'}</Alert>}
    {list.map(x=>{
      const doc=refs?.rows?.find(r=>r.id===x.id)
      return <div key={x.id} className="pl-paper"><Ext href={pmidUrl(x.id)}>{doc?.title||'PMID '+x.id}</Ext>
        {doc&&<small>PMID {x.id} · {doc.by} · {doc.journal} · {doc.year}</small>}
        <div className="pl-inline wrap">{x.from.map(t=><span key={t} className="pl-tag grey">{t}</span>)}</div>
      </div>
    })}
    <Pager page={current} set={turn} total={records.length} size={8}/>
  </div>
}
export function Evidence(args){
  const {state,set,io}=useLens(),{p,d,records}=args
  const tabs=[
    ...(p.source==='catalog'?[['go','定位证据',Network]]:[]),
    ...(p.source!=='input'&&io.online?[['online','跨库检索',Cloud]]:[]),
    ...(p.marks.length||args.dis.length?[['features','位置注释',StretchHorizontal]]:[]),
    ['sequence','序列',Dna],
    ...(d?[['properties','理化性质',ChartColumn]]:[]),
    ...(p.source!=='input'?[['papers','文献'+(records.length?' '+records.length:''),BookOpen]]:[])
  ]
  const tab=tabs.some(x=>x[0]===state.evidence)?state.evidence:tabs[0][0]
  return <section className="pl-card pl-evidence">
    <div className="pl-ev-tabs"><Choices label="蛋白详情" choices={tabs} value={tab} onChange={v=>set({evidence:v})}/></div>
    {tab==='go'&&<LocalGO {...args}/>}
    {tab==='features'&&<Features {...args}/>}
    {tab==='sequence'&&<Sequence {...args}/>}
    {tab==='properties'&&<Properties {...args}/>}
    {tab==='papers'&&<Papers {...args}/>}
    {tab==='online'&&<Online {...args}/>}
  </section>
}
