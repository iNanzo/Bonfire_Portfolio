// Six Feet Under — all paint, no game state mutations.
(() => {
  "use strict";
  const TAU = 2*Math.PI, X = 960, Y = 540;
  const clamp = t => Math.max(0, Math.min(1,t));
  const ir = Math.round, rads = ['#ffcb60','#a4ee51','#73d7ff','#cfbaff','#ff4662','#7cfbff','#ffe59e'];
  const tint = ['#22cbbb','#f2974d','#da44f7','#ff2b33','#ff8337','#55cfff','#ffc862','#74ffdb'];
  // Visual randomness must never influence a combat roll.
  let seed = 18414;
  const rnd = () => ((seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const read = url => new Promise((ok,no)=>{
    let im = new Image();
    im.onload=()=>ok(im);
    im.onerror=()=>no(new Error('Could not load '+url));
    im.src=url;
  });
  function surface(w,h) {
    const can=document.createElement('canvas');
    can.width=w;can.height=h;
    return can.getContext('2d');
  }
  // Recolor poncho only on hunters. The risen use a spectral ramp on the whole sprite.
  function dye(img,k) {
    if(!k)return img;
    const c=surface(img.width,img.height);
    c.drawImage(img,0,0);
    if(k===7){
      c.globalCompositeOperation='source-in';c.fillStyle='#fffae3';
      c.fillRect(0,0,img.width,img.height);return c.canvas;
    }
    const ramps=[null,[241,232,189],[148,95,230],[255,58,132],[56,255,226],[240,161,59],[146,222,255]];
    const data=c.getImageData(0,0,img.width,img.height), f=data.data, ramp=ramps[k];
    for(let i=0;i<f.length;i+=4) {
      const r=f[i],g=f[i+1],b=f[i+2];if(!f[i+3])continue;
      if(k<4) {
        if(r<53 || g>r*.59 || b>r*.6)continue;
        for(let a=0;a<3;a++)f[i+a]=ramp[a]*r/220;
      } else {
        const l=(r*.4+g*.5+b*.1)/255;
        const light=k===5?l:l*.88+.18;
        for(let a=0;a<3;a++)f[i+a]=ramp[a]*light+Math.max(0,l-.61)*260;
      }
    }
    c.putImageData(data,0,0);return c.canvas;
  }
  let skins=[],arena,foes,white;
  const ready=Promise.all(['hero.png','foes.png','arena.webp'].map(s=>read('art/'+s))).then(([sheet,atlas,bg])=>{
    foes=atlas;white=dye(foes,7);
    const a=surface(X,Y);a.imageSmoothingEnabled=true;a.drawImage(bg,0,0,X,Y);
    arena=a.canvas;skins=Array.from({length:8},(_,i)=>dye(sheet,i));
  });
  const glows=new Map();
  function glow(c,x,y,r,col,opacity) {
    if(r<1||!col)return;
    if(!glows.has(col)){
      if(glows.size>64)glows.clear();
      const a=surface(96,96),gr=a.createRadialGradient(48,48,0,48,48,48);
      gr.addColorStop(0,'#fff');gr.addColorStop(.35,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)');
      a.fillStyle=gr;a.fillRect(0,0,96,96);a.globalCompositeOperation='source-in';a.fillStyle=col;a.fillRect(0,0,96,96);glows.set(col,a.canvas);
    }
    let old=c.globalAlpha;c.globalAlpha*=opacity;
    c.drawImage(glows.get(col),x-r,y-r,2*r,2*r);
    c.globalAlpha=old;
  }
  function line(c,x,y,u,v,color,w=1){
    c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function oval(c,x,y,w,h,col,thick=0) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);
    if(thick){c.strokeStyle=col;c.lineWidth=thick;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  }
  function star(c,x,y,r,outer,inner){
    c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.28,y-r*.26);c.lineTo(x+r*.85,y);
    c.lineTo(x+r*.28,y+r*.26);c.lineTo(x,y+r);c.lineTo(x-r*.28,y+r*.26);
    c.lineTo(x-r*.85,y);c.lineTo(x-r*.28,y-r*.26);c.closePath();
    c.strokeStyle=outer;c.lineWidth=2.5;c.stroke();c.fillStyle=inner;c.fill();
  }
  let shake=0,hurt=0,sparks=[],fxs=[],clock=0,lastGame=null;
  function clear(){
    shake=hurt=clock=0;sparks.length=fxs.length=0;lastGame=null;
  }
  function fx(kind,x,y,o={}){
    if(kind==='arrival'){window.banner?.(o.text);return}
    if(kind==='shake'){shake=Math.max(shake,Math.min(6,o.amount||2));return}
    if(kind==='hurt'){hurt=.34;return}
    if(kind==='burst') {
      for(let i=0;i<(o.count||7)&&sparks.length<220;i++){
        let t=rnd()*TAU,v=35+rnd()*125;
        sparks.push({x,y,vx:Math.sin(t)*v,vy:Math.cos(t)*v-44,col:i%4?o.color:'#fff7cb',life:.16+rnd()*.24});
      }
      return;
    }
    if(kind==='text'&&Number(o.text)>0) {
      let tier=0;
      for(let i=fxs.length-1;i>=0;i--){
        const old=fxs[i];
        if(old.age>.4)break;
        if(old.kind!=='text'||Math.abs(old.x-x)>25||Math.abs(old.y-y)>19)continue;
        if(old.x===x&&old.y===y&&old.age<.05&&Number(old.text)>0){
          old.text=String(Number(old.text)+Number(o.text));
          if(o.crit){old.crit=true;old.color=o.color}
          return;
        }
        tier++;
      }
      if(tier>2&&!o.crit)return;
      o={...o,tier:tier%3};
    }
    const life={shot:.14,lightning:.19,ring:.4,slash:.21,text:o.crit?.76:.56,dash:.2}[kind];
    if(!life)return;
    fxs.push({...o,x,y,kind,life,age:0,drift:rnd()-.5});
    if(fxs.length>100)fxs.shift();
  }
  function showEffect(c,e,motion,g){
    const t=clamp(e.age/e.life),s=1-t,amp=motion?1:0;
    const {x2:u,y2:v,kind:k}=e,col=e.color||'#ffce62';
    let {x,y}=e;
    c.save();
    c.globalAlpha=Math.min(1,1.7*s);
    if(k==='shot'||k==='dash') {
      const bullet=k==='shot';
      // The simulation traces from the attacker's center. Offset the visual
      // start to the gun, but keep the impact on the resolved target.
      if(bullet&&Math.abs(x-g.x)<20&&Math.abs(y-g.y+17)<13&&Math.abs(u-x)>45){
        x=g.x+(u<x?-20:20);
        y=g.y-26;
      }
      const a=x+(u-x)*t*.9*amp,b=y+(v-y)*t*.9*amp;
      c.globalAlpha*=bullet?.35:.16;
      line(c,a,b,u,v,col,bullet?5:22);
      c.globalAlpha=s;line(c,a,b,u,v,col,bullet?2.3:5);
      line(c,a,b,u,v,'#fffbcf',1);
      glow(c,x,y,23*s,col,.9);
      star(c,x,y,(bullet?10:15)*s,col,'#fffacb');
    } else if(k==='lightning'){
      const n=Math.max(2,Math.floor(Math.hypot(u-x,v-y)/10));
      c.beginPath();c.moveTo(x,y);
      for(let j=1;j<n;j++){
        const a=j/n,b=(.4+.6*s)*Math.sin(j*25.36+e.drift*73+Math.floor(t*4)*amp*4);
        c.lineTo(ir(x+(u-x)*a+b*5),ir(y+(v-y)*a+b*9));
      }
      c.lineTo(u,v);
      c.strokeStyle=col;c.lineWidth=8;c.globalAlpha=s*.24;c.stroke();
      c.globalAlpha=s;c.lineWidth=3;c.stroke();
      c.lineWidth=1.4;c.strokeStyle='#fff';c.stroke();star(c,u,v,7*s,col,'#fff');
    } else if(k==='ring') {
      const r=(e.r||52)*(motion?1-s**3:1);
      oval(c,x,y,r,r,col,1+s*2);c.globalAlpha*=.22;
      oval(c,x,y,r*.94,r*.94,col,7);oval(c,x,y,r,r,col);
    } else if(k==='slash'){
      const a=e.angle||0,r=(e.r||62)*(.92+.08*t);
      c.translate(x,y);c.rotate(a+amp*(t-.5)*.9);
      c.beginPath();c.arc(0,0,r,-1.29,1.29);
      c.quadraticCurveTo(r*1.42,0,r*Math.cos(-1.29),r*Math.sin(-1.29));
      c.fillStyle=col;c.fill();
      c.beginPath();c.arc(0,0,r,-1.19,1.17);c.strokeStyle='#fff5c4';c.lineWidth=3*s;c.stroke();
      c.beginPath();c.arc(0,0,r*.78,-1.04,.48);c.strokeStyle=col;c.lineWidth=2*s;c.stroke();
    } else if(k==='text'){
      const size=(e.crit?20:14)+ir(amp*5*Math.max(0,1-t*4));
      const tx=ir(x+e.drift*(10+amp*11*t)+(e.tier===1?-22:e.tier===2?22:0));
      const ty=Math.max(42,ir(y-6-amp*(1-s*s)*29-(e.tier===1?13:0)));
      c.textAlign='center';c.lineJoin='round';c.font='bold '+size+'px Georgia,serif';
      c.strokeStyle='#100e13';c.lineWidth=3;c.strokeText(e.text,tx,ty);
      c.fillStyle=col;c.fillText(e.text,tx,ty);
    }
    c.restore();
  }
  function telegraph(c,q){
    const f=clamp(q.progress),col=q.color||'#ff4145';
    c.save();
    if(q.kind==='line'){
      c.globalAlpha=.17+.18*f;
      line(c,q.x,q.y,q.x2,q.y2,col,Math.max(7,2*(q.r||0)));
      c.globalAlpha=.95;
      c.setLineDash([5,4]);line(c,q.x,q.y,q.x2,q.y2,col,2);c.setLineDash([]);
      line(c,q.x,q.y,q.x+(q.x2-q.x)*f,q.y+(q.y2-q.y)*f,'#ffaaa3',2);
    } else{
      const r=q.r||40;
      c.globalAlpha=.13+f*.14;oval(c,q.x,q.y,r,r,col);
      c.globalAlpha=.95;c.setLineDash([6,3]);oval(c,q.x,q.y,r,r,col,2);c.setLineDash([]);
      oval(c,q.x,q.y,r*f,r*f,'#ffa69f',1.5);
    }
    for(let i=0;i<4;i++){
      const dx=i%2?0:i===0?-1:1,dy=i%2?(i===1?1:-1):0;
      line(c,q.x+dx*3,q.y+dy*3,q.x+dx*9,q.y+dy*9,'#ffaba3',2)
    }
    c.restore();
  }
  function actor(c,g,e,hero,friend,motion) {
    const x=ir(e.x), y=ir(e.y), type=e.type, face=e.face||1;
    const phase=(e.phase||e.n||0), shift=clock*7+phase;
    const col=hero?rads[g.patron]:friend?'#b1dbff':tint[type];
    const sheet=hero?skins[g.hero]:friend?skins[6]:type<2?skins[4+type]:foes;
    const stride=sheet===foes?96:72,isBoss=type>=4;
    const px=hero?68:friend?42:[53,55,44,47,73,79,84,91][type];
    const melee=hero&&g.weapons[g.slot]>=6;
    const walk=e.moving&&motion?1+Math.floor(clock*11+phase)%4:0;
    const frame=sheet===foes?type-2:melee&&sheet.width>=936?
      (e.fireTime>0?(e.fireTime>.11?6:12):7+walk):e.fireTime>0?(melee?6:5):walk;
    const blink=e.hit>0||hero&&g.iFrames>0;
    const hover=type===0||type===2||friend;
    const lift=!motion?0:hover?4+Math.sin(shift*.8)*3:sheet===foes&&e.moving?Math.abs(Math.sin(shift))*3:0;
    c.save();
    oval(c,x,y,px*.31,px*.102,'#070509a8');
    glow(c,x,y-px*.41,px*.86,col,hero||isBoss?.36:hover?.32:.29);
    if(e.burn>0||e.poison>0){
      const vapor=e.burn>0?'#ff8128':'#b9ff32';
      glow(c,x,y-px*.22,px*.47,vapor,.5);
      c.fillStyle=vapor;
      for(let i=0;i<5;i++){
        const f=(clock*1.5+i*.21)%1;
        c.fillRect(ir(x+Math.sin(i*4+clock*2)*px*.3),ir(y-f*px*.7),2,3);
      }
    }
    if(hero||friend||isBoss){
      oval(c,x,y,px*.39,px*.15,friend?'#77e0ff':col,hero?2:1.3);
      if(hero){
        oval(c,x,y,px*.34,px*.116,'#fff4cf',1);
        for(const side of [-1,1]) star(c,x+side*26,y,4,col,'#fff');
      }
    }
    c.translate(x,y-ir(lift));c.scale(face,1);
    if(e.spawn>0)c.globalAlpha=1-.77*clamp(e.spawn/(isBoss?.65:.33));
    if(hero&&g.dashing>0)c.globalAlpha=.73;
    if(friend)c.globalAlpha=.79;
    if(hover&&!friend)c.globalAlpha*=.93;
    if(motion&&e.fireTime>0&&frame===5)c.translate(-ir(4*e.fireTime/.17),0);
    const sx=frame*stride,left=-ir(px*.5),top=-ir(sheet===foes?px:px*.934);
    if(hero&&g.dashing>0&&motion){
      c.save();c.globalAlpha=.22;
      for(let i=1;i<4;i++)c.drawImage(skins[7],sx,0,stride,stride,left-i*12,top,px,px);
      c.restore();
    }
    c.drawImage(sheet,sx,0,stride,stride,left,top,px,px);
    if(blink) {
      c.globalAlpha=motion?(hero?.21+.19*Math.cos(clock*36):.65):.3;
      c.drawImage(sheet===foes?white:skins[7],sx,0,stride,stride,left,top,px,px);
    }
    c.restore();
    if(hero){
      const py=y-60;
      c.beginPath();c.moveTo(x-6,py-5);c.lineTo(x,py+1);c.lineTo(x+6,py-5);c.closePath();
      c.fillStyle='#fff6da';c.strokeStyle='#18131d';c.lineWidth=2;c.stroke();c.fill();
      if(g.runLeft>0||g.swapLeft>0||g.iFrames>0)star(c,x-16,y-28,5,col,'#fff5d5');
    } else if(!friend){
      const barY=y-ir(lift+px*(sheet===foes?1:.8)+6), width=isBoss?48:24;
      if(e.hp<e.maxhp||isBoss){
        c.fillStyle='#100e13';c.fillRect(x-width/2-1,barY-1,width+2,isBoss?6:5);
        c.fillStyle=isBoss?'#ffb840':'#ff6355';c.fillRect(x-width/2,barY,Math.ceil(width*clamp(e.hp/e.maxhp)),isBoss?4:3);
      }
      if(e.burn>0)star(c,x-width/2-3,barY+2,4,'#ff5920','#fff06c');
      if(e.poison>0)star(c,x+width/2+3,barY+2,4,'#547720','#ccff33');
    }
  }
  const dust=Array.from({length:46},()=>[rnd()*X,rnd()*Y,rnd()*6]);
  const edge=surface(X,Y);
  const blood=edge.createRadialGradient(480,270,175,480,270,510);
  blood.addColorStop(0,'rgba(166,0,0,0)');blood.addColorStop(1,'rgba(231,15,21,.84)');
  edge.fillStyle=blood;edge.fillRect(0,0,X,Y);
  function draw(c,g,dt,motion=true) {
    if(!arena)return;
    if(lastGame!==g){clear();lastGame=g}
    dt=Math.min(.075,Math.max(0,dt||0));
    if(motion)clock+=dt;
    c.save();c.imageSmoothingEnabled=false;
    if(motion&&shake>.3&&dt){
      c.fillStyle='#0f0b0e';c.fillRect(0,0,X,Y);
      c.translate(ir(shake*(rnd()-.5)*1.6),ir(shake*(rnd()-.5)*1.6));
    }
    c.drawImage(arena,0,0);
    if(!g){c.restore();return}
    for(const [a,b,d] of dust){
      const x=(a+clock*7)%X,y=(b+Y-clock*(4+d)%Y+Math.sin(clock+d)*4+Y)%Y;
      c.fillStyle=d>3?'#ffd680':'#70ffc4';c.globalAlpha=.4+.35*Math.sin(clock*1.8+d*4);
      c.fillRect(ir(x),ir(y),1+(d>4),2);
    }
    c.globalAlpha=1;
    for(const d of g.drops) {
      const x=ir(d.x),y=ir(d.y-6+Math.sin(clock*4+d.x)*2),r=d.value>1?8:5.8;
      glow(c,x,y,r*3,'#ffba10',.56);
      star(c,x,y,r,'#ff9c10','#fffeca');
    }
    for(const q of g.tells)telegraph(c,q);
    const living=[...g.enemies,...g.allies].sort((a,b)=>a.y-b.y);
    for(const p of living)actor(c,g,p,false,p.life!=null,motion);
    actor(c,g,g,true,false,motion);
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];s.life-=dt;
      if(s.life<=0){sparks.splice(i,1);continue}
      if(!motion)continue;
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=dt*320;
      c.globalAlpha=clamp(s.life*8);
      line(c,s.x,s.y,s.x-s.vx*.035,s.y-s.vy*.035,s.col||'#ffca73',1.5);
      c.fillStyle='#fff5c8';c.fillRect(ir(s.x)-1,ir(s.y)-1,2,2);
    }
    c.globalAlpha=1;
    for(const e of fxs)if(e.kind!=='text')showEffect(c,e,motion,g);
    for(const e of fxs)if(e.kind==='text')showEffect(c,e,motion,g);
    for(let i=fxs.length-1;i>=0;i--){
      const e=fxs[i];e.age+=dt;if(e.age>=e.life)fxs.splice(i,1);
    }
    for(const b of g.bullets) {
      const col=b.color||'#ff463a',r=b.r||4;
      if(motion)line(c,b.x,b.y,b.x-b.vx*.065,b.y-b.vy*.065,col,r*.8);
      glow(c,b.x,b.y,r*3,col,.8);
      oval(c,b.x,b.y,r+1.3,r+1.3,'#2b0712');oval(c,b.x,b.y,r,r,col);oval(c,b.x,b.y,r*.59,r*.59,'#fffdeb');
    }
    c.restore();
    if(hurt>0||g.hp<.26*g.maxhp){
      c.save();c.globalAlpha=Math.max(hurt*(motion?1.8:1),g.hp<g.maxhp*.26?.21+Math.sin(clock*4)*.06:0);
      c.drawImage(edge.canvas,0,0);c.restore();
    }
    shake=Math.max(0,shake-32*dt);hurt=Math.max(0,hurt-dt);
  }
  window.Render={draw,ready,skin:i=>skins[i],clear};
  window.fx=fx;
})();
