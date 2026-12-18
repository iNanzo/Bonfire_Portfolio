// Six Feet Under. Catalog entries use numeric roster positions for loadout references.
// Additive rates are fractions, times are seconds. New runs never inherit a previous inventory.
window.Loot = (() => {
  'use strict'
  const L = {}
  const labels = {
    heroes:'Hired gun', patrons:'Patron', weapons:'Weapon', levels:'Level up',
    blessings:'Blessing', relics:'Relic', boss:'Boss relic', mods:'Weapon mod',
    curses:'Curse', evolutions:'Evolution', duals:'Dual blessing', talents:'Talent'
  }
  const stamp = (kind,list) => L[kind]=list.map((entry,i)=> ({
    id:kind+'-'+i, kind, type:labels[kind], ...entry
  }))
  const entries=(kind,list,extra={})=>stamp(kind,list.map(([name,desc,stats,tags])=>({name,desc,stats,...extra,...tags})))
  stamp('heroes',[
    {name:'The Undertaker', weapon:0,backup:7,color:'#ff6948',
     desc:'Every sixth gunshot is a critical hit.',
     skill:'Last Rites',active:'Fire six quick shots without spending ammo.',
     lore:'He buried Death’s coffin. He needs a new keeper for the souls rattling his cellar door.'},
    {name:'The Nun',weapon:1,backup:11,color:'#6ae1d2',
     desc:'Each finished reload blasts nearby foes for 25 damage.',
     skill:'Salt Circle',active:'Blast the dead around you and heal 10 HP.',
     lore:'Her sisters still sing beneath the chapel floor. She serves whichever power can finally let them rest.'},
    {name:'The Gravedigger',weapon:8,backup:2,color:'#dfadff',
     desc:'Melee kills have a 40% chance to raise a skeleton ally.',
     skill:'Raise the Posse',active:'Call five skeletons to fight for 8 seconds.',
     lore:'He promised six outlaws a decent burial. Until there is a new Death, he must keep putting them back.'},
    {name:"Devil’s Daughter",weapon:3,backup:6,color:'#ffa6aa',
     desc:'Gain 1% damage for every 1% of health missing.',
     skill:'Hellride',active:'Gain 50% speed and damage for 5 seconds.',
     lore:'Her father wants the throne. She signed with a rival so he would never collect on her mother’s soul.'}
  ])
  stamp('patrons',[
    {name:'The Pale Sun',color:'#ffcb61',stats:{burn:4},desc:'Hits burn for 4 damage each second for 2 seconds.',
     lore:'A judge without a court. It wants the throne to burn every sin out of the world.'},
    {name:'Mother Carrion',color:'#bada6b',stats:{poison:4},desc:'Hits poison for 4 damage each second for 4 seconds.',
     lore:'She fed the frontier through drought. Now she wants the dead returned to the soil.'},
    {name:'The Hollow King',color:'#bcacff',stats:{minion:.20},desc:'Kills have a 20% chance to raise an ally for 8 seconds.',
     lore:'His lost subjects wander the frontier. He wants one kingdom on both sides of the grave.'},
    {name:'The Man in the Mirror',color:'#a5f7ef',stats:{mirror:.18},desc:'Your attacks have an 18% chance to repeat.',
     lore:'He wore Death’s face for a century. Now he wants the original’s job.'},
    {name:'The Red Moon',color:'#ff7485',stats:{blood:.45},desc:'Heal 0.45 HP per kill. Fractions add up.',
     lore:'The moon drank from Death’s last wound. She wants to trade years of life for blood.'},
    {name:'The Tempest',color:'#8fd5ff',stats:{lightning:7},desc:'Your first hit per attack arcs 7 damage to nearby foes.',
     lore:'Its storms used to carry souls west. It would open the road even if the frontier blows away.'},
    {name:'Lady Fortune',color:'#ffe1a2',stats:{gold:.35,crit:.1},desc:'Gain 35% more gold and 10% more critical chance.',
     lore:'Death owed her one last hand. She means to collect the throne and let chance decide who lives.'}
  ])
  stamp('weapons',[
    ['Revolver','Six accurate shots. Reliable at any distance.',24,6,420,1,.32],
    ['Double Barrel','Two shots. Each fires six pellets up close.',9,2,265,1.3,.52,6],
    ['Repeater','Four hard hits. Each bullet pierces one foe.',42,4,510,1.3,.54,1,1],
    ['Twin Pistols','Fourteen quick shots. Frequent hits trigger effects.',12,14,370,1,.165],
    ['Crossbow','One heavy bolt that pierces three enemies.',70,1,500,1.1,.4,1,3],
    ['Dynamite','One explosive shot. Hurts a group on impact.',50,1,360,1.05,.45,1,0,66],
    ['Bowie Knife','Very fast slashes. Stay close to land hits.',21,0,80,0,.24],
    ['Cavalry Saber','Fast, broad cuts with a little extra reach.',32,0,102,0,.39],
    ['Shovel','Shove the dead back with each swing.',46,0,104,0,.54,1,0,0,0,.65],
    ['Executioner Axe','Slow cuts. Crush a crowd in one blow.',81,0,95,0,.86,1,0,0,0,.3],
    ['Scythe','Sweep from farther away than any other blade.',43,0,124,0,.57],
    ['Branding Iron','Sear nearby enemies for 9 damage per second.',28,0,91,0,.4,1,0,0,9]
  ].map(([name,desc,damage,mag,reach,reload,delay,shots=1,pierce=0,blast=0,burn=0,knock=0])=>
    ({name,desc,damage,mag,reach,reload,delay,shots,pierce,blast,burn,knock,melee:mag===0})))
  const gun={gear:'gun'}, blade={gear:'melee'}
  entries('levels',[
    ['Heavy Hand','Deal 15% more damage.',{dmg:.15}],
    ['Quick Draw','Attack 15% faster with either weapon.',{rate:.15}],
    ['Bullseye','Gain 10% critical hit chance.',{crit:.1}],
    ['Deep Wounds','Critical hits deal an extra 40% of base damage.',{critDmg:.4}],
    ['Grit','Gain 18 max HP and heal 18 HP.',{maxhp:18}],
    ['Tin Star','Take 1 less damage per hit.',{armor:1}],
    ['Second Wind','Recover 1 HP per second.',{heal:1}],
    ['Boot Leather','Move 12% faster.',{speed:.12}],
    ['Sidewinder','Dash recharges 25% faster.',{dash:.25}],
    ['Old Faith','Your signature skill recharges 25% faster.',{cd:.25}],
    ['Long Arms','Collect drops from 50% farther away.',{magnet:.5}],
    ['Quick Study','Gain 20% more XP.',{xp:.20}],
    ['Bounty Hunter','Earn 35% more gold.',{gold:.35}],
    ['Oil Can','Reload 35% faster.',{reload:.35},gun],
    ['Dead Center','Shoot 25% farther and deal 12% more gun damage.',{range:.25,gun:.12},gun],
    ['Clean Through','Bullets pierce one more foe.',{pierce:1},gun],
    ['Long Grip','Extend melee reach by 20%.',{reach:.2},blade],
    ['Iron Wrist','Gain 20% melee damage and 20% more knockback.',{melee:.2,knock:.2},blade],
    ['Ambush','After swapping, your next attack within 3s hits 65% harder.',{swap:.65}],
    ['Parting Shot','Your last bullet deals 60% more damage.',{last:.6},gun],
    ['Mercy','Finish regular foes below 8% HP.',{execute:.08}],
    ['Smoke Trail','Kills deal 8 damage to nearby enemies.',{explode:8}]
  ])
  const byIndex=(kind,key,rows)=>entries(kind,rows.flatMap((group,index)=>
    group.map(([name,desc,stats,tags])=>[name,desc,stats,{...tags,[key]:index}])))
  byIndex('talents','hero',[
    [['Steady Aim','Critical hits add 70% base damage.',{critDmg:.70}],
     ['Fast Funeral','Gain 25% attack speed and 30% reload speed.',{rate:.25,reload:.3}],
     ['Last Words','Skill recharges 40% faster. Last bullet hits twice as hard.',{cd:.40,last:1}]],
    [['Full Choir','Reload blasts deal 35 more damage.',{nova:35},gun],
     ['Sanctuary','Gain 2 armor and recover 1 HP per second.',{armor:2,heal:1}],
     ['Penance','Skill and reload both recharge 45% faster.',{cd:.45,reload:.45}]],
    [['Debt Collector','All kills have an extra 20% chance to raise an ally.',{minion:.20}],
     ['Deep Grave','Melee hits reach 30% farther and hurt 25% more.',{reach:.30,melee:.25},blade],
     ['Night Shift','Skill recharges 50% faster. Heal 0.25 HP per kill.',{cd:.5,blood:.25}]],
    [['Hot Blood','Hits burn for 12 damage per second. Move 15% faster.',{burn:12,speed:.15}],
     ['Fearless','Gain 25 max HP, heal 25 and gain 2 armor.',{maxhp:25,armor:2}],
     ['Bad Habit','Attack 20% faster. Your skill recharges 35% faster.',{rate:.20,cd:.35}]]
  ])
  byIndex('blessings','patron',[
    [['Brand of Noon','Hits burn for 9 damage per second for 2 seconds.',{burn:9}],
     ['Consecration','Reloads blast nearby foes for 32 damage.',{nova:32},gun],
     ['Purgatory','Kills explode for 17 damage.',{explode:17}]],
    [['Pestilence','Hits poison for 9 damage per second for 4 seconds.',{poison:9}],
     ['Infestation','Kills explode for 10 damage and heal 0.2 HP.',{explode:10,blood:.2}],
     ['Fever','Poison for 5 damage per second. Attack 15% faster.',{poison:5,rate:.15}]],
    [['Bone Harvest','Extra 25% chance to raise an ally on kill.',{minion:.25}],
     ['Last Service','Kills explode for 14 damage. Gain 1 armor.',{explode:14,armor:1}],
     ['Inheritance','Gain 25 max HP, heal 25 and earn 25% more XP.',{maxhp:25,xp:.25}]],
    [['Doppelgänger','Gain a 20% chance to repeat an attack.',{mirror:.20}],
     ['Prism','Bullets bounce to one more target.',{bounce:1},gun],
     ['False Memory','Skill recharges 30% faster. Gain 10% critical chance.',{cd:.3,crit:.1}]],
    [['Red Harvest','Heal 0.6 HP for each kill.',{blood:.6}],
     ['Crimson Mercy','Finish regular foes below 15% HP.',{execute:.15}],
     ['Moonrise','Regain 1 HP per second and gain 12% damage.',{heal:1,dmg:.12}]],
    [['Chain Lightning','First hit per attack arcs 12 damage to nearby enemies.',{lightning:12}],
     ['Tailwind','Move 15% faster and attack 18% faster.',{speed:.15,rate:.18}],
     ['Thunderhead','Dash recharges 35% faster. Kills explode for 10.',{dash:.35,explode:10}]],
    [['All In','Gain 18% critical chance.',{crit:.18}],
     ['Double Down','Gain 12% repeat chance and earn 40% more gold.',{mirror:.12,gold:.4}],
     ['House Edge','Gain 25% more XP and 25% more gold.',{xp:.25,gold:.25}]]
  ])
  // Three unique relics for each of the four warlocks.
  const signatures=[
    [['Coffin Nail','Gunshots pierce twice. Critical hits add 30% base damage.',{pierce:2,critDmg:.3},gun],
     ['Wax Seal','Deal 25% more damage and finish regular foes below 10% HP.',{dmg:.25,execute:.1}],
     ['Hush Money','Gain 50% more gold and 18% critical chance.',{gold:.5,crit:.18}]],
    [['Altar Bell','Reloads blast for 42 more damage and finish 25% faster.',{nova:42,reload:.25},gun],
     ['Ash Rosary','Hits burn for 10 damage per second. Gain 2 armor.',{burn:10,armor:2}],
     ['First Vow','Recover 2 HP per second. Skills recharge 20% faster.',{heal:2,cd:.2}]],
    [['Burial Writ','Gain 30% chance to raise an ally per kill and 1 armor.',{minion:.3,armor:1}],
     ['Rusty Spade','Gain 40% melee damage and 50% more knockback.',{melee:.4,knock:.5},blade],
     ['Unmarked Cross','Draw drops from twice as far. Kills explode for 18.',{magnet:1,explode:18}]],
    [['Papa’s Debt','Gain 45% damage. Lose 10 max HP.',{dmg:.45,maxhp:-10}],
     ['Hell Spurs','Move 20% faster. Dashes recharge 50% faster.',{speed:.2,dash:.5}],
     ['Two Hearts','Gain 15% repeat chance and heal 0.5 HP per kill.',{mirror:.15,blood:.5}]]
  ]
  // Three relics reserved for each sworn patron, independent of guest blessings.
  const seals=[
    [['Sun Dial','Reloads deal 40 area damage. Hits burn for 7 per second.',{nova:40,burn:7},gun],
     ['White Ember','Hits burn for 18 damage per second.',{burn:18}],
     ['Saint’s Finger','Kills explode for 25 damage. Gain 10% critical chance.',{explode:25,crit:.1}]],
    [['Widow Fly','Poison for 12 per second. Gain 10% chance to repeat attacks.',{poison:12,mirror:.1}],
     ['Spoiled Crown','Kills explode for 20 damage. Raise allies on 15% of kills.',{explode:20,minion:.15}],
     ['Vulture Skull','Recover 1 HP per second. Finish regular foes below 20% HP.',{heal:1,execute:.2}]],
    [['Tarnished Orb','Raise allies on 20% of kills. Gain 20 max HP and heal 20.',{minion:.2,maxhp:20}],
     ['King’s Mantle','Gain 3 armor and 15% damage.',{armor:3,dmg:.15}],
     ['Bone Throne','Kills explode for 16 damage and heal 0.5 HP.',{explode:16,blood:.5}]],
    [['Quicksilver','Attacks have an extra 30% chance to repeat.',{mirror:.30}],
     ['Silver Comb','Gunshots bounce twice. Gain 10% gun damage.',{bounce:2,gun:.1},gun],
     ['Glass Spurs','Attacks repeat 15% more often. Dash recharges 45% faster.',{mirror:.15,dash:.45}]],
    [['Red Chalice','Heal 1 HP per kill.',{blood:1}],
     ['Night Veil','Gain 2 armor and 20% critical chance.',{armor:2,crit:.20}],
     ['Blood Locket','Gain 35 max HP, heal 35 and attack 18% faster.',{maxhp:35,rate:.18}]],
    [['Storm Wire','First hit arcs 18 damage. Move 10% faster.',{lightning:18,speed:.1}],
     ['Copper Rod','First hit arcs 10 damage. Attack 20% faster.',{lightning:10,rate:.2}],
     ['Thunder Drum','Kills explode for 18 damage. Skills recharge 35% faster.',{explode:18,cd:.35}]],
    [['Loaded Dice','Gain 25% critical chance and 25% more XP.',{crit:.25,xp:.25}],
     ['Bent Chip','Gain 60% more gold. Critical hits add 60% base damage.',{gold:.6,critDmg:.60}],
     ['Lucky Clover','Attacks repeat 15% more often. Gain 12% critical chance.',{mirror:.15,crit:.12}]]
  ]
  const locked=(groups,key)=>groups.flatMap((group,i)=>group.map(([name,desc,stats,tag])=>[name,desc,stats,{...tag,[key]:i}]))
  entries('relics',[
    ...locked(signatures,'hero'),...locked(seals,'patron'),
    ['Horseshoe','Move 15% faster. Collect drops from 75% farther away.',{speed:.15,magnet:.75}],
    ['Hangman’s Rope','Finish regular enemies below 16% HP. Heal 0.2 per kill.',{execute:.16,blood:.2}],
    ['Railroad Spike','Deal 25% more damage. Gain 1 armor.',{dmg:.25,armor:1}],
    ['Snake Oil','Gain 30 max HP, heal 30 and recover 1 HP per second.',{maxhp:30,heal:1}],
    ['Dead Man’s Hand','After a swap, your next attack within 3s hits three times as hard.',{swap:2}],
    ['Brass Compass','Collect drops from twice as far. Gain 25% more XP.',{magnet:1,xp:.25}],
    ['Black Powder Bible','Kills explode for 22 damage.',{explode:22}],
    ['Empty Coffin','Once, revive at half health after a fatal hit.',{revive:1}],
    ['Horseman’s Spur','Dash to deal 46 damage to nearby enemies.',{dashNova:46}],
    ['Silver Spurs','Dashing reloads your active gun.',{autoGun:1},gun],
    ['Bone Magazine','Melee kills refill your holstered gun.',{autoMelee:1},{gear:'mixed'}],
    ['Pocket Watch','Both skill and dash recharge 40% faster.',{cd:.40,dash:.40}]
  ])
  entries('boss',[
    ['Death’s Bad Hand','Swap to fire three ghost shots for 42 each. Recharges in 4s.',{phantom:42}],
    ['Crown of Bones','Your skill calls 3 allies. Fading allies burst for 60 damage.',{funeral:60}],
    ['Eye of Providence','Gain 20% crit. Each weapon crit cuts skill cooldown by 1s.',{crit:.20,judgment:1}],
    ['Burial Shroud','Dash to erase all enemy bullets. Heal 2 HP each, up to 12.',{shroud:2}],
    ['The Seventh Chamber','Your last bullet also sweeps a wide arc for 100 damage.',{reaper:100},gun],
    ['The Empty Throne','Every third melee swing strikes all foes for 55 lightning damage.',{tempest:55},blade]
  ])
  entries('mods',[
    ['Split Chamber','Add one projectile to every shot.',{shots:1},gun],
    ['Long Barrel','Gun damage +25%. Shoot 30% farther.',{gun:.25,range:.30},gun],
    ['Spiral Bore','Bullets pierce once and bounce once.',{pierce:1,bounce:1},gun],
    ['Speed Loader','Reload 55% faster. Last bullets gain 50% damage.',{reload:.55,last:.5},gun],
    ['Extended Haft','Melee reach +35%.', {reach:.35},blade],
    ['Serrated Edge','Melee damage +35%.', {melee:.35},blade],
    ['Lead Counterweight','Melee damage +20%. Knock foes 65% farther.',{melee:.20,knock:.65},blade],
    ['Greased Grip','Both weapons attack 25% faster.',{rate:.25}],
    ['Quick Sling','After a swap, your next attack within 3s deals +120%.',{swap:1.2}],
    ['Copper Inlay','First hit per attack arcs 14 damage.',{lightning:14}]
  ])
  entries('curses',[
    ['Glass Soul','Gain 65% damage. Lose 30 max HP.',{dmg:.65,maxhp:-30}],
    ['Lead Boots','Gain 4 armor. Move 20% slower.',{armor:4,speed:-.2}],
    ['Red Hunger','Heal 1.2 HP per kill. Lose 18 max HP.',{blood:1.2,maxhp:-18}],
    ['Greed','Gain 100% extra gold and 30% extra XP. Lose 12% damage.',{gold:1,xp:.3,dmg:-.12}],
    ['Split Soul','Gain 50% attack repeat chance. Attack rate drops by 15%.',{mirror:.50,rate:-.15}],
    ['Living Fuse','Kills explode for 35 damage. Lose 18 max HP.',{explode:35,maxhp:-18}]
  ])
  entries('evolutions',[
    ['Thunderclap','Revolver pact. Hits arc 22 damage. Last bullet gains 100% damage.',{lightning:22,last:1}],
    ['Hell’s Cathedral','Shotgun pact. Add 3 pellets. Reloads blast for 60 damage.',{shots:3,nova:60}],
    ['Rail Saint','Repeater pact. Bullets pierce 3 more foes. Gain 30% crit chance.',{pierce:3,crit:.30}],
    ['The Twins','Pistol pact. Fire one extra bullet and attack 25% faster.',{shots:1,rate:.25}],
    ['Serpent Fang','Crossbow pact. Shots bounce twice and poison for 20 per second.',{bounce:2,poison:20}],
    ['Armageddon','Dynamite pact. Kills explode for 38. Hits burn for 16 per second.',{explode:38,burn:16}],
    ['Crimson Fang','Knife pact. Heal 1 HP per kill and attack 40% faster.',{blood:1,rate:.4}],
    ['Glass Cavalry','Saber pact. Gain 35% repeat chance and 25% melee reach.',{mirror:.35,reach:.25}],
    ['Gravedigger’s Gospel','Shovel pact. Raise allies on 45% of kills. Melee damage +35%.',{minion:.45,melee:.35}],
    ['Gallows Bell','Axe pact. Finish regular foes below 25% HP. Melee damage +45%.',{execute:.25,melee:.45}],
    ['Soul Harvester','Scythe pact. Gain 45% melee reach. Heal 0.8 HP per kill.',{reach:.45,blood:.8}],
    ['Devil’s Mark','Brand pact. Burn for 28 more per second. Kills explode for 20.',{burn:28,explode:20}]
  ].map((r,i)=>[...r,{weapon:i}]))
  // Any two visited patrons can meet, regardless of which side of the rivalry came first.
  entries('duals',[
    [0,1,'Fever Pitch','Burn and poison each deal 14 more per second.',{burn:14,poison:14}],
    [0,2,'Ash Legion','Raise an ally on 30% of kills. Hits burn for 16 per second.',{minion:.30,burn:16}],
    [0,3,'Twin Suns','Repeat 25% more attacks. Burn for 18 extra per second.',{mirror:.25,burn:18}],
    [0,4,'Solar Eclipse','Kills explode for 24 and heal 0.75 HP.',{explode:24,blood:.75}],
    [0,5,'Firestorm','First hits arc 20 damage. Burn for 16 more per second.',{lightning:20,burn:16}],
    [0,6,'Fool’s Gold','Gain 25% critical chance. Kills explode for 25.',{crit:.25,explode:25}],
    [1,2,'Rotten Royalty','Raise allies on 35% of kills. Poison for 15 extra per second.',{minion:.35,poison:15}],
    [1,3,'Dead Ringers','Gain 30% repeat chance. Poison for 14 extra per second.',{mirror:.3,poison:14}],
    [1,4,'Septic Shock','Poison for 18 extra per second. Heal 0.75 HP per kill.',{poison:18,blood:.75}],
    [1,5,'Acid Rain','Hits arc 18 damage and poison for 16 more per second.',{lightning:18,poison:16}],
    [1,6,'Carrion Trade','Gain 90% more gold. Finish regular foes below 25% HP.',{gold:.90,execute:.25}],
    [2,3,'Ghost Town','Gain 25% repeat chance. Raise allies on 35% of kills.',{mirror:.25,minion:.35}],
    [2,4,'Bloodline','Raise allies on 25% of kills. Heal 1 HP per kill.',{minion:.25,blood:1}],
    [2,5,'Riders in Rain','Hits arc 18 damage. Raise allies on 25% of kills.',{lightning:18,minion:.25}],
    [2,6,'Royal Flush','Gain 50% extra XP. Raise allies on 30% of kills.',{xp:.5,minion:.3}],
    [3,4,'Blood Mirror','Gain 35% repeat chance. Heal 0.65 HP per kill.',{mirror:.35,blood:.65}],
    [3,5,'Afterimage','Gain 25% repeat chance. First hits arc 18 damage.',{mirror:.25,lightning:18}],
    [3,6,'Double Fortune','Gain 35% repeat chance and 20% critical chance.',{mirror:.35,crit:.2}],
    [4,5,'Scarlet Storm','Gain 40% attack speed. Heal 0.75 HP per kill.',{rate:.40,blood:.75}],
    [4,6,'High Stakes','Gain 30% critical chance. Heal 0.8 HP per kill.',{crit:.30,blood:.8}],
    [5,6,'Lucky Strike','First hits arc 20 damage. Gain 28% critical chance.',{lightning:20,crit:.28}]
  ].map(([a,b,...r])=>[...r,{pair:[a,b]}]))

  function grant(g,stats){
    for(const [key,n] of Object.entries(stats||{})){
      if(key==='maxhp'){
        g.maxhp=Math.max(1,g.maxhp+n)
        g.hp=Math.min(g.maxhp,g.hp+Math.max(0,n))
      } else if(key==='hp'){
        g.hp=Math.max(0,Math.min(g.maxhp,g.hp+n))
      } else g.stats[key]=(g.stats[key]||0)+n
    }
  }
  L.bind=g=>{
    if(g.boundPatron!=null) return
    g.boundPatron=g.patron
    grant(g,L.patrons[g.patron].stats)
  }
  L.apply=(g,item)=>{
    if(!item)return
    grant(g,item.stats)
    g.owned.push(item)
    return item
  }
  L.pool=(g,kind)=>{
    const seen=new Set(g.owned.map(o=>o.id))
    const pacts=new Set([g.patron,...g.owned.filter(o=>o.kind==='blessings').map(o=>o.patron)])
    const hasGun=g.weapons.some(i=>!L.weapons[i].melee)
    const hasBlade=g.weapons.some(i=>L.weapons[i].melee)
    const canEvolve=g.owned.length>=2 && g.owned.some(o=>['levels','blessings','mods'].includes(o.kind))
    return (L[kind]||[]).filter(o=>{
      if(kind!=='levels' && seen.has(o.id))return false
      if(o.hero!=null && o.hero!==g.hero)return false
      if(o.patron!=null && kind!=='blessings' && o.patron!==g.patron)return false
      if(o.gear==='gun' && !hasGun || o.gear==='melee' && !hasBlade || o.gear==='mixed' && !(hasGun&&hasBlade))return false
      if(o.pair && !o.pair.every(i=>pacts.has(i)))return false
      if(kind==='evolutions' && !(canEvolve && g.weapons.includes(o.weapon)))return false
      if((o.stats?.maxhp||0)+g.maxhp<10)return false
      const caps={crit:.93,mirror:1,minion:1,execute:.50,dash:1.5,reload:1.5,magnet:1.5,speed:.65,heal:2,armor:5,rate:1.25}
      if(o.stats && Object.keys(o.stats).every(k=>k in caps && (g.stats[k]||0)>=caps[k]))return false
      return true
    })
  }
  return L
})()
