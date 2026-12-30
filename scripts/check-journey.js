// Exercise the real handlers over loopback with ephemeral accounts and storage.
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {auth} from '../server/auth.js'
import {rooms} from '../server/rooms.js'
import {handler} from '../server/handler.js'
import {validState} from '../app/core/storage.js'
import {roleFor,automatic} from '../app/core/actions.js'
const users=auth(),data=rooms()
const server=createServer(handler(data,users,{options:()=>({enabled:false})},{enabled:false}))
const origin='http://127.0.0.1:4173'
async function request(path,headers={},cmd,expected=200){
 const r=await fetch(origin+path,{method:cmd?'POST':'GET',headers:{origin,'content-type':'application/json',...headers},body:cmd?JSON.stringify(cmd):undefined})
 assert.equal(r.status,expected,path+' '+(cmd?.action??''))
 return r
}
async function login(cmd){
 const r=await request('/login',{},cmd)
 const {room,role,tab}=await r.json()
 return {room,role,headers:{cookie:r.headers.get('set-cookie').split(';')[0],'x-greenway-tab':tab}}
}
async function staff(name,role){
 return login({name,secret:users.issue(name,role,'intake')})
}
async function caseState(person,room,cmd){
 const result=await request('/api/'+room,person.headers,cmd?{...cmd,role:person.role}:undefined)
 const s=await result.json()
 assert.ok(validState(s))
 return s
}
try{
 server.listen(4173,'127.0.0.1')
 await once(server,'listening')
 const civilian=await login({mode:'register',invitation:users.invite(),name:'pilot-user',secret:'synthetic-test-only'})
 const desk=await staff('controller','desk'),officer=await staff('unit-one','officer')
 const relief=await staff('unit-two','officer')
 const {room}=civilian
 async function act(person,action,fields={}){
  const s=await caseState(person,room)
  return caseState(person,room,{id:s.trip?.id,version:s.version,action,...fields})
 }
 await act(civilian,'apply',{organisation:'Test Fleet',vehicle:'TEST-42'})
 const application=(await caseState(desk,'intake')).applications[0]
 await caseState(desk,'intake',{action:'reviewFleet',request:application.id,decision:'approved'})
 assert.equal((await act(civilian,'start',{route:{region:'blr',type:'ambulance',from:0,to:1}})).trip.phase,'received')
 await act(civilian,'stuck')
 assert.equal((await caseState(desk,'intake')).queue[0].delay,'pending')
 const shift=await caseState(officer,'intake',{action:'shift',enabled:true})
 assert.equal(shift.queue[0].id,room)
 await act(officer,'seen')
 assert.equal((await caseState(civilian,room)).trip.delay,'seen')
 await act(civilian,'moving')
 await act(desk,'publish')
 await act(officer,'depart')
 await act(officer,'arrive')
 await act(officer,'block')
 await act(officer,'resolve')
 await caseState(relief,'intake',{action:'shift',enabled:true})
 await act(desk,'changeLead',{lead:'unit-two',priority:'high'})
 await request('/api/'+room,officer.headers,undefined,403)
 let s=await caseState(desk,room)
 for(let i=0;s.trip&&i<24;i++){
  const action=automatic(s)
  const actor=roleFor(s.trip.phase)==='officer'?relief:desk
  await act(actor,action,{review:action==='submit'})
  s=await caseState(desk,room)
 }
 assert.equal(s.history[0].phase,'complete')
 assert.equal(s.history[0].review,true)
 assert.equal(s.advisories.length,0)
 assert.equal(s.queue.length,0)
 const result=await caseState(civilian,room)
 assert.equal(result.history[0].review,false)
 assert.equal(result.history[0].lead,null)
 assert.equal(result.audit,undefined)
 await request('/logout',civilian.headers,{},204)
 await request('/session',civilian.headers,undefined,401)
 console.log('Passed • invited registration, fleet approval, waiting queue, delay, automatic coverage, acknowledgement, advisory, blockage, relief, handover, report, privacy and logout')
}finally{
 server.close()
 server.closeAllConnections()
 data.close();users.close()
}
