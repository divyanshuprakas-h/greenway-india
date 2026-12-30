import {ico} from './icons.js'
export const button=(action,label,style='plain',icon='',tail='')=>
 `<button type="button" class="${style}" data-act="${action}">${icon?ico(icon):''}${label}${tail?ico(tail):''}</button>`
export const iconButton=(action,label,icon,on=false)=>
 `<button type="button" class="icon ${on?'active':''}" title="${label}" aria-label="${label}" data-act="${action}">${ico(icon)}</button>`
export function pick(key,label,values,selected,content) {
 return `<label class="pick ${key}">${content}${ico('down',16)}
 <select aria-label="${label}" data-pick="${key}">${Object.entries(values).map(([v,n])=>
 `<option value="${v}" ${String(selected)===v?'selected':''}>${n}</option>`).join('')}</select></label>`
}
export const ref=trip=>'GW-'+String(trip.id).padStart(4,'0')
