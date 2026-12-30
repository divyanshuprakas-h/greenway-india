import test from 'node:test'
import assert from 'node:assert/strict'
import {allocate} from '../app/core/allocation.js'
const tasks=[0,1,2].map(id=>({id,zone:'x',eta:4,dispatch:1,clearance:1}))
test('maximum coverage on all 512 three-officer feasibility matrices',()=>{
 function brute(rows,remaining,i=0){
  if(i===3)return 0
  const can=remaining.filter(r=>rows[r].travel[i]<=2)
  return Math.max(brute(rows,remaining,i+1),
    ...can.map(r=>1+brute(rows,remaining.filter(k=>k!==r),i+1)))
 }
 for(let mask=0;mask<512;mask++){
  const people=tasks.map(({id})=>({id:'T-'+id,zone:'x',
   travel:tasks.map(t=>mask&(1<<(id*3+t.id))?2:3)}))
  const a=allocate(tasks,people)
  const ids=a.filter(Boolean).map(x=>x.id)
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(ids.length,brute(people,[0,1,2]))
  a.forEach((x,i)=>{if(x)assert.equal(people.find(o=>o.id===x.id).travel[i],2)})
 }
})
test('wrong zone, unavailable, excluded and invalid estimates are rejected',()=>{
 const a={id:'A',zone:'x',travel:[0,0,0]}
 for(const other of [{zone:'y'},{available:false},{travel:[-1,NaN,Infinity]}])
  assert.deepEqual(allocate(tasks,[a,{...a,id:'B',...other}],['A']),[null,null,null])
})
