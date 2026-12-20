'use strict'
// 无运行时依赖。将与微信端共用的 CommonJS 源码、图片、字体嵌入一个本地 HTML。
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const base64=name=>fs.readFileSync(path.join(root,name)).toString('base64')
const {ASSETS}=require('../js/main')
const resources={}
for(const name of ASSETS)resources[name]='data:image/jpeg;base64,'+base64('assets/art/'+name+'.jpg')
let bundle='const modules=Object.create(null),cache=Object.create(null)\n'
for(const file of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')).sort()){
  const key='./'+path.basename(file,'.js')
  bundle+='modules['+JSON.stringify(key)+']=function(module,exports,require){\n'+read('js/'+file)+'\n}\n'
}
bundle+='function require(k){if(cache[k])return cache[k].exports;const m={exports:{}};cache[k]=m;modules[k](m,m.exports,require);return m.exports}\n'
const html=read('web/template.html')
  .replace(/__ICON__/g,()=>base64('web/icon.png'))
  .replace('__FONT__',()=>base64('assets/fonts/brush.ttf'))
  .replace('__LICENSE__',()=>read('assets/fonts/OFL.txt').replace(/--+/g,'—'))
  .replace('__BUNDLE__',()=>bundle)
  .replace('__RESOURCES__',()=>JSON.stringify(resources))
  .replace('__WEB__',()=>read('web/player.js'))
const dest=process.argv[2]?path.resolve(process.argv[2]):path.resolve(root,'../夜市牌局-试玩.html')
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.writeFileSync(dest,html)
console.log(dest,fs.statSync(dest).size,'bytes')
