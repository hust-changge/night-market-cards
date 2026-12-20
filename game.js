'use strict'
// 微信小游戏入口。第一个画布就是屏幕，后续逻辑和浏览器试玩版共享。
const main=require('./js/main')
const makeSound=require('./js/sound')
const canvas=wx.createCanvas()
const images={}
const audio=makeSound(()=>wx.createWebAudioContext ? wx.createWebAudioContext() : null)
let font=''
try { if(wx.loadFont)font=wx.loadFont('assets/fonts/brush.ttf')||'' } catch (_) {}
const game=main.create({
  canvas, images, font, wechat:true,
  get(key) {try{return wx.getStorageSync(key)}catch(_){return ''}},
  set(key,value) {wx.setStorageSync(key,value)},
  unlock:audio.unlock,play:audio.play,music:audio.music,
  buzz() {
    try{if(wx.vibrateShort)wx.vibrateShort({type:'light',fail(){}})}catch(_){}
  }
})
let visible=true,ready=false,loaded=0
let finger=null,lastX=0,lastY=0
const ctx=canvas.getContext('2d')
function loading() {
  if(ready)return
  const w=canvas.width,h=canvas.height
  ctx.setTransform(1,0,0,1,0,0)
  ctx.fillStyle='#082d34';ctx.fillRect(0,0,w,h)
  const unit=Math.min(w/390,h/650)
  ctx.font='bold '+Math.round(26*unit)+'px sans-serif'
  ctx.textAlign='center';ctx.fillStyle='#ffd77e'
  ctx.fillText('夜市牌局',w/2,h*.48)
  ctx.fillStyle='#205257';ctx.fillRect(w*.27,h*.53,w*.46,4*unit)
  ctx.fillStyle='#fdbb4a';ctx.fillRect(w*.27,h*.53,w*.46*loaded/main.ASSETS.length,4*unit)
}
function fit() {
  const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
  const w=info.windowWidth,h=info.windowHeight
  let top=info.safeArea?info.safeArea.top:info.statusBarHeight||0
  const bottom=info.safeArea?Math.max(0,h-info.safeArea.bottom):0
  if(wx.getMenuButtonBoundingClientRect) {
    try {
      const button=wx.getMenuButtonBoundingClientRect()
      if(button&&button.bottom>0&&button.bottom<h*.25)top=Math.max(top,button.bottom+4)
    }catch(_){}
  }
  game.resize(w,h,Math.min(2.5,info.pixelRatio||1),top,bottom)
  if(!ready)loading()
}
function match(list) {
  if(!list)return null
  for(let i=0;i<list.length;i++)if((list[i].identifier==null?0:list[i].identifier)===finger)return list[i]
  return null
}
function read(t) {
  if (typeof t.clientX==='number')lastX=t.clientX
  if (typeof t.clientY==='number')lastY=t.clientY
}
wx.onTouchStart(e=>{
  if (!ready||finger!==null)return
  const t=(e.changedTouches&&e.changedTouches[0])||(e.touches&&e.touches[0])
  if(!t)return
  finger=t.identifier==null?0:t.identifier;read(t)
  game.down(lastX,lastY)
})
wx.onTouchMove(e=>{
  const t=match(e.changedTouches)||match(e.touches)
  if(!t)return
  read(t);game.move(lastX,lastY)
})
wx.onTouchEnd(e=>{
  if(finger===null)return
  const t=match(e.changedTouches)
  if(!t && match(e.touches))return
  if(t)read(t)
  finger=null;game.up(lastX,lastY)
})
function cancel(){finger=null;game.cancel()}
wx.onTouchCancel(cancel)
wx.onHide(()=>{visible=false;cancel();audio.show(false);if(ready)game.save()})
wx.onShow(()=>{visible=true;audio.show(true);game.dirty=true})
if(wx.onWindowResize)wx.onWindowResize(()=>{cancel();fit()})
function loop() {
  if(visible)game.frame(Date.now())
  requestAnimationFrame(loop)
}
function done() {
  loaded++
  if(loaded===main.ASSETS.length) {
    ready=true
    loop()
  } else loading()
}
fit()
main.ASSETS.forEach(key=>{
  const img=wx.createImage()
  img.onload=()=>{images[key]=img;done()}
  img.onerror=()=>{console.warn('场景资源加载失败',key);done()}
  img.src='assets/art/'+key+'.jpg'
})
