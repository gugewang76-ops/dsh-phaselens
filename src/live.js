import {ONLINE} from './core/assets.js'
import {publicIdentifier,isIsoform} from './core/library.js'
import {jsonBody,reply} from './storage.js'
const mloRoot='https://mlos.leloir.org.ar/api/'
const quickId=/^[a-z0-9_]{1,85}$/
const termString=v=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,180):''
const clean=v=>termString(v).slice(0,80)
const strArray=x=>Array.isArray(x)?x.map(clean).filter(Boolean).slice(0,80):[]
const papers=a=>[...new Set(a.filter(x=>/^[1-9]\d{0,9}$/.test(x)).map(String))]
const bool=x=>typeof x==='boolean'?x:null
const between=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b
const validRange=(a,b,n=1000000)=>between(a,1,n)&&between(b,a,n)
const problem=kind=>{throw Object.assign(Error(kind),{state:kind})}
function expect(v){if(!v)problem('malformed')}
const count=n=>between(n,0,100000000)?n:0
const clipped=(rows,size)=>({rows:rows.slice(0,size),total:rows.length,truncated:rows.length>size})
function exactKeys(q,keys){return Object.keys(q).length===keys.length&&keys.every(k=>Object.hasOwn(q,k))}
export function destination(q){
  if(!q||Array.isArray(q)||typeof q!=='object')return null
  const {kind,id}=q
  if(kind==='list'&&exactKeys(q,['kind']))return mloRoot+'mlos'
  if(kind==='members'){
    if(!exactKeys(q,['kind','mlo','page','tax','role'])||!between(q.page,1,5000)||typeof q.mlo!=='string'||!quickId.test(q.mlo)||![0,9606,10090].includes(q.tax)||!['','driver','component','regulator'].includes(q.role))return null
    const s=new URLSearchParams({mlo:q.mlo,page:String(q.page),per_page:'25'})
    if(q.tax)s.set('taxon_id',String(q.tax))
    if(q.role)s.set('role',q.role)
    return mloRoot+'proteins?'+s
  }
  if(kind==='papers'){
    if(!exactKeys(q,['kind','ids'])||!Array.isArray(q.ids)||!between(q.ids.length,1,8)||!q.ids.every(v=>typeof v==='string'&&/^[1-9]\d{0,9}$/.test(v)))return null
    const s=new URLSearchParams({query:'('+q.ids.map(v=>'EXT_ID:'+v).join(' OR ')+') AND SRC:MED',format:'json',pageSize:'8'})
    return 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+s
  }
  if(!publicIdentifier(id)||isIsoform(id)&&!['mlo','uni'].includes(kind))return null
  if(kind==='dis')return exactKeys(q,['kind','id','dp'])&&typeof q.dp==='string'&&/^DP\d{5,8}$/.test(q.dp)?'https://disprot.org/api/v2/proteins/'+q.dp:null
  if(!exactKeys(q,['kind','id']))return null
  switch(kind){
    case 'mlo':return mloRoot+'protein/'+id
    case 'phase':return 'https://phasepro.elte.hu/rest/'+id+'.json'
    case 'mobi':return 'https://mobidb.org/api/v1/protein/'+id+'/features'
    case 'interpro':return 'https://www.ebi.ac.uk/interpro/api/entry/interpro/protein/uniprot/'+id+'/?page_size=100'
    case 'af':return 'https://alphafold.ebi.ac.uk/api/prediction/'+id
    case 'uni':return 'https://rest.uniprot.org/uniprotkb/'+id+'.json?fields=accession,id,gene_primary,protein_name,organism_name,length,sequence,sequence_version,xref_disprot'
    default:return null
  }
}
function toSequence(s){expect(typeof s==='string'&&/^[A-Z]{1,50000}$/.test(s));return s}
function assertId(found,want){if(found!==want)problem('mismatch')}
function mloRecord(id,d){
  assertId(d.uniprot_id,id)
  const seq=toSequence(d.sequence)
  expect(Number(d.sequence_length)===seq.length&&Array.isArray(d.mlo_annotations)&&Number(d.taxon_id)>0)
  const rows=d.mlo_annotations.map(x=>{
    expect(clean(x.source_db)&&clean(x.unified_mlo))
    return {mlo:clean(x.unified_mlo),source:clean(x.source_db),original:clean(x.source_mlo),originalRole:clean(x.source_role),role:clean(x.unified_role),
      place:clean(x.spatial_location),context:clean(x.physiological_state),cell:clean(x.cell_type_context),evidence:clean(x.evidence_type),
      subtype:clean(x.driver_subtype),classes:strArray(x.source_class),refs:papers(Array.isArray(x.evidence_pmids)?x.evidence_pmids:[])}
  })
  return {...clipped(rows,700),seq,tax:Number(d.taxon_id),gene:clean(d.gene_name)}
}
function directory(d){
  expect(Array.isArray(d.mlos)&&between(d.total,0,2500))
  const rows=d.mlos.filter(x=>quickId.test(x.unified_mlo)).map(x=>({mlo:clean(x.unified_mlo),location:clean(x.spatial_location),scope:clean(x.taxonomic_scope),n:count(x.protein_count),drivers:count(x.driver_count),sources:strArray(x.sources)}))
  return {rows,total:d.total,truncated:rows.length<d.total}
}
function members(d,q){
  expect(Array.isArray(d.proteins)&&between(d.total,0,100000000)&&d.page===q.page&&d.per_page===25&&d.proteins.length<=25)
  const f=d.filters_applied
  if(f?.mlo!==q.mlo||q.tax&&Number(f.taxon_id)!==q.tax||q.role&&f.role!==q.role)problem('mismatch')
  const rows=d.proteins.map(p=>{
    const supported=publicIdentifier(p.uniprot_id)
    if(Array.isArray(p.mlos)&&!p.mlos.includes(q.mlo))problem('mismatch')
    return {id:clean(p.uniprot_id),supported,gene:clean(p.gene_name),title:termString(p.protein_name),n:count(p.sequence_length),organism:clean(p.organism),sources:strArray(p.source_dbs)}
  })
  return {rows,total:d.total,page:d.page,size:25,mlo:q.mlo,role:q.role,tax:q.tax,omittedLinks:rows.filter(p=>!p.supported).length,truncated:d.total>rows.length}
}
function phase(d){
  if(typeof d==='string')d=JSON.parse(d)
  expect(Array.isArray(d))
  const rows=d.map(r=>{
    const x=r.fields
    expect(x&&r.model==='phasep.phasep')
    const ids=[...String(x.pmids||'').matchAll(/(?:^|[,\s;])(\d{5,10})(?=\D|$)/g)].map(m=>m[1])
    return {phase:count(x.phase_id),bounds:termString(x.boundaries),organelles:termString(x.organelles),forms:termString(x.forms),
      vivo:bool(x.in_vivo),vitro:bool(x.in_vitro),refs:papers([...ids,...(String(x.region_ref||'').match(/\b\d{5,10}\b/g)||[])])}
  })
  return clipped(rows,80)
}
function mobi(d,id){
  assertId(d.accession,id)
  expect(d.coordinate_system==='1-based-inclusive'&&Array.isArray(d.annotations))
  const rows=[]
  for(const x of d.annotations){
    if(!['disorder','phase_separation','low_complexity','lip'].includes(x.feature))continue
    if(!validRange(x.start,x.end))continue
    rows.push({a:x.start,b:x.end,kind:clean(x.feature),evidence:clean(x.evidence),source:clean(x.source),annotation:clean(x.annotation_id)})
  }
  rows.sort((a,b)=>Number(b.evidence==='curated')-Number(a.evidence==='curated')||a.a-b.a)
  return clipped(rows,450)
}
function dis(d,q){
  assertId(d.disprot_id,q.dp)
  assertId(String(d.acc).split('-')[0],q.id)
  const seq=toSequence(d.sequence)
  expect(Number(d.length)===seq.length&&Array.isArray(d.regions))
  const rows=d.regions.filter(r=>validRange(r.start,r.end,seq.length)&&r.released!==false).map(r=>({
    a:r.start,b:r.end,region:clean(r.region_id),name:clean(r.term_name),term:clean(r.term_id),confirmed:!!r.validated,method:termString(r.ec_name),
    refs:r.reference_source==='pmid'?papers([r.reference_id]):[]}))
  return {...clipped(rows,300),seq,tax:Number(d.ncbi_taxon_id),accession:clean(d.acc),dp:q.dp}
}
function interpro(d,q){
  expect(Array.isArray(d.results))
  const rows=[]
  for(const v of d.results){
    for(const p of v.proteins||[]){
      assertId(p.accession.toUpperCase(),q.id)
      const spans=[]
      for(const l of p.entry_protein_locations||[])for(const f of l.fragments||[])if(validRange(f.start,f.end,p.protein_length))spans.push([f.start,f.end])
      const meta=v.metadata
      if(/^IPR\d{6,9}$/.test(meta?.accession))rows.push({id:meta.accession,title:termString(meta.name),type:clean(meta.type),spans:spans.slice(0,70)})
    }
  }
  return {...clipped(rows,100),truncated:!!d.next||rows.length>100}
}
function uni(d,id){
  assertId(d.primaryAccession,id)
  const seq=toSequence(d.sequence?.value)
  expect(Number(d.sequence?.length)===seq.length&&d.organism?.taxonId)
  const dp=d.uniProtKBCrossReferences?.find(v=>v.database==='DisProt')?.id
  const name=d.proteinDescription?.recommendedName?.fullName?.value||d.proteinDescription?.submissionNames?.[0]?.fullName?.value
  const item={id,gene:clean(d.genes?.[0]?.geneName?.value)||id,title:termString(name),n:seq.length,seq,version:count(d.entryAudit?.sequenceVersion),entry:clean(d.uniProtkbId),
    reviewed:String(d.entryType||'').includes('Swiss-Prot'),tax:Number(d.organism.taxonId),species:clean(d.organism.scientificName),source:'remote',
    marks:[],role:'',go:[],sites:[],disprot:/^DP\d+$/.test(dp)?dp:''}
  return {rows:[item]}
}
function literature(d,q){
  expect(Array.isArray(d.resultList?.result))
  return {rows:d.resultList.result.filter(x=>x.source==='MED'&&q.ids.includes(x.pmid)).map(x=>({id:x.pmid,title:termString(x.title),year:clean(x.pubYear),by:clean(x.authorString),journal:clean(x.journalTitle),doi:termString(x.doi)}))}
}
async function af(data,id,get){
  expect(Array.isArray(data))
  const model=data.find(m=>m.modelEntityId==='AF-'+id+'-F1'&&m.uniprotAccession===id&&!m.isComplex)
  if(!model)return {rows:[]}
  const seq=toSequence(model.uniprotSequence)
  if(seq!==model.sequence||model.sequenceStart!==1||model.sequenceEnd!==seq.length)problem('mismatch')
  const version=Number(model.latestVersion)
  expect(between(version,1,999))
  const url='https://alphafold.ebi.ac.uk/files/AF-'+id+'-F1-confidence_v'+version+'.json'
  assertId(model.plddtDocUrl,url)
  const scores=await get(url)
  expect(scores.residueNumber?.length===seq.length&&Array.isArray(scores.confidenceScore)&&scores.confidenceScore.length===seq.length)
  expect(scores.confidenceScore.every((x,i)=>Number.isFinite(x)&&x>=0&&x<=100&&scores.residueNumber[i]===i+1))
  return {seq,tax:Number(model.taxId),rows:[{model:clean(model.modelEntityId),version,plddt:scores.confidenceScore,mean:scores.confidenceScore.reduce((a,b)=>a+b,0)/seq.length}]}
}
async function readJSON(r,limit){
  if(r.status===404)problem('not_found')
  if(r.status===429)problem('limited')
  if(!r.ok)problem('failed')
  if(!r.body||Number(r.headers.get('Content-Length'))>limit)problem('malformed')
  const chunks=[],reader=r.body.getReader()
  let bytes=0
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if((bytes+=value.length)>limit){await reader.cancel();problem('malformed')}
      chunks.push(value)
    }
  }finally{reader.releaseLock()}
  try{return JSON.parse(Buffer.concat(chunks,bytes).toString('utf8'))}catch{problem('malformed')}
}
export async function queryOnline(q,opts={}){
  const url=destination(q)
  if(!url)throw Error('不支持的公开编号或查询参数。')
  const {fetcher=fetch,signal}=opts
  const timeout=AbortSignal.timeout(18500),stop=signal?AbortSignal.any([timeout,signal]):timeout
  // Retry only a transient transport failure, once across the entire lookup.
  // All requests share the same deadline, including a possible second AF file.
  const transient=new Set(['UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET','ETIMEDOUT','ECONNRESET','EAI_AGAIN'])
  let retried=false
  const get=async u=>{
    const init={method:'GET',redirect:'error',signal:stop,headers:{Accept:'application/json','User-Agent':'PhaseLab/0.2.0 (public protein references)'}}
    const once=async()=>readJSON(await fetcher(u,init),q.kind==='mobi'?7e6:4e6)
    stop.throwIfAborted()
    try{return await once()}catch(err){
      if(retried||stop.aborted||err.state||!transient.has(err.cause?.code??err.code))throw err
      retried=true
      return once()
    }
  }
  const base={kind:q.kind,id:q.id||'',at:new Date().toISOString()}
  try{
    const d=await get(url)
    let out
    try{
      switch(q.kind){
        case 'mlo':out=mloRecord(q.id,d);break
        case 'list':out=directory(d);break
        case 'members':out=members(d,q);break
        case 'phase':out=phase(d);break
        case 'mobi':out=mobi(d,q.id);break
        case 'dis':out=dis(d,q);break
        case 'interpro':out=interpro(d,q);break
        case 'uni':out=uni(d,q.id);break
        case 'papers':out=literature(d,q);break
        case 'af':out=await af(d,q.id,get);break
        default:problem('malformed')
      }
    }catch(e){if(e.state||stop.aborted||e.cause)throw e;problem('malformed')}
    return {...base,...out,state:out.rows.length?'ok':'empty'}
  }catch(e){
    const code=e.cause?.code??e.code
    const timedOut=timeout.aborted||code==='UND_ERR_CONNECT_TIMEOUT'||code==='ETIMEDOUT'
    return {...base,state:signal?.aborted?'cancelled':timedOut?'timeout':e.state||'failed'}
  }
}
export function onlineRoute(){
  let active=0
  return {path:ONLINE,methods:['POST'],requestBody:'buffered',async fetch(request){
    let q
    try{
      q=await jsonBody(request)
      if(!destination(q))return reply({ok:false},400)
    }catch{return reply({ok:false},400)}
    if(active>=5)return reply({ok:false},429)
    active++
    try{return reply(await queryOnline(q,{signal:request.signal}))}
    finally{active--}
  }}
}
