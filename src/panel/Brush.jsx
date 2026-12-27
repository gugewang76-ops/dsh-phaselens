import React,{useRef,useState} from 'react'
import {Scan} from 'lucide-react'
import {clamp} from '../core/geometry.js'
import {Btn,Alert,Modal,fmt} from './UI.jsx'

export const X=n=>62+n*491,Y=n=>247-n*215
export const insideRange=([a,b,c,d],x,y)=>x>=a&&x<=b&&y>=c&&y<=d
export const rangeName=(name,r)=>name+' '+fmt(r[0],4)+'–'+fmt(r[1],4)+' · catGRANULE '+fmt(r[2],4)+'–'+fmt(r[3],4)

export function useBrush(apply){
 const start=useRef(null)
 const [draft,preview]=useState(null)
 function coords(e){
   const svg=e.currentTarget
   const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
   return [(at.x-62)/491,(247-at.y)/215]
 }
 function make(e){
   const [x,y]=coords(e),{a,b}=start.current
   const lo=t=>Math.floor(10000*clamp(t,0,1))/10000
   const hi=t=>Math.ceil(10000*clamp(t,0,1))/10000
   return [lo(Math.min(a,x)),hi(Math.max(a,x)),lo(Math.min(b,y)),hi(Math.max(b,y))]
 }
 const cancel=()=>{start.current=null;preview(null)}
 const events={
   onPointerDown:e=>{
      if(e.button!==0||!e.isPrimary||e.target.closest('[role=button]'))return
      const [a,b]=coords(e)
      if(a<-.02||b<-.04||a>1.02||b>1.04)return
      start.current={a,b,id:e.pointerId}
      e.currentTarget.setPointerCapture(e.pointerId)
   },
   onPointerMove:e=>{if(start.current?.id===e.pointerId)preview(make(e))},
   onPointerUp:e=>{
      if(start.current?.id!==e.pointerId)return
      const bounds=make(e)
      cancel()
      if(bounds[1]-bounds[0]>.006&&bounds[3]-bounds[2]>.012)apply(bounds)
   },
   onPointerCancel:cancel,
   onLostPointerCapture:cancel
 }
 return {draft,events}
}
export function Rectangle({r,color}){
 if(!r)return null
 return <rect x={X(r[0])} y={Y(r[3])} width={X(r[1])-X(r[0])} height={Y(r[2])-Y(r[3])}
   fill={color} fillOpacity=".075" stroke={color} strokeWidth="1.25" strokeDasharray="5 3" pointerEvents="none"/>
}
export function BoundsDialog({value,name,apply,count,close}){
 const [values,change]=useState((value||[0,1,0,1]).map(String))
 const nums=values.map(Number)
 const valid=values.every(x=>/^(?:0?(?:\.\d{1,4})?|1(?:\.0{1,4})?)$/.test(x)&&x.length>0)
 const ordered=nums[0]<=nums[1]&&nums[2]<=nums[3]
 const total=valid&&ordered?count(nums):0
 function accept(){if(total){apply(nums);close()}}
 return <Modal title="筛选散点范围" icon={Scan} close={close} footer={<>
   <Btn onClick={close}>取消</Btn>
   <Btn kind="primary" onClick={accept} disabled={!total}>查看 {total} 条</Btn></>}>
   <p className="pl-muted">两轴均填 0 到 1，最多四位小数。0.8 表示 80%。上下限都包含在内。</p>
   {[name,'catGRANULE 全长分数'].map((label,j)=><div className="pl-axis-pair" key={label}>
     <b>{label}</b>
     {['下限','上限'].map((what,k)=>{
       const i=j*2+k
       return <label key={what}>{what}
        <input aria-label={label+what} inputMode="decimal" className="pl-text" maxLength={6}
          value={values[i]} onKeyDown={e=>{if(e.key==='Enter')accept()}}
          onChange={e=>change(values.map((x,n)=>n===i?e.target.value:x))}/>
       </label>
     })}
   </div>)}
   {!total&&<Alert kind="warn">{!valid?'请核对输入格式。':!ordered?'下限不能大于上限。':'没有落入该范围的已完成条目。'}</Alert>}
   <p className="pl-small">仅筛选已完成条目。选中后可对照轨道、排序和导出 CSV。清除范围即可恢复完整列表。</p>
 </Modal>
}
