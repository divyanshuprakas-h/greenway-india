import {ico} from './icons.js'
import {names} from '../locales/index.js'

export const helpText={
 en:{call:'Call 112',where:'My location',emergency:'Real emergency in India?',title:'Tell the operator where you are',prompt:'“I need emergency help. I’m near ___, on ___ road, travelling towards ___.”',privacy:'Use this device’s location once. GreenWay does not save it or send it to the practice desk or 112.',find:'Show my coordinates',wait:'Finding location…',fail:'Location unavailable. Give the nearest landmark, road and direction instead.',copy:'Copy coordinates',copied:'Copied',manual:'Select the coordinates to copy them manually.',close:'Close',time:'Measured at',accuracy:'Estimated accuracy',old:'Location expired. Check again if safe.',safe:'If you are driving, ask a passenger to help or stop safely before using your phone.'},
 hi:{call:'112 पर कॉल',where:'मेरी जगह',emergency:'भारत में आपात स्थिति?',title:'ऑपरेटर को अपनी जगह बताएँ',prompt:'“मुझे आपात मदद चाहिए। मैं ___ के पास ___ सड़क पर हूँ और ___ की ओर जा रहा/रही हूँ।”',privacy:'इस डिवाइस की जगह एक बार देखें। GreenWay इसे सेव नहीं करता और अभ्यास डेस्क या 112 को नहीं भेजता।',find:'मेरी जगह दिखाएँ',wait:'जगह खोज रहे हैं…',fail:'जगह नहीं मिली। नज़दीकी पहचान, सड़क और दिशा बताएँ।',copy:'स्थान कॉपी करें',copied:'कॉपी हो गया',manual:'कॉपी करने के लिए अंक चुनें।',close:'बंद करें',time:'समय',accuracy:'अनुमानित सटीकता',old:'पुरानी जानकारी। सुरक्षित होने पर फिर जाँचें।',safe:'गाड़ी चलाते समय किसी यात्री की मदद लें या फ़ोन इस्तेमाल करने से पहले सुरक्षित जगह रुकें।'},
 kn:{call:'112 ಕರೆ',where:'ನನ್ನ ಸ್ಥಳ',emergency:'ಭಾರತದಲ್ಲಿ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯೇ?',title:'ನೀವು ಎಲ್ಲಿದ್ದೀರಿ ಎಂದು ತಿಳಿಸಿ',prompt:'“ನನಗೆ ತುರ್ತು ಸಹಾಯ ಬೇಕು. ನಾನು ___ ಹತ್ತಿರ ___ ರಸ್ತೆಯಲ್ಲಿ ___ ಕಡೆಗೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.”',privacy:'ಈ ಸಾಧನದ ಸ್ಥಳವನ್ನು ಒಮ್ಮೆ ನೋಡಿ. GreenWay ಇದನ್ನು ಉಳಿಸುವುದಿಲ್ಲ ಅಥವಾ ಅಭ್ಯಾಸ ಕೇಂದ್ರಕ್ಕೆ ಅಥವಾ 112ಕ್ಕೆ ಕಳುಹಿಸುವುದಿಲ್ಲ.',find:'ನನ್ನ ಸ್ಥಳ ತೋರಿಸಿ',wait:'ಸ್ಥಳ ಹುಡುಕಲಾಗುತ್ತಿದೆ…',fail:'ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. ಹತ್ತಿರದ ಗುರುತು, ರಸ್ತೆ ಮತ್ತು ದಿಕ್ಕು ತಿಳಿಸಿ.',copy:'ಸ್ಥಳ ನಕಲಿಸಿ',copied:'ನಕಲಿಸಲಾಗಿದೆ',manual:'ನಕಲಿಸಲು ಅಂಕಿಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',close:'ಮುಚ್ಚಿ',time:'ಸಮಯ',accuracy:'ಅಂದಾಜು ನಿಖರತೆ',old:'ಹಳೆಯ ಸ್ಥಳ. ಸುರಕ್ಷಿತವಾಗಿದ್ದರೆ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ.',safe:'ವಾಹನ ಚಾಲನೆ ಮಾಡುವಾಗ ಪ್ರಯಾಣಿಕರ ಸಹಾಯ ಪಡೆಯಿರಿ ಅಥವಾ ಫೋನ್ ಬಳಸುವ ಮೊದಲು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿ.'}
}
export function positionText(position,now=Date.now()){
 const {latitude:lat,longitude:lon,accuracy}=position?.coords??{}
 const age=now-position?.timestamp
 if(![lat,lon,accuracy,age].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||accuracy<0||age<0||age>=120000)return null
 return {point:lat.toFixed(5)+', '+lon.toFixed(5),metres:Math.ceil(accuracy),remaining:120000-age}
}
export function helpBar(lang){
 const t=helpText[lang]
 return `<span>${t.emergency}</span><a href="tel:112">${ico('phone',17)}${t.call}</a>
 <button id="where" aria-haspopup="dialog">${ico('pin',17)}${t.where}</button>
 <select aria-label="Emergency language">${Object.entries(names).map(([code,name])=>`<option value="${code}" ${code===lang?'selected':''}>${name}</option>`).join('')}</select>`
}
export function setupHelp(lang,changed){
 const bar=document.getElementById('helpBar'),dialog=document.getElementById('locationHelp')
 let timer,request=0
 function clear(){
  request++
  clearTimeout(timer)
  dialog.replaceChildren()
 }
 dialog.onclose=clear
 window.addEventListener('pagehide',()=>{dialog.close();clear()})
 function configure(code){
  bar.lang=code
  bar.innerHTML=helpBar(code)
  bar.querySelector('select').onchange=e=>{configure(e.target.value);changed(e.target.value)}
  bar.querySelector('button').onclick=()=>open(code)
 }
 function open(code){
  const t=helpText[code]
  dialog.lang=code
  dialog.innerHTML=`<button id="closeHelp">${t.close} ×</button><h2 id="helpTitle">${t.title}</h2>
   <p class="phrase">${t.prompt}</p><a href="tel:112">${ico('phone',18)}${t.call}</a>
   <p>${t.safe}</p><small>${t.privacy}</small>
   <button class="secondary" id="locate">${ico('pin')}${t.find}</button>
   <div role="status" aria-live="polite"></div><button class="soft" id="copyPoint" hidden>${t.copy}</button>`
  const find=dialog.querySelector('#locate'),output=dialog.querySelector('[role=status]'),copy=dialog.querySelector('#copyPoint')
  dialog.querySelector('#closeHelp').onclick=()=>dialog.close()
  find.onclick=()=>{
   const id=++request
   clearTimeout(timer)
   copy.hidden=true;copy.onclick=null;copy.textContent=t.copy
   find.disabled=true
   output.textContent=t.wait
   function fail(){
    if(id!==request)return
    find.disabled=false
    output.textContent=t.fail
   }
   try{
    navigator.geolocation.getCurrentPosition(pos=>{
     if(id!==request||!dialog.open)return
     const fix=positionText(pos)
     if(!fix)return fail()
     find.disabled=false
     const point=document.createElement('strong')
     point.textContent=fix.point
     output.replaceChildren(point,document.createTextNode(t.accuracy+' ±'+fix.metres+' m · '+t.time+' '+new Date(pos.timestamp).toLocaleTimeString()))
     copy.hidden=false
     copy.onclick=async()=>{
      if(!positionText(pos))return expire()
      try{await navigator.clipboard.writeText(fix.point);if(id===request)copy.textContent=t.copied}
      catch{if(id===request)copy.textContent=t.manual}
     }
     function expire(){
      if(request!==id)return
      copy.hidden=true;copy.onclick=null;output.textContent=t.old
     }
     timer=setTimeout(expire,fix.remaining)
    },fail,{maximumAge:0,timeout:10000,enableHighAccuracy:true})
   }catch{fail()}
  }
  dialog.showModal()
 }
 configure(lang)
 return configure
}
