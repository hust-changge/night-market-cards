'use strict'
const G=require('./game')
const { Art,C,clamp,ease }=require('./art')
const { sorted,score }=require('./score')
const board=require('./board')
const pages=require('./pages')
const journal=require('./journal')
const WIDTH=390
const STORAGE='night-market-cards.1'
const ASSETS=['poster','market','cloth','boss1','boss2','boss3','boss4','boss5','charms','vendor']
const fullPages=['home','loadout','battle','shop','reward','lost','win','journal','rules','road','stats','review']

class Table {
  constructor(env) {
    this.env=env
    this.canvas=env.canvas
    this.ctx=this.canvas.getContext('2d')
    this.art=new Art(this.ctx,env.images||{},env.font)
    this.state=G.restore(this.env.get && this.env.get(STORAGE))
    this.scene='home'
    this.stack=[]
    this.hits=[]
    this.selected=[]
    this.fx=null
    this.note=null
    this.press=null
    this.time=0
    this.lastFrame=-1e10
    this.dealt=-10000
    this.dirty=true
    this.w=WIDTH
    this.h=750
    this.failedSave=false
    this.keySig=''
    this.ticks={};this.lastTap=-10000
  }
  get r() { return this.state.run }
  get prefs() { return this.state.settings }
  get top() { return this.stack[this.stack.length-1] }
  get main() { return this.scene==='home' ? 'home' : this.fx ? 'battle' : this.r.phase }
  get page() { return this.top ? this.top.id : this.main }
  get clock() { return this.prefs.motion ? this.time*.001 : 0 }
  resize(w,h,dpr,safeTop,safeBottom) {
    if (!w || !h) return
    const wide=w/h>.72
    const top=Math.max(0,safeTop||0), bottom=Math.max(0,safeBottom||0)
    const avail=Math.max(240,h-top-bottom)
    this.dpr=Math.min(3,Math.max(1,dpr||1),2048/Math.max(w,h))
    this.scale=Math.min(w/WIDTH,avail/(wide?750:640))
    this.h=clamp(avail/this.scale,640,910)
    this.outerW=w/this.scale;this.outerH=h/this.scale
    this.left=(this.outerW-WIDTH)*.5
    this.above=top/this.scale+Math.max(0,(avail/this.scale-this.h)*.5)
    this.capsuleLane=this.env.wechat && top/this.scale>=38
    this.below=this.outerH-this.h-this.above
    this.canvas.width=Math.round(w*this.dpr)
    this.canvas.height=Math.round(h*this.dpr)
    this.dirty=true;this.keySig=''
    this.cancel()
  }
  save() {
    try {
      if (this.env.set) this.env.set(STORAGE,JSON.stringify(this.state))
    } catch(e) {
      if (!this.failedSave) this.toast('本机存储暂不可用，退出前请留意进度')
      this.failedSave=true
    }
    this.dirty=true
  }
  sound(name,index) { if(this.prefs.sound && this.env.play)this.env.play(name,index||0) }
  buzz() { if(this.prefs.vibration && this.env.buzz)this.env.buzz() }
  open(id,data) {
    this.stack.push(Object.assign({id},data||{}))
    this.note=null;this.press=null;this.dirty=true
  }
  back() {
    if (this.stack.length) this.stack.pop()
    else if (this.main==='battle'||this.main==='shop') this.open('pause')
    else if (this.scene==='run') this.home()
    this.note=null;this.press=null;this.dirty=true
  }
  home() {
    this.selected=[];this.scene='home';this.stack=[];this.note=null;this.fx=null;this.press=null;this.dirty=true
    this.save()
  }
  setup(ids) { this.open('loadout',{ids:(ids||this.state.starter).slice()}) }
  start(ids) {
    if (!G.start(this.state,ids)) return
    this.resume();this.sound('deal');this.save()
  }
  resume() {
    if (!this.r) return
    this.scene='run';this.stack=[];this.fx=null;this.note=null;this.press=null
    this.selected=[];this.dealt=this.time;this.ticks={};this.dirty=true
    if (this.r.phase==='battle' && this.r.opening) this.open('intro')
  }
  toast(text,ms,tint) {
    this.note={text,from:this.time,until:this.time+(ms||1600),tint:tint||C.milk}
    this.dirty=true
  }
  toggle(id,select) {
    const i=this.selected.indexOf(id)
    if (i<0 && select!==false) {
      if (this.selected.length>=5) { this.toast('一手最多选 5 张牌');return }
      this.selected.push(id);this.sound('pick',this.selected.length)
    } else if (i>=0 && select!==true) {
      this.selected.splice(i,1);this.sound('drop')
    }
    this.ticks[id]=this.time
    this.lastTap=this.time;this.dirty=true
  }
  pickHint() {
    const best=G.hint(this.r)
    if (!best) {this.toast('每局可提示一次，下局恢复');return}
    this.selected=best.cards.slice();this.lastTap=this.time
    this.selected.forEach(id=>{this.ticks[id]=this.time})
    this.sound('hint');this.save()
    this.toast('已选当前手牌最高分，仍可调整',1300)
  }
  action(kind) {
    const ids=this.selected.slice()
    if (kind==='swap' && !this.r.swaps) {this.toast('本局换牌次数已用完');return}
    if (!ids.length) {this.toast('先点选 1 至 5 张手牌');return}
    const before=Object.assign({},this.r,{hand:this.r.hand.slice(),deck:this.r.deck.slice()})
    const result=kind==='play'?G.play(this.state,ids):G.swap(this.r,ids)
    if (!result) return
    this.fx={kind,before,ids,result,from:this.time,duration:this.prefs.motion?(kind==='play'?790:330):1}
    this.sound(kind);this.note=null;this.ticks={}
    if (kind==='play') this.buzz()
    this.save()
  }
  settle() {
    const fx=this.fx
    if (!fx) return
    this.fx=null;this.selected=[];this.dealt=-10000
    this.dirty=true
    if (this.r.phase==='reward'||this.r.phase==='win') this.sound('win')
    else if(this.r.phase==='lost')this.sound('lost')
    else if (fx.kind==='play') {
      if (fx.result.newLinks.length) {
        const n=fx.result.newLinks.length
        this.toast('点亮「'+fx.result.newLinks[0].name+'」'+(n>1?'等 '+n+' 种组合':''),1350,C.bright)
      }
      this.sound('points',fx.result.links.length)
    } else this.sound('deal')
  }
  hit(key,x,y,w,h,fn,label,data) {
    if (!this.interactive) return
    this.hits.push({key,x,y,w,h,fn,label:label||key,data})
  }
  target(x,y) {
    for (let i=this.hits.length-1;i>=0;i--) {
      const a=this.hits[i]
      if (x>=a.x && x<=a.x+a.w && y>=a.y && y<=a.y+a.h) return a
    }
    return null
  }
  xy(x,y) {return {x:x/this.scale-this.left,y:y/this.scale-this.above}}
  down(px,py) {
    if (this.env.unlock)this.env.unlock(this.prefs.music)
    if (this.fx) {this.settle();return}
    if (this.dirty) this.frame(this.time,true)
    const {x,y}=this.xy(px,py)
    if (x<0||x>this.w||y<(this.page==='home' && this.capsuleLane ? -this.above : 0)||y>this.h) return
    const a=this.target(x,y)
    this.press={x,y,key:a?a.key:'',origin:this.page,card:false}
    if (a && a.data && a.data.card!=null) {
      const id=a.data.card
      this.press.card=true
      this.press.mode=this.selected.indexOf(id)<0
      this.press.seen=[id]
      this.toggle(id,this.press.mode)
    }
    this.dirty=true
  }
  move(px,py) {
    const press=this.press
    if (!press) return
    const {x,y}=this.xy(px,py)
    const a=this.target(x,y)
    if (press.card && a && a.data && a.data.card!=null && press.seen.indexOf(a.data.card)<0) {
      press.seen.push(a.data.card);this.toggle(a.data.card,press.mode)
    }
    const crossed=!a || a.key!==press.key
    if (press.outside!==crossed) {press.outside=crossed;this.dirty=true}
  }
  up(px,py) {
    const press=this.press
    this.press=null;this.dirty=true
    if (!press || press.card || press.origin!==this.page) return
    const {x,y}=this.xy(px,py)
    if ((this.page==='journal'||this.page==='rules') && Math.abs(x-press.x)>55 && Math.abs(y-press.y)<65) {
      this.turnPage(x<press.x?1:-1);return
    }
    const a=this.target(x,y)
    if (a && a.key===press.key) this.invoke(a)
  }
  invoke(a) {
    if (!a || this.fx) return
    if (this.env.unlock)this.env.unlock(this.prefs.music)
    if (!(a.data && a.data.card!=null)) this.sound('tap')
    a.fn();this.dirty=true
  }
  pressKey(key) {
    if (this.fx) {this.settle();return}
    if (this.dirty)this.frame(this.time,true)
    if(key==='Escape') {
      if (this.page==='intro') this.invoke(this.hits.find(a=>a.key==='enter'))
      else if (this.selected.length && this.page==='battle') this.selected=[]
      else this.back()
      this.dirty=true;return
    }
    if (this.page==='battle' && /^[1-8]$/.test(key)) {
      const hand=sorted(this.r.hand,this.prefs.sort)
      this.invoke(this.hits.find(a=>a.key==='card'+hand[Number(key)-1]))
      return
    }
    if ((this.page==='journal'||this.page==='rules') && (key==='ArrowRight'||key==='ArrowLeft')) {
      this.turnPage(key==='ArrowRight'?1:-1);return
    }
    const map={Enter:'primary',' ':'primary',d:'swap',h:'hint',s:'sort',Backspace:'clear'}
    this.invoke(this.hits.find(a=>a.key===map[key] || (a.key==='enter' && key==='Enter')))
  }
  cancel() {this.press=null;this.dirty=true}
  pressed(key) {return !!(this.press && this.press.key===key && !this.press.outside)}
  btn(key,x,y,w,h,t,fn,style,size,brush) {
    const p=this.art
    const b=p.button(x,y,w,h,style||'gold',this.pressed(key))
    if (brush) p.title(t,x+w/2,b.y,size||24,b.text,'center',w-(w>150?50:14))
    else p.label(t,x+w/2,b.y,size||16,b.text,'center',w-16)
    this.hit(key,x,y-1,w,h+6,fn,t)
  }
  round(key,x,y,icon,fn,description,r) {
    const p=this.art,d=r||17
    p.circle(x,y+1.7,d,'#031c25')
    p.circle(x,y,d,this.pressed(key)?C.teal:'rgba(5,38,47,.91)','#b99556',1.1)
    p.icon(icon,x,y,d*1.23,C.bright)
    this.hit(key,x-d-4,y-d-4,d*2+8,d*2+8,fn,description)
  }
  pageTitle(name,sub,icon) {
    const p=this.art
    this.round('back',30,30,'back',()=>this.back(),'返回')
    p.title(name,195,30,30,C.bright,'center',238,'#06222a')
    if (sub) p.txt(sub,195,61,13,C.muted,'normal','center',350)
    if(icon)this.round('info',360,30,icon,()=>this.open('rules',{tab:0,index:0}),'玩法说明')
  }
  backdrop() {
    const p=this.art
    const x=-this.left,y=-this.above
    p.rect(x,y,this.outerW,this.outerH,0,'#041822')
    if (this.left>.4) {
      p.cover('market',x,y,this.outerW,this.outerH)
      p.rect(x,y,this.outerW,this.outerH,0,'rgba(2,17,28,.57)')
      for(let side=0;side<2;side++) {
        const span=Math.min(200,this.left)
        p.rect(side?390:-span,y,span,this.outerH,0,p.grad(side?390:0,0,side?390+span:-span,0,['rgba(1,12,23,.83)','rgba(2,16,28,.01)']))
      }
      this.sparks(x,y,this.outerW,this.outerH,42,.54)
    }
    p.cover('cloth',0,y,390,this.outerH)
    p.rect(0,y,390,this.outerH,0,'rgba(0,21,32,.17)')
  }
  sparks(x,y,w,h,num,opacity) {
    if(!this.prefs.motion)return
    const p=this.art,c=p.c,t=this.clock
    c.save()
    for(let i=0;i<num;i++) {
      const fx=(.3+i*.6180339)%1,fy=((i*.381+1-t*(.014+i%4*.004))%1+1)%1
      const a=(.52+.48*Math.sin(i*7+t*2))*Math.sin(Math.PI*fy)*opacity
      c.globalAlpha=clamp(a,0,1)
      const px=x+w*fx+Math.sin(t+i)*4,py=y+h*fy
      if(i%4===0)p.star(px,py,2.4+i%3,C.bright)
      else p.circle(px,py,1+i%3*.38,i%3?C.gold:'#ff7846')
    }
    c.restore()
  }
  frame(ts,force) {
    this.time=ts
    const dt=ts-this.lastFrame
    const moving=this.fx || ts-this.dealt<450 || ts-this.lastTap<300
    if (!force && !this.dirty && !this.note && !moving) {
      const animate=this.left>.4 || ['home','reward','win','lost','battle'].indexOf(this.page)>=0
      if (!this.prefs.motion || !animate || dt<(this.page==='home'?33:100)) return
    }
    if (!force && !this.dirty && dt<(moving?15:32)) return
    if (this.fx && ts-this.fx.from>=this.fx.duration) this.settle()
    if (this.note && ts>=this.note.until) this.note=null
    this.lastFrame=ts;this.dirty=false;this.hits=[]
    const c=this.ctx,p=this.art,k=this.scale*this.dpr
    c.setTransform(k,0,0,k,k*this.left,k*this.above)
    c.lineCap='round';c.lineJoin='round'
    this.backdrop()
    c.save();p.path(0,-this.above,390,this.outerH,0);c.clip()
    const layers=[{id:this.main}].concat(this.stack)
    let first=layers.length-1
    while (first>0 && fullPages.indexOf(layers[first].id)<0) first--
    for(let j=first;j<layers.length;j++) {
      const layer=layers[j]
      this.interactive=!this.fx && j===layers.length-1
      c.save()
      if (j!==first) p.rect(0,-this.above,390,this.outerH,0,'rgba(1,13,23,.76)')
      this['draw_'+layer.id](layer)
      c.restore()
    }
    if (this.note) {
      const n=this.note
      const a=this.prefs.motion?Math.min(ease((ts-n.from)/160),clamp((n.until-ts)/180,0,1)):1
      const y=this.page==='battle'?this.layout().rule+1:this.h*.13
      const w=Math.min(364,Math.max(146,n.text.length*14+32))
      c.save();c.globalAlpha=a
      p.rect(195-w/2,y,w,32,15,'#071f28',C.bronze,1.1)
      p.label(n.text,195,y+16,13,n.tint,'center',w-16);c.restore()
    }
    c.restore()
    if (this.left>1) {
      for (const x of [-1.3,391.3]) {
        p.rect(x-.8,-this.above,1.6,this.outerH,0,'#e2b260')
        p.rect(x+(x<0?-4.5:4),-this.above,.6,this.outerH,0,'#846637')
      }
    }
    if (this.env.regions) {
      const sig=this.page+this.hits.map(a=>a.key+a.label).join(',')
      if(sig!==this.keySig) {
        this.keySig=sig
        this.env.regions(this.hits.map(a=>({
          key:a.key,label:a.label,x:(a.x+this.left)*this.scale,y:(a.y+this.above)*this.scale,
          w:a.w*this.scale,h:a.h*this.scale
        })),key=>this.invoke(this.hits.find(a=>a.key===key)))
      }
    }
  }
}
Object.assign(Table.prototype,board,pages,journal)
module.exports={ create:env=>new Table(env), ASSETS, STORAGE }
