'use strict'
const { C, PI, LATIN }=require('./art')
const { RANKS,ITEMS }=require('./catalog')
const { suit }=require('./score')
const SUIT_INK=['#182635','#d23128','#112f35','#dd3d27']

function mark(p,s,x,y,size,col,flip) {
  const c=p.c
  c.save();c.translate(x,y);c.scale(size/20,(flip?-1:1)*size/20)
  const fill=col||SUIT_INK[s]
  if(s===3) {
    p.poly([0,-11,8.3,0,0,11,-8.3,0],fill)
  } else if(s===1) {
    c.beginPath();c.moveTo(0,9.5)
    c.bezierCurveTo(-1.8,6.4,-10,1.2,-10,-4)
    c.bezierCurveTo(-10,-10,-3,-12,0,-6.6)
    c.bezierCurveTo(3,-12,10,-10,10,-4)
    c.bezierCurveTo(10,1.2,1.8,6.4,0,9.5)
    p.finish(fill)
  } else {
    c.beginPath();c.moveTo(-1.45,.2)
    c.quadraticCurveTo(-1.2,7.5,-5,10);c.lineTo(5,10);c.quadraticCurveTo(1.2,7.5,1.45,.2)
    c.closePath();p.finish(fill)
    if (s===0) {
      c.beginPath();c.moveTo(0,-11)
      c.bezierCurveTo(-2.3,-7.6,-9.5,-3.1,-9.5,1.8)
      c.bezierCurveTo(-9.5,7,-2.7,8,0,3.9)
      c.bezierCurveTo(2.7,8,9.5,7,9.5,1.8)
      c.bezierCurveTo(9.5,-3.1,2.3,-7.6,0,-11)
      p.finish(fill)
    } else {
      p.circle(0,-5.5,5.1,fill);p.circle(-5.2,1.5,4.95,fill);p.circle(5.2,1.5,4.95,fill);p.circle(0,0,3.8,fill)
    }
  }
  c.restore()
}
const PIPS={
  2:[[0,-.65],[0,.65]],
  3:[[0,-.79],[0,0],[0,.79]],
  4:[[-1,-.7],[1,-.7],[-1,.7],[1,.7]],
  5:[[-1,-.8],[1,-.8],[0,0],[-1,.8],[1,.8]],
  6:[[-1,-.86],[1,-.86],[-1,0],[1,0],[-1,.86],[1,.86]],
  7:[[-1,-.88],[1,-.88],[0,-.45],[-1,0],[1,0],[-1,.88],[1,.88]],
  8:[[-1,-.88],[1,-.88],[0,-.45],[-1,0],[1,0],[0,.45],[-1,.88],[1,.88]],
  9:[[-1,-.94],[1,-.94],[-1,-.31],[1,-.31],[0,0],[-1,.31],[1,.31],[-1,.94],[1,.94]],
  10:[[-1,-.94],[1,-.94],[0,-.62],[-1,-.31],[1,-.31],[-1,.31],[1,.31],[0,.62],[-1,.94],[1,.94]]
}
function corners(p,w,h,col) {
  const c=p.c
  for(let i=0;i<2;i++){
    c.save();c.translate(i?0:w,i?h:0);if (i)c.rotate(PI)
    p.line([-17,6,-9,6,-6,9,-6,17],col,1)
    p.diamond(-11,11,2.4,col)
    c.restore()
  }
}
// x、y 是左上角。每种花色均用路径绘制，无需系统提供扑克符号字体。
function card(p,id,x,y,w,h,on,core) {
  const c=p.c,s=suit(id),n=id%13+2,rank=RANKS[n-2],ink=SUIT_INK[s]
  c.save();c.translate(x,y)
  const corner=Math.min(8,w*.1)
  if(on) {
    p.rect(-3,-3,w+6,h+8,corner+3,'#9c5e18','#341b16',1.3)
    p.rect(-2.6,-3.2,w+5.2,h+5.6,corner+3,'#ffc637','#fff4a4',1.6)
  } else {
    p.rect(0,4,w,h,corner,'rgba(0,15,21,.55)')
    p.rect(0,2,w,h,corner,'#bc8b50','#233328',1.4)
  }
  p.rect(0,0,w,h,corner,p.vertical(0,h,on?'#fff4c4':'#fff7e1',[.52,on?'#fff2be':'#fff0ce'],on?'#ffdfa0':'#ffe2b3'),on?'#ffd15e':'#f2c48b',1.1)
  const border=on?'#d28c25':'#dfb37c'
  p.rect(3,3,w-6,h-6,corner-2,null,border,.78)
  corners(p,w,h,border)
  const unit=Math.min(1.04,w/80,h/99)
  const tw=Math.min(20,w*.255),rh=24.7*unit
  const cx=w/2,cy=h/2
  for(let k=0;k<2;k++) {
    c.save()
    if (k) { c.translate(w,h);c.rotate(PI) }
    p.txt(rank,tw*.51+3,5+rh*.49,rh,ink,'bold','center',tw,LATIN,ink,.38)
    mark(p,s,tw*.51+3,8+rh*1.22,12.5*unit,ink)
    c.restore()
  }
  if(n===14) {
    const d=Math.min(w*.47,h*.4)
    p.diamond(cx,cy,d*.73,null,'#dda962')
    p.diamond(cx,cy,d*.63,null,'#edc88c')
    mark(p,s,cx,cy,d*.96,ink)
    p.star(cx,cy-1,d*.14,'#ffe293')
    p.star(cx,cy-d*.79,3.3,'#be8038');p.star(cx,cy+d*.79,3.3,'#be8038')
  } else if(n>10) {
    const d=Math.min(w*.269,h*.23)
    const face=['boss1','boss3','boss4'][n-11]
    p.diamond(cx,cy,d*1.47,null,'#d39b51')
    p.cameo(face,cx,cy,d*.91)
    p.diamond(cx,cy-d*1.36,3,'#c67c25')
    p.diamond(cx,cy+d*1.36,3,'#c67c25')
  } else {
    const size=Math.min(unit*(n<4?21:n<6?15.2:n<7?13.9:11.7),w*.25)
    const dx=w*(n<=6 ? .113 : .121),dy=h*.308
    PIPS[n].forEach(pair=>mark(p,s,cx+pair[0]*dx,cy+pair[1]*dy,size,ink,pair[1]>0))
  }
  if(on) {
    p.circle(w-7,7,10.4,core?'#cc3d22':'#11716a','#fff0a9',1.6)
    p.icon('check',w-7,7,14,'#fffadc')
  }
  c.restore()
}
function small(p,id,x,y,w,h) {
  const col=SUIT_INK[suit(id)]
  p.rect(x,y+2,w,h,5,'#996842')
  p.rect(x,y,w,h,5,p.vertical(y,h,'#fff9e6','#ffe2b8'),'#f6c57e',.8)
  p.txt(RANKS[id%13],x+w/2,y+h*.28,h*.47,col,'bold','center',w-4,LATIN)
  mark(p,suit(id),x+w/2,y+h*.72,h*.36,col)
}
function badge(p,id,x,y,d,glow) {
  const c=p.c
  p.rect(x,y+2,d,d,d*.2,'#041e27')
  p.rect(x,y,d,d,d*.2,'#002b38',glow?C.gold:'#427678',glow?2:1)
  const pad=glow?2.5:2
  p.clip(x+pad,y+pad,d-pad*2,d-pad*2,d*.16,()=>p.charm(id,x+d/2,y+d/2,d-pad*2))
}
function slot(p,id,x,y,w,h,glow) {
  p.rect(x,y+2,w,h,8,'#05252e')
  p.rect(x,y,w,h,8,id==null?'rgba(7,56,58,.8)':'#052732',glow?C.gold:(id==null?'#448078':'#b68143'),glow?2:1)
  if(id==null) {
    p.icon('plus',x+w/2,y+h*.43,23,'#72a195')
    p.txt('空位',x+w/2,y+h-11,11,'#80afa5')
    return
  }
  const d=Math.min(h-21,w-6)
  p.clip(x+2,y+2,w-4,h-4,6,()=>p.charm(id,x+w/2,y+2+d/2,d))
  p.rect(x+2,y+h-19,w-4,17,5,glow?'#7a3b17':'#113e42')
  p.label(ITEMS[id].name,x+w/2,y+h-10,12,glow?C.bright:C.milk)
  if(glow)p.star(x+w-4,y+5,5,C.bright)
}
module.exports={mark,card,small,badge,slot,SUIT_INK}
