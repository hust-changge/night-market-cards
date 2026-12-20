'use strict'
const G=require('./game')
const { C,fmt,clamp }=require('./art')
const { NUM,ITEMS,HANDS,RANKS }=require('./catalog')
const { linksFor,bonus }=require('./links')
const { mark,small,badge,slot }=require('./cards')
const { score }=require('./score')

module.exports={
  modal(title,h,locked) {
    const p=this.art,y=(this.h-h)*.5
    p.rect(18,y+6,354,h,18,'rgba(0,10,19,.65)')
    p.rect(18,y,354,h,18,p.vertical(y,h,'#12484b',[.25,'#0e373f'],'#082832'),'#efbf70',1.5)
    p.rect(22,y+4,346,h-8,15,null,'#586d58',.9)
    if (!locked) {
      this.hit('dimmer',0,0,390,this.h,()=>this.back(),'关闭对话框')
      this.hit('dialog',18,y,354,h,()=>{},'对话框')
    }
    const span=Math.min(185,title.length*26)
    p.star(195-span*.5-13,y+33,5.8,C.gold);p.star(195+span*.5+13,y+33,5.8,C.gold)
    p.title(title,195,y+33,26,C.bright,'center',187,'#082128')
    if (!locked)this.round('close',342,y+30,'close',()=>this.back(),'关闭',13.6)
    return y
  },
  draw_pause() {
    const p=this.art,inGame=this.scene==='run'
    const h=inGame?474:414,y=this.modal(inGame?'牌局暂停':'游戏设置',h)
    const modes=[['sound','游戏音效','出牌、得分与提示音'],['music','夜市小调','轻柔的五声音阶伴奏'],['vibration','出牌振动','支持振动的设备生效'],['motion','动态效果','发牌、飘光与得分动画']]
    modes.forEach((a,i)=>{
      const on=this.prefs[a[0]],cy=y+89+i*59
      if(i)p.line([42,cy-29,348,cy-29],'#31555a',.9)
      p.label(a[1],46,cy-9,15,C.milk,'left')
      p.txt(a[2],46,cy+12,12,C.muted,'normal','left')
      p.rect(279,cy-13,64,27,14,on?'#178878':'#233c44',on?'#96d9bb':'#5b7974',1)
      p.circle(on?329:293,cy+.4,10,on?'#ffe196':'#8ea9a4')
      p.label(on?'开':'关',on?298:323,cy+.5,12,on?C.pearl:C.muted)
      this.hit(a[0],37,cy-26,316,53,()=>{
        this.prefs[a[0]]=!on
        if (a[0]==='music' && this.env.music)this.env.music(!on)
        if (a[0]==='sound' && !on)this.sound('points')
        if (a[0]==='vibration' && !on)this.buzz()
        this.save()
      },a[1]+(on?' 已开':' 已关'))
    })
    const y0=y+304
    if(inGame) {
      this.btn('rules',37,y0,151,41,'玩法说明',()=>this.open('rules',{index:0,tab:1}),'ink',15)
      this.btn('journal',201,y0,151,41,'组合图鉴',()=>this.open('journal',{index:0,filter:-1,mode:0,passive:true}),'ink',15)
      const review=this.r.records.length>0
      p.txt(this.failedSave?'暂时无法保存游戏进度':review?'进度已保存  ·  查看牌局回顾  ›':'进度会自动保存在本机',195,y0+70,13,review?C.gold:this.failedSave?C.peach:C.muted)
      if(review)this.hit('review',55,y0+50,280,39,()=>this.open('review'),'牌局回顾')
      this.btn('home',37,y0+97,112,48,'回首页',()=>this.home(),'ink',15)
      this.btn('primary',160,y0+97,192,48,'继续牌局',()=>this.back(),'gold',23,true)
    } else {
      p.txt(this.failedSave?'本机存储暂不可用':'单机游玩 · 进度保存在本机',195,y0+2,12,C.muted)
      this.btn('primary',60,y0+35,270,49,'完成',()=>this.back(),'gold',24,true)
    }
  },
  draw_confirm(v) {
    const p=this.art,y=this.modal('开启新牌局',249)
    p.label('当前闯关进度会被替换',195,y+88,17,C.milk)
    p.txt('已点亮的组合和历史战绩会保留。',195,y+122,13,C.muted)
    this.btn('cancel',39,y+174,128,48,'取消',()=>this.back(),'ink',16)
    this.btn('primary',179,y+174,171,48,'重新开局',()=>this.start(v.ids),'red',17)
  },
  draw_leave() {
    const p=this.art,y=this.modal('还有灵物空位',270)
    p.label('花 5 枚铜钱就能再添一件灵物',195,y+88,16,C.milk)
    p.txt('凑满四件时，每手最多触发六种组合。',195,y+119,13,C.muted)
    p.txt('未花的铜钱也能留到下一家小铺。',195,y+143,13,C.muted)
    this.btn('cancel',39,y+193,158,48,'继续逛逛',()=>this.back(),'gold',16)
    this.btn('primary',209,y+193,141,48,'直接出发',()=>this.leaveShop(),'ink',16)
  },
  draw_intro() {
    const r=this.r,s=G.stage(r)
    const p=this.art,h=454,y=this.modal('首领挑战',h,true)
    p.clip(32,y+64,326,143,10,()=>{
      p.cover(s.art,32,y+64,326,143,.69,.48)
      p.rect(32,y+64,231,143,0,p.grad(32,0,253,0,['rgba(2,18,29,.95)','rgba(2,18,29,0)']))
    })
    p.rect(32,y+64,326,143,10,null,C.bronze,1.2)
    p.label('第'+NUM[s.id]+'关 · '+s.place,45,y+95,13,C.milk,'left')
    p.title(s.boss,44,y+134,29,C.bright,'left',132,'#341e11')
    p.label('目标 '+fmt(G.goal(r))+' 分',46,y+175,14,C.milk,'left')
    p.txt('“'+s.line+'”',195,y+232,13.8,C.milk,'bold','center',306)
    p.ornament(42,y+255,306,'#8f7448')
    p.label(s.skill+'  ·  '+s.rule,195,y+287,15.5,s.color,'center',301)
    p.txt(s.tip,195,y+318,13.4,C.muted,'normal','center',300)
    p.label('出牌 '+r.plays+' 次     换牌 '+r.swaps+' 次',195,y+349,13,C.milk)
    this.btn('enter',40,y+382,310,48,r.opening?'迎战'+s.boss:'返回牌桌',()=>{
      if(r.opening){r.opening=false;this.dealt=this.time}
      this.back();this.save();this.sound('deal')
    },'red',24,true)
  },
  draw_deck() {
    const p=this.art,r=this.r,h=424,y=this.modal('剩余牌堆',h)
    p.label('还可抽 '+r.deck.length+' 张  ·  未显示抽取顺序',195,y+76,13,C.muted)
    for(let i=0;i<4;i++) {
      const cy=y+119+i*49
      const color=i%2?'#ef5144':'#143141'
      p.rect(32,cy-19,326,38,7,'#143f44')
      p.circle(50,cy,12,'#ffe8ba')
      mark(p,i,50,cy,16,color)
      for(let j=0;j<13;j++) {
        const id=i*13+j,x=68+j*21.8
        const avail=r.deck.indexOf(id)>=0,held=r.hand.indexOf(id)>=0
        const bg=avail?'#ffefcf':held?'#427d72':'#0b303a'
        p.rect(x,cy-14,19.6,28,4,bg,held?'#78d8b8':null,1)
        p.label(RANKS[j],x+9.8,cy+.75,12,avail?color:held?'#dcffed':'#65817d','center',18)
      }
    }
    const keys=[['牌堆 '+r.deck.length,'#ffefcf'],['手中 '+r.hand.length,'#68bda1'],['已用 '+r.used.length,'#426264']]
    keys.forEach((row,i)=>{
      const x=57+i*102
      p.rect(x,y+303,10,14,2,row[1])
      p.txt(row[0],x+17,y+310,12,C.milk,'bold','left')
    })
    this.btn('primary',51,y+355,288,44,'返回牌桌',()=>this.back(),'gold',21,true)
  },
  draw_equipment(v) {
    const p=this.art,r=this.r,pool=linksFor(r.items)
    const preview=this.selected.length && r.phase==='battle'?score(r,this.selected):null
    const h=clamp(305+pool.length*46,375,591)
    const y=this.modal('本局灵物',h)
    const focus=v.focus==null?r.items[0]:v.focus
    const item=ITEMS[focus]
    const total=r.items.length
    r.items.forEach((id,i)=>{
      const x=195-total*39+8+i*78
      slot(p,id,x,y+65,62,66,id===focus)
      this.hit('item'+i,x-2,y+63,66,70,()=>{v.focus=id},ITEMS[id].name)
    })
    p.label(item.text+'    '+bonus(item),195,y+155,13.3,C.milk,'center',307)
    p.divide(42,y+178,306,'#847c55')
    p.label('可用组合  '+pool.length,42,y+200,14,C.gold,'left')
    p.txt(preview?'金色表示本手触发':'点开查看触发条件',348,y+200,12,C.muted,'normal','right')
    pool.forEach((combo,i)=>{
      const cy=y+234+i*46,on=preview && preview.links.some(l=>l.id===combo.id)
      p.rect(36,cy-20,318,40,7,on?'#624022':'#113f43',on?'#c99351':null)
      badge(p,combo.a,40,cy-14,28)
      badge(p,combo.b,71,cy-14,28)
      p.label(combo.name,106,cy,13.4,on?C.bright:C.milk,'left')
      p.txt(combo.text,171,cy-8.5,11.6,on?C.bright:C.muted,'bold','left',158)
      p.txt(bonus(combo),171,cy+8.5,11.6,C.jade,'normal','left',158)
      p.icon('next',341,cy,15,C.muted)
      this.hit('recipe'+i,36,cy-20,318,40,()=>this.open('recipe',{combo,passive:true}),combo.name)
    })
    p.txt('全牌型强化    底分 +'+r.boostChips+'     倍率 +'+r.boostMult,195,y+h-64,12,C.muted,'bold')
    p.label('所有组合各自判定，可同时触发',195,y+h-33,13,C.jade)
  },
  draw_breakdown(view) {
    const p=this.art,r=view.record||this.r,v=score(r,view.record?r.cards:this.selected)
    if(!v)return
    const def=HANDS[v.type],rows=[
      [v.name,def.chips,def.mult,C.milk],
      ['计分牌 ×'+v.core.length,v.cardChips,0,C.milk]
    ]
    if (r.boostChips||r.boostMult)rows.push(['夜市强化',r.boostChips,r.boostMult,C.milk])
    for(const t of v.items)rows.push([t.name,t.chips,t.mult,C.jade])
    for(const l of v.links)rows.push([l.name,l.chips,l.mult,C.gold])
    const step=clamp((this.h-287)/rows.length,24,29)
    const h=246+rows.length*step
    const y=this.modal(view.record?'最高分手牌':'计分明细',h)
    v.cards.forEach((id,i)=>{
      const x=195-v.cards.length*20+i*40+4
      small(p,id,x,y+62,32,43)
      if(v.core.indexOf(id)>=0)p.rect(x+1,y+111,30,3,1.5,C.gold)
    })
    p.txt('金线为计分牌，所有选牌都参与组合判定',195,y+133,12,C.muted)
    p.divide(42,y+152,306,'#8a7148')
    rows.forEach((row,i)=>{
      const cy=y+166+i*step
      p.label(row[0],44,cy,13.7,row[3],'left')
      p.txt(row[1]?'底分 +'+row[1]:'—',231,cy,13,row[1]?C.jade:C.line,'bold','right')
      p.txt(row[2]?'倍率 +'+row[2]:'—',344,cy,13,row[2]?C.peach:C.line,'bold','right')
    })
    p.divide(42,y+h-78,306,'#8a7148')
    p.label(v.chips+' × '+v.mult+(v.debuff?' ÷ 2':'')+' = '+fmt(v.total),195,y+h-51,21,C.gold)
    p.txt(v.debuff?v.debuff+'生效，得分减半并向下取整':view.record?G.stage(r).place+' · '+(G.isBoss(r)?G.stage(r).boss:'普通局')+'   本场 '+fmt(r.points)+' 分':'所有选牌都可参与灵物和组合判定',195,y+h-23,12,v.debuff?C.peach:C.muted)
  }
}
