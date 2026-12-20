'use strict'
const { STAGES, ITEMS } = require('./catalog')
const { INDEX } = require('./links')
const { score, bestHand } = require('./score')

const VERSION=1
const PRICE={item:5, refresh:2, chips:7, mult:8}
const MAX_ITEMS=4
const seq=n=>Array.from({length:n},(_,i)=>i)
const int=(n,min,max)=>Number.isInteger(n) && n>=min && n<=max
const idsOK=(ids,max)=>Array.isArray(ids) && ids.every(id=>int(id,0,max)) && new Set(ids).size===ids.length
const pairOK=ids=>idsOK(ids,15) && ids.length===2
const phaseList=['battle','reward','shop','win','lost']

function fresh() {
  return { version:VERSION, settings:{ sound:true, music:false, vibration:true, motion:true, sort:0 },
    starter:[0,1], seen:{}, stats:{games:0,wins:0,bosses:0,best:0,peak:0,cleared:0,hands:0}, run:null }
}
function validateRun(r) {
  if (!r || !int(r.round,0,9) || phaseList.indexOf(r.phase)<0 || !int(r.rng,1,4294967295)) return false
  if (!idsOK(r.items,15) || r.items.length<2 || r.items.length>MAX_ITEMS) return false
  if (!Array.isArray(r.hand) || !Array.isArray(r.deck) || !Array.isArray(r.used)) return false
  const all=r.hand.concat(r.deck,r.used)
  if (all.length!==52 || !idsOK(all,51) || r.hand.length!==8) return false
  if (!int(r.plays,0,4) || !int(r.swaps,0,2) || !int(r.lastType,-1,9)) return false
  if (r.phase==='battle' && (!r.plays || r.points>=goal(r))) return false
  if ((r.phase==='reward'||r.phase==='shop') && (r.round===9 || r.points<goal(r))) return false
  if (r.phase==='win' && (r.round!==9 || r.points<goal(r))) return false
  if (r.phase==='lost' && (r.plays || r.points>=goal(r))) return false
  if (!Array.isArray(r.found) || !r.found.every(k=>Object.prototype.hasOwnProperty.call(INDEX,k))) return false
  if (r.phase==='shop' && (!r.shop || !idsOK(r.shop.stock,15) || r.shop.stock.some(id=>r.items.indexOf(id)>=0))) return false
  return ['points','coins','total','boostChips','boostMult','peak','reward','won','hands'].every(k=>int(r[k],0,10000000))
}
function restore(raw) {
  const base=fresh()
  try {
    const obj=typeof raw==='string' ? JSON.parse(raw) : raw
    if (!obj || obj.version!==VERSION) return base
    if (pairOK(obj.starter)) base.starter=obj.starter.slice()
    Object.keys(base.settings).forEach(k=>{
      const v=obj.settings && obj.settings[k]
      if (typeof v===typeof base.settings[k]) base.settings[k]=v
    })
    Object.keys(base.stats).forEach(k=>{
      if (obj.stats && int(obj.stats[k],0,Number.MAX_SAFE_INTEGER)) base.stats[k]=obj.stats[k]
    })
    Object.keys(INDEX).forEach(k=>{
      if (obj.seen && int(obj.seen[k],1,Number.MAX_SAFE_INTEGER)) base.seen[k]=obj.seen[k]
    })
    if (validateRun(obj.run)) {
      base.run=obj.run
      const log=base.run.records
      base.run.records=Array.isArray(log)?log.filter(v=>v && int(v.round,0,base.run.round) && idsOK(v.items,15) &&
        v.items.length>=2 && v.items.length<=4 && idsOK(v.cards,51) && v.cards.length>0 && v.cards.length<=5 &&
        int(v.lastType,-1,9) && ['points','plays','swaps','best','boostChips','boostMult'].every(k=>int(v[k],0,1000000))).slice(0,10):[]
    }
  } catch (_) { /* 存档损坏时恢复到可玩的首页。 */ }
  return base
}
function random(r) {
  let v=r.rng
  v^=v<<13; v^=v>>>17; v^=v<<5
  r.rng=v>>>0
  return r.rng/4294967296
}
function shuffle(r,list) {
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(random(r)*(i+1))
    const v=list[i]; list[i]=list[j]; list[j]=v
  }
  return list
}
const stage=r=>STAGES[Math.floor(r.round/2)]
const isBoss=r=>r.round%2===1
const goal=r=>stage(r).goals[r.round%2]
const active=r=>!!r && r.phase!=='win' && r.phase!=='lost'
function dealRound(r) {
  r.phase='battle'
  r.deck=shuffle(r,seq(52))
  r.hand=r.deck.splice(0,8)
  r.used=[]
  r.plays=r.round===7?3:4
  r.swaps=r.round===3?1:2
  r.hint=true
  r.points=0
  r.reward=0
  r.lastType=-1
  r.lastValue=0
  r.shop=null
  r.opening=isBoss(r)
}
function start(s,ids,seed) {
  if (!pairOK(ids)) return null
  s.starter=ids.slice()
  const initial=(seed===undefined ? (Date.now() ^ Math.floor(Math.random()*4294967296)) : seed)>>>0 || 1
  s.run={round:0,seed:initial,rng:initial,coins:2,items:ids.slice(),boostChips:0,boostMult:0,
    total:0,peak:0,won:0,hands:0,found:[],records:[]}
  s.stats.games++
  dealRound(s.run)
  return s.run
}
function legal(r,cards) {
  return r && r.phase==='battle' && idsOK(cards,51) && cards.length>0 && cards.length<=5 && cards.every(c=>r.hand.indexOf(c)>=0)
}
function refill(r,cards) {
  r.used.push(...cards)
  for (const card of cards) r.hand[r.hand.indexOf(card)]=r.deck.shift()
}
function swap(r,cards) {
  if (!legal(r,cards) || r.swaps<=0) return false
  r.swaps--
  const row=r.records.find(entry=>entry.round===r.round)
  if(row)row.swaps++
  refill(r,cards)
  return true
}
function hint(r) {
  if (!r || !r.hint || r.phase!=='battle') return null
  r.hint=false
  return bestHand(r)
}
function play(s,cards) {
  const r=s.run
  if (!legal(r,cards) || r.plays<=0) return null
  const result=score(r,cards)
  result.newLinks=[]
  for (const l of result.links) {
    if (!s.seen[l.id]) result.newLinks.push(l)
    if (r.found.indexOf(l.id)<0) r.found.push(l.id)
    s.seen[l.id]=(s.seen[l.id]||0)+1
  }
  // 记录当局装备和最高分手牌出牌前的状态，以便回顾时还原首领减分。
  let row=r.records.find(entry=>entry.round===r.round)
  if(!row) {
    row={round:r.round,items:r.items.slice(),boostChips:r.boostChips,boostMult:r.boostMult,best:0}
    r.records.push(row)
  }
  if(result.total>row.best) {
    row.best=result.total
    row.cards=cards.slice()
    row.lastType=r.lastType
  }
  row.plays=(r.round===7?3:4)-r.plays+1
  row.swaps=(r.round===3?1:2)-r.swaps
  row.points=r.points+result.total
  r.points+=result.total
  r.total+=result.total
  r.peak=Math.max(r.peak,result.total)
  r.hands++
  s.stats.hands++
  s.stats.best=Math.max(s.stats.best,r.total)
  s.stats.peak=Math.max(s.stats.peak,r.peak)
  r.plays--
  r.lastType=result.type
  r.lastValue=result.total
  refill(r,cards)
  if (r.points>=goal(r)) {
    r.won++
    s.stats.cleared=Math.max(s.stats.cleared,r.won)
    if (isBoss(r)) s.stats.bosses++
    if (r.round===9) {
      r.phase='win'
      s.stats.wins++
    } else {
      r.phase='reward'
      r.reward=5+r.plays+(isBoss(r)?2:0)
      r.coins+=r.reward
    }
  } else if (r.plays===0) r.phase='lost'
  return result
}
function offer(r,exclude) {
  return shuffle(r,seq(ITEMS.length).filter(i=>r.items.indexOf(i)===-1 && exclude.indexOf(i)===-1)).slice(0,3)
}
function visit(r) {
  if (!r || r.phase!=='reward') return false
  r.shop={stock:offer(r,[]),chips:false,mult:false}
  r.phase='shop'
  return true
}
function refresh(r) {
  if (!r || r.phase!=='shop' || r.coins<PRICE.refresh) return false
  r.coins-=PRICE.refresh
  r.shop.stock=offer(r,r.shop.stock)
  return true
}
function buyItem(r,id,replace) {
  if (!r || r.phase!=='shop' || r.coins<PRICE.item || r.shop.stock.indexOf(id)<0 || r.items.indexOf(id)>=0) return false
  if (r.items.length>=MAX_ITEMS) {
    const i=r.items.indexOf(replace)
    if (i<0) return false
    r.items[i]=id
  } else r.items.push(id)
  r.coins-=PRICE.item
  r.shop.stock.splice(r.shop.stock.indexOf(id),1)
  return true
}
function upgrade(r,kind) {
  if (!r || r.phase!=='shop' || (kind!=='chips' && kind!=='mult') || r.shop[kind] || r.coins<PRICE[kind]) return false
  if (kind==='chips') r.boostChips+=12
  else r.boostMult++
  r.coins-=PRICE[kind]
  r.shop[kind]=true
  return true
}
function next(r) {
  if (!r || r.phase!=='shop' || r.round>=9) return false
  r.round++
  dealRound(r)
  return true
}
module.exports={ PRICE, MAX_ITEMS, fresh, restore, validateRun, stage, isBoss, goal, active,
  start, swap, hint, play, visit, refresh, buyItem, upgrade, next }
