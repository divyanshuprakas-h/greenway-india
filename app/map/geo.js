import {points,project} from './places.js'
import {button,iconButton,pick} from '../ui/controls.js'
import {ico} from '../ui/icons.js'
const lines=new Map()
export function geoPanel(t,r,u,fixed){
 const loc=ico('pin',17)+t[r.region]
 return `<section class="map geo" aria-label="Geographic practice map">
 <div id="geoCanvas"></div>
 <div class="pinbar">${fixed?`<span class="staticloc">${loc}</span>`:pick('region',t.city,{blr:t.blr,ncr:t.ncr,rural:t.rural},r.region,loc)}</div>
 <div class="maptop">${iconButton('expand',u.full?t.close:t.expand,u.full?'cross':'expand')}</div>
 <div class="zooms">${iconButton('in',t.zoomIn,'plus')}${iconButton('out',t.zoomOut,'minus')}${iconButton('center',t.reset,'center')}</div>
 <div class="geoNote"><span id="layerState">Loading streets…</span> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></div>
 </section>`
}
function road(ps){
 const key=ps.map(([,lat,lon])=>lon+','+lat).join(';')
 if(!lines.has(key))lines.set(key,fetch('https://router.project-osrm.org/route/v1/driving/'+key+'?overview=simplified&geometries=geojson',{signal:AbortSignal.timeout(7000)})
  .then(r=>r.json()).then(body=>body.routes[0].geometry.coordinates).catch(()=>null))
 return lines.get(key)
}
export function mount(view,r,trip,alerts){
 const el=document.getElementById('geoCanvas')
 const ps=points(r)
 if(!ps.length){el.innerText='Outside practice coverage';return}
 const key=JSON.stringify(r)
 if(view.key!==key)Object.assign(view,{key,dx:0,dy:0,level:0})
 const note=document.getElementById('layerState')
 setTimeout(()=>{if(note.isConnected&&!loaded){failed=true;status()}},10000)
 let failed=false,loaded=false,route=null,drag=null
 function status(){
  note.textContent=(failed?'Street layer unavailable':loaded?'Practice':'Loading streets…')+' · '+(route?'OSRM route':'Checkpoints only')
 }
 function draw(){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  const base=ps.map(([,lat,lon])=>project(lat,lon,0))
  const xs=base.map(p=>p[0]),ys=base.map(p=>p[1])
  const span=a=>Math.max(...a)-Math.min(...a)
  const mid=a=>(Math.max(...a)+Math.min(...a))/2
  const fit=Math.floor(Math.log2(Math.min(Math.max(120,w-130)/span(xs),Math.max(80,h-155)/span(ys))))
  const z=Math.max(4,Math.min(18,fit+view.level))
  const x0=mid(xs)*2**z-w/2-view.dx,y0=mid(ys)*2**z-h/2-view.dy-8
  const local=(lat,lon)=>{const [x,y]=project(lat,lon,z);return [x-x0,y-y0]}
  let html=''
  for(let x=Math.floor(x0/256);x<(x0+w)/256;x++)for(let y=Math.floor(y0/256);y<(y0+h)/256;y++){
   if(x<0||y<0||x>=2**z||y>=2**z)continue
   html+=`<img alt="" draggable="false" referrerpolicy="origin" src="https://tile.openstreetmap.org/${z}/${x}/${y}.png" style="left:${x*256-x0}px;top:${y*256-y0}px">`
  }
  const coords=ps.map(([,lat,lon])=>local(lat,lon))
  const path=coords.map(x=>x.join(',')).join(' ')
  html+=`<svg width="100%" height="100%"><polyline points="${path}" fill="none" stroke="#007657" stroke-dasharray="5 6" stroke-width="3"/></svg>`
  const current=Math.min(trip?.passed===3?4:trip?.passed??0,4)
  coords.forEach(([x,y],i)=>{
   const warn=alerts?.some(a=>a.region===r.region&&a.stop===i-1)
   html+=`<span class="geoPoint ${warn?'warn':''} ${current===i?'here':''}" style="left:${x}px;top:${y}px" title="${ps[i][0]}">${['S','1','2','3','H'][i]}</span>`
  })
  el.innerHTML=html
  for(const img of el.querySelectorAll('img')){
   img.onload=()=>{loaded=true;status()}
   img.onerror=()=>{img.remove();failed=true;status()}
  }
    const line=el.querySelector('polyline')
  function trace(){
   if(!route||!line.isConnected)return
   line.setAttribute('points',route.map(([lon,lat])=>local(lat,lon).join(',')).join(' '))
   line.removeAttribute('stroke-dasharray');line.setAttribute('stroke-width','5');status()
  }
  if(route)trace()
  else road(ps).then(data=>{if(data){route=data;trace()}})
  status()
 }
 draw()
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 el.onpointermove=e=>{if(drag)el.style.transform='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)'}
 el.onpointerup=e=>{
  if(!drag)return
  view.dx+=e.clientX-drag[0];view.dy+=e.clientY-drag[1];drag=null;el.style.transform='';draw()
 }
 el.onpointercancel=()=>{drag=null;el.style.transform=''}
}
