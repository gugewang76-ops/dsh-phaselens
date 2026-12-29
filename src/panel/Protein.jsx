import {Review} from './Review.jsx'
import React,{useState,useMemo,useRef} from 'react'
import {Search,ChevronRight,ArrowUpRight,ClipboardPaste,Dna,ArrowRightLeft,FileDown,ArrowRight,ScanLine,Layers,SlidersHorizontal,Check,X,Cloud,Focus,FileUp,ShieldCheck,ZoomIn} from 'lucide-react'
import {Btn,Action,Ext,Role,CopyButton,Tax,Modal,Choices,Alert,fmt,pct,num,textRange,useDismiss,speciesOf,useLens} from './UI.jsx'
import {search,publicIdentifier,isIsoform,taxText,taxLatin,roleHint} from '../core/library.js'
import {uniUrl,matchRemote,externalMarks,combinePapers} from '../core/references.js'
import {describeRange,highlightSpans,spanLength,parseImported,numbers} from '../core/sequences.js'
import {fitSpan} from '../core/geometry.js'
import {distribution} from '../core/population.js'
import {Reference,Spark} from './Reference.jsx'
import {Plot} from './Plot.jsx'
import {Evidence} from './Evidence.jsx'
import {saveText} from './reports.js'
const examples=[['Q13283','G3BP1'],['P35637','FUS'],['P06748','NPM1'],['P04637','TP53'],['Q13148','TDP-43'],['P69905','HBA1']]
export function Finder(){
  const {catalog,state,set,pop,open,job,io,getPublic,notice}=useLens()
  const [q,write]=useState(''),[shown,show]=useState(false),[cursor,select]=useState(null)
  const region=useRef(null),input=useRef(null)
  const options=useMemo(()=>isIsoform(q.trim().toUpperCase())?[]:search(catalog,q,state.searchTax,9),[catalog,q,state.searchTax])
  const exactQ=q.trim().toUpperCase()
  const ambiguous=options.length>1&&options[0].id!==exactQ&&options.filter(p=>p.names.includes(exactQ)).length>1
  const idx=cursor??(ambiguous?-1:0)
  const ask=io.online&&publicIdentifier(exactQ)&&!catalog.byId.has(exactQ)
  const has=q.trim().length>0
  useDismiss(region,shown,()=>show(false))
  const change=v=>{write(v);select(null);show(true)}
  function submit(r){
    if(r){show(false);write('');open(r);return}
    input.current.focus()
    show(true)
    if(ambiguous&&idx<0)notice('有多个同名条目，请点选或用方向键选择物种和编号。')
    if(!has)notice('输入基因名或 UniProt 编号，或从示例开始。')
  }
  return <section ref={region} className="pl-finder">
    <div className="pl-search-bg" aria-hidden="true"><svg viewBox="0 0 420 130" width="420" height="130" fill="none">
      <g stroke="currentColor">{[0,1,2].map(i=><path key={i} d={'M10 '+(118+i*7)+' C100 '+(27+i*7)+' 122 '+(138+i*7)+' 211 '+(55+i*7)+' S341 '+(82+i*7)+' 427 '+(17+i*7)} opacity={.65-i*.1}/>)}
        {[ [188,75,13],[226,45,7],[319,37,56],[319,37,48],[369,96,13],[266,104,20],[100,83,5],[349,16,9] ].map(([x,y,r],i)=><circle key={i} cx={x} cy={y} r={r}/>)}</g></svg></div>
    <div className="pl-search-top">
      <div className="pl-combo">
        <div className="pl-searchfield"><Search size={18}/>
          <input ref={input} role="combobox" aria-controls="pl-candidates" aria-expanded={shown&&has} aria-autocomplete="list" aria-activedescendant={shown&&options[idx]?'pl-s-'+idx:undefined} value={q} autoComplete="off" spellCheck={false}
            aria-label="按基因、别名、UniProt 编号查蛋白" placeholder="基因、别名或 UniProt ID" onChange={e=>change(e.target.value)} onFocus={()=>show(true)}
            onKeyDown={e=>{
              if(e.nativeEvent.isComposing)return
              if(e.key==='Enter'){e.preventDefault();submit(options[idx])}
              if(['ArrowDown','ArrowUp'].includes(e.key)&&options.length){
                e.preventDefault();show(true)
                const j=((idx<0&&e.key==='ArrowUp'?0:idx)+(e.key==='ArrowDown'?1:-1)+options.length)%options.length
                select(j);document.getElementById('pl-s-'+j)?.scrollIntoView({block:'nearest'})
              }
            }}/>
          {q&&<Action label="清除搜索" icon={X} onClick={()=>{change('');input.current?.focus()}}/>}
          <Tax value={state.searchTax} onChange={v=>{set({searchTax:v});select(null);show(true)}}/>
        </div>
        {shown&&has&&<div className="pl-candidates" id="pl-candidates" role="listbox" aria-label="匹配蛋白">
          {options.length?<>{ambiguous&&<div className="pl-choose-id" role="presentation">多个同名条目，请选择物种和编号</div>}{options.map((p,i)=><button key={p.id} role="option" aria-selected={idx===i} className={i===idx?'current':''} id={'pl-s-'+i} onMouseMove={()=>{if(!ambiguous)select(i)}} onClick={()=>submit(p)}>
            <span className="pl-candidate-title"><strong>{p.gene}</strong><span>{p.id}</span></span>
            <span className="pl-candidate-name">{p.title}</span><span className="pl-tag grey">{taxText(p.tax)}</span><small>{num(p.n)} aa</small><ChevronRight size={15}/></button>)}</>:
            <div className="pl-no-match"><b>{isIsoform(exactQ)?'异构体与主序列分别分析':'当前本地库没有匹配项'}</b>
              {ask?<><p>将只发送公开编号 {exactQ} 至 rest.uniprot.org，按当前在线版本读取序列。</p><Btn sm icon={Cloud} onClick={()=>{show(false);getPublic(exactQ)}}>联网查 UniProt</Btn></>:<p>可切换物种或核对编号。未收录的序列可直接输入分析。</p>}
              <Btn sm onClick={()=>{show(false);pop('input')}}>输入序列</Btn></div>}
        </div>}
      </div>
      <Btn kind="primary" icon={Search} disabled={!!job} onClick={()=>submit(options[idx])}>查蛋白</Btn>
      <Btn kind="outline" icon={ClipboardPaste} onClick={()=>{show(false);pop('input')}}>输入序列</Btn>
    </div>
    <div className="pl-examples"><span>示例</span>{examples.map(([id,label])=><button key={id} className={state.active.key===id?'active':''} onClick={()=>{write('');show(false);open(catalog.byId.get(id))}}>{label}</button>)}<small><ShieldCheck size={14}/>本地分析</small></div>
  </section>
}
function Metrics({p,d,spans,spec,settings,jump,reference}){
  const {catalog}=useLens()
  const coverage=spanLength(spans)/p.n
  const pop=p.source==='catalog'?distribution(p.tax,'cat',d.cat.score):null
  return <div className="pl-metrics">
    <button className="pl-metric blue" onClick={settings} title="查看区段规则">
      <span>无序区覆盖率 <SlidersHorizontal size={13}/></span><strong>{pct(coverage)}</strong><small>{spans.length} 段 · {spec.auto?'V3 默认区段':'自定筛选'}</small>
      <span className="pl-meter">{spans.map(([a,b],i)=><i key={i} style={{left:pct(a/p.n,4),width:pct((b-a)/p.n,4)}}/>)}</span>
    </button>
    <button className="pl-metric purple" onClick={reference} title={pop?'查看参考分布 · '+num(pop.atLeast)+' / '+num(pop.n)+' 条达到或超过当前分数':'与人或小鼠参考集比较'}>
      <span>相分离倾向 <ChevronRight size={14}/></span><strong>{fmt(d.cat.score)}</strong><small>catGRANULE 2.0<span className="pl-ref-label"> · {pop?'参考分布':'序列'}</span></small>
      {pop?<Spark s={pop}/>:<span className="pl-meter"><i style={{width:pct(d.cat.score)}}/></span>}
    </button>
    <button className="pl-metric amber" onClick={()=>p.psap?reference():jump('methods')} title={p.psap?'原始分数 '+fmt(p.psap[0],5)+'，同分取平均名次':'PSAP 仅在固定的人类参考集中比较'}>
      <span>PSAP 参考排名 <ArrowUpRight size={14}/></span>
      {p.psap?<><strong>{num(p.psap[1])}<em> / 20,372</em></strong><small>人类固定集 · {fmt(p.psap[0],4)}</small></>:
      <><strong className="text">不适用</strong><small>{p.source==='input'?'未关联公开条目':p.tax!==9606?'限固定人类集合':'未纳入固定集合'}</small></>}
    </button>
    <button className="pl-metric teal" onClick={()=>jump(p.source==='catalog'?'go':p.source==='input'?'properties':'online')} title={p.source==='catalog'?'查看离线 GO 定位记录':p.source==='input'?'查看理化性质':'查在线数据库'}>
      <span>凝聚体相关定位 <ChevronRight size={14}/></span>
      {p.source!=='catalog'?<><strong className="text">未关联</strong><small>限本地审阅条目</small></>:<><strong>{p.sites.length}<em> 个术语</em></strong>
      <small>{p.sites.map(i=>catalog.terms[i].name).join('、')||'所选 GO 术语未命中'}</small></>}
    </button>
  </div>
}
function Aside({p,d,range,choose,focus,spans,spec,settings,jump,dis}){
  const {catalog,atlasOf,io}=useLens()
  const [all,show]=useState(false)
  const summary=useMemo(()=>range?describeRange(p.seq,d,range):null,[range,p,d])
  if(range){
    const [a,b]=range
    const hits=[...p.marks,...dis].filter(m=>m.a<=b&&m.b>=a)
    const cut=p.seq.slice(a-1,b)
    return <aside className="pl-card pl-reader">
      <div className="pl-between"><h2><Focus size={18}/>选区解读</h2><Action label="关闭选区" icon={X} onClick={()=>choose(null)}/></div>
      <div className="pl-reader-range"><strong>{textRange(range)}</strong><span>{num(summary.n)} aa</span></div>
      <div className="pl-cut"><code>{cut.length>102?cut.slice(0,50)+'…'+cut.slice(-50):cut}</code><CopyButton value={cut} label="复制选区序列"/></div>
      <div className="pl-data-pair">
        {[[fmt(summary.v3.mean),'平均无序分数'],[pct(summary.v3.fraction),'无序分数 ≥ 0.5'],[fmt(summary.cat.mean),'局部曲线均值'],[fmt(summary.ncpr),'每残基净电荷']].map(([v,k])=><div key={k}><span>{k}</span><b>{v}</b></div>)}
      </div>
      <div className="pl-between"><h3>重叠注释 · {hits.length}</h3>{hits.length>0&&<button className="pl-link" onClick={()=>jump('features')}>详情</button>}</div>
      {hits.slice(0,3).map((m,i)=><div className="pl-cut-mark" key={i}><span>{textRange([m.a,m.b])}</span><span>{m.note||m.label}</span></div>)}
      {!hits.length&&<p className="pl-muted">已收录的注释未覆盖此处。</p>}
      <div className="pl-reader-foot"><Btn sm icon={ZoomIn} onClick={()=>focus(range)}>放大选区</Btn><Btn sm onClick={()=>jump('sequence')}>查看序列</Btn></div>
    </aside>
  }
  return <aside className="pl-card pl-reader">
    <div className="pl-between"><h2><ScanLine size={18}/>无序区 <span className="pl-count">{spans.length}</span></h2>
      <button className="pl-link" onClick={settings}><SlidersHorizontal size={14}/>{spec.auto?'区段规则':'自定规则'}</button></div>
    <div className="pl-regions">{spans.slice(0,all?spans.length:3).map(([a,b],i)=>{
      const stats=numbers(d.v3.scores,a,b)
      return <button key={i} onClick={()=>choose([a+1,b])}>
        <span className="pl-between"><span className="pl-inline"><b>{textRange([a+1,b])}</b><small>{num(b-a)} aa</small></span><ChevronRight size={15}/></span>
        <span className="pl-inline pl-seg-stat"><span className="pl-seg-bar"><i style={{left:pct(a/p.n,4),width:pct((b-a)/p.n,4)}}/></span><small>均值 {fmt(stats.mean)}</small></span>
      </button>
    })}
    {spans.length===0&&<p className="pl-muted">当前规则未检出连续无序区。仍可沿图查看各残基分数。</p>}</div>
    {spans.length>3&&<button className="pl-link" onClick={()=>show(!all)}>{all?'收起':'查看其余 '+(spans.length-3)+' 段'}</button>}
    <div className="pl-reader-line"><span>逐残基分数 ≥ 0.5</span><b>{pct(d.summary.fraction)}</b></div>
    <div className="pl-reader-lower"><h3><Layers size={16}/>相分离与定位证据</h3>
      {p.source==='catalog'?<>
      <div className="pl-inline wrap"><Role r={p} empty/>{p.sites.slice(0,2).map(i=><button key={i} className="pl-chip" onClick={()=>atlasOf(i,p.tax)}>{catalog.terms[i].name}</button>)}</div>
      <p>{p.role?roleHint[p.role]+'。':'整理集没有收录此条目的角色。'}定位本身不能证明驱动相分离。</p>
      <div className="pl-inline wrap pl-evidence-links"><button className="pl-link" onClick={()=>jump('go')}>查看定位依据 <ArrowRight size={14}/></button>
      {io.online&&<button className="pl-link" onClick={()=>jump('online')}><Cloud size={14}/>跨库检索</button>}</div></>:
      p.source==='input'?<p>此序列未关联数据库。拖选图谱可以查看片段组成和逐位分数。</p>:<button className="pl-link" onClick={()=>jump('online')}>选择在线数据库 <ArrowRight size={14}/></button>}
    </div>
  </aside>
}
function Rules({spec,setSpec,close}){
  const [draft,set]=useState(spec)
  return <Modal title="无序区的划分规则" close={close} icon={SlidersHorizontal} footer={<><Btn onClick={close}>取消</Btn><Btn kind="primary" onClick={()=>{setSpec(draft);close()}}>应用到图谱</Btn></>}>
    <Choices label="区段模式" choices={[[true,'metapredict V3 默认'],[false,'连续阈值筛选']]} value={draft.auto} onChange={auto=>set({...draft,auto})}/>
    {draft.auto?<p>沿用模型配套的区段算法。先平滑逐位分数，再按 0.5 阈值、最短区段参数 12、间隙闭合参数 10 和短折叠区规则划分。区段内可以含少数低分残基。</p>:
    <><p>直接在 V3 逐位分数上筛选连续命中范围。这是自定义统计，仅改变显示区段。</p>
      <label className="pl-range-setting">最低分数 <input type="range" min=".1" max=".9" step=".05" value={draft.limit} onChange={e=>set({...draft,limit:+e.target.value})}/><b>{fmt(draft.limit,2)}</b></label>
      <label className="pl-range-setting">最少连续 <input type="range" min="1" max="100" value={draft.min} onChange={e=>set({...draft,min:+e.target.value})}/><b>{draft.min} aa</b></label></>}
    <Alert>覆盖率按最终区段的残基总数除以全长计算。逐残基分数 ≥ 0.5 的比例独立统计，始终保留。</Alert>
  </Modal>
}
function ImportLine({p,close,apply,current}){
  const [name,setName]=useState(''),[raw,set]=useState(''),[error,fail]=useState('')
  const add=()=>{
    try{
      if(!name.trim())throw Error('请标注算法及版本。')
      apply({name:name.trim(),values:parseImported(raw,p.seq)})
      close()
    }catch(e){fail(e.message)}
  }
  return <Modal title="导入逐残基曲线" close={close} icon={FileUp} footer={<>{current&&<Btn kind="danger" onClick={()=>{apply(null);close()}}>移除当前曲线</Btn>}<Btn onClick={close}>取消</Btn><Btn kind="primary" onClick={add}>核对并叠加</Btn></>}>
    <p>导入已获准使用的 0–1 分数，例如整理后的 IUPred 或 FuzDrop 结果。三列依次为 1 起始位置、单字母氨基酸、分数。每位一行，空格、逗号或制表符分隔。核对整条序列后叠加。</p>
    <label className="pl-field">算法与版本<input className="pl-text" data-focus placeholder="如 IUPred3 · long" value={name} maxLength={36} onChange={e=>setName(e.target.value)}/></label>
    <label className="pl-field">数据（{p.n} 行）<textarea className="pl-text" placeholder={'position\tAA\tscore\n1\t'+p.seq[0]+'\t0.54\n…'} value={raw} onChange={e=>{set(e.target.value);fail('')}}/></label>
    <div className="pl-inline wrap"><input type="file" aria-label="选择曲线表格" accept=".tsv,.csv,.txt" onChange={async e=>{
      const f=e.target.files[0];if(!f)return
      if(f.size>6e6)return fail('文件超过 6 MB。')
      try{set(await f.text());fail('')}catch{fail('无法读取文件。')}
    }}/><button className="pl-link" onClick={()=>saveText('PhaseLab-curve-template.tsv','position\tAA\tscore\n'+[...p.seq].map((aa,i)=>(i+1)+'\t'+aa+'\t').join('\n'))}>下载此序列模板</button></div>
    {error&&<Alert kind="error">{error}</Alert>}
  </Modal>
}
export function Protein(){
  const {state,set,pop,addMany,notice,go}=useLens()
  const {p,result:d,key,error}=state.active
  const [modal,display]=useState(null)
  const base=useMemo(()=>({selection:null,view:[1,p.n],spec:{auto:true,limit:.5,min:12},custom:null}),[p])
  const {selection,view,spec,custom}=state.views[key]||base
  const keep=patch=>set(s=>({views:{...s.views,[key]:{...(s.views[key]||base),...patch}}}))
  const select=selection=>keep({selection}),setView=view=>keep({view})
  const setSpec=spec=>keep({spec}),imported=custom=>keep({custom})
  const svgRef=useRef(),evidenceRef=useRef()
  const exists=state.batch.some(i=>i.key===key)
  const live=useMemo(()=>state.live[key]||{},[state.live,key])
  const dis=useMemo(()=>externalMarks(p,live),[p,live])
  const af=matchRemote(p,live.af)?live.af.rows[0].plddt:null
  const extra=useMemo(()=>({dis,af,custom,limit:spec.auto?.5:spec.limit}),[dis,af,custom,spec])
  const spans=useMemo(()=>d?highlightSpans(d,spec):[],[d,spec])
  const records=useMemo(()=>combinePapers(p,live),[p,live])
  const selectRange=r=>{select(r);if(r&&(r[1]<view[0]||r[0]>view[1]))setView([1,p.n])}
  const focus=r=>{select(r);setView(fitSpan(r,p.n))}
  const jump=page=>{
    if(page==='methods'){go('methods',{library:{q:'',group:'all'}});return}
    set({evidence:page})
    requestAnimationFrame(()=>evidenceRef.current?.scrollIntoView({block:'start',behavior:'smooth'}))
  }
  const onExport=(first='summary')=>pop({type:'export',first,p,d,spans,spec,view,selection,svg:svgRef.current,records,custom,live,tracks:state.tracks})
  return <div className="pl-protein">
    <Finder/>
    <div className="pl-identity">
      <div className="pl-main-id"><div className="pl-heading-icon"><Dna size={22}/></div><div>
        <div className="pl-line-title"><h1>{p.gene}</h1>{p.source==='input'?<span className="pl-tag grey">自定义序列</span>:
          <><Ext href={uniUrl(p.id)}>{p.id}</Ext><CopyButton value={p.id} label="复制 UniProt 编号"/><span className="pl-tag grey" title={taxLatin(p.tax)}>{speciesOf(p)}</span></>}
          <span className="pl-inline pl-length">{num(p.n)} aa</span>
        </div>
        <p title={p.title}>{p.source==='input'?p.title||'仅在当前会话分析':p.title}</p>
      </div></div>
      <div className="pl-inline pl-id-actions">
        <Btn icon={exists?Check:ArrowRightLeft} disabled={!!error&&!exists} onClick={()=>exists?go('batch'):addMany([state.active],false)}>{exists?'已加入比较':'加入比较'}</Btn>
        <Btn icon={FileDown} kind="primary" onClick={()=>onExport()}>导出结果</Btn>
      </div>
    </div>
    {p.match===-1&&<Alert kind="warn">整理集与当前 UniProt 序列不同。角色仅按编号查阅，没有映射旧版序列位置。</Alert>}
    {p.source==='remote'&&<Alert>这是本次从 UniProtKB 读取的在线条目，与内置索引分开显示。{isIsoform(p.id)?'已核对异构体编号，不沿用主序列的注释或排名。':''}</Alert>}
    {error?<Alert kind="warn">{error} 保留可查的参考资料，未生成预测曲线。</Alert>:<>
      <Metrics {...{p,d,spans,spec,jump}} reference={()=>display('reference')} settings={()=>display('rules')}/>
      <Review p={p} d={d} spec={spec} focus={r=>{
        focus(r)
        requestAnimationFrame(()=>svgRef.current?.closest('.pl-workbench')?.scrollIntoView({block:'nearest'}))
      }}/>
      <section className="pl-workbench" id="pl-chart">
        <Plot {...{p,d,spans,selection,view,setView,extra,svgRef}} setSelection={selectRange} importLine={()=>display('import')} onExport={()=>onExport('svg')}/>
        <Aside {...{p,d,spans,spec,jump,focus,dis}} range={selection} choose={selectRange} settings={()=>display('rules')}/>
      </section>
      <p className="pl-caption"><ShieldCheck size={14}/>分数用于比较模型倾向。局部曲线按全长分数缩放，不能解读为每个位点独立发生相分离的概率。</p>
    </>}
    <div ref={evidenceRef} className="pl-evidence-wrap">
      <Evidence {...{p,d,keyId:key,selection,spans,live,records,dis,jump}} pick={r=>{if(!d)return;focus(r);svgRef.current?.closest('.pl-workbench')?.scrollIntoView({block:'start',behavior:'smooth'})}}/>
    </div>
    {modal==='reference'&&<Reference {...{p,d,spec}} close={()=>display(null)} methods={()=>jump('methods')}/>}
    {modal==='rules'&&<Rules {...{spec,setSpec}} close={()=>display(null)}/>}
    {modal==='import'&&<ImportLine p={p} close={()=>display(null)} current={custom} apply={o=>{imported(o);set({tracks:{...state.tracks,custom:true}});notice(o?'序列逐位核对通过，已添加轨道。':'已移除轨道。')}}/>}
  </div>
}
