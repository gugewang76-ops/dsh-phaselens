import {test} from 'node:test'
import assert from 'node:assert/strict'
import {queryOnline,destination,onlineRoute} from '../src/live.js'
import {safeFile} from '../src/core/assets.js'
import {publicIdentifier,isIsoform} from '../src/core/library.js'
import {localRoute,assetBytes} from '../src/storage.js'
import {matchRemote,externalMarks,availableSources,referenceRequest,combinePapers,linksFor,readableMlo} from '../src/core/references.js'
const id='Q13283',seq='ACDEFGHIKLMNPQRSTVWYY'
const row={id,seq,tax:9606,source:'catalog',disprot:'DP00123'}
const request=(body,method='POST',contentType='application/json')=>new Request('http://localhost/',{method,headers:{'Content-Type':contentType},body:method==='GET'?undefined:JSON.stringify(body)})
const get=async(q,body)=>queryOnline(q,{fetcher:async(url,init)=>{
 assert.equal(init.method,'GET');assert.equal(init.redirect,'error')
 assert.equal(typeof init.headers.Accept,'string')
 return Response.json(body)
}})
test('local transport accepts a single valid resource key with no custom content',async()=>{
 const route=localRoute()
 for(const [body,method,type] of [[{asset:'unknown'}],[{asset:'part-295'}],[{asset:'part--1'}],[{asset:'cat',extra:'not supported'}],[{}],[[]],[null],[{asset:'mv'},'GET'],[{asset:'mv'},'POST','text/plain'],[{asset:'x'.repeat(101)}]]){
   const out=await route.fetch(request(body,method,type))
   assert.equal(out.status,400)
 }
 for(const key of ['mv','catInfo','part-0','part-294']){
   const out=await route.fetch(request({asset:key}))
   assert.equal(out.status,200)
   assert.equal(out.headers.get('Cache-Control'),'no-store')
   const r=await out.json()
   assert.equal(r.asset,key)
   assert.deepEqual(Buffer.from(r.base64,'base64'),await assetBytes(key))
 }
 assert.equal(safeFile('unknown'),undefined)
 assert.throws(()=>assetBytes('unlisted'))
})
test('identifier validation, isoforms, literal MLO codes and fixed API destinations',async()=>{
 for(const key of ['Q13283','P22626-2','A0A024RBG1','O00300','A0A0B4J2F0-12'])assert(publicIdentifier(key),key)
 assert(isIsoform('P22626-2'))
 for(const bad of [123,'',' P22626','P22626-','P22626-a','P22626-0','P22626-123456','P22626-2-3','HNRNPA2B1','P22626\n'])assert(!publicIdentifier(bad))
 const iso={id:'P22626-2',source:'remote'}
 assert.deepEqual(availableSources(iso).map(r=>r[0]),['mlo'])
 assert.equal(availableSources(row).length,6)
 assert.equal(availableSources({...row,source:'input'}).length,0)
 assert.deepEqual(linksFor({...row,source:'input'}),{})
 assert.throws(()=>referenceRequest({...row,source:'input'},'mlo'))
 assert.equal(new URL(destination({kind:'uni',id:iso.id})).pathname,'/uniprotkb/P22626-2.json')
 assert.equal(new URL(destination({kind:'mlo',id:iso.id})).pathname,'/api/protein/P22626-2')
 for(const data of [{kind:'mlo',id,seq},{kind:'uni',id:'G3BP1'},{kind:'dis',id,dp:'123'},{kind:'af',id:iso.id},{kind:'list',tax:9606},{kind:'papers',ids:['0']},{kind:'papers',ids:Array(9).fill('11111')},{kind:'papers',ids:[1234567]},{kind:'members',page:1,role:'driver',tax:0,mlo:'核仁'}]){
   assert.equal(destination(data),null)
   assert.equal((await onlineRoute().fetch(request(data))).status,400)
 }
 assert.equal(readableMlo('stress_granule'),'应激颗粒')
 assert.equal(readableMlo('new_mlo'),'new mlo')
})
test('distinguish not found, empty, rate limit, server failure, cancellation and malformed input',async()=>{
 const q={kind:'phase',id}
 for(const [status,state] of [[404,'not_found'],[429,'limited'],[502,'failed']]){
   assert.equal((await queryOnline(q,{fetcher:async()=>new Response('',{status})})).state,state)
 }
 assert.equal((await queryOnline(q,{fetcher:async()=>new Response('ok')})).state,'malformed')
 assert.equal((await get(q,'[]')).state,'empty')
 assert.equal((await get(q,[])).state,'empty')
 assert.equal((await get(q,[{model:'unknown',fields:{}}])).state,'malformed')
 const signal=AbortSignal.abort()
 assert.equal((await queryOnline(q,{signal,fetcher:async()=>{signal.throwIfAborted()}})).state,'cancelled')
 const a=await get(q,[{model:'phasep.phasep',fields:{phase_id:1,pmids:'22579282, 22579281',region_ref:'22579281',boundaries:'10-20',in_vivo:true}}])
 assert.equal(a.rows[0].vivo,true);assert.deepEqual(a.rows[0].refs,['22579282','22579281'])
})
test('members retain separate canonical, isoform and unlinked entries; wrong filters are not mixed',async()=>{
 const q={kind:'members',mlo:'stress_granule',tax:9606,page:2,role:'driver'}
 const body={per_page:25,page:2,total:28,filters_applied:{taxon_id:9606,role:'driver',mlo:q.mlo},
   proteins:['P22626','P22626-2','unresolved'].map(uniprot_id=>({uniprot_id,mlos:[q.mlo],organism:'Homo sapiens'}))}
 const out=await get(q,body)
 assert.equal(out.state,'ok')
 assert.equal(out.rows.length,3)
 assert.equal(out.omittedLinks,1)
 assert.deepEqual(out.rows.map(r=>r.supported),[true,true,false])
 assert.equal((await get(q,{...body,filters_applied:{...body.filters_applied,mlo:'p_body'}})).state,'mismatch')
 assert.equal((await get(q,{...body,page:1})).state,'malformed')
})
test('sequence and taxon mismatches do not project coordinates or merge papers',async()=>{
 const item={mlo_annotations:[{source_db:'example',unified_mlo:'stress_granule',evidence_pmids:[1100000,1100000,'2000000']}],sequence:seq,sequence_length:seq.length,taxon_id:9606,uniprot_id:id}
 const m=await get({kind:'mlo',id},item)
 assert(matchRemote(row,m))
 assert(!matchRemote({...row,tax:10090},m))
 assert(!matchRemote({...row,source:'input'},m))
 assert.equal((await get({kind:'mlo',id},{...item,uniprot_id:'P22626'})).state,'mismatch')
 const protein={...row,go:[{ref:'PMID:1100000'}],marks:[{refs:['1100000']}]}
 const all=combinePapers(protein,{mlo:m})
 assert.equal(all.length,2);assert.deepEqual(all[0].from,['GO','UniProt','MLOsMetaDB'])
 const separate=combinePapers({...protein,seq:'Y'+seq},{mlo:m})
 assert.equal(separate.length,1);assert.equal(separate[0].from.length,2)
 const q=referenceRequest(row,'dis')
 const fields={term_name:'disorder',term_id:'IDPO:0000002',start:5,end:16,validated:true,reference_source:'pmid',reference_id:'1234567'}
 const dis=await get(q,{disprot_id:q.dp,acc:id,sequence:seq,length:seq.length,ncbi_taxon_id:9606,
   regions:[fields,{...fields,validated:false},{...fields,start:0},{...fields,end:22},{...fields,released:false},{...fields,term_name:'other'}]})
 assert.equal(dis.rows.length,3)
 assert.equal(externalMarks(row,{dis}).length,1)
 assert.equal(externalMarks({...row,tax:10090},{dis}).length,0)
 assert.equal(externalMarks(row,{dis:{...dis,state:'cancelled'}}).length,0)
})
test('MobiDB, InterPro and Europe PMC respect IDs and coordinate systems',async()=>{
 const mobi={accession:id,coordinate_system:'1-based-inclusive',annotations:[{feature:'disorder',start:5,end:12},{feature:'unknown',start:1,end:24}]}
 assert.equal((await get({kind:'mobi',id},mobi)).rows.length,1)
 assert.equal((await get({kind:'mobi',id},{...mobi,coordinate_system:'unknown'})).state,'malformed')
 const inter={results:[{metadata:{accession:'IPR000001',name:'test'},proteins:[{accession:id,protein_length:25,entry_protein_locations:[{fragments:[{start:3,end:22},{start:0,end:1}]}]}]}]}
 const rr=await get({kind:'interpro',id},inter)
 assert.deepEqual(rr.rows[0].spans,[[3,22]])
 const pubs=await get({kind:'papers',ids:['22579282']},{resultList:{result:[{pmid:'1234567',source:'MED'},{pmid:'22579282',source:'MED',title:'Example'},{pmid:'22579282',source:'PMC'}]}})
 assert.equal(pubs.rows.length,1);assert.equal(pubs.rows[0].id,'22579282')
})
test('AlphaFold only maps an exact model, full sequence and contiguous confidence values',async()=>{
 const q={id,kind:'af'},url='https://alphafold.ebi.ac.uk/files/AF-Q13283-F1-confidence_v6.json'
 const data={modelEntityId:'AF-Q13283-F1',uniprotAccession:id,sequence:seq,uniprotSequence:seq,sequenceStart:1,sequenceEnd:seq.length,latestVersion:6,plddtDocUrl:url,taxId:9606}
 assert.equal((await get(q,[{...data,plddtDocUrl:null}])).state,'mismatch')
 assert.equal((await get(q,[{...data,sequenceStart:2}])).state,'mismatch')
 const scores={confidenceScore:Array(seq.length).fill(83),residueNumber:[...seq].map((_,i)=>i+1)}
 const fetcher=async u=>Response.json(u===url?scores:[data])
 const result=await queryOnline(q,{fetcher})
 assert(matchRemote(row,result));assert.equal(result.rows[0].mean,83)
 scores.residueNumber[1]=7
 assert.equal((await queryOnline(q,{fetcher})).state,'malformed')
})
test('online sequence response cannot silently resolve an isoform into its parent',async()=>{
 const q={kind:'uni',id:'P22626-2'}
 const d={primaryAccession:'P22626',sequence:{value:seq,length:seq.length},organism:{taxonId:9606}}
 assert.equal((await get(q,d)).state,'mismatch')
 const r=(await get(q,{...d,primaryAccession:q.id})).rows[0]
 assert.equal(r.source,'remote');assert.equal(r.id,q.id);assert.equal(r.psap,undefined)
})

