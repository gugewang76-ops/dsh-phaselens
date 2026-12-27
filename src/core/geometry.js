export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function zoomed(view,n,factor,anchor){
  const length=clamp(Math.round((view[1]-view[0]+1)*factor),Math.min(n,10),n)
  const c=anchor??(view[0]+view[1])/2
  const start=clamp(Math.round(c-(length-1)/2),1,n-length+1)
  return [start,start+length-1]
}
export function fitSpan([a,b],n){
  const pad=Math.max(3,Math.round((b-a+1)*0.05))
  return zoomed([a-pad,b+pad],n,1)
}
export function ticks(a,b,width){
  if(a===b)return [a]
  const gap=width<400?47:68
  const expected=(b-a)/Math.max(2,Math.floor(width/gap))
  const pow=10**Math.floor(Math.log10(expected))
  const step=Math.max(1,Math.round([1,2,2.5,5,10].find(x=>x*pow>=expected)*pow))
  const out=[a]
  for(let v=Math.ceil(a/step)*step;v<b;v+=step)if((v-a)*width/(b-a)>gap*.63&&(b-v)*width/(b-a)>gap*.63)out.push(v)
  out.push(b)
  return out
}
// Downsample with ordered per-column extrema so narrow peaks are retained.
export function samples(data,from,to,width){
  const out=[],length=to-from+1,columns=Math.max(1,Math.floor(width))
  if(length<=columns*2){for(let i=from;i<=to;i++)out.push(i);return out}
  for(let j=0;j<columns;j++){
    const i=from+Math.floor(j*length/columns),end=from+Math.floor((j+1)*length/columns)
    let low=i,high=i
    for(let p=i+1;p<end;p++){
      if(data[p-1]<data[low-1])low=p
      if(data[p-1]>data[high-1])high=p
    }
    out.push(Math.min(low,high))
    if(high!==low)out.push(Math.max(low,high))
  }
  if(out[0]!==from)out.unshift(from)
  if(out.at(-1)!==to)out.push(to)
  return out
}
export function seriesPath(data,view,x,y,w){
  const [a,b]=view,points=samples(data,a,b,w)
  let path=''
  for(const i of points)path+=(path?'L':'M')+x(i).toFixed(2)+' '+y(data[i-1]).toFixed(2)
  return path
}

// Inclusive one-based intervals. Only the display uses the union. The table retains source records.
export function unionIntervals(marks){
  const regions=[]
  for(const {a,b} of [...marks].sort((m,n)=>m.a-n.a||m.b-n.b)){
    const last=regions.at(-1)
    if(last&&a<=last[1])last[1]=Math.max(b,last[1])
    else regions.push([a,b])
  }
  return regions.map(([a,b])=>[a,b,a+'–'+b])
}
export function stackDomains(marks){
  const ends=[]
  const segments=[...marks].sort((m,n)=>m.a-n.a||n.b-m.b).map(({a,b,note,label})=>{
    let lane=ends.findIndex(end=>end<a)
    if(lane<0)lane=ends.length
    ends[lane]=b
    return [a,b,note||label,lane]
  })
  return {segments,height:31+Math.max(0,ends.length-1)*26}
}
