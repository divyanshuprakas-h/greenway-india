import {workspace} from './workspaces.js'
import {geoPanel} from '../map/geo.js'
import {regional} from '../map/places.js'
import {fleetPanel} from './fleet.js'
import {audit} from './operations.js'
import {conflict} from './conflict.js'
import {conflictArt} from '../map/conflict.js'
import { names } from '../locales/index.js'
import { ico } from './icons.js'
import { button, iconButton, pick } from './controls.js'
import { home } from './home.js'
import { status } from './status.js'
import { history } from './history.js'
import { mapArt } from '../map/render.js'
import { regions } from '../core/scene.js'

function header(t,u) {
 const roles={passenger:t.passenger,officer:t.officer,desk:t.desk}
 return `<header><div class="brand"><img src="./assets/mark.svg" width="37" height="37" alt="">GreenWay</div>
 <nav>${['trip','history'].map((k,i)=>button(k,u.shared&&!i&&u.role!=='passenger'?(u.role==='desk'?'Dispatch':'Duties'):t[k],u.tab===k?'selected':'plain',i?'clock':'map')).join('')}</nav>
 <div class="tools">${pick('lang',t.language,names,u.lang,ico('globe',19)+'<span>'+t.languageLabel+'</span>')}
 ${u.shared?button('logout',t[u.role]+' · Sign out','plain'):pick('role',t.role,roles,u.role,`<i>${ico(u.role==='passenger'?'user':u.role,18)}</i><span>${t[u.role]}</span>`)}</div></header>`
}
function map(t,r,u,fixed) {
 if(u.shared&&!u.drill)return geoPanel(t,r,u,fixed)
 const loc=ico('pin',18)+t[r.region]
 return `<section class="map" aria-label="${t.map}">
 <svg id="art" viewBox="0 0 705 610" role="img" aria-label="${t.map} · ${u.drill?t.pair:t.origins[r.from]+' → '+t.ends[r.to]}">
 ${u.drill?conflictArt(t,u.drill,u.traffic):mapArt(t,r,u.active,u.traffic)}</svg>
 <div class="pinbar">${fixed?`<span class="staticloc">${loc}</span>`:
 pick('region',t.city,Object.fromEntries(Object.keys(regions).map(k=>[k,t[k]])),r.region,loc)}</div>
 <div class="maptop">${iconButton('traffic',u.traffic?t.hide:t.show,'layers',u.traffic)}
 ${iconButton('expand',u.full?t.close:t.expand,u.full?'cross':'expand')}</div>
 <div class="zooms">${iconButton('in',t.zoomIn,'plus')}${iconButton('out',t.zoomOut,'minus')}${iconButton('center',t.reset,'center')}</div>
 <div class="legend"><span>${u.drill?t.assigned:t.route}</span>${u.traffic?`<span>${t.slow}</span><span>${t.busy}</span>`:''}</div>
 <small class="mapnote">${u.full?t.practice+' · '+t.disclaimer:t.map}</small></section>`
}
export function render(t,s,u) {
 const past=u.tab==='history'&&s.history.find(x=>x.id===u.detail)
 const route=(past||s.trip)?.route??u.route
 if(u.shared&&!u.drill)t=regional(t,route)
 const body=u.confirm?`<h1>${t[u.confirm==='stop'?'confirm':'confirmHistory']}</h1>
 ${button('confirm',t[u.confirm==='stop'?'yes':'delete'],'primary danger')}${button('dismiss',t.no,'secondary')}`:
 u.tab==='history'?history(t,s,u):s.trip?status(t,s.trip,u):u.drill?conflict(t,u.drill):home(t,route,u.role,u.shared,s.fleet)
 return `${header(t,u)}<main class="${u.full?'full':''}">
 ${map(t,route,{...u,active:u.tab==='trip'?s.trip:past||null},!!u.drill||!!s.trip||u.tab!=='trip')}
 <section id="sheet" tabindex="-1">
 <div class="ribbon"><span class="badge">${t.practice}</span><small>${t.disclaimer}</small></div>
 ${u.message?`<p role="alert" class="warning">${t[u.message]}</p>`:''}
 ${u.shared&&u.tab==='trip'?workspace(t,s,u,route):''}
 ${!!s.queue?.length&&u.tab==='trip'?`<div class="queue"><strong>Active requests · ${s.queue.length}</strong>${s.queue.map((q,i)=>button('case-'+i,(q.delay==='pending'?t.stuck+' · ':'')+q.id.slice(-6)+' · '+t[q.area]+' · '+t[q.priority||q.phase],q.id===u.selected?'soft':'secondary')).join('')}</div>`:''}
 ${u.tab==='trip'&&u.role==='desk'?fleetPanel(s,u):''}
 ${body}${u.tab==='trip'&&u.role==='passenger'?fleetPanel(s,u):''}${u.role==='desk'?audit(t,s.audit):''}<footer>${ico('phone',15)}${t.emergency}</footer></section></main>`
}
