// The server can reserve a waiting case as part of starting a shift or
// submitting a report. The following poll may contain an unchanged queue.
export function nextDuty(role,selected,s){
 if(role!=='officer'||s.trip)return null
 const id=s.queue?.[0]?.id
 return id&&id!==selected?id:null
}
