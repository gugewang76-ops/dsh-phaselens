import {AA} from './engine.js'
export const limits={min:21,max:50000,records:120,total:200000,file:2000000}
const singleHeader=/^(?:[st][pr]\|([^|]+)\|)?([^\s|]*)/i
export function checkSequence(seq){
  if(!seq)return '未找到序列。'
  const bad=seq.search(/[^ACDEFGHIKLMNPQRSTVWY]/)
  if(bad>=0){
    const ch=seq[bad], reason=ch==='-'||ch==='.'?'包含比对空位':/[XBZJUO]/.test(ch)?'包含非标准或不确定残基':'包含非氨基酸字符'
    return reason+'「'+ch+'」，位于第 '+(bad+1)+' 位。请核对原序列，未自动删除。'
  }
  if(seq.length<limits.min)return '仅 '+seq.length+' aa。两种模型联合分析至少需要 21 aa。'
  if(seq.length>limits.max)return '超出 50,000 aa，请检查是否漏写下一条 FASTA 标题。'
  return ''
}
export function parseFasta(value){
  const text=String(value??'').replace(/^\uFEFF/,'').trim()
  if(!text)return []
  if(text.length>limits.file)throw Error('输入超过 2 MB，请分批分析。')
  const raw=[]
  for(const line of text.split(/\r\n?|\n/)){
    const s=line.trim()
    if(!s)continue
    if(s.startsWith('>')){
      raw.push({header:s.slice(1).trim(),parts:[]})
      if(raw.length>limits.records)throw Error('每批最多 120 条，请拆分文件。')
    }else{
      if(!raw.length)raw.push({header:'',parts:[]})
      raw.at(-1).parts.push(s)
    }
  }
  const names=new Map()
  let total=0
  return raw.map(({header,parts},i)=>{
    const original=parts.join('').replace(/\s/g,'')
    const seq=original.replace(/[a-z]/g,c=>c.toUpperCase()).replace(/\*$/,'')
    const m=singleHeader.exec(header)
    const base=(m?.[1]||m?.[2]||'序列 '+(i+1)).slice(0,70)
    const count=(names.get(base)||0)+1
    names.set(base,count)
    const name=base+(count>1?' · '+count:'')
    let error=checkSequence(seq)
    if(!error&&total+seq.length>limits.total)error='本批合计超过 200,000 aa，请拆成多批。'
    if(!error)total+=seq.length
    const warnings=[]
    if(original.endsWith('*'))warnings.push('已去掉末尾终止符 *')
    if(count>1)warnings.push('同名输入分行保留')
    if(!error&&/^[ACGT]+$/.test(seq))warnings.push('仅见 A、C、G、T，请确认输入为氨基酸序列')
    return {id:'private-'+(i+1),gene:name,n:seq.length,seq,title:header.slice(0,160),source:'input',tax:0,marks:[],sites:[],go:[],role:'',error,warnings}
  })
}
export function checkBatch(rows){
  if(!rows.length)throw Error('请先添加序列或选择蛋白。')
  if(rows.length>limits.records)throw Error('每批最多 120 条。')
  if(rows.reduce((n,r)=>n+r.n,0)>limits.total)throw Error('每批最多 200,000 aa。')
  for(const r of rows){
    const message=checkSequence(r.seq)
    if(message)throw Error(r.gene+' · '+message)
  }
}
export const hydropathy=Object.freeze({A:1.8,C:2.5,D:-3.5,E:-3.5,F:2.8,G:-.4,H:-3.2,I:4.5,K:-3.9,L:3.8,M:1.9,N:-3.5,P:-1.6,Q:-3.5,R:-4.5,S:-.8,T:-.7,V:4.2,W:-.9,Y:-1.3})
const charge=a=>a==='K'||a==='R'?1:a==='E'||a==='D'?-1:0
export function composition(seq){
  const n=seq.length, counts=Object.fromEntries([...AA].map(a=>[a,0]))
  let hydro=0, chargeSum=0,charged=0,aromatic=0
  for(const a of seq){
    counts[a]++
    hydro+=hydropathy[a]
    const q=charge(a)
    chargeSum+=q; charged+=Math.abs(q)
    if('FWY'.includes(a))aromatic++
  }
  const entropy=-Object.values(counts).reduce((s,k)=>k?s+k/n*Math.log2(k/n):s,0)
  return {n,counts,hydro:hydro/n,ncpr:chargeSum/n,net:chargeSum,fcr:charged/n,aromatic:aromatic/n,entropy,basic:counts.K+counts.R,acidic:counts.E+counts.D}
}
// Positions inside these helpers are zero based, right endpoint excluded.
export function spansWhere(a,predicate,min=1){
  const result=[]
  let start=-1
  for(let i=0;i<=a.length;i++){
    if(i<a.length&&predicate(a[i])){if(start<0)start=i}
    else if(start>=0){
      if(i-start>=min)result.push([start,i])
      start=-1
    }
  }
  return result
}
export const spanLength=spans=>spans.reduce((n,[a,b])=>n+b-a,0)
export function localProperties(seq){
  const n=seq.length, ncpr=new Float64Array(n),hydro=new Float64Array(n),entropy=new Float64Array(n)
  const low=new Uint8Array(n),freq=new Int32Array(20)
  let q=0,h=0,kinds=0
  for(let i=0;i<10;i++){q+=charge(seq[i]);h+=hydropathy[seq[i]]}
  for(let i=0;i<n;i++){
    if(i+10<n){q+=charge(seq[i+10]);h+=hydropathy[seq[i+10]]}
    if(i>10){q-=charge(seq[i-11]);h-=hydropathy[seq[i-11]]}
    const len=Math.min(i+11,n)-Math.max(i-10,0)
    ncpr[i]=q/len;hydro[i]=h/len
    const j=AA.indexOf(seq[i])
    if(freq[j]++===0)kinds++
    if(i>=20&&--freq[AA.indexOf(seq[i-20])]===0)kinds--
    if(i>=19&&kinds<=7)low.fill(1,i-19,i+1)
  }
  freq.fill(0)
  for(let i=0;i<10;i++)freq[AA.indexOf(seq[i])]++
  for(let i=0;i<n;i++){
    if(i+10<n)freq[AA.indexOf(seq[i+10])]++
    if(i>10)freq[AA.indexOf(seq[i-11])]--
    const len=Math.min(i+11,n)-Math.max(i-10,0)
    let sum=0
    for(const k of freq)if(k)sum-=k/len*Math.log2(k/len)
    entropy[i]=sum
  }
  return {hydro,ncpr,entropy,low:spansWhere(low,x=>x===1)}
}
export function numbers(values,start=0,end=values.length,threshold=0.5){
  let min=Infinity,max=-Infinity,sum=0,count=0,peak=start
  for(let i=start;i<end;i++){
    const x=values[i]
    if(x>max){max=x;peak=i}
    if(x<min)min=x
    if(x>=threshold)count++
    sum+=x
  }
  return {min,max,mean:sum/(end-start),fraction:count/(end-start),peak:peak+1,count}
}
export function analyse(engine,seq,{compare=true}={}){
  const error=checkSequence(seq)
  if(error)throw Error(error)
  const out=engine.compute(seq,{compare})
  const full=composition(seq)
  const props=localProperties(seq)
  const summary={...numbers(out.v3.scores),idr:spanLength(out.v3.spans)/seq.length,cat:out.cat.score,low:spanLength(props.low)/seq.length,peakCat:numbers(out.cat.local).peak}
  return {...out,full,props,summary}
}
export function describeRange(seq,result,[a,b]){
  return {...composition(seq.slice(a-1,b)),v3:numbers(result.v3.scores,a-1,b),cat:numbers(result.cat.local,a-1,b)}
}
export function highlightSpans(result,spec){
  if(spec.auto)return result.v3.spans
  return spansWhere(result.v3.scores,v=>v>=spec.limit,spec.min)
}
export function parseRange(value,n){
  const m=/^\s*(\d+)(?:\s*(?:-|–|—|:|…|\.\.|~|至|到)\s*(\d+))?\s*$/.exec(value)
  if(!m)return null
  const a=Number(m[1]),b=Number(m[2]||m[1])
  return a>=1&&a<=b&&b<=n?[a,b]:null
}
export function parseImported(text,seq){
  const s=text.replace(/^\uFEFF/,'').trim()
  if(s.length>6000000)throw Error('轨道文件超过 6 MB。')
  const lines=s.split(/\r\n?|\n/).filter(v=>v.trim()&&!v.trimStart().startsWith('#'))
  const split=l=>l.trim().split(/[\t ,]+/).map(x=>x.trim())
  if(lines[0]&&/^(?:position|pos|位置|位点|index|residue_number)$/i.test(split(lines[0])[0]))lines.shift()
  if(lines.length!==seq.length)throw Error('读到 '+lines.length+' 行数据，当前序列为 '+seq.length+' aa。请导入全长逐残基分数。')
  const out=new Float64Array(lines.length)
  for(let i=0;i<lines.length;i++){
    const cells=split(lines[i]),[idx,aa,v]=cells
    if(cells.length!==3||!/^\d+$/.test(idx)||Number(idx)!==i+1)throw Error('第 '+(i+1)+' 行需要连续的 1 起始位置、氨基酸和分数。')
    if(aa?.toUpperCase()!==seq[i])throw Error('第 '+(i+1)+' 位与当前序列不匹配。未叠加轨道。')
    if(!/^(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(v)||!(Number(v)>=0&&Number(v)<=1))throw Error('第 '+(i+1)+' 行的分数必须在 0–1 之间。')
    out[i]=Number(v)
  }
  return out
}
