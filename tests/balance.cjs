'use strict'
const G=require('../js/game')
const { bestHand,score,rank,suit }=require('../js/score')
const { HANDS,STAGES }=require('../js/catalog')
const { LINKS }=require('../js/links')
const count=Number(process.argv[2])||180
// 每手只根据手牌做决定。普通策略选对子、两对、三条、同花或顺子，余位选散牌。
function casual(r) {
  const hand=r.hand.slice().sort((a,b)=>rank(b)-rank(a))
  let best=null
  function check(pick) {
    if (!pick.length || pick.length>5) return
    const v=score(r,pick)
    if (!best || best.total<v.total) best=v
  }
  const groups=hand.map(c=>hand.filter(x=>rank(c)===rank(x)))
  const pairs=groups.filter(g=>g.length>=2 && g[0]===hand.find(x=>rank(x)===rank(g[0])))
  const same=Array.from(new Set(pairs.flat())).sort((a,b)=>hand.filter(x=>rank(x)===rank(b)).length-hand.filter(x=>rank(x)===rank(a)).length)
  const base=same.length?same.slice(0,5):hand.slice(0,1)
  const extras=hand.filter(c=>!base.includes(c))
  check(base)
  for (let j=0;j<3;j++) {
    const rest=extras.slice(j).concat(extras.slice(0,j))
    check(base.concat(rest).slice(0,5))
    check(base.concat(rest).slice(0,3))
  }
  for (let s=0;s<4;s++) check(hand.filter(x=>suit(x)===s).slice(0,5))
  for (let i=0;i<4;i++) {
    const set=new Set()
    const five=hand.slice(i).filter(c=>{if (set.has(rank(c))) return false; set.add(rank(c)); return true})
    if (five.length>=5) check(five.slice(0,5))
  }
  return best
}
function shop(r) {
  G.visit(r)
  if (r.items.length<4) G.buyItem(r,r.shop.stock[0])
  const kind=r.boostChips>12*r.boostMult?'mult':'chips'
  if (r.items.length===4) G.upgrade(r,kind)
  G.next(r)
}
function series(type) {
  const passed=Array(10).fill(0),hist=Array.from({length:10},()=>[]),stuck=[]
  for (let i=0;i<count;i++) {
    const pair=type==='random'?LINKS[i%LINKS.length]:null
    const s=G.fresh(),r=G.start(s,pair?[pair.a,pair.b]:[0,1],(i+1)*104729+777)
    while (G.active(r)) {
      if (r.phase==='reward') { shop(r);continue }
      const opt=type==='perfect'||type==='random'||(type==='hint' && r.hint)
      const v=opt?bestHand(r):casual(r)
      if (r.swaps>0 && v.total<0.78*(G.goal(r)-r.points)/r.plays) {
        const keep=v.type? v.core : []
        const discards=r.hand.filter(c=>!keep.includes(c)).sort((a,b)=>rank(a)-rank(b)).slice(0,5)
        if (discards.length && G.swap(r,discards)) continue
      }
      r.hint=false
      G.play(s,v.cards)
      hist[r.round].push(v.total)
      if (r.phase==='reward'||r.phase==='win') passed[r.round]++
    }
    if (r.phase!=='win') stuck.push(r.round)
  }
  const med=hist.map(h=>h.length?h.sort((a,b)=>a-b)[Math.floor(h.length/2)]:0)
  console.log(type,'通关率(累计%)',passed.map(n=>Math.round(n/count*100)).join(' '),'单手中位数',med.join(' '))
}
console.log('目标分',STAGES.flatMap(s=>s.goals).join(' '),'每组样本',count)
for (const t of process.argv.slice(3).length ? process.argv.slice(3) : ['casual','hint','perfect','random']) series(t)
