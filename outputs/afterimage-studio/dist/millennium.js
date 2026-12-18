// Editable display type and vector decals. Coordinates are local to the layer.
import {NET,drawNet} from './dialup.js';
import {WORD,posterText} from './poster.js';
import {fontCSS} from './type.js';
import {wrapLines} from './geometry.js';
export const LETTERS={...WORD,
 chrome:['液态铬银','#316dce','#13224f'], laser:['光盘彩虹','#ff2b91','#24214f'],
 bubble:['果冻泡泡','#f459ab','#7a2681'], racer:['极速红焰','#fc350e','#461028'],
 wire:['线框回声','#71fff4','#4920a1'], soleil:['落日唱片','#ff984a','#441196']
};
export const DECALS={...NET,
 burst:['漫画爆炸框','#ffb500'],seal:['金边徽章','#28785b'],gleam:['镜头星芒','#ffffff'],ribbon:['彩虹弯月','#e92b3e'],wash:['幻灯渐变','#333bff'],scallop:['波边铭牌','#497fde'],
 comet:['星轨','#ff71ba'],disc:['镭射光盘','#6678e7'],cursor:['像素手箭','#85e6fc'],signal:['信号格','#7d7cec'],
 talk:['气泡','#fbfaf3'],twinkle:['十字星','#fff386'],face:['旋涡脸','#fdf64c'],heart:['像素心','#ff4783'],
 tape:['磁带','#67dad4'],flower:['小雏菊','#a6e584']
};
const tau=2*Math.PI;
function ramp(g,stops){for(const [n,c] of stops)g.addColorStop(n,c);return g}
export function displayType(c,l,t,duration){
 if(WORD[l.lettering]||!l.lettering)return posterText(c,l,t,duration);
 const design=l.lettering,fg=l.color,ink=l.strokeColor||'#181236',size=l.fontSize,u=size/100;
 const phase=t/duration*tau,depth=(l.depth??11)*u;
 c.font=fontCSS(l);c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';c.lineCap='round';
 const lines=wrapLines(c,l.content||'',l.w,l.wrap!==false);
 lines.forEach((line,i)=>{
  if(!line)return;
  const w=c.measureText(line).width;
  const dx=l.align==='left'?(w-l.w)/2:l.align==='right'?(l.w-w)/2:0;
  c.save();c.translate(dx,(i-(lines.length-1)/2)*size*(l.lineHeight||1.35));
  c.scale(l.textScaleX||1,1);
  if(l.animate)c.translate(0,Math.sin(phase+i*.8)*u*3);
  if(design==='laser'||design==='racer')c.transform(1,0,-.23,1,0,0);
  const stroke=(color,n,x=0,y=0)=>{c.strokeStyle=color;c.lineWidth=n*u;c.strokeText(line,x,y)};
  const fill=(color,x=0,y=0)=>{c.fillStyle=color;c.fillText(line,x,y)};
  const vertical=(colors)=>ramp(c.createLinearGradient(0,-size*.45,0,size*.45),colors);
  const rainbow=()=>ramp(c.createLinearGradient(-w*.5,0,w*.5,0),[[0,fg],[.22,'#ff8922'],[.37,'#fffd40'],[.52,'#5dff90'],[.68,'#24c6ff'],[.85,'#783dff'],[1,fg]]);
  if(design==='wire'){
   for(let k=5;k>0;k--)stroke(k%2?ink:fg,1.5,k*depth*.27,k*depth*.27);
   stroke(ink,4);fill(ink);stroke(fg,1.6);
  }else{
   const offset=design==='racer'?-.94:.64;
   const outer=design==='bubble'?15:design==='laser'?10:7;
   if(l.stroke)stroke(ink,outer+l.stroke*2);
   if(depth){
    stroke(ink,outer+2,depth*offset,depth);
    for(let k=10;k>=0;k--){
     let side=ink;
     if(design==='laser')side=['#080d51','#2134bd','#0297db','#09ded3','#7df14b','#ffd938','#fb4c44','#e62c77','#9122bc','#50269a',ink][10-k];
     else if(design==='racer')side=k>6?ink:k>3?'#871734':'#eb3610';
     else if(design==='chrome')side=k===7?'#b1cefc':ink;
     stroke(side,outer,depth*k*.1*offset,depth*k*.1);
    }
   }
   stroke(ink,outer);
   stroke('#fffef9',outer*.55);
   const faces={
    chrome:()=>vertical([[0,'#0f1754'],[.19,fg],[.38,'#eeffff'],[.46,'#fff'],[.49,'#172356'],[.6,fg],[.87,'#ebffff'],[1,'#6072bb']]),
    laser:rainbow,
    bubble:()=>vertical([[0,'#ffffff'],[.12,'#fff0ff'],[.24,fg],[.67,fg],[.94,'#ffdae4'],[1,'#ffffff']]),
    racer:()=>vertical([[0,'#fffd84'],[.45,'#ff9c2e'],[.65,fg],[1,ink]]),
    soleil:()=>vertical([[0,'#fff9a7'],[.41,fg],[.55,'#ff6165'],[.8,'#db53e2'],[1,'#6448ef']])
   };
   fill(faces[design]());
   if(l.animate){
    const x=(t/duration%1*1.6-.8)*w;
    fill(ramp(c.createLinearGradient(x-size*.4,-size*.4,x+size*.4,0),[[0,'#ffffff00'],[.48,'#ffffffcb'],[.56,'#ffffffec'],[1,'#ffffff00']]));
   }
  }
  c.restore();
 });
}
export function decal(c,l,t,duration){
 if(NET[l.decal])return drawNet(c,l,t,duration);
 const fill=l.color,ink='#211941',white='#fffef8';
 c.save();c.scale(l.w/100,l.h/100);c.lineJoin='round';c.lineCap='round';
 const draw=(path,color,edge,width=2)=>{
  if(color){c.fillStyle=color;c.fill(path)}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(path)}
 };
 const circle=(x,y,r,color,edge,n)=>{const p=new Path2D();p.arc(x,y,r,0,tau);draw(p,color,edge,n)};
 const rect=(x,y,w,h,r,color,edge,n)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,color,edge,n)};
 const star=(x,y,r,color,edge)=>{
  const p=new Path2D();p.moveTo(0,-1);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;p.quadraticCurveTo((Math.cos(a)+Math.sin(a))*.12,(Math.sin(a)-Math.cos(a))*.12,Math.cos(a),Math.sin(a))
  }
  c.save();c.translate(x,y);c.scale(r,r);draw(p,color,edge,1.5/r);c.restore();
 };
 switch(l.decal){
  case 'burst':case 'scallop':{
   const p=new Path2D(),spike=l.decal==='burst';
   for(let j=0;j<360;j++){
    const a=j*tau/360,r=spike?(j%9?null:j%18?25+8*Math.sin(j):45+5*Math.cos(j)):45+3*Math.cos(a*12);
    if(r)p.lineTo(r*Math.cos(a),r*Math.sin(a));
   }
   p.closePath();
   if(spike)draw(p,fill,ink,1.25);
   else{
    c.save();c.translate(-3,3);draw(p,ink);c.restore();
    draw(p,ramp(c.createLinearGradient(0,-46,0,46),[[0,white],[.24,fill],[.66,fill],[1,ink]]),ink,1);
   }
   break;
  }
  case 'wash':c.fillStyle=ramp(c.createLinearGradient(0,-50,0,50),[[0,'#ffffff'],[.4,'#e9eaff'],[1,fill]]);c.fillRect(-50,-50,100,100);break;
  case 'seal':{
   circle(0,0,49,ramp(c.createLinearGradient(0,-50,0,50),[[0,'#e79832'],[.2,'#fff4be'],[.55,'#a65c1a'],[1,'#ffdf76']]),'#75432c',1);
   circle(0,0,44,ramp(c.createRadialGradient(-13,-20,0,0,0,45),[[0,'#ffffee'],[.38,fill],[.74,fill],[1,'#151224']]));
   break;
  }
  case 'ribbon':{
   const p=new Path2D('M-40 -46 C-43 10 -5 44 49 15 C9 74 -80 37 -40 -46Z');
   draw(p,ramp(c.createLinearGradient(-44,-33,32,37),[[0,'#ef14f5'],[.2,'#3229ef'],[.4,'#38f9ff'],[.55,'#55f426'],[.78,'#ffe624'],[1,fill]]));break;
  }
  case 'gleam':{
   circle(0,0,47,ramp(c.createRadialGradient(0,0,0,0,0,47),[[0,white],[.25,fill+'77'],[1,fill+'00']]));
   star(0,0,49,fill);c.rotate(.78);star(0,0,23,white);break;
  }
  case 'comet':{
   c.rotate(-.48);
   const p=new Path2D();p.ellipse(0,0,51,16,0,0,tau);
   draw(p,null,ink,6);draw(p,null,fill,3.4);
   star(-4,0,40,fill,ink);star(-4,0,25,white);star(31,-18,11,'#fff964',ink);
   break;
  }
  case 'disc':{
   const g=c.createConicGradient?c.createConicGradient(0,0,0):c.createLinearGradient(-45,0,45,0);
   ramp(g,[fill,'#affffa','#fff9f5','#ed8eec','#f8ffce',fill,'#fff','#86ecff','#ffbcdf',fill].map((k,i)=>[i/9,k]));
   const p=new Path2D();p.arc(0,0,46,0,tau);p.moveTo(9,0);p.arc(0,0,9,0,tau,true);
   draw(p,g,ink);circle(0,0,41,null,white,1);circle(0,0,17,null,ink,1.2);circle(0,0,13,null,white,3);
   star(24,-27,15,white,ink);break;
  }
  case 'cursor':{
   const p=new Path2D('M-31 -41 V31 L-14 15 L1 44 L17 35 L3 8 H30 Z');
   c.translate(6,4);draw(p,ink,ink,7);c.translate(-6,-4);draw(p,fill,ink,6);draw(p,null,white,2);
   star(20,-27,14,white,ink);break;
  }
  case 'signal':
   rect(-46,-46,92,92,18,ramp(c.createLinearGradient(0,-43,0,45),[[0,'#e5e9ff'],[.4,fill],[1,'#423a9d']]),white,3);
   for(let i=0;i<4;i++)rect(-31+i*17,16-i*14,11,14+i*14,1.5,white);
   break;
  case 'talk':{
   const p=new Path2D('M-36 -36 H36 Q47 -36 47 -25 V13 Q47 25 36 25 H16 L25 42 L-4 25 H-36 Q-47 25 -47 14 V-24 Q-47 -36 -36 -36 Z');
   c.translate(2,3);draw(p,ink,ink,3);c.translate(-2,-3);draw(p,fill,ink,2.5);
   for(const x of [-20,0,20])circle(x,-4,5,ink);break;
  }
  case 'twinkle':star(-9,-6,40,fill,ink);star(25,23,21,white,ink);star(30,-31,13,fill,ink);break;
  case 'face':
   circle(0,1,44,fill,ink,3);
   for(const x of [-17,17]){
    const p=new Path2D();for(let j=0;j<120;j++)p.lineTo(x+Math.cos(j*.12)*j*.1,-8+Math.sin(j*.12)*j*.1);
    draw(p,null,ink,2.7);
   }
   draw(new Path2D('M-23 13 Q0 41 24 12'),null,ink,4);break;
  case 'heart':{
   const p=new Path2D('M0 -18 V-28 H10 V-38 H34 V-28 H44 V-2 H34 V9 H24 V19 H14 V29 H5 V39 H-5 V29 H-14 V19 H-24 V9 H-34 V-2 H-44 V-28 H-34 V-38 H-10 V-28 H0 Z');
   draw(p,fill,ink,4);rect(-29,-27,12,9,0,white);rect(-34,-18,7,9,0,white);break;
  }
  case 'tape':
   rect(-47,-36,94,72,6,ink,white);rect(-42,-30,84,46,5,fill);
   rect(-34,-14,68,21,9,ink);for(const x of [-23,23])circle(x,-4,7,white,fill,3);
   rect(-8,-8,16,9,1,'#795237');rect(-27,22,54,7,1,fill);break;
  case 'flower':
   for(let i=0;i<8;i++)circle(30*Math.sin(i*tau/8),30*Math.cos(i*tau/8),15,fill,ink,2);
   circle(0,0,20,'#ffcf32',ink,2.5);for(const x of [-7,7])circle(x,-4,2.7,ink);
   draw(new Path2D('M-9 5 Q0 13 9 5'),null,ink,2);break;
 }
 c.restore();
}
