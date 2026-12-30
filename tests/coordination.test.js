import {headers} from './session.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../server/rooms.js'
import {auth} from '../server/auth.js'
import {handler} from '../server/handler.js'
import {points,project} from '../app/map/places.js'
import {start} from './helpers.js'
test('a shift leads to immediate duty, private advice lifecycle and officer release',async()=>{
 const db=rooms(),users=auth(),handle=handler(db,users)
 const staff=role=>users.login({name:role,secret:users.issue(role,role,'intake')})
 const desk=staff('desk'),officer=staff('officer'),a=users.external('a',users.invite()),b=users.external('b',users.invite())
 async function act(user,room,cmd,expected=200){
  const req={url:'/api/'+room,method:cmd?'POST':'GET',headers:headers(user),
   async *[Symbol.asyncIterator](){yield JSON.stringify({...cmd,role:user.role})}}
  const res={setHeader(){},end(raw){this.body=raw?JSON.parse(raw):null}}
  await handle(req,res)
  assert.equal(res.statusCode,expected)
  return res.body
 }
 await act(officer,'intake',{action:'shift',enabled:true})
 assert.equal((await act(a,a.room,start)).trip.phase,'assigned')
 assert.equal((await act(b,b.room,start)).trip.phase,'received')
 assert.equal((await act(officer,'intake')).queue.length,1)
 const cmd={id:1,action:'publish',version:1}
 await act(a,a.room,cmd,403)
 await act(desk,a.room,cmd)
 const notices=(await act(b,b.room)).advisories
 assert.equal(notices.length,1)
 assert.deepEqual(Object.keys(notices[0]).sort(),['expires','region','stop'])
 await act(desk,a.room,{...cmd,action:'withdraw',version:2})
 assert.equal(db.advisories().length,0)
 await act(desk,a.room,{...cmd,version:3})
 await act(a,a.room,{action:'cancel',version:4,id:1})
 assert.equal(db.advisories().length,0)
 assert.equal((await act(officer,b.room)).trip.lead,'officer')
 assert.equal(db.recent(b.room)[0].actor,'auto-dispatch')
 db.close();users.close()
})
test('geographic fixtures and projections',()=>{
 assert.deepEqual(project(0,0,0),[128,128])
 for(const region of ['blr','ncr'])for(const from of [0,1])for(const to of [0,1]){
  const p=points({region,from,to})
  assert.equal(p.length,5)
  assert.ok(p.every(([,lat,lon])=>lat>10&&lat<30&&lon>75&&lon<80))
 }
})
