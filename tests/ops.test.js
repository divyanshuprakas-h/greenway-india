import {headers} from './session.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {google} from '../server/google.js'
import {auth} from '../server/auth.js'
import {rooms} from '../server/rooms.js'
import {handler} from '../server/handler.js'
import {start} from './helpers.js'
import {directions} from '../app/ui/operations.js'

test('Google adapter checks a one-use challenge and binds only a provisioned passenger',async()=>{
 const users=auth()
 const g=google('client',async(value,keys,config)=>{
  assert.equal(config.audience,'client')
  return {payload:{sub:'google-id',nonce:value}}
 })
 const {nonce}=g.options()
 const subject=await g.identify({nonce,credential:nonce})
 assert.equal(subject,'google-id')
 assert.equal(await g.identify({nonce,credential:nonce}),null)
 assert.equal(users.googleLogin(subject,{name:'staff',secret:users.issue('staff','desk','one')}),null)
 assert.equal(users.googleLogin(subject,{name:'alice',secret:users.issue('alice','passenger','one')}).role,'passenger')
 assert.equal(users.googleLogin(subject,{}).name,'alice')
 users.revoke('alice')
 assert.equal(users.googleLogin(subject,{}),null)
 users.close()
})
test('only the current lead can act and only the desk gets the audit trail',async()=>{
 const db=rooms(),users=auth(),handle=handler(db,users)
 const actors={}
 for(const [name,role] of [['one','officer'],['two','officer'],['desk','desk'],['p','passenger']])
  actors[name]=users.login({name,secret:users.issue(name,role,'demo')})
 async function call(name,cmd){
  const s=actors[name]
  const req={url:'/api/demo',method:cmd?'POST':'GET',headers:headers(s),
   async *[Symbol.asyncIterator](){yield JSON.stringify({...cmd,role:s.role})}}
  const res={setHeader(){},end(raw){this.state=raw?JSON.parse(raw):null}}
  await handle(req,res)
  return res
 }
 await call('p',start)
 const assign={id:1,action:'assign',version:1,lead:'one'}
 assert.equal((await call('desk',{...assign,lead:'missing'})).statusCode,422)
 assert.equal((await call('desk',assign)).statusCode,200)
 assert.equal((await call('two')).state.trip,null)
 const update=await call('desk',{id:1,version:2,action:'changeLead',lead:'two',priority:'critical'})
 assert.equal(update.state.audit[0].lead,'two')
 assert.equal((await call('p')).state.audit,undefined)
 const cmd={id:1,version:3,action:'depart'}
 assert.equal((await call('one',cmd)).statusCode,403)
 assert.equal((await call('two',cmd)).state.trip.phase,'enroute')
 users.close();db.close()
})
test('directions encode the destination only',()=>{
 for(const name of ['google','apple']){
  const url=new URL(directions(name,'Bengaluru & South'))
  assert.equal(url.searchParams.get(name==='apple'?'daddr':'destination'),'Bengaluru & South')
  assert.equal(directions(name,'  '),null)
 }
})
