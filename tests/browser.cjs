'use strict'
const { chromium }=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {STORAGE}=require('../js/main')
const G=require('../js/game')
const { bestHand,rank }=require('../js/score')

const file=path.resolve(__dirname,'../../夜市牌局-试玩.html')
const liveURL=process.env.NIGHT_GAME_URL || ''
const entry=liveURL || pathToFileURL(file).href
if (liveURL) assert.equal(new URL(liveURL).protocol,'https:')
const dest=path.resolve(process.env.NIGHT_OUT || path.join(__dirname,'output/browser'))
const chrome=process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>fs.existsSync(p))
const mode=process.argv[2]||'all'
const pathKey=k=>'#actions button[data-key="'+k+'"]'
const errors=[]
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--disable-gpu','--disable-accelerated-2d-canvas']})
  try {
    fs.mkdirSync(dest,{recursive:true})
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'zh-CN'})
    const page=await context.newPage()
    page.setDefaultTimeout(5300)
    page.on('pageerror',e=>{console.warn(e);errors.push(String(e))})
    page.on('console',msg=>{if(['error','warning'].includes(msg.type())){console.warn(msg.type(),msg.text());if(msg.type()==='error')errors.push(msg.text())}})
    page.on('request',req=>{
      if (/^(data:|file:|blob:)/.test(req.url())) return
      if (liveURL && req.url().startsWith(new URL('./',entry).href)) return
      errors.push('external request '+req.url())
    })
    const exists=async k=>(await page.locator(pathKey(k)).count())>0
    const wait=async k=>{await page.locator(pathKey(k)).first().waitFor({state:'attached'})}
    const buttons=async()=>page.locator('#actions button').evaluateAll(els=>els.map(e=>e.dataset.key))
    const center=async k=>{
      const l=page.locator(pathKey(k)).first()
      try { await wait(k) } catch(e){ console.log('找不到按钮',k,'当前',await buttons()); throw e }
      const rect=await l.boundingBox()
      return {x:rect.x+rect.width/2,y:rect.y+rect.height/2}
    }
    const tap=async k=>{
      const pos=await center(k)
      await page.touchscreen.tap(Math.floor(pos.x),Math.floor(pos.y))
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    }
    const snap=async name=>{
      await page.screenshot({path:path.join(dest,name+'.png')})
    }
    const state=async()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),STORAGE)
    const quiet=async ms=>page.waitForTimeout(ms||570)
    const load=async ()=>{
      const response=await page.goto(entry,{timeout:45000})
      if(liveURL) assert.equal(response.status(),200)
      await wait('journal')
      assert.ok(await page.evaluate(()=>document.fonts.check('20px NightMarketBrush')))
    }
    await load()
    await snap('home')
    await tap('journal');await snap('journal')
    await tap('entry1');await snap('recipe');await tap('close')
    await tap('prev');assert.ok(await exists('entry120'))
    await tap('filterItem');await tap('filter15');assert.ok(await exists('entry15'))
    await tap('tab1');await tap('all');await tap('back')
    await tap('rules');await snap('rules')
    await tap('tab0');await snap('hands');await tap('next');await snap('hands2');await tap('back')
    await tap('stats');await snap('stats');await tap('back')
    await tap('settings');await snap('settings')
    await tap('music');assert.equal((await state()).settings.music,true)
    await tap('music');await tap('primary')
    await tap('primary');await wait('pick1');await snap('setup')
    await tap('pick4');await tap('pick0');await tap('pick1')
    await tap('comboDetail');await tap('close')
    // 只替换开局随机源，整盘不改手牌、回合、分数或商店。
    await page.evaluate(()=>{window.oldNow=Date.now;window.oldRandom=Math.random;Date.now=()=>210235;Math.random=()=>0})
    await tap('primary');await wait('hint')
    await page.evaluate(()=>{Date.now=window.oldNow;Math.random=window.oldRandom})
    assert.equal((await state()).run.seed,210235)
    await quiet();await snap('board')
    const original=(await state()).run
    await tap('deck');await snap('deck');await tap('close')
    await tap('route');await snap('road');await tap('back')
    await tap('sort');assert.equal((await state()).settings.sort,1)
    await tap('sort');await tap('links');await snap('equipment');await tap('close')
    await tap('hint');await quiet(1520);await snap('selected')
    await tap('breakdown');await snap('breakdown');await tap('close')
    await tap('clear')
    await page.keyboard.press('1');await page.keyboard.press('2');await page.keyboard.press('Backspace')
    await tap('pause');await snap('pause');await tap('home')
    await page.reload();await wait('restart');await snap('resume');await tap('primary')
    await wait('deck');await quiet()
    const resumed=await state()
    assert.deepEqual(resumed.run.hand,original.hand)
    assert.equal(resumed.run.hint,false)
    assert.deepEqual(resumed.run.deck,original.deck)
    console.log('浏览器首页、图鉴、设置、选牌、提示、刷新续局通过')
    if(mode==='views'||mode==='all') {
      for(const [w,h] of [[320,568],[430,932],[1360,820],[1024,768]]) {
        await page.setViewportSize({width:w,height:h})
        await quiet(250);await snap(w+'-board')
        await tap('pause');await tap('home');await snap(w+'-home')
        await tap('primary');await wait('deck')
      }
      await page.setViewportSize({width:390,height:844})
      await quiet()
    }
    if(mode==='quick'||mode==='views'){assert.deepEqual(errors,[]);return}
    let steps=0,shops=0,bosses=0,swaps=0
    while (steps++<90) {
      const s=await state(),r=s.run
      if(r.phase==='win'||r.phase==='lost')break
      if (r.phase==='reward') {
        await wait('primary')
        if(!shops)await snap('reward')
        await tap('primary');await wait('refresh')
        continue
      }
      if (r.phase==='shop') {
        const stock=r.shop.stock
        if(!shops)await snap('shop')
        if (r.items.length<4) {
          await tap('offer'+stock[0])
          await wait('close')
          if (!shops)await snap('purchase')
          await tap('primary');await wait('refresh')
        } else if(shops===3) {
          await tap('offer'+stock[0]);await snap('replace')
          await tap('replace0');await snap('replace-selected');await tap('close')
        }
        const rr=(await state()).run
        if (rr.items.length===4) {
          const which=rr.boostChips>12*rr.boostMult?1:0
          if(rr.coins>=(which?8:7))await tap('upgrade'+which)
        }
        shops++
        await tap('primary')
        if((await state()).run.opening) {
          bosses++
          await wait('enter');await snap('boss'+bosses+'-intro')
          await tap('enter')
        }
        await wait('hint')
        if(r.round%2===0){await quiet();await snap('boss'+bosses)}
        continue
      }
      const pick=bestHand(r)
      let ids=pick.cards,key='primary'
      if(r.swaps>0 && pick.total<.78*(G.goal(r)-r.points)/r.plays) {
        const keep=pick.type?pick.core:[]
        const discards=r.hand.filter(c=>!keep.includes(c)).sort((a,b)=>rank(a)-rank(b)).slice(0,5)
        if(discards.length){ids=discards;key='swap';swaps++}
      }
      for (const id of ids) await tap('card'+id)
      if (r.round===9 && r.lastType===-1) {
        await snap('dragon-selected');await tap('links');await snap('dragon-links');await tap('close')
        await tap('breakdown');await snap('dragon-breakdown');await tap('close')
      }
      await tap(key)
      const after=(await state()).run
      if(key==='primary')assert.equal(after.points,r.points+pick.total)
      else assert.equal(after.swaps,r.swaps-1)
      if(steps===1){await quiet(235);await snap('scoring')}
      await wait('primary')
      if(after.phase!=='battle')console.log('牌局',r.round+1,after.points,'/',G.goal(r),after.phase)
    }
    const result=await state()
    await snap(result.run.phase)
    assert.equal(result.run.phase,'win')
    assert.equal(shops,9)
    assert.equal(bosses,5)
    assert.equal(result.stats.wins,1)
    assert.equal(result.stats.cleared,10)
    assert.equal(result.run.total,67162)
    await tap('review');await snap('review')
    for(let i=0;i<10;i++) {
      await tap('session'+i)
      if(i===9)await snap('top-hand')
      await tap('close')
    }
    await tap('primary');await snap('found');await tap('back');await tap('back')
    await tap('home');await tap('stats');await snap('final-stats');await tap('review');await tap('back');await tap('back')
    await tap('journal');await tap('tab1');await snap('collected')
    await tap('back')
    await tap('primary');await tap('primary')
    await wait('deck')
    const swapBefore=(await state()).run
    const two=swapBefore.hand.slice(0,2)
    for(const c of two)await tap('card'+c)
    await tap('swap');await wait('deck')
    const swapAfter=(await state()).run
    assert.equal(swapAfter.plays,4)
    assert.equal(swapAfter.swaps,1)
    assert.ok(two.every(id=>!swapAfter.hand.includes(id)))
    await tap('pause');await tap('motion');await tap('primary')
    for(let i=0;i<4;i++){
      const hand=(await state()).run.hand
      await tap('card'+hand[0]);await tap('primary')
      await wait('primary')
    }
    assert.equal((await state()).run.phase,'lost')
    await snap('lost')
    await tap('review');await snap('incomplete-review');await tap('back')
    await tap('primary');await wait('pick1')
    await tap('primary');await wait('deck')
    assert.equal((await state()).run.plays,4)
    assert.deepEqual(errors,[])
    console.log('端到端通关，共',result.run.hands,'手，换牌',swaps,'次，总分',result.run.total,'，点亮',result.run.found.length,'组')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
