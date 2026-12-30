import { frame } from './render.js'
export const fit=()=>({x:0,y:0,zoom:1})
export function adjust(view,action) {
 if(action==='center') Object.assign(view,fit())
 else view.zoom=Math.min(2.9,Math.max(.75,view.zoom*(action==='in'?1.28:1/1.28)))
}
export function redraw(view){
 const svg=document.getElementById('art')
 if(!svg?.clientWidth||!svg.clientHeight)return
 const wide=window.matchMedia("(min-width:761px)").matches && !svg.closest('.full')
 const inset=wide?svg.parentElement.querySelector('.pinbar').offsetLeft:0
 const w=svg.clientWidth-inset,h=svg.clientHeight
 const [x,y,width,height]=frame(view,w,h)
 const extra=inset*width/w
 svg.setAttribute('viewBox',[x-extra,y,width+extra,height].join(' '))
}
export function drag(view) {
 const svg=document.getElementById('art')
 let last
 svg.onpointerdown=e=>{
   if(e.pointerType==='touch'&&!svg.closest('.full'))return
   svg.setPointerCapture(e.pointerId)
   last=e
 }
 svg.onpointermove=e=>{
  if(!last||last.pointerId!==e.pointerId)return
  const scale=svg.viewBox.baseVal.width/svg.clientWidth
  view.x=Math.max(-260,Math.min(260,view.x+(last.clientX-e.clientX)*scale))
  view.y=Math.max(-230,Math.min(230,view.y+(last.clientY-e.clientY)*scale))
  last=e
  redraw(view)
 }
 svg.onlostpointercapture=()=>last=null
}
