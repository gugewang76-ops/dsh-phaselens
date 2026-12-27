import React,{useState,useMemo,useRef} from 'react'
import {ClipboardPaste,FileUp,Check,Trash2,Activity,ListPlus,ShieldCheck} from 'lucide-react'
import {exact,taxText} from '../core/library.js'
import {limits,parseFasta} from '../core/sequences.js'
import {Btn,Choices,Tax,Modal,Alert,Action,useLens,num} from './UI.jsx'
function lookupList(raw,catalog,tax){
  const lines=raw.split(/[\s,，;；]+/).filter(Boolean)
  if(lines.length>limits.records)throw Error('最多 120 个编号，请拆分到不同批次。')
  return lines.map(key=>{
    const matches=exact(catalog,key,tax)
    if(!matches.length)return {gene:key.slice(0,48),error:'本地未命中，请核对物种、主编号或基因名。'}
    if(matches.length>1)return {gene:key.slice(0,48),error:'有多个候选，请选物种或改用 '+matches.slice(0,4).map(x=>x.id+'（'+taxText(x.tax)+'）').join('、')}
    const r=matches[0]
    if(!r.usable)return {...r,error:'过短或含模型不支持的残基，可在蛋白页查注释。'}
    return r
  })
}
export function InputDialog({batch,close}){
  const {catalog,state,io,notice,open,assignId,addMany}=useLens()
  const [mode,choose]=useState(batch?'ids':'fasta'),[tax,select]=useState(batch?9606:state.searchTax)
  const [input,edit]=useState({ids:'',fasta:''}),[failure,fail]=useState(''),[dna,confirmDNA]=useState(false),[drop,setDrop]=useState(false)
  const file=useRef(),raw=input[mode]
  const update=(text,kind=mode)=>{edit(x=>({...x,[kind]:text}));fail('');confirmDNA(false)}
  const report=useMemo(()=>{
    try{return {rows:mode==='ids'?lookupList(raw,catalog,tax):parseFasta(raw)}}
    catch(e){return {rows:[],error:e.message}}
  },[raw,mode,tax,catalog])
  const valid=report.rows.filter(x=>!x.error)
  const uncertain=valid.some(x=>x.warnings?.some(v=>v.includes('仅见')))
  const aa=valid.reduce((a,b)=>a+b.n,0)
  const multiple=batch||valid.length>1
  const demo=async()=>{
    try{
      if(mode==='ids'){select(9606);update('G3BP1\nFUS\nNPM1\nTP53\nHBA1\nACTB\nTARDBP\nSNCA');return}
      const ids=batch?['Q13283','P35637','P60709']:['P35637']
      const rows=await Promise.all(ids.map(k=>io.getRecord(catalog.byId.get(k))))
      update(rows.map(x=>'>'+x.gene+' | '+x.id+'\n'+x.seq.match(/.{1,70}/g).join('\n')).join('\n'),'fasta')
    }catch{fail('无法读取内置示例。')}
  }
  const load=async f=>{
    if(!f)return
    if(f.size>limits.file){fail('文件超过 2 MB，请拆成较小的 FASTA。');return}
    try{
      const s=await f.text()
      if(s.includes('\0')){fail('无法识别二进制文件，请使用 UTF-8 文本。');return}
      const detected=s.trimStart().startsWith('>')||/\.(fa|faa|fasta)$/i.test(f.name)?'fasta':mode
      choose(detected);update(s,detected)
    }catch{fail('无法读取这个文件，请重新选择。')}
  }
  const submit=()=>{
    if(!valid.length||report.error||uncertain&&!dna)return
    const rows=assignId(valid)
    if(multiple){
      if(!addMany(rows)){fail('列表超过 120 条或 200,000 aa，请移除部分条目。');return}
    }else open(rows[0])
    if(valid.length<report.rows.length)notice('已跳过 '+(report.rows.length-valid.length)+' 条需核对的输入','warn')
    close()
  }
  return <Modal wide title={batch?'添加待比较蛋白':'输入蛋白质序列'} icon={ClipboardPaste} close={close}
    footer={<><span className="pl-foot-summary">可用 {valid.length} 条 · {num(aa)} aa</span><Btn onClick={close}>取消</Btn>
      <Btn kind="primary" disabled={!valid.length||!!failure||!!report.error||uncertain&&!dna} icon={multiple?ListPlus:Activity} onClick={submit}>
        {multiple?'加入比较':'开始分析'}{report.rows.length>1?'（'+valid.length+'）':''}</Btn></>}>
    <div className="pl-between wrap"><Choices label="输入格式" value={mode} onChange={v=>{choose(v);fail('')}} choices={[['fasta','序列 / FASTA'],['ids','编号或基因列表']]}/>
      <div className="pl-inline">{mode==='ids'&&<Tax value={tax} onChange={select}/>}<button className="pl-link" onClick={demo}>载入示例</button></div></div>
    <p className="pl-muted">{mode==='fasta'?'可输入单条氨基酸序列或多条 FASTA。多条记录请各用一行 > 标题分隔。':'每行一个 UniProt 主编号或基因，可用逗号和空格分隔。请检查物种，有多个候选时使用主编号。'}</p>
    <div className={'pl-drop '+(drop?'drag':'')} onDragOver={e=>{e.preventDefault();setDrop(true)}} onDragLeave={()=>setDrop(false)} onDrop={e=>{e.preventDefault();setDrop(false);load(e.dataTransfer.files[0])}}>
      <textarea data-focus aria-label={mode==='fasta'?'输入氨基酸序列':'输入编号列表'} spellCheck="false" value={raw} onChange={e=>update(e.target.value)}
        placeholder={mode==='fasta'?'>蛋白名称\n在此粘贴序列，或拖入 .fa、.faa、.fasta、.txt 文件':'Q13283\nP35637\nNPM1\nTP53'}/>
      <div className="pl-between"><input ref={file} type="file" accept=".fasta,.txt,.faa,.fa,.csv,.tsv" hidden onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
        <Btn sm icon={FileUp} onClick={()=>file.current.click()}>从文件读取</Btn>
        <span className="pl-small">≤ 2 MB · 最多 120 条</span>{raw&&<Action label="清空输入" icon={Trash2} onClick={()=>update('')}/>}
      </div>
    </div>
    {failure||report.error?<Alert kind="error">{failure||report.error}</Alert>:!!report.rows.length&&<div className="pl-import-rows">
      {report.rows.map((r,i)=><div key={i} className={r.error?'bad':''}>
        <span>{r.error?'!':<Check size={15}/>}</span><span><b>{r.gene}</b>{r.source!=='input'&&r.id?' · '+r.id+' · '+taxText(r.tax):''}<small>{r.error||r.warnings?.join(' · ')}</small></span>
        <strong>{r.n!==undefined?num(r.n)+' aa':'需核对'}</strong>
      </div>)}
    </div>}
    {uncertain&&<label className="pl-check"><input type="checkbox" checked={dna} onChange={e=>confirmDNA(e.target.checked)}/>我已确认输入是蛋白质序列</label>}
    <div className="pl-small privacy"><ShieldCheck size={15}/>{mode==='fasta'?'原始序列只在此界面计算。FASTA 标题不用于关联数据库。单条 21–50,000 aa，合计不超过 200,000 aa。':'只匹配插件内置的人和小鼠审阅条目，输入不会提交给外部数据库。'}</div>
  </Modal>
}
