// Periodic functions of source position and clip-local time; CPU reference for gpu.js.
const p=(key,label,value,min=0,max=100)=>({key,label,value,min,max,step:1});
function process(name,icon,desc,amount,scale,detail,colors={}) {
  return {name,icon,desc,cat:'动态',...colors,params:[
    p('amount','强度',amount),p('scale','密度',scale,2,48),p('detail',detail,55),p('speed','循环圈数',1,0,6)
  ]};
}
export const KINETIC={
  mirage:process('热浪漂移','≋','细微折射从画面下方升起',62,12,'上升范围'),
  fluted:process('棱镜长虹','▥','竖向压纹玻璃移动，边缘色散',75,17,'色散'),
  tidal:process('同心涟漪','◎','圆形波前沿照片向外折射',54,9,'衰减'),
  auroraInk:process('流光等色线','∿','光沿着画面明暗交界游走',85,6,'线宽',{color:'#29f7ed',color2:'#fa6573'}),
  orbitPress:process('转网双色印','⠿','旋转网版与呼吸墨点',90,34,'网版旋角',{color:'#192443',color2:'#f4cd84'})
};
const fx=(type,params={},colors={})=>({type,params,...colors});
export const MOTION_PRINTS=[
  ['热岛公路','MIRAGE',fx('film',{amount:45}),fx('mirage')],
  ['长虹夜车','NIGHT TRAM',fx('splitprint'),fx('fluted')],
  ['潮心','TIDAL EYE',fx('cyanotype',{amount:65}),fx('tidal')],
  ['极光地形','AURORA LINES',fx('tone',{contrast:25,exposure:-.75}),fx('auroraInk')],
  ['日蚀唱片','ECLIPSE PRESS',fx('orbitPress')],
  ['酸性电台','ACID FM',fx('fluted',{amount:38,scale:24}),fx('orbitPress',{scale:48,amount:81},{color:'#261548',color2:'#cafa4c'})]
].map(([name,en,...chain])=>({name,en,cat:'动态',chain}));

export const colorVec=hex=>[1,3,5].map(i=>parseInt((hex||'#000000').slice(i,i+2),16));
export const phaseAt=(p,t,duration)=>2*Math.PI*Math.round(p.speed||0)*(t%duration)/duration;
export function kineticCPU(canvas,e,time,duration) {
  const p=e.params,m=p.amount/100;
  if(!m)return canvas;
  const {width:w,height:h}=canvas,ctx=canvas.getContext('2d',{willReadFrequently:true});
  const image=ctx.getImageData(0,0,w,h),out=image.data,raw=new Uint8ClampedArray(out);
  const {sin,cos,hypot,round,max,min,abs}=Math;
  const s=p.scale,d=p.detail/100,t=phaseAt(p,time,duration),a=colorVec(e.color),b=colorVec(e.color2);
  const angle=.45+sin(t)*d*.48,co=cos(angle),si=sin(angle),ratio=h/w;
  for(let y=0,i=0;y<h;y++){
    const v=(y+.5)/h;
    for(let x=0;x<w;x++,i+=4){
      const u=(x+.5)/w,dx=u-.5,dy=(v-.5)*ratio;
      if(e.type==='auroraInk'||e.type==='orbitPress'){
        const l=(raw[i]*.2126+raw[i+1]*.7152+raw[i+2]*.0722)/255;
        let z,blend=m;
        if(e.type==='auroraInk'){
          z=.5+.5*sin(t+u*4-v*3);
          blend*=max(0,1-abs(sin(l*s*Math.PI-t))/(.08+d*.73));
        }else{
          const q=(dx*co+dy*si)*s,r=(dy*co-dx*si)*s;
          z=min(1,max(0,.5+((hypot(q-round(q),r-round(r))-.55*Math.sqrt(1-l))+.04*cos(t+u*5))*18));
        }
        for(let k=0;k<3;k++)out[i+k]+=blend*(a[k]+(b[k]-a[k])*z-raw[i+k]);
        continue;
      }
      let ox=0,oy=0,disp=0;
      if(e.type==='mirage'){
        const amp=m*.013*min(1,max(0,(v-.85+d)*3));
        ox=amp*(sin(v*s*3+t*2+sin(u*12+t))+.38*cos(v*s*7+t*3));
        oy=amp*.5*cos(u*s+v*9+t);
      }else if(e.type==='fluted'){
        const q=(u*s-t/(2*Math.PI)),r=q-Math.floor(q)-.5;
        ox=m*r*(1+3*r*r)/s;disp=d*m*r*.035;
      }else{
        const r=hypot(dx,dy),amp=m*.024*sin(r*s*6.283185307-t)/(r+.035)/(1+r*d*5);
        ox=dx*amp;oy=dy*amp;
      }
      const row=max(0,min(h-1,round(y+oy*w)))*w;
      for(let k=0;k<3;k++){
        const j=(row+max(0,min(w-1,round(x+w*(ox+(1-k)*disp)))))*4;
        out[i+k]=raw[j+3]?raw[j+k]:raw[i+k];
      }
    }
  }
  ctx.putImageData(image,0,0);return canvas;
}
