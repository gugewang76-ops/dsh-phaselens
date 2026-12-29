import {roleIndex,originByCode} from './roles.js'
export const ROLE={
  DE:'驱动蛋白',CE:'客户蛋白',C_D:'双重角色',ND:'无序对照',NP:'结构对照'
}
export const roleHint={
  DE:'仅入选整理集的驱动组',CE:'仅入选整理集的客户组，可能被招募至凝聚体',C_D:'在不同资料中分别入选驱动组和客户组',
  ND:'来自研究中的无序蛋白对照集，不能推断其不发生 LLPS',NP:'来自研究中的结构蛋白对照集，不能推断其不发生 LLPS'
}
export const taxText=n=>Number(n)===9606?'人':Number(n)===10090?'小鼠':n?'Taxon '+n:'未指定物种'
export const taxLatin=n=>Number(n)===9606?'Homo sapiens':Number(n)===10090?'Mus musculus':''
export const accession=/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})$/
export function publicIdentifier(s){
  if(typeof s!=='string'||s.length>16)return false
  if(accession.test(s))return true
  const parts=s.split('-')
  return parts.length===2&&accession.test(parts[0])&&/^[1-9]\d{0,4}$/.test(parts[1])
}
export const isIsoform=s=>publicIdentifier(s)&&s.includes('-')
export const labelMap={DOMAIN:'结构域',REGION:'区域',COMPBIAS:'组成偏倚',REPEAT:'重复',COILED:'卷曲螺旋',MOTIF:'基序',TRANSMEM:'跨膜区',MOD_RES:'修饰',DNA_BIND:'DNA 结合',ZN_FING:'锌指'}
export const codeMap={IDA:'直接测定',EXP:'实验支持',IEP:'表达模式',IGI:'遗传互作',IPI:'物理互作',IMP:'突变表型',HDA:'高通量直接测定',HMP:'高通量表型',HGI:'高通量遗传互作',HEP:'高通量表达',HTP:'高通量实验',IBA:'祖先生物学特征推断',IEA:'电子注释',ISS:'序列或结构相似性',ISO:'直系同源推断',ISA:'序列比对',ISM:'序列模型',TAS:'可追溯作者陈述',NAS:'作者陈述',IC:'整理者推断',ND:'缺少生物学数据',RCA:'计算分析'}
export const experimental=new Set('EXP IDA IPI IMP IGI IEP HTP HDA HMP HGI HEP'.split(' '))
export const evidenceName=code=>codeMap[code]||'其他依据'
export function evidenceMatches(rec,kind){
  switch(kind){
    case 'direct':return rec.code==='IDA'
    case 'experimental':return experimental.has(rec.code)
    case 'electronic':return rec.code==='IEA'
    case 'other':return !experimental.has(rec.code)&&rec.code!=='IEA'
    default:return true
  }
}
export function pmids(value){
  return [...new Set([...String(value||'').matchAll(/(?:PubMed|PMID):(\d{1,10})\b/gi)].map(x=>x[1]))]
}
export function featureMark(v){
  const [a,b,type,note,evidence]=v
  return {a,b,type,note,evidence,refs:pmids(evidence),source:'UniProt',label:labelMap[type]||type}
}
export function makeCatalog(manifest){
  if(manifest?.format!==1||manifest.count!==manifest.rows?.length||!Array.isArray(manifest.terms)||!Array.isArray(manifest.annotations))throw Error('本地索引版本不兼容。')
  const byId=new Map()
  const rows=manifest.rows.map(v=>{
    const [id,gene,tax,n,title,entry,version,alias,role,match,psap,part,disprot,usable]=v
    const names=[gene,entry,...(gene.includes(';')?gene.split(/\s*;\s*/):[]),...alias.split(/[\s;]+/).filter(Boolean)].map(name=>name.toUpperCase())
    const row={id,gene,tax,n,title,entry,version,alias,role,match,psap,part,disprot,usable,names,lower:title.toLowerCase(),go:[],sites:[]}
    byId.set(id,row)
    return row
  })
  const terms=manifest.terms.map(([code,name,en,place,remote,alias],i)=>({i,code:'GO:'+code,name,en,place,remote,alias,ids:new Set()}))
  for(const v of manifest.annotations){
    const [id,i,relation,code,ref,provider,date,withFrom,extension]=v, row=byId.get(id),term=terms[i]
    if(!row||!term)throw Error('注释与索引版本不一致。')
    const negative=relation.split('|').includes('NOT')
    row.go.push({i,relation,code,ref,provider,date,withFrom,extension,negative})
    if(!negative){
      term.ids.add(id)
      if(!row.sites.includes(i))row.sites.push(i)
    }
  }
  const groups=terms.filter(t=>t.ids.size>0)
  const roles=roleIndex(byId)
  return {byId,rows,terms,groups,roles,versions:{uniprot:manifest.uniprot,go:manifest.go,roles:manifest.roles,psap:manifest.psap},nGo:manifest.annotations.length}
}
export function search(catalog,raw,tax=0,limit=12){
  const q=String(raw||'').trim().toUpperCase()
  if(!q||!catalog)return []
  const lower=q.toLowerCase(),result=[]
  for(const row of catalog.rows){
    if(tax&&row.tax!==Number(tax))continue
    const {id,names}=row
    let rank
    if(id===q)rank=0
    else if(names[0]===q)rank=1
    else if(names.includes(q))rank=2
    else if(names[0].startsWith(q))rank=3
    else if(id.startsWith(q))rank=4
    else if(q.length>1&&names.some(n=>n.startsWith(q)))rank=5
    else if(q.length>1&&names[0].includes(q))rank=6
    else if(q.length>2&&row.lower.includes(lower))rank=7
    else continue
    result.push({row,rank})
  }
  return result.sort((a,b)=>a.rank-b.rank||a.row.names[0].length-b.row.names[0].length||a.row.tax-b.row.tax||a.row.id.localeCompare(b.row.id)).slice(0,limit).map(o=>o.row)
}
export function exact(catalog,query,tax=0){
  const q=String(query).trim().toUpperCase()
  const isSelected=r=>!tax||r.tax===Number(tax)
  if(catalog.byId.has(q))return [catalog.byId.get(q)].filter(isSelected)
  return catalog.rows.filter(r=>isSelected(r)&&r.names.includes(q))
}
export function extractRecord(row,part){
  const v=part.find(entry=>entry[0]===row.id)
  if(!v||v[1].length!==row.n||!Array.isArray(v[2]))throw Error('序列与索引不一致，请检查插件版本。')
  return {...row,seq:v[1],marks:v[2].map(featureMark),mgi:v[3],ensembl:v[4],source:'catalog'}
}
export function getMembers(catalog,i,{tax=0,evidence='',role='',q='',origin='',extended=false}={}){
  const term=catalog.terms[i], text=q.trim().toUpperCase()
  const rows=i==='llps'?(extended?catalog.roles.rows:catalog.rows.filter(r=>r.role)):[...(term?.ids||[])].map(k=>catalog.byId.get(k))
  return rows.filter(row=>{
    if(tax&&row.tax!==Number(tax))return false
    if(role&&row.role!==role)return false
    if(origin&&!row.sourceLabels?.some(x=>originByCode[x]===origin))return false
    if(text&&!row.id.includes(text)&&!row.names.some(n=>n.includes(text))&&!row.lower.includes(text.toLowerCase()))return false
    return i==='llps'||!evidence||row.go.some(r=>r.i===i&&!r.negative&&evidenceMatches(r,evidence))
  })
}
export function compareSets(a,b){
  const A=new Set(a.map(p=>p.id)),B=new Set(b.map(p=>p.id))
  return {onlyA:a.filter(p=>!B.has(p.id)),both:a.filter(p=>B.has(p.id)),onlyB:b.filter(p=>!A.has(p.id))}
}
export function sourceFor(mark){
  const e=mark.evidence||''
  if(e.includes('ECO:0000269'))return '实验依据'
  if(e.includes('ECO:0000250'))return '同源转引'
  if(e.includes('ECO:0000256')||e.includes('ECO:0000255'))return '模型或规则'
  return mark.source||'来源注释'
}
export {version} from '../brand.js'
export const sourceNote='UniProtKB 2026_04（CC BY 4.0） · GO 2026-08-05（CC BY 4.0） · PPMC-lab 94728fa（MIT）'
