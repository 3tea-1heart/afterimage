// Presets use the same local phase and alpha convention as the rest of the engine.
const spec=(name,icon,desc,detail,color,color2,speed=1)=>({
 name,icon,desc,cat:'动态',color,color2,
 params:[['amount','强度',87,100],['detail',detail,55,100],['speed','循环圈数',speed,6]].map(([key,label,value,max])=>({key,label,value,min:0,max,step:1}))
});
export const RASTER={
 discFoil:spec('镭射箔','◉','让光谱沿画面的明暗等线流动','光谱密度','#413095','#f8ffa4'),
 lostTV:spec('雪夜显像','▥','蓝紫色辉光与轻微失步的扫描行','信号漂移','#171334','#d4faff'),
 toner:spec('碳粉复印','▤','保留轮廓，在粗糙纸面上留下墨粒','颗粒粗细','#201722','#ffdeb4',0)
};
const e=(type,params={},color,color2)=>({type,params,...(color?{color,color2}:{})});
export const RADIO=[
 ['光盘里的海','CD OCEAN',e('discFoil',{amount:78,detail:38}),e('grain',{amount:7,speed:0})],
 ['雪夜失联','OFFLINE',e('lostTV'),e('bars',{amount:9})],
 ['过期剪报','NEWS CLIP',e('toner',{amount:96}),e('grain',{amount:18,speed:0})],
 ['薄荷闪存','FLASH DRIVE',e('lostTV',{detail:22},'#0d2c31','#c1ffae'),e('duskBits',{amount:29},'#17182e','#afffec')],
 ['酸性目录','ACID INDEX',e('toner',{detail:28,amount:65},'#1c1b4e','#ffeed1'),e('discFoil',{detail:73,amount:85})],
 ['玫瑰传真','PINK FAX',e('toner',{detail:79,amount:86},'#50143f','#ffdada'),e('scanWeft',{amount:27})]
].map(([name,en,...chain])=>({name,en,cat:'动态',chain}));
const rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
const limit=x=>Math.max(0,Math.min(1,x));
export function raster(c,e,t,duration){
 const {width:w,height:h}=c,{amount,detail,speed}=e.params;
 if(!amount)return c;
 const x=c.getContext('2d',{willReadFrequently:true}),img=x.getImageData(0,0,w,h),a=img.data;
 const f=amount/100,d=detail/100,lo=rgb(e.color),hi=rgb(e.color2),phase=(t%duration)/duration*2*Math.PI*Math.round(speed);
 const lum=new Float32Array(w*h);
 for(let i=0,j=0;j<lum.length;i+=4,j++)lum[j]=a[i+3]?(a[i]*.25+a[i+1]*.625+a[i+2]*.125)/255:0;
 const foil=e.type==='discFoil',tv=e.type==='lostTV',size=Math.max(1,Math.round(w*(.001+d*.003)));
 const spectrum=foil?Array.from({length:3},(_,k)=>Float32Array.from({length:1024},(_,i)=>.5+.5*Math.cos(i*Math.PI/512-k*2.094395))):null;
 for(let y=0,j=0;y<h;y++){
  const row=y/h,tilt=Math.sin(phase+row*5),wave=Math.sin(phase-row*6.2831853);
  const slip=Math.round((wave**31*12+Math.sin(y*47.17+phase)*.76)*d*w/520);
  const scan=(.91+.09*Math.sin(y*2.33+phase))*(1+.15*wave**8);
  for(let col=0;col<w;col++,j++){
   const i=j*4;if(!a[i+3])continue;
   const m=lum[j],left=lum[col?j-1:j],up=lum[y?j-w:j],edge=Math.abs(m-left)+Math.abs(m-up);
   if(foil){
    const code=Math.floor(1024*(m*(.48+d)+col/w*.34+row*.24+tilt*.13+phase/(2*Math.PI)))&1023;
    const shine=limit(.15+m*.79+edge*.56);
    for(let k=0;k<3;k++){
     const hue=spectrum[k][code],v=lo[k]*(1-shine)+shine*(hue*182+hi[k]*.38);
     a[i+k]+=f*(v-a[i+k]);
    }
   }else if(tv){
    const at=y*w+Math.min(w-1,Math.max(0,col+slip));
    const glow=lum[Math.min(y*w+w-1,at+size*3)]+lum[Math.max(y*w,at-size*3)];
    const v=limit((lum[at]*.88+glow*.14+edge*.32+.045)*scan);
    for(let k=0;k<3;k++){
     const q=k===0?.25*(lum[Math.max(y*w,at-size)]-v):k===2?.21*(lum[Math.min(y*w+w-1,at+size)]-v):0;
     a[i+k]+=f*(lo[k]+(hi[k]-lo[k])*(v+q)-a[i+k]);
    }
   }else{
    let n=Math.imul(j+988,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);
    const noise=(n>>>0)/4294967296-.5;
    const screen=Math.sin((col+y*.23)/size*2.6+phase)*Math.sin((y-col*.23)/size*2.6);
    const v=limit((m-.42-edge*.46+noise*(.16+.33*d)+screen*.10)*3.2+.5);
    for(let k=0;k<3;k++)a[i+k]+=f*(lo[k]+(hi[k]-lo[k])*v+noise*13-a[i+k]);
   }
  }
 }
 x.putImageData(img,0,0);return c;
}
