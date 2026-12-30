import {initial,step} from './dispatch.js'
import {validRoute} from './scene.js'
import {actions,choices} from './actions.js'
const key='greenway.practice.v1'
export function readPreference(k){
  try{return localStorage.getItem(k)}catch{return null}
}
export function savePreference(k,v){
  try{localStorage.setItem(k,v);return true}catch{return false}
}
const eventTypes=new Set(['stuck','moving','seen','start','cancel','changeLead','publish','withdraw',...Object.keys(actions).flatMap(choices)])
const unitId=id=>typeof id==='string'&&/^[TR]-\d+$/.test(id)
const closed=t=>['complete','cancelled'].includes(t?.phase)
// Reject incomplete or malformed stored snapshots before rendering.
export function validState(s) {
  if(!s||!Number.isSafeInteger(s.version)||!Number.isSafeInteger(s.next)||!Array.isArray(s.history))return false
  if(s.history.length>20||!s.history.every(closed)||
    (s.trip!==null&&(!s.trip||closed(s.trip))))return false
  const trips=s.trip?[s.trip,...s.history]:s.history
  return trips.every(t=>t&&[undefined,'pending','seen'].includes(t.delay)&&Number.isSafeInteger(t.id)&&validRoute(t.route)&&
    [0,1,2].includes(t.index)&&[0,1,2,3].includes(t.passed)&&
    (t.lead==null||typeof t.lead==='string'&&/^[a-z0-9-]{1,32}$/.test(t.lead))&&
    typeof t.phase==='string'&&typeof t.review==='boolean'&&
    [null,'medium','high','critical'].includes(t.priority)&&
    Array.isArray(t.excluded)&&t.excluded.every(unitId)&&
    (Object.hasOwn(actions,t.phase)||['complete','cancelled'].includes(t.phase))&&
    typeof t.owner==='string'&&/^[A-Z]{2}-\d+$/.test(t.owner)&&Array.isArray(t.units)&&
    t.units.length===3&&(t.units[t.index]||['uncovered','handover','cancelled'].includes(t.phase))&&
    t.units.every(u=>u===null||unitId(u?.id)&&(u.margin===null||Number.isFinite(u.margin)))&&
    Array.isArray(t.events)&&t.events.length>0&&t.events.length<=101&&t.events.at(-1)?.phase===t.phase&&
    t.events.every(e=>Number.isFinite(e?.at)&&Math.abs(e.at)<8.64e15&&
      (e.unit===null||typeof e.unit==='string'&&/^[TR]-\d+$/.test(e.unit))&&
      eventTypes.has(e.action)&&typeof e.phase==='string'&&(closed(e)||Object.hasOwn(actions,e.phase))&&[0,1,2].includes(e.index)))
}
export function localStore() {
  let state=initial()
  try{
    const raw=JSON.parse(readPreference(key))
    if(validState(raw))state=raw
  }catch{} // Inaccessible storage still allows an in-memory practice run.
  return {
    read:async()=>state,
    send:async cmd=>{
      const updated=step(state,cmd)
      const changed=updated!==state
      state=updated
      return {state,changed,saved:savePreference(key,JSON.stringify(state))}
    }
  }
}
export function roomStore(room,tab,logout) {
  async function request(cmd) {
    const response=await fetch('./api/'+room, {cache:'no-store',signal:AbortSignal.timeout(8000),headers:{'X-GreenWay-Tab':tab,'Content-Type':'application/json'},...(cmd?
      {method:'POST',body:JSON.stringify(cmd)}:{})})
    if(response.status===401){await logout();throw Error()}
    if(response.status===403)throw Error('forbidden')
    if(!response.ok&&response.status!==409)throw Error('Practice room unavailable')
    const state=await response.json()
    if(!validState(state))throw Error('Invalid snapshot')
    return {state,changed:response.ok,saved:true}
  }
  return {read:async()=> (await request()).state,send:request}
}
