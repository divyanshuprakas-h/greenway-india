// Approximate landmark centres for rehearsals, never hospital entrance guidance.
export const areas={
 blr:{
  starts:[['Trinity',12.97295,77.61704],['Halasuru',12.9756,77.626]],
  via:[['M.G. Road',12.9756,77.6068],['Cubbon Park Metro',12.981095,77.59686],['Vidhana Soudha',12.9796,77.5906]],
  ends:[["St Martha’s Hospital",12.9691,77.5858],['Bowring Hospital',12.9835,77.6044]]},
 ncr:{
  starts:[['India Gate',28.6129,77.2295],['National Stadium',28.6125,77.2369]],
  via:[['Mandi House',28.6259,77.2342],['Barakhamba Road',28.6299,77.2249],['Connaught Place',28.6315,77.2167]],
  ends:[['Dr RML Hospital',28.6243,77.2028],['Lok Nayak Hospital',28.6387,77.2393]]}
}
export function points(r){
 const a=areas[r.region]
 return a?[a.starts[r.from],...a.via,a.ends[r.to]]:[]
}
export function regional(t,r){
 const a=areas[r.region],names=list=>list.map(p=>p[0])
 return a?{...t,origins:names(a.starts),ends:names(a.ends),stops:names(a.via)}:t
}
export function project(lat,lon,z){
 const scale=256*2**z
 return [(lon+180)/360*scale,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*scale]
}
