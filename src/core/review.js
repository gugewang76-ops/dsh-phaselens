// Informational comparison with the Windows run. There is intentionally no
// dependency on this module from the model, segmentation or rank calculators.
import report from '../../data/windows.json' with {type:'json'}
export const boundaryTotals=report.counts
export const positions=spans=>spans.map(([a,b])=>a===b?String(a):a+'–'+b).join('、')||'无'
export function rangeDifference(n,first,second){
 const mask=new Uint8Array(n)
 for(const spans of [first,second])for(const [a,b] of spans)for(let i=a-1;i<b;i++)mask[i]^=1
 const out=[]
 for(let i=0;i<n;){
   if(!mask[i]){i++;continue}
   const a=i+1
   while(i<n&&mask[i])i++
   out.push([a,i])
 }
 return out
}
export function windowsComparison(p,d){
 if(!p||!d||p.source!=='catalog'||!Object.hasOwn(report.entries,p.id))return []
 const item=report.entries[p.id]
 if(p.n!==item.n||p.tax!==item.tax||p.version!==item.sv)return []
 const rows=[]
 for(const key of ['v3','v2']){
   const upstream=item[key]
   if(!upstream||!d[key])continue
   const current=d[key].spans.map(([a,b])=>[a+1,b])
   const difference=rangeDifference(p.n,current,upstream)
   if(!difference.length)continue
   const total=difference.reduce((s,[a,b])=>s+b-a+1,0)
   rows.push({model:key.toUpperCase(),source:report.source,coordinates:report.coordinates,upstream,current,difference,total})
 }
 return rows
}
export const reviewCell=(p,d)=>windowsComparison(p,d).map(r=>r.model+' '+positions(r.difference)).join(' | ')
