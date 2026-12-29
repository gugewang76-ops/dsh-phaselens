import {windowsComparison} from './core/review.js'
import {getCatalog,getEngine,getRecord} from './storage.js'
import {getMembers,search,compareSets,accession,ROLE,sourceNote,experimental} from './core/library.js'
import {roleEvidence,originNames} from './core/roles.js'
import {contextFor} from './core/population.js'
import {analyse,checkSequence} from './core/sequences.js'
import {uniUrl,goUrl} from './core/references.js'
export {localRoute} from './storage.js'
export {onlineRoute} from './live.js'
export const definitions=[]
const str=(description,maxLength=64)=>({type:'string',description,minLength:1,maxLength})
const num=(description,minimum,maximum)=>({type:'integer',description,minimum,maximum})
const taxon={type:'integer',enum:[9606,10090],description:'人 9606 或小鼠 10090'}
const acc=str('不含异构体后缀的 UniProtKB 主编号，如 Q13283。',10)
const cap=n=>Number(n.toFixed(5))
const descRow=r=>({accession:r.id,gene:r.gene,protein:r.title,taxon:r.tax,aa:r.n,entry:r.entry,sequenceVersion:r.version,
 role:r.role?{class:r.role,name:ROLE[r.role],sequenceMatches:r.referenceOnly?null:r.match===1}:null,uniprot:uniUrl(r.id)})
