import {test as runTest} from 'node:test'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=existsSync('GreenWay-Offline.html')?readFileSync('GreenWay-Offline.html','utf8'):null
const test=html?runTest:runTest.skip
async function boot(saved,language='en'){
 const root={childElementCount:0}
 const art={clientWidth:390,clientHeight:300,closest(){return null},
  setAttribute(k,v){if(k==='viewBox')this.box=v}}
 const sheet={focus(){}}
 const document={getElementById:id=>({root,sheet,art})[id],documentElement:{},addEventListener(){}}
 const window={addEventListener(){},matchMedia:()=>({matches:false})}
 const localStorage=saved&&{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v}
 let tick
 runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],{
  document,window,localStorage,location:{protocol:'file:'},navigator:{languages:[language]},structuredClone,
  setTimeout(fn){tick=fn},clearTimeout(){tick=null}
 })
 await new Promise(setImmediate)
 function click(act){
  assert.ok(root.innerHTML.includes('data-act="'+act+'"'),act+' is missing')
  return root.onclick({target:{closest:()=>({dataset:{act}})}})
 }
 function pick(key,value){
  assert.ok(root.innerHTML.includes('data-pick="'+key+'"'),key+' is missing')
  root.onchange({target:{dataset:{pick:key},value,checked:value===true}})
 }
 return {click,pick,has:value=>root.innerHTML.includes(value),art,timer:()=>tick}
}
test('single file has embedded styles, artwork and script',()=>{
 assert.ok(html.includes('<style>')&&html.includes('data:image/svg+xml;base64,'))
 assert.doesNotMatch(html,/<script src|href="\.\/|src="\.\/|<link rel="manifest"/)
})
test('bundled app plays all steps, stores history and allows confirmed removal',async()=>{
 const saved={},a=await boot(saved)
 a.click('type-ambulance')
 a.pick('region','ncr');a.pick('to','1')
 await a.click('start')
 let count=0
 while(a.timer()&&count<30){await a.timer()();count++}
 assert.equal(count,16)
 assert.ok(a.has('Report submitted')&&a.has('North Hospital'))
 const b=await boot(saved)
 b.click('history')
 b.click('detail-1')
 assert.ok(b.has('Junctions passed · 3 / 3'))
 b.click('history');b.click('wipe');await b.click('confirm')
 assert.ok(b.has('No past trips'))
})
test('manual role switches, block, relief, review and final report work in the bundle',async()=>{
 const a=await boot({})
 await a.click('start')
 a.click('play');a.click('role-desk');a.pick('priority','high')
 await a.click('do-assign')
 a.click('role-officer')
 await a.click('do-timeout');await a.click('do-obstacle')
 assert.ok(a.has('No officer in reach'))
 a.click('role-desk');await a.click('do-backup');a.click('role-officer')
 for(const k of ['depart','arrive','block','resolve','clear','pass','depart','arrive','clear','pass'])await a.click('do-'+k)
 a.click('role-desk');await a.click('do-accept');a.click('role-officer')
 for(const k of ['depart','arrive','clear','pass'])await a.click('do-'+k)
 a.click('role-desk');await a.click('do-finish');a.click('role-officer')
 a.pick('review',true);await a.click('do-submit')
 assert.ok(!a.has('Review requested'))
 a.pick('role','desk');a.click('history');a.click('detail-1')
 assert.ok(a.has('Review requested')&&a.has('Practice priority · High'))
})
test('no storage, alternate language, zoom reset, cancellation, unsupported area',async()=>{
 const a=await boot(undefined,'hi-IN')
 assert.ok(a.has('अभ्यास'))
 a.pick('lang','en')
 const box=a.art.box
 a.click('expand');a.click('in');assert.notEqual(a.art.box,box)
 a.click('center');assert.equal(a.art.box,box)
 a.click('traffic');a.click('expand')
 a.pick('region','rural')
 assert.ok(!a.has('data-act="start"'))
 a.click('region-blr');await a.click('start')
 assert.ok(a.has('Session only'))
 a.click('stop');a.click('dismiss');await a.click('next')
 a.click('stop');await a.click('confirm')
 assert.ok(a.has('Trip cancelled'))
})
test('desk drill in each language leaves normal cases and trip history untouched',async()=>{
 for(const lang of ['en','kn','hi']){
  const a=await boot({},lang)
  a.pick('role','desk')
  a.click('drill-reset')
  for(const act of ['A','B']){
   a.click('drill-'+act)
   assert.ok(a.has('T-12')&&a.has('drill-relief'))
   a.click('drill-relief')
   assert.ok(a.has('T-12')&&a.has('T-24')&&!a.has('undefined'))
   a.click('drill-reset')
  }
  a.click('drill-exit')
  a.click('role-passenger')
  assert.ok(a.has('data-act="start"'))
  a.click('history')
  assert.ok(!a.has('detail-1'))
 }
})
