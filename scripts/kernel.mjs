import {readFile,writeFile} from 'node:fs/promises'
import wabt from 'wabt'
const api=await wabt()
const source=await readFile('src/core/mv.wat','utf8')
const module=api.parseWat('mv.wat',source,{simd:true})
module.resolveNames()
module.validate({simd:true})
const {buffer}=module.toBinary({canonicalize_lebs:true})
if(!WebAssembly.validate(buffer))throw Error('Kernel validation failed')
await writeFile('assets/corpus/mv.wasm',buffer)
