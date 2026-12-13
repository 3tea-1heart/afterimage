import {colorVec,phaseAt} from './kinetic.js';
import {createSurface} from './surface.js';

// Maximal contiguous runs stay on two RGBA8 textures until the last pass.
const types=['mirage','fluted','tidal','auroraInk','orbitPress','tone','film','duotone','cyanotype','splitprint','caustics'];
const vertex=`#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D src;
uniform vec4 controls;
uniform vec3 lo,hi;
uniform int mode,finalPass;
out vec4 result;
const float pi=3.14159265359;
vec3 shifted(vec2 pos,vec2 size,vec3 fallback){
  vec4 c=texelFetch(src,ivec2(clamp(floor(pos),vec2(0.),size-1.)),0);
  return c.a==0.?fallback:c.rgb;
}
void main(){
  vec2 size=vec2(textureSize(src,0)),pos=gl_FragCoord.xy;
  if(finalPass==1)pos.y=size.y-pos.y;
  vec2 uv=pos/size,delta=(pos-size*.5)/size.x;
  vec4 raw=texelFetch(src,ivec2(pos),0);
  vec3 c=raw.rgb;
  float m=controls.x,s=controls.y,d=controls.z,t=controls.w;
  float u=uv.x,v=uv.y,l=dot(c,vec3(.2126,.7152,.0722));
  if(mode==0){
    float amp=m*.013*clamp((v-.85+d)*3.,0.,1.);
    vec2 shift=vec2(sin(v*s*3.+t*2.+sin(u*12.+t))+.38*cos(v*s*7.+t*3.),.5*cos(u*s+v*9.+t));
    c=shifted(pos+amp*size.x*shift,size,c);
  }else if(mode==1){
    float r=fract(u*s-t/(2.*pi))-.5;
    vec2 q=pos+vec2(m*r*(1.+3.*r*r)/s*size.x,0.);
    vec2 spread=vec2(d*m*r*.035*size.x,0.);
    c=vec3(shifted(q+spread,size,c).r,shifted(q,size,c).g,shifted(q-spread,size,c).b);
  }else if(mode==2){
    float r=length(delta),amp=m*.024*sin(r*s*2.*pi-t)/(r+.035)/(1.+r*d*5.);
    c=shifted(pos+delta*amp*size.x,size,c);
  }else if(mode==3){
    float z=.5+.5*sin(t+u*4.-v*3.);
    c=mix(c,mix(lo,hi,z),m*max(0.,1.-abs(sin(l*s*pi-t))/(.08+d*.73)));
  }else if(mode==4){
    float angle=.45+sin(t)*d*.48;
    vec2 q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*delta*s;
    float z=clamp(.5+(length(q-round(q))-.55*sqrt(max(0.,1.-l))+.04*cos(t+u*5.))*18.,0.,1.);
    c=mix(c,mix(lo,hi,z),m);
  }else if(mode==5){
    c=((l+(c-l)*d)*m-128./255.)*s+128./255.+t*vec3(1.,.1,-1.);
  }else if(mode==6){
    vec3 printColor=c*vec3(.97,.98,.91)+vec3(20.*l-6.,4.,16.*(1.-l))/255.;
    c=mix(c,printColor,m)+s*(1.-c);
  }else if(mode<=8){
    c=mix(c,mix(lo,hi,clamp((l-.5)*s+.5,0.,1.)),m);
  }else if(mode==9){
    float z=smoothstep(0.,1.,(l-s)*1.65+.5);
    c+=m*((l-c)*d+(mix(lo,hi,z)-l)*(.54+.26*abs(2.*z-1.)));
  }else{
    vec2 p=(pos-.5)*s*pi/max(size.x,size.y);
    float wave=sin(p.x*2.+sin(p.y*2.+t)+t)+cos(p.y*1.7+sin(p.x*1.3-t)-t)+.54*sin((p.x+p.y)*3.1+cos(p.y-t));
    c+=(1.-c)*m*(.08+.92/(1.+wave*wave*(10.+d*1.5)))*lo;
  }
  result=vec4(clamp(c,0.,1.),raw.a);
}`;
let device, disabled='', preference='auto',passes=0,batches=0;
export function setBackend(value){
  const mode=['auto','cpu','webgl'].includes(value)?value:'auto';
  if(preference!==mode)disabled='';
  preference=mode;
}
export function gpuStatus(){
  return {preference,passes,batches,renderer:device?.name||'',disabled,types:[...types]};
}
function init(){
  const surface=createSurface(1,1);
  const gl=surface.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false});
  if(!gl||!gl.createShader)throw Error('WebGL 2 不可用');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const name=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.disable(gl.DITHER);
  const loc=key=>gl.getUniformLocation(program,key);
  const mode=loc('mode'),controls=loc('controls'),lo=loc('lo'),hi=loc('hi'),last=loc('finalPass');
  const fb=gl.createFramebuffer();
  const tex=[0,1].map(()=>{
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
    return texture;
  });
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  surface.addEventListener?.('webglcontextlost',ev=>{ev.preventDefault();disabled='WebGL 上下文丢失'});
  surface.addEventListener?.('webglcontextrestored',()=>{device=null;disabled=''});
  const vec=hex=>colorVec(hex).map(c=>c/255);
  function draw(canvas,chain,time,duration){
    const {width:w,height:h}=canvas;
    if(w>max||h>max)return false;
    if(surface.width!==w||surface.height!==h){
      surface.width=w;surface.height=h;gl.viewport(0,0,w,h);
      if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('纹理尺寸超限');
      for(const t of tex){
        gl.bindTexture(gl.TEXTURE_2D,t);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D,tex[0]);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    chain.forEach((e,i)=>{
      const end=i===chain.length-1;
      gl.bindFramebuffer(gl.FRAMEBUFFER,end?null:fb);
      if(!end)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex[1-i%2],0);
      gl.bindTexture(gl.TEXTURE_2D,tex[i%2]);
      const p=e.params,k=types.indexOf(e.type);
      gl.uniform1i(last,+end);gl.uniform1i(mode,k);
      gl.uniform3fv(lo,vec(k===8?'#092c67':e.color));gl.uniform3fv(hi,vec(k===8?'#eef0dc':e.color2));
      if(k===5)gl.uniform4f(controls,2**p.exposure,1+p.contrast/100,1+p.saturation/100,p.warmth*.38/255);
      else if(k===6)gl.uniform4f(controls,p.amount/100,p.fade/255,0,0);
      else if(k===7||k===8)gl.uniform4f(controls,p.amount/100,1+(p.contrast||0)/100,0,0);
      else if(k===9)gl.uniform4f(controls,p.amount/100,p.balance/100,p.silver/100,0);
      else gl.uniform4f(controls,p.amount/100,p.scale,k===10?p.focus:p.detail/100,phaseAt(p,time,duration));
      gl.drawArrays(gl.TRIANGLES,0,3);
    });
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL 渲染失败');
    const ctx=canvas.getContext('2d');
    ctx.save();
    try{ctx.globalCompositeOperation='copy';ctx.drawImage(surface,0,0)}finally{ctx.restore()}
    passes+=chain.length;batches++;
    return true;
  }
  return {draw,name};
}
function accelerate(c,chain,t,duration){
  if(disabled||preference==='cpu'||c.width*c.height<65536||typeof WebGL2RenderingContext==='undefined')return false;
  try{
    device??=init();
    if(preference==='auto'&&/swiftshader|llvmpipe|software rasterizer/i.test(device.name))return false;
    return device.draw(c,chain,t,duration);
  }catch(err){disabled=err.message||'WebGL 失败';return false}
}
export function runEffects(c,effects,t,duration,apply){
  const list=effects.filter(e=>e.enabled);
  for(let i=0;i<list.length;){
    const start=i;
    while(i<list.length&&types.includes(list[i].type))i++;
    if(i===start){apply(c,list[i++],t,duration);continue}
    const chain=list.slice(start,i);
    if(!accelerate(c,chain,t,duration))for(const e of chain)apply(c,e,t,duration);
  }
}
