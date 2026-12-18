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
 swap:'M3 8h17l-5-5m6 13H4l5 5',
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
const attr=(a,t,d)=>' data-a="'+a+'" aria-label="'+quote(t)+'" data-title="'+quote(t)+'" data-tip="'+quote(d||'')+'"'
const btn=(a,text,d='',cls='',label=text)=>'<button class="'+cls+'"'+attr(a,label,d)+'>'+text+'</button>'
const sq=(a,i,t,d)=>btn(a,icon(i),d,'sq',t)
const pad=n=>String(n).padStart(2,'0'),clock=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60)), cap=s=>'<span class="cap">'+s+'</span>'
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
let rotate,scale,mode='load',motion=!matchMedia('(prefers-reduced-motion: reduce)').matches,muted=false,hero=0,patron=0,gear=[0,7],g,queue=[],mark=0,screenBack,bookTab,offering,chosen=0,confirmQuit=false,tipTimer,toastTimer,tipAnchor,padId=null,stick,action={},keys={},seenBoss=false
let reading=null
function resize(){
 const w=innerWidth,h=innerHeight
 rotate=w<h;stage.classList.toggle('vertical',rotate);scale=Math.min(Math.max(w,h)/960,Math.min(w,h)/540)
 stage.style.transform='translate(-50%,-50%) rotate('+(rotate?90:0)+'deg) scale('+scale+')'
 hideTip()
}
function point(x,y){
 x-=innerWidth/2;y-=innerHeight/2
 return {x:480+(rotate?y:x)/scale,y:270+(rotate?-x:y)/scale}
}
function hideTip(){tip.style.display='none';tipAnchor=null;clearTimeout(tipTimer)}
function showTip(b){
 if(!b?.dataset.tip||!b.isConnected)return
 tip.innerHTML='<b>'+quote(b.dataset.title)+'</b>'+quote(b.dataset.tip);tip.style.display='block'
 const r=b.getBoundingClientRect(),p=point(r.left+r.width/2,r.top+r.height/2),h=(rotate?r.width:r.height)/scale
 const top=p.y-h/2-tip.offsetHeight-8
 tip.style.top=clamp(top>8?top:p.y+h/2+8,10,528-tip.offsetHeight)+'px'
 tip.style.left=clamp(p.x-tip.offsetWidth/2,10,950-tip.offsetWidth)+'px'
}
let held=null,actionFinger=null,skipTouchClick=false
const touchActions=new Set(['dash','swap','skill','reload','pause','sound'])
stage.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse')return
 const b=e.target.closest('[data-tip]')
 if(!b||tipAnchor===b)return
 hideTip();tipAnchor=b;tipTimer=setTimeout(()=>showTip(b),440)
})
stage.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.target.closest('[data-tip]')?.contains(e.relatedTarget))hideTip()})
stage.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))showTip(e.target)})
stage.addEventListener('focusout',hideTip)
stage.addEventListener('contextmenu',e=>e.preventDefault())
stage.addEventListener('pointerdown',e=>{
 sound.unlock();hideTip();held=null;skipTouchClick=false
 const list=e.target.closest('.lists')
 if(rotate&&list){
  reading={id:e.pointerId,list,origin:e.clientX,top:list.scrollTop}
  list.setPointerCapture(e.pointerId);return
 }
 const b=e.target.closest('button')
 if(mode==='live'&&e.pointerType==='touch'&&b&&touchActions.has(b.dataset.a)){
  actionFinger={b,id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp}
  b.setPointerCapture(e.pointerId)
 }
 if(b&&e.pointerType!=='mouse'&&b.dataset.tip)tipTimer=setTimeout(()=>{showTip(b);held=b},430)
 if(mode!=='live'||b||padId!==null)return
 const p=point(e.clientX,e.clientY);padId=e.pointerId;stage.setPointerCapture(padId)
 stick={...p,dx:0,dy:0};Object.assign($('stick').style,{display:'block',left:p.x+'px',top:p.y+'px'})
})
stage.addEventListener('pointermove',e=>{
 if(reading?.id===e.pointerId){reading.list.scrollTop=reading.top+(e.clientX-reading.origin)/scale;return}
 if(e.pointerId!==padId||!stick)return
 const p=point(e.clientX,e.clientY),x=p.x-stick.x,y=p.y-stick.y,l=Math.max(30,Math.hypot(x,y))
 stick.dx=x/l;stick.dy=y/l
 $('knob').style.transform='translate('+stick.dx*30+'px,'+stick.dy*30+'px)'
})
function stopStick(){padId=null;stick=null;if($('stick'))$('stick').style.display='none'}
function release(e){
 if(e.pointerId===reading?.id)reading=null
 if(e.pointerId===padId){stopStick();return}
 clearTimeout(tipTimer)
 if(held)tipTimer=setTimeout(hideTip,2600)
 if(e.pointerId!==actionFinger?.id)return
 const {b,x,y,start}=actionFinger
 actionFinger=null;skipTouchClick=true
 if(e.type==='pointerup'&&mode==='live'&&b.isConnected&&b!==held&&e.timeStamp-start<430&&Math.hypot(e.clientX-x,e.clientY-y)<32){
  select(b.dataset.a)
 }
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(k,release)
window.addEventListener('resize',resize);resize()
function set(modeName,html){
 hideTip();stopStick();reading=null;actionFinger=null;action={};mode=modeName;view.innerHTML=html
 if(mode!=='live'){$('toast').style.opacity=0;$('toast').textContent='';keys={}}
 stage.classList.toggle('reduced',!motion);stage.classList.toggle('touch',touch)
}
window.banner=text=>{
 clearTimeout(toastTimer);$('toast').textContent=text;$('toast').style.opacity=1
 toastTimer=setTimeout(()=>$('toast').style.opacity=0,1550)
}
const tools=()=>sq('sound',muted?'mute':'sound',muted?'Turn sound on':'Mute sound','Toggle the music and combat sounds. You can change this during a run.')+(document.fullscreenEnabled?sq('full','fullscreen','Full screen','Show or hide browser controls.'):'')
function title(){
 sound.mode('menu');g=null
 const embers=Array.from({length:34},(_,i)=>'<i style="left:'+((i*71)%97)+'%;bottom:'+((i*13)%45)+'%;width:'+(i%3+1)+'px;height:3px;animation-delay:-'+(i*.71)+'s"></i>').join('')
 set('title','<section class="title" aria-label="Six Feet Under"><div class="motes">'+embers+'</div><div class="settings flex">'+tools()+'</div><div class="home"><h2>Death is dead.</h2><p>The graves are open. Seven patrons want the throne. One hired gun will decide who takes it.</p><div class="actions">'+btn('setup','Choose your gun '+icon('arrow'),'Choose a warlock, a patron and two weapons.','primary','Choose your gun')+btn('guide',icon('book')+' Field guide','Read the controls, enemy tells and relic effects.','', 'Field guide')+'</div></div><div class="crest">LAST REST &nbsp; ◆ &nbsp; ARENA 01</div></section>')
}
const gunInfo=w=>w.desc+' '+w.damage+(w.shots>1?' × '+w.shots:'')+' base damage. '+(w.mag?w.mag+' per load. '+w.reload+'s reload.':'Reach '+w.reach+'.')
function setup(){
 const h=H[hero],p=P[patron]
 const warning=hero<2&&gear.every(i=>W[i].melee)?'Equip a gun to use your passive ability.':hero===2&&gear.every(i=>!W[i].melee)?'Equip a melee weapon to raise allies on melee kills.':''
 const opt=gear.map((id,k)=>'<label>'+cap(k?'II · Reserve':'I · Start with')+'<select aria-label="'+(k?'Reserve':'Start with')+'" data-slot="'+k+'" data-title="'+W[id].name+'" data-tip="'+quote(gunInfo(W[id]))+'">'+W.map((w,i)=>'<option value="'+i+'" '+(id===i?'selected':'')+'>'+w.name+'</option>').join('')+'</select></label>').join('')
 set('setup','<section class="book"><div class="bar"><div>'+cap('Last Rest  /  One cemetery  /  Four marks')+'<h1>Sign the pact</h1></div><div class="flex">'+btn('guide',icon('book')+' Field guide','Inspect your starting weapons, relics and rivals.','','Field guide')+sq('home','close','Back','Return to the title.')+'</div></div><div class="load"><div class="heroArt"><canvas width="72" height="72" id="pose"></canvas><h2 style="color:'+h.color+'">'+h.name+'</h2><p>'+h.lore+'</p></div><div class="form"><div>'+cap('Hired gun')+'<div class="tablist">'+H.map((o,i)=>btn('hero:'+i,o.name.replace('The ',''),o.desc+' '+o.active,i===hero?'active':'')).join('')+'</div><div class="passive">'+h.desc+'<br><b class="teal">'+h.skill+' · </b>'+h.active+'</div></div><div>'+cap('Patron &nbsp; / &nbsp; <span style="color:'+p.color+'">'+p.name+'</span>')+'<div class="tablist">'+P.map((o,i)=>'<button style="--accent:'+o.color+';color:'+o.color+'" class="patron '+(i===patron?'active':'')+'"'+attr('patron:'+i,o.name,o.desc+' '+o.lore)+'>'+icon(seals[i])+'</button>').join('')+'</div><div class="passive">'+p.desc+' <span class="dim">'+p.lore+'</span></div></div><div class="gear">'+opt+'</div></div></div><div class="foot"><div class="info">'+(touch?'Drag to move. Hold buttons for tips.':'WASD move · Space dash · Q swap · E skill · R reload')+'<br>'+(warning?'<b class="gold">'+warning+'</b>':'Auto-attack is on. Clear three bounties to face the Rider at 3:00.')+'</div>'+btn('enter','Enter Last Rest '+icon('arrow'),'Begin a fresh run. Defeat all four marks to claim the throne.','primary','Enter Last Rest')+'</div></section>')
}
view.addEventListener('change',e=>{
 const i=Number(e.target.dataset.slot)
 if(mode!=='setup'||!Number.isInteger(i))return
 const id=+e.target.value
 if(gear[1-i]===id)gear[1-i]=gear[i]
 gear[i]=id;setup();banner(W[id].name+' · '+W[id].damage+' base damage')
})
const who=o=>o.hero!=null?H[o.hero].name:o.patron!=null?P[o.patron].name:o.weapon!=null?W[o.weapon].name:o.pair?o.pair.map(i=>P[i].name.replace('The ','')).join(' + '):o.type
function sign(o){
 if(o.kind==='relics'||o.kind==='boss')return 'relic'
 if(o.kind==='patrons')return seals[P.indexOf(o)]
 if(o.patron!=null)return seals[o.patron]
 return o.icon||({weapons:o.melee?'blade':'gun',levels:'star',mods:'target',curses:'moon',duals:'mirror',talents:'crown',evolutions:'bolt'}[o.kind]||'star')
}
const help=[
 ['dash',touch?'Drag anywhere to move':'Move with WASD or arrows','Attacks aim at the nearest enemy in reach. No need to tap to fire. Dragging also works with a mouse.'],
 ['swap','Swap · Q','Change weapon instantly. Guns reload when empty, even while stowed. Tap your ammo or press R to reload early.'],
 ['dash','Dash · Space','Move quickly in your current direction. You are safe from hits for 0.3 seconds. When still, dash the way you face.'],
 ['bolt','Warlock skill · E','Use the power of your hired gun. Each has a 12-second base recharge.'],
 ['target','Death knell','When the bell tolls, leave the red circle. It strikes for 21 damage after 1.25 seconds. The bell rings every 8 seconds starting at 0:16.'],
 ['star','XP & gold','Pick up glowing drops for experience (XP). Level up to choose an upgrade. Gold comes from kills. Spend it on rerolls and at the wagon.'],
 ['book','Inspect · Pause or Esc','Pause to see your build. Hover or hold buttons for a tip. Reward cards wait for you to confirm.'],
 ['relic','Three minutes to the Rider','Kill both minibosses, Saint Winchester and the Empty Rider. Stay clear of marked ground. Death ends the run.'],
 ['crown','The wager','Death’s coffin lies beneath Last Rest. Its bell calls the dead. The patrons cannot cross its iron fence. You carry a patron’s seal inside to claim the empty throne.'],
 ['mirror','Borrow a blessing','Choose a blessing from a second patron to unlock a dual blessing. Only your sworn patron and chosen gun unlock their exclusive relics.'],
 ['sun','Evolve a weapon','After two upgrades, including one level, blessing or mod, your equipped weapons unlock evolutions. Their effects last even if you replace the weapon.'],
 ['dice','Visitors','The gunsmith arrives at 0:20. A broker offers curses at 0:48. The wagon sells arms and relics at 1:04 and 2:26.'],
 ['eye','Status effects','Burn lasts 2 seconds. Poison lasts 4. Another hit resets that timer. Critical hits deal extra damage. Armor reduces each hit you take.']
]
const foes=[
 ['Wayward Soul','An unburied townsman drawn to your breath. Keep moving to avoid contact.'],
 ['Deadeye','A revenant bounty hunter still chasing your price. Step away from the aiming line.'],
 ['Wraith','An oath broken at the grave. Leave the marked circle before it fills.'],
 ['Hellhound','A runaway from the kennels below. Dodge across its charge.'],
 ['0:30  ·  The Hangman','He needs one last execution to buy back his soul. Stay out of his axe circle and sidestep his lunge.'],
 ['1:15  ·  Saint Winchester','A false saint who wants the crown for himself. Weave between his volleys and avoid falling stars.'],
 ['2:00  ·  Winter Hart','The old guardian of Death’s road. It charges, then scatters ice in a fan. Dodge sideways.'],
 ['3:00  ·  The Empty Rider','Death’s empty coat still rides the road, keeping every soul from leaving. Evade its repeated charges and spectral bullets.']
].map(([t,d])=>['target',t,d])
const kindNames={heroes:'Hired guns',patrons:'Patrons',weapons:'Weapons',levels:'Level ups',talents:'Talents',mods:'Mods',blessings:'Blessings',duals:'Duals',relics:'Relics',boss:'Boss relics',curses:'Curses',evolutions:'Evolutions'}
const row=([i,t,d,l])=>'<div class="item"><span class="icon">'+icon(i)+'</span><div><b>'+t+'</b><div>'+d+'</div>'+(l?'<p>'+l+'</p>':'')+'</div></div>'
const describe=o=>[sign(o),o.name,o.kind==='weapons'?gunInfo(o):o.desc,[o.skill?o.skill+' · '+o.active:'',o.lore||'',who(o)===o.name?'':who(o)].filter(Boolean).join('  /  ')]
function guide(tab='help'){
 if(mode!=='guide')screenBack=mode
 bookTab=tab
 const tabs=[['help','How to play'],['foes','Enemies'],['heroes','Warlocks'],['patrons','Patrons'],['weapons','Weapons'],['relics','Relics']]
 let list=tab==='help'?help:tab==='foes'?foes:L[tab].map(describe)
 set('guide','<section class="book"><div class="bar"><div>'+cap('Last Rest  /  '+list.length+' entries')+'<h1>Field guide</h1></div>'+btn('back','Back','Return to the previous screen.')+'</div><div class="tabs">'+tabs.map(([k,title])=>btn('tab:'+k,title,'',tab===k?'active':'')).join('')+'<select id="more" aria-label="More categories"><option value="">More…</option>'+Object.entries(kindNames).filter(([k])=>!tabs.some(a=>a[0]===k)).map(([k,t])=>'<option value="'+k+'" '+(k===tab?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div class="lists"><div class="columns">'+list.map(row).join('')+'</div></div></section>')
 $('more').onchange=e=>{if(e.target.value)guide(e.target.value)}
}
const marks=[[30,'Hangman'],[75,'Saint Winchester'],[120,'Winter Hart'],[180,'Empty Rider']]
function start(){
 g=Combat.create(hero,patron,gear);directorSeed=g.seed^0xa7814c3f
 queue=[];mark=0;seenBoss=false
 Render.clear();live()
}
function live(){
 const h=H[hero]
 set('live','<div class="hud"><button class="panel stat flex"'+attr('pause',h.name,h.desc+' The red bar is health. The blue bar is XP. Tap for your build.')+'><canvas id="face" width="54" height="52"></canvas><span class="grow"><span class="meter"><i id="hp"></i><b id="health"></b></span><span class="flex"><span id="lv"></span><span class="meter xp"><i id="xp"></i></span></span></span></button><div class="time panel"><div class="western" id="now"></div><small id="next"></small></div><div id="boss"></div><div class="tools flex"><button class="panel money"'+attr('pause','Your purse','Spend gold on new rolls or save for the wagon. The skull count shows kills.')+' id="money"></button>'+sq('sound',muted?'mute':'sound',muted?'Unmute':'Mute','Toggle all sound.')+sq('pause','pause','Pause · Esc','See your gear, relics, enemies and controls.')+'</div><button class="panel weapon"'+attr('reload','Reload · R','Tap here to reload a gun early.')+'><canvas id="cylinder" width="98" height="98"></canvas><span><span id="wname"></span><br><small id="ammo"></small></span></button><div class="controls flex">'+['swap','skill','dash'].map((a,i)=>'<button id="'+a+'" class="cmd"'+attr(a,['Swap · Q',h.skill+' · E','Dash · Space'][i],['Draw your other weapon.',h.active,'Move quickly and avoid damage for 0.3 seconds.'][i])+'><i></i>'+icon(['swap',seals[patron],'dash'][i])+'<span></span></button>').join('')+'</div><div id="stick"><i id="knob"></i></div><div id="intro">'+(touch?'Drag to move':'WASD to move')+' · Auto-attack</div></div>')
 const f=$('face').getContext('2d');f.imageSmoothingEnabled=false;f.drawImage(Render.skin(hero),10,4,48,46,0,0,54,52)
 sound.mode(g.enemies.some(e=>e.type>=4)?'boss':'battle');updateHUD(true)
}
let ammoKey=''
function updateHUD(force=false){
 if(mode!=='live')return
 $('health').textContent=Math.ceil(g.hp)+' / '+g.maxhp
 $('hp').style.width=(100*g.hp/g.maxhp)+'%'
 $('lv').textContent='LV '+g.level
 $('xp').style.width=(100*g.xp/g.need)+'%'
 $('money').textContent='$'+g.gold+'  ·  ☠ '+g.kills
 $('now').textContent=clock(g.time)
 $('intro').hidden=g.time>=5||g.y>414&&g.x<560
 const hud=view.firstElementChild
 const fade=(sel,near)=>hud.querySelector(sel).classList.toggle('near',near)
 fade('.stat',g.y<140&&g.x<282);fade('.tools',g.y<136&&g.x>690)
 fade('.time',g.y<139&&g.x>340&&g.x<620);fade('#boss',g.y<170&&g.x>300&&g.x<660)
 fade('.weapon',g.y>446&&(touch?g.x>265&&g.x<551:g.x<280))
 fade('.controls',g.y>384&&g.x>633)
 const boss=g.enemies.find(e=>e.type>=4)
 if(!!boss!==seenBoss){seenBoss=!!boss;sound.mode(boss?'boss':'battle');if(boss)sound.play('boss')}
 $('next').textContent=boss?'Bounty  /  '+g.bossIndex+' of 4':(marks[g.bossIndex]?.[1]||'Last Rest')+'  ·  '+clock(marks[g.bossIndex]?.[0]||180)
 $('boss').innerHTML=boss?boss.name+'<div class="meter"><i style="width:'+clamp(boss.hp/boss.maxhp*100,0,100)+'%"></i></div>':''
 const i=g.slot,w=W[g.weapons[i]],other=W[g.weapons[1-i]],a=g.ammo[i],key=w.name+a
 $('wname').textContent=w.name
 $('ammo').textContent=w.melee?'Melee · '+Math.floor((1+g.stats.reach)*w.reach)+' reach':g.reload[i]>0?'Loading '+g.reload[i].toFixed(1)+'s':a+' / '+w.mag+(a===1?' · Last shot':'')
 $('ammo').style.color=a===1?'#ff8a62':'var(--gold)'
 if(force||ammoKey!==key){
  ammoKey=key
  $('cylinder').parentNode.dataset.tip=gunInfo(w)+(w.melee?'':' Tap to reload early.')
  $('swap').dataset.tip='Draw '+other.name+'. '+other.desc
  $('cylinder').parentNode.dataset.title=w.name
  const c=$('cylinder').getContext('2d');c.clearRect(0,0,98,98)
  c.save();c.translate(49,49)
  function cir(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
  cir(0,0,47,'#f4ca81');cir(0,0,43,'#392e28');cir(0,0,7,'#a88962')
  if(w.melee){
   c.rotate(.72);c.fillStyle='#fff0bf';c.fillRect(-5,-31,10,42);c.fillStyle='#efa958';c.fillRect(-18,9,36,6);c.fillRect(-4,15,8,17)
  }else for(let j=0;j<w.mag;j++){
   const r=Math.min(13,76/w.mag),u=j*2*Math.PI/w.mag,x=28*Math.sin(u),y=-28*Math.cos(u)
   cir(x,y,r+1.5,'#ae8e68');cir(x,y,r,j<a?'#ffb440':'#080809');if(j<a)cir(x,y,r*.5,'#ffeab6')
  }
  c.restore()
 }
 ;['swap','skill','dash'].forEach((k,n)=>{
  const b=$(k),cd=g[k+'Cd']
  b.querySelector('i').style.height=clamp(100*cd/[.25,12/(1+g.stats.cd),2.4/(1+g.stats.dash)][n],0,100)+'%'
  b.querySelector('span').textContent=cd>.25?cd.toFixed(1)+'s':(touch?'':['Q · ','E · ','␣ · '][n])+k
  b.style.color=cd>.25?'#ceb7a7':n===1?P[patron].color:'#ffe2a8'
 })
}
function pause(){
 confirmQuit=false;sound.mode('pause');inventory()
}
function inventory(){
 const h=H[hero],p=P[patron]
 let entries=[describe(h),describe(p),...g.weapons.map(i=>describe(W[i])),...g.owned.slice().reverse().map(describe)]
 set('pause','<section class="book"><div class="bar"><div>'+cap('Time '+clock(g.time)+'  /  Level '+g.level+'  /  '+g.kills+' kills  /  $'+g.gold)+'<h1>Your pact</h1></div><div class="flex">'+tools()+btn('motion',motion?'Motion: full':'Motion: low','Reduce camera shake and extra effects without changing the fight.')+btn('guide','Field guide','Look up controls and item effects.')+'</div></div><div class="info" style="max-width:none">'+(touch?'Drag to move. Tap actions. Hold buttons for tips.':'Move WASD · Swap Q · Reload R · Dash Space · Skill E · Pause Esc')+' &nbsp; <b class="teal">Auto-attack on</b></div><div class="lists"><div class="columns">'+entries.map(row).join('')+'</div></div><div class="foot">'+btn('quit',confirmQuit?'Confirm quit':'Abandon run','Your current pact and items will be lost.','danger')+'<span class="dim">Health '+Math.ceil(g.hp)+' / '+g.maxhp+' &nbsp; · &nbsp; '+g.owned.length+' upgrades</span>'+btn('resume','Resume','Return to the fight.','primary')+'</div></section>')
}
function end(win){
 sound.mode('end');sound.play(win?'win':'death')
 set('end','<section class="overlay end">'+cap(win?'Last Rest  /  The pact is paid':'Last Rest  /  The pact is broken')+'<h1>'+(win?'The throne is taken.':'Buried again.')+'</h1><p>'+(win?'The Rider falls. '+P[patron].name+' claims the throne through your seal. At last, the graves are quiet.':'The dead close over '+H[hero].name+'. Another warlock will carry the seal. Every run starts fresh.')+'</p><div class="stats flex"><span>'+clock(g.time)+'</span><span>Level '+g.level+'</span><span>'+g.kills+' kills</span><span>'+g.owned.length+' upgrades</span></div><div class="flex">'+btn('home','Title','Back to the title screen.')+btn('setup','Change pact','Switch warlocks, patrons or weapons.')+btn('enter','Ride again','Start over with the same loadout.','primary')+'</div></section>')
}
let directorSeed=0
function rand(){directorSeed=(Math.imul(1664525,directorSeed)+1013904223)>>>0;return directorSeed/4294967296}
function sample(pool,n=3){
 const copy=pool.slice(),out=[]
 while(out.length<n&&copy.length)out.push(copy.splice(Math.floor(rand()*copy.length),1)[0])
 return out
}
const pool=k=>L.pool(g,k)
function splitPick(list,checks){
 const out=[]
 for(const f of checks){
  const [o]=sample(list.filter(i=>!out.includes(i)&&f(i)),1)
  if(o)out.push(o)
 }
 return [...out,...sample(list.filter(i=>!out.includes(i)),3-out.length)]
}
function blessing(){return splitPick(pool('blessings'),[o=>o.patron===patron,o=>o.patron!==patron])}
function relic(){return splitPick(pool('relics'),[o=>o.hero===hero,o=>o.patron===patron,o=>o.hero==null&&o.patron==null])}
const agenda=[[11,'blessing'],[20,'forge'],[48,'curse'],[64,'shop'],[96,'shrine'],[111,'evolve'],[146,'shop'],[162,'duet']]
const special=(name,desc,icon,fn)=>({name,desc,icon,fn,type:'Encounter'})
function makeOffer(type,d){
 let name,subtitle,items,optional=false,reroll=false,tag='Last Rest'
 const heal=n=>{g.hp=Math.min(g.maxhp,g.hp+n)}
 switch(type){
 case 'level':
  tag='Level '+d+'  /  XP earned';name='Choose an upgrade';reroll=true
  subtitle='Take one. Matching effects stack for the rest of this run.'
  if((d===3||d===8||d===14)&&pool('talents').length){
   items=sample(pool('talents'));const talents=items.length
   items.push(...sample(pool('levels'),3-items.length))
   name=H[hero].name+' · Talent';subtitle=talents===3?'Choose one talent for this run.':'Choose a talent or a regular upgrade.';reroll=false
  }
  else if(d%4===0){name='Patron blessing';items=blessing();reroll=false;subtitle='Take a second patron’s blessing to unlock a dual blessing.'}
  else items=sample(pool('levels'))
  break
 case 'blessing':
  tag='The first pact';name='Whose mark will you bear?';items=blessing();subtitle='Borrow another patron’s power to unlock a dual blessing later.';break
 case 'forge':
  tag='The traveling gunsmith';name='Temper your weapons';items=sample(pool('mods'));subtitle='The smith wants his family’s graves sealed. His mods stay through swaps.';break
 case 'mini':
  tag=(d===4?'The Hangman':'Winter Hart')+'  /  Bounty claimed';name='Claim a relic';items=relic();subtitle='A personal heirloom, a patron’s seal or a treasure of the frontier.';break
 case 'boss':
  tag='Saint Winchester  /  Bounty claimed';name='Take a boss relic';items=sample(pool('boss'));subtitle='The false saint falls. Steal one of his miracles.';break
 case 'curse':
  tag='Special event  /  The grave broker';name='A price in blood';items=sample(pool('curses'));optional=true;subtitle='The broker trades in years of life. Accept one curse, or walk away free.';break
 case 'shop':{
  tag='The last wagon  /  $'+g.gold+' in hand';name='Trade with the ferryman';optional=true
  subtitle='Out of work since Death fell, he sells lost cargo. Pick one or keep your gold.'
  const [r]=sample(pool('relics'),1),[m]=sample(pool('mods'),1),[w]=sample(W.filter((_,i)=>!g.weapons.includes(i)),1)
  items=[r&&{...r,price:22},m&&{...m,price:12},{...w,price:8,fn:()=>Combat.equip(g,g.slot,W.indexOf(w)),extra:'Replaces '+W[g.weapons[g.slot]].name}].filter(Boolean);break}
 case 'shrine':
  tag='Special event  /  The abandoned grave';name='The coffin knocks twice'
  subtitle='A voice names your debts from six feet below. How will you answer?'
  items=[special('Break the seal','Choose a new blessing from the spirits inside.','sun',()=>queue.unshift(['blessing'])),special('Bury the voice','Restore 40 health now.','relic',()=>heal(40)),special('Rob the grave','Lose 12 health and choose a relic. You cannot die from this.','moon',()=>{g.hp=Math.max(1,g.hp-12);queue.unshift(['mini',-1])})];break
 case 'evolve':
  tag='Midnight forge';name='Evolve your arsenal';items=pool('evolutions');subtitle='Your equipped weapons unlock these powers. The effect stays all run.';break
 case 'duet':
  tag='The seven  /  Final offer';name='Dual blessing';items=sample(pool('duals'));subtitle='Two powers answer together. Take a joint blessing or another miracle.'
  if(items.length<3)items.push(...sample(pool('boss'),3-items.length))
  if(!items.some(o=>o.pair))name='A single master'
  break
 }
 if(!items?.length){items=sample(pool('levels'));name='Choose an upgrade';subtitle='Take one bonus for the rest of this run.'}
 if(type==='mini'&&d===-1)tag='The abandoned grave'
 if(type==='blessing'&&g.time>90)tag='The abandoned grave'
 return {type,d,tag,name,subtitle,items,optional,reroll}
}
function advice(o){
 if(o.extra)return o.extra+'. You keep the other weapon.'
 if(o.pair)return 'Unlocked by '+who(o)+'.'
 if(o.kind==='curses')return 'Both the benefit and cost last until this run ends.'
 if(o.kind==='blessings')return P[o.patron].lore
 if(o.kind==='evolutions')return 'Unlocked by '+W[o.weapon].name+'. This improves every compatible weapon.'
 if(o.kind==='relics'&&o.hero!=null)return 'Only '+H[hero].name+' can find this heirloom.'
 if(o.kind==='relics'&&o.patron!=null)return 'Only those sworn to '+P[patron].name+' can find this relic.'
 const s=o.stats||{}
 if(s.last)return 'Best with small magazines. Fire until empty, then switch weapons.'
 if(s.mirror)return 'A repeat attack costs no extra ammo.'
 if(s.maxhp>0)return 'Higher maximum health also restores that many health points.'
 if(s.lightning)return 'Lightning can jump to two more nearby enemies.'
 if(s.cd)return 'Use '+H[hero].skill+' more often. Base recharge is 12 seconds.'
 if(s.crit||s.critDmg)return 'Critical hits normally deal double damage.'
 if(s.minion)return 'Raised allies fire on their own for eight seconds.'
 if(s.reload||s.nova)return 'Tap your ammo to reload early. You can swap while reloading.'
 if(s.blood)return 'Each kill counts, including kills made by your allies.'
 if(s.explode)return 'Nearby enemies killed by the blast can set off another blast.'
 if(s.armor)return 'Each point blocks one damage per hit. Hits always deal at least one.'
 if(s.dash)return 'Dash through an attack to avoid it. You are safe for 0.3 seconds.'
 return o.kind==='levels'?'You can take this upgrade again on later levels.':o.desc
}
function offer(){
 const {tag,name,subtitle,items,optional,reroll}=offering
 const o=items[chosen],price=o.price||0
 const cards=items.map((a,i)=>{
  const tint=a.patron!=null?P[a.patron].color:a.kind==='curses'?'#ff8d79':a.hero!=null?H[a.hero].color:a.pair?'#79fde1':'#efbe78'
  return '<button class="card '+(chosen===i?'active':'')+'" style="--accent:'+tint+'" aria-pressed="'+(chosen===i)+'" '+attr('choose:'+i,a.name,advice(a))+'><span class="seal">'+icon(sign(a))+'</span>'+cap(who(a))+'<h2>'+a.name+'</h2><span>'+a.desc+'</span>'+(a.price?'<em>$'+a.price+' · '+(a.extra||'Keep all run')+'</em>':'')+'</button>'
 }).join('')
 set('offer','<section class="overlay pick"><div class="bar"><div>'+cap(tag)+'<h1>'+name+'</h1></div><div class="flex"><span class="gold">$'+g.gold+'</span>'+(reroll?btn('roll','Reroll · $5','Pay five gold to draw three new choices.'):'')+sq('guide','book','Field guide','Look up terms and effects. Your choices will wait.')+'</div></div><p class="dim">'+subtitle+'</p><div class="cards">'+cards+'</div><div class="foot"><div class="info">'+advice(o)+'</div><div class="flex">'+(optional?btn('pass','Pass','Keep your current build. No cost.'):'')+btn('take',price?(price>g.gold?'Need $'+(price-g.gold):'Buy · $'+price):'Confirm '+icon('arrow'),'Take the highlighted choice.','primary','Confirm choice')+'</div></div></section>')
 if(price>g.gold)view.querySelector('[data-a=take]').disabled=true
 if(reroll&&g.gold<5)view.querySelector('[data-a=roll]').disabled=true
}
function advance(){
 if(!queue.length){live();return}
 const [type,d]=queue.shift()
 if(type==='win'||type==='death'){end(type==='win');return}
 sound.mode('pause');sound.play(type==='level'?'level':'chest')
 offering=makeOffer(type,d);chosen=0
 if(type==='shop'){const i=offering.items.findIndex(x=>x.price<=g.gold);if(i>=0)chosen=i}
 offer()
}
window.reward=(type,d)=>{
 if(type==='win'||type==='death')queue=[]
 queue.push([type,d])
}
function select(a){
 const [op,arg]=a.split(':'),n=+arg
 if(['dash','skill','swap','reload'].includes(op)){if(mode==='live')action[op]=true;return}
 hideTip()
 if(op!=='sound')sound.play('click')
 switch(op){
 case 'home':title();break
 case 'setup':setup();break
 case 'hero':hero=n;gear=[H[n].weapon,H[n].backup];setup();break
 case 'patron':patron=n;setup();break
 case 'guide':guide();break
 case 'tab':guide(arg);break
 case 'back':({pause:inventory,offer,setup,title})[screenBack]?.();break
 case 'enter':start();break
 case 'pause':pause();break
 case 'resume':live();break
 case 'quit':if(confirmQuit)title();else{confirmQuit=true;inventory()}break
 case 'motion':motion=!motion;inventory();break
 case 'full':if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{});break
 case 'sound':{
  muted=!muted;sound.mute(muted)
  const b=view.querySelector('[data-a=sound]');if(b){b.innerHTML=icon(muted?'mute':'sound');b.dataset.title=muted?'Unmute':'Mute';b.setAttribute('aria-label',b.dataset.title)}
  if(!muted)sound.play('click');break}
 case 'choose':chosen=n;offer();break
 case 'roll':if(g.gold>=5&&offering.reroll){
  g.gold-=5;const old=offering.items
  offering.items=sample(pool('levels').filter(x=>!old.includes(x)));chosen=0;offer()
 }break
 case 'take':{
  const o=offering.items[chosen];if(o.price>g.gold)return
  g.gold-=o.price||0
  if(o.fn)o.fn();else L.apply(g,o)
  advance()
  if(mode==='live'){banner(o.name);fx('ring',g.x,g.y,{r:70,color:'#ffcd76'});fx('burst',g.x,g.y-13,{count:12,color:'#ffcf7d'})}
  break}
 case 'pass':advance();break
 }
}
view.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||!b.isConnected||!b.dataset.a||b===held||b.disabled)return
 if(skipTouchClick&&e.detail!==0){skipTouchClick=false;return}
 select(b.dataset.a)
})
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&e.code!=='Escape')return
 const code=e.code;keys[code]=true
 if(e.repeat)return
 sound.unlock()
 if(mode==='live'){
  const op={Space:'dash',KeyQ:'swap',KeyE:'skill',KeyR:'reload',Escape:'pause',KeyP:'pause',KeyI:'pause'}[code]
  if(op){e.preventDefault();select(op)}
 }else if(code==='Escape'){
  if(mode==='guide')select('back')
  else if(mode==='pause')select('resume')
  else if(mode==='setup')title()
 }else if(mode==='offer'){
  const i=+e.key-1
  if(Number.isInteger(i)&&offering.items[i])select('choose:'+i)
  if(code==='Enter'&&e.target===document.body)select('take')
 }
})
window.addEventListener('keyup',e=>delete keys[e.code])
function suspend(){keys={};stopStick();if(mode==='live')pause()}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
let prior=performance.now(),acc=0,hudTime=0
function frame(t){
 const dt=Math.min(.08,(t-prior)/1000);prior=t
 if(mode==='live'){
  acc+=Math.max(dt,0)
  const down=(a,b)=>+(!!keys[a]||!!keys[b])
  const x=stick?.dx??(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')),y=stick?.dy??(down('KeyS','ArrowDown')-down('KeyW','ArrowUp'))
  while(acc>=1/60&&!queue.length){
   Combat.step(g,1/60,{x,y,...action});action={};acc-=1/60
   if(!g.finish&&mark<agenda.length&&g.time>=agenda[mark][0])queue.push([agenda[mark++][1]])
  }
  Render.draw(ctx,g,dt,motion)
  if(t-hudTime>52){updateHUD();hudTime=t}
  if(queue.length){acc=0;advance()}
 }else if(mode==='setup'){
  const p=$('pose'),j=(motion?[1,2,3,4,0,0,0,0][Math.floor(t/150)%8]:0)+(gear[0]>=6?7:0)
  if(p&&p.dataset.frame!==String(j)){
   p.dataset.frame=j;const c=p.getContext('2d');c.clearRect(0,0,72,72);c.drawImage(Render.skin(hero),j*72,0,72,72,0,0,72,72)
  }
 }
 requestAnimationFrame(frame)
}
Render.ready.then(()=>{title();requestAnimationFrame(frame)}).catch(e=>{view.textContent='Could not load the arena. Refresh to try again. '+e.message})
})()
