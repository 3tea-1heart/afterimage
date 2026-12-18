// A reference is stored as luminance quantiles and conditional colour statistics.
// No reference pixels or file metadata are retained in the project.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const luminance=(d,i)=>(d[i]*54+d[i+1]*183+d[i+2]*19+128)>>8;
export function profile({data:d}){
 const hist=new Float64Array(256),bins=Array.from({length:16},()=>[0,0,0,0,0]);
 let total=0;
 for(let i=0;i<d.length;i+=4){
  const weight=d[i+3]/255;
  if(!weight)continue;
  const y=luminance(d,i),a=d[i]-y,b=d[i+2]-y,p=bins[y>>4];
  total+=weight;hist[y]+=weight;p[0]+=weight;
  p[1]+=weight*a;p[2]+=weight*b;p[3]+=weight*a*a;p[4]+=weight*b*b;
 }
 if(!total)throw Error('图像完全透明');
 const quantiles=[];
 let y=0,sum=hist[0];
 for(let j=0;j<256;j++){
  while(y<255&&sum<(j+.5)*total/256)sum+=hist[++y];
  quantiles.push(y);
 }
 const tones=bins.map((_,i)=>{
  const v=[0,0,0,0,0];
  bins.forEach((bin,j)=>{
   const weight=1/(1+Math.pow(i-j,4));
   for(let k=0;k<5;k++)v[k]+=bin[k]*weight;
  });
  const a=v[1]/v[0],b=v[2]/v[0];
  return [a,b,Math.sqrt(Math.max(0,v[3]/v[0]-a*a)),Math.sqrt(Math.max(0,v[4]/v[0]-b*b))].map(Math.round);
 });
 return {tones,quantiles};
}
function at(tones,y,k){
 const n=clamp(y/16-.5,0,15),i=Math.floor(n);
 return tones[i][k]*(1-n+i)+tones[Math.min(i+1,15)][k]*(n-i);
}
export function transfer(image,style){
 if(!style||!(style.color||style.light))return;
 const src=profile(image),ref=style.ref,d=image.data;
 const table=Array.from({length:256},(_,y)=>{
  let i=0,j=0;
  while(i<255&&src.quantiles[i]<y)i++;
  j=i;while(j<255&&src.quantiles[j+1]===y)j++;
  const mid=(i+j)>>1;
  let target=0;
  for(let offset=-4;offset<=4;offset++)target+=ref.quantiles[clamp(mid+offset,0,255)]/9;
  const L=y+(target-y)*style.light/100;
  const row=[L];
  for(let k=0;k<2;k++){
   const ratio=clamp((at(ref.tones,target,k+2)+6)/(at(src.tones,y,k+2)+6),.35,2);
   row.push((at(ref.tones,target,k)-at(src.tones,y,k)*ratio)*style.color/100,1+(ratio-1)*style.color/100);
  }
  return row;
 });
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue;
  const y=luminance(d,i),v=table[y],r=v[1]+(d[i]-y)*v[2],b=v[3]+(d[i+2]-y)*v[4];
  d[i]=v[0]+r;d[i+1]=v[0]-(54*r+19*b)/183;d[i+2]=v[0]+b;
 }
}
export const brushes={push:'推移',grow:'膨胀',shrink:'收缩',twist:'顺时针旋转',reverse:'逆时针旋转'};
export function dab({data,width:w,height:h},stroke,point,prev){
 const x=point[0]*(w-1),y=point[1]*(h-1),r=Math.max(2,stroke.radius*Math.min(w,h));
 const sx=(point[0]-prev[0])*(w-1),sy=(point[1]-prev[1])*(h-1);
 const power=stroke.power;
 if(stroke.tool==='push'&&!(sx||sy))return;
 const left=Math.max(0,Math.floor(x-r)),top=Math.max(0,Math.floor(y-r));
 const right=Math.min(w-1,Math.ceil(x+r)),bottom=Math.min(h-1,Math.ceil(y+r)),stride=right-left+1;
 const region=new Uint8ClampedArray(stride*(bottom-top+1)*4);
 for(let j=top;j<=bottom;j++)region.set(data.subarray(4*(j*w+left),4*(j*w+right+1)),(j-top)*stride*4);
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const dx=i-x,dy=j-y,q=1-(dx*dx+dy*dy)/(r*r);
  if(q<=0)continue;
  const f=power*q*q;
  let u=i,v=j;
  if(stroke.tool==='push'){u-=sx*f;v-=sy*f}
  else if(stroke.tool==='grow'||stroke.tool==='shrink'){
   const s=(stroke.tool==='grow'?-.48:.48)*f;u+=dx*s;v+=dy*s;
  }else{
   const angle=(stroke.tool==='twist'?-1:1)*f*.88,c=Math.cos(angle),s=Math.sin(angle);
   u=x+c*dx-s*dy;v=y+s*dx+c*dy;
  }
  u=clamp(u,left,right);v=clamp(v,top,bottom);
  const col=Math.floor(u),row=Math.floor(v),a=u-col,b=v-row;
  const p=((row-top)*stride+col-left)*4,p2=p+(col<right?4:0),off=row<bottom?stride*4:0;
  const m=(1-a)*(1-b)*region[p+3],n=a*(1-b)*region[p2+3],o=(1-a)*b*region[p+off+3],z=a*b*region[p2+off+3];
  const dst=(j*w+i)*4,alpha=m+n+o+z;
  for(let k=0;k<3;k++)data[dst+k]=alpha?(m*region[p+k]+n*region[p2+k]+o*region[p+off+k]+z*region[p2+off+k])/alpha:0;
  data[dst+3]=alpha;
 }
}
export function replay(image,liquid=[]){
 for(const s of liquid)s.points.forEach((pt,i)=>dab(image,s,pt,s.points[i-1]||pt));
}
export function validLab(l){
 const inRange=(v,min=0,max=1)=>Number.isFinite(v)&&v>=min&&v<=max;
 const list=(x,n,fn)=>Array.isArray(x)&&x.length===n&&x.every(fn);
 const style=l.pressStyle,strokes=l.liquid;
 if(style===undefined&&strokes===undefined)return true;
 if(l.type!=='image'||l.filmstrip)return false;
 if(style!==undefined&&(!style||!inRange(style.color,0,100)||!inRange(style.light,0,100)||
 !list(style.ref?.quantiles,256,v=>Number.isInteger(v)&&inRange(v,0,255))||
 !list(style.ref?.tones,16,a=>list(a,4,v=>inRange(v,-255,255)))))return false;
 let cost=0,points=0;
 return strokes===undefined||Array.isArray(strokes)&&strokes.length<=120&&strokes.every(s=>
  s&&typeof s.tool==='string'&&Object.hasOwn(brushes,s.tool)&&inRange(s.power)&&inRange(s.radius,.01,.4)&&
  Array.isArray(s.points)&&s.points.length&&(points+=s.points.length)<=2400&&(cost+=s.points.length*s.radius*s.radius)<=6&&
  s.points.every(pt=>list(pt,2,v=>inRange(v))));
}
export function raster(im,limit){
 const s=Math.min(1,limit/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s));
 const canvas=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(im,0,0,w,h);return ctx.getImageData(0,0,w,h);
}
const cache=new WeakMap();
export function processed(raw,l){
 if(!raw||!(l.pressStyle||l.liquid?.length))return raw;
 const key=JSON.stringify([l.pressStyle,l.liquid]),old=cache.get(raw);
 if(old?.key===key)return old.canvas;
 const img=raster(raw,4096);
 transfer(img,l.pressStyle);replay(img,l.liquid);
 const canvas=typeof document==='undefined'?new OffscreenCanvas(img.width,img.height):document.createElement('canvas');
 canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').putImageData(img,0,0);
 cache.set(raw,{key,canvas});return canvas;
}
