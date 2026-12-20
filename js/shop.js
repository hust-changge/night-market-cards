'use strict'
const G=require('./game')
const { C,fmt,clamp }=require('./art')
const { NUM,STAGES,ITEMS }=require('./catalog')
const { bonus,link }=require('./links')
const { badge,slot }=require('./cards')

module.exports={
  draw_reward(){this.drawResult('reward')},
  draw_win(){this.drawResult('win')},
  draw_lost(){this.drawResult('lost')},
  drawResult(mode) {
    const p=this.art,H=this.h,r=this.r,s=G.stage(r),boss=G.isBoss(r)
    const won=mode==='win',lost=mode==='lost',over=lost||won
    const f=clamp((H-640)/235,0,1)
    const bY=H-75-f*8,h=186+f*62
    p.cover('market',0,-this.above,390,this.outerH,.49,.5)
    p.rect(0,-this.above,390,this.outerH,0,lost?'rgba(2,23,34,.74)':'rgba(3,20,31,.57)')
    this.sparks(0,0,390,H,40,.95)
    const color=lost?'#ffc8a3':C.bright
    const title=won?'五街通关':lost?'惜败收摊':boss?'首领已破':'顺利过摊'
    p.title(title,195,54+f*15,47+f*6,color,'center',325,'#582113')
    p.star(67,51+f*15,9,C.gold);p.star(324,51+f*15,9,C.gold)
    const y0=110+f*31,w=350
    p.rect(20,y0+4,w,h,14,'#341d16')
    p.clip(20,y0,w,h,14,()=>{
      p.cover(s.art,20,y0,w,h,.7,.5)
      p.rect(20,y0,w,h,0,p.grad(20,0,310,0,['rgba(3,19,31,.97)',[.45,'rgba(3,23,34,.68)'],'rgba(1,22,31,.02)']))
      p.rect(20,y0+h-49,w,49,0,p.vertical(y0+h-49,49,'rgba(2,20,31,0)','rgba(0,12,21,.93)'))
    })
    p.rect(20,y0,w,h,14,null,C.gold,1.5)
    p.label('第'+NUM[s.id]+'关 · '+s.place,37,y0+h*.17,14,C.milk,'left')
    p.title(boss?s.boss:'普通局',36,y0+h*.36,28,C.bright,'left',126,'#30221d')
    p.number(fmt(r.points),36,y0+h*.645,33,C.pearl,'left',134)
    p.label('目标  '+fmt(G.goal(r)),38,y0+h*.846,14,color,'left')
    const y=y0+h+16,height=bY-y-17
    p.panel(20,y,w,height,14,'#bd9151')
    if(over) {
      const msg=lost?'还差 '+fmt(G.goal(r)-r.points)+' 分': '灯火通明，五位首领皆已落败！'
      p.title(msg,195,y+height*.15,24,C.gold,'center',306)
      const stats=[['闯关总分',fmt(r.total)],['最高单手',fmt(r.peak)],['击败首领',Math.floor(r.won/2)+' / 5'],['触发组合',r.found.length+' 种']]
      stats.forEach((row,i)=>{
        const x=105+(i%2)*178,cy=y+height*(.37+Math.floor(i/2)*.25)
        p.txt(row[0],x,cy-11,12,C.muted,'bold');p.label(row[1],x,cy+10,19,C.milk)
      })
      p.divide(43,y+height*.77,304,'#5f765d')
      p.label('牌局回顾  ·  共出牌 '+r.hands+' 次',188,y+height*.882,14,C.gold,'center',264)
      p.icon('next',321,y+height*.88,16,C.gold)
      this.hit('review',30,y+height*.77,330,height*.23,()=>this.open('review'),'查看牌局回顾')
      this.btn('home',19,bY,112,51,'回首页',()=>this.home(),'ink',16)
      this.btn('primary',142,bY,229,51,'再来一局',()=>this.setup(),'gold',26,true)
    } else {
      p.coin(78,y+height*.18,14)
      p.title('获得 '+r.reward+' 枚铜钱',208,y+height*.18,26,C.gold,'center',218)
      p.txt('过关 +5'+(boss?'    首领 +2':'')+'    剩余出牌 +'+r.plays,195,y+height*.36,13,C.muted,'bold')
      p.ornament(44,y+height*.485,302,'#8d7647')
      const next=STAGES[Math.floor((r.round+1)/2)]
      p.label('下一局',41,y+height*.64,13,C.muted,'left')
      p.label((boss?'普通局 · '+next.place:'BOSS · '+next.boss),347,y+height*.64,16,C.milk,'right',225)
      const msg=boss?'下一街目标 '+fmt(next.goals[0])+' 分':next.rule
      p.rect(38,y+height*.745,314,height*.185,7,'rgba(3,23,29,.5)')
      p.label(msg,195,y+height*.837,14,boss?C.jade:C.gold,'center',300)
      this.btn('primary',45,bY,300,51,'逛逛夜市',()=>{G.visit(r);this.save();this.sound('buy')},'gold',26,true)
    }
  },
  draw_shop() {
    const p=this.art,H=this.h,r=this.r,shop=r.shop,q=clamp((H-640)/240,0,1)
    const h0=102+q*47,strip=44
    p.rect(0,-this.above,390,strip+this.above,0,'#082832')
    this.round('pause',27,22,'menu',()=>this.open('pause'),'菜单',15)
    p.label('第'+NUM[G.stage(r).id]+'关 · '+G.stage(r).place,55,22,14,C.milk,'left')
    this.wallet(337,22,r.coins)
    p.cover('vendor',0,strip,390,h0,.65,.47)
    p.rect(0,strip,200,h0,0,p.grad(0,0,200,0,['rgba(3,22,32,.83)','rgba(3,22,32,0)']))
    p.line([0,strip,390,strip],C.bronze,1);p.line([0,strip+h0,390,strip+h0],C.bronze,1.4)
    p.title('夜市小铺',16,strip+h0*.39,32,C.bright,'left',162,'#411d10')
    p.label(r.items.length<4?'先凑齐四件灵物吧':'强化底分和倍率吧',18,strip+h0*.71,13,C.milk,'left')
    const startY=strip+h0+9,slotH=54+q*18
    for(let i=0;i<4;i++) {
      slot(p,r.items[i],15+i*65,startY,56,slotH,false)
    }
    p.rect(277,startY,98,slotH,9,'#113c41','#508777',1)
    p.icon('book',326,startY+slotH*.3,22,C.gold)
    p.label('我的组合',326,startY+slotH*.74,13,C.milk)
    this.hit('equipped',12,startY,364,slotH,()=>this.open('equipment',{}),'查看已装备灵物')
    const y=startY+slotH+25+q*5
    p.label('今夜好物',16,y,16,C.bright,'left')
    p.txt('点选查看组合',94,y+1,12,C.muted,'normal','left')
    p.rect(267,y-14,108,29,9,this.pressed('refresh')?'#2b655e':'#0e3c42','#558475',1)
    p.icon('refresh',284,y,16,C.milk)
    p.label('换货',312,y+1,13,C.milk)
    p.coin(344,y,7);p.number(G.PRICE.refresh,360,y+.4,15,C.gold)
    this.hit('refresh',261,y-17,118,35,()=>{
      if(G.refresh(r)){this.sound('deal');this.save()}else this.toast('换货需要 2 枚铜钱')
    },'换货 2 铜钱')
    const btnY=H-66-q*11,boostH=60+q*22,boostY=btnY-boostH-13-q*3
    const rowY=y+22+q*4,rowH=(boostY-rowY-11-q*4)/3
    for(let i=0;i<3;i++) {
      const id=shop.stock[i],item=ITEMS[id],x=15,top=rowY+i*rowH,h=rowH-7
      if (!item) {
        p.rect(x,top,360,h,10,'rgba(2,20,28,.4)','#366862',1)
        p.label('已售出',195,top+h/2,14,C.muted)
        continue
      }
      p.panel(x,top,360,h,10,this.pressed('offer'+id)?C.gold:'#417773')
      const d=Math.min(58,h-12)
      badge(p,id,x+8,top+(h-d)/2,d)
      const tx=x+18+d,cy=top+h*.5
      p.label(item.name,tx,cy-11,16,C.milk,'left')
      p.txt(item.text,tx+42,cy-10,12.3,C.muted,'normal','left',136)
      p.label(bonus(item),tx,cy+12,13.3,C.jade,'left',154)
      p.rect(291,cy-16,70,32,9,r.coins>=G.PRICE.item?'#653b1c':'#143436',r.coins>=G.PRICE.item?'#cf9250':'#416362',1)
      p.coin(308,cy,9)
      p.number(G.PRICE.item,328,cy+.5,17,r.coins>=G.PRICE.item?C.bright:C.muted)
      p.icon('next',348,cy,14,C.milk)
      this.hit('offer'+id,15,top,360,h,()=>this.open('purchase',{item:id,replace:null}),'查看'+item.name+' 5铜钱')
    }
    for (let i=0;i<2;i++) {
      const kind=i?'mult':'chips',x=i?200:15,cost=G.PRICE[kind],sold=shop[kind],active=!sold&&r.coins>=cost
      const col=i?C.peach:C.jade
      p.rect(x,boostY,175,boostH,10,active?(i?'#522f29':'#104945'):'#11393b',active?col:'#45716b',1)
      p.label(i?'倍率 +1':'底分 +12',x+12,boostY+boostH*.34,15,sold?C.muted:col,'left')
      if (!sold) {
        p.coin(x+129,boostY+boostH*.33,8)
        p.number(cost,x+148,boostY+boostH*.33,17,active?C.gold:C.muted)
      } else p.label('已购',x+161,boostY+boostH*.34,12,C.muted,'right')
      p.txt('全牌型 · 已强化 +'+(i?r.boostMult:r.boostChips),x+12,boostY+boostH*.71,12,C.milk,'normal','left',154)
      this.hit('upgrade'+i,x,boostY,175,boostH,()=>{
        if (G.upgrade(r,kind)){this.save();this.sound('buy');this.toast('本次闯关所有牌型'+(i?'倍率 +1':'底分 +12'))}
        else this.toast(sold?'每次到店限购一次':'铜钱不足，过关可继续积攒')
      },(i?'倍率强化':'底分强化')+(sold?' 已购':' '+cost+'铜钱'))
    }
    const s=STAGES[Math.floor((r.round+1)/2)]
    const next=G.isBoss(r)?'前往'+s.place:'挑战'+s.boss
    this.btn('primary',15,btnY,360,48+q*5,next,()=>{
      if (r.items.length<4 && r.coins>=5 && shop.stock.length) this.open('leave')
      else this.leaveShop()
    },'gold',25,true)
  },
  leaveShop() {
    if (!G.next(this.r))return
    this.save();this.resume();this.sound(G.isBoss(this.r)?'boss':'deal')
  },
  draw_purchase(v) {
    const p=this.art,r=this.r,id=v.item,item=ITEMS[id],full=r.items.length===4
    const h=full?546:452
    const y=this.modal(item.name,h)
    badge(p,id,39,y+65,57,true)
    p.label(item.text,111,y+80,15,C.milk,'left',226)
    p.label(bonus(item),111,y+107,15,C.jade,'left',226)
    p.divide(42,y+137,306,'#8f7345')
    let start=y+149
    if(full) {
      p.label('灵物已满，点选要替换的一件',195,start+10,14,C.gold)
      r.items.forEach((k,i)=>{
        const x=51+i*74,sy=start+30
        slot(p,k,x,sy,61,65,k===v.replace)
        if(k===v.replace) {
          p.circle(x+52,sy+10,8,'#cf452b','#ffd06f',1);p.icon('close',x+52,sy+10,13,C.milk)
        }
        this.hit('replace'+i,x,sy,61,65,()=>{v.replace=k},'替换'+ITEMS[k].name)
      })
      start+=107
    }
    p.label(full&&v.replace===null?'可搭配的组合':'购入后可组成',42,start+9,14,C.bright,'left')
    p.txt('余额 '+r.coins+' 枚',345,start+9,13,C.muted,'bold','right')
    const pool=r.items.filter(x=>x!==v.replace)
    pool.forEach((other,i)=>{
      const combo=link(id,other),cy=start+43+i*42
      badge(p,other,41,cy-15,30)
      p.label(combo.name,81,cy-2,14,C.milk,'left',82)
      p.txt(combo.text,163,cy-9,11.8,C.muted,'bold','left',158)
      p.txt(bonus(combo),163,cy+9,11.8,C.jade,'bold','left',157)
      p.icon('next',338,cy,15,C.gold)
      this.hit('pair'+i,39,cy-19,311,39,()=>this.open('recipe',{combo,passive:true}),combo.name+'详情')
    })
    const allowed=(!full||v.replace!==null)&&r.coins>=G.PRICE.item
    const label=full&&v.replace!=null?'替换「'+ITEMS[v.replace].name+'」· 5 铜钱':'购入 · 5 铜钱'
    this.btn('primary',40,y+h-67,310,46,r.coins<5?'铜钱不足':label,()=>{
      if(r.coins<5){this.toast('还差 '+(5-r.coins)+' 枚铜钱');return}
      if(full&&v.replace===null){this.toast('先选中一件要替换的灵物');return}
      if(G.buyItem(r,id,v.replace)){this.back();this.save();this.sound('buy');this.toast('已装备「'+item.name+'」',1200,C.gold)}
    },allowed?'gold':'dim',17)
  }
}
