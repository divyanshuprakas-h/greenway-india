import {button} from './controls.js'
export function fleetPanel(s,u){
 if(s.applications?.length)return '<h2>Operator requests</h2>'+s.applications.map(a=>
 `<p>${a.organisation} · ${a.vehicle}</p><div class="controls">${button('approved-'+a.id,'Approve practice access','soft')}${button('rejected-'+a.id,'Reject','secondary')}</div>`).join('')
 if(!s.fleet||u.route.type!=='ambulance'||s.trip||s.fleet==='approved')return ''
 if(s.fleet==='pending')return '<p>Operator application awaiting desk review.</p>'
 return `<section class="navigation"><strong>Request ambulance access</strong>
 <p>${s.fleet==='rejected'?'Previous application declined. ':''}Use fictional details only. Enter 3–40 letters, digits, spaces or hyphens.</p>
 <input id="organisation" placeholder="Organisation" aria-label="Organisation" maxlength="40">
 <input id="vehicle" placeholder="Vehicle ID" aria-label="Vehicle ID" maxlength="40">
 ${button('apply','Submit for review','soft')}</section>`
}
