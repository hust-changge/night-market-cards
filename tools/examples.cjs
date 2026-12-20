'use strict'
// 为每一条配方生成一手可读的示例牌，列表离线生成，小程序无需搜索牌堆。
const fs=require('node:fs')
const path=require('node:path')
const { ITEMS, HANDS, CONDITIONS }=require('../js/catalog')
const { LINKS }=require('../js/links')
const { analyze, sorted }=require('../js/score')
const pool=[]
let seed=80303
function rand(n) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed%n }
for (let i=0;i<16000;i++) {
  const c=[]
  const n=1+rand(5)
  while (c.length<n) {
    const id=rand(52)
    if (!c.includes(id)) c.push(id)
  }
  pool.push(c)
}
for (const h of HANDS) pool.push(h.example)
const hands=pool.map(c=>({c,f:analyze(c)}))
const samples=[],used=new Set()
for (const link of LINKS) {
  let sample,quality=-1e4
  const ok=CONDITIONS[link.cond][1]
  const a=CONDITIONS[ITEMS[link.a].cond][1], b=CONDITIONS[ITEMS[link.b].cond][1]
  for (const {c,f} of hands) {
    if (!ok(f)) continue
    const hand=sorted(c)
    const q=(a(f)?30:0)+(b(f)?30:0)+(f.type===1?4:f.type===2?5:f.type>=3?3:0)-f.n*2-(used.has(hand.join())?100:0)
    if (quality<q) { quality=q; sample=hand }
  }
  if (!sample) throw new Error('找不到示例 '+link.name)
  used.add(sample.join())
  samples.push(sample)
}
fs.writeFileSync(path.join(__dirname,'../js/examples.js'),"'use strict'\n// 按组合编号排列，由 tools/examples.cjs 生成。\nmodule.exports = [\n"+samples.map((s,i)=>'  '+JSON.stringify(s)+', // '+LINKS[i].name).join('\n')+'\n]\n')
console.log('示例牌',samples.length,'种，互异牌例',used.size)
