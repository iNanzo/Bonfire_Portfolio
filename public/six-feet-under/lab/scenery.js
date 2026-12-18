/* Last Rest. 45° around Z, elevation atan(1 / √2). All planes and even
   the reflected court come from the same Blender meshes through Aseprite.
   Red and green carry view-space normals. Blue is height + 5 on the court. */
window.Scenery=(()=>{
'use strict'
const lamps=/*EMITTERS*/[[-30.1,127.8,28],[173.9,127.8,28],[154.1,140.9,23],[377.9,127.8,28],[581.9,127.8,28],[562.1,140.9,23],[785.9,127.8,28],[766.1,140.9,23],[989.9,127.8,28],[970.1,140.9,23],[209.8,88.1,34.2],[265.5,120.3,34.2],[238.3,113.5,55.800000000000004],[209.4,115.6,23],[257.4,143.4,23],[-92.5,104.3,34.2],[-36.8,72.1,34.2],[954.5,98.3,34.2],[1010.2,66.1,34.2],[981.7,91.5,55.800000000000004],[962.6,121.4,23],[393.6,112.7,28],[402.8,136.6,23],[417.0,128.4,23],[505.3,48.2,28],[476.4,94.1,23],[590.4,52.9,30],[679.5,104.3,30],[676.0,144.0,23],[461.0,140.0,23],[448.0,141.0,23],[812.7,36.5,59.4],[884.8,-5.1,59.4],[848.8,15.7,59.4],[812.0,104.0,33],[848.8,82.8,33],[45.5,100.3,30],[134.6,48.9,30],[-2.8,477.0,23],[453.2,475.7,23],[681.2,485.0,23],[929.0,472.0,23],[-1.5,229.2,23],[-1.5,357.2,23],[942.5,229.2,23],[942.5,357.2,23],[-84.0,-39.7,34.2],[-76.4,-16.4,23],[28.9,-52.1,28],[264.8,-15.9,34.2],[306.0,-39.7,34.2],[284.7,-18.5,55.800000000000004],[418.9,-52.1,28],[654.8,-15.9,34.2],[696.0,-39.7,34.2],[674.7,-18.5,55.800000000000004],[655.6,11.4,23],[703.6,-16.4,23],[1044.8,-15.9,34.2],[1086.0,-39.7,34.2],[1064.7,-18.5,55.800000000000004],[1045.6,11.4,23],[1093.6,-16.4,23],[-176.8,223.4,61.2],[-104.7,265.1,61.2],[-176.8,168.9,59.4],[-104.7,210.5,59.4],[-140.8,189.7,59.4],[-104.0,278.0,33],[-181.8,233.1,33],[-140.8,256.8,33],[-113.2,358.1,28],[-63.7,386.7,28],[-162.7,460.5,28],[-113.2,489.1,28],[-63.7,517.7,28],[1029.2,119.8,28],[1078.7,91.2,28],[1128.2,62.6,28],[1064.5,243.3,30],[1153.6,191.9,30],[1068.8,384.1,34.2],[1124.0,352.3,34.2],[1095.7,377.5,55.800000000000004],[1076.6,407.4,23],[1124.6,379.6,23],[1029.2,512.8,28],[1078.7,484.2,28],[1128.2,455.6,28],[-134.7,534.2,28],[-13.2,496.8,28],[125.3,538.6,28],[246.8,482.8,28],[372.5,529.0,30],[461.6,477.5,30],[506.8,492.9,28],[645.3,521.4,28],[766.8,510.3,28],[905.3,527.4,28]]
const W=1360,H=640
const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const read=name=>new Promise((resolve,reject)=>{
 const img=new Image(); img.onload=()=>resolve(img); img.onerror=()=>reject(Error('Missing '+name)); img.src='art/scenery'+name+(name.startsWith('Court')?'.webp':'.png')
})
let court,crystals,halo,lamplight,renderer
const buff=(im)=>{
 const c=canvas(im.width,im.height).getContext('2d',{willReadFrequently:true})
 c.drawImage(im,0,0)
 return c.getImageData(0,0,im.width,im.height)
}
const glow=()=>{
 let c=canvas(128,128),ctx=c.getContext('2d')
 const g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'rgba(255,164,42,.6)');g.addColorStop(.24,'rgba(255,109,18,.28)');g.addColorStop(.68,'rgba(255,71,3,.055)');g.addColorStop(1,'rgba(240,28,0,0)')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return c
}
function renderGL(base,normals,glass){
 const v=canvas(base.width,base.height)
 const gl=v.getContext('webgl2',{alpha:false,depth:false,antialias:false,preserveDrawingBuffer:true})
 if(!gl)return null
 const p=gl.createProgram()
 function stage(type,s){
  let h=gl.createShader(type);gl.shaderSource(h,s);gl.compileShader(h)
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h))
  gl.attachShader(p,h)
 }
 stage(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){
  vec2 u=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position=vec4(2.*u-1.,0.,1.);
  uv=vec2(u.x,1.-u.y);
 }`)
 stage(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;
 out vec4 frag;
 uniform sampler2D base, geom, glass, lights;
 vec2 inv=vec2(1./1360.,1./640.);
 float noise(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.093,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float ripple(vec2 v){
  vec2 f=fract(v);f=f*f*(3.-2.*f);v=floor(v);
  return mix(mix(noise(v),noise(v+vec2(1,0)),f.x),mix(noise(v+vec2(0,1)),noise(v+1.),f.x),f.y);
 }
 float alt(vec2 d){return texture(geom,uv+d*inv).b*255.-5.;}
 float ledge(vec2 d,float z){return clamp((alt(d)-z)/(1.+length(d)*.8),0.,1.);}
 void main(){
  vec2 q=uv/inv-vec2(200.,50.);
  vec3 a=texture(base,uv).rgb;
  vec3 geom0=texture(geom,uv).rgb;
  vec2 xy=geom0.xy*2.-1.;
  vec3 n=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
  float h=255.*geom0.z-5.;
  float grain=noise(floor(uv/inv*2.));
  float l=max(dot(n,normalize(vec3(-.8,.91,.37))),0.);
  float occ=0.;
  for(int i=0;i<4;i++){
    float s=float(i)*1.570796+.34;
    vec2 d=vec2(cos(s),sin(s));
    occ+=ledge(d*2.,h)*.55+ledge(d*10.,h)*.45;
  }
  float shadow=max(ledge(vec2(-5.,-6.),h),max(ledge(vec2(-13.,-15.),h),ledge(vec2(-26.,-25.),h)));
  float ao=clamp(1.-.16*occ-.23*shadow,.21,1.);
  vec2 vignette=(q-vec2(480,270))/vec2(560.,320.);
  float fog=1.-smoothstep(-22.,135.,q.y);
  float edge=1.-.62*smoothstep(.52,1.5,length(vignette));
  float warmth=texture(lights,uv).r;
  vec3 light=vec3(.27,.33,.46)+vec3(.74,.79,.96)*l;
  vec3 cold=a*light*ao*edge;
  vec3 lit=cold+(a+.12)*vec3(1.,.4,.08)*warmth*1.65*ao;
  float emit=step(.96,a.r);
  lit=mix(lit,a*1.25,emit);
  if(h<=2.){
   vec2 u=q*vec2(.07,.135);
   float drops=ripple(u*vec2(4.,9.));
   float rough=.52*ripple(u*.43)+.21*ripple(u*1.3)+.17*drops+.1*grain;
   float wet=smoothstep(.48,.6,rough);
   float streak=grain*.57+drops*.43-.5;
   vec2 distort=vec2(streak*6.,streak*2.2);
   vec4 mirror=texture(glass,uv+inv*distort);
   float glint=pow(max(0.,1.-abs(q.x-428.+(rough-.5)*166.)/230.),2.);
   vec3 water=mix(vec3(.109,.23,.36)+vec3(.24,.3,.33)*glint,
                   mirror.rgb*(.5+step(.91,mirror.r)*1.06),mirror.a);
   lit=mix(lit,water*ao*edge,(.18+wet*.52)*(.48+.52*grain));
   lit+=vec3(.15,.24,.30)*pow(max(0.,rough-.56)*2.,3.)*ao*edge;
   float pits=step(.91,drops)*step(.68,grain);
   lit*=.885+.15*grain+.04*drops-.21*pits;
   lit+=vec3(.048,.089,.111)*wet*grain*(.35+.65*glint)*ao*edge;
  }else{
   float rim=clamp((h-alt(vec2(-.7,-.7)))*.16,0.,1.);
   lit+=vec3(.12,.20,.27)*rim*l*edge;
  }
  lit=mix(lit,vec3(.091,.18,.26),fog*.41);
  lit*=1.-.56*smoothstep(369.,488.,q.y);
  frag=vec4(lit,1.);
 }`)
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p)
 const lights=canvas(W,H),c=lights.getContext('2d')
 c.fillStyle='black';c.fillRect(0,0,W,H);c.globalCompositeOperation='lighter'
 for(const [x,y,r] of lamps)c.drawImage(halo,x+200-2*r,y+50-2*r,4*r,4*r)
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
 ;[base,normals,glass,lights].forEach((im,i)=>{
  const slot=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,slot)
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
  gl.uniform1i(gl.getUniformLocation(p,['base','geom','glass','lights'][i]),i)
 })
 gl.drawArrays(gl.TRIANGLES,0,3)
 const result=canvas(v.width,v.height)
 result.getContext('2d').drawImage(v,0,0)
 if(gl.isContextLost()||gl.getError())return null
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 renderer='WebGL2'
 return result
}
function renderCPU(base,geom,glass){
 const a=buff(base),n=buff(geom).data,m=buff(glass).data
 const c=canvas(base.width,base.height),d=a.data,w=c.width
 let seed=42
 for(let i=0;i<d.length;i+=4){
  const nx=n[i]/127.5-1,ny=n[i+1]/127.5-1,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny))
  const x=(i>>2)%w,y=(i>>2)/w
  const lum=Math.max(0,-.68*nx+.72*ny+.28*nz)
  const fade=1-.67*Math.min(1,Math.max(0,Math.hypot((x-1360)/995,(y-640)/510)-.61))
  const shade=(n[i-8*w-8+2]-n[i+2]>5?.69:1)*fade
  if(d[i]>245)continue
  d[i]*=(.27+lum*.74)*shade;d[i+1]*=(.33+lum*.79)*shade;d[i+2]*=(.46+lum*.96)*shade
  if(n[i+2]<=7){
   seed=Math.imul(1664525,seed)+1013904223>>>0
   const j=i+4*((seed>>>28)-8)
   const wet=.18+(seed&255)*.0013
   const k=wet*(m[j]>235?1.42:.63)*shade
   d[i]=d[i]*(1-wet)+(m[j+3]?m[j]:42)*k
   d[i+1]=d[i+1]*(1-wet)+(m[j+3]?m[j+1]:84)*k
   d[i+2]=d[i+2]*(1-wet)+(m[j+3]?m[j+2]:132)*k
  }
 }
 c.getContext('2d').putImageData(a,0,0)
 renderer='Canvas'
 return c
}
function shard(base,norm,carrion){
 const col=buff(base),n=buff(norm).data,d=col.data
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue
  const light=Math.max(.34,((n[i]-127)*-.73+(n[i+1]-127)*.26+(n[i+2]-127)*.53)/115+.54)
  if(carrion){d[i]=149*light;d[i+1]=248*light;d[i+2]=69*light}
  else{d[i]*=light;d[i+1]*=light;d[i+2]*=light}
 }
 const c=canvas(base.width,base.height)
 c.getContext('2d').putImageData(col,0,0)
 return c
}
const ready=Promise.all(['Court','CourtNormals','CourtGlass','Shard','ShardNormals'].map(read)).then(([b,n,m,s,sn])=>{
 halo=glow()
 lamplight=canvas(W,H)
 const lum=lamplight.getContext('2d')
 lum.globalCompositeOperation='lighter'
 for(const [x,y,r] of lamps)lum.drawImage(halo,x+200-r,y+50-r,2*r,2*r)
 try{court=renderGL(b,n,m)}catch(e){console.warn('Using CPU light pass',e)}
 if(!court)court=renderCPU(b,n,m)
 crystals=[shard(s,sn,false),shard(s,sn,true)]
})
function draw(c,time,motion,bloom){
 if(!court)return
 c.save();c.imageSmoothingEnabled=true
 c.drawImage(court,-200,-50,W,H)
 if(bloom){
  c.globalCompositeOperation='lighter'
  c.globalAlpha=motion?.54+.062*Math.sin(time*10)*Math.sin(time*3.1):.55
  c.drawImage(lamplight,-200,-50,W,H)
 }
 c.restore()
}
function drop(c,x,y,r,kind){
 if(!crystals)return
 const size=r*4.5
 c.drawImage(crystals[+(kind==='carrion')],x-size*.5,y-size*.5,size,size)
}
return {ready,draw,drop,get renderer(){return renderer}}
})()
