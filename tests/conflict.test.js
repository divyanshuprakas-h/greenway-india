import test from 'node:test'
import assert from 'node:assert/strict'
import {drill,decide} from '../app/core/conflict.js'

test('both desk choices protect the original officer when priority changes',()=>{
 for(const region of ['blr','ncr'])for(const duty of ['A','B']){
  const s=drill(region)
  const first=duty==='A'?0:1
  const reserve=decide(s,duty)
  assert.equal(reserve.units[first].id,'T-12')
  assert.equal(reserve.critical,1-first)
  assert.equal(reserve.units[1-first],null)
  assert.equal(decide(reserve,'A'),reserve)
  assert.equal(decide(reserve,'B'),reserve)
  const done=decide(reserve,'relief')
  assert.equal(done.units[first],reserve.units[first])
  assert.equal(done.units[1-first].id,'T-24')
  assert.ok(done.units.every(u=>u.margin>=0))
  assert.equal(done.events.length,2)
  assert.equal(decide(done,'relief'),done)
  assert.deepEqual(s.units,[null,null])
 }
})
test('desk drill rejects early relief and unavailable regions',()=>{
 const s=drill('blr')
 assert.equal(decide(s,'relief'),s)
 assert.equal(decide(s,'x'),s)
 assert.equal(drill('rural'),null)
})
