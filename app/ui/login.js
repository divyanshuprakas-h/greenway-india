import {mapArt} from '../map/render.js'
import en from '../locales/en.js'

export async function signIn(root,ready,notice=''){
 root.innerHTML=`<div class="entry">
 <section class="entryArt" aria-label="GreenWay India"><svg viewBox="0 0 705 610" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mapArt(en,{region:'blr',from:0,to:0})}</svg>
 <div class="entryCaption"><strong>GreenWay India</strong><span>Emergency traffic coordination</span></div></section>
 <form><div class="brand"><img src="./assets/mark.svg" width="38" alt="">GreenWay</div>
 <span class="badge">Practice only · No real help is sent</span>
 <h1>Sign in</h1><p id="intro">Use the account assigned to your workspace.</p>
 <div class="modes"><button type="button" id="signin">Sign in</button><button type="button" id="register">New civilian</button></div>
 <div id="invite" hidden><label>Invitation code<input name="invitation" autocomplete="off" maxlength="24" placeholder="Code from your coordinator"></label></div>
 <div id="fields"></div><button class="primary" id="submit">Sign in</button>
 <p role="alert"></p>
 <div id="google"></div><button id="sms" class="soft" type="button" hidden>Continue with mobile</button>
 <small id="help">Traffic police and command centre staff need an account and access key from their administrator.</small>
 </form></div>`
 const form=root.querySelector('form'),get=id=>form.querySelector('#'+id)
 const message=form.querySelector('[role=alert]')
 let mode,phone,busy=false,open=false,join=false
 function show(next){
  mode=next
  if(['signin','register'].includes(mode))join=mode==='register'
  message.textContent=''
  for(const m of ['signin','register'])get(m).setAttribute('aria-pressed',String(mode===m))
  form.querySelector('h1').textContent=join?'Create a civilian account':'Welcome back'
  get('intro').textContent=join?(open?'Register to request practice assistance.':'Ask your coordinator for a single-use invitation. Codes expire after 24 hours.'):'Your account opens your assigned workspace.'
  get('invite').hidden=!join||open
  form.elements.invitation.required=join&&!open
  get('fields').innerHTML=mode==='sms'?'<label>Indian mobile number<input name="phone" type="tel" placeholder="+919876543210" required pattern="[+]91[6-9][0-9]{9}"></label><small>Request one verification SMS. Carrier charges may apply.</small>':
    mode==='verify'?'<label>Verification code<input name="code" autocomplete="one-time-code" inputmode="numeric" required></label>':
    `<label>Account name<input name="account" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="32" placeholder="${join?'3–28 lowercase letters, digits or hyphens':'Your account name'}" ${join?'pattern="[a-z0-9\\-]{3,28}"':''}></label>
     <label>${join?'Password':'Password or staff access key'}<input name="secret" type="password" autocomplete="${join?'new':'current'}-password" required maxlength="128" ${join?'minlength="12" placeholder="At least 12 characters"':''}></label>`
  get('submit').textContent=mode==='sms'?'Send verification code':mode==='verify'?'Verify and continue':join?'Create civilian account':'Sign in'
 }
 show('signin')
 message.textContent=notice
 for(const m of ['signin','register','sms'])get(m).onclick=()=>{if(!busy)show(m)}
 async function login(body){
  if(busy||!form.isConnected)return
  if(join&&!open){
   body.invitation=form.elements.invitation.value.trim()
   if(!body.invitation){message.textContent='Enter your invitation code first.';return}
  }
  busy=true
  get('submit').disabled=true
  message.textContent='Please wait…'
  try{
   const r=await fetch('./login',{signal:AbortSignal.timeout(15000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(r.status===202){show('verify');return}
   if(!r.ok)throw Error(r.status)
   const session=await r.json()
   sessionStorage.setItem('gw.tab',session.tab)
   ready(session)
  }catch(err){
   message.textContent=err.message==='429'?'Too many attempts. Try again in a minute.':join?'Could not create your account. Check your details and invitation, or contact your coordinator.':'Could not sign in. Check your details or refresh to retry.'
  }finally{busy=false;get('submit').disabled=false}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const values=new FormData(form)
  if(mode==='sms'){phone=values.get('phone');return login({mode,phone})}
  if(mode==='verify')return login({mode:'sms',phone,code:values.get('code')})
  login({mode,name:values.get('account').trim(),secret:values.get('secret')})
 }
 fetch('/identity').then(r=>r.json()).then(config=>{
  if(!form.isConnected)return
  open=config.open===true
  if(open){get('invite').hidden=true;form.elements.invitation.required=false;if(join)get('intro').textContent='Register to request practice assistance.'}
  get('sms').hidden=!config.sms
  if(!config.enabled)return
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.onload=()=>{
   if(!form.isConnected)return
   const id=window.google.accounts.id
   id.initialize({client_id:config.clientId,nonce:config.nonce,auto_select:false,
    callback:({credential})=>login({credential,nonce:config.nonce})})
   id.renderButton(get('google'),{theme:'outline',size:'large'})
  }
  document.head.append(script)
 }).catch(()=>{message.textContent='Connection unavailable. Refresh to reconnect.'})
}

export async function resume(root,ready){
 sessionStorage.removeItem('gw.session')
 const tab=sessionStorage.getItem('gw.tab')
 if(!tab)return signIn(root,ready)
 try{
  const res=await fetch('/session',{signal:AbortSignal.timeout(8000),cache:'no-store',headers:{'X-GreenWay-Tab':tab}})
  if(res.ok)return ready({...await res.json(),tab})
  if(res.status!==401)throw Error()
  sessionStorage.removeItem('gw.tab')
  return signIn(root,ready,'Session ended. Please sign in again.')
 }catch{root.innerHTML='<p>Unable to verify your session. <a href="/">Retry connection</a></p>'}
}
