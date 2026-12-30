import {setSession,profile} from './session.js'
import {isIP} from 'node:net'
export function signIn(users,provider,sms,{tls,open}){
 const attempts=new Map()
 let reset=0,active=0
 return async(req,res,cmd,finish)=>{
  if(Date.now()>reset){attempts.clear();reset=Date.now()+60000}
  const ip=tls?req.headers['x-real-ip']:req.socket?.remoteAddress||'local'
  if(tls&&!isIP(ip))return finish(403)
  const keys=['ip:'+ip]
  if(typeof cmd.name==='string')keys.push('user:'+cmd.name)
  if(typeof cmd.phone==='string')keys.push('mobile:'+cmd.phone)
  if(active>=6||attempts.size>10000||keys.some((k,i)=>(attempts.get(k)||0)>=(i?8:30))){
   res.setHeader('Retry-After','60')
   return finish(429)
  }
  for(const k of keys)attempts.set(k,(attempts.get(k)||0)+1)
  active++
  try{
   let login
   if(cmd.mode==='register')login=await users.register(cmd,open)
   else if(cmd.mode==='sms'){
    if(!sms.enabled)return finish(403)
    const result=await sms.verify(cmd.phone,cmd.code,id=>open||users.valid(cmd.invitation)||users.known(id))
    if(cmd.code===undefined)return result?finish(202,'{}'):finish(400)
    login=users.external(result,cmd.invitation,open)
   }else if(cmd.credential)login=users.external(await provider.identify(cmd),cmd.invitation,open)
   else if(cmd.mode===undefined||cmd.mode==='signin')login=users.login(cmd)||await users.password(cmd)
   else return finish(403)
   const user=login&&users.lookup(login.token)
   if(!user)return finish(401)
   const tab=setSession(res,tls,login.token)
   return finish(200,JSON.stringify({...profile(user),tab}))
  }catch{return finish(401)}
  finally{active--}
 }
}
