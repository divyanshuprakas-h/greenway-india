import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
const random=()=>randomBytes(12).toString('hex')
const hash=(password,salt)=>derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
export function civilian(db,issue,session,valid,consume){
 db.exec('CREATE TABLE IF NOT EXISTS passwords(account_key TEXT PRIMARY KEY,salt TEXT,verifier BLOB)')
 function create(name,insert,invitation){
  const room='public-'+random()
  db.exec('BEGIN IMMEDIATE')
  try{
   if(invitation!==undefined)consume(invitation)
   issue(name,'passenger',room)
   const {secret}=db.prepare('SELECT secret FROM accounts WHERE name=?').get(name)
   insert(secret)
   db.exec('COMMIT')
   return session({name,role:'passenger',room},secret)
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 async function register({name,secret,invitation},open=false){
  if(!open&&!valid(invitation))return null
  if(/^(guest|demo|id|desk|officer)-/.test(name))return null
  if(typeof name!=='string'||!/^[a-z0-9-]{3,28}$/.test(name)||typeof secret!=='string'||secret.length<12||secret.length>128)return null
  const salt=random(),verifier=await hash(secret,salt)
  return create(name,key=>db.prepare('INSERT INTO passwords VALUES(?,?,?)').run(key,salt,verifier),open?undefined:invitation)
 }
 async function password({name,secret}){
  if(typeof name!=='string'||typeof secret!=='string'||secret.length>128)return null
  const row=db.prepare('SELECT * FROM accounts JOIN passwords ON secret=account_key WHERE name=?').get(name)
  const check=await hash(secret,row?.salt??random())
  return row&&timingSafeEqual(check,row.verifier)?session({name,room:row.room,role:'passenger'},row.secret):null
 }
 function external(subject,invitation,open=false){
  if(!subject)return null
  const row=db.prepare('SELECT a.* FROM identities i LEFT JOIN accounts a ON a.secret=i.account_key WHERE i.subject=?').get(subject)
  if(row)return row.role==='passenger'?session({name:row.name,room:row.room,role:row.role},row.secret):null
  if(!open&&!valid(invitation))return null
  return create('id-'+random(),key=>db.prepare('INSERT INTO identities VALUES(?,?)').run(subject,key),open?undefined:invitation)
 }
 return {register,password,external}
}
