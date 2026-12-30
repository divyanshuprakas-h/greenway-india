import { allocate } from './allocation.js'
import { roster, scenario } from './scene.js'

// Two equal-priority requests in the same window. Keep each confirmed duty
// locked even when a later course of events changes the other request.
export function drill(region) {
 const route={region,from:0,to:0}
 const tasks=scenario(route).slice(0,2)
 if(tasks.length!==2)return null
 return {region,tasks,units:[null,null],critical:null,events:[]}
}
export function decide(s,action) {
 if(!s)return s
 const primary=action==='A'?0:action==='B'?1:null
 const assigned=s.units.findIndex(Boolean)
 const relief=action==='relief'
 if(relief ? assigned<0||s.units.every(Boolean) : primary===null||assigned!==-1)return s
 const target=relief?1-assigned:primary
 const team=roster({region:s.region}).filter(o=>o.id==='T-12'||relief&&o.id==='T-24')
 const busy=s.units.filter(Boolean).map(u=>u.id)
 const [unit]=allocate([s.tasks[target]],team,busy)
 if(!unit)return s
 const units=[...s.units]
 units[target]=unit
 const event={target,unit:unit.id,action}
 return {...s,units,critical:relief?s.critical:1-target,events:[...s.events,event]}
}
