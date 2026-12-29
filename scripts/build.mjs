import {name,subtitle,version} from '../src/brand.js'
import './kernel.mjs'
import {build} from 'esbuild'
import {readFile,writeFile,mkdir,readdir,stat} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const manifest=JSON.parse(await readFile('package.json','utf8'))
if(manifest.version!==version||!manifest.description.includes(subtitle))throw Error('Release metadata is out of sync')
const favicon='data:image/svg+xml;base64,'+(await readFile('assets/icon.svg')).toString('base64')
const base={bundle:true,target:'es2022',minify:true,legalComments:'none',charset:'utf8',logLevel:'warning'}
const browser={...base,platform:'browser',format:'iife',jsx:'automatic',loader:{'.svg':'dataurl','.css':'text'},define:{'process.env.NODE_ENV':'"production"'}}
const worker=(await build({...browser,entryPoints:['src/panel/worker.js'],write:false})).outputFiles[0].text
const plugins=[{name:'analysis-worker',setup(b){
  b.onResolve({filter:/^phaselens:worker$/},args=>({path:args.path,namespace:'inline-worker'}))
  b.onLoad({filter:/.*/,namespace:'inline-worker'},()=>({loader:'text',contents:worker}))
}}]
await Promise.all(['lib','build'].map(d=>mkdir(d,{recursive:true})))
await build({...base,platform:'node',format:'esm',entryPoints:['src/server.js'],outfile:'lib/server.js'})
await build({...browser,plugins,format:'cjs',external:['react','react/jsx-runtime','react-dom','react-dom/client'],
  entryPoints:['src/client.jsx'],outfile:'lib/client.js',
  banner:{js:'window.__ModuleLoader__.load({id:"dsh-phaselens",factory:require=>{var module={exports:{}};var exports=module.exports;'},
  footer:{js:'return module.exports},meta:()=>({})});'}})
const demo=await build({...browser,plugins,entryPoints:['src/preview.jsx'],write:false})
const js=demo.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const header='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; worker-src blob:; connect-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\'; form-action \'none\'; base-uri \'none\'"><title>'+name+'</title><link rel="icon" type="image/svg+xml" href="'+favicon+'"><meta name="description" content="'+subtitle+'"><style>html,body,#root{height:100%;margin:0;overflow:hidden}</style></head><body><div id="root"></div>'
const filekey={'cat.bin.gz':'cat','cat.json.gz':'catInfo','mv.wasm':'mv','v3.f32.gz':'v3','v2.f32.gz':'v2','catalog.json.gz':'catalog'}
const raw=[]
for(const f of (await readdir('assets/corpus')).sort()){
  const k=filekey[f]??(/^(part-\d+)\.json\.gz$/.exec(f)?.[1])
  if(!k)throw Error('Unexpected asset in corpus '+f)
  raw.push('<script type="application/octet-stream" id="data-'+k+'">'+(await readFile('assets/corpus/'+f)).toString('base64')+'</script>')
}
if(raw.length!==301)throw Error('Missing corpus fragments')
let legal=''
for(const file of ['NOTICES.md','LICENSE.md','SOURCES.md']){
  try{legal+='\n'+await readFile(file,'utf8')}catch{if(!process.argv.includes('--dev'))throw Error('Missing '+file)}
}
const legalEscaped=legal.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
await writeFile('build/PhaseLab.html',header+raw.join('')+'<script>'+js+'</script><pre hidden id="licenses">'+legalEscaped+'</pre></body></html>')
if(!process.argv.includes('--dev')){
  const host=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true})
  try{
    const p=await host.newPage({viewport:{width:512,height:512}})
    await p.setContent('<style>body{margin:0;background:transparent}svg{display:block;width:512px;height:512px}</style>'+await readFile('assets/icon.svg','utf8'))
    await p.screenshot({path:'assets/icon.png',omitBackground:true})
  }finally{await host.close()}
}
for(const f of ['lib/client.js','lib/server.js','build/PhaseLab.html'])console.log(f,(await stat(f)).size)
console.log(manifest.name,manifest.version)
