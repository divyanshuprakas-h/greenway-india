import {headers} from './session.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {auth} from '../server/auth.js'
import {rooms} from '../server/rooms.js'
import {handler} from '../server/handler.js'
import {start} from './helpers.js'
import {mobile} from '../server/mobile.js'

test('civilian signup, password, and isolated provider account',async()=>{
 const users=auth()
 const credentials={name:'tester',secret:'sample-password-123',role:'desk'}
 const a=await users.register({...credentials,invitation:users.invite()})
 assert.equal(a.role,'passenger')
 assert.equal((await users.password(credentials)).room,a.room)
 assert.equal(await users.password({...credentials,secret:'incorrect'}),null)
 assert.notEqual(users.external('another',users.invite()).room,a.room)
 assert.equal(users.external('google-test',users.invite()).room,users.external('google-test').room)
 users.close()
})
test('public intake queue scopes officers and prevents overlapping leads',async()=>{
 const db=rooms(),users=auth(),handle=handler(db,users)
 const staff=role=>users.login({name:role,secret:users.issue(role,role,'intake')})
 const desk=staff('desk'),officer=staff('officer')
 async function call(user,room,cmd){
  const req={url:room?'/api/'+room:'/login',method:cmd?'POST':'GET',headers:headers(user),
   async *[Symbol.asyncIterator](){yield JSON.stringify(cmd)}}
  const res={setHeader(){},end(raw){this.body=raw?JSON.parse(raw):null}}
  await handle(req,res)
  return res
 }
 assert.equal((await call(null,null,{mode:'guest',role:'desk'})).statusCode,403)
 const a=users.external('a',users.invite()),b=users.external('b',users.invite())
 assert.equal(a.role,'passenger')
 assert.equal((await call(a,b.room)).statusCode,403)
 for(const p of [a,b])assert.equal((await call(p,p.room,start)).statusCode,200)
 assert.equal((await call(desk,'intake')).body.queue.length,2)
 assert.equal((await call(officer,'intake')).body.queue.length,0)
 const cmd={action:'assign',id:1,role:'desk',version:1,lead:'officer'}
 assert.equal((await call(desk,a.room,cmd)).statusCode,200)
 assert.equal((await call(desk,b.room,cmd)).statusCode,409)
 assert.equal((await call(officer,'intake')).body.queue.length,1)
 assert.equal((await call(a,a.room,{id:1,role:'passenger',version:2,action:'cancel'})).statusCode,200)
 assert.equal((await call(desk,b.room,cmd)).statusCode,200)
 users.close();db.close()
})
test('SMS adapter hides missing configuration and handles mocked delivery',async()=>{
 assert.equal(mobile({}).enabled,false)
 const phone='+919999999999'
 const service=mobile({TWILIO_ACCOUNT_SID:'test',TWILIO_AUTH_TOKEN:'example',TWILIO_VERIFY_SID:'test',PHONE_HASH_KEY:'z'.repeat(32)},
 async url=>({ok:true,json:async()=>({status:url.endsWith('Check')?'approved':'pending',to:phone})}))
 assert.equal(await service.verify(phone),true)
 assert.equal(await service.verify(phone),null)
 assert.match(await service.verify(phone,'123456'),/^phone:/)
})
test('operator approval is one-time, desk only, and guests cannot apply',async()=>{
 const users=auth()
 const a=await users.register({invitation:users.invite(),name:'fleet',secret:'fleet-pass-test'})
 const req={organisation:'City EMS',vehicle:'DEMO-101'}
 assert.equal(users.fleet.apply({name:'guest-old',role:'passenger',room:'public-old'},req),false)
 assert.equal(users.fleet.apply(a,req),true)
 const id=users.fleet.pending()[0].id
 assert.equal(users.fleet.review(a,id,'approved'),false)
 const desk={name:'desk',role:'desk',room:'intake'}
 assert.equal(users.fleet.review(desk,id,'approved'),true)
 assert.equal(users.fleet.review(desk,id,'rejected'),false)
 assert.equal(users.fleet.status(a.room),'approved')
 users.close()
})
