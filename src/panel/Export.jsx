import React,{useState} from 'react'
import {FileDown,ChartLine,FileText,TableProperties,Dna,MessageCircleMore,FileSpreadsheet,Image,Check} from 'lucide-react'
import {Btn,Alert,Modal,useLens,nameOf,textRange} from './UI.jsx'
import {filePrefix,tsv,saveText,makeSummary,saveGraphic,residueRows,evidenceRows,describeSpec} from './reports.js'
import {matchRemote} from '../core/references.js'
export function ExportDialog({data,close}){
  const {notice,catalog,compose}=useLens()
  const [kind,set]=useState(data.first),[pending,busy]=useState(false),[err,fail]=useState('')
  const {p,d,svg,view,selection,spec,tracks,custom,live}=data
  const items=[
    ['summary','分析摘要','Markdown · 含方法、来源和 PMID，不含原始序列',FileText],
    ...(d?[
      ['svg','矢量图谱','SVG · 保留当前范围、轨道和选区',ChartLine],
      ['png','高清图谱','PNG · 当前图谱的 2 倍分辨率',Image],
      ['scores','逐残基表','TSV · 含全长氨基酸与本地计算数据',TableProperties]
    ]:[]),
    ...(p.go?.length?[['go','GO 证据表','TSV · 含否定关系、参考依据和归属',FileSpreadsheet]]:[]),
    ['fasta','蛋白序列','FASTA · '+(selection?'当前选区 '+textRange(selection):'完整序列'),Dna],
    ...(compose&&p.source==='catalog'?[['draft','在 DSH 中讨论','将公开编号和问题放入对话草稿',MessageCircleMore]]:[])
  ]
  const run=async()=>{
    busy(true);fail('')
    const name=filePrefix(p)
    try{
      const extra=[]
      if(live.af?.state==='ok'&&tracks.af&&matchRemote(p,live.af))extra.push('AlphaFold DB')
      if(tracks.dis!==false&&live.dis?.state==='ok'&&matchRemote(p,live.dis)&&live.dis.rows.some(r=>r.confirmed&&r.term==='IDPO:0000002'&&r.name.toLowerCase()==='disorder'))extra.push('DisProt')
      if(tracks.custom&&custom)extra.push('导入 · '+custom.name)
      if(kind==='summary')saveText(name+'.md',makeSummary(data,catalog))
      if(['svg','png'].includes(kind)){
        const title=nameOf(p)+'  |  '+textRange(view)+' aa  ·  PhaseLab'
        const sub=describeSpec(spec)+' · '+(tracks.v2?'V2 对照 · ':'')+(tracks.cat?'catGRANULE 2.0 序列模型':'')
        const trail=(p.source==='input'?'自定义序列  ':'UniProtKB '+(p.source==='catalog'?'2026_04':'online')+' · CC BY 4.0  ')+extra.join(' · ')+(selection?'  |  选区 '+textRange(selection):'')+'  |  1-based inclusive'
        await saveGraphic(name+'-plot',svg,[title,sub,trail],kind==='png')
      }
      if(kind==='scores')saveText(name+'-scores.tsv',tsv(residueRows(data)))
      if(kind==='go')saveText(name+'-go.tsv',tsv(evidenceRows(p,catalog)))
      if(kind==='fasta'){
        const [a,b]=selection||[1,p.n]
        const seq=p.seq.slice(a-1,b),label=p.source==='input'?p.gene:p.id+' '+p.gene+' UniProtKB '+(p.source==='catalog'?'2026_04':'online')+' SV='+(p.version||'unknown')+' CC-BY-4.0 https://www.uniprot.org/uniprotkb/'+p.id
        saveText(name+(selection?'-'+a+'-'+b:'')+'.fasta','>'+label.replace(/[\r\n>]/g,' ')+' range='+a+'-'+b+'\n'+seq.match(/.{1,70}/g).join('\n')+'\n')
      }
      if(kind==='draft')await compose('请用相分离实验室的本地工具分析 '+p.id+'（'+p.gene+'，Taxon '+p.tax+'）的无序区与相分离倾向，列出 GO 定位和文献。请分别说明预测、实验记录与推断的局限。')
      close();notice(kind==='draft'?'已打开对话草稿':'已发起文件下载')
    }catch(e){fail(e.message||'导出失败，请检查保存位置。')}
    finally{busy(false)}
  }
  return <Modal title="导出与分享" icon={FileDown} close={close} wide footer={<><Btn onClick={close}>取消</Btn><Btn kind="primary" icon={kind==='draft'?MessageCircleMore:FileDown} spin={pending} disabled={pending} onClick={run}>{kind==='draft'?'打开草稿':'下载文件'}</Btn></>}>
    <p className="pl-muted">{nameOf(p)} · 坐标从 1 开始，包含首尾残基。</p>
    <div className="pl-export-choices">{items.map(([id,title,detail,Icon])=><button key={id} aria-pressed={kind===id} className={kind===id?'active':''} onClick={()=>{set(id);fail('')}}>
      <Icon size={18}/><div><b>{title}</b><small>{detail}</small></div>{kind===id&&<Check size={15}/>}</button>)}</div>
    {err&&<Alert kind="error">{err}</Alert>}
    {kind==='draft'?<Alert>草稿中含公开编号和问题。发出后，内容会按当前对话配置交给模型处理。</Alert>:
    <Alert>{kind==='scores'||kind==='fasta'?'文件含序列，请选择合适的保存位置。':'摘要不转存外部数据库整表或原文。'}{(kind==='svg'||kind==='png')?'图形保留当前可见的导入和在线轨道，分享前请核对来源许可。':'逐位表只导出插件本地计算的数值。'}{p.source!=='input'?' 使用 UniProtKB 数据请保留 CC BY 4.0 署名。':''}</Alert>}
  </Modal>
}
