import {test} from 'node:test'
import assert from 'node:assert/strict'
import {helpBar,positionText,helpText} from '../app/ui/help.js'
import {auth} from '../server/auth.js'
import {rooms} from '../server/rooms.js'
import {coverWaiting} from '../server/waiting.js'
import {start} from './helpers.js'
import {roomStore,validState} from '../app/core/storage.js'
import {step,initial} from '../app/core/dispatch.js'
import {locales} from '../app/locales/index.js'
import {render} from '../app/ui/render.js'
test('all three languages show 112 and a location entry before login',()=>{
 for(const lang of Object.keys(locales)){
  const html=helpBar(lang)
  assert.match(html,/href="tel:112"/)
  assert.ok(html.includes(helpText[lang].where))
  assert.deepEqual(Object.keys(helpText[lang]),Object.keys(helpText.en))
 }
})
test('location is short-lived and rejects stale, invalid or future readings',()=>{
 const pos={timestamp:1000,coords:{latitude:12.987654,longitude:77.567891,accuracy:11.1}}
 assert.deepEqual(positionText(pos,2000),{point:'12.98765, 77.56789',metres:12,remaining:119000})
 for(const now of [0,121000])assert.equal(positionText(pos,now),null)
 for(const part of [{latitude:99},{longitude:200},{accuracy:-1},{latitude:NaN}]){
  assert.equal(positionText({...pos,coords:{...pos.coords,...part}},1000),null)
 }
})
test('disconnected officer stops receiving new assignments, oldest case gets the next free officer',()=>{
 let now=0
 const users=auth(':memory:',()=>now),db=rooms()
 const s=users.login({name:'patrol',secret:users.issue('patrol','officer','intake')})
 const officer=users.lookup(s.token)
 users.presence(officer,true)
 now=46000
 db.post('public-first',start)
 db.post('public-second',start)
 coverWaiting(db,users)
 assert.equal(db.read('public-first').trip.phase,'received')
 users.presence(officer)
 assert.equal(officer.duty,false)
 users.presence(officer,true)
 coverWaiting(db,users)
 assert.equal(db.read('public-first').trip.lead,'patrol')
 assert.equal(db.read('public-second').trip.phase,'received')
 db.close();users.close()
})
test('delay status needs staff acknowledgement and survives refresh across languages',()=>{
 const trip=step(initial(),start)
 const stuck=step(trip,{action:'stuck',role:'passenger',id:1,version:1})
 assert.ok(validState(stuck))
 for(const role of ['passenger','officer','desk'])for(const [lang,t] of Object.entries(locales)){
  const html=render(t,stuck,{role,lang,shared:true,tab:'trip',route:start.route})
  assert.ok(html.includes(t.pendingDelay))
  assert.equal(html.includes('data-act="do-seen"'),role!=='passenger')
 }
 for(const action of ['stuck','seen'])assert.equal(step(stuck,{action,role:'passenger',version:2,id:1}),stuck)
 const ack=step(stuck,{action:'seen',role:'desk',version:2,id:1})
 assert.equal(ack.trip.delay,'seen')
 assert.equal(step(ack,{action:'moving',role:'passenger',id:1,version:3}).trip.delay,undefined)
})
test('failed writes do not display a confirmation or silently resubmit',async t=>{
 let calls=0
 t.mock.method(globalThis,'fetch',async()=>{calls++;throw Error('offline')})
 const store=roomStore('demo','test',()=>{})
 await assert.rejects(store.send(start),/offline/)
 assert.equal(calls,1)
})
import {nextDuty} from '../app/core/inbox.js'
test('shift and report replies already containing an assigned case still open it on the next poll',()=>{
 const s={trip:null,queue:[{id:'public-waiting'}]}
 assert.equal(nextDuty('officer','intake',s),'public-waiting')
 assert.equal(nextDuty('officer','public-complete',s),'public-waiting')
 assert.equal(nextDuty('officer','public-waiting',s),null)
 assert.equal(nextDuty('desk','intake',s),null)
 assert.equal(nextDuty('officer','public-live',{...s,trip:{id:3}}),null)
})
import {setupHelp} from '../app/ui/help.js'
test('location dialog asks only on request, handles denial and ignores late readings after close',async()=>{
 const selectors={}
 const querySelector=key=>selectors[key]??={replaceChildren(...parts){this.content=parts}}
 const bar={querySelector}
 const dialog={querySelector,showModal(){this.open=true},close(){this.open=false;this.onclose()},replaceChildren(){}}
 const globals={document:{getElementById:id=>id==='helpBar'?bar:dialog,createElement:()=>({}),createTextNode:x=>x},window:{addEventListener(){}},navigator:{}}
 const saved=new Map()
 let success,denied,copied
 globals.navigator.geolocation={getCurrentPosition(ok,fail,options){success=ok;denied=fail;assert.equal(options.maximumAge,0)}}
 globals.navigator.clipboard={writeText:async value=>{copied=value}}
 try{
  for(const [key,value] of Object.entries(globals)){
   saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key))
   Object.defineProperty(globalThis,key,{value,configurable:true})
  }
  setupHelp('en',()=>{})
  selectors.button.onclick()
  assert.equal(success,undefined)
  selectors['#locate'].onclick()
  denied()
  assert.equal(selectors['[role=status]'].textContent,helpText.en.fail)
  selectors['#locate'].onclick()
  const reading={coords:{latitude:12,longitude:77,accuracy:22},timestamp:Date.now()}
  success(reading)
  assert.equal(copied,undefined)
  await selectors['#copyPoint'].onclick()
  assert.equal(copied,'12.00000, 77.00000')
  selectors['#locate'].onclick()
  dialog.close()
  success(reading)
  assert.equal(selectors['#copyPoint'].hidden,true)
 }finally{
  for(const [key,descriptor] of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]
 }
})
