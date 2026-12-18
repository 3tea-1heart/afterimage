// Original vector graphics for the personal-homepage collection.
export const NET={
 link88:['友情链接','#85fe69',88/31,'LINK ME!','按钮 88x31 friends'],
 blinkie:['闪字签名档','#ff66b5',7.5,'SLEEPY CLUB','150x20 blinkies'],
 visits:['访问计数器','#3bffb3',3.8,'0001987','访客 counter'],
 building:['施工横幅','#ffda16',4.6,'施工中','工地 construction'],
 mailme:['邮件信封','#69e3fc',1.25,'','email'],
 guest:['留言簿','#fc88bc',1.23,'','访客 guestbook'],
 walkman:['音频面板','#8dff5c',3.1,'SIDE A','播放器 winamp'],
 statusbar:['下载进度','#37bafb',4.3,'LOADING','进度条 loading'],
 smile:['像素小猫','#fbb2de',1,'','猫咪 cat'],
 wing:['白色羽翼','#b1d8ff',2.25,'','翅膀 天使 wings'],
 redrose:['像素玫瑰','#ff316f',.78,'','花 rose'],
 orbitnet:['网格地球','#3cd8f3',1,'','www internet'],
 bubbleweb:['水晶爱心','#ff509f',1,'','心 heart'],
 chain:['金属锁链','#c2cadb',5,'','链条 分隔线'],
 starline:['流星分隔线','#ffff71',6.5,'','星星 闪光'],
 diskette:['软盘存档','#8187fb',1,'','save 磁盘']
};
const tau=2*Math.PI;
export function drawNet(c,l,t=0,duration=5){
 const k=l.decal,[,,aspect,caption]=NET[k],fg=l.color,black='#0f0c24',white='#fffdf7';
 const p=l.animate?t/duration%1:.12,angle=tau*p,beat=Math.sin(angle*3),unit=100*aspect;
 c.save();c.scale(l.w/unit,l.h/100);c.lineJoin='round';c.lineCap='round';
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const block=(w,h,col)=>box(-w/2,-h/2,w,h,col);
 const path=(a,col,edge,n=2)=>{
  const z=typeof a==='string'?new Path2D(a):a;
  if(col){c.fillStyle=col;c.fill(z)}
  if(edge){c.strokeStyle=edge;c.lineWidth=n;c.stroke(z)}
 };
 const oval=(x,y,w,h,col,edge,n,rot=0)=>{const z=new Path2D();z.ellipse(x,y,w,h,rot,0,tau);path(z,col,edge,n)};
 const line=(x,y,u,v,col,n=2)=>{c.strokeStyle=col;c.lineWidth=n;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
 const grad=(colors,h=100)=>{const g=c.createLinearGradient(0,-h/2,0,h/2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const text=(x,y,size,max,col,str=l.badge||caption)=>{
  c.fillStyle=col;c.font=size+'px "Fusion Pixel",monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,max);
 };
 const spark=(x,y,r,color)=>{c.save();c.translate(x,y);c.scale(r/50,r/50);path('M0 -50 Q4 -4 44 0 Q5 6 0 50 Q-4 4 -44 0 Q-4 -5 0 -50',color);c.restore()};
 const bevel=(w,h,base)=>{
  block(w,h,black);block(w-5,h-5,base);
  line(3-w/2,3-h/2,w/2-4,3-h/2,white,4);line(3-w/2,3-h/2,3-w/2,h/2-4,white,4);
  line(4-w/2,h/2-4,w/2-4,h/2-4,'#505369',5);line(w/2-4,4-h/2,w/2-4,h/2-4,'#505369',5);
 };
 switch(k){
 case 'link88':
  bevel(unit,100,grad(['#4845ae','#15104d',black]));
  for(let j=0;j<13;j++)line(-130,36,-93+j*19,6,fg,1.6);
  text(18,-6,53,196,fg);spark(-107,-13,21+beat*8,white);spark(114,21,13-beat*7,'#ff59e0');break;
 case 'blinkie':
  block(unit,100,black);block(unit-8,92,fg);block(unit-19,78,black);
  for(let i=0;i<37;i++)for(const y of [-43,43])box(-368+i*20,y-4,11,8,(i+Math.floor(p*10))%2?white:fg);
  text(0,0,65,568,beat>.25?white:fg);
  for(const x of [-326,326]){spark(x,0,29+beat*8,fg);spark(x,0,15,white)}break;
 case 'visits':{
  const str=Array.from(l.badge||caption).slice(0,12),w=(unit-15)/str.length;
  bevel(unit,100,'#9697a6');
  str.forEach((ch,i)=>{const x=-unit/2+8+i*w;box(x,-42,w-2,84,black);text(x+w/2,2,73,w-5,fg,ch);line(x,0,x+w,0,'#ffffff33')});
  box(-unit/2+10,-39,Math.max(4,(unit-20)*p),2,fg);break;
 }
 case 'building':
  block(unit,100,black);
  for(let i=0;i<11;i++){const x=i*40-227;path('M'+x+' 45 l22 -90 h22 l-22 90Z',fg)}
  block(305,78,black);text(0,0,59,279,beat>0?fg:white);break;
 case 'mailme':
  c.translate(0,beat*3);
  path('M-55 -32 H55 V38 H-55Z',grad([white,fg]),black,4);
  path('M-54 36 L0 -6 L54 36',null,black,3);
  path('M-54 -31 L0 12 L54 -31',white,black,3);
  oval(0,9,15,15,'#fb4180',black,2);text(0,9,20,24,white,'@');break;
 case 'guest':
  c.rotate(-.14);block(101,77,black);block(96,71,fg);
  box(-33,-31,75,61,white);for(let i=0;i<4;i++){box(-43,-25+i*16,17,5,black);box(-25,-21+i*12,52,2,'#8e84b6')}
  c.translate(24+beat*5,-6);c.rotate(.58);block(14,72,black);block(9,68,'#ffb71c');path('M-6 36 L0 47 L6 36Z',black);break;
 case 'walkman':
  bevel(unit,100,grad(['#404355','#1f2032','#656174']));box(-145,-37,124,74,'#061415');
  for(let j=0;j<13;j++){
   const h=2+Math.floor(3+3*Math.sin(j*.76+angle*4)+1.4*Math.cos(angle*5-j));
   for(let i=0;i<h;i++)box(-139+j*9,27-i*7,7,5,i>5?'#ff7b1f':fg);
  }
  text(59,-21,25,141,fg);
  for(let j=0;j<5;j++){box(-8+29*j,5,25,23,'#adb2bd');box(-7+29*j,5,24,2,white)}
  text(62,16,21,141,black,'|<  >  ||  #  >|');break;
 case 'statusbar':
  bevel(unit,100,'#b9babf');box(-201,-35,402,70,black);
  for(let i=0;i<Math.floor(23*(l.animate?p:.7));i++)box(-195+17*i,-30,14,60,fg);
  text(2,3,46,358,black);text(0,0,46,358,white);break;
 case 'smile':case 'redrose':{
  const rose=k==='redrose';
  const rows=rose?['  222 22  ',' 23212122 ','2132321222','2121222121',' 21222111 ','  111111  ','  45454   ','    4   45','55  4  54 ',' 45 4 44  ','  4444    ','    4     ','    4     ']:
  [' 11     11 ',' 121   121 ',' 122111221 ',' 133333331 ','13313331331','13313331331','13233133231',' 133131331 ','  1333331  ','   11111   '];
  const colors={'1':rose?'#860233':black,'2':fg,'3':rose?'#ffabaf':white,'4':'#117539','5':'#55e486'};
  if(!rose)c.translate(0,-3*beat);
  c.rotate(rose?.09*beat:0);const size=92/rows.length;
  rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(colors[v])box((i-row.length/2)*size,(j-rows.length/2)*size,size+.1,size+.1,!rose&&j===4&&beat>.85?white:colors[v])}));break;
 }
 case 'wing':
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.rotate(.08*beat);
   for(let i=4;i>=0;i--){
    c.save();c.rotate(i*.173);
    path('M5 13 Q8 -16 43 -19 Q78 -21 99 -43 Q94 -12 72 -4 Q38 11 5 13Z',grad([white,fg,white]),'#7373ac',1.7);
    path('M15 5 Q30 -11 74 -13',null,white,3);c.restore();
   }c.restore();
  }break;
 case 'orbitnet':
  oval(0,0,42,42,'#060331',fg,2);
  for(let i=0;i<6;i++)oval(0,0,42*Math.abs(Math.sin(angle+i*Math.PI/6)),42,null,fg,1.4);
  for(let j=-3;j<=3;j++){const w=Math.sqrt(42*42-j*j*100);line(-w,j*10,w,j*10,fg,1.3)}
  oval(0,0,53,12,null,'#ff7ccd',3,-.55);spark(31,-30,14+beat*4,white);break;
 case 'bubbleweb':{
  const heart='M0 45 C-101 -19 -22 -73 0 -24 C24 -73 101 -19 0 45Z';
  c.scale(.93+.06*beat,.93+.06*beat);path(heart,grad([white,fg,'#851254',fg]),'#fff0fb',3);
  oval(-23,-22,15,7,'#ffffffb8',null,1,-.6);spark(25,-7,15,white);break;
 }
 case 'chain':
  for(let i=0;i<7;i++){
   const x=(i-3)*67,h=i%2?10+beat*4:25;
   oval(x,0,39,h,null,black,18);oval(x,0,39,h,null,grad([white,fg,black,white,fg],68),13);oval(x,-2,39,h,null,'#ffffff99',2);
  }break;
 case 'starline':
  line(-310,0,310,0,fg,2);
  for(let j=-6;j<=6;j++){
   const r=13+26*(.5+.5*Math.cos(j*.88-angle*2));spark(j*49,0,r,fg);spark(j*49,0,r*.44,white);
  }break;
 case 'diskette':
  path('M-42 -45 H27 L43 -28 V44 H-42Z',fg,black,4);
  box(-26,-44,52,34,'#424252');box(-8,-43,32,31,'#d1d5db');box(6,-39,10,22,black);
  box(-32,-1,64,44,white);box(-32,32,64,10,'#fb4c73');text(0,15,21,59,black,'SAVE');spark(28,-24,10+beat*6,white);break;
 }
 c.restore();
}
