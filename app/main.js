import {nextDuty} from './core/inbox.js'
import {setupHelp} from './ui/help.js'
import {mount} from './map/geo.js'
import {locales,preferred} from './locales/index.js'
import {localStore,roomStore,readPreference,savePreference} from './core/storage.js'
import {automatic,roleFor} from './core/actions.js'
import {drill,decide} from './core/conflict.js'
import {directions} from './ui/operations.js'
import {resume} from './ui/login.js'
import {initial} from './core/dispatch.js'
import {fit,adjust,redraw,drag} from './map/navigation.js'
import {render} from './ui/render.js'

const root=document.getElementById('root')
const lang=readPreference('language')
const u={lang:Object.hasOwn(locales,lang)?lang:preferred(navigator.languages),role:'passenger',
 tab:'trip',route:{region:'blr',type:'car',from:0,to:0},traffic:true,full:false,play:false,review:false}
const hosted=!(typeof __OFFLINE__!=='undefined'&&__OFFLINE__&&location.protocol==='file:')
let setHelp,redrawLanguage
if(!hosted)start(null)
else{
 setHelp=setupHelp(u.lang,code=>{u.lang=code;savePreference('language',code);redrawLanguage?.()})
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
 resume(root,start)
}
function start(session){
const shared=!!session
if(shared){
 root.innerHTML=''
 u.role=session.role;u.name=session.name
}
let poll,ended=false
async function logout(){
 if(ended)return
 ended=true
 sessionStorage.removeItem('gw.tab')
 root.innerHTML=''
 clearInterval(poll)
 clearTimeout(timer)
 try{
  await fetch('./logout',{method:'POST',headers:{'X-GreenWay-Tab':session.tab},signal:AbortSignal.timeout(4000)})
 }finally{location.replace('/')}
}
u.shared=!!shared
u.priority="medium"
let selected=session?.room
let store=shared?roomStore(session.room,session.tab,logout):localStore()
const view=fit()
let timer, busy=false, state=initial()
function drawMap(){
 if(shared&&!u.drill){
  const trip=u.tab==='trip'?state.trip:state.history.find(t=>t.id===u.detail)
  mount(view,trip?.route??state.trip?.route??u.route,trip,state.advisories)
 }else{drag(view);redraw(view)}
}
function paint(reset=false) {
 if(ended)return
 if(state.trip||u.role!=='desk'||u.tab!=='trip')u.drill=null
 clearTimeout(timer)
 const old=document.getElementById('sheet')?.scrollTop??0
 const focus=document.activeElement?.dataset
 document.documentElement.lang=u.lang
 u.selected=selected
 u.officers=state.officers
 const dest=(!reset&&u.lastPoint===state.trip?.index&&u.lastRoom===selected)&&root.querySelector?.('.navigation input')?.value
 u.lastPoint=state.trip?.index;u.lastRoom=selected
 root.innerHTML=render(locales[u.lang],state,u)
 const mapField=root.querySelector?.('.navigation input')
 if(dest&&mapField){mapField.value=dest;mapField.parentElement.open=true}
 drawMap()
 const sheet=document.getElementById('sheet')
 if(reset)sheet.focus({preventScroll:true})
 else {
   sheet.scrollTop=old
   if(focus?.act||focus?.pick) {
    const attr=focus.act?'act':'pick'
    const match=[...root.querySelectorAll('[data-'+attr+']')].find(n=>n.dataset[attr]===focus[attr])
    match?.focus({preventScroll:true})
   }
 }
 if(u.play && automatic(state)&&!u.confirm&&!document.hidden)timer=setTimeout(()=>send(automatic(state),true),3200)
}
async function send(action,auto=false,extra={}) {
 if(busy||ended||!action)return
 busy=true
 clearTimeout(timer)
 try{
  const cmd={...extra,action,role:auto?roleFor(state.trip.phase):u.role,version:state.version,
    id:state.trip?.id,lead:[u.lead,state.trip?.lead].find(n=>state.officers?.includes(n))||state.officers?.[0],priority:u.priority,route:u.route,review:u.review}
  const result=await store.send(cmd)
  state=result.state;u.lead=null;u.priority=state.trip?.priority??"medium"
  u.message=!result.changed?'versionError':!result.saved?'offline':null
  u.confirm=null
  if(action==='start'&&result.changed){u.priority='medium';u.play=!shared;u.review=false;Object.assign(view,fit())}
  if(!automatic(state)||!result.changed)u.play=false
  if(!state.trip&&['cancel','submit'].includes(action)&&result.changed){
    u.tab='history';u.detail=state.history[0].id;if(!shared)u.role='passenger';u.full=false
  }
 }catch(error){
  if(error.message==='forbidden'&&selected!==session?.room){returnToQueue()}
  else{u.message='serviceLost';u.play=false}
 }
 finally{busy=false;paint(!auto)}
}
root.onchange=e=>{
 const key=e.target.dataset.pick,value=e.target.value
 if(key==='lead')u.lead=value
 if(key==='priority')u.priority=value
 if(key==='review'){u.review=e.target.checked;return}
 if(key==='lang'){u.lang=value;savePreference('language',value);setHelp?.(value)}
 if(!shared&&key==='role'){u.role=value;u.play=false;u.confirm=null;u.full=false;u.tab='trip'}
 if(['from','to','region'].includes(key)){
   u.route[key]=key==='region'?value:Number(value)
   Object.assign(view,fit())
 }
 paint()
}
root.onclick=e=>{
 const action=e.target.closest('button')?.dataset.act
 if(!action||busy)return
 const [key,arg]=action.split('-')
 if(key==='duty')return send('shift',false,{enabled:!state.duty})
 if(['in','out','center'].includes(key)){
  if(shared&&!u.drill){
   if(key==='center')view.key=null
   else{
    const scale=key==='in'?2:0.5
    if((view.level>4&&scale===2)||(view.level< -6&&scale===0.5))return
   view.level+=key==='in'?1:-1
    view.dx*=scale;view.dy*=scale
   }
   drawMap()
  }else{adjust(view,key);redraw(view)}
  return
 }
 if(key==='apply')return send('apply',false,{organisation:root.querySelector('#organisation').value.trim(),vehicle:root.querySelector('#vehicle').value.trim()})
 if(['approved','rejected'].includes(key))return send('reviewFleet',false,{request:Number(arg),decision:key})
 if(key==='case'&&state.queue?.[Number(arg)]){
  selected=state.queue[Number(arg)].id
  store=roomStore(selected,session.tab,logout)
  u.tab='trip';u.detail=null;u.drill=null;u.confirm=null;u.review=false
  state=initial();root.innerHTML=''
  refresh();return
 }
 if(key==='maps'){
  const input=root.querySelector('.navigation input')
  const url=directions(arg,input.value)
  if(url)window.open(url,'_blank','noopener,noreferrer')
  else input.focus()
  return
 }
 if(shared&&key==='logout')return logout()
 if(shared&&['role','next','play','wipe'].includes(key))return
 if(key==='drill'&&u.role==='desk'&&!state.trip){
  u.drill=arg==='exit'?null:arg==='reset'?drill(u.route.region):decide(u.drill,arg)
  Object.assign(view,fit())
  return paint(true)
 }
 if(key==='start')return send('start')
 if(key==='play')u.play=!u.play
 if(key==='next'){u.play=false;return send(automatic(state),true)}
 if(key==='do')return send(arg)
 if(key==='type')u.route.type=arg
 if(key==='traffic')u.traffic=!u.traffic
 if(key==='expand'){u.full=!u.full;Object.assign(view,fit())}
 if(key==='role'){u.role=arg;u.play=false}
 if(key==='region')u.route.region=arg
 if(key==='detail')u.detail=Number(arg)
 if(['trip','history'].includes(key)){u.tab=key;u.detail=null;u.full=false;u.play=false;u.confirm=null}
 if(['stop','wipe'].includes(key)){u.confirm=key;u.play=false}
 if(key==='dismiss')u.confirm=null
 if(key==='confirm')return send(u.confirm==='stop'?'cancel':'clearHistory')
 paint(['history','trip','detail','role','stop','wipe'].includes(key))
}
function returnToQueue(){
 selected=session.room
 store=roomStore(selected,session.tab,logout)
 state=initial()
 u.tab='trip';u.detail=null;u.confirm=null;u.full=false
 paint()
}
let reading
async function refresh(){
 if(busy||ended||reading===store)return
 reading=store
 const source=store,expected=state.version
 try{
   const s=await store.read()
   if(busy||ended||source!==store||expected!==state.version)return
   const duty=shared&&nextDuty(u.role,selected,s)
   if(duty){
    selected=duty
    store=roomStore(selected,session.tab,logout)
    u.tab='trip';u.detail=null;u.full=false;u.confirm=null;u.review=false
    state=initial();root.innerHTML='';refresh();return
   }
   if(JSON.stringify([s.advisories,s.roster,s.duty])!==JSON.stringify([state.advisories,state.roster,state.duty])||s.fleet!==state.fleet||JSON.stringify(s.applications)!==JSON.stringify(state.applications)||JSON.stringify(s.queue)!==JSON.stringify(state.queue)||s.version!==expected||JSON.stringify(s.officers)!==JSON.stringify(state.officers)||!root.childElementCount||u.message==='serviceLost'){
    state=s;u.play=false;u.lead=null;u.priority=s.trip?.priority??'medium';u.confirm=null;u.review=false;u.message=null;paint()
   }
 }catch(error){
  if(source!==store||ended||busy||expected!==state.version)return
  if(error.message==='forbidden'&&selected!==session?.room)return returnToQueue()
  if(u.message!=='serviceLost'){u.message='serviceLost';u.play=false;paint()}
 }finally{if(reading===source)reading=null}
}
window.addEventListener('resize',()=>{if(root.childElementCount)drawMap()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);u.play=false}else paint()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){u.full=false;u.confirm=null;paint()}})
refresh()
if(shared){
 poll=setInterval(refresh,2000)
 window.addEventListener('online',refresh)
 window.addEventListener('offline',()=>{u.message='serviceLost';paint()})
 setTimeout(logout,Math.max(0,session.until-Date.now()))
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
redrawLanguage=()=>paint()
}
