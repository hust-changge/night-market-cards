'use strict'
const G=require('./game')
const { C,clamp,fmt,PI }=require('./art')
const { NUM,ITEMS,STAGES }=require('./catalog')
const { link,bonus,LINKS }=require('./links')
const { badge,small }=require('./cards')
const samples=require('./examples')
const { score }=require('./score')
const shop=require('./shop')
const dialogs=require('./dialogs')

module.exports=Object.assign({},shop,dialogs,{
  draw_home() {
    const p=this.art,c=p.c,H=this.h
    const run=G.active(this.r),count=Object.keys(this.state.seen).length
    const img=p.images.poster
    const extra=clamp((H-640)/220,0,1)
    const btnH=54+extra*11, footer=103+extra*26
    const btnY=H-footer-btnH
    const split=btnY-6
    const start=-this.above
    if(img) {
      // 底部桌布可自由延展，标题和猫脸保留在按钮之上。
      const topH=split-start,ratio=.783
      const offset=clamp((topH/(img.height*ratio)*img.width-390)*.075,0,5)
      c.drawImage(img,0,0,img.width,img.height*ratio,-offset,start,390+offset*2,topH)
      c.drawImage(img,0,img.height*ratio-1,img.width,img.height*(1-ratio)+1,-offset,split-.4,390+offset*2,H+this.below-split+.5)
    }
    this.sparks(0,start,390,split-start,26,.78)
    const gearY=this.capsuleLane ? -18 : 27
    this.round('settings',29,gearY,'settings',()=>this.open('pause'),'设置',15)
    if(run) {
      p.rect(55,gearY-16,91,32,16,'rgba(5,33,40,.88)',C.bronze,1)
      p.icon('refresh',72,gearY,17,C.gold)
      p.label('新牌局',111,gearY+.4,13,C.milk)
      this.hit('restart',53,gearY-19,96,39,()=>this.setup(),'新牌局')
    }
    const b=p.button(62,btnY,266,btnH,'gold',this.pressed('primary'))
    const dy=run?7:0
    p.title(run?'继续闯关':'开始闯关',195,b.y-dy,run?28:33+extra*3,b.text)
    if(run) {
      const round=this.r.round
      const label=(this.r.phase==='shop'?'夜市商店':this.r.phase==='reward'?'过关结算':G.isBoss(this.r)?G.stage(this.r).boss:G.stage(this.r).place)
      p.label('第'+NUM[Math.floor(round/2)]+'关 · '+label,195,b.y+14,12,'#703813')
    }
    const pulse=this.prefs.motion?Math.sin(this.clock*3):0
    p.star(57,btnY+10,6+pulse*2,'#ffec96');p.star(333,btnY+btnH-6,6-pulse*2,'#ffe7a0')
    p.star(44,btnY+23,3-pulse,'#fdbd48');p.star(347,btnY+btnH-18,3+pulse,'#fdbd48')
    this.hit('primary',55,btnY-3,280,btnH+10,()=>run?this.resume():this.setup(),run?'继续闯关':'开始闯关')
    const cy=btnY+btnH+35+extra*11
    const menus=[
      ['journal','book','组合图鉴',()=>this.open('journal',{index:0,filter:-1,mode:0})],
      ['rules','help','玩法说明',()=>this.open('rules',{tab:1,index:0})],
      ['stats','trophy','我的战绩',()=>this.open('stats')]
    ]
    menus.forEach((m,i)=>{
      const x=94+101*i
      if (i) {
        p.line([x-50.5,cy-6,x-50.5,cy+23],'rgba(223,190,122,.45)',1)
        p.diamond(x-50.5,cy-10,2,'#b59561')
      }
      if (this.pressed(m[0])) p.circle(x,cy,19,'#156465')
      p.icon(m[1],x,cy,24+extra*4,C.bright)
      p.label(m[2],x,cy+26+extra*2,14,C.milk)
      this.hit(m[0],x-47,cy-20,94,66,m[3],m[2])
    })
    const y=H-15-extra*4
    p.divide(93,y,38,'#b58c58');p.divide(259,y,38,'#b58c58')
    p.txt('已点亮 '+count+' / '+LINKS.length+' 组合',195,y+.4,11.7,'#d5d4ae','bold','center',118)
    if(this.failedSave)p.label('存储受限',323,y,10,C.peach)
  },
  draw_loadout(view) {
    const p=this.art,H=this.h,f=clamp((H-640)/230,0,1)
    this.pageTitle('开局灵物','带两件灵物入场，满足条件就能叠加得分','help')
    const y0=80+f*4,gridH=300+f*116,step=gridH/4
    const ids=view.ids,combo=ids.length===2?link(ids[0],ids[1]):null
    for(let i=0;i<16;i++) {
      const x=17+(i%4)*91,y=y0+Math.floor(i/4)*step,w=82,h=step-7
      const on=ids.indexOf(i)>=0
      p.rect(x,y+2,w,h,9,'#05202a')
      p.rect(x,y,w,h,9,'#002a39',on?C.gold:'#336367',on?2:1)
      const d=Math.min(h-21,66)
      p.clip(x+3,y+2,w-6,h-4,8,()=>p.charm(i,x+w/2,y+2+d/2,d))
      p.label(ITEMS[i].name,x+w/2,y+h-11,13,on?C.bright:C.milk)
      if(on) {
        p.circle(x+w-8,y+9,9.8,C.gold,'#9e5e20',1)
        p.icon('check',x+w-8,y+9,15,'#522709')
      }
      this.hit('pick'+i,x-1,y-1,w+2,h+3,()=>{
        const at=ids.indexOf(i)
        if (at>=0) ids.splice(at,1)
        else {if(ids.length===2)ids.shift();ids.push(i)}
        this.sound('pick',ids.length)
      },ITEMS[i].name+(on?' 已选':''))
    }
    const boxY=y0+gridH+3+f*6,btnY=H-68-f*9,boxH=btnY-boxY-15
    p.panel(16,boxY,358,boxH,12,'#947948')
    const rowH=clamp((boxH-68)/2,32,55)
    for(let i=0;i<2;i++) {
      const id=ids[i],item=ITEMS[id],cy=boxY+10+rowH*(i+.5)
      if(item) {
        const d=Math.min(rowH-5,32)
        badge(p,id,27,cy-d/2,d)
        p.label(item.name,62,cy,14,C.milk,'left')
        p.txt(item.text,104,cy,12.5,C.muted,'normal','left',127)
        p.label(bonus(item),361,cy,12.4,C.jade,'right',125)
      } else {
        p.label('请再选一件灵物',195,cy,13,C.muted)
      }
    }
    const bottom=boxY+boxH,sep=boxY+2*rowH+12
    p.divide(31,sep,328,'#736744')
    if(combo) {
      const showExample=bottom-sep>=101
      const cy=showExample ? sep+(bottom-sep)*.289 : (bottom+sep)/2
      p.title(combo.name,40,cy,23,C.gold,'left',108)
      p.txt(combo.text,157,cy-10,12.8,C.milk,'bold','left',176)
      p.label(bonus(combo),157,cy+11,12.8,C.jade,'left',179)
      p.icon('next',352,cy,17,C.gold)
      if(showExample) {
        const hand=samples[combo.no-1]
        const value=score({items:ids,round:0,boostMult:0,boostChips:0},hand)
        const y=sep+(bottom-sep)*.738
        p.rect(29,y-21,332,42,8,'rgba(0,19,29,.43)')
        p.label('示例牌',41,y,12,C.muted,'left')
        hand.forEach((card,i)=>small(p,card,93+i*26,y-15,22,29))
        p.label(value.name+'  '+fmt(value.total)+' 分',348,y,13,C.milk,'right',119)
      }
      this.hit('comboDetail',24,sep,340,bottom-sep,()=>this.open('recipe',{combo,passive:true}),'查看组合示例')
    } else p.label('凑齐两件灵物，激活专属组合',195,(bottom+sep)/2,14,C.gold)
    this.btn('random',15,btnY,104,49+f*6,'随机搭配',()=>{
      const a=Math.floor(Math.random()*16),b=Math.floor(Math.random()*15)
      view.ids=[a,b>=a?b+1:b]
      this.sound('deal')
    },'ink',15)
    this.btn('primary',129,btnY,246,49+f*6,'进入糖灯巷',()=>{
      if(!combo){this.toast('请先选满两件灵物');return}
      if(G.active(this.r))this.open('confirm',{ids:ids.slice()})
      else this.start(ids)
    },combo?'gold':'dim',26,true)
  },
  draw_road() {
    const p=this.art,H=this.h,r=this.r
    const active=G.active(r)
    this.pageTitle('五街夜游','每关先过普通局，再迎战守关首领')
    const step=(H-98)/5
    for(let i=0;i<5;i++){
      const s=STAGES[i],y=83+i*step,h=step-9
      const here=active && G.stage(r).id===i,done=r && r.won>=2*(i+1)
      p.clip(14,y,362,h,12,()=>{
        p.cover(s.art,14,y,362,h,.65,.44)
        p.rect(14,y,362,h,0,p.grad(14,y,342,y,['rgba(3,23,31,.97)',[.57,'rgba(4,23,31,.86)'],'rgba(3,21,30,.04)']))
      })
      p.rect(14,y,362,h,12,null,here?C.gold:'#597572',here?2:1)
      const txt=here?'当前':done?'已过':'第'+NUM[i]+'关'
      p.rect(26,y+h*.21-10,51,20,5,here?'#c54425':done?'#186752':'#16434a')
      p.label(txt,51,y+h*.21,12,C.milk)
      p.title(s.place,86,y+h*.21,22,C.bright,'left')
      p.label(s.boss+'  ·  '+s.rule,26,y+h*.52,13,C.milk,'left',238)
      p.txt('普通 '+fmt(s.goals[0])+'     BOSS '+fmt(s.goals[1]),26,y+h*.80,12.4,s.color,'bold','left',210)
    }
  },
  draw_stats() {
    const p=this.art,H=this.h,z=this.state.stats
    this.pageTitle('我的战绩')
    const hero=clamp(H*.21,129,172)
    p.clip(15,61,360,hero,14,()=>{
      p.cover('vendor',15,61,360,hero,.73,.46)
      p.rect(15,61,240,hero,0,p.grad(15,0,255,0,['rgba(4,25,32,.9)','rgba(4,25,32,0)']))
    })
    p.rect(15,61,360,hero,14,null,'#b58a4f',1.5)
    p.label('最高单手得分',32,61+hero*.26,14,C.milk,'left')
    p.number(fmt(z.peak),31,61+hero*.55,36,C.gold,'left',182)
    p.txt('闯关最高分  '+fmt(z.best),32,61+hero*.81,13,C.milk,'bold','left')
    const stats=[['开始牌局',z.games],['五关全通',z.wins],['击败首领',z.bosses],['累计出牌',z.hands]]
    const step=clamp(H*.114,72,103)
    const y0=78+hero
    stats.forEach((v,i)=>{
      const x=15+i%2*184,y=y0+Math.floor(i/2)*step
      p.panel(x,y,176,step-9,10)
      p.label(v[0],x+88,y+(step-9)*.3,13,C.muted)
      p.number(fmt(v[1]),x+88,y+(step-9)*.69,26,C.milk)
    })
    const y=y0+step*2+9,boxH=H-y-93
    p.panel(15,y,360,boxH,13,'#8b734a')
    p.label('最远进度',33,y+boxH*.20,15,C.milk,'left')
    p.label(Math.floor(z.cleared/2)+' / 5 位首领',353,y+boxH*.20,14,C.gold,'right')
    this.progress(33,y+boxH*.32,320,10,z.cleared/10)
    const done=Object.keys(this.state.seen).length
    p.label('点亮组合',33,y+boxH*.61,15,C.milk,'left')
    p.label(done+' / 120',353,y+boxH*.61,14,C.jade,'right')
    this.progress(33,y+boxH*.74,320,10,done/LINKS.length,'#44bf9a')
    const recent=this.r && this.r.records.length
    if(recent)this.btn('review',15,H-69,160,48,'牌局回顾',()=>this.open('review'),'ink',17)
    this.btn('primary',recent?187:66,H-69,recent?188:258,48,recent?'组合图鉴':'查看组合图鉴',()=>this.open('journal',{index:0,filter:-1,mode:0}),'gold',23,true)
  }
})
