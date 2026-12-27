import React,{memo,useState,useEffect,useRef,useMemo} from 'react'
import {Download,ArrowRight,Rows3,MousePointer2} from 'lucide-react'
import {Action,Btn,Pager,Choices,fmt,num,pct,nameOf,useLens} from './UI.jsx'
import {clamp,seriesPath} from '../core/geometry.js'
import {saveGraphic} from './reports.js'
const palettes={
 light:{bg:'#ffffff',ink:'#163456',sub:'#465f80',blue:'#1169dc',purple:'#8751c6',soft:'#f3f7fd',line:'#c2d6f1',current:'#e5f1ff'},
 dark:{bg:'#142740',ink:'#e3efff',sub:'#b5cae5',blue:'#75b6ff',purple:'#d1a9ff',soft:'#112339',line:'#365478',current:'#1b3d64'}
}
const pageSize=8
const rowHeight=65
const ellipsis=(s,n)=>{
 let width=0,word=''
 for(const ch of s){
    width+=ch.charCodeAt(0)>255?1.85:1
    if(width>n)return word+'…'
    word+=ch
 }
 return word
}
const Row=memo(function Row({item,index,mode,max,W,L,R,palette,on,choose,probe}){
 const {p,result:d,key}=item,n=p.n
 const layer=39+index*rowHeight,h=37
 const C=palette
 const right=mode==='relative'?R:L+Math.max(1,(R-L)*n/max)
 const x=i=>L+((i-.5)/n)*(right-L)
 const y=v=>layer+6+(1-v)*h
 const paths=useMemo(()=>[d.v3.scores,d.cat.local].map(a=>seriesPath(a,[1,n],x,y,right-L)),[d,n,layer,right,L])
 return <g tabIndex={0} role="button" aria-label={[ellipsis(p.gene,Math.floor(L/9)-2),p.source==='input'?'输入':p.id,'·',num(n),'aa',pct(d.summary.idr),fmt(d.cat.score)].join(' ')} aria-description={nameOf(p)+'，无序区覆盖率 '+pct(d.summary.idr)+'，倾向 '+fmt(d.cat.score)} aria-pressed={on}
    onClick={()=>choose(key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(key)}}}
    onPointerMove={e=>{
      const box=e.currentTarget.ownerSVGElement.getBoundingClientRect()
      const xx=(e.clientX-box.left)*W/box.width
      if(xx<L||xx>right){probe(null);return}
      const i=clamp(Math.floor((xx-L)*n/(right-L)),0,n-1)
      probe({key,at:i,index,x:x(i+1)})
    }}>
    <rect y={layer} x={0} rx={7} width={W} height={rowHeight-4} fill={on?C.current:C.bg}/>
    <text x={10} y={layer+24} fontWeight={670} fontSize={13} fill={C.ink}>{ellipsis(p.gene,Math.floor(L/9)-2)+' '}</text>
    <text x={10} y={layer+43} fontSize={11} fill={C.sub}>{p.source==='input'?'输入':p.id} · {num(n)} aa{' '}</text>
    <rect fill={on?C.bg:C.soft} x={L} y={layer+3} width={right-L} height={h+8} rx={3}/>
    <path d={'M'+L+' '+y(.5)+'H'+right} stroke={C.line} strokeDasharray="3 4"/>
    {[.25,.5,.75].map(a=>L+a*(R-L)<right&&<path key={a} d={'M'+(L+a*(R-L))+' '+(layer+2)+'v47'} stroke={C.line} strokeDasharray="2 4"/>)}
    {paths.map((path,i)=><path key={i} d={path} fill="none" stroke={i?C.purple:C.blue} strokeWidth={i?1.5:1.75} strokeLinecap="round" strokeLinejoin="round"/>)}
    {d.v3.spans.map(([a,b],i)=><rect key={i} fill={C.blue} opacity=".73" x={L+a/n*(right-L)} y={layer+51} width={Math.max(1,(b-a)/n*(right-L))} height={4} rx={2}/>)}
    <text x={W-10} y={layer+24} textAnchor="end" fill={C.blue} fontWeight={650} fontSize={12.5}>{pct(d.summary.idr)+' '}</text>
    <text x={W-10} y={layer+44} textAnchor="end" fill={C.purple} fontSize={12.5}>{fmt(d.cat.score)}</text>

 </g>
})
export function Profiles({items,selected,choose}){
 const {state,open,notice}=useLens()
 const [mode,change]=useState('relative'),[page,setPage]=useState(1),[pointer,probe]=useState(null)
 const [W,resize]=useState(980)
 const ref=useRef(null),box=useRef(null)
 const dark=state.theme==='dark',C=palettes[state.theme]
 useEffect(()=>{
   const o=new ResizeObserver(ev=>resize(Math.min(1500,Math.max(636,Math.floor(ev[0].contentRect.width)))))
   o.observe(box.current)
   return ()=>o.disconnect()
 },[])
 const n=Math.max(1,Math.min(page,Math.ceil(items.length/pageSize))),start=(n-1)*pageSize
 const entries=items.slice(start,start+pageSize)
 const position=items.findIndex(r=>r.key===selected)
 useEffect(()=>{if(position>=0){setPage(1+Math.floor(position/pageSize));probe(null)}},[selected,position])
 const max=Math.max(...items.map(item=>item.p.n))
 const L=W>860?182:146,R=W-83,H=43+entries.length*rowHeight
 const current=entries.find(i=>i.key===selected)||entries[0]
 const hover=pointer&&entries.find(i=>i.key===pointer.key)
 const selectPage=v=>{setPage(v);probe(null);choose(items[(v-1)*pageSize].key)}
 const relative=mode==='relative'
 const save=async()=>{
   try{
    await saveGraphic('PhaseLens-profiles-'+n,ref.current,['PhaseLens  ·  序列轨道对照  /  '+(start+1)+'–'+(start+entries.length)+' of '+items.length,
      (relative?'相对长度 · 各自全长 100%':'统一残基标尺 · 从 N 端计数')+'  |  蓝色为 V3 分数与默认无序区，紫色为局部倾向',
      'metapredict V3  ·  catGRANULE 2.0  ·  UniProtKB CC BY 4.0  |  未作序列比对'])
   }catch(e){notice(e.message,'warn')}
 }
 return <section className="pl-card pl-profiles">
   <div className="pl-between wrap"><h2><Rows3 size={18}/>轨道对照</h2>
     <div className="pl-inline wrap">
       <Choices label="蛋白长度标度" value={mode} choices={[['relative','相对长度'],['absolute','统一标尺']]} onChange={v=>{probe(null);change(v)}}/>
       <Action label="导出本页对照图 SVG" icon={Download} onClick={save}/>
     </div>
   </div>
   <div className="pl-between wrap pl-ribbon-intro"><div className="pl-inline wrap pl-small"><span className="pl-dot blue"/>V3 无序分数和区段<span className="pl-dot purple"/>局部倾向</div>
     <span className="pl-small">从 N 端起 · 未做序列比对 · 右列为区段覆盖率和全长倾向</span></div>
   <div className="pl-profile-scroll" ref={box}>
     <svg className="pl-compare-plot" ref={ref} width={W} height={H} viewBox={'0 0 '+W+' '+H}
         aria-label="多条蛋白的 V3 无序区与 catGRANULE 序列模式对照" onPointerLeave={()=>probe(null)}>
       <rect width={W} height={H} fill={C.bg}/>
       <g fontSize={12} fill={C.sub} fontWeight={550}>
          <text x="10" y={23}>蛋白 · 长度</text>
          {[0,.25,.5,.75,1].map((t,i)=><text key={i} y={23} x={L+t*(R-L)} textAnchor={i===4?'end':i===0?'start':'middle'}>{relative?pct(t,0):num(Math.round(1+(max-1)*t))}</text>)}
          <text x={W-10} y={23} textAnchor="end">全长</text>
       </g>
       {entries.map((item,i)=><Row key={item.key} item={item} index={i} mode={mode} max={max} W={W} L={L} R={R} palette={C} on={current===item} choose={choose} probe={probe}/>)}
       {hover&&<g pointerEvents="none" data-overlay="cursor"><path d={'M'+pointer.x+' 34V'+(H-4)} stroke={dark?'#d1e4ff':'#426f9c'} strokeDasharray="3 3"/>
         <circle cx={pointer.x} cy={45+rowHeight*pointer.index+37*(1-hover.result.v3.scores[pointer.at])} r={4} fill={C.blue} stroke={C.bg}/></g>}
     </svg>
   </div>
   <div className="pl-between wrap pl-profile-foot">
     <div className="pl-inline wrap">{hover?<><b>{ellipsis(hover.p.gene,20)} · {hover.p.seq[pointer.at]}{num(pointer.at+1)}</b>
         <span>V3 {fmt(hover.result.v3.scores[pointer.at])}</span><span>局部 {fmt(hover.result.cat.local[pointer.at])}</span></>:
        <><MousePointer2 size={14}/><span>移动查看位点，点击一行选中</span></>}
     </div>
     <Btn sm onClick={()=>open(current)}>打开 {ellipsis(current.p.gene,20)} <ArrowRight size={14}/></Btn>
   </div>
   <div className="pl-between wrap"><p className="pl-note">{relative?'每条序列按自身长度拉伸至 100%，相对位置相同不表示同源。':'按所有已完成蛋白中的最长序列设置标尺，其他序列按残基数显示。'}按下表顺序分页。虚线为 0.5。</p>
     <Pager page={n} set={selectPage} size={pageSize} total={items.length}/>
   </div>
 </section>
}
