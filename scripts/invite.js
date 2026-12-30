import {auth} from '../server/auth.js'
process.umask(0o077)
const users=auth('accounts.sqlite')
try{console.log('Single-use civilian invitation, valid for 24 hours. Share privately.\n'+users.invite())}
finally{users.close()}
