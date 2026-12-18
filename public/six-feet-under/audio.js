// Six Feet Under • "An Empty Chair" — original score and synthesized Foley.
// All sound runs on the audio clock. No network, gameplay timers, or game RNG.
(() => {
  'use strict';
  const rate = 32000, tau = Math.PI * 2;
  const {sin, exp, min, max, abs} = Math;
  const note = n => 440 * 2**((n-69)/12);
  let salt = 107651;
  function random() {
    salt ^= salt << 13; salt ^= salt >>> 17; salt ^= salt << 5;
    return (salt >>> 0) / 4294967296;
  }
  const white = () => 2*random()-1;
  let ac, main, score, fx, ambience, air, echo, ready = false;
  let muted = false, scene = 'menu', step = 0, next = 0;
  const cache = new Map(), voices = new Set(), last = Object.create(null);

  // Mix mono samples once. Transparent fades guard against clicks on short cuts.
  function sample(id, seconds, build) {
    if (cache.has(id)) return cache.get(id);
    const b = ac.createBuffer(1, Math.ceil(rate * seconds), rate);
    const a = b.getChannelData(0);
    function layer(start, duration, fn) {
      const s = Math.round(start * rate), n = min(a.length-s, Math.ceil(duration*rate));
      for (let i=0; i<n; ++i) a[i+s] += fn(i/rate, i) * min(1,i/14,(n-i)/100);
    }
    function ring(start, f, vol, decay, bend=0, drop=.018) {
      layer(start, decay*6, t => vol*exp(-t/decay)*
        sin(tau*(f*t + bend*drop*(1-exp(-t/drop)))));
    }
    function noise(start, vol, decay, low=.8, high=.2, attack=.0004, duration=decay*6) {
      let hi=0, lo=0;
      layer(start, duration, t => {
        const r=white();
        lo += low*(r-lo); hi += high*(lo-hi);
        return (lo-hi)*vol*exp(-t/decay)*min(1,t/attack);
      });
    }
    build(ring,noise,layer);
    cache.set(id,b);
    return b;
  }
  function guitar(key) {
    // Picked wire waveguide with a pick-position comb and a decaying body note.
    return sample('g'+key, 1.85, (r,n,put) => {
      let f = note(key), size = Math.round(rate/f - .5);
      const pitch = rate/(size+.5), string = new Float32Array(size);
      let avg=0, prev=0;
      for(let i=0;i<size;i++) { string[i]=white(); avg+=string[i]; }
      for(let i=0;i<size;i++) string[i]-=avg/size;
      const p=Math.round(size*.19);
      put(0,1.85,(t,i)=>{
        const s=i%size, v=string[s];
        string[s]=(prev+v)*.498;
        prev=v;
        return (v-string[(s+p)%size])*.38*exp(-3*t);
      });
      n(0,.29,.009,.86,.43);
      r(.002,pitch,.47,.41,3); r(.002,pitch*2.005,.22,.31,3);
      r(.002,pitch*3.003,.11,.14); r(0,181,.12,.07);
    });
  }
  function bell() {
    return sample('bell',3.3,(r,n) => {
      [[1,.51,1.3],[.5,.28,1.1],[1.194,.19,.88],[2.013,.22,.68],[2.991,.08,.35],[4.21,.12,.22],[5.44,.09,.17]]
        .forEach(([h,v,d])=>r(0,294*h,v,d));
      n(0,.14,.018);
    });
  }
  function whistle() {
    return sample('whistle',1.9,(r,n,put) => {
      let phi=0, tick=0;
      put(0,1.89,t=>{
        tick+=.07*(white()-tick);
        phi+=tau/rate*(587.33+5*sin(30*t)-65*exp(-19*t)+3*tick-8*t*t);
        return sin(phi)*min(1,t*9)*exp(-1.5*t)*(.8+.07*sin(29*t)+tick*.38);
      });
    });
  }

  const samples = {
    gun: [.49,(r,n)=>{
      n(0,.72,.019,.95,.16); n(.006,1.26,.058,.24,.023); n(.022,.69,.1,.067,.014);
      r(0,88,.68,.061,355,.011); r(0,164,.4,.029,814,.005);
      r(.082,1730,.14,.03,-270); n(.095,.25,.015);
    }],
    shotgun: [.69,(r,n)=>{
      for (const t of [0,.013,.032]) {
        n(t,.74,.04,.93,.07); r(t,79,.47,.081,259,.021);
      }
      n(.024,1.92,.136,.15,.018); r(.02,113,.38,.11);
      n(.26,.42,.04); r(.284,695,.14,.019);
    }],
    melee: [.34,(r,n,put)=>{
      let a=0,b=0;
      put(0,.25,t=>{
        a+=(.08+2*t)*(white()-a); b+=.11*(a-b);
        return (a-b)*1.9*exp(-420*(t-.09)**2);
      });
      r(.048,176,.62,.036,431,.034);
      r(.059,1619,.23,.057,550,.012); r(.059,2410,.12,.041);
    }],
    reload: [.48,(r,n)=>{
      for(const t of [0,.023,.051,.087,.13,.18,.245]) {
        n(t,.39,.006);r(t,1210+white()*60,.18,.006);
      }
      n(.32,.49,.023);r(.327,294,.4,.016,370);r(.336,1585,.14,.036);
    }],
    hit: [.145,(r,n)=>{r(0,188,.47,.022,564,.006);n(0,.65,.024,.5,.055)}],
    hurt: [.53,(r,n)=>{
      r(0,75,.8,.122,195,.046); r(0,83,.5,.13,270,.044);
      r(.164,62,.66,.077,82);n(.02,1.27,.083,.18,.01);
    }],
    kill: [.32,(r,n)=>{
      r(0,153,.48,.052,540,.035); n(.006,.74,.05,.4,.04);
      r(.019,829,.18,.051,-480,.05);
    }],
    dash: [.43,(r,n)=>{n(0,1.75,.071,.17,.028,.033);r(.004,104,.45,.07,425,.033)}],
    swap: [.24,(r,n)=>{
      n(0,.44,.026);r(0,580,.22,.016);n(.075,.63,.014);
      r(.075,840,.25,.028,360);r(.08,2120,.13,.041);
    }],
    skill: [1.1,(r,n)=>{
      n(0,1.75,.14,.32,.027,.1);r(.05,49,.7,.2,397,.027);
      [146.83,220,349.23,440,587.3].forEach((f,i)=>r(i*.034,f,.226,.24,-f*.45,.032));
    }],
    xp: [.14,(r)=>{r(0,880,.61,.029,-226,.009);r(.009,1760,.115,.026)}],
    click: [.13,(r,n)=>{r(0,521,.34,.018,224);r(.02,1046,.114,.018);n(0,.32,.012)}],
    hover: [.1,(r,n)=>{n(0,.19,.014);r(0,690,.24,.013)}],
    lightning: [.36,(r,n,put)=>{
      for (const t of [0,.014,.046,.065,.111]) n(t,.82,.015,.91,.22);
      r(0,111,.54,.065,740,.004); r(.054,245,.36,.038,610);
      put(0,.19,t=>.18*exp(-20*t)*sin(1892*t+5*sin(4700*t)));
    }],
    boom: [.84,(r,n)=>{n(0,1.3,.058);n(.026,2.6,.172,.109,.008);r(0,51,.82,.171,206,.019)}],
    kick: [.48,(r,n)=>{r(0,59,.76,.094,170);r(0,117,.28,.098,47);n(0,.68,.038,.21,.035)}],
    spur: [.21,(r,n)=>{n(0,.57,.041,1,.51);r(.017,2740,.092,.03);r(.037,3280,.072,.024)}]
  };
  const cue = name => cache.get(name) || sample(name,...samples[name]);

  function voice(buffer, gain, at, dest, speed=1) {
    if (voices.size>=48) return;
    const src=ac.createBufferSource(), g=ac.createGain();
    src.buffer=buffer; src.playbackRate.value=speed;
    g.gain.value=gain;
    src.connect(g);g.connect(dest);
    voices.add(src);
    src.onended=()=>{voices.delete(src);src.disconnect();g.disconnect()};
    src.start(at);
  }
  function pluck(key,v,t,dest=score) {
    const f=note(key), tuned=rate/(Math.round(rate/f-.5)+.5);
    voice(guitar(key),v,t,dest,f/tuned);
  }
  function bus(dest,vol) {
    const g=ac.createGain();g.gain.value=vol;g.connect(dest);return g;
  }
  function ramp(g,value,d=.05) {
    g.gain.cancelScheduledValues(ac.currentTime);
    g.gain.setTargetAtTime(value,ac.currentTime,d);
  }
  function mix() {
    if(!ready)return;
    const silent=muted||document.hidden;
    const paused=scene==='pause'||scene==='end';
    ramp(main,silent?0:.83,.009);
    ramp(score,paused?.014:scene==='menu'?.158:.110,.12);
    ramp(ambience,paused?.014:.054,.18);
  }
  function unlock(){
    if(!ac) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try {ac=new Context({latencyHint:'interactive'})}catch(_){return}
    }
    if(ac.state!=='running')ac.resume().catch(()=>{});
    if(ready)return;
    const limiter=ac.createDynamicsCompressor();
    limiter.threshold.value=-13;limiter.knee.value=8;limiter.ratio.value=10;
    limiter.attack.value=.003;limiter.release.value=.175;
    limiter.connect(ac.destination);
    main=bus(limiter,0);score=bus(main,.15);fx=bus(main,.64);ambience=bus(main,.07);
    // Single tape delay, progressively darker echoes for a sense of distance.
    echo=ac.createDelay();echo.delayTime.value=.287;
    const lp=ac.createBiquadFilter();lp.frequency.value=2040;
    echo.connect(lp);lp.connect(bus(echo,.27));lp.connect(main);
    score.connect(bus(echo,.42)); fx.connect(bus(echo,.097));
    const verb=ac.createConvolver(), impulse=ac.createBuffer(2,Math.round(ac.sampleRate*1.14),ac.sampleRate);
    for(let ch=0;ch<2;ch++){
      const a=impulse.getChannelData(ch);
      for(let i=0;i<a.length;i++)a[i]=white()*((1-i/a.length)**3);
    }
    verb.buffer=impulse;verb.connect(main);
    score.connect(bus(verb,.31));fx.connect(bus(verb,.12));
    const wind=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate), a=wind.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=white();
    air=ac.createBufferSource();air.buffer=wind;air.loop=true;
    const band=ac.createBiquadFilter();band.type='bandpass';band.Q.value=2;band.frequency.value=410;
    const gust=ac.createOscillator(), gustGain=ac.createGain();
    gust.frequency.value=.063;gustGain.gain.value=205;gust.connect(gustGain);gustGain.connect(band.frequency);
    const wail=ac.createBiquadFilter();wail.type='bandpass';wail.frequency.value=296;wail.Q.value=41;
    air.connect(band);air.connect(wail);wail.connect(bus(ambience,3));band.connect(ambience);
    gust.start();air.start();
    ready=true;next=ac.currentTime+.08;mix();
    setInterval(schedule,70);
    // Spread synthesis across frames so a new cue rarely stalls a fight.
    const keys = [...new Set([...lead.flat(),...roots.flatMap(k=>[k,k+7,k+12]),...Object.values(cues).flat()])];
    const work = [bell,()=>guitar(38),()=>guitar(62),...Object.keys(samples).map(name=>()=>cue(name)),whistle,...keys.map(k=>()=>guitar(k))];
    function warm(){
      work.shift()();
      if(work.length) {
        if(window.requestIdleCallback) window.requestIdleCallback(warm,{timeout:120});
        else setTimeout(warm,43);
      }
    }
    setTimeout(warm,15);
  }

  // Eight bars, D minor with a raised seventh on the turnaround.
  const roots=[38,38,34,33,38,36,31,33];
  const lead=[[62,69,74,72],[65,64,62],[62,65,70,69],[64,61,57],[62,65,69,77],[76,72,67],[70,69,65,62],[64,61,57,61]];
  function schedule(){
    if(!ready||muted||document.hidden||scene==='pause'||scene==='end'||ac.state!=='running')return;
    const now=ac.currentTime, boss=scene==='boss', menu=scene==='menu';
    if(next<now-.04)next=now+.018;
    while(next<=now+.16) {
      const beat=step%8, bar=(step>>3)%8, root=roots[bar];
      const t=next, k=lead[bar][[0,2,3,5].indexOf(beat)];
      if(!beat || beat===4)pluck(root+(beat===4?7:0),.83,t);
      if(beat===6 && (bar%2 || boss))pluck(root+12,.42,t);
      if(k && ((step>>6)%2===0||bar%2===1||beat===0))pluck(k,beat===0?.87:.64,t+.028);
      if(beat===0 && (bar===0||bar===4))voice(bell(),bar===0?.57:.36,t,score,bar===0?.5:.75);
      if(!beat && bar%2===1)voice(whistle(),.27,t,score,note(lead[bar][0]+12)/587.33);
      if(!menu){
        if(beat===0||beat===4||(boss&&beat===3))voice(cue('kick'),.84,t,score);
        if(beat===2||beat===6||boss&&beat%2)voice(cue('spur'),beat%2?.32:.65,t,score);
        if(boss&&beat%2===1)pluck(root+12,.51,t+.04);
      }
      next+=30/(menu?84:boss?126:102);step++;
    }
  }
  const effects = { // Min interval, volume, pitch variation
    gun:[.054,.6,.075],shotgun:[.105,.61,.061],melee:[.076,.64,.135],
    reload:[.29,.51,.024],hit:[.052,.35,.16],kill:[.086,.32,.19],hurt:[.238,.66,.036],
    dash:[.12,.53,.058],swap:[.125,.54,.127],skill:[.305,.63,.02],xp:[.1,.143,0],
    click:[.078,.48,.076],hover:[.122,.21,.04],lightning:[.177,.39,.2],boom:[.177,.56,.075]
  };
  const cues={
    chest:[62,65,69,74],level:[69,74,77,81],boss:[38,45,49],death:[57,53,52,50],win:[50,57,62,65,69,74,81]
  };
  let gem=0;
  function play(name) {
    if(!ready||muted||document.hidden)return;
    const t=ac.currentTime;
    if(name==='knell'){voice(bell(),.41,t,fx,.69);return}
    const e=effects[name], phrase=cues[name];
    if(!e&&!phrase||t-last[name]<(e?e[0]:.38))return;
    last[name]=t;
    if(e){
      const pitch=name==='xp'?2**([0,3,7,10,7,3][gem++%6]/12):1+white()*e[2];
      voice(cue(name),e[1],t,fx,pitch);
    } else {
      const slow=name==='boss'||name==='death';
      if(slow||name==='win')voice(bell(),.38,t,fx,slow?.32:1);
      if(name==='boss')voice(cue('boom'),.48,t,fx,.72);
      phrase.forEach((k,i)=>pluck(k,.247,t+i*(slow?.215:name==='win'?.11:.069),fx));
    }
  }
  function mode(value) {
    if(scene===value)return;
    if(value==='menu'||value==='battle'&&scene==='menu')step=0;
    scene=value;
    if(ready){mix();schedule()}
  }
  function mute(value){ muted=!!value;mix(); }
  document.addEventListener('visibilitychange',mix);
  window.sound={unlock,mute,mode,play};
})();
