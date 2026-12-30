// Side elevations share wheels and body geometry. Each vehicle has its own paint ID.
export function vehicle(kind) {
 const van=kind==='ambulance', paint=van?'#f9fcfc':'#5793c1', dark=van?'#bbcbd5':'#20517f'
 const wheel=x=>`<g transform="translate(${x} 44)"><circle r="10" fill="#152333"/><circle r="6.5" fill="#7790a1"/><circle r="5" fill="#dce5ec"/><circle r="2.6" fill="#435b70"/></g>`
 return `<svg class="vehicle" viewBox="0 0 128 60" aria-hidden="true">
 <defs><linearGradient id="${kind}" x2="0" y2="1">
 <stop stop-color="${paint}"/><stop offset=".58" stop-color="${paint}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
 <ellipse cx="64" cy="53" rx="57" ry="3.5" fill="#18344e" opacity=".13"/>
 ${van?`<path fill="#fa5554" d="M75 10V5h10v5z"/><path fill="#285dc3" d="M65 10V5h10v5z"/>
 <path d="M6 42V13q0-4 5-4h68q7 0 12 6l13 15 12 2q5 1 5 6v8H6Z" fill="url(#ambulance)" stroke="#94aabd"/>
 <path d="M7 33h57v5H7zm60 0h48l4 5H67Z" fill="#ec5554"/>
 <path d="M65 13v30M89 30v13" stroke="#9fb2bd"/>
 <path fill="#213c53" d="M69 14h11q5 0 10 6l8 9H69Z"/><path fill="#547489" d="M70 15h9l9 13H70Z"/>
 <path fill="#e64551" d="M28 20h6v-6h6v6h6v6h-6v6h-6v-6h-6Z"/>
 <path fill="#ffb252" d="M9 12h7v3H9zm45 0h7v3h-7Z"/>`:
 `<path fill="url(#car)" stroke="#215076" d="M7 42V28l6-9q3-4 8-4h45q8 0 14 5l14 9 20 3q7 1 7 9v5H7Z"/>
 <path fill="#1d354c" d="m14 28 6-10h45q6 0 12 4l11 7Z"/>
 <path fill="#52738a" d="M24 19h20l8 9H18zm36 0h6q7 0 19 9H69Z"/>
 <path stroke="#84b6d1" stroke-width="2" d="M33 18v11m22-11v11m12-11 10 11"/>
 <path stroke="#1a456a" d="M56 29v13m31-14v7M34 16h-9l2-3h39l5 3"/>
 <path fill="#b3cee1" d="M9 31h96v1H9Z"/><path fill="#162d43" d="M40 33h7v2h-7zm21 0h7v2h-7zm20-7h8v4h-8Z"/>`}
 <path fill="#263c4e" d="M5 41h117v6H5Z"/><path fill="#edf3f6" d="M109 34h10v4h-7Z"/>
 <path fill="#e44b49" d="M6 29h6v7H6Z"/>${wheel(27)}${wheel(97)}</svg>`
}
