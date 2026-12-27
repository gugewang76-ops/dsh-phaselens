// Numeric inference for the published metapredict V2/V3 and catGRANULE 2.0
// sequence branch. Method and license notices in METHODS.md and NOTICES.md.
import {domains} from './domains.js'
export const AA='ACDEFGHIKLMNPQRSTVWY'
const clip=x=>Math.min(1,Math.max(0,x))
const f=Math.fround
export function encode(sequence){
  if(typeof sequence!=='string'||sequence.length<1||sequence.length>50000)throw Error('序列长度需在 1–50,000 个残基之间。')
  const x=new Uint8Array(sequence.length)
  for(let i=0;i<x.length;i++){
    const idx=AA.indexOf(sequence[i])
    if(idx<0)throw Error('第 '+(i+1)+' 位不是标准氨基酸。')
    x[i]=idx
  }
  return x
}
function scalarAdd(w,v,g,n,width){
  for(let i=0;i<n;i++){
    const val=v[i]
    for(let p=i*width,j=0;j<width;j++)g[j]=g[j]+f(w[p+j]*val)
  }
}
function createNetwork(packed,h,wasm){
  if(packed.byteLength!==(h===52?387300:20564))throw Error('无序模型参数长度不符。')
  const native=wasm?.length?instantiate(wasm):null
  const weights=new Float32Array(native?.memory.buffer??new ArrayBuffer(8*65536))
  weights.set(new Float32Array(Uint8Array.from(packed).buffer))
  const width=h*4, input=2*h
  const xAt=102400,gAt=103000
  const v=weights.subarray(xAt,xAt+3*h), gates=weights.subarray(gAt,gAt+width)
  let offset=0
  const take=len=>{const start=offset;offset+=len;return weights.subarray(start,offset)}
  const layers=[]
  for(let layer=0;layer<2;layer++){
    const cols=layer===0?20:input
    for(let k=0;k<2;k++){
      const wi=take(cols*width),wh=take(h*width)
      const b1=take(width),b2=take(width)
      const bias=Float32Array.from(b1,(x,i)=>x+b2[i])
      const start=layer?wi.byteOffset:wh.byteOffset
      const matrix=weights.subarray(start>>2,(wh.byteOffset+wh.byteLength)>>2)
      const blocks=Array.from({length:layer?1:20},(_,id)=>layer?bias:Float32Array.from(bias,(x,i)=>x+wi[id*width+i]))
      layers.push({blocks,matrix,start})
    }
  }
  const scale=h===52?take(input):null, shift=h===52?take(input):null
  const linear=take(input), intercept=take(1)[0]
  if(offset*4!==packed.byteLength||!weights.subarray(0,offset).every(Number.isFinite))throw Error('无序模型参数无效。')
  function propagate(id,seq,prev,dest){
    const {blocks,matrix,start}=layers[id]
    const backwards=id&1, row=prev?input:0
    const memory=new Float32Array(h)
    v.fill(0)
    for(let t=0;t<seq.length;t++){
      const idx=backwards?seq.length-1-t:t, pos=idx*input
      if(prev)for(let i=0;i<input;i++)v[i]=prev[pos+i]
      gates.set(blocks[prev?0:seq[idx]])
      if(native)native.accumulate(start,xAt*4,gAt*4,row+h,width*4)
      else scalarAdd(matrix,v,gates,row+h,width)
      const write=pos+backwards*h
      for(let j=0;j<h;j++){
        const i=1/(1+Math.exp(-gates[j]))
        const forget=1/(1+Math.exp(-gates[j+h]))
        const candidate=Math.tanh(gates[j+2*h])
        const output=1/(1+Math.exp(-gates[j+3*h]))
        memory[j]=memory[j]*forget+i*candidate
        dest[write+j]=v[row+j]=Math.tanh(memory[j])*output
      }
    }
  }
  function predict(seq,round=true){
    const len=seq.length
    const first=new Float32Array(len*input),last=new Float32Array(first.length)
    propagate(0,seq,null,first)
    propagate(1,seq,null,first)
    propagate(2,seq,first,last)
    propagate(3,seq,first,last)
    const out=new Float64Array(len)
    for(let t=0;t<len;t++){
      const a=t*input
      let y=intercept
      if(scale){
        let s=0,s2=0
        for(let i=0;i<input;i++){const z=last[i+a];s+=z;s2+=z*z}
        const avg=s/input, norm=1/Math.sqrt(Math.max(0,s2/input-avg*avg)+1e-5)
        for(let i=0;i<input;i++)y+=linear[i]*((last[i+a]-avg)*norm*scale[i]+shift[i])
      }else for(let i=0;i<input;i++)y+=linear[i]*last[i+a]
      out[t]=round?Math.round(clip(y)*10000)/10000:clip(y)
    }
    return {scores:out,spans:domains(out)}
  }
  return {predict,simd:!!native}
}
function instantiate(bytes){
  try{return new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports}catch{return null}
}

export function createForest(desc,bytes){
  const {nodes,forest,values,scale,mean,alphabet,profile}=desc
  if(nodes!==329460||forest?.length!==200||alphabet!==AA||values?.length!==25||bytes.byteLength!==11*nodes||profile?.length!==20)throw Error('相分离模型参数不完整。')
  const buf=Uint8Array.from(bytes).buffer
  const threshold=new Float64Array(buf,0,nodes), jump=new Uint16Array(buf,nodes*8,nodes)
  const feature=new Uint8Array(buf,nodes*10,nodes)
  function predict(seq){
    const n=seq.length
    if(n<21)return null
    // Seven-residue zero-padded box average, then average over the protein.
    // Linearity permits one weighted composition vector shared by all scales.
    const counts=new Int32Array(20)
    for(let i=0;i<n;i++)counts[seq[i]]+=7-Math.max(0,3-i)-Math.max(0,i+4-n)
    const x=new Float32Array(values.length)
    for(let j=0;j<x.length;j++){
      let s=0
      for(let a=0;a<20;a++)s+=counts[a]*values[j][a]
      x[j]=(s/(n*7)-mean[j])/scale[j]
    }
    let positive=0
    for(const start of forest){
      let i=start
      let depth=0
      while(feature[i]<25){
        if(++depth>48)throw Error('决策树层数异常。')
        i+=x[feature[i]]<=threshold[i]?1:jump[i]
      }
      if(feature[i]===255)positive++
      else if(feature[i]!==254)throw Error('决策树叶节点无效。')
    }
    const score=positive/forest.length
    // Per-AA output of the same classifier, before 21-aa smoothing and
    // rescaling by each curve's maximum and the full-protein score.
    const local=new Float64Array(n)
    let m=0,max=0
    for(let i=0;i<10;i++)m+=profile[seq[i]]
    for(let i=0;i<n;i++){
      if(i+10<n)m+=profile[seq[i+10]]
      if(i>10)m-=profile[seq[i-11]]
      max=Math.max(max,m)
      local[i]=m
    }
    if(max>0)for(let i=0;i<n;i++)local[i]=score*local[i]/max
    return {score,local}
  }
  return predict
}
export function createEngine(files){
  const v3=createNetwork(files.v3,52,files.mv)
  const v2=createNetwork(files.v2,10,files.mv)
  const cat=createForest(files.catInfo,files.cat)
  return {v3:v3.predict,v2:v2.predict,cat,simd:v3.simd,
    compute(sequence,{compare=false}={}){
      const seq=encode(sequence)
      return {v3:v3.predict(seq),v2:compare?v2.predict(seq):null,cat:cat(seq)}
    }}
}
