// Algorithm adapted from metapredict 3.1.1 domain_definition.py, MIT,
// Copyright (c) 2020 Ryan Emenecker - Holehouse Lab - WUSM. See NOTICES.md.
// Internally use zero-based half-open spans, including the original edge handling.
const projections=new Map()
function gcd(a,b){return b?gcd(b,a%b):a}
function filterRows(n){
  if(projections.has(n))return projections.get(n)
  // Cubic Savitzky–Golay in interp mode. Symmetry splits the normal
  // equations into even and odd 2x2 blocks. Keep exact integer weights
  // and a common denominator through threshold and short-gap comparisons.
  const x=Array.from({length:n},(_,i)=>i-(n-1)/2)
  const moment=k=>x.reduce((sum,v)=>sum+v**k,0)
  const s2=moment(2),s4=moment(4),s6=moment(6)
  const even=n*s4-s2*s2,odd=s2*s6-s4*s4
  const den=even*(odd/gcd(even,odd))
  const rows=x.map(a=>Float64Array.from(x,b=>{
    const u=a*a+b*b,v=a*a*b*b
    return (s4-s2*u+n*v)*(den/even)+a*b*(s6-s4*u+s2*v)*(den/odd)
  }))
  // Production windows are 21 and 23, with at most four fractional digits.
  // No weighted sum or mean of up to 49 clipped values exceeds 2^53-1.
  if(!Number.isSafeInteger(den*10000*49)||rows.some(row=>
    row.reduce((s,y)=>s+y,0)!==den||!Number.isSafeInteger(row.reduce((s,y)=>s+Math.abs(y),0)*10000)
  ))throw Error('平滑参数不在支持范围内。')
  const data={rows,den}
  projections.set(n,data)
  return data
}
function filtered(values){
  const n=values.length, w=Math.min(n%2?n:n-1,23)
  if(w<5)return {scores:Float64Array.from(values),unit:1}
  const {rows,den}=filterRows(w),half=(w-1)/2
  let source=new Uint16Array(n),unit=den*10000
  for(let i=0;i<n;i++){
    const v=values[i],q=Math.round(v*10000)
    // Preserve unrounded inputs when exercising the optional raw-score path.
    if(q<0||q>10000||q/10000!==v){source=values;unit=den;break}
    source[i]=q
  }
  const scores=new Float64Array(n)
  for(let i=0;i<n;i++){
    const left=Math.min(n-w,Math.max(0,i-half)),row=rows[i-left]
    let m=0
    for(let j=0;j<w;j++)m+=source[j+left]*row[j]
    scores[i]=Math.max(0,Math.min(unit,m))
  }
  return {scores,unit}
}
export function smoothDomain(values){
  const {scores,unit}=filtered(values)
  return scores.map(x=>x/unit)
}
export function domains(scores){
  const {scores:values,unit}=filtered(scores),n=values.length
  const state=Uint8Array.from(values,x=>x>unit/2?1:0)
  if(n<31)return state.reduce((a,b)=>a+b,0)*2>=n?[[0,n]]:[]
  // Follow upstream indexing and the exact loop exit for a right-edge window.
  const count=(a,b)=>{let sum=0; for(let j=a;j<b;j++)sum+=state[j]; return sum}
  for(let g=1;g<=10;g++){
    let pos=0
    do{
      const hits=count(pos,pos+3*g)
      if(hits===0)pos+=3*g
      else if(hits===3*g)pos+=2*g
      else{
        if(count(pos,pos+g)===g&&count(pos+2*g,pos+3*g)===g)state.fill(1,pos+g,pos+2*g)
        pos++
      }
    }while(pos+3*g<n)
  }
  let flag='-'+state.join('')+'-'
  for(let i=1;i<=12;i++){
    const on='1'.repeat(i),off='0'.repeat(i)
    for(const [left,right] of [['0','0'],['-','0'],['0','-'],['-','-']])
      flag=flag.replaceAll(left+on+right,left+off+right)
  }
  let spans=[]
  for(let start=0;start<n;){
    const value=flag[start+1]
    let end=start+1
    while(end<n&&flag[end+1]===value)end++
    const len=end-start
    let sum=0
    if(value==='0'&&len<50)for(let j=start;j<end;j++)sum+=values[j]
    const scale=unit/10000
    if(value==='1'||(len<50&&sum>len*(3750*scale))||(len<35&&sum>len*(1750*scale))||(len<20&&sum>len*(1250*scale))){
      const last=spans.at(-1)
      if(last?.[1]===start)last[1]=end
      else spans.push([start,end])
    }
    start=end
  }
  return spans
}
