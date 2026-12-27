import React,{useContext,useEffect,useId,useRef,useState} from 'react'
import {X,Check,ChevronLeft,ChevronRight,ChevronDown,ExternalLink,Info,Copy,LoaderCircle,Search,AlertCircle} from 'lucide-react'
import {ROLE,roleHint,taxText} from '../core/library.js'
import {pmidUrl} from '../core/references.js'
export const Context=React.createContext()
export const useLens=()=>useContext(Context)
export const fmt=(x,d=3)=>x==null||!Number.isFinite(x)?'—':x.toFixed(d)
export const pct=(x,d=1)=>x==null||!Number.isFinite(x)?'—':(100*x).toFixed(d)+'%'
export const num=n=>n==null?'—':n.toLocaleString('en-US')
export const textRange=([a,b])=>a===b?num(a):num(a)+'–'+num(b)
export const nameOf=p=>p.source==='input'?p.gene:p.gene+' · '+p.id
export const speciesOf=p=>p.species||taxText(p.tax)
export function Role({r,empty=false}){
  return r.role?<span title={roleHint[r.role]+(r.match===-1?'。原始序列版本不同。':'')} className={'pl-tag role-'+r.role}>{ROLE[r.role]}{r.match===-1?' · 版本不同':''}</span>:empty?<span className="pl-tag grey">角色未收录</span>:null
}
export function Ext({href,children,plain=false,...opts}){
  return <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" {...opts}>{children}{!plain&&<ExternalLink size={12}/>}</a>
}
export function PMIDs({ids,limit=5}){
  const [expanded,set]=useState(false)
  if(!ids?.length)return null
  const list=[...new Set(ids)]
  return <span className="pl-inline refs">{list.slice(0,expanded?list.length:limit).map(id=><Ext key={id} href={pmidUrl(id)} plain title={'PubMed · '+id}>{id}</Ext>)}{list.length>limit&&<button className="pl-link" onClick={()=>set(!expanded)}>{expanded?'收起':'另 '+(list.length-limit)+' 篇'}</button>}</span>
}
export function Btn({children,kind='',icon:Icon,spin,sm=false,...props}){
  return <button type="button" className={'pl-btn '+kind+(sm?' sm':'')} {...props}>{spin?<LoaderCircle className="pl-spin" size={16}/>:Icon?<Icon size={sm?14:16}/>:null}{children}</button>
}
export function Action({label,icon:Icon,active=false,...props}){
  return <button className={'pl-iconbtn'+(active?' active':'')} title={label} aria-label={label} type="button" {...props}><Icon size={17}/></button>
}
export function CopyButton({value,label='复制'}){
  const {notice}=useLens()
  const [ok,set]=useState(false)
  return <Action label={ok?'已复制':label} icon={ok?Check:Copy} onClick={async()=>{
    try{
      await navigator.clipboard.writeText(value)
      set(true);setTimeout(()=>set(false),1500)
      notice('已复制到剪贴板')
    }catch{notice('无法写入剪贴板，请选中文字后手动复制。','warn')}
  }}/>
}
export function Alert({children,kind='note',action}){
  return <div role={kind==='error'?'alert':undefined} className={'pl-alert '+kind}>{kind==='error'||kind==='warn'?<AlertCircle size={16}/>:<Info size={16}/>}<div>{children}</div>{action}</div>
}
export function Empty({children,title,icon:Icon=Search,action}){
  return <div className="pl-empty"><Icon size={25}/><strong>{title}</strong>{children&&<p>{children}</p>}{action}</div>
}
export function Choices({choices,value,onChange,label,className=''}){
  return <div className={'pl-segments '+className} role="group" aria-label={label}>{choices.map(([v,label,Icon])=>
    <button type="button" key={String(v)} aria-pressed={value===v} className={value===v?'active':''} onClick={()=>onChange(v)}>{Icon&&<Icon size={15}/>}{label}</button>)}</div>
}
export function Filter({value,options,onChange,label,number=false,className='',disabled}){
  return <span className={'pl-select '+className}><select aria-label={label} disabled={disabled} value={value} onChange={e=>onChange(number?Number(e.target.value):e.target.value)}>
    {options.map(([v,name])=><option key={v} value={v}>{name}</option>)}
  </select><ChevronDown size={14}/></span>
}
export function Tax({value,onChange,global=false}){
  return <Filter label="筛选物种" number value={value} onChange={onChange} options={[[0,global?'全部物种':'人和小鼠'],[9606,'人'],[10090,'小鼠']]}/>
}
export function Pager({page,set,total,size=20}){
  const pages=Math.max(1,Math.ceil(total/size))
  if(pages===1)return null
  return <div className="pl-pagination"><span>{num((page-1)*size+1)}–{num(Math.min(page*size,total))} / {num(total)}</span>
    <Action label="上一页" icon={ChevronLeft} disabled={page<=1} onClick={()=>set(page-1)}/><span>{num(page)} / {num(pages)}</span>
    <Action label="下一页" icon={ChevronRight} disabled={page>=pages} onClick={()=>set(page+1)}/></div>
}
export function Modal({title,children,close,icon:Icon,wide=false,footer}){
  const ref=useRef(null),id=useId(),latest=useRef(close)
  latest.current=close
  useEffect(()=>{
    const el=ref.current, prior=document.activeElement
    const focusable=()=>[...el.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea,select,[tabindex="0"]')].filter(e=>!!e.getClientRects().length)
    const start=el.querySelector('[data-focus]')||el
    start.focus({preventScroll:true})
    const handler=e=>{
      if(e.key==='Escape'){e.stopPropagation();latest.current();return}
      if(e.key==='Tab'){
        const a=focusable()
        if(e.shiftKey&&(document.activeElement===a[0]||document.activeElement===el)){e.preventDefault();a.at(-1)?.focus()}
        else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus()}
      }
    }
    el.addEventListener('keydown',handler)
    return ()=>{el.removeEventListener('keydown',handler);prior?.focus?.({preventScroll:true})}
  },[])
  return <div className="pl-veil" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
    <section aria-labelledby={id} aria-modal="true" role="dialog" className={'pl-modal'+(wide?' wide':'')} ref={ref} tabIndex={-1}>
      <div className="pl-modal-top"><h2 id={id}>{Icon&&<Icon size={21}/>}{title}</h2><Action label="关闭窗口" icon={X} onClick={close}/></div>
      <div className="pl-modal-body">{children}</div>
      {footer&&<div className="pl-modal-foot">{footer}</div>}
    </section>
  </div>
}
export function Header({icon:Icon,title,sub,children}){
  return <div className="pl-heading"><span className="pl-heading-icon"><Icon size={23}/></span><div><h1>{title}</h1><p>{sub}</p></div><div className="pl-inline h-actions">{children}</div></div>
}
export function useDismiss(ref,active,fn){
  const cb=useRef(fn);cb.current=fn
  useEffect(()=>{
    if(!active)return
    const out=e=>{if(!ref.current?.contains(e.target))cb.current()}
    const esc=e=>{if(e.key==='Escape')cb.current()}
    document.addEventListener('pointerdown',out,true)
    document.addEventListener('keydown',esc)
    return ()=>{document.removeEventListener('pointerdown',out,true);document.removeEventListener('keydown',esc)}
  },[active,ref])
}
export function Hint({children,tip}){
  const [on,set]=useState(false),ref=useRef()
  useDismiss(ref,on,()=>set(false))
  return <span className="pl-hint" ref={ref}><button className="pl-link" aria-label={tip} onClick={()=>set(!on)} onFocus={()=>set(true)} onBlur={()=>set(false)} title={tip}><Info size={14}/></button>{on&&<span className="pl-tip" role="tooltip">{children||tip}</span>}</span>
}
