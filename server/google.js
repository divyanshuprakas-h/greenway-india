import {randomBytes} from 'node:crypto'
import {createRemoteJWKSet,jwtVerify} from 'jose'
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
export function google(clientId=process.env.GOOGLE_CLIENT_ID,verify=jwtVerify){
 const challenges=new Map()
 function options(){
  if(!clientId)return {enabled:false}
  for(const [key,end] of challenges)if(end<Date.now())challenges.delete(key)
  if(challenges.size>=256)return {enabled:false}
  const nonce=randomBytes(24).toString('hex')
  challenges.set(nonce,Date.now()+300000)
  return {enabled:true,clientId,nonce}
 }
 async function identify({credential,nonce}){
  const expires=challenges.get(nonce)
  challenges.delete(nonce)
  if(!clientId||!expires||expires<Date.now())return null
  const {payload}=await verify(credential,keys,{audience:clientId,algorithms:['RS256'],
   issuer:['https://accounts.google.com','accounts.google.com'],requiredClaims:['exp','iat','sub']})
  return payload.nonce===nonce&&typeof payload.sub==='string'&&payload.sub.length?payload.sub:null
 }
 return {options,identify}
}
