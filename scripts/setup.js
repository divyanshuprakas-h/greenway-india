import {auth} from '../server/auth.js'
import {randomBytes} from 'node:crypto'
process.umask(0o077)
const users=auth('accounts.sqlite')
const room='demo-'+randomBytes(5).toString('hex')
console.log('Local practice room',room,'• Save the keys privately. They are displayed once.')
for(const role of ['passenger','desk','officer']){
 const name=role+'-'+room.slice(5)
 console.log(name,users.issue(name,role,room))
}
users.close()
