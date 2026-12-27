import React,{useState,useMemo,useRef,useEffect} from 'react'
import {Search,Orbit,Cloud,ArrowRight,Plus,Check,ListPlus,Download,Layers,FlaskConical,GitCompareArrows,Globe2} from 'lucide-react'
import {getMembers,compareSets,isIsoform,ROLE,taxText,evidenceMatches,experimental,pmids,roleHint} from '../core/library.js'
import {goUrl,readableMlo,mloNames,stateText,uniUrl} from '../core/references.js'
import {Btn,Action,Ext,Header,Filter,Tax,Choices,Alert,Empty,Pager,Role,num,pct,useLens} from './UI.jsx'
import {originNames,originByCode} from '../core/roles.js'
import {SourceBadges} from './RoleEvidence.jsx'
import {EvidenceFilter} from './Evidence.jsx'
import {saveText,tsv} from './reports.js'
const listSize=12
function SearchBox({value,set,placeholder}){
  return <label className="pl-filterinput"><Search size={16}/><input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={e=>set(e.target.value)}/></label>
}
function Partitions({groups,left,right,which,choose}){
  const scores=[groups.onlyA.length,groups.both.length,groups.onlyB.length]
  const n=scores.reduce((a,b)=>a+b,0)
  return <div className="pl-compare-sets">
    <svg viewBox="0 0 175 100" width={175} height={100} aria-label="集合重叠示意图，圆面积不代表数量" role="img">
      <circle cx="57" cy="50" r="46" fill="var(--accent)" fillOpacity=".13" stroke="var(--accent)"/>
      <circle cx="118" cy="50" r="46" fill="var(--violet)" fillOpacity=".16" stroke="var(--violet)"/>
      <g fill="var(--ink)" fontWeight="650" fontSize="13" textAnchor="middle">{scores.map((n,i)=><text key={i} x={[42,87,133][i]} y={55}>{n}</text>)}</g>
    </svg>
    <div><h3>{left} 与 {right}</h3><p>并集 {num(n)} 个 · 交并比 {n?pct(scores[1]/n):'—'} · 圆仅表示集合关系</p>
      <Choices label="选择交集或差集" value={which} onChange={choose} choices={[['onlyA','仅左侧 '+scores[0]],['both','交集 '+scores[1]],['onlyB','仅右侧 '+scores[2]]]}/></div>
  </div>
}
function LocalAtlas({roles=false}){
  const {state,catalog,setAtlas,open,addMany,notice,io,getPublic}=useLens()
  const {term,tax,query,role,evidence,other,compare,origin}=state.atlas
  const [page,turn]=useState(1),[termQ,filter]=useState(''),[which,pick]=useState('both')
  const adjust=patch=>{setAtlas(patch);turn(1)}
  const left=roles?'llps':term
  const compareOn=!roles&&compare
  const opts=useMemo(()=>({tax,evidence:roles?'':evidence,role,q:query,extended:roles,origin:roles?origin:''}),[tax,evidence,roles,role,query,origin])
  const A=useMemo(()=>getMembers(catalog,left,opts),[catalog,left,opts])
  const B=useMemo(()=>compareOn?getMembers(catalog,other,opts):[],[catalog,other,opts,compareOn])
  const groups=useMemo(()=>compareSets(A,B),[A,B])
  const focused=catalog.terms[term]
  const all=(compareOn?groups[which]:A)
  const rows=useMemo(()=>[...all].sort((a,b)=>a.names[0].localeCompare(b.names[0],'en')||a.tax-b.tax),[all])
  const groupRows=useMemo(()=>roles?Object.entries(ROLE).map(([key,title])=>({key,title,desc:roleHint[key],n:getMembers(catalog,'llps',{tax,role:key,origin,extended:true}).length})):
    catalog.groups.map(t=>({key:t.i,title:t.name,desc:t.en,code:t.code,alias:t.alias,n:getMembers(catalog,t.i,{tax,evidence}).length})),[catalog,tax,roles,evidence,origin])
  const cap=Math.max(...groupRows.map(t=>t.n),1)
  const menus=groupRows.filter(t=>[t.title,t.desc,t.code,t.alias].join(' ').toLowerCase().includes(termQ.trim().toLowerCase()))
  const current=Math.max(1,Math.min(page,Math.ceil(rows.length/listSize)))
  const visible=rows.slice((current-1)*listSize,current*listSize)
  const title=roles?ROLE[role]||'全部角色与对照':focused.name
  const selected=roles?role:term
  const ids=new Set(state.batch.map(x=>x.key))
  const evidenceFor=r=>r.go.filter(g=>!g.negative&&evidenceMatches(g,evidence)&&(g.i===term||compareOn&&g.i===other))
  const exportRows=()=>{
    const data=rows.map(r=>{
      const ev=roles?[]:evidenceFor(r)
      return [r.id,r.gene,r.tax||'',r.n,r.version,r.role||'',r.referenceOnly?'id_only':r.role?r.match===1?'exact':'version_mismatch':'',
        [...new Set(ev.map(x=>catalog.terms[x.i].code))].join('|'),[...new Set(ev.map(x=>x.code))].join('|'),
        [...new Set(ev.flatMap(x=>pmids(x.ref)))].join('|'),compareOn?which:'',roles?'':focused.code,compareOn?catalog.terms[other].code:'',
        r.referenceOnly?'PPMC-lab 94728fa length only':'UniProtKB 2026_04 CC BY 4.0','PPMC-lab 94728fa MIT',roles?'':'GO 2026-08-05 CC BY 4.0 10.5281/zenodo.21844811',r.roleLength,r.sourceLabels?.map(x=>x+'='+originByCode[x]).join('|')]
    })
    saveText('PhaseLens-'+(roles?'LLPS':focused.code.replace(':','-'))+'-members.tsv',tsv([['UniProt','Gene','Taxon','AA','Sequence_version','Reference_class','Sequence_match','GO_matches','GO_evidence','PMID','Set','Left','Right','Sequence_source','Role_source','GO_source','Role_snapshot_length','PPMC_groups'],...data]))
    notice('已导出当前筛选的 '+num(rows.length)+' 个成员')
  }
  return <>
    <div className="pl-atlas-layout">
      <aside className="pl-card pl-site-list">
        <div className="pl-between"><h2>{roles?'分类参照':'细胞组分'}</h2><span className="pl-count">{groupRows.length}</span></div>
        {!roles&&<SearchBox value={termQ} set={filter} placeholder="名称或 GO 编号"/>}
        <div className="pl-sites">
          {roles&&<button className={!role?'chosen':''} onClick={()=>adjust({role:''})}><span className="pl-between"><strong>全部记录</strong><b>{num(groupRows.reduce((s,r)=>s+r.n,0))}</b></span></button>}
          {menus.map(t=><button key={t.key} className={selected===t.key?'chosen':''} onClick={()=>{
            if(roles)adjust({role:t.key})
            else {adjust({term:t.key,other:t.key===other?term:other,query:''});pick('both')}
          }}>
            <span className="pl-between"><strong>{t.title}</strong><b>{num(t.n)}</b></span>
            <small>{roles?t.key:t.code}</small>
            <span className="pl-meter"><i style={{width:pct(t.n/cap,2)}}/></span>
          </button>)}
          {menus.length===0&&<Empty title="没有匹配的术语" action={<Btn sm onClick={()=>filter('')}>清除搜索</Btn>}/>}
        </div>
      </aside>
      <section className="pl-card pl-members">
        <div className="pl-between wrap"><div>
          <div className="pl-minititle">{roles?'PPMC-lab · LLPS Datasets':'GO · '+focused.code}</div>
          <h2>{title} <span className="pl-count">{num(A.length)}</span></h2>
          {!roles&&<Ext href={goUrl(focused.code)}>{focused.en}</Ext>}
        </div>
        <div className="pl-inline wrap">
          {!roles&&<Btn kind={compareOn?'tint':''} icon={GitCompareArrows} onClick={()=>{adjust({compare:!compare});pick('both')}}>{compareOn?'结束比较':'比较集合'}</Btn>}
          <Btn icon={Download} disabled={!rows.length} onClick={exportRows}>导出成员</Btn>
        </div></div>
        {roles&&<p className="pl-note">{role?roleHint[role]+'。':''}2,876 条记录中有 674 条匹配本地人鼠编号。其他条目仅保留原始基因名、编号、长度和分类。对照组不能作实验阴性结论。</p>}
        <div className="pl-filter-line">
          {roles?<><Filter label="筛选物种" number value={tax} onChange={tax=>adjust({tax})} options={[[0,'全部条目'],[9606,'本地人类'],[10090,'本地小鼠']]}/>
            <Filter label="整理集来源" options={[[ '', '全部来源'],...originNames.map(name=>[name,name])]} value={origin} onChange={origin=>adjust({origin})}/></>:<Tax value={tax} onChange={tax=>adjust({tax})}/>}

          {!roles&&<><EvidenceFilter value={evidence} onChange={evidence=>adjust({evidence})}/>
            <Filter label="筛选角色参照" value={role} onChange={role=>adjust({role})} options={[['','全部角色'],...Object.entries(ROLE)]}/></>}
          <SearchBox value={query} set={query=>adjust({query})} placeholder="筛选成员或编号"/>
        </div>
        {compareOn&&<><div className="pl-inline wrap"><span>第二个集合</span>
          <Filter label="选择第二个集合" number value={other} onChange={other=>{adjust({other});pick('both')}} options={catalog.groups.filter(t=>t.i!==term).map(t=>[t.i,t.name+' · '+t.code])}/></div>
          <Partitions {...{groups,which}} left={focused.name} right={catalog.terms[other].name} choose={k=>{pick(k);turn(1)}}/></>}
        <div className="pl-between wrap"><p className="pl-small">{num(rows.length)} 个主编号 · {roles?'分类标签与位置证据分开解读':'精确 GO 术语，排除 NOT'}</p>
          <Btn sm icon={ListPlus} disabled={!visible.some(p=>p.usable)} onClick={()=>addMany(visible.filter(p=>p.usable))}>本页可计算项加入比较</Btn></div>
        {visible.length?<div className="pl-tablebox">
          <table className="pl-member-table">
            <thead><tr><th>蛋白 · 物种</th><th>长度</th><th>{roles?'整理集来源标签':'定位依据'}</th><th>角色参照</th><th aria-label="比较"></th></tr></thead>
            <tbody>{visible.map(r=>{
              const ev=roles?[]:evidenceFor(r)
              const direct=[...new Set(ev.map(v=>v.code))].sort((a,b)=>Number(experimental.has(b))-Number(experimental.has(a)))
              return <tr key={r.id}><td>
                {r.referenceOnly?<><Ext href={uniUrl(r.id)}>{r.gene}</Ext><small>{r.id} · 物种未核对</small></>:
                  <><button className="pl-member-name" title={r.title} onClick={()=>open(r)}>{r.gene} <ArrowRight size={13}/></button><small>{r.id} · {taxText(r.tax)}</small></>}</td>
                <td className="pl-nowrap">{num(r.n)} aa</td>
                <td>{roles?<SourceBadges r={r}/>:
                  <div className="pl-inline wrap">{direct.slice(0,3).map(k=><span key={k} className={'pl-tag '+(experimental.has(k)?'teal':'grey')}>{k}</span>)}{direct.length>3&&<small>+{direct.length-3}</small>}</div>}</td>
                <td>{r.role?<Role r={r}/>:<span className="pl-small">未收录</span>}</td>
                <td>{r.referenceOnly?(io.online?<Btn sm icon={Cloud} title={'向 rest.uniprot.org 发送 '+r.id} onClick={()=>getPublic(r.id)}>查 UniProt</Btn>:<small>仅索引</small>):<Action label={ids.has(r.id)?r.gene+' 已加入':r.gene+' 加入比较'} icon={ids.has(r.id)?Check:Plus} disabled={!r.usable||ids.has(r.id)} onClick={()=>addMany([r],false)}/>}</td></tr>
            })}</tbody>
          </table>
        </div>:<Empty title="本次条件下没有记录" action={<Btn sm onClick={()=>adjust({query:'',role:'',tax:0,origin:'',evidence:'',compare:false})}>重置筛选</Btn>}/>}
        <Pager page={current} set={turn} total={rows.length} size={listSize}/>
        <p className="pl-note">{roles?'来源标签按 PPMC-lab 固定版本展示。仅索引条目的长度取自历史整理集，当前序列以 UniProt 为准。':'左侧计数按所选物种和证据类别统计，不随右侧的成员搜索或角色筛选改变。'} GO 成员关系不等于直接相分离证据。</p>
      </section>
    </div></>
}
function NetworkAtlas(){
  const {state,catalog,setAtlas,io,open,getPublic}=useLens()
  const {remote,tax,role}=state.atlas
  const [list,change]=useState(null),[result,save]=useState(null),[query,type]=useState('')
  const [pending,wait]=useState(''),[error,warn]=useState('')
  const ctrl=useRef(null)
  useEffect(()=>()=>ctrl.current?.abort(),[])
  const options=list?.rows||Object.keys({...mloNames,[remote]:remote}).map(mlo=>({mlo}))
  const keyword=query.trim().toLowerCase().replaceAll(' ','_')
  const filtered=options.filter(x=>x.mlo.includes(keyword)||readableMlo(x.mlo).toLowerCase().replaceAll(' ','_').includes(keyword))
    .sort((a,b)=>Number(b.mlo===keyword)-Number(a.mlo===keyword)||(b.n??0)-(a.n??0))
  const remoteRole=['driver','component','regulator'].includes(role)?role:''
  function update(patch){ctrl.current?.abort();ctrl.current=null;wait('');setAtlas(patch);save(null);warn('')}
  async function fetchNow(kind,page=1){
    ctrl.current?.abort()
    const c=new AbortController();ctrl.current=c;wait(kind);warn('')
    try{
      const r=await io.online(kind==='list'?{kind}:{kind,tax,role:remoteRole,mlo:remote,page},c.signal)
      if(c.signal.aborted)return
      if(!['ok','empty'].includes(r.state)){warn(stateText[r.state]+'。请重试，或切回内置 GO 数据。');return}
      if(kind==='list')change(r)
      else save(r)
    }catch(e){if(!c.signal.aborted)warn('尚未取得在线结果，请稍后重试。')}
    finally{if(c===ctrl.current)wait('')}
  }
  return <div className="pl-atlas-layout">
    <aside className="pl-card pl-site-list">
      <div className="pl-between"><h2>凝聚体目录</h2><span className="pl-count">{list?num(list.total):'常用'}</span></div>
      <Btn sm icon={Cloud} spin={pending==='list'} disabled={!!pending} onClick={()=>fetchNow('list')}>{list?'刷新':'联网读取完整目录'}</Btn>
      <SearchBox value={query} set={type} placeholder="中英文标签"/>
      <div className="pl-sites">{filtered.map(r=><button key={r.mlo} className={r.mlo===remote?'chosen':''} onClick={()=>update({remote:r.mlo})}>
        <span className="pl-between"><strong>{readableMlo(r.mlo)}</strong>{r.n!==undefined&&<b>{num(r.n)}</b>}</span><small>{r.mlo}</small></button>)}
        {!filtered.length&&<Empty title="当前目录无匹配"/>}
      </div>
    </aside>
    <section className="pl-card pl-members">
      <div className="pl-minititle">MLOsMetaDB · {remote}</div>
      <h2>{readableMlo(remote)}</h2>
      <p className="pl-muted">向 mlos.leloir.org.ar 发送所选标签、物种、角色和页码。左侧在线目录数量为跨物种汇总，右侧查询单独筛选。</p>
      <div className="pl-filter-line">
        <Tax value={tax} global onChange={tax=>update({tax})}/>
        <Filter label="在线角色" value={remoteRole} onChange={role=>update({role})} options={[['','全部角色'],['driver','驱动'],['component','组分'],['regulator','调控']]}/>
        <Btn kind="primary" icon={Cloud} disabled={!!pending} spin={pending==='members'} onClick={()=>fetchNow('members')}>联网查成员</Btn>
        {pending&&<Btn onClick={()=>{ctrl.current?.abort();wait('')}}>取消</Btn>}
      </div>
      {error&&<Alert kind="warn">{error}{result?' 下面保留上次成功查询的页面。':''}</Alert>}
      {!result?<Empty icon={Globe2} title={pending?'正在请求在线资料':'已准备好筛选条件'}>在线专库与 GO 的收录来源不同，成员数可能有差异。选择“联网查成员”后再发送查询。</Empty>:
        <><div className="pl-between wrap"><strong>{num(result.total)} 个匹配 · 已载入第 {result.page} 页</strong><small>{new Date(result.at).toLocaleString('zh-CN')}</small></div>
          {!!result.omittedLinks&&<Alert kind="warn">有 {result.omittedLinks} 个编号不符合已支持的格式。保留原行，不创建跳转。</Alert>}
          {result.rows.length?<div className="pl-tablebox"><table><thead><tr><th>蛋白</th><th>物种</th><th>长度</th><th>涉及来源</th><th>打开</th></tr></thead>
            <tbody>{result.rows.map((r,i)=>{
              const local=catalog.byId.get(r.id)
              return <tr key={r.id+":"+i}><td title={r.title}><strong>{r.gene||r.id}</strong>{isIsoform(r.id)&&<span className="pl-tag grey">异构体</span>}<small>{r.supported?<Ext href={uniUrl(r.id)}>{r.id}</Ext>:r.id}</small></td>
                <td>{r.organism}</td><td>{num(r.n)} aa</td><td>{r.sources.join('、')}</td>
                <td>{!r.supported?'未识别':local?<Btn sm onClick={()=>open(local)}>本地记录</Btn>:<Btn sm icon={Cloud} title={'向 rest.uniprot.org 发送 '+r.id} onClick={()=>getPublic(r.id)}>查 UniProt</Btn>}</td></tr>
            })}</tbody></table></div>:<Empty title="该来源本次未命中"/>}
          <Pager page={result.page} size={result.size} total={result.total} set={n=>fetchNow('members',n)}/>
          <p className="pl-note">角色筛选直接使用来源的检索条件。“涉及来源”指该蛋白在聚合库的总体来源。不同条目的角色可能不同，需按蛋白核对。切换页面仅读取该页。在线整表不随报告导出。</p></>}
    </section>
  </div>
}
export function Atlas(){
  const {state,setAtlas,io}=useLens(),{mode}=state.atlas
  return <>
    <Header icon={Orbit} title="凝聚体图谱" sub="从细胞组分反查成员，区分定位、驱动和被招募的证据。">
      <Choices label="图谱来源" value={mode} onChange={next=>setAtlas({mode:next,query:'',role:'',origin:'',tax:next==='roles'?0:mode==='roles'?(state.atlas.tax||9606):state.atlas.tax,evidence:'',compare:false})}
        choices={[['local','GO 定位',Layers],['roles','LLPS 角色',FlaskConical],...(io.online?[['online','在线专库',Cloud]]:[])]}/>
    </Header>
    {mode==='online'&&io.online?<NetworkAtlas/>:<LocalAtlas key={mode} roles={mode==='roles'}/>}
  </>
}
