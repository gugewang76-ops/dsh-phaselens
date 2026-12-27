import React from 'react'
import {createRoot} from 'react-dom/client'
import {App} from './panel/App.jsx'
import {createIO,fromBase64} from './panel/io.js'
const read=async key=>{
  const node=document.getElementById('data-'+key)
  if(!node)throw Error('本地资源文件不完整。')
  return fromBase64(key,node.textContent)
}
const io=createIO(read,null)
createRoot(document.getElementById('root')).render(<App io={io} session={{}}/>)
