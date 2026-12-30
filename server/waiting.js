// Recheck the case revision and unique officer reservation inside rooms.post.
export function coverWaiting(data,users){
 const available=users.onDuty()
 if(!available.length)return
 const queue=data.queue({role:'desk'})
 const busy=new Set(queue.map(q=>data.read(q.id).trip?.lead))
 const waiting=queue.filter(q=>q.phase==='received').sort((a,b)=>a.at-b.at)
 for(const lead of available){
  if(busy.has(lead))continue
  while(waiting.length){
   const room=waiting.shift().id
   const {version,trip}=data.read(room)
   if(!trip||trip.phase!=='received'||trip.lead)continue
   const result=data.post(room,{id:trip.id,action:'assign',actor:'auto-dispatch',role:'desk',lead,priority:'medium',version})
   if(result.changed)break
  }
 }
}
