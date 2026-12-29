import {release} from '../brand.js'
import {reviewCell} from '../core/review.js'
import React,{useRef,useState,useMemo} from 'react'
import {ArrowUpDown,ArrowRight,ChartNoAxesCombined,ChartScatter,ClipboardPaste,Download,Trash2,Plus,Play,Square,X,TableProperties,FlaskConical,ArrowDown,ArrowUp,Check,Scan} from 'lucide-react'
import {X as xPos,Y as yPos,BoundsDialog,useBrush,Rectangle,insideRange,rangeName} from './Brush.jsx'
import {Profiles} from './Profiles.jsx'
import {Header,Btn,Role,Action,Modal,Filter,Empty,num,fmt,pct,nameOf,useLens,Choices} from './UI.jsx'
import {taxText} from '../core/library.js'
import {saveText,csv,saveGraphic} from './reports.js'
const demoIds=['Q13283','P35637','P06748','P04637','P37840','P69905','P68871','P60709','Q13148','P11142','P35527','P24928','P02768','P62258','P01112','P00338']
const labelOf={idr:'无序区覆盖率',cat:'catGRANULE 分数',fraction:'无序残基比例',low:'低复杂度覆盖率',aromatic:'芳香残基比例',fcr:'带电残基比例',mean:'平均无序分数',n:'长度',psap:'PSAP 分数'}
const asNumber=(item,field)=>{
  if(field==='n')return item.p.n
  if(field==='psap')return item.p.psap?.[0]
  return item.result?.summary[field]??item.result?.full[field]
}
function exportList(items){
  const header=['Input','UniProt','Taxon','aa','State','IDR_domain_fraction_V3','Disorder_ge_0.5','Mean_disorder_V3','IDR_1based_inclusive','catGRANULE_2.0_seq','PSAP_human_20372','PSAP_rank','NCPR','FCR','aromatic_fraction','low_complexity_fraction','Role_set','Role_seq_match','Method','Reference_source','Known_Windows_IDR_differences_1based']
  const format=n=>n===undefined?'':Number(n.toFixed(7))
  const rows=items.map(({p,result:r,error})=>[p.gene,p.source==='input'?'':p.id,p.tax||'',p.n,error||(!r?'pending':'ok'),
    format(r?.summary.idr),format(r?.summary.fraction),format(r?.summary.mean),r?.v3.spans.map(([a,b])=>(a+1)+'-'+b).join('|'),
    r?.cat.score,p.psap?.[0],p.psap?.[1],format(r?.full.ncpr),format(r?.full.fcr),format(r?.full.aromatic),format(r?.summary.low),p.role||'',p.role?p.match===1?'exact':'mismatch':'',
    release+' / metapredict 3.1.1 V3 default / catGRANULE 11f69a4',
    p.source==='input'?'User input':p.source==='catalog'?'UniProtKB 2026_04 CC BY 4.0 / PPMC-lab MIT 94728fa':'UniProtKB online CC BY 4.0',reviewCell(p,r)])
  saveText('PhaseLab-batch.csv',csv([header,...rows]),'text/csv;charset=utf-8')
}
function Distribution({done,selected,choose,metric,change,range,apply,visible}){
  const {state,open,notice}=useLens()
  const [dialog,show]=useState(false),[hover,point]=useState(''),ref=useRef(null)
  const dark=state.theme==='dark'
  const palette=dark?['#142740','#d7e9ff','#375372','#78b7ff','#48d8bf','#cfaffd']:['#ffffff','#324f72','#deebf7','#116ee0','#038b80','#8451d5']
  const [paper,ink,line,blue,teal,lav]=palette
  const X=xPos,Y=yPos
  const current=visible.find(i=>i.key===hover)||visible.find(i=>i.key===selected)||visible[0]
  const peers=current?visible.filter(i=>asNumber(i,metric)===asNumber(current,metric)&&i.result.cat.score===current.result.cat.score):[]
  const selectedKeys=new Set(visible.map(i=>i.key))
  const matches=b=>done.filter(i=>insideRange(b,asNumber(i,metric),i.result.cat.score)).length
  const {draft,events}=useBrush(b=>{if(matches(b))apply(b);else notice('框选范围里没有散点，已保留原有显示。')})
  const pending=draft?matches(draft):0
  const exportPlot=async()=>{
    try{await saveGraphic('PhaseLab-scatter',ref.current,['PhaseLab  ·  批量比较  /  n = '+done.length,'X  '+labelOf[metric]+'  |  Y  catGRANULE 2.0  ·  sequence',(range?'选中 '+visible.length+' 条  |  '+rangeName(labelOf[metric],range)+'  |  ':'')+'metapredict V3  ·  human / mouse / custom  ·  UniProtKB CC BY 4.0'])}
    catch(e){notice(e.message,'warn')}
  }
  return <div className="pl-batch-top">
    <section className="pl-card pl-scatter">
      <div className="pl-between wrap"><h2><ChartScatter size={19}/>分数分布</h2>
        <div className="pl-inline wrap"><Filter label="散点图横轴" value={metric} options={['idr','fraction','mean','low','aromatic','fcr'].map(k=>[k,labelOf[k]])} onChange={change}/>
          <Action icon={Scan} label="筛选散点范围" active={!!range} onClick={()=>show(true)}/>
          <Action icon={Download} label="导出散点图 SVG" onClick={exportPlot}/></div>
      </div>
      <svg ref={ref} {...events} viewBox="0 0 590 300" className="pl-scatter-plot" aria-label={labelOf[metric]+'与相分离分数散点图'} fontSize="12" fill={ink}>
        <rect width="590" height="300" fill={paper}/>
        <text x="14" y="17" fontSize="12">catGRANULE</text>
        {Array.from({length:6},(_,i)=>i/5).map((v,i)=><g key={i}>
          <path d={'M62 '+Y(v)+'H553M'+X(v)+' 32V247'} fill="none" stroke={line} strokeDasharray={i?'4 3':'none'}/>
          <text textAnchor="end" x={52} y={Y(v)+4}>{v.toFixed(1)}</text>
          <text textAnchor="middle" x={X(v)} y={266}>{metric==='mean'?v.toFixed(1):v*100+'%'}</text>
        </g>)}
        <text x="306" y="292" textAnchor="middle">{labelOf[metric]}</text>
        <Rectangle r={draft||range} color={blue}/>
        {done.map(r=>{
          const x=X(asNumber(r,metric)),y=Y(r.result.cat.score),on=r===current
          const color=r.p.tax===9606?blue:r.p.tax===10090?teal:lav
          const active=draft?insideRange(draft,asNumber(r,metric),r.result.cat.score):selectedKeys.has(r.key)
          if(!active)return <circle key={r.key} cx={x} cy={y} r={4.5} fill={color} opacity=".17" pointerEvents="none"/>
          return <g key={r.key} tabIndex="0" role="button" aria-pressed={r.key===selected} aria-label={nameOf(r.p)+' '+labelOf[metric]+' '+fmt(asNumber(r,metric))+' catGRANULE '+fmt(r.result.cat.score)}
            onPointerEnter={()=>point(r.key)} onPointerLeave={()=>point('')} onFocus={()=>choose(r.key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(r.key)}}} onClick={()=>choose(r.key)}>
            {on&&<circle cx={x} cy={y} r="11" fill={color} fillOpacity=".16" stroke={color}/>}
            <circle cx={x} cy={y} r={on?6:5.5} fill={color} fillOpacity={on?1:.83} stroke={paper} strokeWidth="1.25"/>
            <title>{nameOf(r.p)+' · '+fmt(asNumber(r,metric))+' / '+fmt(r.result.cat.score)}</title>
          </g>
        })}
        {current&&!draft&&<g pointerEvents="none">
          <text x={Math.max(62,Math.min(550,X(asNumber(current,metric))+(asNumber(current,metric)>.50?-13:13)))} y={Math.max(23,Y(current.result.cat.score)-12)} textAnchor={asNumber(current,metric)>.50?'end':'start'} fontWeight="700" fontSize="13" paintOrder="stroke" strokeWidth="4" stroke={paper}>{current.p.gene.slice(0,15)}{peers.length>1?' ×'+peers.length:''}</text>
        </g>}
      </svg>
      <div className="pl-inline wrap pl-small"><span className="pl-dot blue"/>人 <span className="pl-dot green"/>小鼠 <span className="pl-dot purple"/>自定义或其他 · {draft?'框内 '+pending+' 条':'从空白处拖动框选，或点范围按钮'}</div>
    </section>
    {current&&<aside className="pl-card pl-selected-batch">
      <div className="pl-between"><span className="pl-minititle">当前蛋白</span><Role r={current.p}/></div>
      <h2>{current.p.gene}</h2><p className="pl-muted">{current.p.source==='input'?'自定义序列':current.p.id+' · '+taxText(current.p.tax)} · {num(current.p.n)} aa</p>
      {peers.length>1&&<div className="pl-peers"><span>同坐标 {peers.length} 条</span>
        <Filter label="切换重叠蛋白" value={current.key} onChange={k=>{point('');choose(k)}} options={peers.map((r,i)=>[r.key,(i+1)+' · '+nameOf(r.p)])}/>
      </div>}
      <div className="pl-data-pair">
        <div><span>{labelOf[metric]}</span><b>{metric==='mean'?fmt(asNumber(current,metric)):pct(asNumber(current,metric))}</b></div>
        <div><span>catGRANULE</span><b>{fmt(current.result.cat.score)}</b></div>
        <div><span>无序区数量</span><b>{current.result.v3.spans.length}</b></div>
        <div><span>净电荷 / 残基</span><b>{fmt(current.result.full.ncpr)}</b></div>
      </div>
      <p className="pl-note">按默认无序区规则比较。PSAP 仅对照固定人类参考集合，不随本批输入重新归一化。</p>
      <Btn kind="outline" onClick={()=>open(current)}>查看序列图谱 <ArrowRight size={15}/></Btn>
    </aside>}
    {dialog&&<BoundsDialog name={labelOf[metric]} value={range} apply={apply} close={()=>show(false)} count={matches}/>}
  </div>
}
export function Batch(){
  const {state,set,pop,catalog,addMany,runBatch,stopBatch,running,open,notice}=useLens()
  const [sort,order]=useState(''),[up,ascending]=useState(false),[selected,choose]=useState(''),[confirm,ask]=useState(false)
  const {batch}=state
  const [show,switchChart]=useState('scatter'),[metric,updateMetric]=useState('idr'),[bounds,apply]=useState(null)
  const done=batch.filter(item=>item.result),bad=batch.filter(item=>!item.result&&item.error),pending=batch.length-done.length
  const n=batch.reduce((s,x)=>s+x.p.n,0)
  const ordered=useMemo(()=>{
    if(!sort)return batch
    return [...batch].sort((a,b)=>{
      const x=asNumber(a,sort),y=asNumber(b,sort)
      if(x===undefined||y===undefined)return x===y?0:x===undefined?1:-1
      return (x-y)*(up?1:-1)
    })
  },[batch,sort,up])
  const matches=bounds?ordered.filter(i=>i.result&&insideRange(bounds,asNumber(i,metric),i.result.cat.score)):[]
  const range=matches.length?bounds:null
  const items=range?matches:ordered
  const ready=items.filter(i=>i.result)
  const visible=range?matches:done
  const current=visible.find(i=>i.key===selected)?.key||visible[0]?.key
  const change=k=>{updateMetric(k);apply(null)}
  const example=()=>{apply(null);addMany(demoIds.map(k=>catalog.byId.get(k)))}
  const sortBtn=(name,label)=><button className="pl-sort" onClick={()=>{order(name);ascending(sort===name?!up:false)}}>{label}{sort===name?up?<ArrowUp size={13}/>:<ArrowDown size={13}/>:<ArrowUpDown size={12}/>}</button>
  return <>
    <Header icon={ChartNoAxesCombined} title="批量比较" sub="比较多条蛋白的无序区与相分离倾向，点选散点或表格行查看同一条结果。">
      <Btn icon={Plus} onClick={()=>{apply(null);pop('batch')}}>添加蛋白</Btn>
      {batch.length>0&&<Btn icon={Download} onClick={()=>{exportList(items);notice('已导出 '+items.length+' 条记录，包含完成状态。')}}>{range?'导出所选 CSV':'导出 CSV'}</Btn>}
    </Header>
    {!batch.length?<section className="pl-card pl-empty-batch"><Empty icon={ChartScatter} title="添加一组蛋白，开始比较" action={<div className="pl-inline wrap">
      <Btn icon={ClipboardPaste} kind="primary" onClick={()=>pop('batch')}>导入编号或 FASTA</Btn>
      <Btn icon={FlaskConical} onClick={example}>载入 16 条示例</Btn>
    </div>}>支持人和小鼠审阅编号，以及自定义序列。每批最多 120 条、合计 200,000 aa。所有预测在本地完成。</Empty></section>:
    <>
      <div className="pl-card pl-batch-status"><div><strong>已完成 {done.length} / {batch.length}</strong><span>{num(n)} aa{bad.length?' · '+bad.length+' 条待核对':''}</span>
        <div className="pl-meter"><i style={{width:pct(done.length/batch.length)}}/></div>
      </div><div className="pl-inline wrap">
        {!!done.length&&<Choices label="批量可视化" value={show} onChange={switchChart} choices={[['scatter','散点图'],['profiles','轨道对照']]}/>}
        <Btn sm disabled={running} onClick={example}>加入示例</Btn>
        <Btn sm icon={Trash2} onClick={()=>ask(true)}>清空</Btn>
        {running?<Btn icon={Square} onClick={stopBatch}>停止分析</Btn>:<Btn icon={pending?Play:Check} kind="primary" disabled={!pending} onClick={runBatch}>{!pending?'已全部完成':bad.length===pending?'重试未完成项':'分析 '+pending+' 条'}</Btn>}
      </div></div>
      {range&&<div className="pl-band-info pl-between wrap">
        <div className="pl-inline wrap" role="status"><b>已选 {items.length} / {done.length} 条</b><span>{rangeName(labelOf[metric],range)}</span></div>
        <Btn sm onClick={()=>apply(null)}>清除范围</Btn>
      </div>}
      {!!done.length&&(show==='profiles'?<Profiles items={ready} selected={current} choose={choose}/>:<Distribution {...{done,choose,metric,change,range,apply,visible}} selected={current}/>)}
      <section className="pl-card pl-batch-list"><div className="pl-between wrap"><h2><TableProperties size={18}/>比较明细 <span className="pl-count">{items.length}</span></h2>
        <span className="pl-small">点击列名排序 · 点击蛋白名打开分析</span></div>
        <div className="pl-tablebox"><table><thead><tr><th>蛋白</th><th>{sortBtn('n','长度')}</th><th>{sortBtn('idr','无序区覆盖')}</th><th>{sortBtn('cat','catGRANULE')}</th><th>{sortBtn('psap','PSAP')}</th><th>{sortBtn('low','低复杂度')}</th><th>角色参照</th><th aria-label="移除"/></tr></thead>
          <tbody>{items.map(r=><tr key={r.key} className={r.key===current?'chosen':''} onClick={()=>choose(r.key)}>
            <td><button className="pl-member-name" onClick={e=>{e.stopPropagation();open(r)}}>{r.p.gene} <ArrowRight size={13}/></button>
              <small>{r.p.source==='input'?'自定义':r.p.id+' · '+taxText(r.p.tax)}</small></td>
            <td>{num(r.p.n)}</td>
            {r.result?<>
              <td><div className="pl-num-bar"><span className="pl-meter">{r.result.v3.spans.map(([a,b],i)=><i key={i} style={{left:pct(a/r.p.n,4),width:pct((b-a)/r.p.n,4)}}/>)}</span>{pct(r.result.summary.idr)}</div></td>
              <td><div className="pl-num-bar violet"><span className="pl-meter"><i style={{width:pct(r.result.cat.score)}}/></span>{fmt(r.result.cat.score)}</div></td>
              <td title={r.p.psap?'固定人类集合第 '+num(r.p.psap[1])+' 名':'此项不适用'}>{fmt(r.p.psap?.[0],4)}</td>
              <td>{pct(r.result.summary.low)}</td>
            </>:<td colSpan="4" className={r.error?'pl-warn':'pl-small'}>{r.error||'等待分析'}</td>}
            <td>{r.p.role?<Role r={r.p}/>:'—'}</td>
            <td><Action label={'移除 '+r.p.gene} icon={X} disabled={running} onClick={e=>{e.stopPropagation();if(range&&matches.length===1)apply(null);set({batch:batch.filter(x=>x.key!==r.key)})}}/></td>
          </tr>)}</tbody></table></div>
        <p className="pl-note">CSV 不含原始序列。参考角色来自 PPMC-lab 整理集。无序分数和相分离分数按各自方法解释。</p>
      </section>
    </>}
    {confirm&&<Modal title="清空比较列表" close={()=>ask(false)} footer={<><Btn onClick={()=>ask(false)}>保留</Btn><Btn kind="danger" onClick={()=>{stopBatch();apply(null);choose('');set({batch:[]});ask(false)}}>清空列表</Btn></>}>将移除列表中的 {batch.length} 条蛋白。最近分析和已导出的文件保留。</Modal>}
  </>
}
