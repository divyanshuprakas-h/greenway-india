import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rooms} from '../server/rooms.js'
import {handler} from '../server/handler.js'
import {start} from './helpers.js'

test('two clients using one snapshot cannot both apply changes, data survives restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'greenway-'))
 const path=join(dir,'test.sqlite')
 try{
  const a=rooms(path),b=rooms(path)
  assert.ok(a.post('one',start).changed)
  assert.equal(b.post('one',start).changed,false)
  assert.equal(b.read('two').trip,null)
  const assign={action:'assign',version:1,id:1,role:'desk',priority:'critical'}
  assert.ok(b.post('one',assign).changed)
  assert.equal(a.post('one',{...assign,action:'cancel'}).changed,false)
  a.close();b.close()
  const restored=rooms(path)
  assert.equal(restored.read('one').trip.priority,'critical')
  restored.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('HTTP handler serves assets and rejects invalid inputs without binding a socket',async()=>{
 const principal={role:"passenger",room:"demo"}
 const db=rooms(),handle=handler(db,{lookup:()=>principal})
 async function request(url,body,headers={}){
  const req={url,method:body?'POST':'GET',headers:{host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','content-type':'application/json',...headers},
   async *[Symbol.asyncIterator](){yield body}}
  const res={setHeader(){},end(raw){this.body=raw}}
  await handle(req,res)
  return res
 }
 for(const path of ['/','/?room=demo','/manifest.webmanifest','/assets/512.png','/assets/192.png','/sw.js'])
  assert.equal((await request(path)).statusCode,200)
 const path='/api/demo',payload=JSON.stringify(start)
 for(const [url,body,headers,expected] of [['/../app/main.js',null,{},404],[path,payload,{origin:'https://example.org'},403],
  [path,payload,{host:'example.org'},403],[path,'?',{},400],[path,'x'.repeat(2049),{},413],
  [path,payload,{'content-type':'text/plain'},405],[path,payload,{},200],[path,payload,{},409]])
   assert.equal((await request(url,body,headers)).statusCode,expected)
 assert.equal(JSON.parse((await request(path)).body).version,1)
 db.close()
})
