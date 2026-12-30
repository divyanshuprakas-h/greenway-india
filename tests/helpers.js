import {initial,step} from '../app/core/dispatch.js'
import {automatic,roleFor} from '../app/core/actions.js'
export const route={region:'blr',type:'car',from:0,to:0}
export const start={role:'passenger',action:'start',route,version:0}
export const open=(edits={})=>step(initial(),{...start,route:{...route,...edits}})
export function run(s,action=automatic(s),opts={}){
 return step(s,{version:s.version,id:s.trip?.id,role:roleFor(s.trip?.phase),action,...opts})
}
