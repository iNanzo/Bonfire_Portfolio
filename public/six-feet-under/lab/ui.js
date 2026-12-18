// Last Rest · arena director, field guide, input and HUD
(()=>{
'use strict'
const $=id=>document.getElementById(id), stage=$('stage'), view=$('view'), tip=$('tip'), ctx=$('field').getContext('2d')
const L=Loot,H=L.heroes,P=L.patrons,W=L.weapons,paths={
 sun:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 leaf:'M3 21l14-14M8 16C-1 5 14 5 21 3c-2 7-1 21-13 13ZM12 12h5M9 15v-5',
 crown:'M3 6l4 5 5-8 5 8 4-5-2 11H5ZM6 21h12M12 12v2',
 mirror:'M12 2l8 9-8 9-8-9zM9 12l5-5M12 15l4-4M3 21h18',
 moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM16 4v6m-3-3h6',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
 dice:'M4 6l14-3 3 15-15 3zM9 9h.4M12 12h.4M15 15h.4',
 arrow:'M3 12h17m-7-7 7 7-7 7',
 book:'M2 4Q7 3 12 6Q17 3 22 4v15q-5-1-10 2-5-3-10-2zM12 6v15',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 pause:'M8 5v14M16 5v14',close:'M5 5l14 14M19 5 5 19',
 swap:'M2 6C17 6 8 18 22 18m-4-3 4 3-4 3M2 18C15 18 8 6 22 6m-4-3 4 3-4 3',
 dash:'M3 21l9-9-9-9m10 18 9-9-9-9',
 relic:'M12 2l7 4v10l-7 6-7-6V6zM12 6v10M9 10h6',
 star:'M12 2l2 7 8 3-8 3-2 7-2-7-8-3 8-3z',
 target:'M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0M12 2v6m0 8v6M2 12h6m8 0h6',
 blade:'M4 20l4-4m-3-3 6 6m-3-6L17 4l4-1-1 5-9 8',
 gun:'M3 7h18v4H10l-3 8H3l2-8H3zM9 14h4l1-3M7 7v4',
 fullscreen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?4:1.9)+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(paths[k]||paths.star)+'"/></svg>'
const seals=['sun','leaf','crown','mirror','moon','bolt','dice']
const quote=x=>String(x).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
Object.assign(paths,{
 flask:'M9 3h6m-5 0v7L3 20q0 1 1 1h16q1 0 1-1l-7-10V3M7 14h10',
 cross:'M12 1v22M5 8h14M10 3l2-2 2 2M5 6l-2 2 2 2m14-4 2 2-2 2',
 tune:'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h10m4 0h4M11 4v4M6 10v4m7 2v4',
 back:'M21 12H3l7-7m-7 7 7 7'
})
const canvas=$('field'), defaults={sandbox:true,aim:'auto',speed:1,dash:1,rate:1,density:1,aggression:1,zoom:1,shake:1,hitstop:35,invincible:true,waves:true,rain:true,bloom:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,music:.72,sfx:.9,muted:false,fps:false}
let opt={...defaults},cfg=opt,hero=0,pact=3,gear=[0,7],seed=1866,grants=[],pack=[],g=null,mode='loading',tab='Loadout',category='levels',W0,H0,vertical,scale
let stick,aim,keys={},action={},pointerFire=false,wait=0,acc=0,frames=0,fps=0,sampleAt=0,previous=0,lastHUD=0,wasBoss=false,tipTimer,toastTimer,drag,slider,touchBtn,held,mouse=null
let duel=false, priorSetup=null
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+('0'+Math.floor(t%60)).slice(-2)
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const b=(a,s,tip='',cls='',name='')=>'<button data-a="'+a+'" '+(name?'aria-label="'+quote(name)+'" ':'')+(tip?'data-tip="'+quote(tip)+'" ':'')+'class="'+cls+'">'+s+'</button>'
const sq=(a,k,label,tip)=>b(a,icon(k),tip||label,'sq',label)
const pacts=[-1,0,1,3],names={'-1':'None',0:'Pale Sun',1:'Carrion',3:'Mirror'}
const aims={auto:['Auto','Move freely. Fire at the nearest target automatically.'],manual:['Manual','Hold Fire to attack the nearest target. Release to stop.'],assist:['Assisted','Drag on the right to fire. Aim snaps within a 28° cone.'],twin:['Twin stick','Drag on the right to fire exactly where you point.']}
const groups={levels:'Upgrades',relics:'Relics',boss:'Boss relics',mods:'Mods',blessings:'Blessings',talents:'Talents',curses:'Curses',evolutions:'Evolutions'}
const items=Object.fromEntries(Object.keys(groups).flatMap(k=>L[k]||[]).map(o=>[o.id,o]))
const sliders={
 zoom:['Camera zoom',.8,1.65,.05,'Move closer or widen the view.'],
 speed:['Move speed',.5,2,.05,'How fast you run.'],
 dash:['Dash cooldown',.2,2,.05,'Lower values let you dash more often.'],
 rate:['Attack rate',.5,3,.1,'How fast your weapon fires or swings.'],
 density:['Wave density',.25,3,.25,'How often new enemies arrive.'],
 aggression:['Aggression',.4,2,.1,'How quickly enemies approach and attack.'],
 hitstop:['Impact pause',0,85,5,'Brief pause on a heavy hit, in milliseconds.'],
 shake:['Camera shake',0,2,.1,'Increase or soften impact shake.'],
 music:['Music',0,1,.05,'Western score volume.'],sfx:['Effects',0,1,.05,'Shots, warning bells and weather.']
}
const toggles={invincible:['Invincible','Ignore incoming damage.'],waves:['Auto waves','Turn off to spawn only the enemies you choose.'],rain:['Rain','Rain and weather sound.'],motion:['Motion','Disable shakes, hitstop and non-essential effects.'],bloom:['Glow','Atmospheric light halos and attack glows.'],fps:['Show FPS','Display recent rendered frames per second in battle.'],muted:['Mute','Silence all sound.']}
function resize(){
 const s=getComputedStyle(document.body),l=parseFloat(s.paddingLeft),r=parseFloat(s.paddingRight),u=parseFloat(s.paddingTop),d=parseFloat(s.paddingBottom)
 const ww=innerWidth-l-r,hh=innerHeight-u-d
 vertical=ww<hh
 const w=Math.max(ww,hh),h=Math.min(ww,hh)
 scale=Math.min(w/648,h/346,Math.max(w/1060,h/480,1))
 W0=w/scale;H0=h/scale
 Object.assign(stage.style,{width:W0+'px',height:H0+'px',left:l+ww/2+'px',top:u+hh/2+'px',transform:'translate(-50%,-50%) rotate('+(vertical?90:0)+'deg) scale('+scale+')'})
 stage.style.setProperty('--tap',Math.max(44,44/scale)+'px')
 stage.classList.toggle('compact',W0<785||H0<380)
 const res=Math.min(devicePixelRatio||1.5,1800/w,1024/h)
 canvas.width=Math.round(w*res);canvas.height=Math.round(h*res)
 hideTip();releaseAll()
 if(g&&mode!=='live')Render.draw(ctx,g,0,cfg.motion)
}
function point(e){
 const a=stage.getBoundingClientRect()
 return vertical?{x:(e.clientY-a.top)/scale,y:(a.right-e.clientX)/scale}:{x:(e.clientX-a.left)/scale,y:(e.clientY-a.top)/scale}
}
function center(el){
 const r=el.getBoundingClientRect()
 return point({clientX:r.x+r.width/2,clientY:r.y+r.height/2})
}
function banner(s){
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=s
 toastTimer=setTimeout(()=>$('toast').hidden=true,1800)
}
window.banner=banner
function hideTip(){clearTimeout(tipTimer);tip.hidden=true}
function showTip(el){
 if(!el.isConnected||!el.dataset.tip)return
 const {x,y}=center(el)
 tip.innerHTML='<b>'+quote(el.getAttribute('aria-label')||el.querySelector('b')?.textContent||el.textContent.slice(0,36))+'</b>'+quote(el.dataset.tip)
 tip.hidden=false
 tip.style.left=clamp(x-tip.offsetWidth/2,8,W0-tip.offsetWidth-8)+'px'
 tip.style.top=(y>tip.offsetHeight+46?y-tip.offsetHeight-36:Math.min(y+34,H0-tip.offsetHeight-8))+'px'
}
function audio(){
 sound.mix(cfg.music,cfg.sfx);sound.rain(cfg.rain);sound.mute(cfg.muted)
 sound.scene(document.hidden?'hidden':mode==='live'?(wasBoss?'boss':'fight'):mode==='home'?'menu':mode==='end'?'end':'pause')
}
function overlay(state,html){
 releaseAll();hideTip();$('toast').hidden=true;mode=state;view.innerHTML=html;audio()
}
const aimPicker=()=>'<div class="options">'+Object.entries(aims).map(([k,v])=>b('aim:'+k,v[0],v[1],cfg.aim===k?'on':'')).join('')+'</div><p class="desc">'+aims[cfg.aim][1]+'</p>'
const pactPicker=()=>'<div class="options pacts">'+pacts.map(i=>b('pact:'+i,'<span style="--tone:'+P[i].color+'">'+icon(i<0?'close':seals[i])+'</span>'+names[i],P[i].desc,pact===i?'on':'')).join('')+'</div><p class="desc">'+P[pact].desc+'</p>'
function home(){
 if(priorSetup){
  ({hero,pact,gear,grants,pack,duel,aim:opt.aim,waves:opt.waves,sandbox:opt.sandbox}=priorSetup)
  priorSetup=null
 }
 menuTime=0;g=null;cfg=opt;wasBoss=false
 overlay('home','<section class="cover"><div class="brand"><div class="mast"><div class="eyebrow">Combat Lab</div><h1>Six Feet Under</h1></div><canvas id="portrait" width="470" height="340"></canvas><div class="roster">'+sq('prev','back','Previous hunter')+b('tab:Loadout','<small>Hired gun &nbsp; '+(hero+1)+' / 4</small>'+H[hero].name,H[hero].desc+' Tap to change weapons.','name')+sq('next','arrow','Next hunter')+'</div></div><div class="board stack">'+
 '<div class="row modes">'+b('mode:sandbox','Sandbox','Spawn enemies, change rules and try any build.',opt.sandbox?'on':'')+b('mode:survival','Survival','Earn upgrades. Survive four bosses with fixed combat rules.',!opt.sandbox?'on':'')+'</div>'+
 '<small>'+(opt.sandbox?'Free testing • Choose a pact':'Defeat the Rider • Choose a pact')+'</small>'+pactPicker()+
 '<div class="row">'+b('tab:Loadout',icon('tune')+' Loadout',W[gear[0]].name+' and '+W[gear[1]].name+'. Change weapons and aim.')+b('tab:Tune',icon('flask')+' Lab','Controls, settings and shareable presets.')+sq('tab:Guide','book','How to play')+'</div>'+
 '<div class="row launch">'+b('start',duel?'Play Saved Duel':opt.sandbox?'Enter sandbox':'Start survival','Move with your left thumb. Open Lab at any time.',opt.sandbox&&!duel?'':'primary')+
 (opt.sandbox&&!duel?b('duel','Fight the Hangman','Play the Undertaker with Mirror, a revolver, a saber and assisted aim.','primary'):'')+'</div></div></section>')
}
const switchRow=arr=>'<div class="toggles">'+arr.map(k=>b('toggle:'+k,toggles[k][0]+'<i>'+(cfg[k]?'ON':'OFF')+'</i>',toggles[k][1],cfg[k]?'on':'')).join('')+'</div>'
const fmt=k=>k==='hitstop'?cfg[k]+' ms':k==='dash'?(2.4*cfg[k]).toFixed(2)+'s':Math.round(cfg[k]*100)+'%'
const pos=k=>100*(cfg[k]-sliders[k][1])/(sliders[k][2]-sliders[k][1])+'%'
function ranges(arr){
 return arr.map(k=>{
  const [label,min,max,step,tip]=sliders[k]
  return '<div class="range"><span data-tip="'+tip+'">'+label+'</span><div role="slider" tabindex="0" aria-label="'+label+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'" aria-valuenow="'+cfg[k]+'" data-range="'+k+'" class="rail" style="--p:'+pos(k)+'"></div><output>'+fmt(k)+'</output></div>'
 }).join('')
}
function loadout(){
 let s='<div class="cols"><div class="stack"><h3>Fire control</h3>'+aimPicker()+'</div><div class="stack"><h3>'+H[hero].name+' · '+H[hero].skill+'</h3><p>'+H[hero].desc+' '+H[hero].active+'</p></div></div>'
 if(g&&!cfg.sandbox)return s+'<section><h3>'+P[pact].name+'</h3><p>'+P[pact].desc+'</p><h3>'+g.weapons.map(i=>W[i].name).join(' &amp; ')+'</h3><p>Change your pact or loadout on a new run.</p></section>'
 if(g)s+='<section class="stack"><h3>Switch pact</h3>'+pactPicker()+'</section>'
 s+='<section><h3>Weapons</h3><div class="row">'+gear.map((n,i)=>b('slot:'+i,icon(W[n].melee?'blade':'gun')+(i?'II · ':'I · ')+W[n].name,W[n].desc,i===editSlot?'on':'')).join('')+'</div><p class="hint">Choose a slot above, then a weapon. Tap Swap in combat to draw the other one.</p><div class="cards">'+W.map((w,i)=>b('weapon:'+i,'<b>'+w.name+'</b><span>'+w.desc+'</span>',w.damage+' base damage per hit. '+w.reach+' range.',gear[editSlot]===i?'on':'')).join('')+'</div></section>'
 return s
}
let editSlot=0
function arena(){
 return '<div class="cols"><div class="stack">'+switchRow(['waves','invincible'])+'<p class="hint">Tap a name to summon. Pause waves for a custom fight. Replay starts the same lineup again.</p></div><div>'+ranges(['density','aggression'])+'</div></div><div class="row">'+b('clear','Clear arena','Remove all enemies, projectiles, pickups and summons.')+b('heal','Refill HP','Restore health and reset cooldowns.')+b('spawn:8','Crowd of 34','Spawn a stress test with mixed enemies.')+'</div><div class="opts">'+Combat.names.map((name,i)=>b('spawn:'+i,'+ '+name,'Summon '+name+' on the arena edge.')).join('')+'</div><h3>On the field &nbsp; '+g.enemies.length+'</h3>'
}
function inventory(){
 const card=o=>'<b>'+o.name+'</b><span>'+o.desc+'</span>'
 const owned=g.owned.map(o=>'<div class="stack hint"><strong>'+o.name+'</strong>'+o.desc+'</div>').join('')
 const inv='<h3>Equipped · '+g.owned.length+'</h3><div class="cards">'+(owned||'<p>No upgrades yet.</p>')+'</div>'
 if(!cfg.sandbox)return inv
 const list=L.pool(g,category)
 return '<div class="opts">'+Object.entries(groups).map(([k,v])=>b('cat:'+k,v,'Show eligible '+v.toLowerCase(),k===category?'on':'')).join('')+'</div><div class="row">'+b('buildReset','Reset build','Remove all upgrades, refill health and keep weapons.')+'<p class="hint">Tap to grant · '+g.owned.length+' equipped</p></div><div class="cards">'+(list.map(o=>b('grant:'+o.id,card(o),o.desc)).join('')||'<p>No eligible items. Check your gear, pact and build.</p>')+'</div>'+inv
}
function tune(){
 return '<div class="cols"><div><h3>View &amp; impact</h3>'+ranges(['zoom','shake','hitstop'])+'</div><div><h3>Sound</h3>'+ranges(['music','sfx'])+switchRow(['muted'])+'</div></div>'+switchRow(['motion','bloom','rain','fps'])+'<section>'+(cfg.sandbox?'<h3>Sandbox rules</h3><div class="cols"><div>'+ranges(['speed','rate','dash'])+'</div><div>'+ranges(['density','aggression'])+switchRow(['invincible','waves'])+'</div></div>':'<p>Survival keeps speeds, difficulty and cooldowns fixed.</p>')+'</section><div class="row">'+b('defaults','Restore defaults','Reset the tuning and fire control for this mode.')+b('tab:Share','Share preset','Copy a link to your settings.')+'</div>'
}
function help(){
 return '<div class="cols">'+[
 ['Move &amp; shoot','Drag the left side to run in eight directions. '+aims[cfg.aim][1]+' Tap the weapon to reload early.'],
 ['Swap · Skill · Dash','Swap draws your reserve. '+H[hero].skill+' — '+H[hero].active+' Dash through danger in your movement direction.'],
 [P[pact].name,P[pact].desc+' '+P[pact].lore],
 ['Sandbox','Use Lab to grant items, change settings or summon enemies. Turn waves off and clear the field to stage a duel. Invincibility starts on.'],
 ['Survival','Pick up gold shards for XP. Choose a reward as you level. Dodge red warnings and defeat the Empty Rider after 3 minutes.'],
 ['Quick tips','Hold a control for help. Lab pauses combat. Replay restarts with the same seed. Share exports a settings link.'],
 ['Keyboard &amp; mouse','WASD or arrows move. Click and hold to fire. Space dashes, Q swaps, E uses your skill, R reloads and Esc pauses.'],
 ['Last Rest','Death is dead. Seven patrons sent their warlocks to clear the restless dead and claim the vacant throne. '+H[hero].lore]
 ].map(([h,s])=>'<div><h3>'+h+'</h3><p>'+s+'</p></div>').join('')+'</div>'
}
function menu(k='Loadout',preserve=false){
 let old=preserve?view.querySelector('.sheet')?.scrollTop||0:0
 tab=k
 const tabs=['Loadout',...(g&&cfg.sandbox?['Arena']:[]),...(g?['Build']:[]),'Tune','Guide','Share']
 const content=({Loadout:loadout,Arena:arena,Build:inventory,Tune:tune,Guide:help,Share:share})[tab]()
 overlay('menu','<div class="menu"><div class="topbar"><h2>'+(g?'Paused':'Combat Lab')+'</h2>'+(g?b('exit','Leave','Return to hunter selection.')+b('replay','Replay','Restart with the same seed and current sandbox setup.'):'')+b('back',icon(g?'arrow':'back')+(g?'Resume':'Back'),'Return to '+(g?'the fight':'hunter selection'),'primary')+'</div><div class="tabs">'+tabs.map(t=>b('tab:'+t,t,'Open '+t,t===tab?'on':'')).join('')+'</div><div class="sheet">'+content+'</div></div>')
 view.querySelector('.sheet').scrollTop=old
}
function exportURL(){
 const data=[seed,hero,pact,gear,cfg,cfg.sandbox?grants:[],cfg.sandbox?pack:[]]
 if(duel)data.push(true)
 const url=new URL(location.href)
 url.search='';url.hash='kit='+btoa(JSON.stringify(data))
 return url.href
}
function importURL(){
 if(!location.hash.startsWith('#kit=')||location.hash.length>12000)return false
 try{
  const [n,h,p,w,data,owned,enemies,encounter]=JSON.parse(atob(location.hash.slice(5)))
  const valid=(i,z)=>Number.isInteger(i)&&i>=0&&i<z
  if(!valid(n,4294967296)||!valid(h,4)||!pacts.includes(p)||!Array.isArray(w)||w.length!==2||w[0]===w[1]||!w.every(i=>valid(i,12))||!Array.isArray(owned)||!Array.isArray(enemies)||!data)return false
  const next={...defaults}
  for(const k of Object.keys(next)){
   if(typeof next[k]==='boolean'&&typeof data[k]==='boolean')next[k]=data[k]
   if(sliders[k]&&Number.isFinite(data[k]))next[k]=clamp(data[k],sliders[k][1],sliders[k][2])
  }
  if(typeof data.aim==='string'&&Object.hasOwn(aims,data.aim))next.aim=data.aim
  priorSetup=null;duel=encounter===true&&next.sandbox&&h===0
  seed=n;hero=h;pact=p;gear=w;opt=next
  pack=enemies.filter(i=>valid(i,8)).slice(0,60)
  grants=owned.filter(i=>typeof i==='string'&&Object.hasOwn(items,i)).slice(0,200)
  return true
 }catch{return false}
}
function share(){
 return '<h3>Recreate this setup</h3><p>Seed '+seed+' · '+H[hero].name+' · '+P[pact].name+' · '+aims[cfg.aim][0]+'</p><p class="hint">The link stores your settings and starting weapons.'+(cfg.sandbox?' It also brings your upgrades and manual spawns to the start of the fight.':'')+' Movement and combat progress stay here.</p><div class="row">'+b('copy','Copy setup link','Send this link to replay the setup.','primary')+(navigator.share?b('send','Share…','Open the share sheet.'):'')+(!g?b('seed','Change seed','Choose another reproducible wave sequence.'):'')+'</div><textarea readonly rows="3" id="link" aria-label="Setup link">'+quote(exportURL())+'</textarea>'
}
// Keep the chosen hunter, sandbox setup and manual spawns intact when trying this duel.
function fightHangman(){
 priorSetup={hero,pact,gear,grants,pack,duel,aim:opt.aim,waves:opt.waves,sandbox:opt.sandbox}
 hero=0;pact=3;gear=[H[0].weapon,H[0].backup];grants=[];pack=[];duel=true
 Object.assign(opt,{sandbox:true,waves:false,aim:'assist'})
 start()
}
function start(){
 cfg=opt.sandbox?opt:{...opt,waves:true,invincible:false,speed:1,rate:1,dash:1,aggression:1,density:1}
 g=Combat.create(hero,pact,gear,seed,cfg)
 Render.clear();Rewards.start(g,seed)
 if(cfg.sandbox){
  for(const id of grants){const o=items[id];if(o&&(o.kind==='levels'||!g.owned.includes(o))&&(!o.stats?.maxhp||g.maxhp+o.stats.maxhp>=10))L.apply(g,o)}
  grants=g.owned.map(o=>o.id)
  if(duel)Combat.startEncounter(g)
  for(const i of pack){
   if(g.enemies.length>=60)break
   Combat.spawn(g,i)
  }
 }
 wait=0;acc=0;wasBoss=false;resume()
 if(!duel)banner((cfg.sandbox?'Sandbox':'Survival')+' · '+aims[cfg.aim][1])
}
const actions=['swap','skill','dash']
function resume(){
 if(!g)return
 const tips=['Draw your other weapon. Q',H[hero].skill+' · '+H[hero].active+' E','Dodge through danger. Space']
 const portrait=hero===0?'<img alt="" src="art/elias-portrait.png">':'<canvas width="220" height="220"></canvas>'
 overlay('live',`<div class="hud">
  <button class="life" data-a="tab:Loadout" aria-label="Pact and weapons" data-tip="${quote(P[pact].desc)}">
   <span class="bust">${portrait}</span>
   <span class="meter"><i id="hp"></i><b id="hpText"></b></span>
   <span id="level"></span><span class="meter xp"><i id="xp"></i></span>
  </button>
  <div class="readout" id="info"></div>
  <div class="boss" id="boss">
   <span id="bossName"></span><span class="meter"><i id="bossHp"></i></span>
   <span id="mode"></span>
  </div>
  <div class="tools"><div id="time"></div>${b('tab:'+(cfg.sandbox?'Arena':'Build'),icon('flask')+' Lab','Pause and adjust the lab. Esc on keyboard.','','Lab')}<span id="count"></span></div>
  <div class="pad" id="move"><i></i></div>
  ${cfg.aim==='auto'?'':'<div class="pad" id="aim"><i></i><small>'+(cfg.aim==='manual'?'Fire':'Aim + Fire')+'</small></div>'}
  <button class="ammo" data-a="reload"><b id="weapon"></b><span id="ammo"></span><span id="magazine" aria-hidden="true"></span></button>
  <div class="buttons">${actions.map((a,i)=>'<button id="'+a+'" aria-label="'+a+'" data-a="'+a+'" data-tip="'+quote(tips[i])+'">'+icon(['swap','star','dash'][i])+'<span></span></button>').join('')}</div>
 </div>`)
 if(hero!==0)Actors.portrait(view.querySelector('.bust canvas'),hero,0)
 previous=performance.now();sampleAt=previous;frames=0;update()
}
function update(){
 const s=g.slot,w=W[g.weapons[s]],boss=g.enemies.find(e=>e.type>=4)
 if(wasBoss!==!!boss){wasBoss=!!boss;audio();if(boss)sound.play('boss')}
 $('boss').classList.toggle('dueling',!!boss)
 $('bossName').textContent=boss?.name||''
 $('bossName').classList.toggle('long',(boss?.name.length||0)>13)
 $('bossHp').style.width=boss?clamp(boss.hp/boss.maxhp*100,0,100)+'%':'0%'
 $('mode').textContent=cfg.sandbox?'Sandbox'+(cfg.invincible?' · Invincible':''):'Survival · Wave '+(g.bossIndex+1)
 $('hpText').textContent=Math.ceil(g.hp)+' / '+g.maxhp
 $('hp').style.width=clamp(100*g.hp/g.maxhp,0,100)+'%'
 $('level').textContent='Lv '+g.level
 $('xp').style.width=clamp(100*g.xp/g.need,0,100)+'%'
 $('info').textContent=g.kills+' slain · '+(pact===0?(g.sun>=1?'Sun ready':'Sun '+Math.floor(g.sun*100)+'%'):pact===1?'Remains '+g.remains.length:pact===3?(g.echo?'Double active':'Mirror'):'No pact')+(cfg.fps?' · '+fps+' fps':'')
 $('time').textContent=clock(g.time)
 $('count').textContent=cfg.sandbox?g.enemies.length+(g.enemies.length===1?' foe':' foes'):'$'+g.gold
 const rounds=$('magazine')
 if($('weapon').textContent!==w.name){
  $('weapon').textContent=w.name
  rounds.innerHTML='<i></i>'.repeat(w.mag)
  rounds.classList.toggle('wide',w.mag>6)
  $('ammo').parentNode.dataset.tip=w.desc+(w.melee?'':' Tap to reload.')
  $('swap').dataset.tip='Draw '+W[g.weapons[1-s]].name+'. Q'
 }
 for(let i=0;i<w.mag;i++)rounds.children[i].classList.toggle('spent',i>=g.ammo[s])
 rounds.hidden=w.melee||g.reload[s]>0
 $('ammo').textContent=w.melee?'Reach '+Math.round(w.reach*(1+g.stats.reach)):g.reload[s]>0?'Loading '+g.reload[s].toFixed(1)+'s':g.ammo[s]+' / '+w.mag
 for(const a of actions){
  const n=g[a+'Cd'];$(a).classList.toggle('cool',n>0)
  $(a).querySelector('span').textContent=n>0?n.toFixed(1)+'s':a.toUpperCase()
 }
}
function end(){
 const win=g.finish==='win'
 overlay('end','<div class="result"><div class="eyebrow">Last Rest · '+seed+'</div><h1>'+(win?'Throne claimed':'Six feet under')+'</h1><p>'+clock(g.time)+' survived &nbsp; · &nbsp; '+g.kills+' slain &nbsp; · &nbsp; '+g.pactUses+' pact triggers</p><div class="row">'+b('home','Loadout','Return to the start screen.')+b('replay','Replay','Retry the same seed.','primary')+'</div></div>')
 sound.play(win?'win':'death')
}
function select(code){
 const [a,k]=code.split(':'),i=Number(k)
 sound.unlock()
 if(['dash','skill','reload','swap'].includes(a)){if(mode==='live')action[a]=true;return}
 sound.play('click')
 let message=''
 switch(a){
  case 'duel':return fightHangman()
  case 'mode':duel=false;opt.sandbox=k==='sandbox';return home()
  case 'next':case 'prev':
   duel=false;hero=(hero+(a==='next'?1:3))%4;gear=[H[hero].weapon,H[hero].backup];grants=[];return home()
  case 'start':case 'replay':return start()
  case 'home':return home()
  case 'exit':return overlay('exit','<div class="result"><h2>Leave the fight?</h2><p>Run progress will end. Your setup stays.</p><div class="row">'+b('home','Leave fight')+b('back','Resume','','primary')+'</div></div>')
  case 'back':return g?resume():home()
  case 'tab':return menu(k)
  case 'aim':cfg.aim=opt.aim=k;break
  case 'pact':pact=i;if(g){Combat.pact(g,i);message=names[i]+' · Existing upgrades kept'}else return home();break
  case 'slot':editSlot=i;break
  case 'weapon':
   if(gear[1-editSlot]===i)gear[1-editSlot]=gear[editSlot]
   gear[editSlot]=i
   if(g)gear.forEach((id,slot)=>{if(g.weapons[slot]!==id)Combat.equip(g,slot,id)})
   message='Equipped '+W[i].name;break
  case 'toggle':cfg[k]=opt[k]=!cfg[k];break
  case 'cat':category=k;break
  case 'grant':{
   const o=items[k];if(!L.pool(g,o.kind).includes(o)||grants.length>=200)return banner('Reset your build to add more.')
   L.apply(g,o);grants.push(k);message=o.name+' equipped';break
  }
  case 'buildReset':grants=[];Combat.resetBuild(g);message='Build reset';break
  case 'clear':duel=false;pack=[];Combat.clear(g);Render.clear();message='Field cleared';break
  case 'heal':g.hp=g.maxhp;g.dashCd=g.skillCd=0;message='Health and abilities restored';break
  case 'spawn':{
   if(g.enemies.length>=60)return banner('Clear the arena first.')
   const n=i===8?Math.min(34,60-g.enemies.length):1
   for(let j=0;j<n;j++){const t=i===8?j%4:i;Combat.spawn(g,t);pack.push(t)}
   pack=pack.slice(-60);message=(i===8?n+' enemies':Combat.names[i])+' summoned';break
  }
  case 'defaults':{
   const sandbox=cfg.sandbox
   for(const key of Object.keys(defaults))if(key!=='sandbox')opt[key]=cfg[key]=defaults[key]
   if(!sandbox){cfg.invincible=false;cfg.waves=true}
   break
  }
  case 'seed':seed=crypto.getRandomValues(new Uint32Array(1))[0];break
  case 'send':return navigator.share({title:'Six Feet Under · Combat Lab',url:exportURL()}).catch(()=>{})
  case 'copy':{
   const copyManually=()=>{if($('link')){$('link').select();banner('Select Copy to share this setup.')}}
   if(navigator.clipboard)navigator.clipboard.writeText(exportURL()).then(()=>banner('Setup link copied.'),copyManually)
   else copyManually()
   return
  }
 }
 menu(tab,!['cat','slot'].includes(a))
 if(message)banner(message)
}
window.Lab={overlay,resume,icon}
function releaseAll(){
 keys={};stick=aim=mouse=drag=slider=touchBtn=null;pointerFire=false;action={}
 for(const id of ['move','aim'])$(id)?.removeAttribute('style')
 for(const id of ['move','aim'])$(id)?.querySelector('i').removeAttribute('style')
}
function setValue(el,n){
 const k=el.dataset.range,[,lo,hi,step]=sliders[k]
 cfg[k]=opt[k]=Number(clamp(lo+Math.round((n-lo)/step)*step,lo,hi).toFixed(2))
 el.style.setProperty('--p',pos(k));el.setAttribute('aria-valuenow',cfg[k]);el.nextElementSibling.textContent=fmt(k)
 if(k==='music'||k==='sfx')audio()
}
function slide(x){
 const el=slider.el,[,lo,hi]=sliders[el.dataset.range]
 setValue(el,lo+(hi-lo)*((x-center(el).x)/el.offsetWidth+.5))
}
function movePad(p,q){
 const dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy)
 p.dx=n<5?0:dx/n;p.dy=n<5?0:dy/n
 p.el.firstElementChild.style.transform='translate('+p.dx*Math.min(25,n)+'px,'+p.dy*Math.min(25,n)+'px)'
}
let ignoreClick=false
stage.addEventListener('contextmenu',e=>{if(!e.target.matches('textarea'))e.preventDefault()})
stage.addEventListener('pointerdown',e=>{
 if(mode==='loading')return
 hideTip();sound.unlock();held=null;ignoreClick=false
 const id=e.pointerId,q=point(e),el=e.target.closest('button,[data-tip]'),sheet=e.target.closest('.sheet'),rail=e.target.closest('[data-range]')
 if(rail){slider={id,el:rail};rail.setPointerCapture(id);slide(q.x);return}
 if(sheet&&e.pointerType!=='mouse'&&!e.target.matches('textarea'))drag={id,sheet,y:q.y,top:sheet.scrollTop}
 if(el){
  if(el.dataset.tip&&e.pointerType!=='mouse')tipTimer=setTimeout(()=>{held=el;showTip(el)},460)
  if(mode==='live'&&e.pointerType!=='mouse'){
   touchBtn={id,el,...q};el.setPointerCapture(id)
  }
  return
 }
 if(mode!=='live')return
 stage.setPointerCapture(id)
 if(e.pointerType==='mouse'){mouse=q;pointerFire=true;action.fire=true;return}
 const right=cfg.aim!=='auto'&&q.x>W0*.5
 if(right?aim:stick)return
 const pad=$(right?'aim':'move'),origin=center(pad)
 const p={id,el:pad,dx:0,dy:0,...(Math.hypot(q.x-origin.x,q.y-origin.y)<58?origin:q)}
 pad.style.left=p.x-pad.offsetWidth/2+'px';pad.style.top=p.y-pad.offsetHeight/2+'px'
 if(right){aim=p;action.fire=true}else stick=p
 movePad(p,q)
})
stage.addEventListener('pointermove',e=>{
 const id=e.pointerId,q=point(e)
 if(slider?.id===id)return slide(q.x)
 if(drag?.id===id&&Math.abs(q.y-drag.y)>4){
  drag.sheet.scrollTop=drag.top+drag.y-q.y;ignoreClick=true;hideTip();return
 }
 if(stick?.id===id)movePad(stick,q)
 if(aim?.id===id)movePad(aim,q)
 if(pointerFire&&e.pointerType==='mouse')mouse=q
})
function up(e){
 const id=e.pointerId
 if(aim?.id===id||stick?.id===id){
  const pad=aim?.id===id?aim:stick
  pad.el.removeAttribute('style');pad.el.firstElementChild.removeAttribute('style')
  if(aim===pad)aim=null;else stick=null
  return
 }
 if(slider?.id===id)slider=null
 if(drag?.id===id)drag=null
 if(e.pointerType==='mouse')pointerFire=false
 clearTimeout(tipTimer)
 if(held)tipTimer=setTimeout(hideTip,2400)
 if(touchBtn?.id===id){
  const {el,x,y}=touchBtn,p=point(e)
  touchBtn=null;ignoreClick=true
  if(e.type==='pointerup'&&el.isConnected&&held!==el&&Math.hypot(p.x-x,p.y-y)<35)select(el.dataset.a)
 }
}
for(const t of ['pointercancel','pointerup'])stage.addEventListener(t,up)
stage.addEventListener('pointerover',e=>{
 if(e.pointerType==='mouse'){
  const el=e.target.closest('[data-tip]')
  if(el){hideTip();tipTimer=setTimeout(()=>showTip(el),480)}
 }
})
stage.addEventListener('pointerout',e=>{if(e.pointerType==='mouse')hideTip()})
stage.addEventListener('click',e=>{
 const el=e.target.closest('button')
 if((el&&el===held)||(ignoreClick&&e.detail)){e.preventDefault();e.stopPropagation();return}
 if(el?.dataset.a&&el.isConnected&&!el.disabled)select(el.dataset.a)
},true)
window.addEventListener('keydown',e=>{
 if(e.target.matches('textarea'))return
 if(e.target.dataset.range&&e.key.startsWith('Arrow')){
  const k=e.target.dataset.range;setValue(e.target,cfg[k]+sliders[k][3]*(['ArrowRight','ArrowUp'].includes(e.key)?1:-1));return
 }
 keys[e.code]=true
 if(e.repeat)return
 if(mode==='live'){
  const a={KeyQ:'swap',KeyE:'skill',Space:'dash',KeyR:'reload',Escape:'tab:Loadout',KeyP:'tab:Loadout'}[e.code]
  if(a){e.preventDefault();select(a)}
 }else if(e.code==='Escape'&&(mode==='menu'||mode==='exit'))select('back')
})
window.addEventListener('keyup',e=>delete keys[e.code])
function pause(){
 releaseAll()
 if(mode==='live')menu('Loadout')
 audio()
}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>document.hidden?pause():audio())
window.addEventListener('resize',resize)
function input(){
 const down=(a,b)=>+(!!keys[a]||!!keys[b])
 let x=stick?.dx??(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'))
 let y=stick?.dy??(down('KeyS','ArrowDown')-down('KeyW','ArrowUp'))
 let ax=aim?.dx||0,ay=(aim?.dy||0)*Math.sqrt(3)
 if(mouse&&pointerFire){
  const p=Render.world(mouse.x/W0,mouse.y/H0+22*cfg.zoom/396)
  ax=p.x-g.x;ay=p.y-g.y
 }
 const n=Math.hypot(ax,ay)||1
 const res={x,y,ax:ax/n,ay:ay/n,fire:pointerFire||!!aim,...action}
 action={}
 return res
}
const emit=window.fx
window.fx=(kind,x,y,o={})=>{
 if(mode==='live'&&cfg.motion&&((kind==='text'&&o.crit)||(kind==='shake'&&o.amount>=3)))wait=Math.max(wait,cfg.hitstop/1000)
 emit(kind,x,y,o)
}
let menuTime=0
function frame(t){
 const dt=clamp((t-previous)/1000,0,.085);previous=t
 if(mode==='home'&&(t-menuTime>41||!menuTime)){
  menuTime=t
  const w=canvas.width,h=canvas.height,z=Math.max(w/1100,h/520)
  ctx.save();ctx.setTransform(z,0,0,z,w*.5-480*z,h*.5-240*z)
  Scenery.draw(ctx,t/1000,cfg.motion,cfg.bloom);ctx.restore()
  Actors.portrait($('portrait'),hero,cfg.motion?t/1000:0)
 }
 if(mode==='live'){
  frames++;if(t-sampleAt>=650){fps=Math.round(frames*1000/(t-sampleAt));sampleAt=t;frames=0}
  const active=Math.max(0,dt-wait);wait=Math.max(0,wait-dt)
  acc+=active
  while(acc>=1/60&&mode==='live'){
   acc-=1/60
   Combat.step(g,1/60,input())
   if(g.finish){end();break}
   if(Rewards.tick(g)||wait>0)break
  }
  Render.draw(ctx,g,active,cfg.motion)
  if(mode==='live'&&t-lastHUD>66){lastHUD=t;update()}
 }
 requestAnimationFrame(frame)
}
resize()
Render.ready.then(()=>{
 const imported=importURL()
 window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#kit=")&&(!g||confirm("Load this setup and leave your current fight?"))&&importURL()){home();banner("Shared setup loaded")}})
 home();if(imported)banner('Shared setup loaded')
 requestAnimationFrame(frame)
}).catch(e=>{view.innerHTML='<div class="loading">Arena unavailable. Refresh to retry.</div>';console.error(e)})
})()
