import React,{useState,useRef,useMemo,useEffect,useId,memo} from 'react'
import {SlidersHorizontal,ZoomIn,ZoomOut,Scan,Download,ChevronDown,X,MousePointer2,LocateFixed,ChartSpline} from 'lucide-react'
import {clamp,ticks,zoomed,fitSpan,seriesPath,unionIntervals,stackDomains} from '../core/geometry.js'
import {parseRange} from '../core/sequences.js'
import {Action,Btn,fmt,num,textRange,useLens,useDismiss} from './UI.jsx'
const colors={
  light:{ink:'#163456',sub:'#546e8c',grid:'#dce8f5',base:'#f6f9fe',paper:'#ffffff',blue:'#1169dc',purple:'#8650ce',teal:'#087f86',pos:'#139c90',neg:'#d27423',violet:'#8a4dd3',domain:'#266ac3',domain2:'#098590',soft:'#dcecff',stroke:'#86b8f7',orange:'#c67608',hover:'#154b8c',band:'#3984ed'},
  dark:{ink:'#dcecff',sub:'#a6bedc',grid:'#2c4868',base:'#12243a',paper:'#142740',blue:'#75b6ff',purple:'#c4a0ff',teal:'#50dcc9',pos:'#4bd2bd',neg:'#ffa258',violet:'#b893fd',domain:'#25599a',domain2:'#156b70',soft:'#28486d',stroke:'#4384c2',orange:'#ffbd68',hover:'#a9d1ff',band:'#69acff'}
}
function makeRows(p,d,spans,tracks,extra){
  const rows=[]
  const tags=p.marks.filter(m=>['DOMAIN','ZN_FING','DNA_BIND','TRANSMEM','COILED'].includes(m.type))
  if(tracks.domain&&tags.length)rows.push({id:'domain',title:'结构注释',sub:'UniProt',...stackDomains(tags)})
  rows.push({id:'idr',title:'无序区',sub:'IDR',segments:spans.map(([a,b])=>[a+1,b,(a+1)+'–'+b]),height:24})
  rows.push({id:'v3',title:'无序分数',sub:'metapredict',values:d.v3.scores,lines:tracks.v2&&d.v2?d.v2.scores:null,color:'blue',height:83,limit:extra.limit})
  if(tracks.cat)rows.push({id:'cat',title:'局部倾向',sub:'catGRANULE',values:d.cat.local,color:'purple',height:70})
  if(tracks.charge)rows.push({id:'ncpr',title:'净电荷',sub:'NCPR · 21 aa',values:d.props.ncpr,color:'teal',height:53,signed:true,min:-1,max:1})
  if(tracks.low)rows.push({id:'low',title:'低复杂度',sub:'20 aa',segments:d.props.low.map(([a,b])=>[a+1,b,(a+1)+'–'+b]),height:24})
  if(tracks.entropy)rows.push({id:'entropy',title:'信息熵',sub:'bit · 21 aa',values:d.props.entropy,color:'teal',height:55,max:Math.log2(20)})
  if(tracks.hydro)rows.push({id:'hydro',title:'疏水性',sub:'KD · 21 aa',values:d.props.hydro,color:'teal',height:58,min:-4.5,max:4.5,signed:true})
  if(extra.af&&tracks.af)rows.push({id:'af',title:'结构置信度',sub:'pLDDT',values:extra.af,color:'teal',height:64,max:100})
  if(extra.dis.length&&tracks.dis!==false)rows.push({id:'dis',title:'无序证据',sub:'DisProt',segments:unionIntervals(extra.dis),height:24})
  if(extra.custom&&tracks.custom)rows.push({id:'custom',title:'导入曲线',sub:extra.custom.name.slice(0,12),values:extra.custom.values,color:'orange',height:64})
  return rows
}
function Labels({row,C,tight,y}){
  const line=y+row.height/2
  return <g><text x="0" y={line-1} fill={C.ink} fontSize={tight?11:12} fontWeight="650">{row.title}</text>
    <text x="0" y={line+12} fill={C.sub} fontSize={tight?9:10.5}>{row.sub}</text></g>
}
const Background=memo(function Background({layout,p,view,rows,theme,uid}){
  const {W,H,L,R,B,plot,x,unit,tight}=layout,[a,b]=view,C=colors[theme]
  const ticksX=ticks(a,b,plot)
  return <g>
    <rect width={W} height={H} fill={C.paper}/>
    <defs>{rows.map((r,i)=>{
      if(!r.values)return null
      const key=uid+'-'+r.id, color=C[r.color]
      return r.signed?<linearGradient id={key} key={key} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox" gradientTransform="translate(0,0)">
        <stop stopColor={C.pos} stopOpacity=".50" offset="0"/><stop stopColor={C.pos} stopOpacity=".09" offset=".5"/><stop stopColor={C.neg} stopOpacity=".50" offset="1"/></linearGradient>:
        <linearGradient key={key} id={key} x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".27" offset="0"/><stop stopColor={color} stopOpacity=".045" offset="1"/></linearGradient>
    })}</defs>
    <text x="0" y="16" fontSize="11" fontWeight="550" fill={C.sub}>残基位置</text>
    {rows.map(({y,height,id})=><rect key={id} x={L} y={y} width={plot} height={height} rx={5} fill={C.base}/>)}
    {ticksX.map((t,i)=><g key={t}>
      <text fontSize={tight?10:11.5} x={x(t)} y="16" textAnchor={i===0?'start':i===ticksX.length-1?'end':'middle'} fill={C.sub}>{num(t)}</text>
      <path d={'M'+x(t)+' 22V'+B} stroke={C.grid} strokeDasharray="2 4"/>
    </g>)}
    {rows.map(row=>{
      const y=row.y,h=row.height,lo=row.min??0,hi=row.max??1
      if(row.segments){
        const lines=row.segments.filter(([s,e])=>e>=a&&s<=b)
        return <g key={row.id} data-series={row.id}><Labels {...{row,C,tight,y}}/>
          {row.id==='domain'&&<path d={'M'+L+' '+(y+h/2)+'H'+R} stroke={C.stroke} strokeWidth={2} strokeLinecap="round"/>}
          {lines.map(([s,e,note,lane=0],j)=>{
            const left=x(Math.max(a,s))-unit/2, right=x(Math.min(b,e))+unit/2
            const w=Math.max(1,right-left)
            const domain=row.id==='domain',color=domain?j%2===0?C.domain:C.domain2:row.id==='idr'?C.blue:row.id==='dis'?C.teal:C.orange
            const top=domain?y+3+26*lane:y+2,bar=domain?24:h-4
            const label=note.length>24?note.slice(0,21)+'…':note
            return <g key={s+'-'+e+'-'+lane} data-interval={s+':'+e}>
              <rect x={left} y={top} rx={Math.min(5,w/3)} width={w} height={bar} fill={color} opacity={domain?1:0.17}/>
              {!domain&&<rect x={left} y={y+2} width={w} height="3" fill={color} opacity=".88" rx="1"/>}
              {w>label.length*(domain?7.6:6.7)+9&&<text textAnchor="middle" fill={domain?'white':color} x={left+w/2} y={top+bar/2+(domain?4:5)} fontWeight="600" fontSize={11}>{label}</text>}
            </g>
          })}
          {!lines.length&&<text fill={C.sub} x={L+9} y={y+h/2+4} fontSize={11}>当前范围未标注</text>}
        </g>
      }
      const Y=v=>y+h-3-(v-lo)*(h-6)/(hi-lo)
      const trace=seriesPath(row.values,view,x,Y,plot)
      const zero=Y(0),lineColor=C[row.color]
      const shape=trace+'L'+x(b)+' '+zero+'H'+x(a)+'Z'
      const grad='url(#'+uid+'-'+row.id+')'
      return <g key={row.id}>
        <Labels {...{row,C,tight,y}}/>
        {(row.signed?[lo,0,hi]:[lo,hi]).map(t=><text key={t} fill={C.sub} textAnchor="end" x={L-6} y={Y(t)+3} fontSize={tight?9:10}>{Number(t.toFixed(1))}</text>)}
        {row.id==='v3'&&<>
          <text fill={C.sub} x={L-6} textAnchor="end" y={Y(row.limit)+3} fontSize={tight?9:10}>{row.limit}</text>
          <path d={'M'+L+' '+Y(row.limit)+'H'+R} stroke={C.sub} opacity=".65" strokeDasharray="4 4"/>
        </>}
        {row.signed?<><clipPath id={uid+'-upper-'+row.id}><rect x={L} y={y} width={plot} height={h/2}/></clipPath>
          <clipPath id={uid+'-lower-'+row.id}><rect x={L} y={zero} width={plot} height={h/2}/></clipPath>
          <path d={'M'+L+' '+zero+'H'+R} stroke={C.sub} strokeOpacity=".45" strokeDasharray="3 3"/>
          {['upper','lower'].map((part,i)=><g key={part} clipPath={'url(#'+uid+'-'+part+'-'+row.id+')'}><path d={shape} fill={i?C.neg:C.pos} opacity=".26"/><path d={trace} fill="none" stroke={i?C.neg:C.pos} strokeWidth="1.35" strokeLinejoin="round"/></g>)}</>:
        <><path d={shape} fill={grad}/><path d={trace} fill="none" strokeWidth={row.id==='v3'?2:1.85} stroke={lineColor} strokeLinecap="round" strokeLinejoin="round"/></>}
        {row.lines&&<path d={seriesPath(row.lines,view,x,Y,plot)} fill="none" stroke={C.orange} strokeWidth="1.65" strokeDasharray="4 3"/>}
      </g>
    })}
    {unit>9&&Array.from({length:b-a+1},(_,j)=><text fontSize="11" fontFamily="Consolas,monospace" fill={C.ink} x={x(a+j)} y={B+16} textAnchor="middle" key={j}>{p.seq[a+j-1]}</text>)}
  </g>
})
function TrackMenu({tracks,extra,setTracks,importLine}){
  const [open,toggle]=useState(false),ref=useRef(null)
  useDismiss(ref,open,()=>toggle(false))
  useEffect(()=>{if(open)ref.current?.querySelector('.pl-menu')?.scrollIntoView({block:'nearest',inline:'nearest'})},[open])
  const opts=[['domain','UniProt 结构注释'],['v2','无序分数 · 叠加 V2'],['cat','catGRANULE 局部曲线'],['charge','净电荷 NCPR'],['low','低复杂度区域'],['entropy','Shannon 信息熵'],['hydro','疏水性'],...(extra.af?[['af','AlphaFold pLDDT']]:[]),...(extra.dis.length?[['dis','DisProt 实验区段']]:[]),...(extra.custom?[['custom','已导入的外部曲线']]:[])]
  return <div className="pl-menu-area" ref={ref}>
    <Btn sm icon={SlidersHorizontal} aria-expanded={open} onClick={()=>toggle(!open)}>轨道<ChevronDown size={12}/></Btn>
    {open&&<div className="pl-menu tracks"><strong>显示轨道</strong>
      {opts.map(([key,title])=><label key={key} className="pl-check"><input type="checkbox" checked={tracks[key]} onChange={()=>setTracks({...tracks,[key]:!tracks[key]})}/>{title}</label>)}
      <button className="pl-link" onClick={()=>{toggle(false);importLine()}}>导入外部曲线</button>
    </div>}
  </div>
}
export function Plot({p,d,spans,selection,setSelection,view,setView,extra,svgRef,importLine,onExport}){
  const {state,set,notice}=useLens(),{tracks,theme}=state
  const C=colors[theme],uid='ph'+useId().replace(/\W/g,'')
  const box=useRef(null),drag=useRef(null),[width,resize]=useState(730),[over,point]=useState(null),[draft,preview]=useState(null)
  const [where,edit]=useState(''),[focusIndex,focus]=useState(1)
  useEffect(()=>{
    const obs=new ResizeObserver(entries=>resize(Math.max(250,Math.round(entries[0].contentRect.width))))
    obs.observe(box.current)
    return ()=>obs.disconnect()
  },[])
  useEffect(()=>{point(null);preview(null);focus(Math.max(view[0],Math.min(view[1],selection?.[0]||view[0])))},[view])
  const [a,b]=view
  const rows=useMemo(()=>{
    let y=30
    return makeRows(p,d,spans,tracks,extra).map(r=>{const row={...r,y};y+=r.height+13;return row})
  },[p,d,spans,tracks,extra])
  const layout=useMemo(()=>{
    const tight=width<510,W=width,L=tight?84:113,R=W-12,plot=R-L
    const B=rows.at(-1).y+rows.at(-1).height,unit=plot/(b-a+1)
    return {W,L,R,B,plot,unit,tight,H:B+(unit>9?22:7),x:i=>L+(i-a+.5)*unit}
  },[width,rows,a,b])
  const {W,H,L,R,B,x,unit}=layout
  const active=draft||selection
  const [s,e]=active||[0,0]
  const rel=ev=>{
    const rect=svgRef.current.getBoundingClientRect()
    return (ev.clientX-rect.left)*W/rect.width
  }
  const pos=ev=>clamp(Math.floor((rel(ev)-L)/unit)+a,a,b)
  const keys=ev=>{
    if(!['ArrowLeft','ArrowRight','Home','End','Escape','Enter','+','=','-'].includes(ev.key))return
    ev.preventDefault();ev.stopPropagation()
    if(ev.key==='Escape'){setSelection(null);point(null);return}
    if(['+','=','-'].includes(ev.key)){setView(zoomed(view,p.n,ev.key==='-'?2:.5,focusIndex));return}
    if(ev.key==='Enter'){setSelection([focusIndex,focusIndex]);return}
    const next=clamp(ev.key==='Home'?a:ev.key==='End'?b:focusIndex+(ev.key==='ArrowRight'?1:-1)*(ev.ctrlKey?10:1),a,b)
    if(ev.shiftKey){
      const anchor=selection?selection[0]===focusIndex?selection[1]:selection[0]:focusIndex
      setSelection([Math.min(next,anchor),Math.max(next,anchor)])
    }
    focus(next);point(next)
  }
  const zoom=scl=>setView(zoomed(view,p.n,scl,active?(s+e)/2:undefined))
  const located=event=>{
    event.preventDefault()
    const value=parseRange(where,p.n)
    if(!value)return notice('请输入 1 至 '+num(p.n)+' 范围内的位置，例如 140–342。','warn')
    setSelection(value);setView(fitSpan(value,p.n));edit('')
  }
  return <section className="pl-card pl-plot">
    <div className="pl-plot-heading">
      <h2><ChartSpline size={19}/>序列图谱</h2>
      <div className="pl-inline pl-plot-tools">
        <TrackMenu {...{tracks,extra,importLine}} setTracks={tracks=>set({tracks})}/>
        <div className="pl-buttonpair"><Action label="缩小" icon={ZoomOut} disabled={a===1&&b===p.n} onClick={()=>zoom(2)}/><Action label="放大" icon={ZoomIn} disabled={b-a<10} onClick={()=>zoom(.5)}/></div>
        <Action label="重置到全长" icon={Scan} onClick={()=>{setView([1,p.n]);setSelection(null)}}/>
        <Action label="导出序列图" icon={Download} onClick={onExport}/>
      </div>
    </div>
    <div className="pl-plot-info"><div className="pl-inline"><span className="pl-dot blue"/>V3 无序{tracks.v2&&<><span className="pl-dot gold"/>V2</>}{tracks.cat&&<><span className="pl-dot purple"/>局部倾向</>}
      {tracks.charge&&<><span className="pl-dot green"/>正电<span className="pl-dot gold"/>负电</>}</div>
      <span>{a===1&&b===p.n?'全长 ':''}{textRange(view)} aa</span>
    </div>
    <div ref={box} className="pl-graph-box">
      <svg ref={svgRef} className="pl-graph" viewBox={'0 0 '+W+' '+H} width="100%" height={H} xmlns="http://www.w3.org/2000/svg"
        fontFamily="Inter, Segoe UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif" tabIndex={0} role="slider" aria-label="序列位置，用左右键移动，按 Shift 选择区间" aria-valuemin={a} aria-valuemax={b} aria-valuenow={over||focusIndex}
        aria-valuetext={(over||focusIndex)+' '+p.seq[(over||focusIndex)-1]+'，无序 '+fmt(d.v3.scores[(over||focusIndex)-1])} onKeyDown={keys} onBlur={()=>point(null)}
        onPointerDown={ev=>{
          if(ev.button!==0||rel(ev)<L||rel(ev)>R)return
          const i=pos(ev)
          ev.currentTarget.setPointerCapture(ev.pointerId)
          drag.current={i,pointer:ev.pointerId}
          point(i);preview([i,i])
        }} onPointerMove={ev=>{
          if(!drag.current&&(rel(ev)<L||rel(ev)>R)){point(null);return}
          const i=pos(ev)
          point(i)
          if(drag.current?.pointer===ev.pointerId){const start=drag.current.i;preview([Math.min(start,i),Math.max(start,i)])}
        }} onPointerUp={ev=>{
          if(ev.pointerId!==drag.current?.pointer)return
          const start=drag.current.i,i=pos(ev)
          drag.current=null
          ev.currentTarget.releasePointerCapture(ev.pointerId)
          const span=[Math.min(start,i),Math.max(start,i)]
          preview(null);setSelection(span);focus(i);point(null)
        }} onPointerCancel={()=>{drag.current=null;preview(null);point(null)}}
        onPointerLeave={()=>{if(!drag.current)point(null)}}>
        <Background {...{layout,p,view,rows,theme,uid}}/>
        {active&&e>=a&&s<=b&&<g>
          <rect x={x(Math.max(s,a))-unit/2} y="23" height={B-22} width={Math.max(1,(Math.min(e,b)-Math.max(s,a)+1)*unit)} fill={C.band} opacity=".13"/>
          {[x(Math.max(s,a))-unit/2,x(Math.min(e,b))+unit/2].map((v,i)=><path key={i} stroke={C.blue} strokeWidth={1.3} d={'M'+v+' 23V'+B}/>)}
        </g>}
        {over&&over>=a&&over<=b&&<g data-overlay="cursor">
          <path d={'M'+x(over)+' 23V'+B} stroke={C.hover} strokeWidth="1" strokeDasharray="3 2"/>
          {rows.filter(r=>r.values).map(r=>{
            const lo=r.min??0,hi=r.max??1
            return <circle key={r.id} fill={C[r.color]} stroke={C.paper} strokeWidth={1.4} r={4} cx={x(over)} cy={r.y+r.height-3-(r.values[over-1]-lo)*(r.height-6)/(hi-lo)}/>
          })}
        </g>}
      </svg>
      {over&&!draft&&<div className="pl-cross" style={{left:Math.max(0,Math.min(W-167,x(over)+(x(over)>W*.6?-176:12)))}}>
        <strong>{p.seq[over-1]} · {num(over)}</strong>
        {rows.filter(r=>r.values).map(r=><div key={r.id}><span>{r.title}</span><b>{fmt(r.values[over-1],r.id==='af'?1:3)}</b></div>)}
        {tracks.v2&&d.v2&&<div><span>V2 无序</span><b>{fmt(d.v2.scores[over-1])}</b></div>}
        {p.marks.filter(m=>['DOMAIN','ZN_FING','DNA_BIND','TRANSMEM','COILED','MOD_RES'].includes(m.type)&&m.a<=over&&m.b>=over).slice(0,2).map((m,i)=><small key={i}>{m.note||m.label}</small>)}
      </div>}
    </div>
    {(a>1||b<p.n)&&<div className="pl-overview">
      <span>{a}</span><input type="range" aria-label="平移图谱" min="1" max={p.n-(b-a)} value={a} onChange={e=>{const next=+e.target.value;setView([next,next+b-a])}}/><span>{b}</span>
      <button className="pl-link" onClick={()=>setView([1,p.n])}>全长</button>
    </div>}
    {extra.dis.length>0&&tracks.dis!==false&&<div className="pl-small">DisProt 已核对 {extra.dis.length} 条无序记录，重叠范围合并显示，可在位置注释中逐条查看。</div>}
    <div className="pl-plot-foot">
      {active?<div className="pl-inline"><b>{textRange(active)}</b><span>{num(e-s+1)} aa</span><button className="pl-link" onClick={()=>setView(fitSpan(active,p.n))}>放大选区</button><Action label="清除选区" icon={X} onClick={()=>setSelection(null)}/></div>:
        <span className="pl-hintline"><MousePointer2 size={15}/>移动查看位点，拖选分析区间</span>}
      <form className="pl-locate" onSubmit={located}><input aria-label="定位残基或区间" placeholder="位置或区间" title="例如 150 或 140-342" value={where} onChange={e=>edit(e.target.value)} maxLength={25}/><button title="定位" aria-label="定位"><LocateFixed size={15}/></button></form>
    </div>
  </section>
}
