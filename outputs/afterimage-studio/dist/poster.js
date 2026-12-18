// One editable line per surface. Cache the typeset face independently of time.
import {CASTS,KINETIC,glyphs,kinetic,envelopeAt,meshStart,decorate,assetKey} from './foundry.js';
import {fontCSS} from './type.js';
import {wrapLines} from './geometry.js';
export const WORD={...CASTS,
  inferno:['烈焰透视','#ff3120','#5b0c16','taper',64,22],
  mint:['薄荷飞字','#68fff5','#bd1366','rise',72,5],
  prismatic:['彩虹飘带','#fc1870','#350e75','wave',62,6],
  bullion:['金箔拱门','#ffb323','#632304','arch',86,12],
  check:['格纹软糖','#ff9350','#5a2f35','puff',55,7],
  triple:['三联虚实','#18122a','#3ccecc','flat',0,14],
  jade:['翡翠浮雕','#46ce9b','#073f3c','pinch',58,9],
  steel:['铸铬斜影','#7192bb','#292939','slant',58,19]
};
export const FORMS={flat:'平直',arch:'拱桥',rise:'上扬',wave:'波浪',taper:'近大远小',puff:'膨胀',pinch:'束腰',slant:'斜切',path:'沿弧线排字',mesh:'自由包络'};
export const MOVES={...KINETIC,ripple:'流动波浪',stretch:'弹性伸展',scroll:'循环走马灯',flip:'翻页',swing:'摇摆钟'};
const tau=2*Math.PI,faces=new Map(),facesByCanvas=new WeakMap();
let facePixels=0;
const surface=(w,h)=>{
 const canvas=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;return canvas;
};
function face(line,l,width){
 const {lettering:k,color:fg,strokeColor:ink='#000000',fontSize:s}=l;
 const d=l.depth??WORD[k]?.[5]??0,a=(l.direction??(k==='steel'?158:65))*Math.PI/180;
 const key=JSON.stringify([line,fontCSS(l),width,k,fg,ink,l.stroke,d,a,assetKey(l.texture)]);
 if(faces.has(key)){const hit=faces.get(key);faces.delete(key);faces.set(key,hit);return hit}
 const depth=s*d*(k==='inferno'?.041:k==='steel'?.025:.013);
 const W=width+1.1*s+2*depth,H=s*(k==='triple'?3.7:1.9)+2*depth;
 const scale=Math.min(2,4096/W,2048/H,Math.sqrt(3000000/W/H));
 const canvas=surface(Math.ceil(W*scale),Math.ceil(H*scale)),c=canvas.getContext('2d');
 c.translate(canvas.width/2,canvas.height/2);c.scale(scale,scale);
 c.font=fontCSS(l);c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
 const fill=(color,y=0)=>{c.fillStyle=color;c.fillText(line,0,y)};
 const edge=(color,n,y=0)=>{if(n>0){c.lineWidth=n*s/100;c.strokeStyle=color;c.strokeText(line,0,y)}};
 const ramp=(colors,x=false)=>{
  const g=x?c.createLinearGradient(-width/2,0,width/2,0):c.createLinearGradient(0,-s*.5,0,s*.5);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
 };
 if(k==='triple'){
  const off=s*(.38+d*.038);
  c.globalAlpha=.55;fill(ink,-off);c.globalAlpha=1;edge(fg,1.8,off);edge(fg,l.stroke);fill(fg);
 }else if(k){
  const border=(k==='mint'?15:k==='check'?10:6)+(l.stroke||0);
  const steps=Math.min(104,Math.ceil(depth*scale));
  for(let j=steps;j>0;j--){
   const u=j/steps;
   c.save();c.translate(depth*Math.cos(a)*u,depth*Math.sin(a)*u);
   if(k==='inferno')c.scale(1-.21*u,1-.18*u);
   const side=k==='inferno'?'rgb('+[75+172*u*u,5+127*u*u,19+22*u].join(',')+')':k==='steel'?ramp([ink,'#a3a4b2',ink,'#555869',ink]):ink;
   edge(side,border);fill(side);c.restore();
  }
  edge(ink,border);
  if(k==='check'){
   edge('#ffc383',6);fill('#fff2d8');
   c.globalCompositeOperation='source-atop';c.fillStyle=fg;c.globalAlpha=.54;
   const step=s*.135;
   for(let x=-width/2-s;x<width/2+s;x+=step)c.fillRect(x,-s*.58,step*.53,s*1.16);
   for(let y=-s*.55;y<s*.6;y+=step)c.fillRect(-width/2-s,y,width+2*s,step*.52);
  }else if(k==='jade'||k==='bullion'||k==='steel'){
   edge(k==='bullion'?'#ffffb1':'#e1fff9',2.3);
   fill(ramp(k==='jade'?['#eefff8',fg,'#95ffe5',fg,ink]:k==='steel'?['#161833','#ffffff',fg,'#fafbff','#0d0c20',fg,'#fffbdc','#393349']:['#fffdea',fg,'#fff7b6','#ad4106',fg,'#fffc9c']));
  }else if(k==='prismatic')fill(ramp([fg,'#ff8526','#ffff10','#62ff18','#16f5ea','#464eff','#ae22fd',fg],true));
  else fill(k==='inferno'?ramp(['#ff8759',fg,'#d90c16']):fg);
 }else{edge(ink,100*l.stroke/s);fill(fg)}
 if(CASTS[k]||l.texture)decorate(c,line,l,width,fill,edge,ramp);
 const result={canvas,W,H};
 if(canvas.width*canvas.height<1500000){
  facePixels+=canvas.width*canvas.height;
  while(faces.size&&(faces.size>=96||facePixels>6000000)){
   const first=faces.keys().next().value,old=faces.get(first).canvas;
   facePixels-=old.width*old.height;faces.delete(first);
  }
  faces.set(key,result);
 }
 return result;
}
export function posterText(c,l,t,duration){
 const style=WORD[l.lettering],s=l.fontSize;
 const mode=l.animate?(l.textMotion||'ripple'):'',rawPhase=(l.reverseTime?-1:1)*t/duration*(l.cycles||1)+(l.phaseOffset||0)/100;
 const phase=tau*(rawPhase-Math.floor(rawPhase));
 const bend=(l.bend??style?.[4]??0)/100,form=l.envelope||style?.[3]||'flat';
 c.font=fontCSS(l);
 const lines=wrapLines(c,l.content||'',l.w,l.wrap!==false);
 lines.forEach((line,i)=>{
  if(!line)return;
  const width=c.measureText(line).width||1;
  const onPath=form==='path'&&bend!==0&&line.length<=256;
  const {canvas,W,H}=onPath?{H:s*3,W:width}:face(line,l,width);
  function draw(source,h){
   if(KINETIC[mode])kinetic(c,source,W,h,line,width,s,mode,phase);
   else c.drawImage(source,-W/2,-h/2,W,h);
  }
  c.save();c.translate(l.align==='left'?(width-l.w)/2:l.align==='right'?(l.w-width)/2:0,(i-(lines.length-1)/2)*s*(l.lineHeight||1.35));
  c.scale(l.textScaleX||1,1);

  if(mode==='stretch')c.scale(1+.14*Math.sin(phase),1-.18*Math.sin(phase));
  if(mode==='swing')c.rotate(.13*Math.sin(phase));
  if(mode==='flip')c.scale(1,Math.cos(phase));
  function stamp(){
   if((form==='flat'||!bend)&&mode!=='ripple'){draw(canvas,H);return}
   if(onPath){
    const chars=glyphs(line),sizes=chars.map(v=>c.measureText(v).width),sum=sizes.reduce((a,b)=>a+b,0)||1;
    const arc=1.28*bend,r=width/(2*arc||1);
    let dist=0;
    for(let j=0;j<chars.length;j++){
     const u=2*(dist+sizes[j]/2)/sum-1,angle=arc*u;
     dist+=sizes[j];
     const glyph=face(chars[j],l,sizes[j]||1);
     c.save();c.translate(arc?r*Math.sin(angle):u*width/2,arc?r*(Math.cos(arc/2)-Math.cos(angle)):0);
     c.rotate(angle);
     if(mode==='ripple')c.translate(0,.15*s*Math.sin(phase-j*.55));
     if(mode==='domino')c.translate(0,-s*.34*Math.max(0,Math.cos(phase-j*.65))**4);
     if(mode==='typein'&&j>=Math.ceil(phase/tau%1*1.6*chars.length)){c.restore();break}
     if(['curtain','sweep','shatter'].includes(mode))kinetic(c,glyph.canvas,glyph.W,glyph.H,chars[j],sizes[j],s,mode,phase+j*.12);
     else c.drawImage(glyph.canvas,-glyph.W/2,-glyph.H/2,glyph.W,glyph.H);
     c.restore();
    }
    return;
   }
   // Integer destination columns prevent seams under rotation and downsampling.
   const reuse=mode!=='ripple',signature=form+':'+bend+':'+(l.mesh||'');
   const item=facesByCanvas.get(canvas);
   if(reuse&&item?.signature===signature){draw(item.out,H*item.out.height/canvas.height);return}
   const h=canvas.height,out=surface(canvas.width,Math.ceil(h*1.7)),g=out.getContext('2d');
   g.translate(0,Math.floor((out.height-h)/2));
   for(let x=0;x<out.width;x++){
    const u=Math.max(-1,Math.min(1,(2*(x+.5)/out.width-1)*W/width));
    let y=0,z=1;
    if(form==='mesh'){const [shift,scale]=envelopeAt(l.mesh||meshStart,(u+1)/2);y=shift;z=1+(scale-1)*Math.abs(bend)}
    if(form==='arch')y=.77*(u*u-.42);
    if(form==='rise')y=-.42*u+.11*Math.sin(Math.PI*u);
    if(form==='wave')y=.36*Math.sin(u*Math.PI);
    if(form==='slant')y=-.43*u;
    if(form==='puff'||form==='pinch')z+=(form==='puff'?1:-1)*bend*(.42-.85*u*u);
    if(form==='taper')z+=.65*u*bend;
    const dy=s*(y*bend+(mode==='ripple'?.19*Math.sin(u*Math.PI-phase):0));
    g.drawImage(canvas,x,0,1,h,x,Math.round((1-z)*h/2+dy*h/H),1,Math.round(z*h));
   }
   if(reuse&&canvas.width*canvas.height<1500000)facesByCanvas.set(canvas,{signature,out});
   draw(out,H*out.height/h);
  }
  if(mode==='scroll'){
   const step=Math.max(width+s,l.w);
   c.beginPath();c.rect(-l.w/2,-H/2,l.w,H);c.clip();
   c.translate(-(phase/tau%1)*step,0);stamp();c.translate(step,0);stamp();
  }else stamp();
  c.restore();
 });
}

