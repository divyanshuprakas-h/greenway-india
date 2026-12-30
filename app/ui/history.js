import {button,ref} from './controls.js'
import {ico} from './icons.js'
const time=at=>new Date(at).toTimeString().slice(0,8)
const date=trip=>new Date(trip.events[0].at).toLocaleDateString()
export function history(t,s,u){
 const chosen=s.history.find(tr=>tr.id===u.detail)
 if (chosen) {
  const r=chosen.route
  return `${button('history',t.history,'plain return','back')}
  <h1>${t[chosen.phase]}</h1><p>${ref(chosen)} · ${date(chosen)} · ${t[r.region]}</p>
  <b>${t.origins[r.from]} → ${t.ends[r.to]}</b>
  <p>${t.steps} · ${chosen.passed} / 3</p>
  ${chosen.priority&&u.role!=='passenger'?`<p>${t.priority} · ${t[chosen.priority]}</p>`:''}
  ${chosen.review&&u.role!=='passenger'?`<p class="warning">${t.reviewed}</p>`:''}
  ${button('trip',s.trip?t.resume:t.newTrip,'primary','','arrow')}<h2>${t.events}</h2>
  ${chosen.events.map(e=>`<div class="record"><time>${time(e.at)}</time><div><b>${t[e.phase]}</b><small>${t.stops[e.index]} ${u.role!=='passenger'?' · '+t[e.action]+(e.unit?' · '+e.unit:''):''}</small></div></div>`).join('')}`
 }
 return `<h1>${t.history}</h1>${!s.history.length?`<div class="empty">${ico('clock',44)}<h2>${t.empty}</h2><p>${t.emptyText}</p>${button('trip',s.trip?t.resume:t.newTrip,'soft','map')}</div>`:
 `<p>${u.shared?t.sharedHistory:t.historySub}</p>${s.history.map(tr=>`<button data-act="detail-${tr.id}" class="row">
  ${ico(tr.phase==='complete'?'check':'cross')}<span>${ref(tr)} · ${t[tr.phase]}<small>${t[tr.route.region]} · ${date(tr)} · ${time(tr.events[0].at)}</small></span>${ico('arrow')}</button>`).join('')}
 ${u.shared||s.trip||u.role!=='passenger'?'':button('wipe',t.clearHistory,'plain cancel')}`}`
}
