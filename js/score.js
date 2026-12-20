'use strict'
const { HANDS, ITEMS, CONDITIONS, RANKS, SUITS, STAGES } = require('./catalog')
const { linksFor } = require('./links')
const suit = c => Math.floor(c / 13)
const rank = c => c % 13 + 2
const pip = r => r === 14 ? 11 : Math.min(10,r)
const cardName = c => SUITS[suit(c)] + RANKS[c % 13]

function analyze(cards) {
  const n=cards.length
  if (!n || n>5) return null
  const f={ n, suits:[0,0,0,0], ranks:Array(15).fill(0), red:0, even:0, high:0, low:0, mid:0, faces:0,
    sum:0, colors:0, distinct:0, pairs:0, sameSuit:0, sameRank:0, run:0, max:0 }
  for (let i=0; i<n; i++) {
    const c=cards[i], s=suit(c), r=rank(c)
    if (f.suits[s]++ === 0) f.colors++
    if (f.ranks[r]++ === 0) f.distinct++
    if (f.ranks[r] === 2) f.pairs++
    if (s%2) f.red++
    if (r!==14 && r%2===0) f.even++
    if (r>=10) f.high++
    else if (r<=5) f.low++
    else f.mid++
    if (r>10 && r<14) f.faces++
    f.sum+=pip(r)
    f.max=Math.max(f.max,r)
    f.sameSuit=Math.max(f.sameSuit,f.suits[s])
    f.sameRank=Math.max(f.sameRank,f.ranks[r])
  }
  f.black=n-f.red
  // A 可当 1 或 14，但 Q-K-A-2-3 不可首尾绕接。
  let chain=f.ranks[14] ? 1 : 0
  for (let r=2;r<=14;r++) {
    chain=f.ranks[r] ? chain+1 : 0
    f.run=Math.max(f.run,chain)
  }
  const flush=n===5 && f.colors===1, straight=f.run===5
  f.type=flush && straight ? (f.ranks[10] && f.ranks[14] ? 9 : 8)
    : f.sameRank===4 ? 7
    : f.sameRank===3 && f.pairs===2 ? 6
    : flush ? 5
    : straight ? 4
    : f.sameRank===3 ? 3
    : f.pairs===2 ? 2
    : f.pairs===1 ? 1 : 0
  f.core=[]
  f.cardChips=0
  for (let i=0;i<n;i++) {
    const c=cards[i], r=rank(c)
    const counts=f.type===0 ? r===f.max : (f.type>=4 && f.type!==7) || f.ranks[r]>=2
    if (counts) { f.core.push(c); f.cardChips+=pip(r) }
  }
  return f
}
function penalty(run,f) {
  if (run.round%2!==1) return ''
  const stage=Math.floor(run.round/2)
  if ((stage===0 && f.n<3) || (stage===2 && run.lastType===f.type) || (stage===4 && f.colors<3)) {
    return STAGES[stage].skill
  }
  return ''
}
function buildEffects(ids) {
  return {items:ids.map(id=>ITEMS[id]), links:linksFor(ids)}
}
function score(run,cards,effects) {
  const f=analyze(cards)
  if (!f) return null
  const type=HANDS[f.type]
  let chips=type.chips+f.cardChips+run.boostChips, mult=type.mult+run.boostMult
  const items=[], links=[]
  const pool=effects || buildEffects(run.items)
  for (let k=0;k<pool.items.length;k++) {
    const it=pool.items[k]
    if (CONDITIONS[it.cond][1](f)) {
      chips+=it.chips
      mult+=it.mult
      items.push(it)
    }
  }
  for (let k=0;k<pool.links.length;k++) {
    const combo=pool.links[k]
    if (CONDITIONS[combo.cond][1](f)) {
      chips+=combo.chips
      mult+=combo.mult
      links.push(combo)
    }
  }
  const debuff=penalty(run,f)
  const total=Math.floor(chips*mult/(debuff?2:1))
  return { cards:cards.slice(), type:f.type, name:type.name, chips, mult, total,
    core:f.core, cardChips:f.cardChips, items, links, debuff }
}
// 8 张手牌只有 218 种 1~5 张的选法，提示完全基于可见手牌。
function bestHand(run) {
  const effects=buildEffects(run.items)
  const pick=[]
  let best=null
  function walk(i) {
    for (let j=i;j<run.hand.length;j++) {
      pick.push(run.hand[j])
      const result=score(run,pick,effects)
      if (!best || result.total>best.total || (result.total===best.total && pick.length<best.cards.length)) best=result
      if (pick.length<5) walk(j+1)
      pick.pop()
    }
  }
  walk(0)
  return best
}
function sorted(cards,bySuit) {
  return cards.slice().sort((a,b)=> bySuit ? suit(a)-suit(b) || rank(b)-rank(a) : rank(b)-rank(a) || suit(a)-suit(b))
}
module.exports = { suit, rank, pip, cardName, analyze, score, bestHand, sorted }
