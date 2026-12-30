import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,step} from '../app/core/dispatch.js'
import {automatic} from '../app/core/actions.js'
import {validState} from '../app/core/storage.js'
import {open,run,route,start} from './helpers.js'

test('intake immediately reserves distinct units and keeps only sample data',()=>{
 const s=open({name:'discard me'})
 assert.deepEqual(s.trip.route,route)
 assert.equal(new Set(s.trip.units.map(u=>u.id)).size,3)
 assert.equal(s.trip.phase,'received')
 assert.equal(run(s,'assign',{priority:'high'}).trip.priority,'high')
 assert.equal(run(s,'assign',{priority:'other'}),s)
})
test('unavailable areas and invalid commands cannot start a trip',()=>{
 const s=initial()
 for(const r of [null,{},...['rural','other','constructor',['blr']].map(region=>({...route,region})),{...route,from:-1}]){
   assert.equal(step(s,{...start,route:r}),s)
 }
 assert.equal(step(s,{...start,role:'officer'}),s)
})
test('stale, duplicate, wrong role and wrong case transitions leave state untouched',()=>{
 const s=open(),before=structuredClone(s)
 for(const bad of [{role:'passenger'},{id:42},{version:0},{action:'pass'},{action:'start'}])
  assert.equal(run(s,'assign',bad),s)
 const next=run(s)
 assert.equal(run(next,'assign',{version:s.version,role:'desk'}),next)
 assert.deepEqual(before,s)
})
test('all sixteen trips need a desk transfer, arrival and final officer report',()=>{
 for(const region of ['blr','ncr'])for(const from of [0,1])for(const to of [0,1])for(const type of ['ambulance','car']){
  let s=open({region,from,to,type}), handovers=0
  while(s.trip){
   assert.ok(s.version<30 && validState(s))
   if(s.trip.phase==='handover'){
    handovers++
    assert.equal(s.trip.passed,2)
    assert.equal(s.trip.owner,region==='blr'?'KA-1':'DL-1')
    assert.equal(run(s,'pass',{role:'officer'}),s)
   }
   if(s.trip.phase==='report')assert.equal(run(s,'cancel',{role:'passenger'}),s)
   s=run(s,automatic(s),{review:true})
  }
  assert.ok(validState(s))
  const h=s.history[0]
  assert.equal(handovers,1)
  assert.equal(h.review,true)
  assert.equal(h.owner,region==='blr'?'KA-2':'UP-1')
  assert.equal(h.passed,3)
  assert.equal(h.events.at(-1).action,'submit')
 }
})
test('missed acknowledgement preserves other assignments and escalates shortage',()=>{
 const a=run(open()),b=run(a,'timeout'),c=run(b,'obstacle')
 assert.notEqual(a.trip.units[0].id,b.trip.units[0].id)
 assert.deepEqual(a.trip.units.slice(1),b.trip.units.slice(1))
 assert.equal(c.trip.phase,'uncovered')
 assert.equal(automatic(c),null)
 assert.ok(validState(c))
 assert.equal(run(c,'depart',{role:'officer'}),c)
 assert.equal(run(c,'backup').trip.units[0].margin,null)
})
test('a blocked exit needs a fresh check before passage',()=>{
 const ready=run(run(run(run(open()))))
 const blocked=run(ready,'block')
 assert.equal(automatic(blocked),null)
 assert.equal(run(blocked,'pass'),blocked)
 const onsite=run(blocked,'resolve')
 assert.equal(run(onsite,'pass'),onsite)
 assert.equal(run(run(onsite)).trip.phase,'assigned')
})
test('only the last twenty trips are kept and clear history preserves numbering',()=>{
 let s=initial()
 for(let i=0;i<22;i++){
  s=step(s,{...start,version:s.version})
  s=run(s,'cancel',{role:'passenger'})
 }
 assert.ok(validState(s))
 assert.equal(s.history.length,20)
 assert.equal(s.history.at(-1).id,3)
 const cleaned=step(s,{action:'clearHistory',version:s.version,role:'passenger'})
 assert.equal(cleaned.history.length,0)
 assert.equal(cleaned.next,23)
})
test('malformed stored records fail validation',()=>{
 for(const fields of [{excluded:null},{priority:'??'},{events:[]},{phase:'complete'},{units:[null]},{owner:'<tag>'}]){
  const s=open()
  Object.assign(s.trip,fields)
  assert.equal(validState(s),false)
 }
})
test('long obstacle loops halt playback and still allow cancellation',()=>{
 let s=run(run(run(open())))
 while(s.version<100){
  const prior=s
  s=run(s,s.trip.phase==='blocked'?'resolve':'block')
  assert.notEqual(s,prior)
 }
 assert.equal(automatic(s),null)
 assert.equal(run(s,'resolve'),s)
 const result=run(s,'cancel',{role:'passenger'})
 assert.equal(result.trip,null)
 assert.ok(validState(result))
})
