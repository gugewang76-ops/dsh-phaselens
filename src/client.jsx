import React from 'react'
import {zh,en} from './brand.js'
import {App} from './panel/App.jsx'
import {createIO} from './panel/io.js'
export const inject=['slots','locale','layout','uiWorkspace']
export function Icon({size=20}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.5 3h7M10 3v5l-6.3 9.8A2.1 2.1 0 0 0 5.5 21h13a2.1 2.1 0 0 0 1.8-3.2L14 8V3"/>
    <path d="M6.1 14c4.5 2 7.3-2.5 11.8 0"/>
    <circle cx="19.3" cy="7" r="1.75" stroke="none" fill="currentColor"/>
    <circle cx="13.9" cy="17.2" r="1.45" stroke="none" fill="currentColor"/>
  </svg>
}
export function apply(ctx){
  const id='phaselens',session={},io=createIO()
  ctx.effect(()=>ctx.locale.register(id,{zh:{panel:zh},en:{panel:en}}),'PhaseLab locale')
  const t=ctx.locale.bind(id)
  const compose=prompt=>ctx.uiWorkspace.startSession(undefined,{prompt,whenDraftExists:'append'})
  ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:id,locale:id},()=> <App io={io} session={session} compose={compose}/>))
  ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id,order:26,locale:id,label:()=>t('panel')},Icon))
}
