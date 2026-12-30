// Start a temporary loopback server using an isolated in-memory practice database.
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {rooms} from '../server/rooms.js'
import {handler} from '../server/handler.js'
import {automatic,roleFor} from '../app/core/actions.js'
import {validState} from '../app/core/storage.js'

const db=rooms()
import {auth} from '../server/auth.js'
const users=auth()
import {headers} from '../tests/session.js'
const keys=new Map()
function header(room,role){
 const name=room+'-'+role
 if(!keys.has(name))keys.set(name,users.login({name,secret:users.issue(name,role,room)}).token)
 return {...headers({token:keys.get(name)}),host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173'}
}
const server=createServer(handler(db,users))
const origin='http://127.0.0.1:4173'
const send=(name,cmd)=>{header(name,'officer');return fetch(origin+'/api/'+name,{
 method:'POST',headers:{...header(name,cmd.role),origin,'content-type':'application/json'},body:JSON.stringify(cmd)
})}
try{
 server.listen(4173,'127.0.0.1')
 await once(server,'listening')
 for(const path of ['/', '/sw.js','/manifest.webmanifest','/assets/192.png','/assets/512.png']){
  const r=await fetch(origin+path)
  assert.equal(r.status,200)
  assert.ok((await r.arrayBuffer()).byteLength)
 }
 const cmd={version:0,action:'start',role:'passenger',route:{region:'blr',type:'car',from:0,to:0}}
 const replies=await Promise.all(Array.from({length:32},()=>send('race',cmd)))
 assert.equal(replies.filter(r=>r.status===200).length,1)
 assert.equal(replies.filter(r=>r.status===409).length,31)
 for(const r of replies)assert.equal((await r.json()).version,1)
 const clients=Array.from({length:24},(_,i)=>'client-'+i)
 await Promise.all(clients.map(async id=>{
  let state=await (await send(id,cmd)).json()
  for(let step=0;step<16;step++){
   const r=await send(id,{action:automatic(state),version:state.version,role:roleFor(state.trip.phase),id:state.trip.id})
   assert.equal(r.status,200)
   state=await r.json()
   assert.ok(validState(state))
  }
  const latest=await (await fetch(origin+'/api/'+id,{headers:header(id,'officer')})).json()
  assert.deepEqual(latest,state)
  assert.equal(latest.history[0].phase,'complete')
 }))
 assert.equal(db.read('race').version,1)
 console.log('HTTP passed • 5 assets, 1 accepted write and 31 conflicts, 24 concurrent independent journeys')
}finally{server.close();server.closeAllConnections();db.close();users.close()}
