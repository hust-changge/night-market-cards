'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const { pathToFileURL }=require('node:url')
const { chromium }=require('playwright')
const { check,output,url }=require('../tools/share.cjs')
const chrome=process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>fs.existsSync(p))
const live=process.argv.includes('--live')
const dest=path.join(__dirname,'output',live?'published-pages':'staged-pages')
const target=live?url:pathToFileURL(path.join(output,'index.html')).href
const read=file=>fs.readFileSync(path.join(output,file))
const errors=[]
async function run(){
  fs.mkdirSync(dest,{recursive:true})
  const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--disable-gpu','--disable-accelerated-2d-canvas']})
  let context
  try{
    context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,locale:'zh-CN'})
    // 在隔离环境测试复制行为，不使用用户的系统剪贴板。
    await context.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})
    })
    const page=await context.newPage()
    page.setDefaultTimeout(8500)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    const resp=await page.goto(target,{timeout:50000})
    if(live){
      assert.equal(resp.status(),200)
      assert.equal(resp.url(),url)
      assert.ok((await resp.body()).equals(read('index.html')),'线上 index.html 与构建文件不同')
    }
    await page.locator('#share-game').waitFor({state:'visible'})
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),url)
    for(const asset of ['qr.png','share.jpg','share.png']){
      let bytes=read(asset)
      if (live) {
        const request=await context.request.get(new URL(asset,url).href,{timeout:40000})
        assert.equal(request.status(),200)
        const online=await request.body()
        assert.ok(bytes.equals(online),'线上图片不一致 '+asset)
        bytes=online
      }
      assert.equal(await check(bytes),url)
      console.log(asset,'独立解码成功',url)
    }
    for(const [width,height] of [[390,844],[320,568],[1360,820]]){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(210)
      const share=page.locator('#share-game')
      const spot=await share.boundingBox()
      assert.ok(spot.x>=0 && spot.y>=0 && spot.x+spot.width<=width)
      await page.screenshot({path:path.join(dest,width+'-home.png')})
      await share.tap()
      const code=page.locator('#share-qr')
      await code.evaluate(im=>im.decode())
      assert.equal(await page.locator('#share-poster').getAttribute('href'),'./share.jpg')
      const box=await page.locator('#share-box').boundingBox()
      assert.ok(box.y>0 && box.y+box.height<=height)
      await page.screenshot({path:path.join(dest,width+'-dialog.png')})
      assert.equal(await check(await code.screenshot()),url)
      await page.locator('#share-copy').tap()
      assert.equal(await page.evaluate(()=>window.copied),url)
      await page.keyboard.press('1')
      if(width===320)await page.keyboard.press('Escape')
      else await page.locator('#share-close').tap()
      assert.equal(await page.locator('#share-mask').isVisible(),false)
      console.log(width+'×'+height,'分享入口、屏幕二维码与复制通过')
    }
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(230)
    async function tap(k){
      const hit=page.locator('#actions [data-key="'+k+'"]').first()
      await hit.waitFor({state:'attached'})
      const b=await hit.boundingBox()
      await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      await page.waitForTimeout(110)
    }
    await tap('primary')
    await page.locator('[data-key="pick0"]').waitFor({state:'attached'})
    assert.equal(await page.locator('#share-game').isVisible(),false)
    await tap('primary')
    await tap('hint')
    await tap('primary')
    await page.waitForTimeout(1000)
    const handCount=await page.evaluate(()=>JSON.parse(localStorage.getItem('night-market-cards.1')).stats.hands)
    assert.equal(handCount,1)
    await page.reload({timeout:40000})
    await page.locator('[data-key="restart"]').waitFor({state:'attached'})
    await page.locator('#share-game').waitFor({state:'visible'})
    await page.screenshot({path:path.join(dest,'resume.png')})
    assert.deepEqual(errors,[])
    console.log('从首页进入、提示出牌和刷新恢复通过')
  } finally {
    if(context)await context.close()
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
