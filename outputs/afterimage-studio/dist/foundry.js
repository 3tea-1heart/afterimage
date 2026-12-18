// Bounds are the displacements of two cubic Bézier curves, in em.
export const flatMesh=[0,0,0,0,0,0,0,0];
export const meshStart=[.18,-.56,-.36,.15,-.14,.38,.54,-.08];
export const CASTS={
  opal:['贝壳镭射','#87fff5','#432082','wave',45,10],
  marquee:['霓虹灯管','#ff60bc','#420955','arch',50,8],
  velvet:['酒红鎏金','#e0214e','#340917','taper',-36,11],
  newsprint:['漫画网点','#ffe959','#10112d','slant',49,11],
  soda:['苏打浮冰','#37bdff','#1438a2','puff',52,9],
  bitmap:['数码条纹','#97ff50','#141948','flat',0,5]
};
export const KINETIC={domino:'逐字弹跳',typein:'终端打字',curtain:'百叶窗',shatter:'错位切片',sweep:'扫光显影'};
export function envelopeAt(mesh,u){
 const v=1-u;
 const at=i=>v*v*v*mesh[i]+3*v*v*u*mesh[i+1]+3*v*u*u*mesh[i+2]+u*u*u*mesh[i+3];
 const top=at(0),bottom=at(4);
 return [(top+bottom)/2,1+bottom-top];
}
export function validFoundry(l){
 if(l.mesh!==undefined&&(l.type!=='text'||!Array.isArray(l.mesh)||l.mesh.length!==8||
 l.mesh.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>.85||i<4&&1+l.mesh[i+4]-v<.19)))return false;
 if(l.textureId!==undefined&&(l.type!=='text'||typeof l.textureId!=='string'||!/^[\w-]{1,80}$/.test(l.textureId)))return false;
 if(l.phaseOffset!==undefined&&(l.type!=='text'||!Number.isFinite(l.phaseOffset)||Math.abs(l.phaseOffset)>100))return false;
 if(l.reverseTime!==undefined&&(l.type!=='text'||typeof l.reverseTime!=='boolean'))return false;
 return true;
}
const ids=new WeakMap();
let seq=0;
export function assetKey(img){
 if(!img)return 0;
 if(!ids.has(img))ids.set(img,++seq);
 return ids.get(img);
}
export function decorate(c,line,l,w,fill,edge,ramp){
 const s=l.fontSize,k=l.lettering,fg=l.color,ink=l.strokeColor;
 if(k==='opal'){
  edge('#fff7f8',3);fill(ramp(['#fff','#80faff','#ffadfc','#ffffaa',fg,'#8976ff','#fff','#ffb3df'],true));
  edge('#ffffff99',1.2);
 }
 if(k==='marquee'){
  edge(ink,11);edge(fg,7);edge('#fff3fc',3.2);fill(ink);edge(fg,1);
 }
 if(k==='velvet'){
  edge('#ffd553',6);edge('#fff7c4',3);
  fill(ramp(['#fff5a6',fg,'#730127',fg,'#ffac75']));
 }
 if(k==='soda'){
  edge('#cffbff',5);fill(ramp(['#f5ffff',fg,'#eaffff','#4599ff',fg,'#e8ffff']));edge('#ffffff',1.7);
 }
 if(k==='newsprint'||k==='bitmap'){
  const tile=typeof document==='undefined'?new OffscreenCanvas(24,24):document.createElement('canvas');
  tile.width=tile.height=24;
  const g=tile.getContext('2d');g.fillStyle=fg;g.fillRect(0,0,24,24);g.fillStyle=ink;
  if(k==='bitmap')for(let i=0;i<24;i+=8)g.fillRect(0,i,24,2);
  else{g.beginPath();g.arc(12,12,5,0,Math.PI*2);g.fill()}
  const pattern=c.createPattern(tile,'repeat'),ratio=s/280;
  pattern.setTransform(new DOMMatrix().scale(ratio));
  edge(k==='newsprint'?'#fff':'#082020',2);fill(pattern);
 }
 if(l.texture){
  const img=l.texture,pattern=c.createPattern(img,'repeat');
  const scale=Math.max(w/img.width,1.1*s/img.height);
  pattern.setTransform(new DOMMatrix().translate(-img.width*scale/2,-img.height*scale/2).scale(scale));fill(pattern);
 }
}
const breaker=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export function glyphs(s){
 return breaker?Array.from(breaker.segment(s),v=>v.segment):Array.from(s);
}
// Transform the completed line so that image fills and extrusion survive the reveal.
export function kinetic(c,source,W,H,line,width,s,mode,phase){
 const p=((phase/(2*Math.PI))%1+1)%1;
 const part=(x,y,w,h,dx,dy,sx=1,sy=1)=>{
  if(w<=0||h<=0||sx<=0||sy<=0)return;
  c.drawImage(source,x*source.width/W,y*source.height/H,w*source.width/W,h*source.height/H,
   x-W/2+dx,y-H/2+dy,w*sx,h*sy);
 };
 if(mode==='curtain'){
  for(let i=0;i<12;i++){
   const z=Math.min(1,2.6*(1-Math.cos(phase-i*.17))),w=W/12;
   part(i*w,0,w,H,w*(1-z)/2,0,z);
  }
 }else if(mode==='shatter'){
  for(let i=0;i<21;i++){
   const shift=Math.sin(phase*3+i*7)*Math.pow((1-Math.cos(phase))/2,5)*s*.46;
   part(0,i*H/21,W,H/21,shift,0);
  }
 }else if(mode==='sweep'){
  const z=Math.min(1,1.3*(1-Math.cos(phase+.55)));
  part(0,0,W*z,H,0,0);
  // Brighten just the passing strip, without painting over the page background.
  const center=W*(p*1.65-.26),band=W*.12;
  const baseOpacity=c.globalAlpha;c.save();
  c.filter='brightness(1.95) saturate(.45)';
  for(let i=0;i<12;i++){
   const x=center+band*(i/6-1),w=Math.min(z*W-x,band/6);
   if(x<0||x>W||w<=0)continue;
   c.globalAlpha=baseOpacity*Math.sin((i+.5)*Math.PI/12);
   part(x,0,w,H,0,0);
  }
  c.restore();
 }else{
  const chars=glyphs(line);
  if(chars.length>256){part(0,0,W,H,0,0);return}
  const sizes=chars.map(ch=>c.measureText(ch).width),total=sizes.reduce((a,b)=>a+b,0)||1;
  let x=0,advance=0;
  const count=Math.ceil(Math.min(1,p*1.6)*chars.length);
  for(let i=0;i<chars.length;i++){
   advance+=sizes[i];
   const end=i===chars.length-1?W:(W-width)*.5+advance*width/total;
   if(mode==='typein'&&i>=count)break;
   const a=mode==='domino'?Math.pow(Math.max(0,Math.cos(phase-i*.65)),4):0;
   part(x,0,end-x,H,0,-a*s*.34);x=end;
  }
  if(mode==='typein'&&count<chars.length){
   c.fillStyle='#ffffff';c.fillRect((count?x-W/2:-width/2),-s*.42,s*.045,s*.84);
  }
 }
}
