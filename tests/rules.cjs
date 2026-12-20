'use strict'
const assert=require('node:assert/strict')
const G=require('../js/game')
const S=require('../js/score')
const {HANDS,ITEMS,CONDITIONS,STAGES}=require('../js/catalog')
const {LINKS,link,linksFor}=require('../js/links')
const samples=require('../js/examples')

const restored=s=>G.restore(JSON.stringify(s))
function withCards(r,ids) {
  const rest=Array.from({length:52},(_,i)=>i).filter(i=>!ids.includes(i))
  r.hand=ids.concat(rest.splice(0,8-ids.length))
  r.deck=rest
  r.used=[]
}
assert.equal(HANDS.length,10)
for (const h of HANDS) assert.equal(S.analyze(h.example).type,h.id,h.name)
assert.equal(S.analyze([12,13,27,41,3]).type,4)
assert.equal(S.analyze([9,10,11,12,13]).type,0)
assert.equal(S.analyze([0,1,2,3,12]).type,8)
assert.equal(S.analyze([0,13,12,10,3]).cardChips,4)
assert.equal(S.analyze([0,13,26,39,12]).cardChips,8)
assert.equal(S.analyze([0,1,10,11,12]).sum,36)
assert.equal(S.analyze([12]).even,0)
assert.equal(S.analyze([9,10,11,12]).even,1)
assert.equal(S.analyze([12,11,10,0]).cardChips,11)
assert.equal(S.analyze([51,24,41,4]).colors,3)
assert.equal(S.analyze([51,24,41,4]).red,3)
assert.equal(S.analyze([]),null)
assert.equal(S.analyze([0,1,2,3,4,5]),null)
console.log('10 种基础牌型、顺子边界、计分牌、奇偶与颜色通过')

assert.equal(ITEMS.length,16)
assert.equal(LINKS.length,120)
assert.equal(samples.length,LINKS.length)
assert.equal(new Set(samples.map(c=>c.join())).size,120)
for (const field of ['id','name']) assert.equal(new Set(LINKS.map(l=>l[field])).size,120)
assert.equal(new Set(LINKS.map(l=>[l.cond,l.chips,l.mult].join())).size,120)
assert.equal(linksFor([0,1,2,3]).length,6)
const atlas=G.fresh()
for (const l of LINKS) {
  assert.equal(link(l.a,l.b),link(l.b,l.a))
  assert.ok(l.a<l.b && l.b<16)
  const r=G.start(atlas,[l.b,l.a],l.no)
  const sample=samples[l.no-1]
  withCards(r,sample)
  assert.ok(G.validateRun(r))
  const preview=S.score(r,sample)
  const f=S.analyze(sample)
  assert.ok(CONDITIONS[l.cond][1](f),l.name)
  assert.equal(preview.links.length,1)
  assert.equal(preview.links[0].name,l.name)
  const base=HANDS[preview.type]
  const chips=preview.items.reduce((t,it)=>t+it.chips,base.chips+f.cardChips)
  const mult=preview.items.reduce((t,it)=>t+it.mult,base.mult)
  assert.equal(preview.total,(chips+l.chips)*(mult+l.mult))
  assert.ok(preview.total>chips*mult,l.name)
  const played=G.play(atlas,sample)
  assert.equal(played.newLinks[0].id,l.id)
  assert.equal(played.total,preview.total)
  assert.equal(r.points,preview.total)
  assert.equal(restored(atlas).seen[l.id],1)
}
assert.equal(Object.keys(atlas.seen).length,120)
console.log('120 种组合逐一复现实例、独立奖励、出牌预览、结算及图鉴保存通过')

const s=G.fresh()
const r=G.start(s,[0,1],337)
assert.deepEqual(restored(s),s)
assert.deepEqual(G.start(G.fresh(),[0,1],337),r)
const original=JSON.stringify(s)
for (const bad of [[],null,[-1],[52],[r.hand[0],r.hand[0]],r.hand.slice(0,6),r.deck.slice(0,1)]) {
  assert.equal(G.play(s,bad),null)
  assert.equal(G.swap(r,bad),false)
}
assert.equal(G.start(s,[1,1]),null)
assert.equal(G.visit(r),false)
assert.equal(G.next(r),false)
assert.equal(G.refresh(r),false)
assert.equal(G.buyItem(r,2),false)
assert.equal(G.upgrade(r,'chips'),false)
assert.equal(JSON.stringify(s),original)
assert.ok(G.hint(r).cards.length)
assert.equal(G.hint(r),null)
assert.ok(G.swap(r,r.hand.slice(0,5)))
assert.equal(r.swaps,1)
assert.ok(G.swap(r,r.hand.slice(0,5)))
assert.equal(G.swap(r,r.hand.slice(0,1)),false)
assert.equal(r.plays,4)
assert.equal(r.deck.length,34)
assert.equal(r.used.length,10)
assert.ok(G.validateRun(r))
assert.equal(G.restore('bad json').run,null)
assert.equal(G.restore({version:1,run:{phase:'shop'}}).run,null)
const broken=JSON.parse(JSON.stringify(s))
broken.run.hand[2]=broken.run.hand[1]
assert.equal(G.restore(broken).run,null)
assert.equal(G.restore(broken).stats.games,1)
console.log('输入限制、发牌守恒、种子重放、错误存档恢复通过')

