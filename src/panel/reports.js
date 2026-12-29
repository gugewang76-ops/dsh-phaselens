import {release} from '../brand.js'
import {windowsComparison,positions} from '../core/review.js'
import {ROLE,sourceNote,taxText,evidenceName} from '../core/library.js'
import {contextFor} from '../core/population.js'
import {spanLength} from '../core/sequences.js'
const safeName=s=>String(s).replace(/[^A-Za-z0-9_一-龥.-]+/g,'-').slice(0,65)||'protein'
export const filePrefix=p=>'PhaseLab-'+safeName(p.source==='input'?p.gene:p.id)
export function download(name,blob){
  const blobURL=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=blobURL;a.download=name;a.rel='noopener';a.style.display='none'
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(blobURL),60000)
}
export function saveText(name,txt,mime='text/plain;charset=utf-8'){
  download(name,new Blob([(name.endsWith('.tsv')||name.endsWith('.csv'))?'\uFEFF':'',txt],{type:mime}))
}
export function tabField(value){
  if(value==null)return ''
  if(typeof value==='number')return Number.isFinite(value)?String(value):''
  const clean=String(value).replace(/[\x00-\x1f\x7f]/g,' ').trim()
  return /^[=+\-@＝＋－＠]/u.test(clean)?"'"+clean:clean
}
export const tsv=rows=>rows.map(row=>row.map(tabField).join('\t')).join('\r\n')+'\r\n'
export const csv=rows=>rows.map(row=>row.map(v=>'"'+tabField(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
const fix=(x,d=4)=>Number(x.toFixed(d))
const cleanMarkdown=s=>String(s??'').replace(/[\r\n]/g,' ').replace(/[\\`*_[\]{}()<>|#!~]/g,'\\$&')
export function describeSpec(spec){
  return spec.auto?'metapredict V3 默认区段规则':'V3 原始分数 ≥ '+spec.limit+' 且连续 ≥ '+spec.min+' aa'
}
export function makeSummary({p,d,spec,spans,records,selection,live},catalog){
  const contact=p.source==='input'?['自定义序列，未关联公开数据库。']:[
    'UniProtKB · ['+p.id+'](https://www.uniprot.org/uniprotkb/'+p.id+'/entry) · '+(p.source==='catalog'?'2026_04':'按需在线读取')+' · 序列版本 '+(p.version||'未提供')+' · '+taxText(p.tax),
    '',cleanMarkdown(p.title)]
  const lines=['# '+cleanMarkdown(p.gene)+' · 相分离实验室 · PhaseLab','',...contact,'','长度 '+p.n+' aa。坐标从 1 起算，包含起止残基。'+(selection?'当前选区 '+selection.join('–')+'。':''),'']
  if(d){
    lines.push('## 本地计算','',
      '- metapredict V3 平均无序分数 '+fix(d.summary.mean)+'，分数 ≥ 0.5 占 '+fix(d.summary.fraction*100,2)+'%。',
      '- '+describeSpec(spec)+'，'+spans.length+' 个区段，覆盖 '+fix(100*spanLength(spans)/p.n,2)+'%。',
      '- 无序区段　'+(spans.map(([a,b])=>(a+1)+'–'+b).join('、')||'本规则未检出'),
      '- catGRANULE 2.0 序列模型全长分数 '+fix(d.cat.score)+'。局部曲线经 21 残基平滑和全长分数缩放。',
      '- PSAP　'+(p.psap?fix(p.psap[0],6)+'，排名 '+p.psap[1]+' / 20372。固定人类集合 2026_04，同分取平均名次，可能含训练样本。':'未关联固定人类参考集。'),
      '- NCPR '+fix(d.full.ncpr)+'，FCR '+fix(d.full.fcr)+'，芳香残基比例 '+fix(d.full.aromatic)+'，平均疏水性 '+fix(d.full.hydro)+'。','')
    for(const row of windowsComparison(p,d)){
      lines.push('### Windows 原程序对照 · '+row.model,'',
        '同一序列按 metapredict 3.1.1 默认规则划区，以下位置从 1 开始，包含两端。','',
        '- 本次计算　'+positions(row.current),
        '- Windows 原程序　'+positions(row.upstream),
        '- 归属不同的位置　'+positions(row.difference)+'。微小数值差异在阈值附近可能改变边界。','')
    }
    const pop=contextFor(p,d)
    if(pop)lines.push('在同物种 '+pop.cat.n+' 条符合条件的审阅蛋白中，'+pop.cat.atLeast+' 条的 catGRANULE 分数不低于当前值（'+fix(pop.cat.atLeast*100/pop.cat.n,2)+'%，含同分 '+pop.cat.equal+' 条）。默认无序区覆盖率按 0.1 个百分点取整，达到或超过当前默认值的有 '+pop.idr.atLeast+' 条。仅作分布参照。','')
  }else lines.push('本条目未计算模型分数。','')
  if(p.source==='catalog'){
    lines.push('## 离线证据','',
      'LLPS 角色整理　'+(p.role?ROLE[p.role]+'（'+p.role+'）'+(p.match===-1?'，整理集与当前序列版本不同':''):'未收录')+'。','',
      'GO 精确术语（排除 NOT）　'+(p.sites.map(i=>catalog.terms[i].name+' '+catalog.terms[i].code).join('、')||'当前所选术语无正向记录'),'')
  }
  if(Object.keys(live).length){
    lines.push('## 在线查询状态','')
    for(const [key,r] of Object.entries(live))lines.push('- '+key+' · '+r.state+' · '+(r.at||'未完成')+(r.state==='ok'?' · 已读 '+r.rows.length+' 条':''))
    lines.push('')
  }
  if(records.length)lines.push('## 参考文献编号','','来源可能涉及不同蛋白功能。按 PMID 去重，非独立实验计数。','',...records.map(x=>'- [PMID '+x.id+'](https://pubmed.ncbi.nlm.nih.gov/'+x.id+'/) · '+x.from.join('、')),'')
  lines.push('## 方法与来源','','无序和相分离预测仅供研究。模型分数不表示细胞内发生概率。定位、客户角色与驱动证据需分别评估。','',
    '计算版本　'+release+'，metapredict 3.1.1，catGRANULE 2.0 11f69a4，PSAP d44b551。','',
    sourceNote,'','[UniProt](https://www.uniprot.org/) · [GO 版本](https://doi.org/10.5281/zenodo.21844811) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [LLPS 整理集](https://doi.org/10.5281/zenodo.15118996)',
    '','[metapredict](https://github.com/idptools/metapredict) · [catGRANULE 2.0](https://doi.org/10.1186/s13059-025-03497-7) · [PSAP](https://github.com/vanheeringen-lab/psap)','','导出于 '+new Date().toISOString())
  return lines.join('\n')+'\n'
}
export function residueRows({p,d,spans,spec}){
  const idr=new Uint8Array(p.n),low=new Uint8Array(p.n)
  for(const [a,b] of spans)idr.fill(1,a,b)
  for(const [a,b] of d.props.low)low.fill(1,a,b)
  const origin=p.source==='input'?'User input':'UniProtKB '+(p.source==='catalog'?'2026_04':'online')+' CC BY 4.0'
  const rows=[['ID','Position_1based','AA','metapredict_V3','metapredict_V2',spec.auto?'IDR_V3':'IDR_threshold_'+spec.limit+'_min_'+spec.min,'catGRANULE2_sequence_local_scaled','NCPR_21','hydropathy_KD_21','Shannon_bits_21','low_complexity_union20','Sequence_source','Sequence_version']]
  for(let i=0;i<p.n;i++)rows.push([p.source==='input'?p.gene:p.id,i+1,p.seq[i],d.v3.scores[i],d.v2?.scores[i],idr[i],fix(d.cat.local[i],8),fix(d.props.ncpr[i],6),fix(d.props.hydro[i],6),fix(d.props.entropy[i],6),low[i],origin,p.version||''])
  return rows
}
export function evidenceRows(p,c){
  return [['UniProt','Taxon','GO','Term','Relation','Is_NOT','Evidence','Evidence_name','Reference','Assigned_by','Date','With_from','Extension','Source','Release','License','DOI'],...p.go.map(g=>[p.id,p.tax,c.terms[g.i].code,c.terms[g.i].en,g.relation,g.negative,g.code,evidenceName(g.code),g.ref,g.provider,g.date,g.withFrom,g.extension,'Gene Ontology',c.versions.go,'CC BY 4.0','10.5281/zenodo.21844811'])]
}
export function exportSVG(node,title,subtitle,foot){
  if(!node)throw Error('当前没有可导出的图形。')
  const NS='http://www.w3.org/2000/svg',root=document.createElementNS(NS,'svg'),inner=node.cloneNode(true)
  const [, ,w,h]=node.getAttribute('viewBox').split(/[\s,]+/).map(Number)
  const width=Math.max(w+48,640)
  const family='Segoe UI, Microsoft YaHei, Noto Sans CJK SC, Arial, sans-serif'
  const ctx=document.createElement('canvas').getContext('2d')
  function wrap(text,size,weight){
    const lines=[]
    if(ctx)ctx.font=weight+' '+size+'px '+family
    let at=''
    for(const ch of text){
      const next=at+ch
      if(at&&(ctx?ctx.measureText(next).width:next.length*size)>width-56){
        lines.push(at.trimEnd());at=''
      }
      at+=ch
    }
    if(at||!lines.length)lines.push(at.trimEnd())
    return lines
  }
  const titles=wrap(title,19,700),subs=wrap(subtitle,12,400),feet=wrap(foot,11,400)
  const offset=69+(titles.length-1)*24+(subs.length-1)*18
  const height=h+offset+70+(feet.length-1)*17
  root.setAttribute('role','img')
  for(const [tag,content] of [['title',title],['desc',subtitle+' · '+foot]]){
    const el=document.createElementNS(NS,tag);el.textContent=content;root.appendChild(el)
  }
  root.setAttribute('viewBox','0 0 '+width+' '+height)
  root.setAttribute('width',String(width));root.setAttribute('height',String(height))
  root.setAttribute('font-family',family)
  const bg=document.createElementNS(NS,'rect');bg.setAttribute('width','100%');bg.setAttribute('height','100%')
  bg.setAttribute('fill',inner.querySelector('rect[fill]')?.getAttribute('fill')||'white')
  const dark=bg.getAttribute('fill')==='#142740'
  root.appendChild(bg)
  for(const [text,size,y,weight] of [
    ...titles.map((t,i)=>[t,19,32+i*24,700]),...subs.map((t,i)=>[t,12,57+(titles.length-1)*24+i*18,400]),
    ...feet.map((t,i)=>[t,11,h+offset+42+i*17,400])]){
    const t=document.createElementNS(NS,'text')
    t.setAttribute('x','24');t.setAttribute('y',String(y));t.setAttribute('font-size',String(size))
    t.setAttribute('font-weight',String(weight));t.setAttribute('fill',dark?'#e2edff':'#173960')
    t.textContent=text;root.appendChild(t)
  }
  inner.querySelectorAll('[data-overlay]').forEach(x=>x.remove())
  for(const element of inner.querySelectorAll('[role],[tabindex]')){
    element.removeAttribute('tabindex')
    element.removeAttribute('role')
  }
  for(const attr of [...inner.attributes])if(!['viewBox','font-family','font-size','fill'].includes(attr.name))inner.removeAttribute(attr.name)
  for(const [k,v] of Object.entries({width:w,height:h,x:(width-w)/2,y:offset}))inner.setAttribute(k,String(v))
  root.appendChild(inner)
  return new XMLSerializer().serializeToString(root)
}
export async function saveGraphic(filename,node,parts,png=false){
  const svg=exportSVG(node,...parts)
  const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'})
  if(!png){download(filename+'.svg',blob);return}
  const url=URL.createObjectURL(blob)
  try{
    const img=new Image();img.src=url;await img.decode()
    const cv=document.createElement('canvas')
    cv.width=img.naturalWidth*2;cv.height=img.naturalHeight*2
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height)
    const file=await new Promise(resolve=>cv.toBlob(resolve,'image/png'))
    if(!file)throw Error('无法生成 PNG，请改用 SVG。')
    download(filename+'.png',file)
  }finally{URL.revokeObjectURL(url)}
}
