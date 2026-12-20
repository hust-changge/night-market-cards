'use strict'
const { RANKS } = require('./catalog')
const C={
  ink:'#061e27', deep:'#062d34', night:'#07242f', teal:'#105559', panel:'#0b4044',
  line:'#40726b', muted:'#a3c8be', milk:'#ffefd1', gold:'#ffcf6a', bright:'#ffe497',
  amber:'#f9a932', bronze:'#b88947', red:'#ee5037', peach:'#ff9875', jade:'#76efd2', pearl:'#fff7e3'
}
const PI=Math.PI, TAU=PI*2
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const lerp=(a,b,t)=>a+(b-a)*t
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',')
const ease=v=>1-Math.pow(1-clamp(v,0,1),3)
const SANS='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const LATIN='"Times New Roman",serif'
const FIGURES='Arial,"Helvetica Neue",sans-serif'
const STYLES={
  gold:['#fff09b','#ffcd59','#f8a026','#924214','#fff4ad','#542308'],
  red:['#ff8860','#ed4c35','#cd3324','#821e19','#ffae70','#fff3ca'],
  jade:['#48c3ae','#179383','#0c6969','#064249','#78e3c5','#fff5d4'],
  ink:['#215861','#12464b','#0a373f','#041f28','#5c9686','#ffe8b3'],
  dim:['#184249','#11373d','#112f36','#08262e','#315850','#8aa9a2']
}

