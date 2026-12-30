import {button} from './controls.js'
import {areas} from '../map/places.js'
export function workspace(t,s,u,r){
 const titles={desk:'Command centre',officer:'Traffic police',passenger:'Civilian assistance'}
 const trip=s.trip
 const advisories=(s.advisories??[]).filter(a=>a.region===r.region)
 let content=`<div class="deskTitle">${titles[u.role]}</div>`
 if(/^[a-z0-9-]{1,32}$/.test(u.name??''))content+='<small class="accountLabel">Signed in as '+u.name+'</small>'
 if(s.duty!==undefined)content+=button('duty',s.duty?'On duty · End shift':'Start shift','soft')
 if(s.duty!==undefined&&trip&&!s.duty)content+='<small>Complete this assignment or ask the desk for relief.</small>'
 if(s.roster&&trip?.lead&&!s.roster.includes(trip.lead))content+='<p class="warning" role="alert">Lead is off shift or disconnected. Check coverage and reassign if needed.</p>'
 if(s.roster)content+=`<p>${s.roster.length} on duty · ${s.queue.length} active cases</p>`
 if(trip&&u.role==='passenger'&&trip.phase==='received')content+='<p class="warning">'+t.waiting+'</p>'
 if(trip&&trip.passed<3&&!u.confirm){
  const civilian=u.role==='passenger'
  if(trip.delay){
   content+='<div class="warning" role="status"><strong>'+t.stuck+'</strong><small>'+(trip.delay==='seen'?t.delaySeen:t.pendingDelay)+'</small></div>'
   if(civilian)content+=button('do-moving',t.moving,'secondary')
   else if(trip.delay==='pending')content+=button('do-seen',t.seen,'soft')
  }else if(civilian&&trip.events.length<75)content+=button('do-stuck',t.reportDelay,'secondary','clock')
 }
 if(u.role==='officer'&&trip)content+=`<p>Current checkpoint · <strong>${trip.passed===3?t.ends[r.to]:t.stops[trip.index]}</strong></p>`
 if(u.role==='desk'&&trip?.lead&&trip.passed<3&&s.queue)
  content+=button(trip.notice>Date.now()?'do-withdraw':'do-publish',trip.notice>Date.now()?'Withdraw advisory':'Post 10 min practice advisory','secondary')
 if(advisories.length)content+=`<div class="warning" role="status">Practice traffic advisory · ${[...new Set(advisories.map(a=>areas[a.region].via[a.stop][0]))].join(', ')}<small>GreenWay only · No road closure or route change</small></div>`
 return content
}
