import {enrollment} from './enrollment.js'
import {fleet} from './fleet.js'
import {civilian} from './civilian.js'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
const token=()=>randomBytes(32).toString('base64url')
const digest=value=>createHash('sha256').update(value).digest('hex')
export function auth(file=':memory:',now=Date.now){
 const db=new DatabaseSync(file)
 db.exec('CREATE TABLE IF NOT EXISTS accounts(name TEXT PRIMARY KEY, role TEXT, room TEXT, secret TEXT UNIQUE)')
 db.exec("CREATE UNIQUE INDEX IF NOT EXISTS one_passenger ON accounts(room) WHERE role='passenger'")
 db.exec('CREATE TABLE IF NOT EXISTS identities(subject TEXT PRIMARY KEY, account_key TEXT UNIQUE)')
 const {invite,valid,consume}=enrollment(db,now)
 db.exec('CREATE TABLE IF NOT EXISTS retired(name TEXT PRIMARY KEY)')
 const officers=room=>db.prepare("SELECT name FROM accounts WHERE role='officer' AND room=? ORDER BY name").all(room).map(x=>x.name)
 function googleLogin(subject,cmd){
  if(!subject)return null
  const row=db.prepare('SELECT a.* FROM identities i JOIN accounts a ON a.secret=i.account_key WHERE i.subject=?').get(subject)
  if(row)return session({name:row.name,room:row.room,role:row.role},row.secret)
  if(typeof cmd.secret!=='string'||typeof cmd.name!=='string')return null
  const key=digest(cmd.secret)
  const user=db.prepare("SELECT name,room,role FROM accounts WHERE name=? AND secret=? AND role='passenger'").get(cmd.name,key)
  if(!user)return null
  db.prepare('INSERT INTO identities VALUES(?,?)').run(subject,key)
  return session(user,key)
 }
 const sessions=new Map()
 function issue(name,role,room){
  if(!/^[a-z0-9-]{1,32}$/.test(name)||!/^[a-z0-9-]{1,32}$/.test(room)||!['passenger','officer','desk'].includes(role))throw Error('Invalid account')
  if(db.prepare('SELECT 1 FROM retired WHERE name=?').get(name))throw Error('Retired account')
  const secret=token()
  db.prepare('INSERT INTO accounts VALUES(?,?,?,?)').run(name,role,room,digest(secret))
  return secret
 }
 function login({name,secret}){
  if(typeof name!=='string'||typeof secret!=='string')return null
  const key=digest(secret)
  const user=db.prepare('SELECT name,role,room FROM accounts WHERE name=? AND secret=?').get(name,key)
  if(!user)return null
  return session(user,key)
 }
 function session(user,key){
  for(const [id,s] of sessions)if(s.until<=now())sessions.delete(id)
  const id=token()
  sessions.set(id,{...user,key,until:now()+3600000})
  return {...user,token:id}
 }
 function lookup(id){
  const s=sessions.get(id)
  if(s&&s.until>now()&&db.prepare('SELECT 1 FROM accounts WHERE name=? AND secret=? AND room=? AND role=?').get(s.name,s.key,s.room,s.role))return s
  sessions.delete(id)
  return null
 }
 function presence(s,enabled){
  if(typeof enabled==='boolean')s.duty=enabled
  else if(s.duty&&now()>=s.availableUntil)s.duty=false
  if(s.duty)s.availableUntil=now()+45000
 }
 function onDuty(){
  const active=new Set()
  for(const [id,s] of sessions)if(s.duty&&s.availableUntil>now()&&s.room==='intake'&&s.role==='officer'&&lookup(id))active.add(s.name)
  return [...active]
 }
 function revoke(name){
  db.exec('BEGIN IMMEDIATE')
  try{
   const n=db.prepare('DELETE FROM accounts WHERE name=?').run(name).changes
   if(n)db.prepare('INSERT OR IGNORE INTO retired VALUES(?)').run(name)
   db.exec('COMMIT')
   return n
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const known=subject=>!!db.prepare("SELECT 1 FROM identities i JOIN accounts a ON a.secret=i.account_key WHERE i.subject=? AND a.role='passenger'").get(subject)
 return {invite,known,valid,presence,onDuty,fleet:fleet(db),...civilian(db,issue,session,valid,consume),issue,login,googleLogin,officers,lookup,logout:id=>sessions.delete(id),revoke,close:()=>db.close()}
}
