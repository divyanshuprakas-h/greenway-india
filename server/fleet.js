export function fleet(db){
 db.exec('CREATE TABLE IF NOT EXISTS fleet(id INTEGER PRIMARY KEY, room TEXT, organisation TEXT, vehicle TEXT, status TEXT, reviewer TEXT, updated INTEGER)')
 const status=room=>db.prepare('SELECT status FROM fleet WHERE room=? ORDER BY id DESC LIMIT 1').get(room)?.status??'new'
 const pending=()=>db.prepare("SELECT id,organisation,vehicle FROM fleet WHERE status='pending' ORDER BY id").all()
 function apply(user,cmd){
  if(user.role!=='passenger'||!user.room.startsWith('public-')||user.name.startsWith('guest-')||
    !['new','rejected'].includes(status(user.room))||
    ![cmd.organisation,cmd.vehicle].every(x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9 -]{2,39}$/.test(x)))return false
  db.prepare("INSERT INTO fleet(room,organisation,vehicle,status,updated) VALUES(?,?,?,'pending',?)").run(user.room,cmd.organisation,cmd.vehicle,Date.now())
  return true
 }
 function review(user,id,decision){
  if(user.room!=='intake'||user.role!=='desk'||!['approved','rejected'].includes(decision))return false
  return db.prepare("UPDATE fleet SET status=?,reviewer=?,updated=? WHERE id=? AND status='pending'").run(decision,user.name,Date.now(),id).changes===1
 }
 return {status,pending,apply,review}
}
