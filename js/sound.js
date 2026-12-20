'use strict'
// 由短正弦泛音、包络和滤波噪声合成拨弦与纸牌声。没有网络音频或第三方采样。
const TAU=2*Math.PI
const notes=[261.63,293.66,329.63,392,440,523.25,587.33,659.26,784,880,1046.5]
function makeSound(factory) {
  let ctx=null,broken=false,background=null,enabled=false,visible=true
  const cache=Object.create(null)
  const rates=22050
  function render(id,seconds) {
    const a=ctx.createBuffer(1,Math.ceil(seconds*rates),rates)
    const wave=a.getChannelData(0)
    function pluck(freq,pos,length,volume,soft) {
      const start=Math.round(rates*pos),n=Math.round(rates*length)
      for(let i=0;i<n && start+i<wave.length;i++) {
        const t=i/rates,phase=TAU*freq*t
        const env=Math.min(1,t/(soft ? .013 : .004))*Math.exp(-5.8*i/n)*Math.min(1,(n-i)/80)
        const overtone=Math.sin(phase*2.003)*.24+Math.sin(phase*3.004)*.12
        wave[start+i]+=volume*env*(Math.sin(phase)+overtone*Math.exp(-t*(soft?16:7)))
      }
    }
    function sweep(pos,n,vol) {
      const start=Math.floor(pos*rates),size=Math.floor(n*rates)
      let smooth=0
      for(let i=0;i<size;i++){
        smooth=.65*smooth+.35*(Math.random()*2-1)
        wave[start+i]+=vol*smooth*Math.sin(Math.PI*i/size)
      }
    }
    function chord(ids,gap,len,vol) {ids.forEach((x,i)=>pluck(notes[x],i*gap,len,vol,true))}
    if(id==='music') {
      const beat=.32
      const lead=[2,null,4,5,7,null,5,null,4,3,2,null,1,null,null,null,0,2,3,null,4,5,4,3,2,null,0,null,1,null,null,null,2,3,4,null,7,null,6,5,4,null,3,4,2,null,null,null,3,4,5,null,4,2,1,null,0,null,2,1,0,null,null,null]
      lead.forEach((i,k)=>{
        if(i==null)return
        pluck(notes[i],k*beat,1.1,.079,true)
        if(k<60)pluck(notes[i],k*beat+.43,.78,.017,true)
      })
      ;[0,3,4,1,0,4,3,0].forEach((i,k)=>{
        pluck(notes[i]*.5,k*beat*8,2.35,.08,true)
        pluck(notes[i]*.75,k*beat*8+.96,1.32,.038,true)
      })
    } else if(id==='swap'||id==='deal') {
      for(let i=0;i<4;i++)sweep(i*.047,.065,.14)
      pluck(id==='deal'?320:210,0,.14,.09)
    } else if(id==='play') {
      sweep(.002,.125,.25);pluck(147,.008,.26,.27);pluck(294,.035,.17,.14)
    } else if(id==='tap') {
      pluck(560,0,.079,.1);sweep(0,.02,.05)
    } else if(id==='drop') {
      pluck(310,0,.09,.12)
    } else if(id==='hint')chord([3,5,7],.053,.36,.15)
    else if(id==='win')chord([0,2,3,5,7,8,10],.096,.79,.19)
    else if(id==='lost')chord([4,3,1,0],.19,.7,.17)
    else if(id==='boss') {
      pluck(98,0,.88,.27);pluck(147,.092,.78,.2);pluck(294,.22,.64,.12)
      sweep(0,.35,.075)
    } else if(id==='buy')chord([5,7,10],.058,.49,.15)
    else if(id.slice(0,4)==='pick') {
      pluck(notes[Number(id.slice(4))+1],0,.19,.155)
      sweep(0,.04,.095)
    } else if(id.slice(0,6)==='points') {
      chord(Number(id.slice(6))>1?[3,5,7,10]:[3,5,7],.07,.37,.15)
    }
    return a
  }
  function source(key,len,loop) {
    if (!cache[key])cache[key]=render(key,len)
    const node=ctx.createBufferSource()
    node.buffer=cache[key];node.loop=!!loop;node.connect(ctx.destination)
    node.onended=()=>{try{node.disconnect()}catch(_){}}
    node.start(0)
    return node
  }
  function music(on) {
    enabled=!!on
    if (!ctx)return
    try {
      if (visible && enabled && !background) background=source('music',20.48,true)
      if ((!visible || !enabled) && background) {
        const old=background;background=null;old.stop(0)
      }
    } catch(_) {}
  }
  function unlock(on) {
    if (broken)return
    try {
      if(!ctx)ctx=factory()
      if(!ctx){broken=true;return}
      if(ctx.state==='suspended' && ctx.resume) {
        const pending=ctx.resume()
        if (pending && pending.catch) pending.catch(()=>{})
      }
      music(on)
    } catch(_){broken=true}
  }
  function play(key,index) {
    if (!visible || !ctx || broken)return
    const id=(key==='pick'||key==='points')?key+index:key
    try {source(id,({win:1.45,lost:1.36,boss:.9,points:.63,buy:.65,hint:.5})[key]||.32,false)} catch(_){}
  }
  function show(on) {
    visible=on;music(enabled)
    if(ctx && !on && ctx.suspend) {
      try {
        const pending=ctx.suspend()
        if(pending && pending.catch)pending.catch(()=>{})
      } catch(_){}
    } else if(ctx && on)unlock(enabled)
  }
  return {unlock,play,music,show}
}
module.exports=makeSound
