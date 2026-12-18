// Six Feet Under • one simulation for touch, keyboard and replay.
(function () {
  'use strict'
  const TAU=2*Math.PI, WARM='#ffda86', COLD='#82f8dc', RED='#ff6355', GHOST='#c58dff'
  const enemies=[
    // Name, health, speed, collision radius, contact
    ['Wayward Soul',18,49,11,7], ['Deadeye',26,39,12,7],
    ['Wraith',31,50,13,8], ['Hellhound',24,62,12,8],
    ['The Hangman',530,49,23,13], ['Winter Hart',1180,58,25,14],
    ['Saint Winchester',1120,46,27,14], ['The Empty Rider',2550,62,30,15]
  ]
  const schedule=[[30,4],[75,6],[120,5],[180,7]]
  const keys='dmg gun melee rate range speed armor crit critDmg reload shots pierce bounce reach knock cd dash magnet xp gold luck last swap execute blood burn poison lightning mirror minion nova heal explode autoGun autoMelee revive dashNova phantom funeral judgment shroud reaper tempest meleeHeal carrionHeal'.split(' ')
  const weapons=()=>window.Loot.weapons
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
  const offset=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})
  const fx=(name,x,y,opts={})=>window.fx(name,x,y,opts)
  const sound=name=>window.sound.play(name)
  const text=(p,t,color=GHOST,crit=false)=>fx('text',p.x,p.y-(p.r||12)*1.85,{text:t,color,crit,hangman:p.type===4})
  const burst=(p,color,count)=>fx('burst',p.x,p.y-(p.r||12),{color,count})
  const ring=(p,r,color)=>fx('ring',p.x,p.y,{r,color})
  const shake=amount=>fx('shake',0,0,{amount})
  const face=(p,x)=>{if(Math.abs(x)>.005)p.face=x>0?1:-1}
  function keep(p,minX=54,minY=95,maxX=906,maxY=493) {
    p.x=clamp(p.x,minX,maxX)
    p.y=clamp(p.y,minY,maxY)
  }
  // Gameplay randomness stays independent of particle counts and screen shake.
  function roll(g) {
    g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0
    return g.seed/4294967296
  }
  function nearest(g,from,max=Infinity,ignore) {
    let best, d=max
    for(const e of g.enemies) if(e.hp>0 && e.spawn<=0 && !ignore?.has(e)){
      const r=distance(e,from)
      if(r<=d){d=r;best=e}
    }
    return best
  }
  function equip(g,slot,id){
    g.weapons[slot]=id
    g.ammo[slot]=weapons()[id].mag
    g.reload[slot]=0
    g.delays[slot]=0
  }
  function pact(g,id){
    g.patron=[0,1,3].includes(id)?id:-1
    g.boundPatron=null
    g.echo=null;g.remains=[];g.sun=0;g.pactUses=0
    window.Loot.bind(g)
  }
  function clear(g){
    for(const k of ['enemies','tells','bullets','drops','allies','remains','events'])g[k].length=0
    g.echo=null;g.shotLeft=0;g.lockTarget=null
  }
  function resetBuild(g){
    g.stats=Object.fromEntries(keys.map(k=>[k,0]))
    g.hp=g.maxhp=100;g.owned=[];g.level=1;g.xp=0;g.need=5
    g.allies=[];g.drops=[]
    for(const e of g.enemies)e.poison=e.burn=e.kx=e.ky=0
    for(const k of ['dashCd','skillCd','swapCd','phantomCd','shotLeft','runLeft','swapLeft','shotCount','swingCount'])g[k]=0
    for(let i=0;i<2;i++)equip(g,i,g.weapons[i])
    pact(g,g.patron)
  }
  function create(hero=0,patron=-1,gear=[0,7],seed=Math.random()*4294967296,lab={}){
    const g={hero,patron,lab,aim:0,heading:0,aiming:false,spawnSeed:seed>>>0,seed:seed>>>0,weapons:gear.slice(),owned:[],stats:Object.fromEntries(keys.map(k=>[k,0])),
      hp:100,maxhp:100,x:480,y:291,r:10,face:1,moving:false,fireTime:0,
      slot:0,ammo:[],reload:[],delays:[],dashCd:0,dashing:0,skillCd:0,iFrames:0,
      kills:0,gold:0,xp:0,need:5,level:1,time:0,enemies:[],bullets:[],drops:[],allies:[],tells:[],
      shotCount:0,swingCount:0,phantomCd:0,swapCd:0,swapLeft:0,runLeft:0,shotLeft:0,rapid:0,
      knell:16,spawnCd:.35,spawnIndex:0,cash:0,bossIndex:0,finish:null,events:[],killSound:0,pickSound:0}
    gear.forEach((id,i)=>equip(g,i,id))
    pact(g,patron)
    if(lab.sandbox)g.gold=999999
    return g
  }
  // Spawns and player attack rolls have separate deterministic streams, so misses
  // and criticals never reshuffle the next wave when comparing control modes.
  function waveRoll(g){
    g.spawnSeed=(Math.imul(1664525,g.spawnSeed)+1013904223)>>>0
    return g.spawnSeed/4294967296
  }
  function spawn(g,type,at){
    const [name,hp,v,r,contact]=enemies[type]
    let p
    for(let i=0;i<24;i++){
      const a=waveRoll(g), b=waveRoll(g)
      p=a<.25?{x:48,y:93+b*397}:a<.5?{x:912,y:93+b*397}:a<.75?{x:54+b*852,y:89}:{x:54+b*852,y:499}
      if(distance(g,p)>(type>=4?345:210))break
    }
    if(at)p=at
    const age=Math.min(240,g.time)
    const scale=type<4?1+age/130:1
    const e={...p,name,type,r,hp:hp*scale,maxhp:hp*scale,contact,face:p.x<g.x?1:-1,
      speed:v*(.93+waveRoll(g)*.14)*(type>=4?1:1+age/460),heading:angle(p,g),aim:angle(p,g),
      hit:0, spawn:type>=4?.65:.33, cd:.4+waveRoll(g)*.9,phase:waveRoll(g)*TAU,
      age:0,action:0,charge:0,kx:0,ky:0,fireTime:0,moving:true,poison:0,burn:0,dotClock:.5}
    g.enemies.push(e)
    ring(e,2*r,type>=4?WARM:'#de88ba')
    if(type>=4){
      fx('arrival',p.x,p.y,{text:name})
      shake(3);sound('boom')
    }
    return e
  }
  // A reproducible opening tableau. The regular sandbox and survival schedules
  // do not use it. Every attack after the opening is the ordinary enemy AI.
  function startEncounter(g){
    g.x=368;g.y=352
    const boss=spawn(g,4,{x:636,y:231})
    boss.spawn=0;boss.cd=.73
    g.aim=g.heading=angle(g,boss)
    for(const [x,y] of [[168,144],[735,395]]){
      const guard=spawn(g,1,{x,y})
      guard.spawn=0;guard.cd=x<g.x?2.1:3.4
    }
  }
  function scheduleEnemies(g,dt){
    if(g.lab.sandbox && !g.lab.waves){
      // A suspended auto wave must not queue up dozens of missed bell attacks.
      if(g.knell<=g.time)g.knell=g.time+8
      return
    }
    if(g.bossIndex<schedule.length && g.time>=schedule[g.bossIndex][0] && !g.enemies.some(e=>e.hp>0 && e.type>=4)){
      spawn(g,schedule[g.bossIndex++][1])
    }
    // Death's coffin tolls beneath the player. The warning locks to the ground.
    if(g.time>=g.knell){
      // The bell predicts a straight run, locks, then resolves. Turning away or
      // crossing the edge during dash immunity avoids the hit.
      if(g.knell===16)fx('arrival',g.x,g.y,{text:'Death knell · Turn or dash out!'})
      g.knell+=8
      circle(g,{hp:1},lead(g,.95),69,1.05,18,'#ff667c')
      sound('knell')
    }
    g.spawnCd-=dt*(g.lab.density??1)
    if(g.spawnCd>0)return
    const hasBoss=g.enemies.some(e=>e.hp>0 && e.type>=4)
    g.spawnCd=Math.max(.32,.81-g.time*.0028)*(hasBoss?1.65:1)
    // Open with a ring of dispersed souls. The nearest takes several seconds to reach a still player.
    if(!g.opened){
      g.opened=true
      for(const [x,y] of [[90,146],[262,120],[660,117],[860,225],[177,399],[588,466],[778,410]]){
        spawn(g,0,{x,y}).spawn=.42
      }
      return
    }
    if(g.enemies.length>=(hasBoss?21:34))return
    const f=waveRoll(g)
    const type=(f<.22 && g.time>13)?1:(f<.38 && g.time>26)?2:(f<.6 && g.time>7)?3:0
    spawn(g,type)
    if(!hasBoss && ++g.spawnIndex%(g.time<30?4:7)===0){
      spawn(g,0);spawn(g,0)
    }
  }
  function award(g,type,detail){g.events.push([type,detail])}
  function ally(g,at){
    if(g.allies.length>=15)g.allies.shift()
    const a=offset(at,roll(g)*TAU,24)
    keep(a)
    g.allies.push({...a,type:1,face:g.face,life:8,cd:.2,fireTime:0,n:roll(g)*TAU})
    burst(a,COLD,8)
  }
  function heal(g,n){
    if(g.hp>0)g.hp=Math.min(g.maxhp,g.hp+n)
  }
  function hurt(g,amount){
    if(g.iFrames>0||g.hp<=0||g.finish||g.lab.sandbox&&g.lab.invincible)return
    const dmg=Math.max(1,Math.ceil(amount-g.stats.armor))
    g.hp=Math.max(0,g.hp-dmg)
    if(!g.hp && g.stats.revive>0){
      g.stats.revive--
      g.hp=Math.ceil(g.maxhp/2);g.iFrames=1.75
      ring(g,100,COLD);text(g,'RISEN',COLD,true);sound('skill')
      return
    }
    g.iFrames=.62
    text(g,'−'+dmg,RED,true);fx('hurt',g.x,g.y)
    shake(4);sound('hurt')
  }
  function kill(g,e,melee){
    const s=g.stats
    g.kills++
    if(g.killSound<=0){sound('kill');g.killSound=.08}
    burst(e,e.type>=4?WARM:COLD,e.type>=4?28:9)
    g.cash+=(e.type>=4?7:.66)*(1+s.gold)
    const cash=Math.floor(g.cash)
    if(!g.lab.sandbox)g.gold+=cash
    g.cash-=cash
    if(g.patron===1)g.remains.push({x:e.x,y:e.y,life:8})
    g.drops.push({x:e.x,y:e.y,value:e.type>=4?6:1,age:0})
    heal(g,s.blood+(melee?s.meleeHeal:0))
    if(melee && s.autoMelee) instantReload(g,1-g.slot)
    if(roll(g)<s.minion+(melee&&g.hero===2?.40:0))ally(g,e)
    if(e.type>=4){
      ring(e,140,WARM);shake(6);sound('boom')
      g.bullets.length=0
      if(e.type===7&&!g.lab.sandbox)g.finish=g.hp>0?'win':'death'
      else award(g,e.type===6?'boss':'mini',e.type)
      for(const d of g.drops)d.pull=true
    }
    if(s.explode>0)nova(g,e,72,s.explode,'#ff9662')
  }
  function damage(g,e,amount,color=WARM,crit=false,melee=false){
    if(e.hp<=0||e.spawn>0||amount<=0)return
    const n=Math.max(1,Math.round(amount))
    e.hp-=n
    const finisher=e.type<4 && e.hp>0 && e.hp<=e.maxhp*g.stats.execute
    if(finisher)e.hp=0
    e.hit=.095
    text(e,finisher?'EXECUTE':String(n),crit?'#fff39a':color,crit)
    if(e.hp<=0)kill(g,e,melee)
    else burst(e,color,crit?7:3)
  }
  function nova(g,p,r,n,color){
    ring(p,r,color)
    for(const e of g.enemies)if(distance(p,e)<=r+e.r)damage(g,e,n,color)
  }
  function chain(g,e,n){
    const touched=new Set([e])
    for(let i=0;i<2;i++){
      const next=nearest(g,e,210,touched)
      if(!next)break
      if(!i)sound('lightning')
      fx('lightning',e.x,e.y-e.r,{x2:next.x,y2:next.y-next.r,color:'#9fefff'})
      damage(g,next,n,'#9fefff');touched.add(next);e=next
    }
  }
  function strike(g,e,w,power,a,primary,force){
    if(e.hp<=0)return
    window.sound.play('hit',(e.x-g.x)/480)
    const s=g.stats
    const crit=force||roll(g)<.07+s.crit
    if(crit && s.judgment && g.skillCd>0){
      g.skillCd=Math.max(0,g.skillCd-s.judgment)
      fx('lightning',e.x,e.y-e.r,{x2:g.x,y2:g.y-15,color:WARM})
    }
    const speed=(w.melee?260:70)*(1+(w.knock||0)+s.knock)*(e.type>=4?.14:1)
    e.kx=Math.cos(a)*speed;e.ky=Math.sin(a)*speed
    if(s.burn+w.burn){e.burn=2;e.burnPower=s.burn+w.burn}
    if(s.poison){e.poison=4;e.poisonPower=s.poison}
    damage(g,e,power*(crit?2+s.critDmg:1),w.melee?'#ffe2b4':'#ffffff',crit,w.melee)
    if(primary){
      if(w.blast){nova(g,e,w.blast,power*.65,'#ffa047');shake(2);sound('boom')}
      if(s.lightning)chain(g,e,s.lightning)
    }
  }
  function reach(w,s){return w.reach*(1+(w.melee?s.reach:s.range))}
  function weaponAttack(g,w,target,boost,force,twin=false,origin=g,sun=false){
    const s=g.stats,a=angle(origin,target), range=reach(w,s)
    let impact
    const power=w.damage*boost
    if(w.melee){
      fx('slash',origin.x,origin.y-14,{origin,angle:a,r:range,color:twin?COLD:WARM,sun})
      for(const e of g.enemies){
        if(e.hp<=0||e.spawn>0||distance(origin,e)>range+e.r)continue
        const ea=angle(origin,e)
        if(Math.cos(a-ea)>.02 || distance(origin,e)<30){
          if(!impact||distance(origin,e)<distance(origin,impact))impact=e
          strike(g,e,w,power,ea,e===target,force)
        }
      }
    }else{
      const count=Math.min(18,w.shots+s.shots)
      for(let i=0;i<count;i++){
        const off=i?(i%2?1:-1)*Math.ceil(i/2)*(w.shots>1?.092:.085):0
        const dir=a+off
        const dx=Math.cos(dir),dy=Math.sin(dir)
        const hits=[]
        for(const e of g.enemies){
          if(e.hp<=0||e.spawn>0)continue
          const ex=e.x-origin.x,ey=e.y-origin.y,t=ex*dx+ey*dy
          if(t>=-e.r && t<=range+e.r && Math.abs(ex*dy-ey*dx)<=e.r+3)hits.push([t,e])
        }
        hits.sort((a,b)=>a[0]-b[0])
        const hit=new Set()
        let last
        for(const [,e] of hits){
          if(hit.size>=(1+s.pierce+(w.pierce||0)))break
          if(!impact)impact=e
          strike(g,e,w,power,dir,i===0&&!last,force)
          hit.add(e);last=e
        }
        const end=last||offset(origin,dir,range)
        fx('shot',origin.x+dx*9,origin.y-17,{origin,angle:dir,sun,target:last,x2:end.x,y2:end.y-(end.r||16),color:twin?COLD:WARM})
        for(let j=0;last && j<Math.min(s.bounce,6);j++){
          const next=nearest(g,last,200,hit)
          if(!next)break
          fx('shot',last.x,last.y-last.r,{x2:next.x,y2:next.y-next.r,color:'#ffe69a'})
          strike(g,next,w,power*.7,angle(last,next),false,false)
          hit.add(next);last=next
        }
      }
    }
    return impact
  }
  function instantReload(g,slot){
    const w=weapons()[g.weapons[slot]]
    if(w.melee||g.ammo[slot]===w.mag)return
    g.reload[slot]=0;g.ammo[slot]=w.mag
    if(g.slot===slot)sound('reload')
    const n=(g.hero===1?25:0)+g.stats.nova
    if(n)nova(g,g,105,n,'#fff28e')
  }
  function reload(g,slot){
    const w=weapons()[g.weapons[slot]]
    if(w.melee||g.reload[slot]>0||g.ammo[slot]>=w.mag)return
    g.reload[slot]=w.reload/(1+g.stats.reload)
  }
  function acquire(g,input,range){
    const aim=g.lab.aim||'auto'
    if(aim==='twin'||aim==='assist'){
      const a=(input.ax||input.ay)?Math.atan2(input.ay,input.ax):g.aim
      // A point target still spends a round when the aim misses.
      let target=offset(g,a,range)
      if(aim==='assist'){
        let best=Infinity
        for(const e of g.enemies){
          if(e.hp<=0||e.spawn>0)continue
          const d=distance(e,g),diff=1-Math.cos(a-angle(g,e))
          const score=diff*9+.45*d/range
          if(d<=range&&diff<.1171&&score<best){best=score;target=e}
        }
      }
      return target
    }
    let target=nearest(g,g,range)
    const prev=g.lockTarget
    if(target&&prev&&prev.hp>0&&distance(g,prev)<=Math.min(range,1.08*distance(g,target)))target=prev
    g.lockTarget=target
    return target
  }
  function shoot(g,input){
    const slot=g.slot,w=weapons()[g.weapons[slot]],s=g.stats
    const target=acquire(g,input,reach(w,s))
    if(!target)return
    if(!g.fireTime||g.aiming)g.aim=angle(g,target)
    if(g.delays[slot]>0||g.reload[slot]>0)return
    if(g.lab.aim&&g.lab.aim!=='auto'&&!input.fire)return
    g.aim=angle(g,target)
    face(g,target.x-g.x)
    const last=!w.melee && g.ammo[slot]===1
    if(!w.melee)g.shotCount++
    const crit=!w.melee && g.hero===0 && g.shotCount%6===0
    const direction=angle(g,target)
    const boost=(1+s.dmg+(w.melee?s.melee:s.gun)+(g.runLeft>0?.5:0)+(g.hero===3?.5*(1-g.hp/g.maxhp):0))
      *(1+(g.swapLeft>0?s.swap:0))*(last?1+s.last:1)
    g.swapLeft=0
    g.delays[slot]=w.delay/(1+s.rate)/Math.max(.05,g.lab.rate??1)
    g.sidearm=false;g.fireTime=w.melee?.18:.12
    sound(w.melee?'melee':w.shots>1?'shotgun':'gun')
    if(w.melee||crit||w.shots>1)shake(crit?2:1)
    const impact=weaponAttack(g,w,target,boost,crit,false,g,g.sun>=1)
    if(impact&&g.sun>=1){
      g.sun=0;g.pactUses++;shake(3);sound('sun')
      burst(impact,'#fff29c',15);nova(g,impact,85,2*w.damage,'#ffca52')
    }
    if(g.echo){
      const e=nearest(g,g.echo,reach(w,s))
      if(e){
        g.echo.aim=g.echo.heading=angle(g.echo,e);g.echo.fireTime=g.fireTime
        g.echo.weapons=g.weapons;g.echo.slot=g.slot
        face(g.echo,e.x-g.echo.x)
        weaponAttack(g,w,e,boost*.60,false,true,g.echo)
      }
    }
    if(roll(g)<s.mirror){
      const next=nearest(g,g,reach(w,s))
      if(next)weaponAttack(g,w,next,boost,crit,true)
    }
    if(last && s.reaper){
      fx('slash',g.x,g.y-15,{angle:direction,r:177,color:COLD})
      sound('melee');shake(2)
      for(const e of g.enemies){
        if(distance(g,e)<=177+e.r && Math.cos(direction-angle(g,e))>=0)damage(g,e,s.reaper,COLD)
      }
    }
    if(w.melee && s.tempest && ++g.swingCount%3===0){
      sound('lightning');shake(2)
      for(const e of g.enemies){
        if(e.hp<=0||e.spawn>0)continue
        fx('lightning',e.x-30,e.y-165,{x2:e.x,y2:e.y-e.r,color:'#99eaff'})
        damage(g,e,s.tempest,'#99eaff')
      }
    }
    if(!w.melee && --g.ammo[slot]===0)reload(g,slot)
  }
  function player(g,dt,input){
    const s=g.stats
    for(const k of ['killSound','pickSound','fireTime','iFrames','dashing','skillCd','swapCd','swapLeft','runLeft','dashCd','phantomCd'])g[k]=Math.max(0,g[k]-dt)
    heal(g,s.heal*dt)
    if(input.swap&&g.swapCd<=0){
      g.slot=1-g.slot;g.swapCd=.25;g.swapLeft=3;g.fireTime=0
      sound('swap');ring(g,30,WARM)
      if(s.phantom && !g.phantomCd && nearest(g,g)){
        g.phantomCd=4
        sound('gun')
        for(let i=-1;i<=1;i++){
          const e=nearest(g,g)
          if(!e)break
          fx('shot',g.x+25*i,g.y-48+Math.abs(i)*12,{x2:e.x,y2:e.y-e.r,color:GHOST})
          damage(g,e,s.phantom,GHOST)
        }
      }
    }
    if(input.reload)reload(g,g.slot)
    for(let i=0;i<2;i++){
      g.delays[i]=Math.max(0,g.delays[i]-dt)
      if(g.reload[i]>0 && (g.reload[i]-=dt)<=0){
        instantReload(g,i)
      }
    }
    let dx=input.x||0,dy=input.y||0
    g.aiming=!!input.fire
    if(g.echo){
      g.echo.fireTime=Math.max(0,g.echo.fireTime-dt)
      if((g.echo.life-=dt)<=0){burst(g.echo,COLD,10);g.echo=null}
    }
    if(Math.hypot(dx,dy)>.1){
      // Quantize in screen space, undo the camera projection, normalize once.
      const oct=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4
      const a=Math.atan2(Math.sin(oct)/.57735,Math.cos(oct))
      dx=Math.cos(a);dy=Math.sin(a)
      if(Math.abs(dx)<1e-6)dx=0
      if(Math.abs(dy)<1e-6)dy=0
    }else dx=dy=0
    if(input.dash&&g.dashCd<=0){
      const n=Math.hypot(dx,dy)
      g.dashing=.145;g.dashCd=2.4*(g.lab.dash??1)/(1+s.dash);g.iFrames=Math.max(.30,g.iFrames)
      if(g.patron===3){
        g.echo={x:g.x,y:g.y,r:g.r,hero:g.hero,face:g.face,life:2,aim:g.aim,heading:g.heading,moving:false,fireTime:0}
        g.pactUses++;sound('mirror');ring(g,32,COLD)
      }
      g.dashX=n>.1?dx/n:Math.cos(g.aim);g.dashY=n>.1?dy/n:Math.sin(g.aim)
      const dest=offset(g,Math.atan2(g.dashY,g.dashX),106);keep(dest)
      fx('dash',g.x,g.y-15,{x2:dest.x,y2:dest.y-15,color:COLD})
      sound('dash')
      if(s.shroud && g.bullets.length){
        const amount=Math.min(12,g.bullets.length*s.shroud)
        for(const b of g.bullets)burst(b,COLD,3)
        g.bullets.length=0;heal(g,amount);text(g,'+'+amount,COLD)
      }
      if(s.autoGun)instantReload(g,g.slot)
      if(s.dashNova)nova(g,g,125,s.dashNova,COLD)
    }
    let v=164*(1+s.speed+(g.runLeft>0?.5:0))*(g.lab.speed??1)
    if(g.dashing){dx=g.dashX;dy=g.dashY;v=740}
    if(!g.dashing){g.vx=dx*v;g.vy=dy*v}
    g.x+=dx*v*dt;g.y+=dy*v*dt;keep(g)
    g.moving=!!(dx||dy)
    if(g.moving)g.heading=Math.atan2(dy,dx)
    if(g.patron===0)g.sun=g.moving?0:Math.min(1,g.sun+dt/.65)
    // Detonations can themselves create remains. Process only the previous set.
    if(g.patron===1){
      const old=g.remains;g.remains=[]
      for(const p of old){
        if((p.life-=dt)<=0)continue
        if(distance(g,p)>32){g.remains.push(p);continue}
        g.pactUses++;window.sound.play('carrion',(p.x-g.x)/480)
        if(s.carrionHeal&&g.enemies.some(e=>!e.spawn&&e.hp>0&&distance(p,e)<=125+e.r))heal(g,s.carrionHeal)
        burst(p,'#cdfc73',14);nova(g,p,125,65,'#bada6b');shake(2)
      }
    }
    if(!g.fireTime)face(g,dx)
    if(input.skill && !g.skillCd){
      g.skillCd=12/(1+s.cd);sound('skill');ring(g,55,GHOST);shake(3)
      if(s.funeral)for(let i=0;i<3;i++)ally(g,g)
      if(g.hero===0){g.shotLeft=6;g.rapid=0}
      if(g.hero===1){heal(g,10);text(g,'+10',COLD);nova(g,g,178,130*(1+s.dmg),WARM)}
      if(g.hero===2)for(let i=0;i<5;i++)ally(g,g)
      if(g.hero===3){g.runLeft=5;burst(g,RED,22)}
    }
    if(g.shotLeft>0 && (g.rapid-=dt)<=0){
      const e=nearest(g,g)
      if(e){
        g.rapid=.09;g.shotLeft--
        g.aim=angle(g,e)
        g.sidearm=true
        fx('shot',g.x,g.y-19,{origin:g,angle:g.aim,target:e,x2:e.x,y2:e.y-e.r,color:'#fff3ad'})
        damage(g,e,40*(1+s.dmg+s.gun),WARM,true)
        sound('gun');face(g,e.x-g.x);g.fireTime=.1
      }
    }
    if(!g.dashing)shoot(g,input)
  }
  function warn(g,e,kind,p,r,delay,action,color=RED,fans){
    window.sound.play('warn',((e.x??g.x)-g.x)/480)
    if(kind==='line')e.aim=e.heading=angle(e,p)
    g.tells.push({owner:e,kind,x:kind==='line'?e.x:p.x,y:kind==='line'?e.y:p.y,
      x2:p.x,y2:p.y,r,duration:delay,progress:0,color,action,fans})
  }
  function shot(g,e,a,v,damage,r=5,color=RED){
    if(g.bullets.length>=135)return
    g.bullets.push({x:e.x,y:e.y-13,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r,damage,hostile:true,color,life:5})
  }
  function fan(g,e,a,count,spread,v,damage,color=RED){
    for(let j=0;j<count;j++)shot(g,e,a+spread*(j-(count-1)/2),v,damage,5,color)
  }
  function lunge(g,e,dist,speed,delay,wait){
    const a=angle(e,e.type===7 && e.action%2===0?lead(g,.80):g),end=offset(e,a,dist)
    keep(end,36,76,924,506)
    e.lock=delay;e.cd=wait
    face(e,end.x-e.x)
    warn(g,e,'line',end,e.r+5,delay,()=>{
      const a=angle(e,end)
      e.charge=distance(e,end)/speed;e.dx=Math.cos(a)*speed;e.dy=Math.sin(a)*speed
      if(e.type===4)e.fireTime=.32
      fx('dash',e.x,e.y-15,{x2:end.x,y2:end.y-15,color:RED})
    })
  }
  function circle(g,e,p,r,delay,dmg,color=RED,shards=false){
    warn(g,e,'circle',p,r,delay,colorTarget=>{
      if(e.type===4&&p===e)e.fireTime=.32
      if(distance(g,colorTarget)<=r+4)hurt(g,dmg)
      ring(colorTarget,r,color);burst(colorTarget,color,9)
      if(shards)fan(g,colorTarget,angle(colorTarget,g),6,TAU/6,119,9,RED)
    },color)
  }
  // Veterans aim slightly ahead of a runner. Their warning stays fixed so changing
  // course or dashing always works, even if the runner starts at the boundary.
  function lead(g,seconds){
    const p={x:g.x+(g.vx||0)*seconds,y:g.y+(g.vy||0)*seconds}
    keep(p)
    return p
  }
  function cast(g,e,d,a){
    const stage=e.hp<e.maxhp*.45
    switch(e.type){
      case 1:
        if(d>370)return
        e.lock=.69;e.cd=2.6
        if(e.action++%2===0)a=angle(e,lead(g,Math.min(1.4,.67+d/280)))
        face(e,g.x-e.x)
        warn(g,e,'line',offset(e,a,490),3,.67,()=>{
          e.fireTime=.17
          shot(g,e,a,240,9,4,'#ff794d')
          burst(e,WARM,3)
        })
        break
      case 2:
        if(d>325)return
        e.lock=.5;e.cd=3.35
        circle(g,e,e.action++%2===0?lead(g,.97):g,53,1.05,10,'#f762b4')
        break
      case 3:
        if(d<210)lunge(g,e,225,382,.58,2.9)
        break
      case 4:
        if(d>174)lunge(g,e,236,330,.78,1.8)
        else{
          e.lock=.95;e.cd=1.95
          circle(g,e,e,123,.9,19)
          if(stage)circle(g,e,g,50,1.48,11)
        }
        break
      case 5:
        if(e.action++%2===0)lunge(g,e,357,430,.63,1.7)
        else{
          e.lock=.55;e.cd=1.4
          warn(g,e,'line',offset(e,a,320),4,.48,()=>{
            fan(g,e,a,stage?9:6,.18,150,10,'#e799ff');e.fireTime=.17
          },'#e799ff',[{a,count:stage?9:6,spread:.18}])
        }
        break
      case 6:
        e.cd=stage?1.4:1.7;e.lock=.66
        if(e.action++%3===2){
          circle(g,e,lead(g,.88),64,1.02,14)
          circle(g,e,offset(g,a+Math.PI*.5,112),58,1.25,14)
          circle(g,e,offset(g,a-Math.PI*.5,112),58,1.25,14)
        }else{
          warn(g,e,'circle',e,51,.60,()=>{
            e.fireTime=.17
            fan(g,e,a,6,TAU/6,143,11,'#ff7662')
            fan(g,e,a+TAU/12,6,TAU/6,112,11,'#ffba54')
            if(stage)fan(g,e,a,3,.18,198,10)
          },RED,[{a,count:6,spread:TAU/6},{a:a+TAU/12,count:6,spread:TAU/6},
            ...(stage?[{a,count:3,spread:.18}]:[])])
        }
        break
      case 7:
        if(e.action++%3!==2){
          lunge(g,e,490,500,stage?.51:.66,1.72)
          circle(g,e,e,46,1.18,12,'#f063b8',true)
        }else{
          e.cd=stage?1.7:2.1;e.lock=.82
          circle(g,e,lead(g,.95),66,1.16,16,'#f063b8')
          warn(g,e,'line',offset(e,a,480),4,.8,()=>{
            fan(g,e,a,7,.22,176,11,'#fc677c')
            if(stage)fan(g,e,a,8,TAU/8,122,11,'#e799ff')
          },RED,[{a,count:7,spread:.22},...(stage?[{a,count:8,spread:TAU/8}]:[])])
        }
    }
  }
  function enemy(g,e,dt){
    e.hit=Math.max(0,e.hit-dt);e.fireTime=Math.max(0,e.fireTime-dt)
    e.age+=dt;e.spawn=Math.max(0,e.spawn-dt)
    if(e.hp<=0||e.spawn>0)return
    if((e.burn||e.poison) && (e.dotClock-=dt)<=0){
      e.dotClock=.5
      if(e.burn>0){damage(g,e,e.burn%1?Math.floor(e.burnPower/2):Math.ceil(e.burnPower/2),'#ff8b3b');e.burn-=.5}
      if(e.poison>0){damage(g,e,e.poison%1?Math.floor(e.poisonPower/2):Math.ceil(e.poisonPower/2),'#b5ed59');e.poison-=.5}
    }
    if(e.hp<=0)return
    const aggression=g.lab.aggression??1
    e.cd-=dt*aggression;e.lock=Math.max(0,(e.lock||0)-dt)
    const d=distance(e,g),a=angle(e,g),t=e.age*2.7+e.phase
    e.moving=false
    if(e.charge>0){
      const t=Math.min(e.charge,dt)
      e.x+=t*e.dx;e.y+=t*e.dy;e.charge-=t;e.moving=true
    }else if(e.lock<=0){
      face(e,g.x-e.x);e.aim=a
      if(e.cd<=0 && e.type)cast(g,e,d,a)
      if(!e.lock){
        const range=e.type===1||e.type===2||e.type===6
        const goal=range?190:0
        const factor=d>goal+10?1:d<goal-60?-.44:0
        const speed=e.speed*dt*aggression
        const slalom=(range?.4:e.type===0?.34:0)*Math.sin(t)
        const dx=speed*(Math.cos(a)*factor-Math.sin(a)*slalom)
        const dy=speed*(Math.sin(a)*factor+Math.cos(a)*slalom)
        e.x+=dx;e.y+=dy;e.moving=!!(dx||dy)
        if(e.moving)e.heading=Math.atan2(dy,dx)
      }
    }
    if(e.type<4&&!e.lock&&!e.charge){
      e.x+=dt*e.kx;e.y+=dt*e.ky
    }
    e.kx*=Math.max(0,1-dt*9);e.ky*=Math.max(0,1-dt*9)
    keep(e,36,76,924,506)
    if(distance(g,e)<g.r+e.r)hurt(g,e.contact)
  }
  function settle(g,dt){
    for(let i=0;i<g.enemies.length;i++){
      const e=g.enemies[i]
      if(e.spawn||e.charge||e.hp<=0||e.lock)continue
      for(let j=0;j<g.enemies.length;j++){
        const f=g.enemies[j]
        if(i===j||f.hp<=0)continue
        const min=e.r+f.r
        if(Math.abs(e.x-f.x)>=min||Math.abs(e.y-f.y)>=min)continue
        const d=distance(e,f)
        if(d>=min)continue
        const a=angle(f,e),v=(min-d)*dt*6
        e.x+=Math.cos(a)*v;e.y+=Math.sin(a)*v
      }
      keep(e,36,76,924,506)
    }
  }
  function fields(g,dt){
    g.tells=g.tells.filter(t=>{
      if(t.owner.hp<=0)return false
      t.progress+=dt/t.duration
      if(t.progress>=1){t.action(t);return false}
      return true
    })
    g.bullets=g.bullets.filter(b=>{
      b.x+=b.vx*dt;b.y+=b.vy*dt
      if(Math.hypot(b.x-g.x,b.y-g.y+13)<b.r+g.r){
        hurt(g,b.damage);return false
      }
      return (b.life-=dt)>0 && b.x>-20&&b.x<980&&b.y>-35&&b.y<560
    })
    // Defeated enemies can add summons mid-loop. Tick each original ally once.
    g.allies.slice().forEach((a,i)=>{
      if((a.life-=dt)<=0){
        burst(a,COLD,4)
        if(g.stats.funeral)nova(g,a,120,g.stats.funeral,GHOST)
        return
      }
      const n=Math.max(g.allies.length,4)
      const p=offset(g,g.time*.85+i*TAU/n,52+i%3*11)
      a.x+=(p.x-a.x)*dt*6;a.y+=(p.y-a.y)*dt*6
      a.fireTime=Math.max(0,a.fireTime-dt)
      if((a.cd-=dt)<=0){
        const e=nearest(g,a,350)
        if(e){
          face(a,e.x-a.x);a.cd=.82;a.fireTime=.13
          fx('shot',a.x,a.y-10,{x2:e.x,y2:e.y-e.r,color:COLD})
          damage(g,e,10*(1+g.stats.dmg),COLD)
        }
      }
      return true
    })
    g.allies=g.allies.filter(a=>a.life>0)
    g.drops=g.drops.filter(p=>{
      p.age+=dt
      const d=distance(p,g)
      if(d<105*(1+g.stats.magnet)||p.age>10)p.pull=true
      if(!p.pull)return true
      const v=dt*526
      if(d>12+v){p.x+=(g.x-p.x)*v/d;p.y+=(g.y-p.y)*v/d;return true}
      g.xp+=p.value*(1+g.stats.xp)
      if(!g.pickSound){sound('xp');g.pickSound=.075}
      while(g.xp>=g.need){
        g.xp-=g.need;g.level++
        g.need=Math.ceil(5+g.level*4.5)
        award(g,'level',g.level)
      }
      return false
    })
  }
  function step(g,dt,input={}){
    if(g.finish||dt<=0)return
    g.time+=dt
    scheduleEnemies(g,dt)
    player(g,dt,input)
    for(const e of g.enemies)enemy(g,e,dt)
    settle(g,dt)
    fields(g,dt)
    g.enemies=g.enemies.filter(e=>e.hp>0)
    if(g.hp<=0 && !g.finish)g.finish='death'
    if(g.finish){window.reward(g.finish,g.finish==='win'?7:undefined);return}
    if(g.lab.sandbox)g.events.length=0
    else for(const [type,detail] of g.events.splice(0))window.reward(type,detail)
  }
  window.Combat={create,equip,spawn,startEncounter,step,clear,pact,resetBuild,names:enemies.map(e=>e[0])}
})()
