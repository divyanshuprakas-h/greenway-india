import {button} from './controls.js'

const letter=i=>i===0?'A':'B'
export function conflict(t,s){
 const count=s.events.length
 const rows=s.tasks.map(({eta},i)=>{
  const unit=s.units[i]
  return `<li class="${unit?'past':''}"><i>${letter(i)}</i><div><strong>${t.stops[i]}</strong>
  <small>${i?t.ambulance:t.car} · ${s.critical===i?t.critical:t.medium} · ${eta} ${t.min}</small></div>
  <span>${unit?unit.id+' · +'+unit.margin+' '+t.min:'—'}</span></li>`
 }).join('')
 const help=[t.pairStart,t.pairEscalate,t.pairDone][count]
 const controls=count===0?['A','B'].map((k,i)=>button('drill-'+k,'T-12 → '+k+' · '+t.stops[i],i?'secondary':'primary')).join(''):
   count===1?button('drill-relief',t.backup+' · T-24','primary'):button('drill-reset',t.repeat,'primary')
 return `<div class="meta">${t.desk} · ${t[s.region]}</div>
 <h1>${t.pair}</h1><ol>${rows}</ol><small>${t.estimated}</small>
 <p aria-live="polite" class="${count===1?'warning':''}">${help}</p>
 ${controls}${button('drill-exit',t.back,'plain cancel','back')}`
}
