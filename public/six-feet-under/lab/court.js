// Live orthographic court. One opaque WebGL2 batch sits behind the transparent
// combat canvas. The light map bakes only static occlusion and candle positions.
window.createCourt = function (canvas, onLoss) {
  'use strict'
  const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:true,stencil:false})
  if(!gl)return null
  const model=buildCemetery(), program=gl.createProgram()
  function shader(type,source){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,source);gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program,sh);gl.deleteShader(sh)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pigment;
    layout(location=3) in float material;
    uniform vec4 view;
    out vec3 pos, N, color;
    flat out int surface;
    void main(){
      pos=position; N=normal; color=pigment; surface=int(material);
      vec2 screen=vec2(pos.x,270.+.57735027*(pos.y-270.)-.81649658*pos.z);
      vec2 clip=(screen-view.xy)/view.zw*2.-1.;
      gl_Position=vec4(clip.x,-clip.y,-(.81649658*(pos.y-270.)+.57735027*pos.z)/1100.,1.);
    }
  `)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 pos,N,color;
    flat in int surface;
    uniform sampler2D patina, lightMap;
    uniform vec4 sources[4];
    uniform float time, rain, storm;
    out vec4 frag;
    const vec3 amber=vec3(1.,.385,.09);
    const vec3 sky=vec3(.42,.64,1.);
    const vec3 moon=vec3(-.498,-.61,.616);
    const vec3 eye=vec3(0.,.8165,.57735);
    float sat(float v){return clamp(v,0.,1.);}
    float sq(float x){return x*x;}
    vec3 flagstones(vec2 point,vec3 noise,vec3 local){
      // Cut diamond courses into the plane. Smooth bevels stay readable when zoomed out.
      vec2 uv=mat2(.707,.707,-.707,.707)*point/36.;
      vec2 seam=fract(uv)-.5;
      vec2 margin=(.5-abs(seam))*36.;
      float d=min(margin.x,margin.y);
      float edge=smoothstep(0.,.65,d);
      float bevel=(1.-smoothstep(.38,1.21,d))*step(0.,margin.x<margin.y?seam.x:seam.y);
      vec2 q=point-vec2(476,271);
      float tile=texture(patina,(floor(uv)+.5)/256.).b;
      float mottling=noise.r*.5+noise.g*.32+noise.b*.18;
      vec3 stone=vec3(.124,.171,.248)*(.54+.3*tile+.56*mottling);
      // Inlaid ring with brass studs and radial cuts.
      float r=length(q), band=abs(r-124.);
      float spoke=fract(atan(q.y,q.x)*5.093);
      float trim=1.-smoothstep(5.5,6.3,band);
      float engraving=abs(band-4.7);
      edge=mix(edge,smoothstep(.13,.99,engraving)*smoothstep(.01,.056,spoke),trim);
      bevel=mix(bevel,1.-smoothstep(.09,.92,abs(band-3.7)),trim);
      stone*=1.-.21*trim;
      stone+=vec3(.23,.17,.1)*(1.-smoothstep(.64,1.59,length(vec2(r-124.,(spoke-.5)*24.))));
      float rough=noise.r*.48+noise.g*.33+noise.b*.19;
      float pool=smoothstep(.51,.625,rough)*rain;
      float ripples=texture(patina,point*vec2(.013,.042)+vec2(0.,time*.053)).g;
      float gloss=(.24+.6*pool)*(.24+.88*noise.b+.44*ripples);
      float gleam=sq(sat(1.-abs(q.x+q.y*.27+(noise.g-.5)*65.)/355.));
      stone*=mix(.35,1.,edge);
      stone+=sky*(.129*bevel+gloss*(.058+.22*gleam)*edge);
      stone+=sky*storm*(.13+gloss*.42);
      stone*=1.-.72*local.g;
      float flicker=.88+.08*sin(time*8.2+pos.x*.06)+.065*sin(time*13.+pos.y*.09);
      stone+=amber*(local.r*.57+local.b*(.24+pool)*gloss*1.24)*flicker;
      return stone;
    }
    void main(){
      vec2 p=pos.xy+pos.z*vec2(.68,.77);
      vec3 noise=texture(patina,p/242.).rgb;
      vec3 local=texture(lightMap,(pos.xy+vec2(200.,210.))/vec2(1360.,1024.)).rgb;
      vec3 rgb;
      if(surface==1){
        rgb=flagstones(pos.xy,noise,local);
      }else{
        float top=max(dot(N,moon),0.);
        float edge=pow(1.-sat(dot(N,eye)),3.);
        vec3 key=vec3(.19,.22,.34)+vec3(.48,.59,.73)*top;
        rgb=color*key*(.67+.33*noise.r+.28*noise.b);
        rgb+=sky*(edge*.064+storm*(top+.26)*.53);
        rgb+=(color+.1)*amber*local.r*(1.32+.16*sin(time*9.+pos.x*.2));
        rgb*=.68+.32*smoothstep(0.,22.,pos.z);
      }
      // Hero candles, noose, muzzle and impact are in combat space. Warm
      // diffuse and a broken vertical reflection change as the actors move.
      for(int i=0;i<4;i++){
        vec4 src=sources[i];
        if(src.w==0.)continue;
        vec3 delta=src.xyz-pos;
        float radius=i<2?113.:144.;
        float d2=dot(delta.xy,delta.xy)+delta.z*delta.z*.34;
        float hot=sq(sat(1.-d2/(radius*radius)))*src.w;
        vec3 tint=i==1?vec3(1.,.215,.035):amber;
        float spec=0.;
        if(surface==1){
          float l=abs(delta.x+(noise.g-.5)*17.+(noise.b-.5)*7.);
          spec=sq(sat(1.-l/17.))*sat(1.-abs(delta.y+46.)/84.)*rain*noise.b*1.26;
        }
        rgb+=tint*hot*(spec+.46*max(0.,dot(N,normalize(delta))));
      }
      if(surface==2)rgb=vec3(1.,.912+.07*sin(time*11.+pos.y),.53);
      float edge=smoothstep(.68,1.32,length((pos.xy-vec2(480.,270.))/vec2(620.,440.)));
      rgb=mix(rgb,vec3(.036,.053,.097),edge*.86);
      frag=vec4(rgb,1.);
    }
  `)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const location=name=>gl.getUniformLocation(program,name)
  const uniforms=['view','time','rain','storm','sources[0]'].map(location)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,model.vertices,gl.STATIC_DRAW)
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12)
  }
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.clearColor(.034,.052,.097,1)
  // Periodic value noise, generated once. Broad marbling, fine pits and
  // independent grain share one uncompressed texture.
  const size=256, noise=new Uint8Array(size*size*4)
  let seed=75
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function layer(count) {
    const a=Float32Array.from({length:count*count},random)
    const sample=(x,y)=>a[(x%count)+(y%count)*count]
    const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
    return (u,v)=>{
      const x=u*count/size,y=v*count/size,i=x|0,j=y|0
      return mix(mix(sample(i,j),sample(i+1,j),x-i),mix(sample(i,j+1),sample(i+1,j+1),x-i),y-j)
    }
  }
  const [wide,small,grain]=[7,23,87].map(layer)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(x+y*size)
    noise[i]=wide(x,y)*153+small(x,y)*74+grain(x,y)*28
    noise[i+1]=small(x,y)*91+grain(x,y)*164
    noise[i+2]=random()*255;noise[i+3]=255
  }
  function texture(unit,name,wrap){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.uniform1i(location(name),unit)
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,wrap)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
  }
  texture(0,'patina',gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,noise)
  const mask=document.createElement('canvas')
  mask.width=1360;mask.height=1024
  const c=mask.getContext('2d')
  c.fillStyle='black';c.fillRect(0,0,mask.width,mask.height)
  c.translate(200,210);c.globalCompositeOperation='lighter'
  function pool(x,y,w,h,color) {
    c.save();c.translate(x,y);c.scale(w,h)
    const gradient=c.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,color);gradient.addColorStop(1,'black')
    c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(const [x,y,w,h] of model.shadows)pool(x+6,y+9,w*1.35,h*1.35,'#008900')
  for(const [x,y,z,k] of model.lights){
    pool(x,y,51*k,51*k,'#b50000')
    pool(x,y+z*.77,13*k,66*k,'#0000ff')
    pool(x,y+z*.77,30*k,91*k,'#000051')
  }
  texture(1,'lightMap',gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask)
  if(gl.isContextLost()||gl.getError())throw Error('Court initialization failed')
  canvas.addEventListener('webglcontextlost',onLoss,{once:true})
  const values=new Float32Array(16)
  return {
    candles:model.candles,
    draw(ctx,t,motion,raining,storm,sources){
      const {a,d,e,f}=ctx.getTransform()
      const w=ctx.canvas.width,h=ctx.canvas.height
      // Pixel density is independent of the HUD, the 2D cutouts and hit testing.
      const res=Math.min(1,1440/w,810/h)
      const width=Math.round(w*res),height=Math.round(h*res)
      if(width!==canvas.width||height!==canvas.height){
        canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform4f(uniforms[0],-e/a,-f/d,w/a,h/d)
      gl.uniform1f(uniforms[1],motion?t:0)
      gl.uniform1f(uniforms[2],raining?1:0)
      gl.uniform1f(uniforms[3],motion?storm:0)
      values.fill(0)
      if(sources)values.set(sources)
      gl.uniform4fv(uniforms[4],values)
      gl.drawArrays(gl.TRIANGLES,0,model.vertices.length/10)
    }
  }
}