// Align the rotated layout boxes, keeping the outer edges fixed when distributing.
export function arrange(layers,axis,action){
 const pos=axis==='x'?'x':'y';
 const boxes=layers.map(layer=>{
  const a=layer.rotation*Math.PI/180;
  const size=Math.abs(Math.cos(a))*(axis==='x'?layer.w:layer.h)+Math.abs(Math.sin(a))*(axis==='x'?layer.h:layer.w);
  return {layer,size,center:layer[pos]};
 }).sort((a,b)=>a.center-b.center);
 const low=Math.min(...boxes.map(b=>b.center-b.size/2)),high=Math.max(...boxes.map(b=>b.center+b.size/2));
 const gap=(high-low-boxes.reduce((n,b)=>n+b.size,0))/(boxes.length-1);
 let cursor=low;
 return boxes.map(({layer,size,center})=>{
  const target=action==='start'?low+size/2:action==='end'?high-size/2:action==='center'?(high+low)/2:cursor+size/2;
  cursor+=size+gap;
  return {layer,delta:target-center};
 });
}

export function displayHeight(l,lines=1){
 const style=WORD[l.lettering],s=l.fontSize,depth=l.depth??style?.[5]??0;
 const base=Math.max(1.4,lines*(l.lineHeight||1.35));
 if(!style&&!l.envelope)return s*base;
 const extra=l.lettering==='triple'?1+depth*.076:
  Math.abs(Math.sin((l.direction??(l.lettering==='steel'?158:65))*Math.PI/180))*depth*(l.lettering==='inferno'?.082:l.lettering==='steel'?.05:.026);
 if(l.envelope==='mesh')return Math.min(32768,s*(base+extra+1.7));
 if(l.envelope==='path')return Math.min(32768,s*(base+extra)+l.w*.58);
 return Math.min(32768,s*(base+extra+.45*Math.abs(l.bend??style?.[4]??0)/100));
}
