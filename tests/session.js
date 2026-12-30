import {setSession} from '../server/session.js'
export const host='localhost:4173'
export function headers(user){
 const defaults={host,origin:'http://'+host,'content-type':'application/json'}
 if(!user)return defaults
 let cookie
 const tab=setSession({setHeader(_,value){cookie=value.split(';')[0]}},false,user.token)
 return {...defaults,cookie,'x-greenway-tab':tab}
}
