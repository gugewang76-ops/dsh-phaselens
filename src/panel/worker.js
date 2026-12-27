import {analyse} from '../core/sequences.js'
import {createEngine} from '../core/engine.js'
let engine
self.onmessage=({data:{files,id,seq,compare}})=>{
  try{
    if(files){engine=createEngine(files);self.postMessage({id,value:true});return}
    const value=analyse(engine,seq,{compare})
    const buffers=[value.v3.scores,value.v2?.scores,value.cat.local,value.props.hydro,value.props.ncpr,value.props.entropy].filter(Boolean).map(a=>a.buffer)
    self.postMessage({id,value},buffers)
  }catch(e){self.postMessage({id,error:e.message||'无法计算该序列。'})}
}
