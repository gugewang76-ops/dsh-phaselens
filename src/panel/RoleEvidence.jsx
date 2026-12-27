import React from 'react'
import {Database,ArrowRight} from 'lucide-react'
import {originLabel,originByCode} from '../core/roles.js'
import {Btn,Ext,Role,useLens} from './UI.jsx'
import {roleHint} from '../core/library.js'
export function SourceBadges({r,onSelect}){
  if(!r.sourceLabels?.length)return <span className="pl-small">研究对照组</span>
  return <span className="pl-inline wrap pl-source-badges">{r.sourceLabels.map(code=>{
     const label=originLabel(code),cls='pl-tag '+(code.startsWith('D')?'teal':'grey')
     return onSelect?<button className={cls} key={code} title={'查看整理集来源 '+originByCode[code]+' · '+code} onClick={()=>onSelect(originByCode[code])}>{label}</button>:
       <span key={code} title={'PPMC-lab · '+code} className={cls}>{label}</span>
  })}</span>
}
export function RoleEvidence({p}){
 const {catalog,state,go}=useLens()
 const r=catalog.roles.byAccession.get(p.id)
 if(p.source==='input'||!r)return null
 const browse=origin=>go('atlas',{atlas:{...state.atlas,mode:'roles',tax:0,query:'',role:'',origin,evidence:'',compare:false}})
 return <section className="pl-snapshot">
   <div className="pl-between wrap">
     <span className="pl-inline wrap"><Database size={15}/><b>LLPS Datasets</b><Role r={r}/><small>PPMC-lab · {r.role}</small></span>
     <span className="pl-inline"><Ext href="https://doi.org/10.5281/zenodo.15118996">版本记录</Ext><Btn sm onClick={()=>browse('')}>查角色 <ArrowRight size={13}/></Btn></span>
   </div>
   <p>{roleHint[r.role]}。{r.referenceOnly||p.source!=='catalog'?'仅按公开编号关联，未核对整理集序列。':r.match===-1?'整理集为 '+r.roleLength+' aa，参考序列不同。':'已核对整理集与当前主序列。'}</p>
   {!!r.sourceLabels?.length&&<>
     <SourceBadges r={r} onSelect={browse}/>
     <small>标签来自整理集的来源分组。点击标签在本地查同一来源。多个来源可能转引同一篇研究。</small>
   </>}
 </section>
}
