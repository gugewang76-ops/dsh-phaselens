// Algorithm adapted from metapredict 3.1.1 domain_definition.py, MIT,
// Copyright (c) 2020 Ryan Emenecker - Holehouse Lab - WUSM. See NOTICES.md.
// Internally use zero-based half-open spans, including the original edge handling.
const projections=new Map()
function filterRows(n){
  if(projections.has(n))return projections.get(n)
  const half=(n-1)/2, vectors=[]
  // Least squares projection onto polynomials of degree <= 3, with an
  // orthonormal basis. Equivalent to Savitzky–Golay mode='interp'.
  for(let degree=0;degree<4;degree++){
    const v=Array.from({length:n},(_,i)=>((i-half)/half)**degree)
    for(const q of vectors){
      const dot=v.reduce((s,x,i)=>s+x*q[i],0)
      for(let i=0;i<n;i++)v[i]-=dot*q[i]
    }
    const norm=Math.hypot(...v)
    vectors.push(v.map(x=>x/norm))
  }
  const rows=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>vectors.reduce((sum,v)=>sum+v[i]*v[j],0)))
  projections.set(n,rows)
  return rows
}
export function smoothDomain(values){
  const n=values.length, w=Math.min(n%2?n:n-1,23)
  if(w<5)return Float64Array.from(values)
  const rows=filterRows(w), half=(w-1)/2
  const out=new Float64Array(n)
  for(let i=0;i<n;i++){
    const left=Math.min(n-w,Math.max(0,i-half)), row=rows[i-left]
    let m=0
    for(let j=0;j<w;j++)m+=values[j+left]*row[j]
    out[i]=Math.max(0,Math.min(1,m))
  }
  return out
}
export function domains(scores){
  const values=smoothDomain(scores),n=values.length
  const state=Uint8Array.from(values,x=>x>0.5?1:0)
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
    for(let j=start;j<end;j++)sum+=values[j]
    if(value==='1'||(len<50&&sum/len>0.375)||(len<35&&sum/len>0.175)||(len<20&&sum/len>0.125)){
      const last=spans.at(-1)
      if(last?.[1]===start)last[1]=end
      else spans.push([start,end])
    }
    start=end
  }
  return spans
}
