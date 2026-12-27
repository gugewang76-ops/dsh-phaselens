import test from 'node:test'
import assert from 'node:assert/strict'
import {unionIntervals,stackDomains} from '../src/core/geometry.js'
test('Overlapping 1-based records are unioned for display and preserve observation boundaries',()=>{
 const source=[{a:21,b:23},{a:4,b:7},{a:1,b:3},{a:2,b:3},{a:5,b:20},{a:21,b:21},{a:21,b:24}]
 const original=structuredClone(source)
 assert.deepEqual(unionIntervals(source),[[1,3,'1–3'],[4,20,'4–20'],[21,24,'21–24']])
 assert.deepEqual(source,original)
 assert.deepEqual(unionIntervals([]),[])
 assert.deepEqual(unionIntervals([{a:2,b:4},{a:4,b:9}]),[[2,9,'2–9']])
})
test('Nested UniProt positions are assigned distinct vertical lanes without dropping any label',()=>{
 const marks=[[6,8],[2,4],[4,8],[1,25],[12,14],[26,26]].map(([a,b],j)=>({a,b,label:String(j)}))
 const {segments,height}=stackDomains(marks)
 assert.equal(segments.length,marks.length)
 assert.equal(height,83)
 for(const [i,seg] of segments.entries()){
   const [a,b,name,lane]=seg
   assert.ok(a<=b&&marks[Number(name)].b===b)
   for(const [,prev,,k] of segments.slice(0,i))if(k===lane)assert.ok(prev<a)
 }
})
