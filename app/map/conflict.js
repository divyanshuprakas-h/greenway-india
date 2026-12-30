import {streets} from './streets.js'

export function conflictArt(t,s,traffic){
 const labels=[[239,416],[349,305]]
 return streets(traffic)+labels.map(([x,y],i)=>{
  const unit=s.units[i]
  const colour=unit?'#007657':'#9b5100'
  const path=i?'M276 164L349 305':'M116 461L239 416'
  return `<path d="${path}" fill="none" stroke="white" stroke-width="18"/>
  <path d="${path}" fill="none" stroke="${colour}" stroke-width="10"/>
  <g transform="translate(${x} ${y})">
  <circle r="21" fill="${colour}" stroke="white" stroke-width="3"/>
  <text y="7" text-anchor="middle" fill="white" font-size="20" font-weight="700">${i?'B':'A'}</text>
  <text y="${i?-32:48}" text-anchor="middle" fill="#123532" stroke="white" stroke-width="5"
   paint-order="stroke" font-size="18" font-weight="600">${t.stops[i]}${unit?' · '+unit.id:''}</text></g>`
 }).join('')
}
