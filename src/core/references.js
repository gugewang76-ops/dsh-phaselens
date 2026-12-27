import {publicIdentifier,isIsoform} from './library.js'
export const sources=[
  ['mlo','MLOsMetaDB','凝聚体、角色和上游文献','mlos.leloir.org.ar'],
  ['phase','PhaSePro','人工整理的相分离区段与实验体系','phasepro.elte.hu'],
  ['mobi','MobiDB','整理注释、同源转引和预测区段','mobidb.org'],
  ['dis','DisProt','逐条无序实验证据','disprot.org'],
  ['af','AlphaFold DB','结构模型的逐残基置信度','alphafold.ebi.ac.uk'],
  ['interpro','InterPro','家族、结构域与位置','www.ebi.ac.uk']
]
export const mloNames={stress_granule:'应激颗粒',p_body:'P 小体',nucleolus:'核仁',nuclear_speckle:'核斑',paraspeckle:'旁斑',cajal_body:'Cajal 小体',pml_nuclear_body:'PML 核体',neuronal_granule:'神经元颗粒',chromatoid_body:'染色质样小体',histone_locus_body:'组蛋白基因座小体',nuclear_stress_body:'核应激小体',gem:'Gem 小体',in_vitro_droplet:'体外液滴',cytoplasmic_rnp_granule:'胞质 RNP 颗粒',nuclear_protein_granule:'核内蛋白颗粒',necrosome:'坏死小体',p_granule:'P 颗粒',mitochondrial_rna_granule:'线粒体 RNA 颗粒',tis_granule:'TIS 颗粒',transcriptional_condensate:'转录凝聚体',perinucleolar_compartment:'核仁周围区室',proteasome_storage_granule:'蛋白酶体储存颗粒',postsynaptic_density:'突触后致密区',centrosome:'中心体',balbiani_body:'Balbiani 小体',p62_body:'p62 小体',mast_cell_granule:'肥大细胞颗粒',tau_condensate:'Tau 凝聚体',nuclear_body:'核体',pyrenoid:'蛋白核',spindle_pole_body:'纺锤极体',spindle_apparatus:'纺锤体',l_body:'L 小体',chloroplast_stress_granule:'叶绿体应激颗粒',inclusion_body:'包涵体',dna_damage_foci:'DNA 损伤焦点',nuclear_pore_complex:'核孔复合物',z_granule:'Z 颗粒',polycomb_body:'Polycomb 小体',heterochromatin:'异染色质',signaling_cluster:'信号转导簇'}
export const readableMlo=s=>Object.hasOwn(mloNames,s)?mloNames[s]:String(s||'未分类').replaceAll('_',' ')
const roleLabels={driver:'驱动',client:'客户',component:'组分',regulator:'调控',scaffold:'支架',unknown:'未分类'}
export const readableRole=s=>Object.hasOwn(roleLabels,s)?roleLabels[s]:s||'未给出'
const contextLabels={curator_assignment:'人工标注角色',membership_only:'仅成员关系',cellular_localisation:'细胞定位',phase_separation_entry:'相分离条目',stress_induced:'应激诱导',physiological:'生理状态',self_sufficient:'可独立驱动',partner_dependent:'需要伙伴',in_vitro:'体外',in_vivo:'体内'}
export const translated=s=>Object.hasOwn(contextLabels,s)?contextLabels[s]:s||''
export const stateText={loading:'查询中',empty:'本次未命中',not_found:'来源无对应条目',failed:'暂时不可达',timeout:'请求超时',malformed:'数据格式异常',mismatch:'身份不一致',limited:'服务限流',offline:'离线版',ok:'已获取',cancelled:'已取消'}
export const pmidUrl=id=>'https://pubmed.ncbi.nlm.nih.gov/'+encodeURIComponent(id)+'/'
export const uniUrl=id=>'https://www.uniprot.org/uniprotkb/'+encodeURIComponent(id)+'/entry'
export const goUrl=code=>'https://www.ebi.ac.uk/QuickGO/term/'+encodeURIComponent(code)
export function availableSources(p){
  if(!p||p.source==='input'||!publicIdentifier(p.id))return []
  if(isIsoform(p.id))return sources.filter(x=>x[0]==='mlo')
  return sources.filter(x=>x[0]!=='dis'||p.disprot)
}
export function referenceRequest(p,kind){
  if(!availableSources(p).some(x=>x[0]===kind))throw Error('当前条目没有可用的公开编号。')
  return {kind,id:p.id,...(kind==='dis'?{dp:p.disprot}:{})}
}
export function matchRemote(p,r){
  if(!r||r.state!=='ok'||r.id!==p.id||p.source==='input')return false
  return !!(r.seq&&r.seq===p.seq&&r.tax&&p.tax===r.tax)
}
export function linksFor(p){
  const id=encodeURIComponent(p.id)
  if(p.source==='input')return {}
  return {mlo:'https://mlos.leloir.org.ar/api/protein/'+id,phase:'https://phasepro.elte.hu/rest/'+id+'.json',mobi:'https://mobidb.org/'+id,dis:'https://disprot.org/'+encodeURIComponent(p.disprot||''),af:'https://alphafold.ebi.ac.uk/entry/'+id,interpro:'https://www.ebi.ac.uk/interpro/protein/uniprot/'+id+'/',uni:uniUrl(p.id)}
}
export function combinePapers(p,items={}){
  const byRef=new Map()
  function add(id,from){
    if(!/^[1-9]\d{0,9}$/.test(String(id)))return
    id=String(id)
    if(!byRef.has(id))byRef.set(id,new Set())
    byRef.get(id).add(from)
  }
  for(const r of p?.go||[])for(const m of r.ref.matchAll(/PMID:(\d+)/g))add(m[1],'GO')
  for(const m of p?.marks||[])for(const pmid of m.refs)add(pmid,'UniProt')
  for(const [k,source] of sources){
    if(items[k]?.state!=='ok'||items[k].id!==p.id||p.source==='input'||items[k].seq&&!matchRemote(p,items[k]))continue
    for(const r of items[k].rows||[])for(const id of r.refs||[])add(id,source)
  }
  return [...byRef].map(([id,set])=>({id,from:[...set]})).sort((x,y)=>y.from.length-x.from.length||Number(y.id)-Number(x.id))
}
export function externalMarks(p,results){
  const out=[]
  if(matchRemote(p,results.dis)){
    for(const r of results.dis.rows){
      if(r.term==='IDPO:0000002'&&r.name.toLowerCase()==='disorder'&&r.confirmed)
        out.push({a:r.a,b:r.b,type:'DISPROT',label:'DisProt',note:'无序 · '+r.region,refs:r.refs,evidence:r.method,source:'DisProt'})
    }
  }
  return out
}
