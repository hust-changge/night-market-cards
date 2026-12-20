'use strict'
const { C,clamp,fmt }=require('./art')
const { ITEMS,HANDS,STAGES,NUM }=require('./catalog')
const G=require('./game')
const { LINKS,bonus }=require('./links')
const { score }=require('./score')
const { small,badge }=require('./cards')
const samples=require('./examples')

const TIPS=[
  ['先凑牌型，再看分数','每手可选 1 至 5 张，点一下选中，再点取消。','从几张牌上划过，也能一次选中或取消。'],
  ['底分乘以倍率','一对只加两张对子的牌面分，多余牌也能触发灵物。','点牌桌中间的分数栏，可查看详细算式。'],
  ['灵物两两组成新搭配','两件灵物就有一组配方，四件能组成六组。','各自满足条件就能加分，不必先触发单件效果。'],
  ['换牌不会消耗出牌次数','先选中不想要的牌，再点换牌。每局有一次提示。','一局内打出或换掉的牌都不会回到牌堆。'],
  ['五条街，十场牌局','每关先打普通局，再挑战带有特殊规则的首领。','达到目标即可过局，出牌耗尽仍未达标则本轮结束。'],
  ['过局后逛逛夜市','越早过局，剩余出牌换得的铜钱越多。','灵物和强化保留到本次闯关结束。铜钱仅限局内使用。']
]
function miniRow(p,cards,cx,y,w,h,space) {
  const step=w+(space||4)
  cards.forEach((id,i)=>small(p,id,cx-(cards.length*step-(space||4))*.5+i*step,y,w,h))
}
module.exports={
  draw_review() {
    const p=this.art,H=this.h,r=this.r
    this.pageTitle('牌局回顾','点开各场，查看该场最高分手牌与详细算式')
    const rows=r.records
    const y0=116,step=(H-y0-83)/10
    p.label('场次',23,93,13,C.muted,'left')
    p.label('得分 / 目标',198,93,13,C.muted)
    p.label('出牌 / 换牌',314,93,13,C.muted)
    for (let i=0;i<10;i++) {
      const s=STAGES[Math.floor(i/2)],record=rows.find(v=>v.round===i)
      const y=y0+i*step,h=step-5,cy=y+h/2
      const tgt=s.goals[i%2],boss=i%2
      const done=record && record.points>=tgt
      p.rect(15,y,360,h,8,record?boss?'#193e44':'#0d383d':'rgba(3,26,33,.53)',record?done?'#67806a':'#b78053':'#245259',1)
      const name=boss?s.boss:s.place
      if (record) {
        p.cameo(s.art,35,cy,Math.min(14,h*.36))
        p.label(name,57,cy,13,boss?s.color:C.milk,'left',73)
        p.label(fmt(record.points)+' / '+fmt(tgt),198,cy,13,done?C.jade:C.peach,'center',127)
        p.label(record.plays+' / '+record.swaps,311,cy,13,C.milk)
        p.icon('next',358,cy,14,C.gold)
        this.hit('session'+i,15,y,360,h,()=>this.open('breakdown',{record}),name+'最高分手牌')
      } else {
        p.txt('第'+NUM[s.id]+'关 · '+name,26,cy,12,'#86a9a2','normal','left',118)
        p.txt('— / '+fmt(tgt),198,cy,12,'#7ca297')
        p.txt(i===r.round?'未出牌':'尚未抵达',311,cy,11.5,'#7ca297')
      }
    }
    if(r.found.length)this.btn('primary',38,H-68,314,46,'查看本次触发的 '+r.found.length+' 种组合',()=>this.open('journal',{scope:r.found,index:0,filter:-1,mode:0,passive:true}),'gold',16)
    else this.btn('primary',38,H-68,314,46,'还没触发组合，查看图鉴',()=>this.open('journal',{index:0,filter:-1,mode:0,passive:true}),'ink',15)
  },
  journalList(v) {
    return LINKS.filter(l=>(!v.scope || v.scope.indexOf(l.id)>=0) && (v.filter===-1 || l.a===v.filter || l.b===v.filter) &&
      (v.mode===0 || (v.mode===1?this.state.seen[l.id]:!this.state.seen[l.id])))
  },
  turnPage(delta) {
    const v=this.top
    if(!v)return
    const count=v.id==='rules'?(v.tab===0?2:1):Math.ceil(this.journalList(v).length/6)
    if (count<=1)return
    v.index=(v.index+delta+count)%count
    this.sound('drop');this.dirty=true
  },
  pager(count,index) {
    const p=this.art,y=this.h-42
    if(count<2)return
    for(let i=0;i<2;i++) {
      const key=i?'next':'prev',x=i?255:23
      p.button(x,y-19,112,38,'ink',this.pressed(key))
      p.icon(i?'next':'back',x+(i?91:21),y,15,C.gold)
      p.label(i?'下一页':'上一页',x+(i?48:64),y+.6,14,C.milk)
      this.hit(key,x-2,y-23,116,47,()=>this.turnPage(i?1:-1),i?'下一页':'上一页')
    }
    p.label((index+1)+' / '+count,195,y+1,15,C.gold)
  },
  draw_journal(v) {
    const p=this.art,H=this.h
    const total=Object.keys(this.state.seen).length
    this.pageTitle(v.scope?'本次组合':'组合图鉴',v.scope?'本次闯关共触发 '+v.scope.length+' 种组合':'16 件灵物  ·  120 种组合  ·  已点亮 '+total+' 种')
    this.round('filter',360,30,'bullets',()=>this.open('filter',{view:v}),'按灵物筛选')
    const tabs=['全部','已点亮','未点亮']
    const list=this.journalList(v)
    const count=Math.ceil(list.length/6)
    if(v.index>=count)v.index=0
    if (v.scope) p.txt('点开查看配方和示例牌',18,99,13.5,C.milk,'bold','left')
    else tabs.forEach((t,i)=>{
      const x=15+i*84,on=i===v.mode
      p.rect(x,82,79,33,8,on?'#f3be5c':'#0a343b',on?'#ffe295':'#497771',1)
      p.label(t,x+39.5,99,13.6,on?'#502814':C.muted)
      this.hit('tab'+i,x,79,79,39,()=>{v.mode=i;v.index=0},t)
    })
    p.rect(269,82,105,33,8,'#123d41','#9b804f',1)
    p.label(v.filter>=0?ITEMS[v.filter].name:'筛选灵物',313,99,13,C.gold)
    p.icon('next',357,99,14,C.gold)
    this.hit('filterItem',269,79,105,39,()=>this.open('filter',{view:v}),'筛选灵物')
    if(!list.length) {
      p.icon('book',195,H*.415,51,C.gold)
      p.label(v.scope?'本次尚未触发这类组合':v.mode===1?'还没有点亮这一类组合':'这类组合已经全部点亮',195,H*.50,17,C.milk)
      p.txt('带上两件灵物，在实战中打出满足条件的牌。',195,H*.55,13,C.muted,'normal','center',344)
      this.btn('all',92,H*.64,206,44,'查看全部',()=>{v.index=0;v.mode=0;v.filter=-1},'gold',16)
      return
    }
    const start=129,step=(H-start-74)/6
    list.slice(v.index*6,v.index*6+6).forEach((l,i)=>{
      const y=start+i*step,h=step-7,cy=y+h/2,on=!!this.state.seen[l.id],key='entry'+l.no
      p.panel(15,y,360,h,10,this.pressed(key)?C.gold:on?'#b4914c':'#39716d')
      const d=clamp(h-19,34,44)
      badge(p,l.a,24,cy-d/2,d)
      badge(p,l.b,25+d,cy-d/2,d)
      const x=36+2*d
      p.label(l.name,x,cy-12.5,15.5,on?C.bright:C.milk,'left')
      p.txt(ITEMS[l.a].name+' + '+ITEMS[l.b].name,x+75,cy-12,11.8,C.muted,'normal','left',114)
      p.txt(l.text+'   '+bonus(l),x,cy+13,12.2,C.jade,'normal','left',342-x)
      if (on)p.star(335,cy-11,7,C.gold)
      p.icon('next',357,cy,16,C.muted)
      this.hit(key,15,y,360,h,()=>this.open('recipe',{combo:l,passive:v.passive}),l.name+' '+l.text)
    })
    this.pager(count,v.index)
    if(count===1)p.txt('点选任意组合查看示例牌',195,H-41,13,C.muted)
  },
  draw_filter(v) {
    const p=this.art,y=this.modal('筛选灵物',515)
    for (let i=0;i<16;i++) {
      const x=38+(i%4)*80,sy=y+64+Math.floor(i/4)*92
      const on=v.view.filter===i
      badge(p,i,x+10,sy,54,on)
      p.label(ITEMS[i].name,x+37,sy+68,13.4,on?C.gold:C.milk)
      this.hit('filter'+i,x,sy-4,74,84,()=>{v.view.filter=i;v.view.index=0;this.back()},ITEMS[i].name)
    }
    this.btn('primary',45,y+445,300,45,'取消灵物筛选',()=>{v.view.filter=-1;v.view.index=0;this.back()},'gold',16)
  },
  draw_recipe(v) {
    const l=v.combo,p=this.art,seen=this.state.seen[l.id]||0
    const cards=samples[l.no-1]
    const sample=score({round:0,boostChips:0,boostMult:0,items:[l.a,l.b]},cards)
    const h=v.passive?476:532
    const y=this.modal(l.name,h)
    p.txt('第 '+l.no+' / 120 组  ·  '+(seen?'已触发 '+seen+' 次':'尚未点亮'),195,y+65,12.2,seen?C.gold:C.muted,'bold')
    const items=[ITEMS[l.a],ITEMS[l.b]]
    items.forEach((item,i)=>{
      const cy=y+106+i*52
      badge(p,item.id,41,cy-21,42)
      p.label(item.name,95,cy,15,C.milk,'left')
      p.txt(item.text,144,cy-10,12.6,C.muted,'normal','left',182)
      p.label(bonus(item),144,cy+11,13,C.jade,'left',182)
    })
    p.rect(39,y+197,312,66,9,'#443624','#99743d',1)
    p.label('组合条件  ·  '+l.text,195,y+217,14.5,C.milk,'center',295)
    p.label(bonus(l),195,y+243,15,C.bright)
    p.label('示例牌  ·  '+sample.name,195,y+290,14,C.milk)
    miniRow(p,cards,195,y+311,46,59,9)
    p.label(sample.chips+' × '+sample.mult+' = '+fmt(sample.total)+' 分',195,y+396,19,C.gold)
    p.txt('示例仅装备以上两件灵物，无强化或首领效果。',195,y+425,12,C.muted,'normal','center',306)
    if(v.passive) p.txt('满足组合条件即可触发，单件效果独立判定。',195,y+449,12,C.muted,'normal','center',308)
    else this.btn('primary',40,y+460,310,47,'带上这组灵物',()=>{
      this.stack=[];this.setup([l.a,l.b])
    },'gold',23,true)
  },
  draw_rules(v) {
    const p=this.art,H=this.h
    this.pageTitle('玩法说明')
    for(let i=0;i<2;i++) {
      const x=24+i*175,on=v.tab===i
      p.rect(x,62,166,36,9,on?'#f2bf60':'#103940',on?'#ffe192':'#508476',1)
      p.label(i?'闯关指南':'牌型与计分',x+83,80,15,on?'#512818':C.milk)
      this.hit('tab'+i,x,60,166,40,()=>{v.tab=i;v.index=0},i?'闯关指南':'牌型与计分')
    }
    if(v.tab===0) {
      const y0=113,step=(H-257)/5
      HANDS.slice(v.index*5,v.index*5+5).forEach((h,i)=>{
        const y=y0+i*step,height=step-7,cy=y+height*.5
        p.panel(15,y,360,height,9)
        p.label(h.name,27,cy-13,15,C.milk,'left',92)
        p.label(h.chips+' × '+h.mult,125,cy-13,13.4,C.gold,'left',67)
        p.txt(h.text,27,cy+13,12.3,C.muted,'normal','left',166)
        const w=clamp((height-18)*.71,23,29)
        miniRow(p,h.example,285,cy-w*.69,w,w*1.36,3)
      })
      p.txt('底分含牌面分，2 至 10 计原值，J/Q/K 计 10，A 计 11。',195,H-124,12,C.milk,'normal','center',354)
      p.txt('判断奇偶时 J/Q/K/A 按 11/12/13/1 计算。',195,H-102,12,C.muted,'normal','center',350)
      p.txt('低牌 2~5   ·   中牌 6~9   ·   高牌 10~A',195,H-81,12,C.muted,'normal','center',350)
      this.pager(2,v.index)
    } else {
      const y0=113,step=(H-y0-79)/TIPS.length
      TIPS.forEach((row,i)=>{
        const y=y0+i*step,h=step-6
        p.panel(15,y,360,h,9)
        p.circle(38,y+h*.237,9.3,'#cd8135','#ffdc7d',1)
        p.number(i+1,38,y+h*.237+.5,13,C.pearl)
        p.label(row[0],55,y+h*.239,14.2,C.bright,'left')
        p.txt(row[1],28,y+h*.535,12.3,C.milk,'normal','left',336)
        p.txt(row[2],28,y+h*.795,12.3,C.muted,'normal','left',336)
      })
      this.btn('primary',66,H-66,258,46,'知道了',()=>this.back(),'gold',22,true)
    }
  }
}
