'use strict'
// 在独立 Node 进程运行真实 game.js。只替代平台 API 和时钟，画布用真实 2D 渲染。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const base=process.env.NIGHT_GAME_DIR?path.resolve(process.env.NIGHT_GAME_DIR):path.resolve(__dirname,'..')
const main=require(path.join(base,'js/main'))
const {sorted}=require(path.join(base,'js/score'))
const events={},stored={}
const output=process.env.NIGHT_OUT || path.join(__dirname,'output/wechat')
let now=1000,frameCb,screen,game,sounds=0,vibrations=0,created=0
let info={windowWidth:375,windowHeight:812,pixelRatio:2,safeArea:{top:44,bottom:778}}
const frames=[]
const origCreate=main.create
main.create=env=>{
  assert.strictEqual(env.canvas,screen)
  game=origCreate(env)
  return game
}
const realDate=Date.now
Date.now=()=>now
global.requestAnimationFrame=cb=>{frameCb=cb}
global.wx={
  createCanvas(){created++;screen=createCanvas(300,150);return screen},
  getWindowInfo(){return info},
  getMenuButtonBoundingClientRect(){return {top:info.safeArea.top+3,bottom:info.safeArea.top+35}},
  createImage(){
    // 资源先由 loadImage 解码，下面的异步入口再把实例交还给游戏。
    const im=frames.shift()
    Object.defineProperty(im,'src',{set(s){assert.ok(fs.existsSync(path.join(base,s)));queueMicrotask(()=>im.onload())}})
    return im
  },
  createWebAudioContext(){
    return {
      destination:{},state:'running',createBuffer(ch,len,hz){
        const wave=new Float32Array(len)
        assert.equal(ch,1);assert.ok(hz>16000)
        return {getChannelData:()=>wave}
      },
      createBufferSource(){return {connect(){},disconnect(){},start(){
        const a=this.buffer.getChannelData(0)
        assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
        assert.ok(a.some(x=>Math.abs(x)>.01))
        sounds++
      },stop(){}}}
    }
  },
  loadFont(rel){
    assert.ok(GlobalFonts.registerFromPath(path.join(base,rel),'NightMarketBrush'))
    return 'NightMarketBrush'
  },
  vibrateShort(){vibrations++},
  getStorageSync(k){return stored[k]||''},
  setStorageSync(k,v){stored[k]=v}
}
for(const n of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])wx['on'+n]=fn=>{events[n]=fn}
function tick(dt=210){now+=dt;frameCb(now)}
function center(key){
  const a=game.hits.find(a=>a.key===key)
  assert.ok(a,'找不到 '+key+'，目前 '+game.page+'，按钮 '+game.hits.map(a=>a.key))
  const clientX=(a.x+a.w/2+game.left)*game.scale,clientY=(a.y+a.h/2+game.above)*game.scale
  assert.ok(clientX>0 && clientX<info.windowWidth)
  assert.ok(clientY>info.safeArea.top+(game.page==='home'?0:35) && clientY<info.safeArea.bottom)
  return {clientX,clientY,identifier:0}
}
function touch(name,t){events['Touch'+name]({changedTouches:[t],touches:name==='End'?[]:[t]})}
function tap(key,dt=210) {
  const t=center(key);touch('Start',t);touch('End',t);tick(dt)
}
function snap(name) {
  fs.mkdirSync(output,{recursive:true})
  fs.writeFileSync(path.join(output,name+'.png'),screen.toBuffer('image/png'))
}
async function run() {
  for(const k of main.ASSETS)frames.push(await loadImage(path.join(base,'assets/art/'+k+'.jpg')))
  const project=JSON.parse(fs.readFileSync(path.join(base,'project.config.json'),'utf8'))
  assert.equal(project.compileType,'game')
  assert.equal(JSON.parse(fs.readFileSync(path.join(base,'game.json'),'utf8')).deviceOrientation,'portrait')
  require(path.join(base,'game.js'))
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(created,1)
  assert.equal(frames.length,0)
  assert.equal(game.page,'home')
  tick()
  snap('home')
  tap('settings')
  tap('music');tap('music');tap('primary')
  tap('primary');assert.equal(game.page,'loadout')
  snap('setup')
  tap('primary',550)
  assert.equal(game.page,'battle')
  assert.equal(game.r.hand.length,8)
  snap('board')
  const ids=sorted(game.r.hand)
  const t=center('card'+ids[0])
  touch('Start',t)
  touch('Start',{...center('card'+ids[6]),identifier:2})
  touch('Move',center('card'+ids[1]))
  touch('Move',center('card'+ids[2]))
  touch('Move',center('card'+ids[1]))
  touch('End',center('card'+ids[1]))
  tick()
  assert.deepEqual(game.selected,ids.slice(0,3))
  snap('drag')
  tap('swap',420)
  assert.equal(game.r.swaps,1)
  assert.equal(game.r.plays,4)
  assert.equal(game.r.deck.length,41)
  assert.ok(ids.slice(0,3).every(i=>!game.r.hand.includes(i)))
  const keep=game.r.hand.slice()
  tap('card'+keep[0]);tap('swap',500)
  assert.equal(game.r.swaps,0)
  tap('card'+keep[1]);tap('swap')
  assert.equal(game.r.deck.length,40)
  assert.equal(game.r.swaps,0)
  const hit=center('primary')
  touch('Start',hit);events.TouchCancel({})
  touch('End',hit);tick()
  assert.equal(game.r.plays,4)
  // 模拟分数动画期间切往后台，再回到前台。不得重复得分。
  tap('primary',35)
  assert.equal(game.r.plays,3)
  assert.equal(vibrations,1)
  events.Hide()
  const before=JSON.parse(stored[main.STORAGE])
  assert.equal(before.run.points,game.r.points)
  tick(1200)
  events.Show()
  tick(1200)
  assert.deepEqual(game.r,before.run)
  assert.equal(game.selected.length,0)
  for(let i=0;i<3;i++) {
    const id=game.r.hand[0]
    tap('card'+id)
    tap('primary',940)
  }
  assert.equal(game.page,'lost')
  snap('lost')
  tap('primary');tap('primary',550)
  assert.equal(game.page,'battle')
  assert.equal(game.state.stats.games,2)
  assert.equal(game.r.plays,4)
  tap('pause');tap('home')
  assert.equal(game.page,'home')
  tap('restart');tap('primary')
  assert.equal(game.page,'confirm')
  tap('cancel');tap('back');tap('primary',550)
  assert.equal(game.state.stats.games,2)
  assert.equal(game.page,'battle')
  info={windowWidth:320,windowHeight:568,safeArea:{top:20,bottom:568},pixelRatio:2}
  events.WindowResize()
  tick()
  snap('compact')
  tap('hint');tick(1700)
  assert.ok(game.selected.length>0 && !game.r.hint)
  tap('breakdown');snap('compact-detail');tap('close')
  tap('pause');tap('home');snap('compact-home')
  assert.ok(sounds>10)
  console.log('微信入口模拟通过 · 真画布 + 10 张资源 + 安全区/多触点/拖选/换牌/取消/存档/后台切换/失败重开/音效',sounds,'次')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Date.now=realDate})
