'use strict'
// 逐一从 120 种初始搭配出发。只依据可见手牌决策，不向牌堆插牌、改分或跳关。
const assert=require('node:assert/strict')
const {LINKS}=require('../js/links')
const G=require('../js/game')
const {bestHand,rank}=require('../js/score')

function attempt(combo,seed){
  const s=G.fresh(),r=G.start(s,[combo.a,combo.b],seed)
  let bosses=0,swaps=0,shops=0
  for (let k=0;k<100 && G.active(r);k++) {
    if (r.phase==='reward') {
      if(G.isBoss(r))bosses++
      G.visit(r)
      shops++
      if(r.items.length<4)G.buyItem(r,r.shop.stock[0])
      if(r.items.length===4)G.upgrade(r,r.boostChips>12*r.boostMult?'mult':'chips')
      assert.ok(G.next(r))
    } else {
      const v=bestHand(r)
      if (r.swaps && v.total<.78*(G.goal(r)-r.points)/r.plays) {
        const keep=v.type?v.core:[]
        const drop=r.hand.filter(c=>!keep.includes(c)).sort((a,b)=>rank(a)-rank(b)).slice(0,5)
        if(drop.length && G.swap(r,drop)){swaps++;continue}
      }
      const score=G.play(s,v.cards)
      assert.equal(score.total,v.total)
    }
    assert.ok(G.validateRun(r))
  }
  assert.ok(!G.active(r))
  if (r.phase==='win') {
    assert.equal(shops,9);assert.equal(bosses,4);assert.equal(s.stats.bosses,5)
    return {hands:r.hands,swaps,total:r.total,seed}
  }
  return null
}
const winners=[]
let attempts=0
for(const combo of LINKS) {
  let win
  for(let trial=0;trial<16 && !win;trial++) {
    attempts++
    win=attempt(combo,combo.no*104729+777+trial*2731)
  }
  if(!win)throw Error('未找到通关路径 '+combo.name)
  winners.push(win)
}
console.log('开局搭配通关覆盖',winners.length,'/ 120，共尝试',attempts,'场。获胜路径合计出牌',winners.reduce((a,w)=>a+w.hands,0),'次，换牌',winners.reduce((a,w)=>a+w.swaps,0),'次。')
