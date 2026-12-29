import {zh,en,name,subtitle} from '../brand.js'
import React,{useState,useRef,useCallback,useEffect} from 'react'
import {Microscope,ChartNoAxesCombined,BookOpen,Moon,Sun,CircleHelp,AlertCircle,LoaderCircle,CheckCircle2,History,Trash2,ArrowRight,Orbit} from 'lucide-react'
import logo from '../../assets/icon.svg'
import {Context,Modal,Btn,Action,Alert,Empty,fmt,nameOf,speciesOf} from './UI.jsx'
import {Protein} from './Protein.jsx'
import {Atlas} from './Atlas.jsx'
import {Batch} from './Batch.jsx'
import {Methods} from './Methods.jsx'
import {InputDialog} from './Input.jsx'
import {ExportDialog} from './Export.jsx'
import {checkSequence,limits} from '../core/sequences.js'
import {referenceRequest,stateText} from '../core/references.js'
import {publicIdentifier} from '../core/library.js'
import globalCSS from './base.css'
import proteinCSS from './protein.css'
import pagesCSS from './pages.css'
import responsiveCSS from './responsive.css'
const skin=[globalCSS,proteinCSS,pagesCSS,responsiveCSS].join('\n')
const tabs=[['protein','蛋白分析',Microscope],['atlas','凝聚体图谱',Orbit],['batch','批量比较',ChartNoAxesCombined],['methods','数据与方法',BookOpen]]
export const initial=()=>({page:'protein',theme:'light',active:null,history:[],views:{},batch:[],live:{},
  evidence:'overview',atlas:{term:0,tax:9606,query:'',mode:'local',origin:'',remote:'stress_granule',role:'',evidence:'',other:1,compare:false},
  tracks:{domain:true,disorder:true,cat:true,charge:true,low:false,entropy:false,hydro:false,v2:false,af:true,dis:true,custom:true},
  library:{q:'',group:'all'},searchTax:0})
