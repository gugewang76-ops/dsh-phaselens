import React from 'react'
import {App} from './panel/App.jsx'
import {createIO} from './panel/io.js'
export const inject=['slots','locale','layout','uiWorkspace']
export function Icon({size=20}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 2C9.8 5.4 3 9 3 14.2A7.9 7.9 0 0 0 11 22a7.95 7.95 0 0 0 7.2-11.8"/><path d="M5.8 14c3-6 4.1 6 7 0 1-1.9 2-1.5 3-.3"/><circle cx="18.5" cy="5" r="2.6"/><circle cx="12.8" cy="8.8" r="1" fill="currentColor" stroke="none"/></svg>
}
export function apply(ctx){
  const id='phaselens',session={},io=createIO()
  ctx.effect(()=>ctx.locale.register(id,{zh:{panel:'凝聚镜'},en:{panel:'PhaseLens · 凝聚镜'}}),'PhaseLens locale')
  const t=ctx.locale.bind(id)
  const compose=prompt=>ctx.uiWorkspace.startSession(undefined,{prompt,whenDraftExists:'append'})
  ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:id,locale:id},()=> <App io={io} session={session} compose={compose}/>))
  ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id,order:26,locale:id,label:()=>t('panel')},Icon))
}
