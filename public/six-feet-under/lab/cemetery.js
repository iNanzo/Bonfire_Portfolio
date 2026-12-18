// Last Rest in world units. X/Y are combat coordinates and Z is height above
// the paving. Build the static opaque geometry once, including the light sources.
window.buildCemetery = function () {
  'use strict'
  const vertices = [], candles = [], lights = [], shadows = []
  let seed = 18461
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const stone = [0.29, 0.32, 0.42], pale = [0.47, 0.46, 0.54], iron = [.088,.092,.128]
  const bark = [.11,.093,.124], bronze = [.39,.23,.14], wax = [.9,.7,.46], lamp = [1,.7,.24]
  const tone = (c,k) => c.map(v => v*k)
  const add = (a,b) => a.map((x,i) => x+b[i])
  const sub = (a,b) => a.map((x,i) => x-b[i])
  const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u]
  const unit = a => tone(a,1/Math.hypot(...a))
  function face(a,b,c,d,color,material=0) {
    const n = unit(cross(sub(b,a),sub(c,a)))
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])vertices.push(...p,...n,...color,material)
  }
  // A pair of horizontal rings, with optional taper. Stone blocks have a
  // narrow second bevel so the edge can catch the moon and the passing shot.
  function block(x,y,z,w,d,h,col=stone,angle=0,bevel=0) {
    const u=Math.cos(angle), v=Math.sin(angle)
    function ring(s,k) {
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
        const a=i*(w*.5-s), b=j*(d*.5-s)
        return [x+u*a-v*b,y+v*a+u*b,z+k]
      })
    }
    const base=ring(0,0), shoulder=ring(0,h-bevel), top=bevel?ring(bevel,h):shoulder
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(base[i],base[j],shoulder[j],shoulder[i],col)
      if(bevel)face(shoulder[i],shoulder[j],top[j],top[i],tone(col,1.18))
    }
    face(...top,col)
  }
  function rod(a,b,r,s,col,n=6,material=0) {
    const w=unit(sub(b,a)),u=unit(cross(w,Math.abs(w[2])>.9?[0,1,0]:[0,0,1])),v=cross(w,u)
    const offsets=Array.from({length:n},(_,j)=>{
      const q=Math.PI*2*j/n
      return add(tone(u,Math.cos(q)),tone(v,Math.sin(q)))
    })
    const bottom=offsets.map(o=>add(a,tone(o,r))), top=offsets.map(o=>add(b,tone(o,s)))
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      face(bottom[j],bottom[k],top[k],s?top[j]:null,col,material)
      if(s&&j>0&&j<n-1)face(top[0],top[j],top[k],null,col,material)
    }
  }
  function post(x,y,z,h,r,s,col,n,material){
    rod([x,y,z],[x,y,z+h],r,s,col,n,material)
  }
  function vigil(x,y,z=0,n=4) {
    lights.push([x,y,z+14,1])
    for(let i=0;i<n;i++){
      const a=i*2.4, d=4.1*Math.sqrt(i), h=7+rand()*12
      const u=x+Math.sin(a)*d,v=y+Math.cos(a)*d
      post(u,v,z,h,2.12,1.83,wax,7)
      post(u,v,z+h,1,.74,.44,iron,4)
      post(u,v,z+h+1,3.5,1.15,0,lamp,5,2)
      candles.push([u,v,z+h+2.5,1])
    }
  }
  function lantern(x,y,h,side){
    const f=x+side*17
    post(x,y,0,h,2.3,1.18,iron)
    post(x,y,h,8,3,0,bronze)
    rod([x,y,h-4],[f,y,h-4],1.4,1.25,iron)
    rod([x,y,h-17],[f,y,h-4],1,1,iron)
    rod([f,y,h-4],[f,y,h-14],.85,.7,bronze)
    post(f,y,h-19,6,10,2,iron)
    post(f,y,h-20,1.5,10,10,bronze)
    post(f,y,h-36,16,5.6,7,lamp,4,2)
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      rod([f+a*5.8,y+b*5.8,h-36],[f+a*7.5,y+b*7.5,h-20],1,1,iron,4)
    }
    post(f,y,h-38,2,7,7,bronze)
    post(f,y,h-43,5,1,7,iron)
    lights.push([f,y,h-28,1.45]);candles.push([f,y,h-28,3])
  }
  function memorial(x,y,a,h=66) {
    shadows.push([x,y,27,22])
    for(let i=0;i<4;i++){
      block(x,y,i*6,38-i*5,31-i*5,6,tone(stone,.86+i*.08),a,1)
    }
    block(x,y,24,13,10,h-24,pale,a,1.3)
    block(x,y,h-22,37,10.3,11,pale,a,1)
    post(x,y,23,3,13,12,stone,4)
  }
  function wagonWheel(x,y){
    const point=(i,r)=>[x+Math.cos(i)*r,y+Math.cos(i)*r*.39,26+Math.sin(i)*r]
    for(let i=0;i<20;i++){
      const a=Math.PI*i/10,b=a+Math.PI/10
      rod(point(a,24),point(b,24),3,3,bronze,6)
      rod(point(a,26),point(b,26),1.9,1.9,iron,5)
      if(i%2===0)rod(point(a,0),point(a,23),2.1,1.3,bronze,5)
    }
    rod([x,y-4,26],[x,y+6,26],6,5,bronze,8)
    rod([x,y+6,26],[x,y+9,26],3,3,iron,6)
  }
  function tree(x,y,h,side){
    function branch(start,dx,dy,dz,r,level) {
      const end=add(start,[dx,dy,dz])
      rod(start,end,r,r*.62,bark,5)
      if(level===0)return
      branch(end,dx*.65+(rand()-.5)*18,dy*.74+(rand()-.5)*14,dz*(.58+rand()*.5),r*.63,level-1)
      if(level>1||rand()>.5){
        branch(end,(rand()-.5)*45,rand()*35-18,dz*.5,r*.47,level-1)
      }
    }
    shadows.push([x,y,36,29])
    branch([x,y,0],side*8,5,h*.37,12,5)
    for(let i=0;i<5;i++){
      const a=i*2.41
      rod([x,y,20],[x+Math.sin(a)*25,y+Math.cos(a)*27,0],5,1,bark,5)
    }
  }
  function wall(x,y,u,v,high=false) {
    const a=Math.atan2(v-y,u-x),len=Math.hypot(v-y,u-x)
    const at=t=>[x+(u-x)*t,y+(v-y)*t]
    const count=Math.ceil(len/32),rise=high?28:12
    for(let i=0;i<count;i++){
      const [px,py]=at((i+.5)/count)
      shadows.push([px,py,26,22])
      block(px,py,-4,len/count-.45,16,rise+4,tone(stone,.63+rand()*.38),a,.95)
      block(px,py,rise,len/count-.65,19,4,tone(pale,.73+rand()*.18),a,.83)
    }
    if(!high)return
    const bars=Math.floor(len/11)
    for(let i=0;i<bars;i++){
      const [px,py]=at((i+.5)/bars),z=rise+31+(i%4?0:7)
      post(px,py,rise+4,z-rise-4,1.1,1.1,iron,4)
      post(px,py,z-1,3,1.1,3,iron,4)
      post(px,py,z+2,9,3,0,iron,4)
      if(!(i%4))post(px,py,z-8,3,2.1,2.1,bronze,4)
    }
    for(const z of [rise+13,rise+25])block((x+u)/2,(y+v)/2,z,len,2.3,2.1,iron,a)
  }
  function pillar(x,y,h,a){
    shadows.push([x,y,25,24])
    for(let i=0;i<h;i+=13)block(x,y,i,25,25,12.8,tone(stone,.73+rand()*.26),a,1)
    block(x,y,h,32,32,7,pale,a,1.35)
    block(x,y,h+7,25,25,6,stone,a,1.4)
  }
  // The upper and lower terraces splay out from the walkable rectangle.
  face([-360,-480,0],[1320,-480,0],[1320,1000,0],[-360,1000,0],stone,1)
  for(const side of [-1,1]){
    const left=side<0, X=d=>left?d:960-d
    const fence=(x,y,u,v,high)=>wall(X(x),y,X(u),v,high)
    fence(-15,114,145,20,true);fence(145,20,325,20,true)
    fence(325,20,480,-78,true)
    fence(9,110,9,490,true)
    fence(-22,460,222,598,true);fence(222,598,480,598,true)
    fence(46,525,190,612,false)
    fence(98,515,275,604,true)
    fence(148,56,292,8,false)
    for(const [d,y,h] of [[17,103,52],[158,19,65],[314,20,52],[18,365,39],[55,503,52],[262,598,52]]){
      pillar(X(d),y,h,side*.46)
    }
    for(const [d,y,z] of [[88,69,32],[206,20,32],[280,20,32],[17,234,0],[101,530,32],[203,588,32],[292,598,32],[50,485,0],[330,48,0]]){
      vigil(X(d),y,z,3+Math.floor(rand()*3))
    }
    memorial(X(193),560,-side*.49,83)
    vigil(X(162),547,32,5)
    vigil(X(225),579,32,4)
    vigil(X(193),59,0,5)
    if(left)wagonWheel(240,45)
    else memorial(X(221),57,.39,57)
    memorial(X(263),-22,side*.47,84)
    memorial(X(32),left?312:250,side*.47,68)
    lantern(X(64),left?206:164,101,-side)
    lantern(X(50),454,87,-side)
    tree(X(-12),260,158,side)
    tree(X(100),616,148,side)
    tree(X(200),-45,156,side)
    // The back of the cemetery extends into mist beyond the ironwork.
    for(let i=0;i<24;i++){
      const px=X(rand()*530-80),py=-110-rand()*250
      if(i%3)block(px,py,0,19,10,28+rand()*38,stone,rand()-.5,1.5)
      else memorial(px,py,rand()-.5,58+rand()*30)
    }
    for(let i=0;i<78;i++){
      const d=rand()*475, y=(rand()<.5?39:532)+(rand()-.5)*33
      const x=X(d)
      block(x,y,0,1+rand()*5,2+rand()*4,1+rand()*2,rand()<.4?bronze:stone,rand()*3)
    }
  }
  // A stepped ossuary and narrow arch behind the court.
  for(let i=0;i<7;i++)block(480,-34-i*9,i*6,193-i*4,106,6,stone,0,1)
  for(const d of [-1,1]){
    pillar(480+d*82,-40,117,.1)
    vigil(480+d*80,-14,13,6)
    wall(480+d*64,-70,480,-70,true)
    memorial(480+d*65,650,d*.4)
  }
  return {vertices:new Float32Array(vertices), lights, candles, shadows}
}
