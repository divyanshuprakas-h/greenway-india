// One window of simultaneous, equal priority tasks. Find a maximum matching.
// Never count a prediction as a field observation.
export function allocate(tasks, officers, unavailable = []) {
  const busy = new Set(unavailable)
  const edges = tasks.map(t => officers.flatMap(o => {
    const travel = o.travel[t.id]
    if (o.zone !== t.zone || busy.has(o.id) || o.available === false ||
       ![travel,t.eta,t.clearance,t.dispatch].every(x => Number.isFinite(x) && x >= 0)) return []
    const margin = t.eta - t.dispatch - travel - t.clearance
    return margin >= 0 ? [{id:o.id, margin}] : []
  }).sort((a,b) => b.margin-a.margin || a.id.localeCompare(b.id)))
  const owner = new Map(), result = tasks.map(() => null)
  function match(i, visited) {
    for (const option of edges[i]) {
      if (visited.has(option.id)) continue
      visited.add(option.id)
      const previous = owner.get(option.id)
      if (previous === undefined || match(previous, visited)) {
        owner.set(option.id,i)
        result[i] = option
        return true
      }
    }
    return false
  }
  tasks.map((_,i) => i).sort((a,b) => edges[a].length-edges[b].length || a-b)
    .forEach(i => match(i,new Set()))
  return result
}
