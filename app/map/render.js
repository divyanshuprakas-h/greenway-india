import { streets, routePoints } from './streets.js'
const label=(x,y,str,c='#64716e',s=14)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" fill="${c}" font-weight="600" stroke="#f6faf5" stroke-width="3" paint-order="stroke">${str}</text>`
const dot=(x,y,c)=>`<g transform="translate(${x} ${y})"><circle r="30" fill="${c}" opacity=".15"/><circle r="15" fill="white" stroke="#172c42" stroke-opacity=".13"/><circle r="11" fill="${c}"/><circle r="4" fill="white"/></g>`
function finish(x,y) {
 return `<g transform="translate(${x} ${y})"><ellipse rx="13" ry="4" fill="#193551" opacity=".18"/>
 <path d="M0 0C-4-8-22-21-22-35a22 22 0 1 1 44 0Q22-23 0 0Z" fill="#dc4750" stroke="#fff" stroke-width="3"/>
 <path d="M0-46v22M-11-35h22" stroke="white" stroke-width="7"/></g>`
}
export function mapArt(t,r,trip,traffic=true) {
 const pts=routePoints(r),[a,b,c,d,e]=pts
 const passed=trip?.passed??0
 const at=passed===3?4:passed
 const road=pts.map(p=>p.join(',')).join(' ')
 const tag=(pos,name,off)=>label(pos[0]+off[0],pos[1]+off[1],name,'#344845',16)
 return `${streets(traffic)}
 <g class="area">${label(207,192,t.park,'#477952',15)}
 ${label(308,42,t.north,'#87908b',16)}${label(421,560,t.south,'#87908b',16)}
 ${label(62,367,t.west,'#87908b',14)}${label(701,309,t.lake,'#4087a8',14)}</g>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <polyline points="${road}" stroke="#fff" stroke-width="19"/>
 <polyline points="${road}" stroke="#008364" stroke-width="12"/>
 ${at? `<polyline points="${pts.slice(0,at+1).map(p=>p.join(',')).join(' ')}" stroke="#91cdb9" stroke-width="12"/>`:''}
 </g>
 ${[b,c,d].map(([x,y],i)=>{
 const current=trip?.index===i
 const color=i<passed?'#008364':current&&['blocked','uncovered'].includes(trip.phase)?'#ca493a':'#075e4c'
 return `<circle cx="${x}" cy="${y}" r="9" fill="white" stroke="${color}" stroke-width="4"/>
 ${label(x+[-36,14,-43][i],y+[-17,39,-18][i],t.stops[i],color)}`
 }).join('')}
 ${tag(a,t.origins[r.from],[r.from?-48:10,r.from?-19:44])}
 ${tag(e,t.ends[r.to],[-104,-12])}${finish(...e)}${dot(...pts[at],'#3578e4')}`
}
export function frame(view,w,h) {
 const top=Math.min(58,h*.22)
 const size=Math.max(705/w,610/(h-top))/view.zoom
 return [353+view.x-w*size/2,305+view.y-(h+top)*size/2,w*size,h*size]
}
