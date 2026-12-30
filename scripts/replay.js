import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {rooms} from '../server/rooms.js'
import {automatic,roleFor} from '../app/core/actions.js'
import {validState} from '../app/core/storage.js'

// Serial database exercise only. Each synthetic room has its own roster.
const count=Number(process.argv[2]??500)
if(!Number.isSafeInteger(count)||count<1||count>5000)throw Error('Use 1 to 5000 rooms.')
const dir=mkdtempSync(join(tmpdir(),'practice-workload-'))
const db=rooms(join(dir,'workload.sqlite'))
try {
 const ids=Array.from({length:count},(_,i)=>'demo-'+i)
 const samples=[]
 const start=performance.now()
 for(let round=0;round<17;round++){
  for(const [i,id] of ids.entries()){
   const s=db.read(id)
   const cmd={version:s.version,id:s.trip?.id,action:round?automatic(s):'start',
    role:round?roleFor(s.trip.phase):'passenger',
    route:{region:i%2?'blr':'ncr',type:i%4<2?'car':'ambulance',from:i%2,to:i%3?1:0}}
   const before=performance.now()
   const result=db.post(id,cmd)
   samples.push(performance.now()-before)
   assert.ok(result.changed&&validState(result.state))
   assert.equal(result.state.version,round+1)
   if(round===1)assert.equal(db.post(id,cmd).changed,false)
  }
 }
 for(const id of ids)assert.equal(db.read(id).history[0].phase,'complete')
 const elapsed=performance.now()-start
 samples.sort((a,b)=>a-b)
 const p=q=>+samples[Math.ceil(q*samples.length)-1].toFixed(3)
 console.log(JSON.stringify({node:process.version,mode:'serial file-backed SQLite, same process',
  completed:count,accepted:samples.length,rejectedRetries:count,elapsedMs:+elapsed.toFixed(1),
  acceptedPostMs:{p50:p(.5),p95:p(.95),p99:p(.99)}},null,2))
}finally{db.close();rmSync(dir,{recursive:true,force:true})}
