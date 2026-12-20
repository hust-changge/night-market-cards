const main=require('./main')
const audio=require('./sound')(()=>new (window.AudioContext||window.webkitAudioContext)())
const canvas=document.getElementById('game'),actions=document.getElementById('actions')
const status=document.getElementById('status')
const images={}
let pointer=null,controls=[],game
function regions(list,invoke) {
  controls=list
  const prev=document.activeElement && document.activeElement.dataset.key
  let focus
  const frag=document.createDocumentFragment()
  for(const area of list){
    if(area.key==='dimmer'||area.key==='dialog')continue
    const b=document.createElement('button')
    b.type='button';b.dataset.key=area.key;b.setAttribute('aria-label',area.label)
    b.style.cssText='left:'+area.x+'px;top:'+area.y+'px;width:'+area.w+'px;height:'+area.h+'px'
    b.onclick=()=>invoke(area.key)
    if(area.key===prev)focus=b
    frag.appendChild(b)
  }
  actions.textContent='';actions.appendChild(frag)
  if(focus)focus.focus({preventScroll:true})
}
function fit() {
  const bounds=canvas.getBoundingClientRect()
  const safe=getComputedStyle(document.getElementById('safe'))
  game.resize(bounds.width,bounds.height,window.devicePixelRatio||1,parseFloat(safe.paddingTop)||0,parseFloat(safe.paddingBottom)||0)
}
function play() {
  game=main.create({
    canvas,images,font:document.fonts&&document.fonts.check('20px NightMarketBrush')?'NightMarketBrush':'',
    get(key){try{return localStorage.getItem(key)}catch(_){return ''}},
    set(key,value){localStorage.setItem(key,value)},
    unlock:audio.unlock,play:audio.play,music:audio.music,
    buzz(){if(navigator.vibrate)navigator.vibrate(10)},regions
  })
  fit();status.hidden=true
  canvas.addEventListener('pointerdown',e=>{
    if(pointer!==null || e.button!==0)return
    if (document.activeElement && document.activeElement.blur)document.activeElement.blur()
    e.preventDefault()
    pointer=e.pointerId
    try{canvas.setPointerCapture(pointer)}catch(_){}
    game.down(e.clientX,e.clientY)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId===pointer)game.move(e.clientX,e.clientY)
    if(e.pointerType==='mouse'){
      const hover=controls.some(a=>a.key!=='dialog'&&a.key!=='dimmer'&&e.clientX>=a.x&&e.clientX<a.x+a.w&&e.clientY>=a.y&&e.clientY<a.y+a.h)
      canvas.style.cursor=hover?'pointer':'default'
    }
  })
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointer)return
    pointer=null;game.up(e.clientX,e.clientY)
  })
  const cancel=()=>{pointer=null;game.cancel()}
  canvas.addEventListener('pointercancel',cancel)
  window.addEventListener('blur',cancel)
  window.addEventListener('resize',()=>{cancel();fit()})
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
    if(e.target.tagName==='BUTTON' && ['Enter',' '].includes(e.key))return
    if(['Enter',' ','Escape','ArrowLeft','ArrowRight','Backspace','h','d','s','1','2','3','4','5','6','7','8'].includes(e.key)){
      e.preventDefault();game.pressKey(e.key)
    }
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancel();game.save()}
    audio.show(!document.hidden);game.dirty=true
  })
  function loop(t){if(!document.hidden)game.frame(t);requestAnimationFrame(loop)}
  requestAnimationFrame(loop)
}
const jobs=main.ASSETS.map(id=>new Promise(resolve=>{
  const img=new Image()
  img.onload=()=>{images[id]=img;resolve()}
  img.onerror=()=>{console.warn('无法加载',id);resolve()}
  img.src=resources[id]
}))
if(document.fonts)jobs.push(document.fonts.load('24px NightMarketBrush').catch(()=>{}))
Promise.all(jobs).then(play).catch(e=>{status.textContent='加载失败，请重新打开试玩文件';console.error(e)})
