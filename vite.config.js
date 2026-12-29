import {defineConfig} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
const root='node_modules/@micropython/micropython-webassembly-browser/'
const files=['micropython.mjs','micropython.wasm']
// Long tests of all blocks also have to fit on a busy computer.
export default defineConfig({base:'./',define:{__BUILD__:JSON.stringify(new Date().toISOString().slice(0,10)+' · '+(process.env.GITHUB_SHA?.slice(0,7)||'místní'))},test:{testTimeout:30000},plugins:[{
 name:'micro-runtime',
 configureServer(s){for(const name of files)s.middlewares.use('/'+name,(_,res)=>{
 res.setHeader('Content-Type',name.endsWith('wasm')?'application/wasm':'text/javascript');res.end(readFileSync(root+name))})},
 generateBundle(_,bundle){for(const fileName of files)this.emitFile({type:'asset',fileName,source:readFileSync(root+fileName)})
 const assets=['./',...new Set([...Object.keys(bundle),...files,...readdirSync('public',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.parentPath.replaceAll('\\','/').split('public').pop().slice(1)+(x.parentPath.endsWith('public')?'':'/')+x.name)])]
 this.emitFile({type:'asset',fileName:'sw.js',source:readFileSync('sw.template.js','utf8').replace('__VERSION__',String(Date.now())).replace('__ASSETS__',JSON.stringify(assets))})
 }
}]})
