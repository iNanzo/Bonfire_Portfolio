// Last Rest • Silver Glass. All attack areas are drawn in the simulation plane.
// The scenery and characters come from an orthographic 35.264° camera.
(() => {
'use strict'
const TAU=Math.PI*2, P=1/Math.sqrt(3), O=270*(1-P), Y=y=>O+P*y
const clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n))
const frost='#bffbff', gold='#ffc75b', ivory='#fff9de', ink='#060e19', danger='#ff5049', lilac='#e6b3ff'
const ready=Promise.all([Actors.ready,Scenery.ready])
let frame={x:0,y:0,w:960,h:540}, unshaken=frame, bloom=true, clock=0, shake=0, hurt=0
// Screen shake must never change the sampled attack direction.
const world=(x,y)=>({x:unshaken.x+x*unshaken.w,y:(unshaken.y+y*unshaken.h-O)/P})
const sparks=[], effects=[], ghosts=[], lights=new Map()
let lastStep=-1, seed=18414
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const rain=Array.from({length:136},()=>[rnd(),rnd(),rnd()])
function clear(){
  shake=hurt=clock=0; sparks.length=effects.length=ghosts.length=0;lastStep=-1
}
function line(c,x,y,u,v,col,w=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(c,col,w)
}
function stroke(c,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function fill(c,col){c.fillStyle=col;c.fill()}
function oval(c,x,y,r,h,col,w=0){
  c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);if(w)stroke(c,col,w);else fill(c,col)
}
function star(c,x,y,r,col,inner=ivory){
  c.beginPath()
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,q=i%2?r*.24:r;c.lineTo(x+Math.cos(a)*q*.79,y+Math.sin(a)*q)
  }
  c.closePath();stroke(c,col,Math.max(1,r*.23));fill(c,inner)
}
function arrow(c,x,y,r,col,w){
  c.beginPath();c.moveTo(x-r*.6,y-r);c.lineTo(x+r*.35,y);c.lineTo(x-r*.6,y+r);stroke(c,col,w)
}
// Draw cached falloffs. All particulates and lights have independent visual state.
function glow(c,x,y,r,col,alpha=.7) {
  if(!bloom||r<1||alpha<=0)return
  if(!lights.has(col)){
    if(lights.size>64)lights.clear()
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96
    const a=canvas.getContext('2d'),gr=a.createRadialGradient(48,48,0,48,48,48)
    gr.addColorStop(0,'#fff');gr.addColorStop(.32,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)')
    a.fillStyle=gr;a.fillRect(0,0,96,96);a.globalCompositeOperation='source-in'
    a.fillStyle=col;a.fillRect(0,0,96,96);lights.set(col,canvas)
  }
  const was=c.globalAlpha;c.globalAlpha*=alpha
  c.drawImage(lights.get(col),x-r,y-r,2*r,2*r);c.globalAlpha=was
}
function particle(x,y,a,speed,col,life=.26,gravity=450,width=1.3){
  if(sparks.length<164)sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-45,col,life,ttl:life,gravity,width})
}
function fx(kind,x,y,o={}){
  if(kind==='arrival'){window.banner?.(o.text);return}
  if(kind==='shake'){shake=Math.max(shake,Math.min(6,o.amount||2));return}
  if(kind==='hurt'){hurt=.33;return}
  if(kind==='burst'){
    for(let i=0;i<(o.count||7);i++){
      const risen=o.color==='#82f8dc'
      particle(x,Y(y)-12,rnd()*TAU,35+rnd()*150,i%4?o.color:ivory,.14+rnd()*.29,risen?90:440,risen?2:1.1)
    }
    return
  }
  if(kind==='text'&&+o.text>0){
    let tier=0
    for(let i=effects.length-1;i>=0;i--){
      const old=effects[i]
      if(old.age>.42)break
      if(old.kind!=='text'||Math.abs(old.x-x)>37||Math.abs(old.y-y)>28)continue
      if(old.x===x&&old.y===y&&old.age<.05&&+old.text>0){
        old.text=String(+old.text+Number(o.text))
        if(o.crit){old.crit=true;old.color=o.color}
        return
      }
      tier++
    }
    if(tier>2&&!o.crit)return
    o={...o,tier:tier%3}
  }
  if(kind==='shot'){
    // Capture the muzzle in the same simulation tick that resolved the hit.
    if(o.origin){
      const p=o.origin,a=o.angle??p.aim??0,m=Actors.muzzle(p,a)
      x=m.x;y=Y(p.y)+(m.y-p.y)
      if(Math.abs(a-p.aim)<.03||o.sun){
        const angle=Math.atan2(Math.sin(a)*P,Math.cos(a))
        for(let i=0;i<(o.sun?12:4);i++)particle(x,y,angle+rnd()*1.8-.9,100+rnd()*190,i%2?ivory:gold,.13+rnd()*.14)
        if(o.origin.hero!=null)particle(x,y,angle+Math.PI+.6,115,gold,.37,820,2.2)
      }
    }else y=Y(y)-13
    const impact=o.target?.type===4?Y(o.target.y)-81:Y(o.y2)-15
    o={...o,y2:impact,foot:o.origin?.y,land:o.target?.y}
    if(o.target?.type===4){
      for(let i=0;i<9;i++)particle(o.x2,impact,rnd()*TAU,60+rnd()*131,i%3?'#ff672a':ivory,.12+rnd()*.19,415)
    }
  }
  const life={shot:o.sun?.24:.14,lightning:.19,ring:.39,slash:.23,text:o.crit?.78:.59,dash:.21}[kind]
  if(!life)return
  effects.push({...o,x,y,kind,life,age:0,drift:rnd()-.5})
  if(effects.length>112)effects.shift()
}
function flare(c,x,y,angle,r,col){
  glow(c,x,y,2.4*r,col,.84)
  c.save();c.translate(x,y);c.rotate(angle)
  c.beginPath()
  for(const [a,b] of [[-.5,0],[-.1,-.15],[-.2,-.72],[.24,-.2],[.86,-.42],[.56,-.12],[1.7,0],[.43,.12],[.76,.51],[.15,.2],[-.04,.59],[-.07,.13]])c.lineTo(a*r,b*r)
  c.closePath();stroke(c,col,2.3);fill(c,'#ffffeb');c.restore()
}
function showEffect(c,e,motion){
  const t=clamp(e.age/e.life),s=1-t,col=e.color||gold,k=e.kind,amp=motion?1:0
  const x=e.x,y=k==='shot'?e.y:Y(e.y),u=e.x2,v=k==='shot'?e.y2:Y(e.y2)
  c.save();c.globalAlpha=Math.min(1,s*1.7)
  if(k==='shot'){
    const a=Math.atan2(v-y,u-x),x0=x+(u-x)*t*.82*amp,y0=y+(v-y)*t*.82*amp
    const light=col==='#ffda86'?'#ffad34':col
    if(bloom){c.globalAlpha=s*.19;line(c,x0,y0,u,v,light,e.sun?17:5)}
    c.globalAlpha=s;line(c,x0,y0,u,v,light,e.sun?7:2.6);line(c,x0,y0,u,v,ivory,e.sun?3:1.1)
    flare(c,x,y,a,(e.sun?29:19)*s,light)
    if(motion)flare(c,u,v,a+Math.PI,(e.sun?21:e.target?.type===4?16:9)*s,light)
  }else if(k==='dash'){
    const a=Math.atan2(v-y,u-x),d=Math.hypot(v-y,u-x),red=col==='#ff6355'
    c.translate(x,y-10);c.rotate(a)
    c.globalAlpha=.2*s;line(c,0,0,d,0,col,32)
    c.globalAlpha=s*.8
    for(let i=0;i<5;i++){
      const h=(i-2)*5
      line(c,t*d*.65*amp,h*(1+.5*amp*s),d-i*2,h*.45,i%2?col:red?'#ffc8a3':ivory,2.5*s)
    }
    star(c,0,0,12*s,col)
  }else if(k==='lightning'){
    const n=Math.max(2,Math.floor(Math.hypot(u-x,v-y)/10))
    c.beginPath();c.moveTo(x,y)
    for(let j=1;j<n;j++){
      const a=j/n,b=(.4+.6*s)*Math.sin(j*25.36+e.drift*73+Math.floor(t*4)*amp*4)
      c.lineTo(x+(u-x)*a+b*5,y+(v-y)*a+b*9)
    }
    c.lineTo(u,v)
    c.globalAlpha=s*.24;stroke(c,col,8)
    c.globalAlpha=s;stroke(c,col,3);stroke(c,'white',1.4);star(c,u,v,7*s,col)
  }else if(k==='ring'){
    const r=(e.r||52)*(motion?1-s**3:1)
    c.translate(x,y);c.scale(1,P)
    oval(c,0,0,r,r,col,1+s*2);c.globalAlpha*=.18
    oval(c,0,0,r*.94,r*.94,col,7);oval(c,0,0,r,r,col)
  }else if(k==='slash'){
    const r=e.r||80,bright=col==='#ffda86'?'#f85742':col
    c.translate(x,y-10);c.scale(1,P);c.rotate(e.angle||0)
    // The arm moves from -1.4 to +1.4 radians over the attack animation.
    const f=motion?clamp((e.age+.025)/.18):1, start=-1.54,end=start+3.08*f
    c.beginPath();c.arc(0,0,r,start,end)
    c.arc(0,0,r*.82,end,start,true);c.closePath()
    c.globalAlpha=.55*s;fill(c,bright);c.globalAlpha=s
    for(const [radius,thickness,color] of [[r,11,bright],[r,4,ivory],[r*.9,1.6,col],[r*1.04,2,bright]]){
      c.beginPath();c.arc(0,0,radius,start,end);stroke(c,color,thickness)
    }
    if(motion){
      star(c,r*Math.cos(end),r*Math.sin(end),11*s,bright)
      // Tracer fragments peel away from the trailing edge of the cut.
      for(let j=0;j<9;j++){
        const a=start+(end-start)*j/9
        c.beginPath();c.arc(0,0,r*(.68+(j%3)*.17+t*.21),a,a+.12+(j%2)*.17)
        stroke(c,j%3?ivory:bright,1.9*s)
      }
    }
  }else if(k==='text'){
    const size=(e.crit?18:13)+Math.round(amp*4*Math.max(0,1-t*4))
    const tx=clamp(x+(e.hangman?-82:0)+e.drift*(10+amp*14*t)+(e.tier===1?-19:e.tier===2?19:0),frame.x+18,frame.x+frame.w-18)
    const ty=Math.max(frame.y+frame.h*.19,y-(e.hangman?68:32)-amp*(1-s*s)*24-(e.tier===1?13:0))
    c.textAlign='center';c.lineJoin='round';c.font='bold '+size+'px Georgia,serif'
    c.strokeStyle='#13121a';c.lineWidth=3;c.strokeText(e.text,tx,ty)
    c.fillStyle=col;c.fillText(e.text,tx,ty)
  }
  c.restore()
}
// Ground truth for hostile actions. Keep the outer contour stable until impact.
// Charge corridors and projectile lanes are different sizes. Arrows indicate travel.
function telegraph(c,q,g){
  const t=clamp(q.progress),hot=t>.75,accent=q.color||danger,busy=g.tells.length>5
  c.save();c.translate(q.x,Y(q.y));c.scale(1,P)
  const contour=()=>{
    c.globalAlpha=.14+.21*t;fill(c,'#ef2239');c.globalAlpha=.85;stroke(c,'#370d20',4.7)
    c.globalAlpha=1;c.setLineDash([9,4]);stroke(c,hot?'#ffaca2':'#ff635b',2.7);c.setLineDash([])
  }
  if(q.fans?.length){
    // The safe gaps between shotgun pellets are actionable information.
    const max=q.kind==='line'?Math.hypot(q.x2-q.x,q.y2-q.y):195
    for(const {a,count,spread} of q.fans){
      const d=spread>1?Math.min(175,max):max
      c.save();c.rotate(a-(count-1)*spread*.5)
      for(let j=0;j<count;j++){
        c.globalAlpha=.11+.14*t
        line(c,0,0,d,0,danger,10)
        c.globalAlpha=.9
        line(c,0,0,d,0,'#370d20',3.3)
        line(c,0,0,d,0,danger,1.6)
        arrow(c,d*(.32+.55*t),0,7,hot?ivory:'#ffada1',2.6)
        c.rotate(spread)
      }
      c.restore()
    }
  }else if(q.kind==='line'){
    const dx=q.x2-q.x,dy=q.y2-q.y,len=Math.hypot(dx,dy)
    const charge=q.r>5, r=(charge?q.owner.r:q.r+1)+g.r
    c.rotate(Math.atan2(dy,dx))
    if(q.owner.type===4){
      // Pin the edge to the collision corridor throughout the axe wind-up.
      c.beginPath();c.arc(len,0,r,-Math.PI/2,Math.PI/2);c.arc(0,0,r,Math.PI/2,Math.PI*1.5);c.closePath();contour()
      c.globalAlpha=.12+.13*t
      c.fillStyle='#ff2538';c.fillRect(0,-r,len*t,2*r)
      c.globalAlpha=1;arrow(c,len-16,0,10,hot?ivory:'#ff484d',4)
      c.restore()
      return
    }
    if(busy){
      // Keep every threatened lane, reduce decoration and overdraw in a swarm.
      c.lineCap='round'
      c.globalAlpha=.09+.08*t;line(c,0,0,len,0,danger,2*r)
      c.globalAlpha=.82;line(c,0,0,len,0,hot?'#ffb597':danger,1.75)
      if(charge){
        line(c,0,-r,len,-r,danger,1.55);line(c,0,r,len,r,danger,1.55)
      }
      arrow(c,len*t,0,7,'#ffd3a9',2.4)
      c.restore()
      return
    }
    c.beginPath();c.arc(len,0,r,-Math.PI/2,Math.PI/2);c.arc(0,0,r,Math.PI/2,Math.PI*1.5);c.closePath()
    contour()
    c.globalAlpha=.24;line(c,0,0,len*t,0,accent,2*r)
    c.globalAlpha=1;line(c,0,0,len,0,hot?ivory:accent,1.75)
    for(let i=28;i<len-6;i+=50)arrow(c,i,0,Math.min(13,r*.6),i<=len*t?'#fff3d9':'#ffaf9b',2.5)
  }else {
    const r=q.r+4
    c.beginPath();c.arc(0,0,r,0,TAU);contour()
    const inner=r*t
    c.globalAlpha=.23;oval(c,0,0,inner,inner,accent)
    c.globalAlpha=.93;oval(c,0,0,inner,inner,hot?ivory:'#ff908c',2)
    for(let i=0;i<4;i++){
      c.rotate(TAU/4);line(c,4,0,11,0,'#ffeacc',2.2)
      arrow(c,-r+9,0,5,'#ffc2a9',2.1)
    }
  }
  c.restore()
}
function height(g,p){
  if(p.type===4)return 139
  if(p===g||p===g.echo)return g.hero===0&&[0,7].includes(g.weapons[g.slot])?100:75
  return p.type>=4?106:50
}
function mirrors(c,g,p,motion){
  const hero=p===g,echo=p===g.echo,boss=p.type>=4,friend=echo||p.life!=null
  const x=p.x,y=Y(p.y),h=height(g,p)
  c.save()
  if(g.lab.rain!==false&&!p.spawn&&(hero||boss||echo||g.enemies.length<18)){
    c.save();c.translate(0,y+1);c.transform(1,0,.12,-.51,.1*Math.sin(clock*6),0)
    c.translate(0,-p.y);c.globalAlpha=hero?.2:echo?.21:.14
    Actors.draw(c,g,p,hero,friend,clock,motion);c.restore()
  }
  if(p.type===4||hero&&h===100){
    // Project this pose away from the moon, keeping the foot pivot planted.
    c.save();c.translate(x,y);c.transform(.89,0,-.59,.3,0,0)
    c.translate(-x,-p.y);c.globalAlpha=.55
    Actors.draw(c,g,p,hero,friend,clock,motion,true);c.restore()
    if(p.type===4){
      oval(c,x+p.face*51,y+6,19,6,'rgba(2,5,14,.69)')
      oval(c,x-p.face*51,y-5,17,6,'rgba(2,5,14,.69)')
    }
  }
  oval(c,x,y,h*.42,h*.108,'rgba(3,9,16,.35)')
  oval(c,x,y,h*.20,h*.065,'rgba(4,7,13,.43)')
  if(hero){
    c.translate(x,y);c.scale(1,P)
    const charged=g.patron===0&&g.sun>=1
    const col=charged?gold:'#ffda86'
    oval(c,0,0,30,30,ink,2.65)
    c.setLineDash([24,3,4,3,10,3]);oval(c,0,0,30,30,col,1.7);c.setLineDash([])
    oval(c,0,0,34,34,'#ffe2a273',.84)
    if(g.patron===0&&g.sun>0){
      c.beginPath();c.arc(0,0,30,-Math.PI/2,g.sun*TAU-Math.PI/2);stroke(c,ink,5);stroke(c,gold,3)
      if(charged)glow(c,0,0,56,gold,.52)
    }
    c.rotate(g.aim||0);arrow(c,31,0,6,ink,5);arrow(c,31,0,6,col,2.7)
  }else if(friend){
    const r=echo?30:16
    c.setLineDash([6,4]);oval(c,x,y,r,P*r,echo?lilac:frost,echo?2:1.5);c.setLineDash([])
    if(echo){
      c.beginPath();c.ellipse(x,y,r-4,(r-4)*P,0,-Math.PI/2,clamp(p.life/2)*TAU-Math.PI/2);stroke(c,lilac,1.5)
    }
  }
  c.restore()
}
function actor(c,g,p,motion){
  const hero=p===g,echo=p===g.echo,friend=echo||p.life!=null,boss=p.type>=4
  const x=p.x,y=Y(p.y),h=height(g,p)
  const charged=hero&&g.patron===0&&g.sun>=1
  if(charged)glow(c,x,y-34,67,gold,.45)
  if(echo)glow(c,x,y-43,62,'#b25fff',.52)
  if(p.poison>0||p.burn>0){
    const color=p.burn>0?'#ff8416':'#cdfc73'
    glow(c,x,y-h*.26,h*.62,color,.53);c.fillStyle=color
    for(let j=0;j<4;j++)c.fillRect(x+Math.sin(j*1.6+clock*2)*h*.19,y-(clock*1.3+j*.25)%1*h*.67,2,3)
  }
  c.save()
  c.translate(0,y-p.y)
  c.imageSmoothingEnabled=false
  if(echo)c.globalAlpha=clamp(p.life*3,.28,.73)
  const points=Actors.draw(c,g,p,hero,friend,clock,motion);c.restore()
  if(points&&!p.spawn){
    c.save();c.globalCompositeOperation='lighter'
    if(points.flame){
      const [u,v]=points.flame,[a,b]=points.neck
      glow(c,x+u,y+v,16+2*Math.sin(clock*14),echo?lilac:'#ff621c',.76)
      glow(c,x+a,y+b,10,echo?lilac:'#ff2806',.61)
    }else{
      const [u,v]=points.rope,[a,b]=points.blade
      const power=p.lock>0||p.charge>0
      glow(c,x+u,y+v,power?40:28,'#ff4808',.45+.08*Math.sin(clock*8))
      glow(c,x+u,y+v+13,13,'#ff740b',.74)
      if(power||p.fireTime>0){
        glow(c,x+a,y+b,24,'#fc280b',.88)
        if(motion){
          for(let i=0;i<5;i++){
            const f=(clock*2+i*.2)%1
            c.globalAlpha=1-f
            line(c,x+a-22*f*p.face,y+b-28*f*f,x+a-22*f*p.face-2,y+b-28*f*f+3,i%2?gold:'#ff4014',1.5)
          }
        }
      }
    }
    c.restore()
  }
  if(hero){
    if(g.iFrames>0||g.runLeft>0)star(c,x-18,y-28,6,frost)
    if(charged)star(c,x,y-h-7,7,gold)
  }else if(echo){
    c.save();c.translate(x,y-h-9);c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-5,-5,10,10)
    c.strokeStyle=lilac;c.lineWidth=1.5;c.strokeRect(-5,-5,10,10)
    c.fillStyle=lilac;c.fillRect(-2,-2,4,4);c.restore()
  }else if(!friend){
    // The boss has its own HUD. Keep health pips small and local for injured mobs.
    if(p.hp<p.maxhp&&!boss){
      c.fillStyle='#0c0911';c.fillRect(x-12,y-h-5,24,4)
      c.fillStyle=p.burn>0?'#ffad35':p.poison>0?'#cdfe58':'#ff5c4d'
      c.fillRect(x-11,y-h-4,22*clamp(p.hp/p.maxhp),2)
    }
    if(p.type!==4&&(p.lock>0||p.charge>0)&&(boss||g.tells.length<=5)){
      const a=Math.max(frame.y+frame.h*.165+8,y-h-12)
      glow(c,x,a,17,danger,.8)
      c.save();c.translate(x,a);c.rotate(Math.PI/4);c.fillStyle='#360e1d';c.fillRect(-6,-6,12,12)
      c.strokeStyle=danger;c.lineWidth=1.5;c.strokeRect(-6,-6,12,12)
      c.rotate(-Math.PI/4);c.fillStyle='#ffedbf';c.fillRect(-1,-5,2,6);c.fillRect(-1,2,2,2);c.restore()
    }
  }
}
function loot(c,g){
  for(const d of g.drops){
    const {x}=d,y=Y(d.y),r=d.value>1?10:6.5
    glow(c,x,y-8,r*3,'#ffab14',.52)
    Scenery.drop(c,x,y-r*1.72+Math.sin(clock*3+x)*1.8,r)
  }
  for(const d of g.remains||[]){
    const {x}=d,y=Y(d.y)
    c.save();c.translate(x,y);c.scale(1,P)
    c.globalAlpha=.66;oval(c,0,0,32,32,'#0c1d21',2)
    c.setLineDash([2,4]);oval(c,0,0,32,32,'#ceff8c',2);c.setLineDash([])
    c.globalAlpha=1;c.beginPath();c.arc(0,0,27,-Math.PI/2,clamp(d.life/8)*TAU-Math.PI/2)
    stroke(c,'#b7f779',2.1);c.restore()
    glow(c,x,y-6,28,'#c9ff53',.72)
    Scenery.drop(c,x,y-14,9,'carrion')
  }
}
function reticle(c,g){
  if(!g.aiming||!['twin','assist'].includes(g.lab.aim))return
  const w=Loot.weapons[g.weapons[g.slot]],dx=Math.cos(g.aim),dy=Math.sin(g.aim)*P
  const len=w.reach*(1+(w.melee?g.stats.reach:g.stats.range))
  const d=Math.min(len,136),x=g.x+dx*d,y=Y(g.y)+dy*d-22
  // While firing, the luminous tracer already shows the path.
  if(g.fireTime>0&&!w.melee)return
  c.save();c.setLineDash([4,5]);c.globalAlpha=.65
  line(c,g.x+dx*36,Y(g.y)+dy*36-22,g.x+dx*len,Y(g.y)+dy*len-22,ivory,1.4)
  c.setLineDash([]);c.globalAlpha=.98;oval(c,x,y,7,7,ink,3);oval(c,x,y,7,7,ivory,1.6)
  c.translate(x,y)
  for(let i=0;i<4;i++){c.rotate(TAU/4);line(c,5,0,11,0,ivory,2)}
  c.restore()
}
function weather(c){
  // Group foreground layers into two strokes. No random calls during playback.
  const {x,y,w,h}=frame
  c.save()
  for(let k=0;k<2;k++){
    c.beginPath()
    for(let j=k;j<rain.length;j+=2){
      const [a,b,d]=rain[j],speed=1.2+d*.5
      const q=(b+clock*speed)%1
      const u=x+((a-.09*q+1)%1)*w,v=y+q*(h+22)-20
      c.moveTo(u,v);c.lineTo(u-(3+k),v+8+d*13)
    }
    stroke(c,k?'rgba(184,226,243,.18)':'rgba(170,220,254,.10)',k?.7:1.15)
  }
  for(let j=0;j<32;j++){
    const [a,b,d]=rain[j],phase=(d+clock*1.6)%1
    c.globalAlpha=(1-phase)*.44
    oval(c,55+a*850,169+b*226,phase*8,phase*3.7,'#9bcbe4',.87)
  }
  c.restore()
}
function bullets(c,g,motion){
  for(const b of g.bullets){
    const col=b.color||danger,r=b.r||4,y=Y(b.y)
    if(motion)line(c,b.x,y,b.x-b.vx*.078,y-b.vy*P*.078,col,r*.77)
    glow(c,b.x,y,r*3.7,col,.78)
    oval(c,b.x,y,r+1.3,r+1.3,'#2b0712');oval(c,b.x,y,r,r,col);oval(c,b.x,y,r*.59,r*.59,'#fffdeb')
  }
}
function threats(c,g){
  const {x,y,w,h}=frame
  const bins=new Set()
  const mark=(p,urgent)=>{
    if(!p||p.x==null||p.y==null)return
    const u=(p.x-x)/w,v=(Y(p.y)-y)/h
    const underThumb=(u<.23&&v>.58)||(u>.767&&v>.49)||(u>.66&&v>.79)
    if(u>.024&&u<.976&&v>.17&&v<.88&&!underThumb)return
    const turn=Math.atan2(Y(p.y)-Y(g.y),p.x-g.x)
    const bucket=Math.round(turn*14/TAU+14)%14
    if(bins.has(bucket))return
    bins.add(bucket)
    // Intersect the player-to-threat ray with the safe perimeter.
    const limX=underThumb?(u<.5?.24:.75):u<.5?.035:.965
    const limY=v<.5?.19:underThumb?(u<.5?.6:.47):.82
    const dx=p.x-g.x,dy=Y(p.y)-Y(g.y)
    const kx=dx?(x+w*limX-g.x)/dx:Infinity,ky=dy?(y+h*limY-Y(g.y))/dy:Infinity
    const k=Math.min(kx>0?kx:Infinity,ky>0?ky:Infinity,1)
    const tx=clamp(g.x+k*dx,x+w*.035,x+w*.965)
    const ty=clamp(Y(g.y)+k*dy,y+h*.19,y+h*.825)
    c.save();c.translate(tx,ty);c.scale(h/396,h/396);c.rotate(turn)
    arrow(c,0,0,8,ink,6.7);arrow(c,0,0,8,urgent?'#ff6257':gold,3.7)
    if(urgent){arrow(c,-7,0,6,ink,5);arrow(c,-7,0,6,ivory,2.25)}
    c.restore()
  }
  for(const q of g.tells)mark(q.owner?.x!=null?q.owner:q,true)
  for(const e of g.enemies)if(e.charge>0||e.type>=4)mark(e,e.charge>0)
  for(const b of g.bullets){
    const dx=g.x-b.x,dy=g.y-b.y-13
    if(b.vx*dx+b.vy*dy>0&&Math.abs(dx*b.vy-dy*b.vx)<Math.hypot(b.vx,b.vy)*48)mark(b,true)
  }
}
function edge(alpha,col){
  const cv=document.createElement('canvas');cv.width=512;cv.height=256
  const c=cv.getContext('2d');c.scale(2,1)
  const radial=c.createRadialGradient(128,128,38,128,128,174)
  radial.addColorStop(0,'transparent');radial.addColorStop(.48,col+'0e');radial.addColorStop(1,col+alpha)
  c.fillStyle=radial;c.fillRect(0,0,256,256)
  return cv
}
const vignette=edge('ac','#010c1a'),blood=edge('ff','#ec0d22')
function camera(c,g,motion){
  const aspect=c.canvas.width/c.canvas.height
  const h=Math.min(396/(g.lab.zoom||1),1344/aspect,612),w=h*aspect
  // Preserve aiming space and the entire hunter silhouette clear of touch controls.
  // Track travel gradually near the centre, then protect the thumb margins.
  const follow=clamp((w-330)/370)
  const cx=g.x+(480-g.x)*.83*follow
  const x=clamp(clamp(cx-w*.5,g.x-w*.69,g.x-w*.26),-192,1152-w)
  const y=clamp(clamp(267-h*.5,Y(g.y)-h*.67,Y(g.y)-h*.51),-44,584-h)
  const kick=motion?shake*(g.lab.shake??1):0
  unshaken={x,y,w,h}
  frame={x:x+(kick?(rnd()-.5)*kick:0),y:y+(kick?(rnd()-.5)*kick:0),w,h}
  const s=c.canvas.height/h
  c.setTransform(s,0,0,s,-s*frame.x,-s*frame.y)
}
const emitters=new Float32Array(16)
function illuminate(c,g,motion){
  emitters.fill(0)
  if(g.hero===0)emitters.set([g.x,g.y,82,.23+.04*Math.sin(clock*12)])
  const boss=g.enemies.find(p=>p.type===4)
  if(boss)emitters.set([boss.x,boss.y,66,boss.lock>0||boss.charge>0?.94:.39],4)
  if(motion&&bloom){
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i]
      if(e.kind!=='shot'||e.foot==null)continue
      const intensity=(1-e.age/e.life)**2
      emitters.set([e.x,e.foot,43,intensity*1.36],8)
      if(e.land!=null)emitters.set([e.x2,e.land,39,intensity*.96],12)
      break
    }
  }
  const wet=g.lab.rain!==false
  const flash=wet&&bloom?Math.max(0,1-(clock+7.6)%11.8*3.7)**2:0
  Scenery.draw(c,clock,motion,bloom,wet,flash,emitters)
}
function draw(c,g,dt,motion=true){
  if(!g)return
  dt=clamp(dt||0,0,.085)
  if(motion)clock+=dt
  bloom=g.lab.bloom!==false
  c.save()
  camera(c,g,motion)
  illuminate(c,g,motion)
  const cast=[...g.enemies,...g.allies].filter(p=>p.x>frame.x-130&&p.x<frame.x+frame.w+130&&Y(p.y)>frame.y-80&&Y(p.y)<frame.y+frame.h+183)
  if(g.echo)cast.push(g.echo)
  cast.sort((a,b)=>a.y-b.y)
  cast.push(g)
  for(const p of cast)mirrors(c,g,p,motion)
  if(g.lab.rain!==false&&motion)weather(c)
  loot(c,g)
  for(const q of g.tells)telegraph(c,q,g)
  // Short-lived pose snapshots keep the dash path readable on the wet floor.
  if(g.dashing>0&&motion&&clock-lastStep>.029){
    ghosts.push({x:g.x,y:g.y,heading:g.heading,aim:g.aim,hero:g.hero,face:g.face,fireTime:0,time:clock,moving:true})
    lastStep=clock
  }
  while(ghosts.length&&(!motion||clock-ghosts[0].time>.16))ghosts.shift()
  for(const p of ghosts){
    c.save();c.translate(0,Y(p.y)-p.y);c.globalAlpha=.34*(1-(clock-p.time)/.16)
    Actors.draw(c,g,p,true,false,p.time,motion);c.restore()
  }
  for(const p of cast)actor(c,g,p,motion)
  reticle(c,g)
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i];p.life-=dt
    if(!motion||p.life<=0){sparks.splice(i,1);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt
    c.globalAlpha=clamp(p.life/p.ttl*1.8)
    line(c,p.x,p.y,p.x-p.vx*.031,p.y-p.vy*.031,p.col||gold,p.width)
    c.fillStyle=ivory;c.fillRect(p.x-1,p.y-1,1.5,1.5)
  }
  c.globalAlpha=1
  for(const e of effects)if(e.kind!=='text')showEffect(c,e,motion)
  for(const e of effects)if(e.kind==='text')showEffect(c,e,motion)
  for(let i=effects.length-1;i>=0;i--){
    const e=effects[i];e.age+=dt;if(e.age>=e.life)effects.splice(i,1)
  }
  c.drawImage(vignette,frame.x,frame.y,frame.w,frame.h)
  if(hurt>0||g.hp<g.maxhp*.26){
    c.globalAlpha=Math.max(hurt*(motion?2:1),g.hp<g.maxhp*.26?.3+Math.sin(clock*4)*.07:0)
    c.drawImage(blood,frame.x,frame.y,frame.w,frame.h);c.globalAlpha=1
  }
  bullets(c,g,motion);threats(c,g)
  c.restore()
  shake=Math.max(0,shake-32*dt);hurt=Math.max(0,hurt-dt)
}
window.Render={draw,ready,clear,world}
window.fx=fx
})()
