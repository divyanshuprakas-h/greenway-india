import {auth} from '../server/auth.js'
import {randomBytes} from 'node:crypto'
process.umask(0o077)
const users=auth('accounts.sqlite')
for(const role of ['desk','officer','officer']){
 const name=role+'-'+randomBytes(5).toString('hex')
 console.log(name,users.issue(name,role,'intake'))
}
users.close()
