// All map geometry is fictional, with one world coordinate system for roads and tasks.
const main=[
 'M-600 723L116 461 239 416 349 305 510 240 592 127 950 -366',
 'M-420 30L38 118 276 164 506 105 850 18 1260 18',
 'M-85 -200L64 7 145 136 239 416 350 690 489 1040',
 'M61 -260L276 164 349 305 423 502 570 905',
 'M-425 481L77 324 349 305 667 400 1180 564',
 'M-375 652L116 461 75 323 38 118 0 -215',
 'M-280 926L235 569 424 502 623 459 1058 378',
 'M188 921L172 696 235 569 239 416 393 398 624 459 1150 581',
 'M-99 -257L590 126 752 242 978 426',
 'M395 -300L506 105 510 240 548 364 626 701 735 954',
 'M-494 327L25 238 298 207 510 240 749 243 1280 193',
 'M-345 714L305 645 528 593 736 548 960 512',
 'M-20 1011L90 678 115 460 306 510 423 502 549 364 704 79 951 -299',
 'M584 1031L721 597 667 400 752 242 852 -50',
 'M-612 -104L-82 28 276 164 350 36 548 -101 1034 -122'
].join(' ')
export const points=[[116,461],[239,416],[349,305],[510,240],[592,127]]
export function routePoints(r) {
 return [r.from?[235,569]:points[0],...points.slice(1,4),r.to?[506,105]:points[4]]
}
function tile(id,angle,scale) {
 return `<pattern id="${id}" width="170" height="135" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle}) scale(${scale})">
 <rect width="170" height="135" fill="#e8eae6"/>
 <path fill="none" stroke="#fafbf9" stroke-width="6" d="M0 132h170M3 0v135M0 55h170M68 0v55M98 55v80M5 94h93M134 0v55"/>
 <path fill="none" stroke="#f7f9f6" stroke-width="3" d="M40 0v36h28m55 19v42h47M32 94v38M98 115H65V94M4 75h52M85 55V15h39"/>
 <path fill="#dee3df" d="M11 8h18v14H11zM9 27h20v7H9zm37 14h14v7H46zm61 24h9v24h-9zm24 2h28v20h-28zm-22 41h10v12h-10zm20-3h25v13h-25zm-85-3h11v22H44zm31-36h13v18H75zM73 6h35v4H73zM13 84h22v4H13zM91 24h15v25H91z"/>
 <path fill="#d1e7cf" d="M142 5h20v24h-20zM10 101h14v20H10z"/></pattern>`
}
export function streets(traffic) {
 return `<defs>${tile('grid',-20,.92)}${tile('east',15,.79)}
 <path id="avenues" d="${main}"/></defs>
 <rect x="-900" y="-650" width="2550" height="2000" fill="url(#grid)"/>
 <path d="M126 -160 349 305 549 364 670 870 1560 800 1530 -450Z" fill="url(#east)"/>
 <g fill="#c2e3c0" stroke="#f7faf3" stroke-width="4">
 <path d="M76 125 272 165 294 204 136 225 106 188Z"/>
 <path d="M97 235 172 224 186 263 145 310 78 318Z"/>
 <path d="M625 156 724 226 692 238 538 235Z"/>
 <path d="M269 426 383 410 412 487 309 502 282 470Z"/>
 <path d="M-193 15 19 60 28 225-130 240Z M497 610 580 585 604 720 540 745Z M596 -122 816 -193 773 13 642 42Z"/>
 </g>
 <path d="M-490 384Q-91 485 16 499T130 667T423 785Q703 773 746 586T1010 231" fill="none" stroke="#b0ddeb" stroke-width="48"/>
 <path d="M638 274Q665 236 704 262T744 331Q688 411 663 380T638 274M12 548q83-44 108 15t-4 54-70-13Z" fill="#acddea" stroke="#a5d6e7" stroke-width="2"/>
 <path d="M276 169 199 193 98 138M100 263l38 12 33-41M296 452l70-25 28 48-66 16Z" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>
 <g fill="none" stroke-linejoin="round"><use href="#avenues" stroke="#d6dbd6" stroke-width="16"/>
 <use href="#avenues" stroke="white" stroke-width="13"/>
 <use href="#avenues" stroke="#f2f3ef" stroke-width="2"/>
 ${traffic?`<g stroke-width="4" stroke-linecap="round">
 <path stroke="#f6aa3a" d="M77 324 205 315M545 356 524 287M514 482 599 464M90 124 154 136M305 218 335 278"/>
 <path stroke="#f3725e" d="M214 314 290 309M516 259 544 348M259 560 335 533M197 291 218 350"/>
 <path stroke="#57bf97" d="M407 130 489 109M369 313 461 340M8 500 83 473M550 240 673 241M620 579 699 556"/>
 </g>`:''}</g>`
}
