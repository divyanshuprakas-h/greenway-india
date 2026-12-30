import test from 'node:test'
import assert from 'node:assert/strict'
import {auth} from '../server/auth.js'
import {handler} from '../server/handler.js'
import {rooms} from '../server/rooms.js'
import {start} from './helpers.js'
test('server enforces identity, role, room, logout, expiry and revocation',async()=>{
 let now=0
 const users=auth(':memory:',()=>now),data=rooms(),handle=handler(data,users)
 const secret=users.issue('alice','passenger','demo')
 const request=async(path,token,body)=>{
  const req={url:path,method:body?'POST':'GET',headers:{host:'localhost:4173',origin:'http://localhost:4173',...token,'content-type':'application/json'},
   async *[Symbol.asyncIterator](){yield JSON.stringify(body)}}
  const res={setHeader(k,v){if(k==='Set-Cookie')this.cookie=v.split(';')[0]},end(raw){this.body=raw}}
  await handle(req,res)
  return res
 }
 const url='/api/demo'
 assert.equal((await request(url)).statusCode,401)
 assert.equal((await request('/login',null,{name:'alice',secret:'wrong'})).statusCode,401)
 const login=async()=>{
  const r=await request('/login',null,{name:'alice',secret})
  return {cookie:r.cookie,'x-greenway-tab':JSON.parse(r.body).tab}
 }
 let token=await login()
 assert.equal((await request('/api/other',token)).statusCode,403)
 assert.equal((await request(url,token,start)).statusCode,200)
 assert.equal((await request(url,token,{role:'desk',action:'assign',version:1,id:1})).statusCode,403)
 assert.equal((await request(url,token,{role:'passenger',action:'assign',version:1,id:1})).statusCode,403)
 assert.ok(!(await request(url,token)).body.includes('T-12'))
 await request('/logout',token,{})
 assert.equal((await request(url,token)).statusCode,401)
 token=await login()
 now+=3600000
 assert.equal((await request(url,token)).statusCode,401)
 token=await login()
 users.revoke('alice')
 assert.equal((await request(url,token)).statusCode,401)
 data.close();users.close()
})
