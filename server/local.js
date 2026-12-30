import { createServer } from 'node:http'
import { rooms } from './rooms.js'
import { handler } from './handler.js'

import {auth} from './auth.js'
process.umask(0o077)
const users=auth('accounts.sqlite')
const data=rooms('practice.sqlite')
const origin=process.env.PUBLIC_ORIGIN
const open=process.env.CIVILIAN_SIGNUP==='open'
createServer(handler(data,users,undefined,undefined,{origin,open})).listen(4173,'127.0.0.1',()=>{
 console.log('GreenWay practice •',origin||'http://127.0.0.1:4173',open?'Civilian signup open':'Invitation only')
})
