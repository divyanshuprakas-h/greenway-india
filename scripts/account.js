import {auth} from '../server/auth.js'
process.umask(0o077)
const [action,name,role,room='demo']=process.argv.slice(2)
const users=auth('accounts.sqlite')
try{
 if(action==='add'&&name&&role)console.log('Save this generated access key now. It is shown once.\n'+users.issue(name,role,room))
 else if(action==='revoke'&&name)console.log(users.revoke(name)?'Revoked':'No matching user')
 else throw Error('Use add NAME passenger|officer|desk ROOM or revoke NAME')
}finally{users.close()}
