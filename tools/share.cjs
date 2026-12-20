'use strict'
// 由二维码编码库生成标准矩阵。纯码及分享图共用数据，保留四个模块的白色静区。
const fs=require('node:fs')
const path=require('node:path')
const QRCode=require('qrcode')
const jsQR=require('jsqr')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {Art}=require('../js/art')
const root=path.resolve(__dirname,'..')
const url='https://hust-changge.github.io/night-market-cards/'
const output=path.join(root,'play')
const options={errorCorrectionLevel:'H',margin:4}
const qr=QRCode.create(url,options)
const n=qr.modules.size,full=n+2*options.margin
function drawQR(ctx,x,y,scale) {
  ctx.fillStyle='#FFFFFF';ctx.fillRect(x,y,full*scale,full*scale)
  ctx.fillStyle='#071F24'
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(qr.modules.get(j,i))ctx.fillRect(x+(i+4)*scale,y+(j+4)*scale,scale,scale)
  }
}
async function check(bytes,resize,compress) {
  const image=await loadImage(bytes)
  const w=resize || image.width,h=Math.round(image.height*w/image.width)
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h)
  if(compress)ctx.drawImage(await loadImage(canvas.toBuffer('image/jpeg',compress)),0,0)
  const read=jsQR(ctx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'})
  if(!read || read.data!==url)throw new Error('二维码解码未通过 '+w+'×'+h)
  return read.data
}
async function run(){
  fs.mkdirSync(output,{recursive:true})
  const pure=await QRCode.toBuffer(url,{...options,scale:20,type:'png',color:{dark:'#000000',light:'#ffffff'}})
  const background=await loadImage(path.join(root,'assets/art/poster.jpg'))
  if(!GlobalFonts.registerFromPath(path.join(root,'web/share.ttf'),'NightShareBrush'))throw new Error('海报字体加载失败')
  const c=createCanvas(880,1564),ctx=c.getContext('2d')
  const p=new Art(ctx,{},'NightShareBrush')
  ctx.drawImage(background,0,0,880,1564)
  const scale=Math.floor(302/full),size=scale*full
  const x=646-Math.floor(size/2),y=1369-Math.floor(size/2)
  p.rect(x-12,y-9,size+24,size+24,24,'#031c21')
  p.rect(x-10,y-10,size+20,size+20,21,'#c6923d','#ffe18a',3)
  p.rect(x-5,y-5,size+10,size+10,18,'#fff')
  drawQR(ctx,x,y,scale)
  const cx=267
  p.title('扫码试玩',cx+2,1293,85,'#64211a','center',363,'#391e16')
  p.title('扫码试玩',cx,1287,85,'#ffdb83','center',363)
  p.star(75,1281,13,'#ffcd62');p.star(456,1281,13,'#ffcd62')
  p.title('五大关 · 120 种组合',cx,1374,38,'#ffe9b7','center',397)
  p.ornament(108,1421,318,'#d8a553')
  p.title('长按识别二维码',cx,1468,30,'#ffe2a1','center',325)
  const poster=c.toBuffer('image/png')
  const compact=c.toBuffer('image/jpeg',88)
  await check(pure)
  await check(pure,245,75)
  await check(poster)
  await check(poster,440,75)
  await check(compact)
  await check(compact,440,75)
  for(const [name,data] of [['qr.png',pure],['share.png',poster],['share.jpg',compact]]){
    fs.writeFileSync(path.join(output,name),data)
    console.log(name,data.length,'bytes')
  }
  console.log('二维码和两种海报的原图、缩小压缩版本均可识别',url)
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={url,output,run,check}