class Art {
  constructor(ctx,images,font) { this.c=ctx;this.images=images;this.font=font }
  path(x,y,w,h,r) {
    r=Math.max(0,Math.min(w/2,h/2,r||0))
    const c=this.c
    c.beginPath()
    c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y)
    c.closePath()
  }
  finish(fill,stroke,lw) {
    const c=this.c
    if (fill) { c.fillStyle=fill;c.fill() }
    if (stroke && lw!==0) { c.strokeStyle=stroke;c.lineWidth=lw||1;c.stroke() }
  }
  rect(x,y,w,h,r,fill,stroke,lw) {
    if (w<=0 || h<=0) return
    if (!r && !stroke) { this.c.fillStyle=fill;this.c.fillRect(x,y,w,h);return }
    this.path(x,y,w,h,r)
    this.finish(fill,stroke,lw)
  }
  circle(x,y,r,fill,stroke,lw) {
    if (r<=0) return
    const c=this.c
    c.beginPath();c.arc(x,y,r,0,TAU);this.finish(fill,stroke,lw)
  }
  line(points,col,w) {
    const c=this.c
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    this.finish(null,col,w)
  }
  poly(points,col,stroke,w) {
    const c=this.c
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();this.finish(col,stroke,w)
  }
  grad(x1,y1,x2,y2,colors) {
    const g=this.c.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((v,i)=>{ if (Array.isArray(v)) g.addColorStop(v[0],v[1]); else g.addColorStop(i/(colors.length-1),v) })
    return g
  }
  vertical(y,h,...colors) { return this.grad(0,y,0,y+h,colors) }
  txt(value,x,y,size,col,weight,align,max,font,stroke,lw) {
    const c=this.c
    c.font=(weight||'normal')+' '+size+'px '+(font||SANS)
    c.textAlign=align||'center'; c.textBaseline='middle'
    const str=String(value)
    const sc=max?Math.min(1,max/Math.max(c.measureText(str).width,1)):1
    if (sc<1) { c.save();c.translate(x,y);c.scale(sc,1);x=0;y=0 }
    if (stroke) { c.lineWidth=lw||2;c.strokeStyle=stroke;c.strokeText(str,x,y) }
    c.fillStyle=col;c.fillText(str,x,y)
    if(sc<1)c.restore()
  }
  label(t,x,y,size,col,align,max) {this.txt(t,x,y,size||14,col||C.milk,'bold',align,max)}
  title(t,x,y,size,col,align,max,shadow) {
    const face=this.font?'"'+this.font+'",'+SANS:SANS
    if (shadow) this.txt(t,x,y+2,size,shadow,this.font?'normal':'bold',align,max,face,shadow,2)
    this.txt(t,x,y,size,col||C.bright,this.font?'normal':'bold',align,max,face,col||C.bright,Math.max(.3,size*.019))
  }
  number(t,x,y,size,col,align,max) {
    this.txt(t,x,y,size,col||C.milk,'bold',align,max,FIGURES)
    return Math.min(max||2000,this.c.measureText(String(t)).width)
  }
  cover(key,x,y,w,h,ax,ay) {
    const img=this.images[key]
    if (!img || !img.width || !img.height || w<=0 || h<=0) {this.rect(x,y,w,h,0,C.deep);return}
    const k=Math.max(w/img.width,h/img.height)
    const sw=Math.min(img.width,w/k),sh=Math.min(img.height,h/k)
    this.c.drawImage(img,(img.width-sw)*(ax==null ? .5 : ax),(img.height-sh)*(ay==null ? .5 : ay),sw,sh,x,y,w,h)
  }
  clip(x,y,w,h,r,fn) {
    const c=this.c
    c.save();this.path(x,y,w,h,r);c.clip();fn();c.restore()
  }
  star(x,y,r,col) {
    const c=this.c
    c.beginPath();c.moveTo(x,y-r)
    c.quadraticCurveTo(x+.13*r,y-.13*r,x+.84*r,y)
    c.quadraticCurveTo(x+.13*r,y+.13*r,x,y+r)
    c.quadraticCurveTo(x-.13*r,y+.13*r,x-.84*r,y)
    c.quadraticCurveTo(x-.13*r,y-.13*r,x,y-r)
    this.finish(col||C.gold)
  }
  diamond(x,y,r,col,outline) { this.poly([x,y-r,x+r,y,x,y+r,x-r,y],col,outline,.85) }
  divide(x,y,w,col) {
    this.line([x+4,y,x+w-4,y],col||'#987943',.85)
    this.diamond(x+2,y,2.6,col||C.bronze)
    this.diamond(x+w-2,y,2.6,col||C.bronze)
  }
  ornament(x,y,w,col) {
    const mid=x+w/2
    this.divide(x,y,w/2-10,col)
    this.divide(mid+10,y,w/2-10,col)
    this.star(mid,y,6,col||C.gold)
  }
  coin(x,y,r) {
    const c=this.c
    c.save();c.translate(x,y); c.scale(r/10,r/10)
    this.circle(0,1.2,9.6,'#7d3f15','#39281a',1.2)
    this.circle(0,0,9.3,this.vertical(-10,20,'#ffed94','#ffbd35','#ec8c16'),'#ffc146',.8)
    this.circle(0,0,7.05,null,'#b56517',1)
    this.rect(-3,-3,6,6,.75,'#70361a','#ffe89b',1)
    this.rect(-2.5,-1.9,5,4.5,.5,C.ink)
    this.star(-5,-6.6,2.5,'#fff8ba')
    c.restore()
  }
  charm(id,x,y,d) {
    const im=this.images.charms, c=this.c
    if (!im || !im.width) {this.star(x,y,d*.35,C.gold);return}
    const a=im.width/4,row=Math.floor(id/4)
    const edge=[0,1,2,2.965,4],top=edge[row]*a+1
    const dh=(edge[row+1]-edge[row])*a-2
    c.drawImage(im,(id%4)*a+1,top,a-2,dh,x-d/2,y-d/2,d,d)
  }
  cameo(key,x,y,r) {
    const im=this.images[key],c=this.c
    this.circle(x,y,r+1.8,'#a7672c')
    if (!im || !im.width) return
    const face={boss1:[.70,.445,.85],boss2:[.7,.50,.9],boss3:[.715,.49,.86],boss4:[.695,.427,.83],boss5:[.72,.48,.89],vendor:[.717,.434,.84]}[key] || [.7,.45,.81]
    const w=im.height*face[2]
    c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip()
    c.drawImage(im,im.width*face[0]-w/2,Math.max(0,im.height*face[1]-w/2),w,w,x-r,y-r,2*r,2*r)
    c.restore()
    this.circle(x,y,r,null,'#ffd284',1.1)
  }
  panel(x,y,w,h,r,accent) {
    this.rect(x,y+3,w,h,r||12,'rgba(0,11,21,.42)')
    this.rect(x,y,w,h,r||12,this.vertical(y,h,'#12454a','#092e37'),accent||'#3a736a',1.2)
    this.rect(x+3,y+3,w-6,h-6,(r||12)-2,null,'rgba(248,217,145,.09)',1)
  }
  button(x,y,w,h,style,down) {
    const p=STYLES[style]||STYLES.gold
    const c=this.c, depth=h>40?4:2
    const r=h>40?12:9,cut=down?depth-1:0
    const edge=style==='gold'||style==='red'
    this.rect(x-1.7,y+1.8,w+3.4,h+depth+1,r+1,'rgba(0,10,19,.6)')
    this.rect(x,y+depth,w,h,r,p[3],edge?'#794324':'#05232b',1.45)
    y+=cut
    this.rect(x,y,w,h,r,this.vertical(y,h,p[0],[.48,p[1]],p[2]),edge?'#ffda85':p[4],1.35)
    this.rect(x+3.5,y+3.5,w-7,h-7,r-3,null,style==='gold'?'rgba(158,74,14,.60)':p[4],.95)
    this.line([x+10,y+2,x+w-10,y+2],edge?'rgba(255,244,178,.76)':'rgba(223,255,238,.22)',1.5)
    if (w>146 && h>37) {
      const ink=style==='gold'?'#a64a16':p[4]
      for (let i=0;i<2;i++) {
        c.save();c.translate(x+(i?w-12:12),y+h*.5);c.scale(i?-1:1,1)
        this.diamond(1,0,3.5,ink)
        this.diamond(7.5,0,1.6,ink)
        if(w>210) {
          this.line([1,-8,1,-11,5,-15,21,-15],ink,1)
          this.line([1,8,1,11,5,15,21,15],ink,1)
        }
        c.restore()
      }
    }
    return {text:p[5],y:y+h*.5}
  }
  icon(name,x,y,size,col) {
    const c=this.c, ink=col||C.milk
    c.save();c.translate(x,y);c.scale(size/24,size/24)
    const l=(arr,w)=>this.line(arr,ink,w||2)
    const b=(x,y,w,h,r)=>this.rect(x,y,w,h,r||2,null,ink,1.8)
    const o=(x,y,r)=>this.circle(x,y,r,null,ink,1.9)
    if(name==='close') {l([-6,-6,6,6],2.5);l([6,-6,-6,6],2.5)}
    if(name==='back'){ l([3,-8,-5,0,3,8],2.7) }
    if(name==='next'){ l([-3,-8,5,0,-3,8],2.7) }
    if(name==='arrow'){ l([-9,0,9,0]);l([3,-6,9,0,3,6]) }
    if(name==='menu'){ for(let i=-6;i<=6;i+=6)l([-7.5,i,7.5,i],2.5) }
    if(name==='pause'){l([-4,-7,-4,7],3.5);l([4,-7,4,7],3.5)}
    if(name==='check'){ l([-8,0,-2,6,8,-6],3) }
    if(name==='help') {o(0,0,9.5);this.txt('?',0,.8,16,ink,'bold')}
    if(name==='settings') {
      for(let i=0;i<8;i++) { c.rotate(PI/4);l([0,-8,0,-10.4],3.2) }
      o(0,0,7.9);o(0,0,3)
    }
    if(name==='play'){this.poly([-5,-8,8,0,-5,8],ink)}
    if(name==='home'){l([-10,-1,0,-9,10,-1]);l([-7,-3,-7,8,-2,8,-2,2,2,2,2,8,7,8,7,-3])}
    if(name==='deck') {
      b(-5,-10,12,16,1.8);l([-8,-6,-8,8,-6,10,4,10]);this.diamond(1,-2,3.3,ink)
    }
    if(name==='book') {
      l([0,9,-3,7,-10,7,-10,-8,-5,-8,0,-6,5,-8,10,-8,10,7,3,7,0,9]);l([0,8,0,-5])
      l([-7,-3,-3,-2],1.5);l([7,-3,3,-2],1.5);l([-7,1,-3,2],1.5);l([7,1,3,2],1.5)
    }
    if(name==='map') { l([-10,-6,-3,-9,3,-6,10,-9,10,6,3,9,-3,6,-10,9,-10,-6]);l([-3,-9,-3,6]);l([3,-6,3,9]) }
    if(name==='trophy') {
      l([-6,-9,6,-9,6,-3,5,1,2,4,-2,4,-5,1,-6,-3,-6,-9]);l([-6,-6,-10,-6,-9,-2,-6,0]);l([6,-6,10,-6,9,-2,6,0]);l([0,4,0,9]);l([-5,9,5,9]);this.star(0,-3,3,ink)
    }
    if(name==='sound'||name==='mute') {
      this.poly([-10,-3,-6,-3,-1,-8,-1,8,-6,3,-10,3],ink)
      if(name==='sound') {
        for(const r of [5.5,9.5]){ c.beginPath();c.arc(-1,0,r,-.9,.9);this.finish(null,ink,2) }
      } else {l([3,-3,9,3]);l([3,3,9,-3])}
    }
    if(name==='sort') {l([-5,8,-5,-8,-9,-4]);l([-5,-8,-1,-4]);l([5,-8,5,8,9,4]);l([5,8,1,4])}
    if(name==='refresh'||name==='swap') {l([-9,-2,-5,-6,8,-6,4,-10]);l([9,2,5,6,-8,6,-4,10])}
    if(name==='clear') {l([-9,0,-3,-7,9,-7,9,7,-3,7,-9,0]);l([-1,-3,5,3]);l([-1,3,5,-3])}
    if(name==='idea') {
      c.beginPath();c.arc(0,-3,6.8,2.16,7.27);this.finish(null,ink,2)
      l([-3.8,3,-3,6,3,6,3.8,3]);l([-2,9,2,9]);this.star(0,-3,3.6,ink)
    }
    if(name==='spark') {this.star(-2,1,10,ink);this.star(6,-6,5,ink);this.star(7,6,3,ink)}
    if(name==='plus'){l([-6,0,6,0]);l([0,-6,0,6])}
    if(name==='bullets'){for(let i=-6;i<=6;i+=6){this.circle(-8,i,1.4,ink);l([-3,i,8,i])}}
    c.restore()
  }
}
module.exports={Art,C,PI,TAU,clamp,lerp,fmt,ease,LATIN}
