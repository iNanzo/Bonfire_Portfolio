// Silver Glass • paired, unlit Blender/Aseprite frames. Orthographic 35.264°.
// Shade each view once on load. Keep Canvas2D sprites for cheap layer sorting.
window.Actors=(()=>{
 'use strict'
 const CELL=112, D=CELL*16, P=1/Math.sqrt(3), UP=Math.sqrt(2/3), SCALE=10.5, BASE=4*UP/SCALE+.5
 const pi=Math.PI, read=url=>new Promise((ok,no)=>{
   const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('Missing '+url));im.src=url
 })
 const atlas=[],canvas=(w=D,h=D)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 const state={lighting:'loading'}
 function gpu(){
  const view=canvas(),gl=view.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
  if(!gl||gl.drawingBufferWidth<D||gl.drawingBufferHeight<D)return
  const program=gl.createProgram()
  function stage(kind,s){
   const shader=gl.createShader(kind);gl.shaderSource(shader,s);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  stage(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){uv=(pos*vec2(1.,-1.)+1.)*.5; gl_Position=vec4(pos,0.,1.);}')
  stage(gl.FRAGMENT_SHADER,`precision highp float;
   varying vec2 uv;
   uniform sampler2D src, normalMap;
   uniform float hero;
   void main(){
    vec4 a=texture2D(src,uv);
    if(a.a<.5){gl_FragColor=vec4(0.);return;}
    vec3 n=normalize(texture2D(normalMap,uv).xyz*2.-1.);
    float sky=max(0.,dot(n,vec3(.38,.82,.43)));
    float lamp=max(0.,dot(n,vec3(-.84,.46,.28)));
    float rim=pow(max(0.,1.-n.z),2.);
    float emissive=step(.93,a.r)*step(.55,a.g);
    float hot=step(.90,a.r)*step(a.b,.35);
    vec3 light=vec3(.38,.46,.58)+sky*vec3(.68,.80,.96)+lamp*vec3(.86,.53,.24);
    vec3 v=a.rgb*light+sky*sky*vec3(.13,.16,.21)+rim*vec3(.35,.61,.79)+lamp*lamp*vec3(.23,.12,.04);
    v=mix(v,a.rgb+vec3(.12,.0,.0),hot*.66);
    v=mix(v,vec3(1.,.91,.62),emissive*.78);
    float dx=1./1792.;
    float border=1.-min(min(texture2D(src,uv+vec2(dx,0.)).a,texture2D(src,uv-vec2(dx,0.)).a),texture2D(src,uv+vec2(0.,dx)).a);
    v+=border*mix(vec3(.055,.1,.14),vec3(.51,.43,.31),hero);
    gl_FragColor=vec4(v,1.);
   }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const vbo=gl.createBuffer(),attr=gl.getAttribLocation(program,'pos')
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
  gl.uniform1i(gl.getUniformLocation(program,'src'),0)
  gl.uniform1i(gl.getUniformLocation(program,'normalMap'),1)
  return {
   paint(a,b,i,dest){
    const tex=[a,b].map((im,j)=>{
     const t=gl.createTexture()
     gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,t)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
     for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
     return t
    })
    gl.uniform1f(gl.getUniformLocation(program,'hero'),i===0?1:0)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Texture allocation failed')
    dest.drawImage(view,0,0);tex.forEach(t=>gl.deleteTexture(t))
   },
   close(){gl.deleteBuffer(vbo);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
  }
 }
 function software(col,norm,k,c){
  c.drawImage(norm,0,0)
  const b=c.getImageData(0,0,D,D).data
  c.clearRect(0,0,D,D);c.drawImage(col,0,0)
  const frame=c.getImageData(0,0,D,D),a=frame.data
  for(let i=0;i<a.length;i+=4){
   if(!a[i+3])continue
   const x=b[i]/127.5-1,y=b[i+1]/127.5-1,z=b[i+2]/127.5-1
   const sky=Math.max(0,x*.38+y*.82+z*.43),lamp=Math.max(0,-x*.84+y*.46+z*.28),rim=(1-z)**2
   const border=!(a[i-1]&&a[i+7]&&a[i+3-D*4])?(k===0?1:.23):0
   if(a[i]>235&&(a[i+1]>140||a[i+2]<90))continue
   a[i]=a[i]*(.38+.68*sky+.86*lamp)+sky*sky*33+rim*89+lamp*lamp*58+border*129
   a[i+1]=a[i+1]*(.46+.8*sky+.53*lamp)+sky*sky*41+rim*156+lamp*lamp*31+border*109
   a[i+2]=a[i+2]*(.58+.96*sky+.24*lamp)+sky*sky*54+rim*201+lamp*lamp*10+border*79
  }
  c.putImageData(frame,0,0)
 }
 const ready=(async()=>{
  let gpuProgram
  try{gpuProgram=gpu()}catch{}
  const reads=Array.from({length:5},(_,i)=>Promise.all(['c','n'].map(k=>read('art/'+(i===4?'portrait'+k:k+i)+'.png'))))
  try{
   for(let i=0;i<5;i++){
    const [a,b]=await reads[i],c=canvas().getContext('2d',{willReadFrequently:!gpuProgram})
    if(gpuProgram)try{gpuProgram.paint(a,b,i,c)}catch{gpuProgram.close();gpuProgram=null}
    if(!gpuProgram)software(a,b,i,c)
    atlas.push(c.canvas);reads[i]=null
   }
   state.lighting=gpuProgram?'WebGL':'Canvas'
  }finally{gpuProgram?.close()}
 })()
 const heights=[100,104,104,102,76,74,72,84,146,129,134,139]
 const dir=(angle,count)=>Math.round(angle*count/(pi*2))&(count-1)
 const scratch=canvas(176,176).getContext('2d')
 function cell(c,data,slot,x,y,w,flash){
  const sx=slot%16*CELL,sy=(slot>>4)*CELL
  if(flash){
   scratch.clearRect(0,0,CELL,CELL)
   scratch.drawImage(data,sx,sy,CELL,CELL,0,0,CELL,CELL)
   scratch.globalCompositeOperation='source-atop'
   scratch.fillStyle=flash;scratch.fillRect(0,0,CELL,CELL)
   scratch.globalCompositeOperation='source-over'
   c.drawImage(scratch.canvas,0,0,CELL,CELL,x,y,w,w)
  }else c.drawImage(data,sx,sy,CELL,CELL,x,y,w,w)
 }
 function muzzle(p,a){
  const b=dir(a,16)*pi/8,w=heights[p.hero||0],l=([3.92,4,4.31,3.47,4.11,2.42][p.weapons?.[p.slot]]||3.92)*w/SCALE
  return {x:p.x+l*Math.cos(b),y:p.y-5.87*UP*w/SCALE+l*Math.sin(b)*P}
 }
 function draw(c,g,p,hero,friend,t,motion=true){
  if(atlas.length<4)return
  const echo=p===g.echo, gunner=hero||echo,k=gunner?g.hero:(friend?5:4+p.type)
  const hdg=(p.moving?p.heading:p.aim)??p.heading??(p.face<0?pi:0),a=p.aim??hdg
  // Backpedal instead of reaching a firing arm through the body.
  const reverse=gunner&&p.moving&&Math.cos(a-hdg)<-.65&&(p.aiming||p.fireTime||g.lockTarget)
  const angle=dir(hdg+(reverse?pi:0),8),clock=t+(p.phase||0)
  const stride=p.moving&&motion?(2+(Math.floor(clock*(p.type===3?17:13))*(reverse?5:1))%6):motion?(Math.floor(clock*2.2)%2):0
  const w=heights[k],slot=(k%4)*64+angle*8+stride
  const shade=friend?'rgba(137,241,255,.72)':p.hit>0?(p.hit>.05?'rgba(255,240,223,.64)':'rgba(255,221,194,.31)'):null
  c.save()
  c.translate(p.x,p.y)
  if(p.spawn>0){const f=Math.min(1,p.spawn/(k>=8?.65:.33));c.globalAlpha*=1-f*.78;if(motion)c.scale(1,1-f*.81)}
  if(motion&&p.dashing>0)c.transform(1,0,-p.dashX*.18,.86,0,0)
  if(motion&&k===6)c.translate(0,Math.cos(clock*4)*3)
  const wp=g.weapons?.[g.slot]||0,melee=wp>=6
  const attack=motion&&p.fireTime>0?Math.min(1,p.fireTime/(melee?.18:.12)):0
  const aim=a+(melee&&attack?((1-attack)*2.8-1.4):0)
  const arm=()=>{
   const recoil=melee?0:attack**2*4
   cell(c,atlas[3],wp*16+dir(aim,16),-w/2-Math.cos(a)*recoil,-w*(.5+5.64*UP/SCALE)-Math.sin(a)*recoil*P-1.1*recoil,w,shade)
  }
  const back=Math.sin(aim)<-.27
  if(gunner&&back)arm()
  cell(c,atlas[k>>2],slot,-w/2,-w*BASE,w,shade)
  if(gunner&&!back)arm()
  c.restore()
 }
 function portrait(el,hero,t=0){
  if(!atlas[4]||!el)return
  const c=el.getContext('2d'),f=Math.floor(t/.155)%4
  const size=Math.min(el.width,el.height*(hero===2?1.07:1.13))
  c.clearRect(0,0,el.width,el.height)
  c.save()
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  c.translate(el.width*(hero===2?.45:.5),el.height*(hero===2?.53:.503))
  c.scale(size/448,size/448)
  const shadow=c.createRadialGradient(0,0,4,0,0,182)
  shadow.addColorStop(0,'rgba(0,0,0,.72)');shadow.addColorStop(1,'rgba(0,0,0,0)')
  c.save();c.translate(0,157);c.scale(1,.17);c.fillStyle=shadow;c.fillRect(-182,-182,364,364);c.restore()
  c.drawImage(atlas[4],448*f,448*hero,448,448,-224,-224,448,448)
  if(hero===0){
   for(const [x,y] of [[-8,-160],[8,-175],[24,-168]]){
    const r=22+Math.sin(t*9+x)*2
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,'rgba(255,251,208,.95)')
    light.addColorStop(.25,'rgba(255,177,42,.43)')
    light.addColorStop(1,'rgba(245,63,16,0)')
    c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2)
   }
  }
  c.restore()
 }
 return {ready,draw,muzzle,portrait,state}
})()
