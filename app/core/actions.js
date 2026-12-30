export const actions = {
  received: ['desk','assign'],
  assigned: ['officer','depart'],
  enroute: ['officer','arrive'],
  onsite: ['officer','clear'],
  blocked: ['officer','resolve'],
  ready: ['officer','pass'],
  handover: ['desk','accept'],
  gate: ['desk','finish'],
  report: ['officer','submit'],
  uncovered: ['desk','backup']
}
export function choices(phase) {
  const rule = actions[phase]
  if (!rule) return []
  const options = [rule[1]]
  if (['assigned','enroute','onsite','blocked','ready'].includes(phase)) options.push('obstacle')
  if (['onsite','ready'].includes(phase)) options.push('block')
  if (phase==='assigned') options.push('timeout')
  return options
}
export const roleFor = phase => actions[phase]?.[0]
export const limited=trip=>trip?.events.length>=100&&trip.phase!=='report'
export function automatic(s) {
  if(limited(s.trip))return null
  if (!s.trip || ['uncovered','blocked'].includes(s.trip.phase)) return null
  return actions[s.trip.phase]?.[1] ?? null
}
