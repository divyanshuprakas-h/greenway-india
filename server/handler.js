import {coverWaiting} from './waiting.js'
import {intakeStaff,mayRead,mayWrite} from './access.js'
import {readSession,setSession,profile} from './session.js'
import {signIn} from './signin.js'
import { readFileSync } from 'node:fs'


const mime={'/':'text/html','/manifest.webmanifest':'application/manifest+json',
 '/sw.js':'text/javascript','/assets/192.png':'image/png','/assets/512.png':'image/png'}
const files=new Map(Object.keys(mime).map(k=>[k,readFileSync('dist'+(k==='/'?'/index.html':k))]))

import {mobile} from './mobile.js'
import {google} from './google.js'
import {createHash} from 'node:crypto'
const js=files.get('/').toString().match(/<script>([\s\S]+?)<\/script>/)[1]
const hash=createHash('sha256').update(js).digest('base64')
export function handler(data,users,provider=google(),sms=mobile(),{origin,open=false}={}){
 const tls=!!origin
 if(tls&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('Set PUBLIC_ORIGIN to the exact HTTPS origin without a trailing slash')
 const login=signIn(users,provider,sms,{tls,open})
 return async(req,res)=>{
 const finish=(code,msg='')=>{res.statusCode=code;res.end(msg)}
 const host=req.headers.host
 if(tls?(host!==new URL(origin).host||req.headers['x-forwarded-proto']!=='https'):!['127.0.0.1:4173','localhost:4173'].includes(host))return finish(403)
 if((req.method==='POST'||req.headers.origin)&&req.headers.origin!==(origin||'http://'+host))return finish(403)
 if(tls)res.setHeader('Strict-Transport-Security','max-age=31536000')
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(self)')
 res.setHeader('Content-Type','application/json')
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Content-Security-Policy',`default-src 'self'; script-src 'self' 'sha256-${hash}' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: https://tile.openstreetmap.org https://*.googleusercontent.com; connect-src 'self' https://router.project-osrm.org https://accounts.google.com; frame-src https://accounts.google.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'`)
 if(path==='/identity'&&req.method==='GET')return finish(200,JSON.stringify({...provider.options(),sms:sms.enabled,open}))
 if(files.has(path)&&req.method==='GET'){
  res.setHeader('Content-Type',mime[path]+'; charset=utf-8')
  return finish(200,files.get(path))
 }
 const room=path.match(/^\/api\/([a-z0-9-]{1,32})$/)?.[1]
 const {id,key}=readSession(req,tls)
 if(path==='/logout'&&req.method==='POST'){
  users.logout(id)
  if(key)setSession(res,tls,null,key)
  return finish(204)
 }
 const user=users.lookup(id)
 if(path==='/session'&&req.method==='GET')return user?finish(200,JSON.stringify(profile(user))):finish(401)
 if(!room&&path!=='/login')return finish(404)
 if(room&&!user)return finish(401)
 const intake=user&&intakeStaff(user)
 if(room&&!mayRead(user,room,data))return finish(403)
 function project(state){
  state={...state,advisories:data.advisories()}
  if(intake&&user.role==='officer'){users.presence(user);state.duty=!!user.duty}
  if(intake&&user.role==='desk')state={...state,applications:users.fleet.pending(),roster:users.onDuty()}
  if(user.role==='passenger'&&room.startsWith('public-'))state={...state,fleet:users.fleet.status(room)}
  if(intake)state={...state,queue:data.queue(user)}
  if(user.role==='desk')return {...state,audit:data.recent(room),officers:users.officers?.(user.room)??[]}
  if(user.role==='officer')return {...state,trip:state.trip?.lead===user.name?state.trip:null,
   history:state.history.filter(t=>t.lead===user.name)}
  const hide=t=>({...t,lead:null,review:false,priority:null,excluded:[],units:t.units.map(u=>u?{id:'T-0',margin:null}:null),
    events:t.events.map(e=>({...e,unit:null}))})
  return {...state,trip:state.trip?hide(state.trip):null,history:state.history.map(hide)}
 }
 if(room&&req.method==='GET')return finish(200,JSON.stringify(project(data.read(room))))
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return finish(405)
 try{
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>(path==='/login'?8192:2048))return finish(413)}
  const cmd=JSON.parse(raw)
  if(!cmd||typeof cmd!=='object'||Array.isArray(cmd))return finish(400)
  if(path==='/login')return await login(req,res,cmd,finish)
  if(users.lookup(id)!==user)return finish(401)
  if(!mayWrite(user,room,cmd,data))return finish(403)
  if(cmd.action==='shift'){
   users.presence(user,cmd.enabled===true)
   if(user.duty)coverWaiting(data,users)
   return finish(200,JSON.stringify(project(data.read(room))))
  }
  if(cmd.action==='apply'||cmd.action==='reviewFleet'){
   const ok=cmd.action==='apply'?users.fleet.apply(user,cmd):users.fleet.review(user,cmd.request,cmd.decision)
   return finish(ok?200:409,JSON.stringify(project(data.read(room))))
  }
  if(cmd.action==='start'&&room.startsWith('public-')&&cmd.route?.type==='ambulance'&&users.fleet.status(room)!=='approved')return finish(403)
  if(user.role==='desk'&&['assign','changeLead'].includes(cmd.action)){
   const roster=users.officers(user.room)
   cmd.lead=cmd.lead||roster[0]
   if(!roster.includes(cmd.lead))return finish(422)
  }else delete cmd.lead
  if(intake&&cmd.lead&&data.queue(user).some(x=>x.id!==room&&data.read(x.id).trip?.lead===cmd.lead))return finish(409,JSON.stringify(project(data.read(room))))
  const available=cmd.action==='start'&&room.startsWith('public-')?users.onDuty():[]
  const result=data.post(room,{...cmd,role:user.role,actor:user.name},available)
  if(result.changed&&room.startsWith('public-')&&['submit','cancel','changeLead'].includes(cmd.action))coverWaiting(data,users)
  finish(result.changed?200:409,JSON.stringify(project(result.state)))
 }catch{finish(400)}
 }
}
