import test from 'node:test'
import assert from 'node:assert/strict'
import {auth} from '../server/auth.js'
import {handler} from '../server/handler.js'
import {rooms} from '../server/rooms.js'
import {start} from './helpers.js'

function fixture(t,options={}){
 const data=rooms(),users=auth()
 t.after(()=>{data.close();users.close()})
 const origin=options.origin??'http://localhost:4173'
 const handle=handler(data,users,{options:()=>({enabled:false}),identify:async()=> 'provider-user'}, {enabled:false},options)
 async function request(url,body,session={},extra={}){
  const headers={host:new URL(origin).host,origin,'content-type':'application/json',
   'x-real-ip':'127.0.0.1','x-forwarded-proto':'https',...session,...extra}
  const req={url,headers,method:body?'POST':'GET',async *[Symbol.asyncIterator](){yield JSON.stringify(body)}}
  const res={setHeader(k,v){this[k]=v},end(raw){this.body=raw?JSON.parse(raw):null}}
  await handle(req,res)
  if(res.body?.tab)res.client={'x-greenway-tab':res.body.tab,cookie:res['Set-Cookie'].split(';')[0]}
  return res
 }
 const staff=async(name,role)=>(await request('/login',{name,secret:users.issue(name,role,'intake')})).client
 return {request,users,staff}
}
test('private enrollment is single-use and returns a civilian session without a bearer credential',async t=>{
 const {request,users}=fixture(t)
 const cmd={mode:'register',name:'citizen',role:'desk',room:'intake',secret:'practice-only-password'}
 assert.equal((await request('/login',cmd)).statusCode,401)
 assert.equal((await request('/login',{credential:'provider'})).statusCode,401)
 assert.equal((await request('/seat/desk',{})).statusCode,404)
 cmd.invitation=users.invite()
 const a=await request('/login',cmd)
 assert.equal(a.body.role,'passenger')
 assert.match(a.body.room,/^public-/)
 assert.equal(a.body.token,undefined)
 assert.match(a['Set-Cookie'],/HttpOnly; SameSite=Strict/)
 assert.equal((await request('/login',{...cmd,name:'second'})).statusCode,401)
 assert.equal((await request('/session',null,a.client)).body.name,'citizen')
 assert.equal((await request('/session',null,{cookie:a.client.cookie})).statusCode,401)
 assert.equal((await request('/api/intake',null,a.client)).statusCode,403)
 assert.equal((await request('/logout',{},a.client)).statusCode,204)
 assert.equal((await request('/session',null,a.client)).statusCode,401)
})
test('assignment transfer removes access to another civilian’s active case',async t=>{
 const {request,staff}=fixture(t,{open:true})
 const a=await request('/login',{credential:'provider'})
 const url='/api/'+a.body.room
 const one=await staff('one','officer'),two=await staff('two','officer'),desk=await staff('ops','desk')
 assert.equal((await request(url,start,a.client)).statusCode,200)
 assert.equal((await request(url,null,one)).statusCode,403)
 assert.equal((await request(url,{action:'assign',role:'desk',id:1,version:1,lead:'one'},desk)).statusCode,200)
 assert.equal((await request(url,null,one)).body.trip.lead,'one')
 assert.equal((await request(url,{action:'changeLead',role:'desk',id:1,version:2,lead:'two',priority:'high'},desk)).statusCode,200)
 assert.equal((await request(url,null,one)).statusCode,403)
 assert.equal((await request(url,null,two)).body.trip.lead,'two')
 assert.equal((await request(url,{action:'reviewFleet',role:'officer'},two)).statusCode,403)
})
test('published profile requires HTTPS proxy and same origin, and respects revocation',async t=>{
 const {request,staff,users}=fixture(t,{origin:'https://practice.example.org'})
 const client=await staff('desk','desk')
 assert.match(client.cookie,/^__Host-gw_/)
 const session=await request('/login',{credential:'provider',invitation:users.invite()})
 assert.match(session['Set-Cookie'],/; Secure/)
 assert.equal((await request('/session',null,client,{'x-forwarded-proto':'http'})).statusCode,403)
 assert.equal((await request('/logout',{},client,{origin:undefined})).statusCode,403)
 assert.equal((await request('/session',null,client)).body.role,'desk')
 users.revoke('desk')
 assert.equal((await request('/session',null,client)).statusCode,401)
 assert.throws(()=>users.issue('desk','desk','intake'))
})
test('expired invitations cannot enroll users',async()=>{
 let now=0
 const users=auth(':memory:',()=>now)
 const invitation=users.invite()
 now+=86400000
 assert.equal(users.external('sample',invitation),null)
 users.close()
})
test('public signup option still provisions civilians only',async t=>{
 const {request}=fixture(t,{open:true})
 const r=await request('/login',{mode:'register',name:'learner',secret:'valid-test-password',role:'officer'})
 assert.equal(r.body.role,'passenger')
 assert.equal((await request('/api/intake',null,r.client)).statusCode,403)
 assert.equal((await request('/api/'+r.body.room,{...start,route:{...start.route,type:'ambulance'}},r.client)).statusCode,403)
})
test('concurrent invitation redemptions create exactly one civilian',async t=>{
 const {request,users}=fixture(t)
 const invitation=users.invite()
 const replies=await Promise.all(['new-a','new-b'].map(name=>request('/login',{mode:'register',name,secret:'practice-password',invitation})))
 assert.deepEqual(replies.map(r=>r.statusCode).sort(),[200,401])
})
test('tab selector and credential must identify the same session',async t=>{
 const {request,staff}=fixture(t)
 const a=await staff('a','officer'),b=await staff('b','desk')
 assert.equal((await request('/session',null,{...a,cookie:b.cookie})).statusCode,401)
 const cookie=a.cookie+'; '+b.cookie
 assert.equal((await request('/session',null,{...a,cookie})).body.role,'officer')
 assert.equal((await request('/session',null,{...b,cookie})).body.role,'desk')
})
test('blocked cross-origin writes leave the session signed in',async t=>{
 const {request,staff}=fixture(t)
 const session=await staff('control','desk')
 assert.equal((await request('/logout',{},session,{origin:'https://another.example'})).statusCode,403)
 assert.equal((await request('/session',null,session)).statusCode,200)
})
test('unconfigured services expose no signup or staff access',async t=>{
 const {request}=fixture(t)
 const config=(await request('/identity')).body
 assert.deepEqual(config,{open:false,sms:false,enabled:false})
 assert.equal((await request('/login',{mode:'sms'})).statusCode,403)
 assert.equal((await request('/session')).statusCode,401)
})
