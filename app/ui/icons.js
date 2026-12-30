const paths={
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',down:'m6 9 6 6 6-6',
 clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
 map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 user:'M5 21v-2a7 6 0 0 1 14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 officer:'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6',
 desk:'M3 4h18v12H3zM8 20h8m-4-4v4M6 11h3l2-4 3 6 2-3h2',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
 cross:'M6 6l12 12M6 18 18 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 center:'M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M11 12h2',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 check:'m5 12 5 5L20 7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
 play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',next:'M4 5v14l10-7zM19 5v14',
 phone:'M4 3h5l2 5-3 2q2 4 6 6l2-3 5 2v5c-8 3-20-9-17-17Z',
 expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6', flag:'M5 21V4q4-2 7 0t7 0v9q-4 2-7 0t-7 0'
}
export function ico(key,size=20) {
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
