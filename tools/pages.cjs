'use strict'
// 发布目录使用独立分支，所有浏览器游戏逻辑均来自离线版本。
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {url,output,run}=require('./share.cjs')
async function build(){
  await run()
  const index=path.join(output,'index.html')
  execFileSync(process.execPath,[path.join(__dirname,'build.cjs'),index],{stdio:'inherit'})
  const meta=[
    '<link rel="canonical" href="'+url+'">',
    '<meta name="description" content="夜市牌局，搭配 16 件灵物，点亮 120 种组合，挑战五条街的守关首领。">',
    '<meta property="og:title" content="夜市牌局 · 五街夜游">',
    '<meta property="og:description" content="选两件灵物，打一手好牌。五大关、120 种组合，打开就能玩。">',
    '<meta property="og:type" content="website">',
    '<meta property="og:url" content="'+url+'">',
    '<meta property="og:image" content="'+url+'share.jpg">',
    '<meta property="og:image:alt" content="夜市牌局试玩海报及扫码入口">',
    '<meta property="og:image:width" content="880">',
    '<meta property="og:image:height" content="1564">'
  ].join('\n')
  const controls=fs.readFileSync(path.join(__dirname,'../web/share.html'),'utf8')
  const html=fs.readFileSync(index,'utf8')
    .replace('</head>',()=>meta+'\n</head>')
    .replace('</body>',()=>controls+'\n</body>')
  fs.writeFileSync(index,html)
  fs.writeFileSync(path.join(output,'.nojekyll'),'')
  console.log('GitHub Pages',url,'→',output)
}
build().catch(e=>{console.error(e);process.exitCode=1})
