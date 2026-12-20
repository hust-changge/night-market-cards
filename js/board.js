'use strict'
const { C,PI,TAU,clamp,lerp,ease,fmt }=require('./art')
const { NUM, HANDS, ITEMS }=require('./catalog')
const { linksFor,bonus }=require('./links')
const { card,slot }=require('./cards')
const { score, sorted, cardName }=require('./score')
const G=require('./game')

module.exports={
  layout() {
    const H=this.h,q=clamp((H-640)/240,0,1)
    const top=44+q*9,hero=124+q*48,rule=top+hero,ruleH=30+q*8
    const itemY=rule+ruleH+4+q*6,itemH=56+q*23
    const panel=itemY+itemH+7+q*5,panelH=64+q*23
    const grid=panel+panelH+13+q*7,buttonH=50+q*12,buttons=H-buttonH-14-q*8
    const toolY=buttons-27-q*6,end=toolY-22-q*4,gap=13+q*3
    const ch=(end-grid-gap)/2
    return {q,top,hero,rule,ruleH,itemY,itemH,panel,panelH,grid,buttonH,buttons,toolY,end,gap,ch}
  },
  wallet(x,y,n) {
    const p=this.art
    p.rect(x-32,y-13,66,26,13,'rgba(4,25,32,.75)','#776340',1)
    p.coin(x-18,y,9.2);p.number(n,x+10,y+.5,18,C.gold,'center',32)
  },
  progress(x,y,w,h,value,color) {
    const p=this.art
    p.rect(x,y,w,h,h*.5,'#051c24','#8a7447',1)
    const fill=clamp(value,0,1)*(w-4)
    if (fill>0) {
      p.rect(x+2,y+2,fill,h-4,(h-4)*.5,p.vertical(y+2,h-4,C.bright,color||'#ff9848'))
      if(fill>10)p.star(x+fill-1,y+h/2,h*.58,'#fff2c4')
    }
  },
  draw_battle() {
    const p=this.art,c=p.c,L=this.layout(),fx=this.fx
    const r=fx?fx.before:this.r,s=G.stage(r),boss=G.isBoss(r)
    const prog=fx?clamp((this.time-fx.from)/fx.duration,0,1):0
    const target=G.goal(r)
    const points=fx?Math.round(lerp(r.points,this.r.points,ease((prog-.32)/.55))):r.points
    const hand=sorted(r.hand,this.prefs.sort),selection=fx?fx.ids:this.selected
    const value=selection.length?score(r,selection):null
    const pool=linksFor(r.items)
    const lit=value?value.links.length:0
    const Lmid=L.top*.5
    p.rect(0,-this.above,390,L.top+this.above,0,p.vertical(0,L.top,'#06272d','#0a3138'))
    this.round('pause',27,Lmid,'menu',()=>this.open('pause'),'菜单',15.7)
    // 五枚关卡印记。点击打开本局路线。
    p.line([70,Lmid,225,Lmid],'#41635c',2.4)
    if(s.id)p.line([70,Lmid,70+s.id*39,Lmid],C.gold,2)
    for(let i=0;i<5;i++) {
      const x=70+i*39,y=Lmid,on=i===s.id,done=i<s.id
      if (on) {
        p.circle(x,y,15,null,'#b78b44',.9)
        p.circle(x,y,12,p.vertical(y-12,24,'#ffed99','#f4a033'),'#ffe6a6',1.2)
        p.number(i+1,x,y+1,19,'#662716')
      } else {
        p.circle(x,y,10,done?'#9d5026':'#0d3740',done?C.gold:'#54746e',1.25)
        if(done)p.icon('check',x,y,13,C.gold)
        else p.number(i+1,x,y+.3,14,'#9bbcb2')
      }
    }
    this.hit('route',49,0,198,L.top,()=>this.open('road'),'查看五关路线')
    this.wallet(299,Lmid,r.coins)
    this.round('rules',361,Lmid,'help',()=>this.open('rules',{tab:0,index:0}),'牌型与玩法',15.7)
    // 场景左侧专门留给得分，右侧是守关角色。
    const y=L.top,h=L.hero
    p.cover(s.art,0,y,390,h,.72,.47)
    p.rect(0,y,390,h,0,p.grad(0,0,265,0,['rgba(5,21,32,.93)',[.51,'rgba(4,21,30,.75)'],'rgba(1,19,28,.01)']))
    p.rect(0,y+h-28,390,28,0,p.vertical(y+h-28,28,'rgba(8,29,31,0)','rgba(3,19,29,.42)'))
    p.line([0,y,390,y],'#c49650',1.4)
    p.line([0,y+h,390,y+h],boss?'#e48f45':'#bd975a',1.3)
    const tagY=y+h*.158
    p.rect(16,tagY-10,53,20,5,boss?'#b93625':'#11655c',boss?'#fbb678':'#70baa7',1)
    p.label(boss?'BOSS':'普通局',42.5,tagY+1,11.5,boss?'#fff1c6':'#deffe3')
    p.label('第'+NUM[s.id]+'关'+(boss?' · '+s.place:''),78,tagY+.6,12.5,C.milk,'left',127)
    p.title(boss?s.boss:s.place,15,y+h*.397,34+4*L.q,'#ffeaac','left',175,'#351d16')
    const unitY=y+h*.68
    const offset=p.number(fmt(points),16,unitY,30+L.q*3,C.pearl,'left',89)
    p.txt('/ '+fmt(target),23+offset,unitY+2,16,C.gold,'bold','left',79)
    this.progress(17,y+h*.835,165,11,points/target,boss?C.red:'#f7a331')
    if(value && points<target && !fx) {
      const end=Math.min(1,(points+value.total)/target)
      const w=161*(end-points/target)
      p.rect(19+161*(points/target),y+h*.835+2,w,7,3.5,'rgba(134,250,198,.67)')
    }
    this.sparks(200,y,180,h,9,.67)
    this.hit('stage',0,y,390,h,()=>this.open(boss?'intro':'road'),boss?'查看首领规则':'关卡路线')
    const ry=L.rule+L.ruleH/2
    p.rect(0,L.rule+1,390,L.ruleH-1,0,boss?'rgba(90,29,23,.94)':'rgba(3,36,40,.82)')
    if (boss) {
      const msg=s.rule+(s.id===2 && r.lastType>=0?' · 上手'+HANDS[r.lastType].name:'')
      p.label(s.skill,18,ry,13,C.gold,'left')
      p.diamond(58,ry,2.7,C.bronze);p.label(msg,70,ry,13,C.milk,'left',304)
    } else {
      p.icon('spark',24,ry,17,C.gold)
      const first=r.round===0 && r.lastType===-1
      let line='达到目标分，下一局挑战「'+s.boss+'」'
      if(lit) {
        const sums=value.links.reduce((t,l)=>({chips:t.chips+l.chips,mult:t.mult+l.mult}),{chips:0,mult:0})
        line=value.links[0].name+(lit>1?' 等 '+lit+' 组':'')+'  ·  '+bonus(sums)
      } else if(pool.length===1 && (value||first)) {
        const pair=new Set(hand.map(card=>card%13)).size<hand.length
        line=!value && pair && pool[0].no===1?'试试选一对，再添牌凑齐红黑两色':pool[0].name+'  ·  '+pool[0].text+' 可触发'
      } else if(value)line='还没触发组合，点这里查看条件'
      p.label(line,40,ry+.3,13,lit?C.bright:C.milk,'left',320)
      p.icon('next',369,ry,14,C.muted)
      this.hit('learn',0,L.rule,390,L.ruleH,()=>value?this.open('equipment'):this.open('rules',{tab:1,index:0}),value?'查看组合条件':'新手指引')
    }
    // 灵物激活时亮起金边，组合入口始终显示本局可用的配方数量。
    for(let i=0;i<4;i++) {
      const item=r.items[i],x=14+i*68
      const glow=value && value.items.some(t=>t.id===item)
      slot(p,item,x,L.itemY,60,L.itemH,glow)
      this.hit('slot'+i,x,L.itemY,60,L.itemH,()=>{
        if(item==null)this.toast('过局后可在夜市商店购买灵物')
        else this.open('equipment',{focus:item})
      },item==null?'灵物空位':ITEMS[item].name)
    }
    const lx=288, ly=L.itemY
    p.rect(lx,ly+2,88,L.itemH,8,'#062128')
    p.rect(lx,ly,88,L.itemH,8,lit?'#67331c':'#123c40',lit?C.gold:'#568278',1.2)
    p.icon('book',lx+44,ly+L.itemH*.316,Math.min(26,L.itemH*.39),lit?C.gold:'#f3d391')
    p.label(value?'组合 '+lit+'/'+pool.length:'组合 ×'+pool.length,lx+44,ly+L.itemH*.73,13.5,lit?C.bright:C.milk)
    this.hit('links',lx,ly,88,L.itemH,()=>this.open('equipment',{}),'本局灵物组合')
    this.scoreBar(L,value,r)
    const cellW=82,x0=16,step=92
    const picking=[]
    for(let i=0;i<hand.length;i++) {
      const id=hand[i],x=x0+(i%4)*step,y0=L.grid+Math.floor(i/4)*(L.ch+L.gap)
      const on=selection.indexOf(id)>=0,core=value && value.core.indexOf(id)>=0
      this.hit('card'+id,x-3,y0-8,cellW+6,L.ch+12,()=>this.toggle(id),cardName(id)+(on?' 已选':''),{card:id})
      if (fx && on) {picking.push({x,y:y0-6,id,core});continue}
      const lift=on?6:0,dt=this.time-this.dealt
      const entered=this.prefs.motion?ease((dt-i*22)/230):1
      const motion=this.prefs.motion && this.ticks[id]!=null?Math.max(0,1-(this.time-this.ticks[id])/128):0
      const yCard=y0-lift+(on?6:-6)*motion+(1-entered)*18
      if (entered<1) {c.save();c.globalAlpha=entered}
      card(p,id,x,yCard,cellW,L.ch,on,core)
      if (entered<1)c.restore()
    }
    // 牌堆、排序、一次提示、清空。
    const tools=[
      ['deck','deck','牌堆 '+r.deck.length,()=>this.open('deck')],
      ['sort','sort',this.prefs.sort?'按点数':'按花色',()=>{this.prefs.sort=1-this.prefs.sort;this.save()}],
      ['hint','idea',r.hint?'提示 1':'已提示',()=>this.pickHint()],
      ['clear','clear','清空',()=>{this.selected=[];this.dirty=true}]
    ]
    tools.forEach((a,i)=>{
      const x=12+i*92,y=L.toolY
      if (i>0)p.line([x,y-7,x,y+7],'rgba(188,214,173,.32)',1)
      if (this.pressed(a[0]))p.rect(x+2,y-16,88,32,9,'#135759')
      const lit=i===2 && r.hint
      const ink=lit?C.gold:i===2||i===3&&!selection.length?'#8fb3aa':'#dcedd8'
      p.icon(a[1],x+(i===3?25:17),y,18.5,ink)
      p.label(a[2],x+(i===3?58:55),y+1,13,ink)
      this.hit(a[0],x,y-18,92,37,a[3],a[2])
    })
    for(let i=0;i<2;i++) {
      const key=i?'primary':'swap',x=i?180:14,w=i?196:154,n=i?r.plays:r.swaps
      const style=!n?'dim':i?'gold':'jade',txt=i?'出牌':'换牌'
      const b=p.button(x,L.buttons,w,L.buttonH,style,this.pressed(key))
      p.title(txt,x+w*.39,b.y,27+2*L.q,b.text)
      p.rect(x+w*.60,b.y-12,39,24,7,i?'#a4471c':'#075056')
      p.label(n+'次',x+w*.60+19.5,b.y+.7,13,n?'#fff4cd':'#8caaa1')
      this.hit(key,x,L.buttons-2,w,L.buttonH+8,()=>this.action(i?'play':'swap'),txt+' 剩余'+n+'次')
    }
    if (fx) this.drawFlight(fx,prog,picking,L)
  },
  scoreBar(L,v,r) {
    const p=this.art,y=L.panel,h=L.panelH,mid=y+h/2
    const ready=v && r.points+v.total>=G.goal(r)
    p.rect(13,y+2,364,h,10,'#03252b')
    p.rect(13,y,364,h,10,p.vertical(y,h,'#0a2d37','#06262f'),ready?C.gold:'#49807a',1.15)
    p.line([123,y+11,123,y+h-11],'#31535a',1)
    const primary=v?v.name:'选择手牌'
    p.title(primary,68,mid-9,v&&v.name.length>4?20:22,v?C.bright:C.milk,'center',100)
    p.txt(v?(v.debuff?v.debuff+' · 减半':v.cards.length+' / 5 张已选'):'每手 1 至 5 张',68,mid+14,11.5,v&&v.debuff?C.peach:C.muted,'bold')
    const labelY=mid-h*.206,numberY=mid+h*.135
    p.label('底分',159,labelY,11.7,C.jade)
    p.label('倍率',229,labelY,11.7,C.peach)
    const small=v&&v.debuff
    p.label(ready?'可过关':small?'折后得分':'预计得分',317,labelY,12,ready?C.gold:C.milk)
    p.number(v?v.chips:0,159,numberY,25+L.q*2,C.jade,'center',51)
    p.txt('×',195,numberY,18,C.muted,'bold')
    p.number(v?v.mult:0,229,numberY,25+L.q*2,C.peach,'center',48)
    p.txt('=',260,numberY,17,C.muted,'bold')
    p.number(v?fmt(v.total):0,318,numberY,27+L.q*3,ready?C.bright:C.gold,'center',84)
    p.icon('next',366,mid,12,'#80a39a')
    this.hit('breakdown',13,y,364,h,()=>v?this.open('breakdown'):this.open('rules',{tab:0,index:0}),v?'计分明细 '+v.total:'查看计分规则')
  },
  drawFlight(fx,t,flies,L) {
    const p=this.art,c=p.c
    const play=fx.kind==='play',v=fx.result
    const push=ease(t/(play ? .6 : 1))
    flies.forEach((a,i)=>{
      const toX=play?54+64*i:405+i*7,toY=play?L.panel-18:L.grid+52
      const x=lerp(a.x,toX,push),y=lerp(a.y,toY,push)-Math.sin(PI*push)*27
      const sc=1-.45*push
      c.save();c.globalAlpha=1-push
      c.translate(x+41,y+L.ch/2);c.rotate((i-flies.length*.5)*push*.08);c.scale(sc,sc)
      card(p,a.id,-41,-L.ch*.5,82,L.ch,true,a.core)
      c.restore()
    })
    if (!play || t<.12)return
    const a=clamp((t-.1)/.16,0,1)*clamp((1-t)/.19,0,1)
    const cy=L.panel+L.panelH*.5+25-t*32
    c.save();c.globalAlpha=a
    p.rect(28,cy-50,334,105,18,'rgba(3,21,28,.98)',C.gold,1.6)
    p.rect(32,cy-46,326,97,15,null,'#6d623e',1)
    p.title(v.name,195,cy-29,20,C.milk)
    p.number('+'+fmt(v.total),195,cy+2,39,C.gold)
    const links=v.links.map(l=>l.name)
    const line=links.length?(links.length>2?links.slice(0,2).join(' · ')+' 等 '+links.length+' 组':links.join(' · ')):'底分 '+v.chips+' × 倍率 '+v.mult
    p.label(line,195,cy+34,13.5,v.links.length?C.bright:C.jade,'center',305)
    for(let i=0;i<26;i++) {
      const theta=TAU*i/26,radius=(.3+ease(t))*(i%3*17+75)
      const x=195+Math.cos(theta)*radius*1.54,y=cy+Math.sin(theta)*radius*.83
      if (Math.abs(y-cy)<39 && Math.abs(x-195)<147)continue
      p.star(x,y,(i%4+2)*(1.6-t),i%2?C.gold:'#ff8961')
    }
    c.restore()
  }
}
