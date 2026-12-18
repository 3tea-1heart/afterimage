// Pixel-domain press screens and ribbed lens. Reuse input alpha and the document clock.
const fx=(name,icon,desc,label,color,color2,speed)=>({
 name,icon,cat:'动态',desc,color,color2,params:[['amount','强度',92,100],['detail',label,47,100],['speed','循环圈数',speed,6]].map(([key,label,value,max])=>({key,label,value,max,min:0,step:1}))
});
export const EDITORIAL={
 ribLens:fx('长虹玻璃','▥','连续柱面折射、色散和移动高光','棱面密度','#271842','#9efffa',1),
 pressDuplex:fx('双版错印','◉','两块不同角度的独立墨版，暗部叠印','网点密度','#122c92','#fa382b',1),
 tornLight:fx('撕纸透光','◩','原图与双色印刷之间的纸纤维破口','毛边宽度','#2e193c','#ffc1c8',1),
 typeGrid:fx('活字栅格','▦','把明暗转为有节奏的微型字符和扫描光','字阵密度','#171637','#bcff44',1)
};
const ink=(type,params={},color,color2)=>({type,params,...color?{color,color2}:{}});
export const EDITIONS=[
 ['水晶橱窗','GLASS HOUSE',ink('ribLens',{detail:28,amount:88}),ink('grain',{amount:5,speed:0})],
 ['钴蓝朱红','TWO PLATES',ink('pressDuplex',{detail:40,amount:100}),ink('grain',{amount:14,speed:0})],
 ['撕开晚霞','TORN SUNSET',ink('tornLight',{detail:62},'#401347','#ffb44a')],
 ['酸液终端','ACID PRESS',ink('typeGrid',{detail:68,amount:100})],
 ['薄荷波纹','MINT GLASS',ink('duotone',{amount:70},'#312160','#adffca'),ink('ribLens',{detail:58,amount:93},'#070135','#ffffe2')],
 ['莓果周报','BERRY NEWS',ink('pressDuplex',{amount:93,detail:67,speed:0},'#461676','#ff5174'),ink('tornLight',{amount:65,detail:28},'#291642','#f5a6ec')],
 ['字节蓝晒','BYTE BLUE',ink('typeGrid',{amount:90,detail:62},'#000849','#77e0ff'),ink('vignette',{amount:27})],
 ['银盐裂缝','SILVER RIP',ink('tornLight',{amount:100,detail:85},'#101010','#ede9d7'),ink('grain',{amount:13,speed:0})]
].map(([name,en,...chain])=>({name,en,cat:'动态',chain}));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const clamp=x=>Math.max(0,Math.min(1,x));
const tau=2*Math.PI;
const bits=['0000000','0000010','0000101','0001110','0101110','0101111','1001111','1011111','1101111','1111111'];
// Seven horizontal/vertical strokes form a small, font-independent display.
const bars=[[0,0,3,1],[0,3,3,1],[0,6,3,1],[0,1,1,2],[2,1,1,2],[0,4,1,2],[2,4,1,2]];
const glyphs=bits.map(s=>{
 const rows=new Uint8Array(35);
 bars.forEach(([x,y,w,h],i)=>{if(s[i]==='1')for(let j=0;j<h;j++)for(let k=0;k<w;k++)rows[(y+j)*5+x+k+1]=1});
 return rows;
});
export function editorial(c,e,t,duration){
 const {width:w,height:h}=c,{amount,detail,speed}=e.params;
 if(!amount)return c;
 const ctx=c.getContext('2d',{willReadFrequently:true}),frame=ctx.getImageData(0,0,w,h),a=frame.data;
 const phase=tau*(t%duration)/duration*Math.round(speed),f=amount/100,d=detail/100,C=rgb(e.color),D=rgb(e.color2);
 const L=Math.max(w,h),size=Math.max(3,L/(32+158*d));
 const mono=e.type==='ribLens'?null:new Float32Array(w*h);
 if(mono)for(let i=0,j=0;i<a.length;i+=4,j++)mono[j]=a[i+3]?(a[i]*.26+a[i+1]*.64+a[i+2]*.1)/255:0;
 if(e.type==='ribLens'){
  const source=a.slice(),period=Math.max(5,L/(8+d*44));
  for(let x=0;x<w;x++){
   const q=(x/period+phase/tau)%1-.5;
   const shift=period*q*(.67+q*q*2),glint=.4*Math.pow(Math.max(0,1-Math.abs(q+.34)*12),2);
   for(let k=0;k<3;k++){
    const col=Math.min(w-1,Math.max(0,Math.round(x+shift*(1+(k-1)*.17))));
    for(let y=0;y<h;y++){
     const i=(y*w+x)*4,j=(y*w+col)*4;
     if(!a[i+3])continue;
     const v=source[j+3]?source[j+k]:source[i+k];
     a[i+k]+=f*(v+(D[k]-v)*glint+(C[k]-v)*q*q*.66-a[i+k]);
    }
   }
  }
 }else if(e.type==='typeGrid'){
  const cell=Math.max(5,Math.round(L/(39+114*d))),rh=Math.ceil(cell*1.47);
  for(let y=0;y<h;y+=rh){
   const light=Math.max(0,Math.cos(y/h*tau-phase))**18;
   for(let x=0;x<w;x+=cell){
    let lum=0,count=0;
    for(let j=y;j<y+rh&&j<h;j++)for(let i=x;i<x+cell&&i<w;i++){lum+=mono[j*w+i];count++}
    const v=clamp(lum/count*1.22+.11*light),glyph=glyphs[Math.round(9*v)];
    for(let j=y;j<y+rh&&j<h;j++)for(let i=x;i<x+cell&&i<w;i++){
     const index=(j*w+i)*4;if(!a[index+3])continue;
     const on=glyph[Math.floor((j-y)*8/rh)*5+Math.floor((i-x)*5/cell)];
     const intensity=on ? .45+.6*v+.27*light : v*.22;
     for(let k=0;k<3;k++)a[index+k]+=f*(C[k]+(D[k]-C[k])*intensity-a[index+k]);
    }
   }
  }
 }else if(e.type==='pressDuplex'){
  const offset=Math.round(L*.005*Math.cos(phase)),frequency=tau/size;
  const sin=Float32Array.from({length:w},(_,x)=>Math.sin(x*frequency)),cos=Float32Array.from({length:w},(_,x)=>Math.cos(x*frequency));
  for(let y=0;y<h;y++){
   const row=Math.sin(y*frequency),r=Math.sin(y*frequency*.74+phase),s=Math.cos(y*frequency*.74+phase);
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4;if(!a[i+3])continue;
    const m=mono[y*w+x],n=mono[y*w+Math.max(0,Math.min(w-1,x+offset))];
    const blue=clamp((.61-m)*2.04+.33*(sin[x]+row));
    const red=clamp((.8-n)*1.56+(a[i]-a[i+2])/320+.33*(cos[x]*s-sin[x]*r));
    for(let k=0;k<3;k++){
     const paper=[255,247,221][k];
     const v=paper*(1-blue+blue*C[k]/255)*(1-red+red*D[k]/255);
     a[i+k]+=f*(v-a[i+k]);
    }
   }
  }
 }else{
  const edge=.48+.235*Math.sin(phase),amp=.008+d*.055;
  for(let y=0;y<h;y++){
   const seam=edge+(y/h-.5)*.27+amp*(Math.sin(y/h*24)+Math.sin(y/h*57)*.52+Math.sin(y/h*173)*.24);
   for(let x=0;x<w;x++){
    const j=y*w+x,i=j*4;if(!a[i+3])continue;
    let seed=Math.imul(j+931,0x45d9f3b);seed=Math.imul(seed^(seed>>>16),0x45d9f3b);
    const noise=(seed>>>0)/4294967296-.5,delta=x/w-seam+noise*amp*.31;
    if(delta>.032)continue;
    const value=clamp((mono[j]-.43)*1.34+.44+noise*.09);
    for(let k=0;k<3;k++){
     const v=delta<-.011?C[k]+(D[k]-C[k])*value:delta<.004?246+noise*24:a[i+k]*(.72+delta*8.75);
     a[i+k]+=f*(v-a[i+k]);
    }
   }
  }
 }
 ctx.putImageData(frame,0,0);return c;
}