const itemKey=p=>p.source==='input'?p.key:p.source==='remote'?'remote-'+p.id+':'+p.version:p.id
const errorText=e=>e?.name==='TimeoutError'?'请求超时，请稍后重试。':e?.message||'无法完成操作，请重新尝试。'
export function App({session,io,compose}){
  const [state,render]=useState(()=>session.current??initial())
  const ref=useRef(state), main=useRef(null), uploadNo=useRef(session.sequenceNo||0)
  const [catalog,setCatalog]=useState(null),[loadFail,loadError]=useState(''),[reload,reset]=useState(0)
  const [dialog,pop]=useState(null), [message,tell]=useState(null),[job,setJob]=useState(''),[running,busy]=useState(false)
  const runner=useRef(null),batchRunner=useRef(null),token=useRef(0),requests=useRef(new Map()),mounted=useRef(false)
  const set=useCallback(patch=>{
    if(!mounted.current)return
    const changes=typeof patch==='function'?patch(ref.current):patch
    const next={...ref.current,...changes}
    session.current=ref.current=next
    render(next)
  },[session])
  const notice=useCallback((text,tone='ok')=>tell({text,tone}),[])
  useEffect(()=>{if(message){const t=setTimeout(()=>tell(null),3500);return ()=>clearTimeout(t)}},[message])
  const scroll=()=>main.current?.scrollTo({top:0,behavior:'instant'})
  const go=(page,changes={})=>{tell(null);set({page,...changes});scroll()}
  const setAtlas=patch=>set(s=>({atlas:{...s.atlas,...patch}}))
  const atlasOf=(term,tax=0,mode='local')=>{
    const t=catalog.terms[term]
    go('atlas',{atlas:{...ref.current.atlas,term,mode,remote:t?.remote||'stress_granule',tax:tax===9606||tax===10090?tax:0,query:'',role:'',origin:'',evidence:'',compare:false}})
  }
  const remember=(item)=>{
    set(s=>{
      const history=[item,...s.history.filter(h=>h.key!==item.key)].slice(0,10)
      const views=Object.fromEntries(history.filter(x=>s.views[x.key]&&s.history.find(h=>h.key===x.key)?.p.seq===x.p.seq).map(x=>[x.key,s.views[x.key]]))
      return {active:item,history,views,page:'protein',evidence:'overview'}
    })
    scroll()
  }
  function cancelOpen(){
    token.current++
    runner.current?.dispose()
    runner.current=null
    setJob('')
  }
  async function open(row,{fresh=false}={}){
    if(!row)return
    const i=++token.current
    if(job&&runner.current){runner.current.dispose();runner.current=null}
    const p0=row.p||row
    const key=itemKey(p0)
    const cache=!fresh&&[row,...ref.current.history,...ref.current.batch].find(x=>x.key===key&&x.p?.seq&&(x.result||x.error))
    if(cache){remember(cache);setJob('');return}
    setJob('正在读取 '+p0.gene)
    try{
      const p=p0.seq?p0:await io.getRecord(p0)
      if(token.current!==i)return
      const error=checkSequence(p.seq)
      let result=null
      if(!error){
        setJob('正在分析 '+p.gene+' · '+p.n.toLocaleString('en-US')+' aa')
        runner.current??=io.createRunner()
        result=await runner.current.compute(p.seq)
      }
      if(token.current===i)remember({p,result,key,error})
    }catch(e){
      if(i===token.current){
        if(!ref.current.active)loadError(errorText(e))
        else notice(errorText(e),'warn')
      }
    }finally{if(token.current===i)setJob('')}
  }
  function addMany(rows,jump=true){
    const items=ref.current.batch.slice()
    let added=0,dupes=0
    let n=items.reduce((a,x)=>a+x.p.n,0)
    for(const row of rows){
      const p=row.p||row,k=itemKey(p)
      if(items.some(x=>x.key===k)){dupes++;continue}
      if(items.length>=limits.records||n+p.n>limits.total){notice('超出每批 120 条或 200,000 aa 上限。请先缩小范围。','warn');return false}
      const saved=[row,...ref.current.history].find(x=>x.key===k&&x.result)
      items.push(saved||{p,key:k,result:null,error:row.error||''})
      n+=p.n;added++
    }
    set({batch:items,...(jump?{page:'batch'}:{})})
    if(jump)scroll()
    notice(added?'已加入 '+added+' 条'+(dupes?'，跳过 '+dupes+' 条重复记录':''):'已经在比较列表中')
    return true
  }
  function stopBatch(){
    batchRunner.current?.dispose();batchRunner.current=null
    busy(false)
  }
  async function runBatch(){
    if(batchRunner.current)return
    const controller=io.createRunner()
    batchRunner.current=controller
    busy(true)
    let done=0,failed=0
    for(const {key,p:row} of ref.current.batch.filter(x=>!x.result)){
      if(batchRunner.current!==controller)break
      if(!ref.current.batch.some(x=>x.key===key))continue
      let p=row,result=null,error=''
      try{
        p=row.seq?row:await io.getRecord(row)
        if(batchRunner.current!==controller)break
        error=checkSequence(p.seq)
        if(!error)result=await controller.compute(p.seq)
      }catch(e){error=errorText(e)}
      if(batchRunner.current!==controller)break
      if(error)failed++;else done++
      set(s=>({batch:s.batch.map(x=>x.key===key?{key,p,result,error}:x)}))
    }
    if(batchRunner.current===controller){
      stopBatch();notice('本次新算 '+done+' 条'+(failed?'，'+failed+' 条需核对':''),failed?'warn':'ok')
    }
  }
  function assignId(rows){
    return rows.map(row=>{
      if(row.source!=='input')return row
      const id=++uploadNo.current;session.sequenceNo=id
      return {...row,id:'private-'+id,key:'input-'+id}
    })
  }
  function abortAll(){
    for(const r of requests.current.values())r.abort()
    requests.current.clear()
  }
  async function lookup(p,kind,opt={}){
    if(!io.online||p.source==='input')return
    const key=itemKey(p),task=key+':'+kind
    requests.current.get(task)?.abort()
    const controller=new AbortController()
    requests.current.set(task,controller)
    const update=r=>set(s=>{
      const live={...s.live,[key]:{...s.live[key],[kind]:r}}
      if(Object.keys(live).length>20){
        const stale=Object.keys(live).find(k=>k!==key&&k!==s.active?.key)
        if(stale)delete live[stale]
      }
      return {live}
    })
    const previous=ref.current.live[key]?.[kind]
    update({state:'loading',previous:previous?.state==='ok'?previous:previous?.previous})
    let result
    try{
      const data=kind==='papers'?{kind,ids:opt.ids}:referenceRequest(p,kind)
      result=await io.online(data,controller.signal)
      if(result.kind!==kind||kind!=='papers'&&result.id!==p.id||!Object.hasOwn(stateText,result.state)||(result.state==='ok'&&!Array.isArray(result.rows)))throw Error('响应对应的蛋白或数据源不一致。')
    }catch(e){result={state:e.status===429?'limited':e.name==='TimeoutError'?'timeout':e.name==='AbortError'?'cancelled':'failed'}}
    if(requests.current.get(task)===controller){
      requests.current.delete(task)
      if(kind==='papers'&&result.state==='ok'){
        const docs=(previous?.state==='ok'?previous:previous?.previous)?.rows||[]
        result.rows=[...new Map([...result.rows,...docs].reverse().map(row=>[row.id,row])).values()].slice(-160)
      }
      if(!['ok','empty'].includes(result.state))result.previous=previous?.state==='ok'?previous:previous?.previous
      update(result)
    }
  }
  async function getPublic(id){
    if(!io.online||!publicIdentifier(id))return
    const marker=++token.current
    const controller=new AbortController()
    requests.current.get('uni')?.abort()
    requests.current.set('uni',controller)
    setJob('正在从 UniProtKB 读取 '+id)
    try{
      const r=await io.online({kind:'uni',id},controller.signal)
      if(marker!==token.current)return
      if(r.id!==id||r.rows?.[0]?.id!==id||r.state!=='ok')throw Error('UniProtKB · '+(stateText[r.state]||'未取得序列'))
      await open(r.rows[0])
    }catch(e){if(marker===token.current)notice(errorText(e),'warn')}
    finally{
      if(marker===token.current)setJob('')
      if(requests.current.get('uni')===controller)requests.current.delete('uni')
    }
  }
  function clear(){
    const first=initial()
    cancelOpen();stopBatch();abortAll()
    set({...first,theme:ref.current.theme})
    pop(null);notice('已清空当前会话的输入与记录')
    open(catalog.byId.get('Q13283'))
  }
  useEffect(()=>{
    mounted.current=true
    let valid=true
    loadError('')
    io.getCatalog().then(c=>{
      if(!valid)return
      setCatalog(c)
      if(!ref.current.active)open(c.byId.get('Q13283'))
    }).catch(e=>{if(valid)loadError(errorText(e))})
    return ()=>{
      mounted.current=false;valid=false;token.current++
      runner.current?.dispose();runner.current=null
      batchRunner.current?.dispose();batchRunner.current=null
      abortAll()
      for(const data of Object.values(ref.current.live))for(const k of Object.keys(data))if(data[k].state==='loading')data[k]=data[k].previous||{state:'cancelled'}
    }
  },[reload])
  const {page,theme,active}=state
  const api={state,set,catalog,pop,notice,io,go,open,assignId,addMany,lookup,getPublic,setAtlas,atlasOf,compose,job,runBatch,stopBatch,running,requests,main,session}
  const close=()=>pop(null)
  return <Context.Provider value={api}><div className="pl" data-theme={theme}>
    <style>{skin}</style>
    <header className="pl-bar"><button className="pl-brand" onClick={()=>go('protein')} title={subtitle+' · 返回蛋白分析'}><img src={logo} alt=""/><span className="pl-wordmark"><span>{zh}</span><span lang="en" className="pl-english">{en}</span><small>{subtitle}</small></span></button>
      <nav aria-label="主视图">{tabs.map(([id,title,Icon])=><button key={id} aria-current={page===id?'page':undefined} className={page===id?'active':''} onClick={()=>go(id)}>
        <Icon size={17}/><span>{title}</span>{id==='batch'&&state.batch.length>0&&<b>{state.batch.length}</b>}</button>)}</nav>
      <div className="pl-bar-actions">
        <Action label="最近分析" icon={History} disabled={!catalog} onClick={()=>pop('history')}/>
        <Action label={theme==='dark'?'切换浅色':'切换深色'} icon={theme==='dark'?Sun:Moon} onClick={()=>set({theme:theme==='dark'?'light':'dark'})}/>
        <Action label="使用帮助" icon={CircleHelp} onClick={()=>pop('help')}/>
      </div>
    </header>
    <main className="pl-main" ref={main}><div className="pl-inner">
      {loadFail?<Empty icon={AlertCircle} title="无法加载本地分析" action={<Btn onClick={()=>reset(x=>x+1)}>重试</Btn>}>{loadFail}</Empty>:
        !catalog||!active?<div className="pl-loading"><LoaderCircle size={29} className="pl-spin"/><p>{job||'正在载入本地资料'}</p></div>:
        page==='protein'?<Protein key={active.key}/>:page==='atlas'?<Atlas/>:page==='batch'?<Batch/>:<Methods/>}
    </div></main>
    {active&&job&&<div className="pl-toast progress" role="status"><LoaderCircle size={16} className="pl-spin"/>{job}<button onClick={()=>{requests.current.get('uni')?.abort();cancelOpen()}}>取消</button></div>}
    {message&&!job&&<div role="status" className={'pl-toast '+message.tone}>{message.tone==='ok'?<CheckCircle2 size={17}/>:<AlertCircle size={17}/>}{message.text}</div>}
    {dialog==='input'&&<InputDialog close={close}/>}
    {dialog==='batch'&&<InputDialog close={close} batch/>}
    {dialog==='history'&&<Modal title="最近分析" close={close} icon={History} footer={<Btn kind="danger" icon={Trash2} onClick={()=>pop('clear')}>清空会话记录</Btn>}>
      <p className="pl-muted">最近 10 条结果仅保留在当前插件会话中。</p>
      <div className="pl-list">{state.history.map(x=><button key={x.key} onClick={()=>{close();open(x)}}><div><strong>{nameOf(x.p)}</strong><small>{speciesOf(x.p)} · {x.p.n} aa {x.result?' · catGRANULE '+fmt(x.result.cat.score):''}</small></div><ArrowRight size={16}/></button>)}</div>
    </Modal>}
    {dialog==='clear'&&<Modal title="清空当前会话" icon={Trash2} close={close} footer={<><Btn onClick={close}>保留记录</Btn><Btn kind="danger" onClick={clear}>确认清空</Btn></>}>将停止当前计算，移除输入序列、最近结果、比较列表和已查的在线记录。已导出的文件保留。随后重新打开 G3BP1 示例。</Modal>}
    {dialog==='help'&&<Help close={close}/>}
    {dialog?.type==='export'&&<ExportDialog close={close} data={dialog}/>}
  </div></Context.Provider>
}
function Help({close}){
  return <Modal title={<span className="pl-help-title">{name}<span>使用帮助</span></span>} icon={CircleHelp} close={close} footer={<Btn kind="primary" onClick={close}>开始探索</Btn>}>
    <p className="pl-tagline">{subtitle}</p>
    <div className="pl-steps">{[
      ['选择蛋白','用基因、别名或 UniProt 编号搜索，核对物种。输入序列支持多条 FASTA。首次打开显示人源 G3BP1 的本地分析。'],
      ['读懂轨道','沿图移动查看每个位点，拖选可统计区间并放大。也可以在图上按方向键和 Shift，或输入起止位置。'],
      ['追查证据','在凝聚体图谱比较成员，在蛋白页查看来源、角色和文献。点选在线来源后才会传出公开编号。'],
      ['比较与分享','散点图可拖动框选或输入双轴范围。可按同坐标切换蛋白、对照轨道和导出所选 CSV。从右上角最近分析可清空会话记录。']
    ].map(([a,b],i)=><div key={a}><b>{i+1}</b><div><strong>{a}</strong><p>{b}</p></div></div>)}</div>
    <Alert>无序和相分离是不同问题。预测分数不能证明细胞内一定出现液滴。用于研究参考。</Alert>
  </Modal>
}
