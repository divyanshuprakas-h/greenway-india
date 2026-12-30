import {controls as duty,externalMaps} from './operations.js'
import {button,pick,ref} from './controls.js'
import {ico} from './icons.js'
import {automatic,choices,limited,roleFor} from '../core/actions.js'
import {scenario} from '../core/scene.js'


function actions(t,trip,u) {
 if(u.shared&&u.role==='officer'&&trip.lead!==u.name)return '<p>Waiting for assignment from the control room.</p>'
 if(u.shared&&u.role==='desk'&&!u.officers?.length&&trip.phase==='received')return ''
 const role=roleFor(trip.phase)
 if(role!==u.role) return `<div class="rolehint">${t.wait} · ${t[role]}</div>
 ${u.shared?'':button('role-'+role,t.jump+' · '+t[role],'soft',role)}`
 const [main,...more]=choices(trip.phase)
 const check=main==='submit'?`<label class="review"><input type="checkbox" data-pick="review" ${u.review?'checked':''}>${t.review}</label>`:''
 const priority=main==='assign'?pick('priority',t.priority,{medium:t.medium,high:t.high,critical:t.critical},
   u.priority,t.priority+' · '+t[u.priority]):''
 return priority+check+button('do-'+main,t[main],'primary','','arrow')+
    more.map(k=>button('do-'+k,t[k],'secondary')).join('')
}
export function status(t,trip,u) {
 const {phase,route,index,units,passed}=trip, passenger=u.role==='passenger'
 const tasks=scenario(route)
 const alerts={handover:t.same,uncovered:t.gap,onsite:t.exitCheck}
 const allowed=!u.shared&&!!automatic({trip})
 const controls=allowed?`<div class="controls">
 ${button('play',u.play?t.pause:t.auto,'primary',u.play?'pause':'play')}
 ${button('next',t.next,'secondary','next')}</div>`:''
 const list=tasks.map(({zone},i)=>{
   const unit=units[i]
   const title=i<passed?t.passed:i===index?t[phase]:t.pending
   const detail=passenger?'':`<small>${zone} · ${unit?unit.id+(unit.margin===null?'':' · +'+unit.margin+' '+t.min):'—'}</small>`
   return `<li class="${i<passed?'past':i===index?'current':''}"><i>${i<passed?ico('check',15):i+1}</i>
    <div><strong>${t.stops[i]}</strong>${detail}</div><span>${title}</span></li>`
 }).join('')
 return `<div class="meta">${ref(trip)} · ${t[route.type]} · ${t[route.region]}</div>
 <h1 aria-live="polite">${t[phase]}</h1>
 <p>${t.origins[route.from]} → ${t.ends[route.to]}</p>
 <div class="progress"><b style="width:${passed*100/3}%"></b></div>
 ${!passenger?`<p>${t.owner} · ${trip.owner}${trip.priority?' · '+t[trip.priority]:''} ${phase==='handover'?' → '+tasks[index].zone:''}</p>`:''}
 <ol>${list}</ol>${!passenger?`<small>${t.estimated}</small>`:''}
 ${!passenger&&trip.lead?`<p>Lead · ${trip.lead}</p>`:''}
 ${duty(t,trip,u)}
 ${alerts[phase]?`<p class="warning">${alerts[phase]}</p>`:''}
 ${limited(trip)?`<p class="warning">${t.limit}</p>`:passenger?controls+(!u.play?actions(t,trip,u):''):actions(t,trip,u)}
 ${u.shared?externalMaps((passenger||passed===3?t.ends[route.to]:t.stops[index])+', '+(route.region==='blr'?'Bengaluru':'New Delhi')):''}
 ${phase!=='report'&&!(u.shared&&u.role==='officer'&&trip.lead!==u.name)?button('stop',t.stop,'plain cancel'):''}`
}
