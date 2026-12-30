import {execFileSync} from 'node:child_process'
import {mkdirSync,existsSync} from 'node:fs'
if(!existsSync('node_modules/jose/package.json')){
 mkdirSync('node_modules/jose',{recursive:true})
 execFileSync('tar',['-xzf','vendor/jose-5.10.0.tgz','-C','node_modules/jose','--strip-components=1'])
}
if(!process.argv.includes('--prepare'))await import('../server/local.js')
