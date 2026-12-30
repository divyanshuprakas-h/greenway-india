// The session supplies the principal. Never infer authority from a URL or form field.
const actions={
 passenger:new Set(['start','cancel','apply','stuck','moving']),
 officer:new Set(['seen','shift','depart','arrive','block','clear','resolve','obstacle','timeout','pass','submit','cancel']),
 desk:new Set(['seen','assign','changeLead','accept','backup','finish','publish','withdraw','reviewFleet','cancel'])
}
export const intakeStaff=u=>u.room==='intake'&&['officer','desk'].includes(u.role)
export function mayRead(u,room,data){
 if(!Object.hasOwn(actions,u.role))return false
 if(room===u.room)return true
 if(!intakeStaff(u)||!/^public-[a-f0-9]{24}$/.test(room))return false
 if(u.role==='desk')return true
 const state=data.read(room)
 return state.trip?.lead===u.name||state.history.some(t=>t.lead===u.name)
}
export function mayWrite(u,room,cmd,data){
 if(cmd.role!==u.role||!actions[u.role]?.has(cmd.action))return false
 if(['shift','reviewFleet','publish','withdraw'].includes(cmd.action)&&!intakeStaff(u))return false
 if(cmd.action==='apply'&&!u.room.startsWith('public-'))return false
 if(u.role==='officer'&&cmd.action!=='shift')return data.read(room).trip?.lead===u.name
 return true
}
