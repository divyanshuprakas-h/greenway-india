import {createHmac} from 'node:crypto'
export function mobile(env=process.env,request=fetch){
 const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:key,TWILIO_VERIFY_SID:service,PHONE_HASH_KEY:salt}=env
 const enabled=!!(sid&&key&&service&&salt?.length>=32)
 const sent=new Map()
 async function verify(phone,code,allowed=()=>true){
  if(!enabled||typeof phone!=='string'||!/^\+91[6-9]\d{9}$/.test(phone))return null
  const id='phone:'+createHmac('sha256',salt).update(phone).digest('hex')
  const send=code===undefined
  if(send){
   if(!allowed(id))return true
   if(sent.get(id)>Date.now())return null
   for(const [key,expiry] of sent)if(expiry<=Date.now())sent.delete(key)
   sent.set(id,Date.now()+60000)
  }else if(typeof code!=='string'||!/^\d{4,10}$/.test(code))return null
  const endpoint=send?'Verifications':'VerificationCheck'
  const result=await request('https://verify.twilio.com/v2/Services/'+encodeURIComponent(service)+'/'+endpoint,{
   method:'POST',headers:{authorization:'Basic '+Buffer.from(sid+':'+key).toString('base64')},
   body:new URLSearchParams({To:phone,...(send?{Channel:'sms'}:{Code:code})}),signal:AbortSignal.timeout(8000)})
  if(!result.ok)return null
  const body=await result.json()
  return send?body.status==='pending':body.status==='approved'&&body.to===phone?id:null
 }
 return {enabled,verify}
}
