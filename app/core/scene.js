// Every place and travel estimate is illustrative. These are not coverage claims.
export const regions = {
  blr: { zones: ['KA-1','KA-1','KA-2'], supported: true },
  ncr: { zones: ['DL-1','DL-1','UP-1'], supported: true },
  rural: { zones: [], supported: false }
}
export function scenario(route) {
  const { zones } = regions[route.region]
  return zones.map((zone,i) => ({
    id:i, zone, eta:[6,8,11][i] + route.from + (i===2 ? route.to : 0),
    dispatch:1, clearance:[2,3,2][i]
  }))
}
export function roster(route) {
  const [a,,b] = regions[route.region].zones
  return [
    { id:'T-12',zone:a,travel:[1,1,9] },
    { id:'T-19',zone:a,travel:[2,6,9] },
    { id:'T-24',zone:a,travel:[3,3,9] },
    { id:'T-31',zone:b,travel:[9,9,2] },
    { id:'T-33',zone:b,travel:[9,9,4] }
  ]
}
export function validRoute(r) {
  return r && typeof r.region==="string" && Object.hasOwn(regions,r.region) && regions[r.region].supported &&
    [0,1].includes(r.from) && [0,1].includes(r.to) && ['car','ambulance'].includes(r.type)
}
