'use strict'
// 穷举一副标准牌中每一种五张牌的取法，独立以排列组合公式交叉校验分类计数。
const {strict:assert}=require('node:assert')
const {HANDS}=require('../js/catalog')
const {analyze}=require('../js/score')
function choose(n,r){
  let c=1
  for(let i=0;i<r;i++)c=c*(n-i)/(i+1)
  return c
}
const expected=[
  (choose(13,5)-10)*(4**5-4),
  13*choose(4,2)*choose(12,3)*4**3,
  choose(13,2)*choose(4,2)**2*11*4,
  13*4*choose(12,2)*16,
  10*(4**5-4),
  4*(choose(13,5)-10),
  13*4*12*choose(4,2),
  13*48,
  9*4,
  4
]
const counts=HANDS.map(()=>0)
for(let a=0;a<48;a++)
for(let b=a+1;b<49;b++)
for(let c=b+1;c<50;c++)
for(let d=c+1;d<51;d++)
for(let e=d+1;e<52;e++){
  const v=analyze([a,b,c,d,e])
  counts[v.type]++
}
assert.equal(counts.reduce((a,b)=>a+b,0),choose(52,5))
assert.deepEqual(counts,expected)
console.log('五张手牌全部',choose(52,5),'种分类通过')
console.log(counts.map((n,i)=>HANDS[i].name+' '+n).join('，'))
