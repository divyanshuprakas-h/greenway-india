import { DatabaseSync } from 'node:sqlite'
import { initial,step } from '../app/core/dispatch.js'
export function rooms(filename=':memory:') {
 const db=new DatabaseSync(filename)
 db.exec('PRAGMA busy_timeout=2500; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, version INTEGER, snapshot TEXT)')
 db.exec('CREATE TABLE IF NOT EXISTS audit(room TEXT, revision INTEGER, incident INTEGER, actor TEXT, action TEXT, lead TEXT, priority TEXT, at INTEGER, PRIMARY KEY(room,revision))')
 const log=db.prepare('INSERT INTO audit VALUES(?,?,?,?,?,?,?,?)')
 const get=db.prepare('SELECT snapshot FROM rooms WHERE id=?')
 const save=db.prepare('INSERT INTO rooms VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot, version=excluded.version WHERE rooms.version=?')
 const read=id=>JSON.parse(get.get(id)?.snapshot??JSON.stringify(initial()))
 function post(id,cmd,available=[]) {
  db.exec('BEGIN IMMEDIATE')
  try {
   const current=read(id)
   if(cmd.action==='start'&&available.length){
    const busy=db.prepare("SELECT json_extract(snapshot,'$.trip.lead') AS lead FROM rooms WHERE id GLOB 'public-*'").all()
    const lead=available.find(name=>!busy.some(b=>b.lead===name))
    if(lead)cmd={...cmd,lead}
   }
   const inUse=cmd.lead&&id.startsWith('public-')&&db.prepare("SELECT 1 FROM rooms WHERE id GLOB 'public-*' AND id<>? AND json_extract(snapshot,'$.trip.lead')=? LIMIT 1").get(id,cmd.lead)
   const next=inUse?current:step(current,cmd)
   if(next!==current)save.run(id,next.version,JSON.stringify(next),current.version)
   if(next!==current){
    const t=next.trip??next.history[0]
    log.run(id,next.version,t?.id??null,cmd.actor??null,cmd.action,t?.lead??null,t?.priority??null,Date.now())
   }
   db.exec('COMMIT')
   return {changed:next!==current,state:next}
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const recent=room=>db.prepare('SELECT revision,incident,actor,action,lead,priority,at FROM audit WHERE room=? ORDER BY revision DESC LIMIT 12').all(room)
 function queue(user){
  const rows=db.prepare("SELECT id,json_extract(snapshot,'$.trip') AS trip FROM rooms WHERE id GLOB 'public-*' AND json_type(snapshot,'$.trip')='object'").all()
  return rows.flatMap(({id,trip})=>{
   const t=JSON.parse(trip)
   if(user.role==='officer'&&t.lead!==user.name)return []
   return [{id,phase:t.phase,delay:t.delay,priority:t.priority,area:t.route.region,at:t.events[0].at}]
  }).sort((a,b)=>a.at-b.at)
 }
 function advisories(){
  return db.prepare("SELECT json_extract(snapshot,'$.trip.route.region') AS region,json_extract(snapshot,'$.trip.index') AS stop,json_extract(snapshot,'$.trip.notice') AS expires FROM rooms WHERE id GLOB 'public-*' AND json_extract(snapshot,'$.trip.notice')>?").all(Date.now())
 }
 return {read,post,recent,queue,advisories,close:()=>db.close()}
}