test('retry one transient network failure inside the original budget, never retry HTTP, redirects or cancellation',async()=>{
 const q={kind:'phase',id},signalHolder=[]
 const connection=code=>Object.assign(new TypeError('fetch failed'),{cause:{code}})
 const first=await queryOnline(q,{fetcher:async (url,init)=>{
   assert.equal(url,destination(q))
   signalHolder.push(init.signal)
   if(signalHolder.length===1)throw connection('UND_ERR_CONNECT_TIMEOUT')
   return Response.json([])
 }})
 assert.equal(first.state,'empty')
 assert.equal(signalHolder.length,2)
 assert.equal(signalHolder[0],signalHolder[1])
 for(const [status,n,state] of [[404,1,'not_found'],[429,1,'limited'],[503,1,'failed'],['ERR_TLS_CERT_ALTNAME_INVALID',1,'failed'],['ECONNRESET',2,'failed'],['UND_ERR_CONNECT_TIMEOUT',2,'timeout'],['redirect',1,'failed'],['cancel',1,'cancelled']]){
   const ctrl=new AbortController()
   let count=0
   const result=await queryOnline(q,{signal:ctrl.signal,fetcher:async()=>{
     count++
     if(typeof status==='number')return new Response(null,{status})
     if(status==='cancel'){ctrl.abort();throw connection('ECONNRESET')}
     if(status==='redirect')throw new TypeError('redirect refused')
     throw connection(status)
   }})
   assert.equal(count,n,String(status));assert.equal(result.state,state)
 }
})
