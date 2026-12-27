import {fractionTicks} from './fractions.js'
import reference from '../../data/reference.json' with {type:'json'}
export const referenceFor=tax=>Object.hasOwn(reference,tax)?reference[tax]:null
const sum=counts=>counts.reduce((a,b)=>a+b,0)
export function distribution(tax,metric,value){
  const info=referenceFor(tax)
  if(!info||!['cat','idr'].includes(metric)||!Number.isFinite(value)||value<0||value>1)return null
  const {counts,quartiles}=info[metric]
  const scale=counts.length-1
  const x=fractionTicks(value,scale)
  const bin=i=>Math.min(19,Math.floor(i*20/scale))
  const bars=Array(20).fill(0)
  counts.forEach((n,i)=>{bars[bin(i)]+=n})
  const higher=sum(counts.slice(x+1)),equal=counts[x],atLeast=higher+equal
  return {n:info.n,tax,quartiles,level:x/scale,higher,equal,atLeast,fraction:atLeast/info.n,bars,index:bin(x)}
}
export function contextFor(p,d){
  if(!d||p.source!=='catalog'||!referenceFor(p.tax))return null
  function brief(k,v){
    const {n,level,atLeast,equal,quartiles}=distribution(p.tax,k,v)
    return {n,level,atLeast,equal,median:quartiles[1]}
  }
  return {tax:p.tax,cat:brief('cat',d.cat.score),idr:brief('idr',d.summary.idr)}
}
