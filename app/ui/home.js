import {pick,button} from './controls.js'
import {vehicle} from './vehicles.js'
import {ico} from './icons.js'
import {regions} from '../core/scene.js'

export function home(t,r,role,shared,fleet) {
 if(role!=='passenger'&&shared)return `<div class="empty">${ico(role,44)}<h1>${role==='desk'?'Select a request':'Waiting for duty'}</h1><p>${role==='desk'?'New practice cases appear here automatically.':'Keep this tab open to receive assigned cases.'}</p></div>`
 if(role!=='passenger')return `<div class="empty">${ico(role,44)}<h1>${t.idle}</h1><p>${t.idleText}</p>
 ${role==='desk'&&regions[r.region].supported?button('drill-reset',t.pair,'primary'):''}
 ${shared?'':button('role-passenger',t.passenger,'soft','user','arrow')}</div>`
 if(!regions[r.region].supported)return `<h1>${t.rural}</h1><p>${t.unsupported}</p>
 <p class="warning">${t.noCoverage}</p>${button('region-blr',t.blr,'primary','pin','arrow')}`
 const stop=(key,title,list,icon)=>pick(key,title,list,r[key],`
 <span class="endpoint ${key}">${icon}</span><span><small>${title}</small><strong>${list[r[key]]}</strong></span>`)
 return `<h1>${t.heading}</h1><p class="sub">${t.sub}</p>
 <div class="vehicles" role="group" aria-label="${t.choose}">
 ${['car','ambulance'].map(type=>`<button data-act="type-${type}" aria-pressed="${type===r.type}">
 <i>${ico('check',13)}</i>${vehicle(type)}<strong>${t[type]}</strong></button>`).join('')}</div>
 <div class="stops">${stop('from',t.from,t.origins,'<b></b>')}${stop('to',t.to,t.ends,ico('plus',15))}</div>
 ${fleet&&fleet!=='approved'&&r.type==='ambulance'?'':button('start',t.start,'primary','','arrow')}`
}
