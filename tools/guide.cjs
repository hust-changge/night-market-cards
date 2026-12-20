'use strict'
// 从游戏自身配方导出，避免文档和游戏判定不同步。
const fs=require('node:fs')
const path=require('node:path')
const {STAGES,ITEMS,HANDS,NUM,RANKS}=require('../js/catalog')
const {suit,score}=require('../js/score')
const {LINKS,bonus}=require('../js/links')
const samples=require('../js/examples')
const hand=cards=>cards.map(id=>'♠♥♣♦'[suit(id)]+RANKS[id%13]).join(' ')
const lines=[
  '# 夜市牌局 · 120 种灵物组合',
  '',
  '在首页进入「组合图鉴」，点开任一组合，选择「带上这组灵物」即可把它设为开局搭配。已点亮代表在闯关中真正打出过满足条件的手牌。所有灵物从第一局就可以自由选。',
  '',
  '## 第一手怎么打',
  '',
  '选铜钱和灯笼，用黑桃 A、红桃 4、方块 4 打出一对。两张 4 提供 8 点牌面分，多出的 A 帮你凑出红黑两色。底分为 14 + 8 + 10 + 14 = 46，倍率为 2 + 2 + 1 = 5，这一手拿 230 分。',
  '',
  '1. 所有选中的牌都参与条件判断。只有组成牌型的牌贡献牌面分。J、Q、K 各计 10 分，A 计 11 分。判断奇偶时 J、Q、K、A 分别视为 11、12、13、1。',
  '2. 低牌为 2 到 5，中牌为 6 到 9，高牌为 10 到 A。连续点数允许 A 接 2，也允许 A 接 K，不能绕接 K、A、2。',
  '3. 单件灵物和两件组合独立判定。装备四件后，一手最多同时激活四个单件效果和六个组合效果。',
  '4. 下表示例只携带对应的两件灵物，未购买强化，不受首领效果影响。示例得分已经包含牌面、牌型、灵物和组合。',
  '',
  '## 五关路线',
  '',
  '| 关卡 | 普通局 | 首领 | 首领局 | 特殊规则 |',
  '| --- | ---: | --- | ---: | --- |',
  ...STAGES.map(s=>'| 第'+NUM[s.id]+'关 · '+s.place+' | '+s.goals[0]+' | '+s.boss+' | '+s.goals[1]+' | '+s.rule+' |'),
  '',
  '## 10 种基础牌型',
  '',
  '| 牌型 | 基础底分 | 基础倍率 | 要求 | 示例 |',
  '| --- | ---: | ---: | --- | --- |',
  ...HANDS.map(h=>'| '+h.name+' | '+h.chips+' | '+h.mult+' | '+h.text+' | '+hand(h.example)+' |'),
  '',
  '## 16 件灵物',
  '',
  '| 灵物 | 单件触发条件 | 单件效果 |',
  '| --- | --- | --- |',
  ...ITEMS.map(t=>'| '+t.name+' | '+t.text+' | '+bonus(t)+' |'),
  '',
  '## 120 种两两组合',
  '',
  '| 编号 | 名称 | 搭配 | 组合条件 | 额外效果 | 可用示例牌 | 得分 |',
  '| ---: | --- | --- | --- | --- | --- | ---: |'
]
for(const l of LINKS){
  const ids=samples[l.no-1]
  const value=score({round:0,items:[l.a,l.b],boostMult:0,boostChips:0},ids)
  if(!value.links.includes(l)) throw new Error('示例未触发 '+l.name)
  lines.push('| '+l.no+' | '+l.name+' | '+ITEMS[l.a].name+' + '+ITEMS[l.b].name+' | '+l.text+' | '+bonus(l)+' | '+hand(ids)+' | '+value.total+' |')
}
const dst=path.join(__dirname,'..','..','夜市牌局-开发资料','120种灵物组合.md')
fs.mkdirSync(path.dirname(dst),{recursive:true})
fs.writeFileSync(dst,lines.join('\n')+'\n')
const guide=path.join(__dirname,'..','docs','combos.md')
fs.mkdirSync(path.dirname(guide),{recursive:true})
fs.writeFileSync(guide,lines.join('\n')+'\n')
console.log('已导出 '+LINKS.length+' 组配方、示例牌和得分')
