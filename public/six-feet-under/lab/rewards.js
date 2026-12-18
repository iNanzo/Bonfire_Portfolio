// Survival's offer deck has a private seed. Browsing cards never changes combat rolls.
(() => {
  'use strict'
  const L=window.Loot, W=L.weapons, P=L.patrons, H=L.heroes
  const visits=[[22,'forge'],[48,'curse'],[67,'shop'],[98,'shrine'],[142,'evolve'],[165,'shop']]
  const symbols=['sun','leaf','crown','mirror','moon','bolt','dice']
  const actionable=o=>Object.keys(o.stats||{}).some(k=>[
    'last','swap','execute','explode','pierce','bounce','lightning','autoMelee','autoGun',
    'nova','minion','dashNova','mirror','blood','meleeHeal','carrionHeal','shots','poison','burn','revive'
  ].includes(k))

  function deck(g,seed) {
    let rng=(seed^0xc9817fa9)>>>0, nextVisit=0
    const pending=[]
    const pool=k=>L.pool(g,k)
    const draw=(list,...rules)=>{
      const copy=list.slice(), out=[]
      for(let i=0;i<3 && copy.length;i++){
        const matching=rules[i]?copy.filter(rules[i]):copy
        const choices=matching.length?matching:copy
        rng=(Math.imul(1664525,rng)+1013904223)>>>0
        const o=choices[Math.floor(rng*choices.length/4294967296)]
        copy.splice(copy.indexOf(o),1)
        out.push(o)
      }
      return out
    }
    // Favor new tactical effects and keep a numerical fallback.
    const upgrades=(old=[])=>draw(pool('levels').filter(o=>!old.includes(o)),
      o=>actionable(o)&&!g.owned.includes(o),actionable,o=>!actionable(o))
    const blessings=()=>draw(pool('blessings'),o=>o.patron===g.patron&&actionable(o),actionable)
    const relics=()=>draw(pool('relics'),o=>o.hero===g.hero,o=>o.patron===g.patron,o=>o.patron==null&&o.hero==null&&actionable(o))
    const order=(type,d)=>{if(['mini','boss','level'].includes(type))pending.push([type,d])}
    const special=(name,desc,icon,fn)=>({name,desc,icon,fn,type:'Event'})
    function stock(){
      const [r]=draw(pool('relics'),actionable)
      const [m]=draw(pool('mods'),actionable)
      const [w]=draw(W.filter((_,i)=>!g.weapons.includes(i)))
      return [r&&{...r,price:22},m&&{...m,price:12},{
        ...w,price:8,extra:'Replaces '+W[g.weapons[g.slot]].name,
        fn:()=>Combat.equip(g,g.slot,W.indexOf(w))
      }].filter(Boolean)
    }
    function deal(){
      if(!pending.length)return null
      const [type,d]=pending.shift()
      const offer=(tag,title,cards,optional=false,roll=false)=>({type,tag,title,cards,optional,roll})
      switch(type){
        case 'level':{
          const tag='Level '+d
          if([3,8].includes(d)&&pool('talents').length){
            const talents=draw(pool('talents'),actionable)
            return offer(tag,H[g.hero].name+' · Talent',[...talents,...upgrades()].slice(0,3))
          }
          if(d%4===0&&pool('blessings').length)return offer(tag,'Take a blessing',blessings())
          return offer(tag,'Choose an upgrade',upgrades(),false,true)
        }
        case 'mini':return offer(d===4?'The Hangman':d===5?'Winter Hart':'The abandoned grave','Claim a relic',relics())
        case 'boss':return offer('Saint Winchester','Steal a miracle',draw(pool('boss')))
        case 'forge':return offer('Traveling gunsmith','Temper your weapons',draw(pool('mods'),actionable,actionable))
        case 'curse':return offer('Grave broker','Accept a curse?',draw(pool('curses')),true)
        case 'shop':return offer('Last wagon','Trade with the ferryman',stock(),true)
        case 'shrine':return offer('Abandoned grave','The coffin knocks twice',[
          special('Break the seal','Choose a blessing from the spirits inside.','sun',()=>pending.unshift(['blessing'])),
          special('Bury the voice','Restore up to 40 HP right now.','relic',()=>{g.hp=Math.min(g.maxhp,g.hp+40)}),
          special('Rob the grave','Lose 12 HP to choose a relic. You keep at least 1 HP.','moon',()=>{
            g.hp=Math.max(1,g.hp-12)
            pending.unshift(['mini',-1])
          })
        ])
        case 'blessing':return offer('Abandoned grave','Take a blessing',blessings())
        case 'evolve':{
          const evolutions=pool('evolutions')
          if(evolutions.length)return offer('Midnight forge','Evolve a weapon',evolutions)
          return offer('Midnight forge','Choose an upgrade',upgrades())
        }
      }
    }
    function due(){
      while(nextVisit<visits.length && g.time>=visits[nextVisit][0]){
        pending.push([visits[nextVisit++][1]])
      }
      return pending.length>0
    }
    return {order,deal,due,upgrades}
  }
  function hint(o){
    const s=o.stats||{}
    if(o.extra)return o.extra+'. Your backup stays equipped.'
    if(o.fn)return 'You have '+Math.ceil(g.hp)+' of '+g.maxhp+' HP.'
    if(o.kind==='curses')return 'The cost and the benefit last the whole run. Pass for free.'
    if(o.kind==='evolutions')return 'Unlocked by '+W[o.weapon].name+'. The bonus stays when you swap.'
    if(o.kind==='blessings')return 'You keep your current pact. Only this blessing is added.'
    if(o.kind==='talents')return 'Only '+H[g.hero].name+' can take this talent.'
    if(s.carrionHeal)return 'Walk through remains when enemies are close.'
    if(s.swap)return 'Switch weapons before attacking to use this bonus.'
    if(s.last)return 'Works best on guns that empty quickly.'
    if(s.nova)return 'Empty a gun or reload early near a crowd.'
    if(s.mirror)return 'The extra attack costs no ammo.'
    if(s.minion)return 'Allies fight by your side for eight seconds.'
    if(s.autoGun||s.dashNova)return 'Use your dash to trigger this effect.'
    if(s.explode)return 'Aim for the weakest foe in a cluster.'
    if(s.blood)return 'Even kills by your allies restore health.'
    if(s.crit||s.critDmg)return 'Critical hits normally deal double damage.'
    if(s.maxhp>0)return 'Raising max HP also heals you by that amount.'
    if(s.cd)return 'Use '+H[g.hero].skill+' more often.'
    if(o.kind==='levels')return 'You can take this again on later levels.'
    return 'This effect lasts until the end of the run.'
  }
  function symbol(o){
    if(o.icon)return o.icon
    if(o.patron!=null)return symbols[o.patron]
    const s=o.stats||{}
    if(s.swap)return 'swap'
    if(s.dash||s.speed||s.autoGun||s.dashNova)return 'dash'
    if(s.blood||s.burn||s.maxhp<0)return 'moon'
    if(s.lightning||s.explode)return 'bolt'
    if(s.mirror||s.bounce)return 'mirror'
    if(o.gear==='melee'||o.melee)return 'blade'
    if(o.gear==='gun'||o.mag||s.last)return 'gun'
    return ({talents:'crown',relics:'relic',boss:'crown',mods:'target',curses:'moon',evolutions:'bolt'})[o.kind]||'star'
  }
  let g, run, current, selected, lastCommit=-Infinity
  const safe=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  const action=(name,text,tip,disabled=false)=>'<button type="button" data-reward="'+name+'" data-title="'+safe(text)+'" data-tip="'+safe(tip)+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
  function render(){
    const {tag,title,cards,optional,roll}=current
    const selectedCard=cards[selected], price=selectedCard.price||0
    const picks=cards.map((o,i)=>{
      const color=P[o.patron]?.color||(o.kind==='curses'?'#ff957d':o.hero!=null?'#a1e8df':'#ffce86')
      const type=P[o.patron]?.name||H[o.hero]?.name||o.type
      const cost=o.price?'<b class="rw-price">$'+o.price+(o.extra?' · '+o.extra:'')+'</b>':''
      return '<button type="button" class="rw-card" data-reward="'+i+'" style="--rune:'+color+'" data-title="'+safe(o.name)+'" data-tip="'+safe(hint(o))+'" aria-pressed="'+(i===selected)+'">'+
        '<span class="rw-seal">'+Lab.icon(symbol(o))+'</span><span class="rw-cap">'+type+'</span><strong>'+o.name+'</strong><span class="rw-desc">'+o.desc+'</span>'+cost+'</button>'
    }).join('')
    const confirm=price>g.gold?'Need $'+(price-g.gold):price?'Buy · $'+price:'Confirm'
    Lab.overlay('reward','<section class="reward" role="dialog" aria-modal="true" aria-label="'+safe(title)+'">'+
      '<div class="rw-body"><div class="rw-head"><div><div class="rw-cap">'+tag+'</div><div class="rw-title">'+title+'</div></div>'+
      '<b class="rw-gold">$'+g.gold+'</b>'+(roll?action('roll','Reroll · $5','Spend five gold for three new choices.',g.gold<5):'')+'</div>'+
      '<div class="rw-grid">'+picks+'</div><div class="rw-foot"><div class="rw-hint" aria-live="polite">'+hint(selectedCard)+'</div>'+
      (optional?action('pass','Pass','Keep your build and your gold. No cost.'):'')+
      action('take',confirm,'Take '+selectedCard.name+'.',price>g.gold)+'</div></div></section>')
  }
  function advance(){
    current=run.deal()
    if(!current){Lab.resume();return}
    if(!current.cards.length){
      current.title='Choose an upgrade'
      current.cards=run.upgrades()
    }
    selected=Math.max(0,current.cards.findIndex(o=>(o.price||0)<=g.gold))
    render()
    sound.play(current.type==='level'?'level':'chest')
  }
  function choose(a){
    if(!current||!document.querySelector('.reward .rw-card'))return
    sound.unlock()
    sound.play('click')
    if(a==='take'){
      const o=current.cards[selected]
      if((o.price||0)>g.gold)return
      g.gold-=o.price||0
      if(o.fn)o.fn()
      else L.apply(g,o)
      advance()
    }else if(a==='pass'&&current.optional)advance()
    else if(a==='roll'&&current.roll&&g.gold>=5){
      const next=run.upgrades(current.cards)
      if(!next.length)return
      current.cards=next;g.gold-=5;selected=0;render()
    }else if(current.cards[+a]){
      selected=+a;render()
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('.reward [data-reward]')
    if(!b?.isConnected||b.disabled||e.defaultPrevented)return
    // A second tap must not accept the first card of a newly queued offer.
    if(e.isTrusted&&['take','pass'].includes(b.dataset.reward)){
      if(performance.now()-lastCommit<190)return
      lastCommit=performance.now()
    }
    choose(b.dataset.reward)
  })
  document.addEventListener('keydown',e=>{
    if(!current||e.repeat||!document.querySelector('.reward .rw-card'))return
    let cmd
    if(e.key>='1'&&e.key<='3'&&e.key.length===1)cmd=String(+e.key-1)
    else if(e.key==='Enter'&&e.target.tagName!=='BUTTON')cmd='take'
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')cmd=String((selected+(e.key==='ArrowLeft'?-1:1)+current.cards.length)%current.cards.length)
    if(cmd){e.preventDefault();choose(cmd)}
  })
  window.Rewards={
    deck,
    start(game,seed){
      g=game;current=null;lastCommit=-Infinity
      run=deck(g,seed??g.seed)
      window.reward=g.lab?.sandbox?()=>{}:run.order
    },
    tick(game){
      if(!run||g!==game||g.lab?.sandbox||g.finish)return false
      if(!current&&run.due())advance()
      return !!current
    }
  }
})()
