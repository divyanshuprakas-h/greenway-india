import { scenario, roster, validRoute } from './scene.js'
import { allocate } from './allocation.js'
import { choices, roleFor, limited } from './actions.js'

export function initial() { return {version:0, next:1, trip:null, history:[]} }
function openTrip(r,id) {
  const route = {region:r.region,from:r.from,to:r.to,type:r.type}
  return {id,route,phase:'received',index:0,owner:scenario(route)[0].zone,
    units:allocate(scenario(route),roster(route)),priority:null,excluded:[],events:[],passed:0,review:false}
}
function replaceUnit(trip) {
  const {index,units,route,excluded} = trip
  const reserved = units.filter(Boolean).map(unit=>unit.id)
  const [alternative] = allocate([scenario(route)[index]],roster(route),[...excluded,...reserved])
  units[index] = alternative
  trip.phase = alternative ? 'assigned':'uncovered'
}
function change(t,action) {
  const tasks=scenario(t.route)
  switch(action) {
    case 'assign':
      t.phase=t.units[0]?'assigned':'uncovered'
      break
    case 'depart': t.phase='enroute'; break
    case 'arrive': t.phase='onsite'; break
    case 'clear': t.phase='ready'; break
    case 'block': t.phase='blocked'; break
    case 'resolve': t.phase='onsite'; break
    case 'timeout':
    case 'obstacle':
      t.excluded.push(t.units[t.index].id)
      replaceUnit(t)
      break
    case 'backup':
      // A dispatcher explicitly adds a relief unit in this simulation.
      t.units[t.index]={id:'R-'+(t.events.length+1),margin:null}
      t.phase='assigned'
      break
    case 'pass':
      t.passed++
      if (t.passed===tasks.length) t.phase='gate'
      else {
        t.index++
        t.phase=tasks[t.index].zone!==t.owner ? 'handover' :
          (t.units[t.index]?'assigned':'uncovered')
      }
      break
    case 'accept':
      t.owner=tasks[t.index].zone
      t.phase=t.units[t.index]?'assigned':'uncovered'
      break
    case 'finish': t.phase='report'; break
    case 'submit': t.phase='complete'; break
    case 'cancel': t.phase='cancelled'; break
  }
}
export function step(s,cmd,now=Date.now()) {
  if (cmd?.version!==s.version || !Number.isFinite(now)) return s
  const {action,role,route}=cmd
  const active=s.trip
  if (action==='start') {
    if (active || role!=='passenger'||!validRoute(route)) return s
  } else if(['stuck','moving','seen'].includes(action)){
    if(!active||active.id!==cmd.id||active.passed===3||limited(active)||action==='stuck'&&active.events.length>=75)return s
    if(action==='seen'){
      if(!['desk','officer'].includes(role)||active.delay!=='pending')return s
    }else{
      if(role!=='passenger')return s
      if(action==='stuck'&&active.delay||action==='moving'&&!active.delay)return s
    }
  } else if(['publish','withdraw'].includes(action)){
    if(role!=='desk'||!active?.lead||active.id!==cmd.id||active.passed===3||limited(active))return s
  } else if(action==='changeLead'){
    if(role!=='desk'||!active||active.id!==cmd.id||!active.priority||limited(active)||
       !/^[a-z0-9-]{1,32}$/.test(cmd.lead??'')||!['medium','high','critical'].includes(cmd.priority))return s
  } else if (action==='clearHistory' && !active && role==='passenger') {
    return {...s,version:s.version+1,history:[]}
  } else if (!active || cmd.id!==active.id || limited(active) && action!=='cancel') return s
  else if (action==='cancel') {
    if (active.phase==='report'||!['desk','passenger','officer'].includes(role)) return s
  } else if (roleFor(active.phase)!==role || !choices(active.phase).includes(action)) return s
  if(action==='assign' && !['medium','high','critical'].includes(cmd.priority??'medium'))return s
  const t=active?structuredClone(active):openTrip(route,s.next)
  if(action==='start'&&cmd.lead){
    t.lead=cmd.lead;t.priority='medium';t.phase='assigned'
  }
  if(action==='stuck')t.delay='pending'
  if(action==='seen')t.delay='seen'
  if(['pass','moving','cancel'].includes(action))delete t.delay
  if(action==='publish')t.notice=now+600000
  if(['withdraw','pass','cancel'].includes(action))delete t.notice
  const index=t.index, before=t.units[index]?.id
  if (action!=='start') change(t,action)
  if(['assign','changeLead'].includes(action)&&cmd.lead)t.lead=cmd.lead
  if (action==='assign'||action==='changeLead') t.priority=cmd.priority??'medium'
  if (action==='submit') t.review=cmd.review===true
  t.events.push({action,at:now,role,index,unit:before??t.units[index]?.id??null,phase:t.phase})
  const ending=['complete','cancelled'].includes(t.phase)
  return {version:s.version+1,next:s.next+(active?0:1),trip:ending?null:t,
    history:ending?[t,...s.history].slice(0,20):s.history}
}
