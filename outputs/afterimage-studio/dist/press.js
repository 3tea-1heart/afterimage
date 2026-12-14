// All displacements are measured against the shorter dimension, with a closed time cycle.
const knob=(key,label,value,max=100,min=0)=>({key,label,value,max,min,step:1});
const fx=(name,icon,desc,detail,value,colors={})=>({name,icon,desc,cat:'动态',...colors,
 params:[knob('amount','强度',80),knob('detail',detail,value),knob('speed','循环圈数',1,6)]});
export const PRESS={
 scanWeft:fx('时隙织影','▤','切成扫描条，沿高光拖曳错位的色版','条带密度',62),
 inkDrift:fx('走版印刷','◒','在纸面上分别滚动两种油墨，保留原来的明暗和轮廓','网纹粗细',42,{color:'#d93159',color2:'#182354'}),
 duskBits:fx('暮色点阵','⠿','用明暗层次控制色阶跳动和像素网格','像素尺寸',42,{color:'#1a1536',color2:'#ffc892'}),
 riverLights:fx('渡灯','≈','让亮部沿着像素列落下，暗部与剪影保持安静','拖尾长度',65),
 remap:{name:'色卡映射',icon:'▥',desc:'在图像色卡中替换颜色，也可使用参考图主色',cat:'调色',
  params:[knob('amount','换色强度',100),knob('soft','过渡柔和度',46),knob('light','保留明暗',75)]}
};
const e=(type,params={},color,color2)=>({type,params,...(color?{color,color2}:{})});
export const PRESS_LOOKS=[
 ['寄往夏末','AIR MAIL',e('inkDrift',{detail:26}),e('grain',{amount:10,speed:0})],
 ['紫电快车','NIGHT LINK',e('pixelsort',{length:182,threshold:62,vertical:1}),e('scanWeft'),e('rgb',{amount:6,speed:0})],
 ['河灯未眠','LANTERNS',e('tone',{exposure:-.55,contrast:14}),e('riverLights'),e('woodprint',{amount:26,edge:44})],
 ['葵与墨','INDIGO',e('inkDrift',{detail:16},'#49899b','#102b47'),e('bars',{amount:11})],
 ['晚风存档','SAVE AT DUSK',e('duskBits'),e('grain',{amount:9,speed:0})],
 ['失物招领','LOST & FOUND',e('fluted',{amount:27,detail:26,scale:9}),e('duskBits',{detail:20,amount:92},'#172139','#99f3ce')],
 ['孔雀电视','PEACOCK TV',e('scanWeft',{detail:24}),e('inkDrift',{detail:65},'#00acc1','#4d2459')],
 ['渡口放映','FERRY NO. 7',e('riverLights',{detail:83}),e('duotone',{amount:76},'#261537','#ef9075'),e('bars',{amount:10})]
].map(([name,en,...chain])=>({name,en,cat:'动态',chain}));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=(a,i=0)=>a[i]*.26+a[i+1]*.62+a[i+2]*.12;
const clamp=(n,b=1)=>Math.min(b,Math.max(0,n));
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export const validMap=m=>Array.isArray(m)&&m.length>0&&m.length<=8&&m.every(p=>Array.isArray(p)&&p.length===2&&p.every(s=>/^#[0-9a-f]{6}$/i.test(s)));
function remap(a,map,p){
 const colors=map.map(([f,t])=>[rgb(f),rgb(t)]);
 const mix=p.amount/100,keep=p.light/100,soft=(2+p.soft*.72)**2;
 // Quantised RGB cube for fast reusable weights. Keep the original per-pixel detail.
 const lut=new Float32Array(32768*4);
 for(let i=0;i<a.length;i+=4){
  const k=((a[i]>>3)<<10|(a[i+1]>>3)<<5|a[i+2]>>3)*4;
  if(!lut[k+3]){
   let sum=0;
   for(const [f,t] of colors){
    const d=((a[i]&248)+4-f[0])**2+((a[i+1]&248)+4-f[1])**2+((a[i+2]&248)+4-f[2])**2;
    const weight=1/(soft+d)**2;
    const adjust=(lum(f)-lum(t))*keep;
    for(let j=0;j<3;j++)lut[k+j]+=(t[j]-f[j]+adjust)*weight;
    sum+=weight;
   }
   for(let j=0;j<3;j++)lut[k+j]=lut[k+j]/sum*mix;
   lut[k+3]=1;
  }
  for(let j=0;j<3;j++)a[i+j]+=lut[k+j];
 }
}
export function printFrame(c,e,t,duration){
 const {type,params:p}=e,amount=p.amount/100;
 if(!amount)return c;
 const {width:w,height:h}=c,x=c.getContext('2d'),img=x.getImageData(0,0,w,h),a=img.data;
 if(type==='remap'){
  remap(a,e.map||[['#191932','#171239'],['#eeeeee','#ffd396']],p);
  x.putImageData(img,0,0);return c;
 }
 const b=(type==='inkDrift'||type==='scanWeft')?new Uint8ClampedArray(w*4):a.slice(),u=Math.min(w,h),d=p.detail/100,phase=Math.PI*2*Math.round(p.speed)*(t%duration)/duration;
 const size=Math.max(1,Math.round(u*(.002+d*.018))),lo=e.color&&rgb(e.color),hi=e.color2&&rgb(e.color2);
 const {sin,cos,round,floor}=Math;
 // Rows and columns are separable. Four column lookup tables replace four
 // transcendental operations per pixel, without quantising time or colour.
 const pitch=Math.PI*2/(size+1.5);
 const table=f=>Float64Array.from({length:w},(_,i)=>f(i*pitch));
 let ca,sa,cb,sb,cc,cs;
 if(type==='inkDrift'){
  ca=table(cos);sa=table(sin);cb=table(x=>cos(.31*x));sb=table(x=>sin(.31*x));
  cc=table(x=>cos(.4*x));cs=table(x=>sin(.4*x));
 }
 const stripe=Math.max(1,round(u/230));
 const lights=type==='riverLights'?Float64Array.from({length:Math.ceil(w/stripe)},(_,j)=>phase+j*.47+2*sin(j*1.8)):null;
 const bins=type==='duskBits'?new Float64Array(Math.ceil(w/size)):null;
 for(let y=0,i=0;y<h;y++){
  const row=y/h,band=floor(row*(12+160*d));
  const slip=round(u*(.011*sin(band*12+phase)+.068*sin(phase+row*9)**15)*(.6+.4*cos(phase*2+row*13)));
  const shift=round(u*.009*sin(row*7-phase));
  if(ca){
   const c1=cos(y*.31*pitch+phase),s1=sin(y*.31*pitch+phase),c2=cos(y*pitch),s2=sin(y*pitch);
   const c3=cos(y*.4*pitch),s3=sin(y*.4*pitch),c4=cos(y*pitch-phase),s4=sin(y*pitch-phase);
   b.set(a.subarray(i,i+w*4));
   for(let col=0;col<w;col++,i+=4){
    if(!a[i+3])continue;
    const m=lum(a,i)/255,j=clamp(col+shift,w-1)*4;
    const red=clamp((1-lum(b,j)/255)*1.24+.22*(ca[col]*c1-sa[col]*s1+cb[col]*c2+sb[col]*s2));
    const blue=clamp((1-m)*1.6-.18+.21*(sa[col]*c3-ca[col]*s3+cs[col]*c4+cc[col]*s4));
    for(let k=0;k<3;k++){
     const pigment=(1-red*(1-lo[k]/255))*(1-blue*(1-hi[k]/255));
     a[i+k]+=amount*((254-k*10)*pigment-a[i+k]);
    }
   }
   continue;
  }
  if(!lights&&!bins)b.set(a.subarray(i,i+w*4));
  const by=floor(y/size);
  if(bins)for(let bx=0;bx<bins.length;bx++){
   const value=lum(b,(by*size*w+bx*size)*4)/255;
   bins[bx]=clamp(floor(value*5+bayer[(by%4)*4+bx%4]/16+.52*sin(phase+value*6+row*4))/5);
  }
  let step=0,line=-1;
  for(let col=0;col<w;col++,i+=4){
   if(!a[i+3])continue;
   const m=lum(a,i)/255;
   if(type==='scanWeft'){
    const j=clamp(col+slip,w-1)*4;
    const v=amount*(.15+.85*Math.sqrt(m));
    for(let k=0;k<3;k++){
     const index=k===0?clamp(col+slip+shift,w-1)*4:j;
     if(b[index+3])a[i+k]+=v*(b[index+k]-a[i+k]);
    }
   }else if(type==='riverLights'){
    if(floor(col/stripe)!==line){
     line=floor(col/stripe);
     step=(.5+.5*sin(lights[line]+row*5))**2*u*(.004+.043*d);
    }
    let v=m,best=i;
    for(let n=1;n<=5;n++){
     const off=i-Math.min(y,round(step*n))*4*w;
     const value=lum(b,off)/255-.052*n;
     if(b[off+3]&&value>v){best=off;v=value}
    }
    const strength=amount*clamp((v-m)*2)*clamp(v*1.7);
    for(let k=0;k<3;k++)a[i+k]+=strength*(b[best+k]-a[i+k]);
   }else{
    const tint=bins[floor(col/size)];
    for(let k=0;k<3;k++)a[i+k]+=amount*(lo[k]+(hi[k]-lo[k])*tint-a[i+k]);
   }
  }
 }
 x.putImageData(img,0,0);return c;
}
