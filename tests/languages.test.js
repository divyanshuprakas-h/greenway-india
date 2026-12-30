import test from 'node:test'
import assert from 'node:assert/strict'
import {locales,preferred} from '../app/locales/index.js'
import {render} from '../app/ui/render.js'
import {initial} from '../app/core/dispatch.js'
import {open,run,route} from './helpers.js'
test('language selection and parity',()=>{
 assert.equal(preferred(['fr','hi-IN']),'hi')
 assert.equal(preferred(['kn-IN']),'kn')
 assert.equal(preferred(['fr']),'en')
 for(const t of Object.values(locales))assert.deepEqual(Object.keys(t).sort(),Object.keys(locales.en).sort())
})
test('render each role and language through normal and exception paths',()=>{
 let s=open()
 const states=[initial(),run(s,'cancel',{role:'passenger'}),run(run(run(s),'timeout'),'obstacle'),run(run(run(run(s))),'block')]
 while(s.trip&&s.version<25){states.push(s);s=run(s)}
 states.push(s)
 for(const t of Object.values(locales))for(const role of ['passenger','desk','officer'])for(const state of states){
   const u={role,tab:state.history.length?'history':'trip',detail:state.history[0]?.id,route,priority:'medium',traffic:true}
   const html=render(t,state,u)
   if(html.includes('undefined')||html.includes('NaN'))assert.fail(html.match(/.{0,35}(undefined|NaN).{0,35}/)?.[0])
   assert.ok(html.includes(t.disclaimer)&&html.includes('112'))
 }
})