const short=[10,23], three=[10,23,1], rainbow=[10,23,27]
r.round=0
const standard=S.score(r,short).total
r.round=1
assert.equal(S.score(r,short).total,Math.floor(standard/2))
assert.equal(S.score(r,three).debuff,'')
r.round=5
r.lastType=1
assert.equal(S.score(r,short).total,Math.floor(standard/2))
assert.equal(S.score(r,[0]).debuff,'')
r.round=9
assert.equal(S.score(r,three).debuff,STAGES[4].skill)
assert.equal(S.score(r,rainbow).debuff,'')
const losing=G.fresh()
G.start(losing,[0,1],23444)
for(let i=0;i<4;i++) G.play(losing,[losing.run.hand[0]])
assert.equal(losing.run.phase,'lost')
assert.equal(G.active(losing.run),false)
assert.deepEqual(restored(losing),losing)
assert.equal(G.play(losing,[losing.run.hand[0]]),null)

const win=G.fresh()
G.start(win,[0,1],2*104729+777)
const bosses=[]
let steps=0
while (G.active(win.run)) {
  assert.ok(++steps<100)
  const r=win.run
  assert.deepEqual(restored(win),win)
  if (r.phase==='reward') {
    const keep=r.coins
    assert.equal(G.visit(r),true)
    assert.equal(G.visit(r),false)
    assert.equal(r.coins,keep)
    assert.equal(new Set(r.shop.stock).size,3)
    if (r.items.length<4) {
      const id=r.shop.stock[0]
      assert.ok(G.buyItem(r,id))
      assert.equal(G.buyItem(r,id),false)
      assert.equal(r.coins,keep-5)
    }
    if (r.items.length===4) {
      const kind=r.boostChips>r.boostMult*12?'mult':'chips'
      if (G.upgrade(r,kind)) assert.equal(G.upgrade(r,kind),false)
    }
    assert.deepEqual(restored(win),win)
    assert.ok(G.next(r))
    assert.ok(r.hint)
    if (G.isBoss(r)) bosses.push(G.stage(r).boss)
    assert.equal(r.swaps,r.round===3?1:2)
    assert.equal(r.plays,r.round===7?3:4)
  } else {
    const v=S.bestHand(r)
    if (r.swaps && v.total<0.78*(G.goal(r)-r.points)/r.plays) {
      const keep=v.type?v.core:[]
      const discards=r.hand.filter(c=>!keep.includes(c)).sort((a,b)=>S.rank(a)-S.rank(b)).slice(0,5)
      if (discards.length && G.swap(r,discards)) continue
    }
    const result=G.play(win,v.cards)
    assert.equal(result.total,v.total)
    assert.equal(new Set([...r.hand,...r.used,...r.deck]).size,52)
  }
}
assert.equal(win.run.phase,'win')
assert.deepEqual(bosses,STAGES.map(a=>a.boss))
assert.equal(win.stats.wins,1)
assert.equal(win.run.records.length,10)
assert.equal(win.run.records.reduce((a,v)=>a+v.points,0),win.run.total)
for (const row of win.run.records) {
  assert.equal(S.score(row,row.cards).total,row.best)
  assert.ok(row.best<=row.points)
}
assert.equal(win.stats.bosses,5)
assert.equal(win.stats.cleared,10)
assert.deepEqual(restored(win),win)
assert.equal(G.next(win.run),false)
console.log('完整通关',bosses.join(' → '),'累计得分',win.run.total,'出牌',win.run.hands,'次')

const shop=G.fresh()
const deal=G.start(shop,[0,1],5555)
deal.phase='reward'
deal.points=G.goal(deal)
deal.items=[0,1,2,3]
deal.coins=18
G.visit(deal)
const prev=deal.shop.stock.slice()
assert.ok(G.refresh(deal))
assert.ok(deal.shop.stock.every(k=>!prev.includes(k)))
const target=deal.shop.stock[0]
assert.equal(G.buyItem(deal,target),false)
assert.ok(G.buyItem(deal,target,1))
assert.deepEqual(deal.items,[0,target,2,3])
assert.equal(deal.coins,11)
assert.ok(G.upgrade(deal,'mult'))
assert.equal(G.upgrade(deal,'chips'),false)
assert.equal(G.buyItem(deal,deal.shop.stock[0],3),false)
assert.ok(G.validateRun(deal))
console.log('商店重抽、灵物替换、余额与库存检查通过')
