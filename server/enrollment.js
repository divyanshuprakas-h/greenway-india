import {randomBytes,createHash} from 'node:crypto'
const digest=code=>createHash('sha256').update(code).digest('hex')
export function enrollment(db,now){
 db.exec('CREATE TABLE IF NOT EXISTS invitations(hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)')
 const invite=()=>{
  const code=randomBytes(18).toString('base64url')
  db.prepare('DELETE FROM invitations WHERE expires<=?').run(now())
  db.prepare('INSERT INTO invitations VALUES (?,?)').run(digest(code),now()+86400000)
  return code
 }
 function valid(code){
  return typeof code==='string'&&code.length===24&&!!db.prepare('SELECT 1 FROM invitations WHERE hash=? AND expires>?').get(digest(code),now())
 }
 // Called inside the same write transaction as account creation.
 function consume(code){
  if(!valid(code)||db.prepare('DELETE FROM invitations WHERE hash=?').run(digest(code)).changes!==1)throw Error('Invitation unavailable')
 }
 return {invite,valid,consume}
}
