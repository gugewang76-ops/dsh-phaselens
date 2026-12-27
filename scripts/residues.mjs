// Use the complete set of GZIP blocks created by research/windows/census.py.
import {exercise} from './qa/census.mjs'
import {getEngine} from '../src/storage.js'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'

const engine=await getEngine()
const dest=resolve(process.env.W||'build')
await mkdir(resolve(dest,'reports'),{recursive:true})
const prefix=process.env.PL_LABEL||'native-comparison'
await exercise({engine,dest,prefix,record:console.log,calls:[],external:[]})
