'use strict'
const fs=require('node:fs')
const path=require('node:path')
const { createCanvas,loadImage,GlobalFonts }=require('@napi-rs/canvas')
const G=require('../js/game')
const { create,ASSETS }=require('../js/main')
const { bestHand }=require('../js/score')
const { LINKS }=require('../js/links')
const out=path.resolve(process.argv[2]||'tests/output')
const w=Number(process.argv[3])||390,h=Number(process.argv[4])||844
const top=Number(process.argv[5])||0,bottom=Number(process.argv[6])||0
const dpr=Number(process.argv[7])||1.5
fs.mkdirSync(out,{recursive:true})
async function run(){
  const images={}
  for(const name of ASSETS)images[name]=await loadImage('assets/art/'+name+'.jpg')
  const canvas=createCanvas(w,h)
  GlobalFonts.registerFromPath('assets/fonts/brush.ttf','NightMarketBrush')
  const g=create({canvas,images,font:'NightMarketBrush'})
  g.resize(w,h,dpr,top,bottom)
  let t=123400
  function snap(name,dt=2000) {
    t+=dt
    g.frame(t,true)
    fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'))
  }
  snap('home')
  g.setup();snap('setup')
  g.home();g.open('journal',{filter:-1,mode:0,index:0});snap('journal')
  g.open('filter',{view:g.top});snap('filter')
  g.back();g.open('recipe',{combo:LINKS[0]});snap('recipe')
  g.home();g.open('rules',{tab:0,index:0});snap('hands')
  g.top.index=1;snap('hands2')
  g.top.tab=1; snap('rules')
  g.home();g.open('stats');snap('stats')
  G.start(g.state,[0,1],210235);g.resume()
  snap('board')
  g.selected=bestHand(g.r).cards;snap('selected')
  g.open('breakdown');snap('breakdown');g.back()
  g.open('equipment');snap('items');g.back()
  g.open('pause');snap('pause');g.back()
  g.open('deck');snap('deck');g.back()
  g.open('road');snap('road');g.back()
  g.action('play');snap('score',320);snap('after')
  g.home();snap('resume');g.resume()
  while (g.r.phase==='battle') G.play(g.state,bestHand(g.r).cards)
  snap('reward')
  G.visit(g.r);snap('shop')
  g.open('purchase',{item:g.r.shop.stock[0],replace:null});snap('purchase');g.back()
  G.buyItem(g.r,g.r.shop.stock[0]);G.next(g.r);g.resume()
  snap('intro')
  g.back();snap('boss')
  g.r.items=[0,1,4,13]
  g.r.round=9;g.r.points=6711;g.r.boostChips=48;g.r.boostMult=4
  g.selected=bestHand(g.r).cards
  snap('finalboss')
  g.open('equipment');snap('itemsfull');g.back()
  g.open('breakdown');snap('bigscore');g.back()
  g.r.phase='lost';g.r.won=9;snap('lost')
  g.r.phase='win';g.r.won=10;g.r.points=11240;snap('win')
  g.r.phase='shop';g.r.round=6;g.r.coins=18;g.r.shop={stock:[2,7,6]};snap('shop2')
  g.open('purchase',{item:2,replace:null});snap('replace')
  console.log('Render ok:',out,w,h,g.h)
}
run().catch(e=>{console.error(e);process.exitCode=1})