function define(id,description,properties,required,fn){
  definitions.push({name:'phaselens_'+id,description:'相分离实验室 · PhaseLab | '+description,parameters:{type:'object',additionalProperties:false,properties,required},
    output:{schema:{type:'string'},render:(_,text)=>[{type:'text',text}]},
    async execute(args,{signal}={}){
      signal?.throwIfAborted()
      try{
        if(!args||typeof args!=='object'||Array.isArray(args)||required.some(k=>!Object.hasOwn(args,k)))throw Error('必填参数为 '+required.join('、'))
        for(const [key,value] of Object.entries(args)){
          if(!Object.hasOwn(properties,key))throw Error('不支持的参数，请使用 '+Object.keys(properties).join('、'))
          const f=properties[key]
          if((f.enum&&!f.enum.includes(value))||(f.type==='integer'&&(!Number.isInteger(value)||value<f.minimum||value>f.maximum))||
            (f.type==='string'&&(typeof value!=='string'||!value.trim()||value.length>f.maxLength)))throw Error('参数 '+key+' 不符合要求。')
        }
        const data=await fn(args,await getCatalog())
        return JSON.stringify({ok:true,sources:sourceNote,...data})
      }catch(e){return JSON.stringify({ok:false,message:e.code?'无法读取内置文件，请重新安装发行包。':e.message})}
    }})
}
function resolve(c,raw){
  const key=raw.toUpperCase().trim()
  const r=accession.test(key)?c.byId.get(key):null
  if(!r)throw Error('内置人和小鼠审阅库未命中，请使用 phaselens_lookup 核实编号。')
  return r
}
define('lookup','按 query 查本地 UniProtKB 人鼠审阅蛋白。支持主编号、基因、别名和英文名称。多条命中时先核对物种。',{query:str('如 G3BP1、P53 或 Q13283'),taxon},['query'],(a,c)=>{
  const rows=search(c,a.query,a.taxon,11)
  return {items:rows.slice(0,10).map(descRow),more:rows.length>10}
})
define('analyze','按已确认的 accession 本地计算无序区与相分离倾向。只接受公开编号，不需要上传序列。',{accession:acc},['accession'],async(a,c)=>{
  const r=await getRecord(resolve(c,a.accession)),error=checkSequence(r.seq)
  if(error)throw Error(error)
  if(r.n>10000)throw Error('超长蛋白请在相分离实验室侧栏运行后台分析。')
  const d=analyse(await getEngine(),r.seq,{compare:false})
  const review=windowsComparison(r,d)
  return {...descRow(r),...(review.length?{windowsComparison:review}:{}),coordinates:'1-based inclusive',metapredictV3:{mean:cap(d.summary.mean),fractionAtLeast05:cap(d.summary.fraction),
      segmentCoverage:cap(d.summary.idr),segments:d.v3.spans.slice(0,80).map(([x,y])=>[x+1,y]),total:d.v3.spans.length},
    catGRANULE2:{branch:'sequence-only',score:d.cat.score},referenceDistribution:contextFor(r,d),psap:r.psap?{score:r.psap[0],rank:r.psap[1],population:20372,scope:'UniProtKB 2026_04 人类固定参考集，同分取平均名次，可能含训练样本'}:null,
    properties:{NCPR:cap(d.full.ncpr),FCR:cap(d.full.fcr),aromatic:cap(d.full.aromatic),meanHydropathy:cap(d.full.hydro)},
    note:'分数表示模型倾向，不能解释成 LLPS 发生概率。区段覆盖与逐残基过阈比例采用不同规则。'}
})
define('evidence','按 accession 检索本地 GO 定位、否定关系、证据码和 LLPS 角色。',{accession:acc,page:num('页码，默认 1',1,500)},['accession'],(a,c)=>{
  const r=resolve(c,a.accession),s=((a.page||1)-1)*30
  return {...descRow(r),roleSources:roleEvidence(r),page:a.page||1,total:r.go.length,rows:r.go.slice(s,s+30).map(g=>({site:c.terms[g.i].name,go:c.terms[g.i].code,link:goUrl(c.terms[g.i].code),
    relation:g.relation,negated:g.negative,evidence:g.code,experimental:experimental.has(g.code),source:g.provider,reference:g.ref,date:g.date})),
    note:'仅限所选 GO 精确术语，未收录不代表阴性。细胞定位与驱动相分离是不同问题。'}
})
define('atlas','查询内置凝聚体成员或两集合交集。按 GO 精确术语或中文名称查，term 为 LLPS 时查角色整理集，省略 term 列术语。',{term:str('例如 GO:0010494 或 应激颗粒'),other:str('可选第二术语，例如 P 小体'),taxon,
 role:{type:'string',enum:Object.keys(ROLE),description:'LLPS 模式可限定 DE 驱动、CE 客户、C_D 双重、ND 无序对照、NP 结构对照'},origin:{type:'string',enum:originNames,description:'LLPS 模式可选整理集的来源。'},
 evidence:{type:'string',enum:['experimental','direct','electronic','other'],description:'实验、IDA、IEA 或其他依据'},page:num('页码，默认 1',1,500)},[],(a,c)=>{
  if(a.term?.trim().toUpperCase()==='LLPS'){
    if(a.other||a.evidence)throw Error('LLPS 模式支持 role、origin、taxon 和 page。')
    const items=getMembers(c,'llps',{extended:true,tax:a.taxon,origin:a.origin,role:a.role})
    const start=((a.page||1)-1)*20
    return {term:'LLPS',source:'PPMC-lab 94728fa',page:a.page||1,total:items.length,
       rows:items.slice(start,start+20).map(r=>({accession:r.id,gene:r.gene,local:!r.referenceOnly,taxon:r.tax||null,classification:roleEvidence(r)})),
       note:'每页 20 条。来源分组出自整理集。未关联本地人鼠条目时物种留空，不能继承预测或位点。ND 与 NP 为研究对照组。'}
  }
  if(a.role||a.origin)throw Error('角色和整理集来源请指定 term 为 LLPS。')
  const term=t=>c.groups.find(v=>[v.code.toUpperCase(),v.name.toUpperCase(),v.en.toUpperCase()].includes(t.trim().toUpperCase()))
  const left=a.term&&term(a.term),right=a.other&&term(a.other)
  if(!left||a.other&&!right)return {guide:'从以下精确术语中选择，或用 LLPS 查角色与来源分组。',terms:c.groups.map(x=>[x.code,x.name,x.en])}
  const opts={tax:a.taxon,evidence:a.evidence}
  const A=getMembers(c,left.i,opts),B=right&&getMembers(c,right.i,opts)
  const result=B?compareSets(A,B).both:A
  const start=((a.page||1)-1)*25
  return {term:left.name,totalA:A.length,other:right?.name,totalB:B?.length,page:a.page||1,taxon:a.taxon||'9606 + 10090',resultTotal:result.length,
    rows:result.slice(start,start+25).map(descRow),note:'按 UniProtKB 主编号统计，排除 NOT，精确 GO 术语，不向子项扩展。'}
})
