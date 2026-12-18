// Composite the live 3D court with 2D flames and pickups. Keep the original
// CPU-shaded plates available for devices without WebGL2.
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
const surface=document.getElementById('court')
let live
async function fallback(){
 live=null
 surface.hidden=true
 const [b,n,m]=await Promise.all(['Court','CourtNormals','CourtGlass'].map(read))
 court=renderCPU(b,n,m)
 lamplight=canvas(W,H)
 const lum=lamplight.getContext('2d')
 lum.globalCompositeOperation='lighter'
 for(const [x,y,r] of lamps)lum.drawImage(halo,x+200-r,y+50-r,2*r,2*r)
}
const ready=(async()=>{
 halo=glow()
 const shards=Promise.all(['Shard','ShardNormals'].map(read))
 try{live=createCourt(surface,()=>fallback().catch(console.error))}
 catch(e){console.warn('Using the painted court',e)}
 if(!live)await fallback()
 else renderer='WebGL2'
 const [s,sn]=await shards
 crystals=[shard(s,sn,false),shard(s,sn,true)]
})()
function draw(c,time,motion,bloom,raining=true,storm=0,sources=null){
 const t=motion?time:0
 c.save()
 c.resetTransform()
 c.clearRect(0,0,c.canvas.width,c.canvas.height)
 c.restore()
 c.save()
 if(live){
  live.draw(c,t,motion,raining,storm,sources)
  c.globalCompositeOperation='lighter'
  for(const [x,y,z,k] of live.candles){
   const v=270+(y-270)/Math.sqrt(3)-z*Math.sqrt(2/3)
   const flicker=1+.14*Math.sin(t*12+x)+.09*Math.sin(t*21+y)
   if(bloom){
    const r=16*Math.sqrt(k)*flicker
    c.globalAlpha=.84
    c.drawImage(halo,x-r,v-r,r*2,r*2)
   }
   c.globalAlpha=.92
   c.fillStyle='#ffcd55'
   c.beginPath();c.ellipse(x,v,1.14*k,2.45*flicker*k,.19*Math.sin(t*7+x),0,Math.PI*2);c.fill()
   if(k===1&&motion){
    const phase=(t*.84+x*.77)%1
    c.globalAlpha=(1-phase)*.8
    c.fillRect(x+3*Math.sin(t*4+x)*phase,v-4-phase*15,1,1.5)
   }
  }
 }else if(court){
  c.imageSmoothingEnabled=true;c.drawImage(court,-200,-50,W,H)
  if(bloom){
   c.globalCompositeOperation='lighter'
   c.globalAlpha=.54+.062*Math.sin(t*10)*Math.sin(t*3.1)
   c.drawImage(lamplight,-200,-50,W,H)
  }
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
