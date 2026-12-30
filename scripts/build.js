import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=name=>readFileSync('app/'+name,'utf8')
const bundle=offline=>execFileSync(process.env.ESBUILD||'esbuild',
 ['app/main.js','--define:__OFFLINE__='+offline,'--bundle','--format=iife','--charset=utf8','--target=es2021'],{encoding:'utf8'})
const icon='data:image/svg+xml;base64,'+Buffer.from(read('assets/mark.svg')).toString('base64')
const page=js=>read('index.html')
 .replace(/<link rel="stylesheet" href="\.\/(.*?)">/g,(_,path)=>'<style>'+read(path)+'</style>')
 .replace(/<script type="module".*<\/script>/,()=>'<script>'+js+'</script>')
 .replaceAll('./assets/mark.svg',icon)
const html=page(bundle(false))
mkdirSync('dist/assets',{recursive:true})
for (const path of ['assets/192.png','assets/512.png','manifest.webmanifest'])copyFileSync('app/'+path,'dist/'+path)
const version=createHash('sha256').update(html+read('manifest.webmanifest')).digest('hex').slice(0,12)
writeFileSync('dist/sw.js',read('sw.js').replace('__VERSION__',version))
writeFileSync('dist/index.html',html)
if(process.argv.includes('--offline-test'))writeFileSync('GreenWay-Offline.html',page(bundle(true)).replace(/<link rel="(manifest|apple-touch-icon)".*>/g,''))
