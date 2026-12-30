import {randomBytes} from 'node:crypto'

// A tab stores only the cookie selector. The credential stays in an HttpOnly cookie.
const cookieName=(key,tls)=>(tls?'__Host-':'')+'gw_'+key
export function readSession(req,tls){
 const key=req.headers['x-greenway-tab']
 if(!/^[a-f0-9]{24}$/.test(key??''))return {}
 const name=cookieName(key,tls)+'='
 const value=req.headers.cookie?.split(/; */).find(c=>c.startsWith(name))?.slice(name.length)
 return {key,id:/^[a-zA-Z0-9_-]{43}$/.test(value??'')?value:null}
}
export function setSession(res,tls,token,key=randomBytes(12).toString('hex')){
 res.setHeader('Set-Cookie',cookieName(key,tls)+'='+(token||'')+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(token?3600:0)+(tls?'; Secure':''))
 return key
}
export const profile=({name,role,room,until})=>({name,role,room,until})
