import {button,pick} from './controls.js'
export function controls(t,trip,u){
 if(!u.shared||u.role!=='desk')return ''
 if(!u.officers?.length)return '<p class="warning">No officer account in this room. Add an officer before assigning.</p>'
 const lead=[u.lead,trip.lead].find(n=>u.officers.includes(n))||u.officers[0]
 const options=Object.fromEntries(u.officers.map(n=>[n,n]))
 const select=pick('lead','Lead officer',options,lead,'Lead officer · '+lead)
 const priority=pick('priority',t.priority,{medium:t.medium,high:t.high,critical:t.critical},
  u.priority,t.priority+' · '+t[u.priority])
 return `<div class="ops">${select}${trip.priority?priority+button('do-changeLead','Update duty','soft'):''}</div>`
}
const safe=v=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,32}$/.test(v)?v:'—'
export function audit(t,rows){
 if(!rows?.length)return ''
 return `<details class="navigation"><summary>Recent room activity</summary>${rows.map(row=>
  `<div class="record"><time>${new Date(row.at).toLocaleTimeString()}</time><div>${safe(row.actor)} · ${safe(row.action)}
  <small>GW-${Number(row.incident)} · Lead ${safe(row.lead)} · ${safe(row.priority)}</small></div></div>`).join('')}</details>`
}
export function externalMaps(destination){
 return `<details class="navigation"><summary>Open external directions</summary>
 <p>Check the suggested place. Only the destination goes to your chosen provider when you open directions.</p>
 <input value="${destination??''}" aria-label="Map destination" placeholder="Place or address" maxlength="180">
 <div class="controls">${button('maps-google','Google Maps','secondary')}${button('maps-apple','Apple Maps','secondary')}</div></details>`
}
export function directions(provider,value){
 const dest=encodeURIComponent(value.trim())
 if(!dest)return null
 return provider==='google'?'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+dest:
 'https://maps.apple.com/?dirflg=d&daddr='+dest
}
