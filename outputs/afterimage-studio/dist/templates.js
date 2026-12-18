import {NET} from './dialup.js';
import {displayHeight,WORD} from './poster.js';
import {buildChain,PRESETS,makeEffect} from './engine.js';
export const TEMPLATES=[
 ['crimson','绯红画报','轮播三连 · 4:5 时装编辑部'],['panorama','沿途通信','轮播三连 · 1:1 横跨全景'],
 ['bass','低频节','瑞士网格 · 音乐节海报'],['flute','折射展','长虹玻璃 · 艺术展讯'],
 ['photocopy','地下印社','双版错印 · 独立杂志'],['nightstory','深夜动态','9:16 社交故事 · 字符海报'],
 ['scrapbook','昨日纸片','纸张撕边 · 旅行剪贴'],['lookbook','慢速穿行','4:5 造型画册 · 照片拼版'],
 ['homepage','我的赛博小窝','星空主页 · 友情链接与计数器'],['offline','离线留言','非主流空间 · 玫瑰与羽翼'],
 ['warez','装机宝典','电脑城光盘 · 速递专刊'],['sodaPop','奶油贴纸机','粉彩相纸 · 大头贴'],
 ['knockout','影像切片','照片填字 · 实验字形'],['afterdark','午夜电台','论坛签名档 · 音频面板'],
 ['easy','妙笔生花','幻灯片 · 飞字与三联影印'],['rally','街头大赛','桃红拼贴 · 漫画爆炸框'],
 ['vesper','夜刊','哥特刊头 · 满版摄影'],['parade','文字游行','双色字带 · 循环走马灯'],
 ['mixdisc','随身听 2002','银蓝视窗 · 迷你播放器'],['neonflyer','千禧派对','镭射艺术字 · 音乐传单'],
 ['linkloss','等你上线','雪夜信号 · 像素短信'],['diary','夹页来信','横线纸张 · 贴纸剪报'],['nightbus','夜行车票','热敏纸 · 检票联'],['sender','发送失败','荧光屏 · 错误报告'],['bloom','花火图谱','网格 · 双色展览海报'],['eva','终幕 / 大字宣言','朱红日轮 · 黑底宋体'],['post','一条影像动态','社交帖子 · 图片居中'],['memory','Best memories 2008','旧相册 · 底部题签'],['phone','未发送的短信','绿色液晶屏 · 图片与文字'],['game','存档点 1998','古早游戏 · 像素对白'],['millennium','千禧街角','蓝调画册 · 双色题签'],['album','独立专辑 / SIDE A','黄黑双色 · 独立唱片'],['collage','剪贴日记','照片拼贴 · 胶带与纸签']];
export const PATCHES=[['rarecard','珍藏卡框'],['quest','任务提示条'],['savepoint','动态存档信标'],['embers','漂浮火星贴纸'],['pixelbot','像素机器人'],['starbadge','闪烁稀有徽章'],['dialog','RPG 对话框'],['window','经典系统窗口'],['selection','蓝色选区贴纸'],['frame','拍立得相框'],['filmframe','电影画框']];
export function composeTemplate(key,source,make,animated=false){
 const layers=[],effects=[];let W=1200,H=1200,bg='#eee9de';
 const shape=(name,x,y,w,h,color,extra={})=>{const l=make('shape',{name,x,y,w,h,color,shape:'rect',...extra});layers.push(l);return l};
 const text=(content,x,y,w,size,color='#252525',extra={})=>{const l=make('text',{name:content.slice(0,24),content,x,y,w,h:size*2,fontSize:size,font:'sans-serif',weight:700,color,stroke:0,strokeColor:'#000000',layout:'normal',animate:false,wrap:true,lineHeight:1.15,...extra});if(WORD[l.lettering])l.h=displayHeight(l);layers.push(l);return l};
 const photo=(x,y,w,h,look,extra={})=>{if(!source)return;const l=make('image',{...source,keyframes:undefined,quad:undefined,crop:undefined,brushMask:undefined,groupId:undefined,player:undefined,selection:undefined,shadow:0,blend:'source-over',id:crypto.randomUUID(),name:'照片 · 可替换',x,y,w,h,fit:'cover',rotation:0,opacity:100,hidden:false,locked:false,timing:undefined,motion:undefined,mask:undefined,...extra});layers.push(l);const p=PRESETS.find(p=>p.name===look);if(p)effects.push(...buildChain(p).map(e=>({...e,target:l.id})));return l};
 const mono={font:'monospace',weight:400,wrap:false},title={font:'serif',wrap:false,weight:900};
 const ink='#161817',paper='#f5f0df',red='#f14c2f',blue='#173d9b';
 const rule=(x,y,w,color,h=2)=>shape('界线',x,y,w,h,color);
 const dot=(x,y,d,color,name='圆点')=>shape(name,x,y,d,d,color,{shape:'circle'});
 const tag=(str,x,y,w,size,c,align='center')=>text(str,x,y,w,size,c,{...mono,align});
 const fx=(layer,type,params={},colors={})=>{
   if(!layer)return;
   const e=makeEffect(type);Object.assign(e.params,params);
   effects.push({...e,target:layer.id,...colors});
 };
 const breathe=(l,dx,dy,scale=100,rotation=0)=>{
   if(animated&&l)l.motion={enabled:true,dx,dy,scale,rotation};
 };
 const moveFx=(l,type,params)=>{if(animated)fx(l,type,params)};
 const decal=(name,x,y,w,color,rotation=0,h=w)=>shape(name,x,y,w,h,color,{decal:name,rotation});
 const display=(s,x,y,w,size,color,ink,style,extra={})=>text(s,x,y,w,size,color,{weight:900,strokeColor:ink,depth:12,lettering:style,wrap:false,animate:animated,...extra});
 const web=(k,x,y,w,badge='',rotation=0,color=NET[k][1])=>shape(NET[k][0],x,y,w,w/NET[k][2],color,{decal:k,rotation,animate:animated,badge:badge||NET[k][3]||undefined});
 const px=(s,x,y,w,size,color,extra={})=>text(s,x,y,w,size,color,{fontFamily:'Fusion Pixel',weight:400,wrap:false,...extra});
 const condensed=(s,x,y,w,size,color,extra={})=>text(s,x,y,w,size,color,{fontFamily:'Anton',weight:400,wrap:false,...extra});
 const kinetic=(mode,phaseOffset=0)=>({animate:animated,textMotion:mode,phaseOffset});
 const split=(img,type,detail,amount=100,color,color2)=>fx(img,type,{amount,detail,speed:animated?1:0},color?{color,color2}:{});
 if(key==='crimson'){
  W=3240;H=1350;bg='#f3eae0';
  const vermilion='#ce152b',milk='#fff5dd';
  shape('封面',540,675,1080,1350,vermilion);
  photo(1060,697,1590,926);
  const crop=photo(2576,677,1080,1348,null,{crop:{x:30,y:25,zoom:1.7}});
  fx(crop,'duotone',{amount:100},{color:'#380319',color2:'#ff5740'});
  shape('隔页',2112,902,308,896,vermilion);
  condensed('RED',429,355,836,531,milk,kinetic('sweep',21));
  text('绯红画报',542,1227,960,100,milk,{...title,align:'left'});
  tag('NO. 03     /     VISUAL ESSAY',1584,126,888,43,ink);
  rule(1591,181,864,ink,5);
  text('VOLUME',2002,690,1124,123,milk,{...title,rotation:90});
  tag('02     A STUDY IN COLOUR',1563,1241,875,44,ink);
  text('Rouge',2639,695,926,295,milk,{fontFamily:'Lobster',weight:400,rotation:-12,wrap:false,...kinetic('ripple')});
  tag('AFTERIMAGE EDITIONS       III',2671,1218,810,43,milk);
 }else if(key==='panorama'){
  W=3240;H=1080;bg='#eaede2';
  const paper='#f6f3e1',teal='#133945';
  const p=photo(1620,551,3240,794);
  fx(p,'duotone',{amount:57},{color:'#142850',color2:'#ffe2a4'});
  for(let j=0;j<3;j++){
   tag('FIELD NOTES     /     0'+(j+1),540+j*1080,79,965,48,teal);
   rule(540+j*1080,124,924,teal,3);
   tag(['出发     /     DEPART','经过     /     PASS BY','抵达     /     ARRIVE'][j],540+j*1080,1013,940,49,teal);
  }
  for(let j=0;j<3;j++)text(['沿','途','见'][j],540+j*1080,558,926,520,paper,{...title,...kinetic('stretch',j*25)});
  shape('贯穿红线',1620,755,3400,10,'#ff4324',{rotation:-5});
  for(let j=0;j<3;j++)dot(540+j*1080,850-j*95,62,'#ff4324');
 }else if(key==='bass'){
  W=1080;H=1450;bg='#ff481c';
  const dark='#181419';
  condensed('BASS',365,255,692,402,dark,{...kinetic('stretch'),textScaleX:.84});
  text('低频节',878,125,335,90,dark,{...title});
  tag('21—23 / JUN',879,241,353,41,dark);
  tag('HALL  04',889,328,325,47,dark);
  rule(540,454,980,dark,8);
  const p=photo(540,834,978,683);split(p,'typeGrid',64,100,'#12141b','#ff7240');
  for(let j=0;j<8;j++){
   const ring=shape('声波',345+j*50,834,513,513,'#f4f0d6',{shape:'circle'});
   shape('声波内环',345+j*50,834,484,484,dark,{shape:'circle'});
  }
  dot(692,834,164,'#ff4718');
  rule(540,1208,980,dark,8);condensed('FREQUENCY',468,1317,861,162,dark,{...kinetic('shatter')});
  tag('LIVE',938,1329,166,41,dark);
 }else if(key==='flute'){
  W=1080;H=1350;bg='#e0ebfc';
  const dark='#0d2657';
  const p=photo(540,610,984,855);
  fx(p,'duotone',{amount:84},{color:'#08134a',color2:'#beeffa'});
  split(p,'ribLens',22,96);
  text('折 射 展',520,253,985,189,dark,{...title});
  text('Refraction',494,935,884,193,'#f3ff7a',{fontFamily:'Lobster',weight:400,rotation:-9,wrap:false,...kinetic('ripple')});
  tag('LIGHT     AND     MATERIAL',400,76,710,37,dark,'left');
  dot(958,77,63,'#334cfa');
  rule(540,1116,978,dark,4);
  text('光的物理练习',366,1197,612,73,dark,{...title,align:'left'});
  tag('09 / 12 — 10 / 08',811,1203,449,36,dark);
  tag('GALLERY 02    /    OPEN DAILY  10:00 — 18:00',542,1283,990,32,dark);
 }else if(key==='photocopy'){
  W=1080;H=1400;bg='#f8ebcb';
  const navy='#122470',scarlet='#e23823';
  const p=photo(540,677,1004,909);
  split(p,'pressDuplex',36,100,navy,scarlet);
  condensed('OFF PRINT',525,161,1045,242,navy,{...kinetic('curtain',35)});
  decal('burst',844,434,376,scarlet,8,328);
  text('独立刊',844,436,286,76,paper,{...title,rotation:-11});
  shape('印章',431,1030,956,198,scarlet,{rotation:-11});
  text('地下印社',420,1037,819,169,paper,{...title,rotation:-11,...kinetic('domino')});
  rule(538,1216,978,navy,7);
  tag('DUPLICATOR     /     TWO COLOURS',537,1276,973,46,navy);
  tag('VOL.  07     +     HAND PRINTED     +     200 COPIES',538,1354,990,31,navy);
 }else if(key==='nightstory'){
  W=1080;H=1920;bg='#0c1722';
  const lime='#ceff63';
  const p=photo(540,901,1080,1417);
  split(p,'typeGrid',68,85,'#150f2b','#73ffea');
  tag('NIGHT LOG                02:48',539,107,973,48,lime);
  for(let j=0;j<4;j++)rule(146+j*263,37,239,j===0?lime:'#708287',6);
  for(let j=0;j<3;j++)condensed(['OUT','OF','OFFICE'][j],538,500+j*363,988,351,lime,{...kinetic('shatter',j*18)});
  px('今天不回消息',534,1712,975,122,lime,{...kinetic('typein',28)});
  rule(542,1810,943,lime,3);tag('DO NOT DISTURB     /     00:00 — 06:00',533,1859,969,35,lime);
 }else if(key==='scrapbook'){
  W=1080;H=1350;bg='#efeadc';
  const rust='#a32920';
  tag('POSTCARD     /     06',306,82,532,39,rust);
  rule(540,139,955,rust,3);
  shape('深色纸背',542,650,904,883,'#706250',{rotation:-6});
  shape('相纸边缘',558,644,905,880,'#fffdf2',{rotation:-4});
  const p=photo(553,600,823,709,null,{rotation:-4});split(p,'tornLight',66,100,'#262321','#fff5d7');
  shape('和纸胶带',721,204,426,110,'#e3c687',{rotation:17,opacity:84});
  text('Yesterday',493,1008,890,167,rust,{fontFamily:'Lobster',rotation:-8,weight:400,wrap:false,...kinetic('swing')});
  text('昨日纸片',305,1207,510,99,ink,{...title});
  tag('KEEP IN TOUCH',801,1229,440,43,rust);
 }else if(key==='lookbook'){
  W=1080;H=1350;bg='#eee9df';
  text('Passage',543,144,978,222,ink,{...title,weight:400,...kinetic('stretch')});
  rule(540,278,983,ink,4);
  photo(356,773,620,908);
  const p=photo(877,547,312,456,null,{crop:{x:83,y:35,zoom:2}});fx(p,'duotone',{amount:100},{color:'#172331',color2:'#eae5d6'});
  photo(877,1024,312,406,null,{crop:{x:24,y:65,zoom:2.3}});
  tag('LOOK  06',201,1287,333,44,ink);text('慢速穿行',848,1283,378,64,ink,{...title});
 }else if(key==='homepage'){
  W=1440;H=1120;bg='#100738';
  const pink='#ffaff1',aqua='#68fff5',snow='#fff6fc';
  shape('旧浏览器',720,560,1376,1056,'#d4cdf3');
  shape('网页底色',720,600,1356,956,'#150640');
  shape('标题栏',720,77,1356,70,'#3730bb');
  px('★  HOME.EXE    /    访客模式',403,78,648,36,snow,{align:'left'});
  px('—  □  ×',1292,78,184,40,snow);
  web('orbitnet',203,267,193);web('mailme',1220,266,181,'',14);
  display('我的赛博小窝',715,250,970,124,aqua,'#6716a7','opal',{textMotion:'domino',envelope:'arch',bend:52});
  web('starline',717,382,926);
  shape('相片外框',864,672,931,497,pink);
  const pic=photo(864,672,914,480);fx(pic,'pixel',{size:4});fx(pic,'duotone',{amount:62},{color:'#241768',color2:'#ffc9db'});
  px('站 长 简 介',231,462,285,40,pink);
  web('smile',227,584,166);
  web('guest',143,752,140,'',-9);web('diskette',293,756,113,'',9);
  px('留言簿 / 收藏',222,868,286,33,aqua);
  web('blinkie',866,871,621,'WELCOME TO MY WORLD');
  web('link88',217,994,249,'LINK ME!');
  web('building',573,995,358,'建设中');
  px('第',838,997,54,38,snow);web('visits',1040,995,310,'0001999');px('位访客',1282,997,161,37,snow);
 }else if(key==='offline'){
  W=1200;H=1500;bg='#170d18';
  const rose='#f34c83',soft='#f5e2ea';
  shape('相纸',600,616,1030,994,'#eee3da',{rotation:-4});
  const pic=photo(600,607,992,950,null,{rotation:-4});fx(pic,'duotone',{amount:84},{color:'#100b25',color2:'#fcc7da'});fx(pic,'vignette',{amount:52,size:56});
  web('chain',600,126,1160,'',-5);
  display('Offline',563,253,970,225,rose,'#370418','velvet',{fontFamily:'UnifrakturCook',weight:700,rotation:-7,envelope:'flat',textMotion:'sweep',phaseOffset:19});
  web('redrose',1022,373,214,'',19);
  web('wing',590,1027,1060);web('bubbleweb',590,1001,223);
  display('离线留言',598,1195,1014,181,'#ff72ad','#500f36','marquee',{envelope:'flat',textMotion:'shatter'});
  px('你走以后，主页还在下雪。',580,1364,988,43,soft,{animate:animated,textMotion:'typein',phaseOffset:30});
  web('blinkie',603,1450,418,'LAST SEEN  02:17');
 }else if(key==='warez'){
  W=1120;H=1420;bg='#1523b0';
  shape('刊头',560,105,1120,210,'#fbe915');
  px('超值珍藏版',244,100,445,73,'#fc260c');
  tag('PC  /  DATA  VOL.8',834,100,499,38,ink);
  const pic=photo(560,687,1120,954);fx(pic,'halftone',{size:6,amount:80},{color:'#10096f',color2:'#5897fe'});
  decal('disc',502,756,878,'#9677ff',-20);
  display('装机宝典',545,355,1060,221,'#fcf219','#131547','newsprint',{rotation:-6,textMotion:'domino'});
  display('POWER',536,739,1050,225,'#82ffd7','#1a0c62','steel',{fontFamily:'Anton',rotation:-15,textMotion:'shatter'});
  decal('burst',898,979,432,'#ffea00',8,378);
  text('8 合 1',899,963,354,93,'#f62819',{rotation:11,wrap:false});
  web('statusbar',481,1194,839,'INSTALLING');
  px('即插即用   /   免安装   /   附赠壁纸',561,1341,1068,46,'#ffffff');
 }else if(key==='sodaPop'){
  W=1120;H=1410;bg='#ffd6f3';
  for(let i=0;i<11;i++)shape('条纹纸',52+i*101,705,48,1410,'#ffb7d9');
  shape('贴纸底',551,704,930,1178,'#ff69ae',{rotation:5});
  shape('相纸',557,689,934,1176,'#fff9e7',{rotation:-5});
  const pic=photo(551,680,850,934,null,{rotation:-5});fx(pic,'duotone',{amount:64},{color:'#8053bb',color2:'#fff2d7'});
  for(const [x,y] of [[328,410],[811,774],[637,955],[230,803]])breathe(decal('gleam',x,y,112,'#fffed9',12),4,-5,45,32);
  display('Soda Pop!',526,220,1044,185,'#76e5ff','#304d9c','soda',{fontFamily:'Lobster',weight:400,envelope:'path',bend:46,textMotion:'domino',rotation:-6});
  web('bubbleweb',932,356,218,'',12);
  web('smile',173,1000,223,'',-10);
  decal('flower',943,1025,218,'#fff866',12);
  display('贴 纸 俱 乐 部',564,1188,893,104,'#ec478f','#70144d','mint',{rotation:-6,envelope:'wave',textMotion:'ripple'});
  web('starline',554,1320,636,'',-4,'#ffffff');
 }else if(key==='knockout'){
  W=1200;H=1400;bg='#efede3';
  const pic=photo(600,943,1088,613);
  tag('AFTERIMAGE     /     PHOTO TYPE STUDY',480,70,840,34,ink,'left');
  dot(1100,70,64,'#fc4915');
  rule(600,123,1088,ink,6);
  display('FRAME',585,429,1100,367,'#22284e','#17151a','bitmap',{textureId:pic?.id,fontFamily:'Anton',weight:400,depth:2,envelope:'mesh',mesh:[.06,-.23,.17,-.1,-.06,.16,-.16,.07],bend:100,textMotion:'curtain',phaseOffset:37});
  shape('朱红签条',938,675,440,112,'#fd4c20',{rotation:-8});
  px('影 像 切 片',938,675,403,55,ink,{rotation:-8});
  rule(600,1290,1088,ink,5);
  tag('01 / 05                         EXPOSURE',593,1340,1070,37,ink);
 }else if(key==='afterdark'){
  W=1600;H=720;bg='#0b1013';
  const green='#baff39';
  const pic=photo(1067,356,1010,638);fx(pic,'duotone',{amount:88},{color:'#0e0e30',color2:'#98bebb'});fx(pic,'grain',{amount:10,speed:0});
  shape('黑色面板',353,354,631,637,'#10102b');
  web('walkman',362,380,530,'FM 100.7');
  display('MIDNIGHT',473,154,900,139,green,'#17143c','bitmap',{fontFamily:'Anton',weight:400,textMotion:'shatter'});
  px('午夜电台   /   现在收听',359,567,648,48,green,{animate:animated,textMotion:'typein',phaseOffset:40});
  web('blinkie',1094,583,727,'ON AIR   /   00:00 - 05:00',0,green);
  web('orbitnet',1435,162,203);
  rule(800,23,1542,green,5);rule(800,689,1542,green,5);
 }else if(key==='easy'){
  W=1400;H=990;
  decal('wash',700,495,1400,'#3434ff',0,990);
  shape('荧光黄',248,495,248,990,'#fff823');
  shape('荧光绿',418,495,175,990,'#7dff49');
  shape('套印线',92,495,2,906,ink);
  rule(145,42,108,ink);rule(145,948,108,ink);
  breathe(decal('burst',573,397,644,'#fff74c',-11,485),0,0,107,6);
  decal('ribbon',300,757,492,'#ea2549',0,433);
  display('设计',313,259,568,192,'#69ffff','#ba196b','mint',{italic:true,rotation:-18,textMotion:'swing'});
  display('design',1010,269,713,190,'#090518','#56ccca','triple',{font:'serif',weight:400,depth:9,textMotion:'stretch'});
  display('今天',539,454,475,158,'#ffcf5f','#504330','bullion',{italic:true,rotation:-8,bend:34,textMotion:'swing'});
  display('妙笔生花',789,659,1112,222,'#f72a1e','#50050a','inferno',{font:'serif',rotation:-8,depth:19,direction:66,bend:54,textMotion:'ripple'});
  for(const [x,y,r] of [[389,128,114],[272,800,150],[469,639,120],[1139,680,154],[950,251,94],[709,764,85]])
   breathe(decal('gleam',x,y,r*.68,'#ffffff',16),0,0,50,40);
 }else if(key==='rally'){
  H=1450;bg='#eb4992';
  shape('彩条',842,1020,854,401,'#ffe819',{rotation:-5});
  shape('斜纹',862,1038,826,402,'#fa6519',{rotation:-5});
  decal('burst',903,333,829,'#ffae15',11,698);
  shape('相框',885,350,415,432,paper,{rotation:9});
  photo(887,338,388,375,null,{rotation:9});
  display('SUNDAY',343,115,641,106,'#fff16b','#361327','steel',{fontFamily:'Bungee',rotation:-8,bend:0});
  display('街头',331,352,638,249,'#ff8123','#392129','check',{rotation:-9,textMotion:'swing'});
  breathe(decal('burst',278,672,714,'#ffac04',0,671),6,0,104,9);
  display('碰!',269,633,465,200,'#02edff','#1b1625','mint',{rotation:-14,textMotion:'stretch'});
  for(let i=0;i<4;i++)decal('seal',548+i*149,690,244,'#317856');
  display('乒乓大赛',780,698,769,155,'#ffdc37','#36181f','bullion',{envelope:'flat',textMotion:'ripple'});
  decal('scallop',777,917,621,'#3268c3',-6,243);
  text('FREE ENTRY',772,912,591,93,'#fffbd1',{fontFamily:'Anton',rotation:-6,wrap:false});
  photo(225,1167,341,401,null,{rotation:-8});
  display('一周年',777,1136,735,187,'#61dda6','#19362d','jade',{rotation:-6,textMotion:'stretch'});
  decal('seal',1074,1018,217,'#fe3658');text('秘',1074,1018,170,107,'#ffffff');
  tag('PING PONG CLUB   /   14:00 — 19:00',770,1324,800,34,ink);
  rule(779,1362,730,ink,6);
 }else if(key==='vesper'){
  H=1540;bg='#18161a';
  photo(600,763,1124,1216);
  shape('报头',600,182,1124,265,'#edead7');
  text('Vesper',600,162,1060,194,'#160f19',{fontFamily:'UnifrakturCook',wrap:false,animate:animated,textMotion:'stretch'});
  rule(600,268,1072,ink,4);tag('DAILY EDITION        NO. 097        MIDNIGHT PRESS',600,291,1045,24,ink);
  dot(949,1149,365,'#f74420');
  text('夜刊',947,1133,341,130,'#151117',{...title,rotation:-12});
  text('Nightfall',440,1240,832,180,'#fbf8df',{fontFamily:'Lobster',weight:400,rotation:-10,wrap:false,animate:animated,textMotion:'ripple'});
  rule(600,1419,1124,paper);tag('THE CITY AFTER DARK                     VOL. 01',600,1466,1108,36,paper);
 }else if(key==='parade'){
  H=1460;bg='#d8fd38';
  const black='#151316',acid='#d8fd38';
  text('PARADE',596,224,1168,311,black,{fontFamily:'Anton',weight:400,wrap:false,animate:animated,textMotion:'stretch'});
  photo(600,828,1076,838);
  for(let j=0;j<3;j++){
   const rotation=[-8,7,-8][j],y=[565,783,1001][j];
   shape('横幅',600,y,1500,159,j%2?acid:black,{rotation});
   text(j%2?'文字游行   文字游行   文字游行':'MOVE   MOVE   MOVE   MOVE',600,y,1480,117,j%2?black:acid,{fontFamily:'Anton',wrap:false,rotation,animate:animated,textMotion:'scroll',cycles:j+1});
  }
  rule(600,1302,1076,black,7);
  text('FESTIVAL OF TYPE',333,1362,570,68,black,{fontFamily:'Anton',wrap:false});
  tag('FRI—SUN    10  /  24',914,1362,485,33,black);
 }else if(key==='mixdisc'){
  W=1200;H=1320;bg='#cdd9fc';
  const rim='#152d80',chrome='#f6ffff',silver='#a8bdef';
  shape('播放器外壳',600,642,1112,1156,rim);
  shape('银色斜面',600,642,1102,1146,chrome);
  shape('播放器面板',600,642,1088,1132,silver);
  shape('蓝色标题栏',600,120,1088,88,'#2f5dc5');
  tag('AFTERIMAGE   /   Media Player',488,118,790,35,chrome,'left');
  tag('—  □  ×',1006,116,224,41,chrome);
  shape('播放底板',600,563,1050,763,'#10152c');
  const pic=photo(600,548,1016,694);fx(pic,'lostTV',{detail:25,amount:65,speed:animated?1:0});
  display('ON REPEAT',596,788,940,112,'#2670c7','#11205b','chrome',{fontFamily:'Impact'});
  rule(599,980,1024,rim,8);rule(283,980,392,'#50f9f7',8);
  breathe(dot(479,980,30,chrome),414,0);
  dot(161,1091,151,rim);dot(161,1091,139,chrome);dot(161,1091,129,'#3663c1');tag('▶',168,1090,120,51,chrome);
  tag('01    /    循环播放',531,1063,503,37,rim,'left');tag('02:14    ━━━━━━━━   04:50',605,1127,650,31,rim,'left');
  breathe(decal('disc',1010,1098,164,'#6667ee',-9),0,0,100,42);
  tag('STEREO        44.1 kHz        ●        AFTERIMAGE  FM',600,1265,1100,25,rim);
 }
 if(key==='neonflyer'){
  W=1120;H=1420;bg='#e8ff37';
  const black='#15102e',rose='#ea2193';
  shape('内页',560,710,1056,1356,black);
  const pic=photo(560,659,1010,984);fx(pic,'discFoil',{detail:54,amount:82,speed:animated?1:0});
  tag('MIDNIGHT   /   DANCE CLUB       ★       SAT.   02 AUG.',560,95,1040,30,'#e8ff37');
  display('千禧派对',541,364,958,203,rose,black,'laser',{rotation:-10});
  display('FEEL THE BEAT',550,979,1012,132,'#ff5528',black,'soleil',{rotation:-9,fontFamily:'Impact',textScaleX:.85});
  breathe(decal('face',891,659,238,'#ffe833',14),0,-36,107,-14);
  breathe(decal('comet',239,689,270,'#ff51af',-10),12,-26,96,14);
  decal('twinkle',959,207,117,'#fffce4');
  tag('OPEN 23:00',289,1235,456,55,'#ff70c8','left');
  tag('舞池尽头见',804,1235,490,53,'#e8ff37','right');
  rule(560,1300,977,'#e8ff37',3);
  tag('REMIX EDITION      +      SYNTH POP      +      ALL NIGHT LONG',560,1341,998,25,'#f8f6ff');
 }
 if(key==='linkloss'){
  W=1440;H=960;bg='#11112a';
  const pic=photo(720,464,1440,760);fx(pic,'lostTV',{speed:animated?1:0,detail:46,amount:93});
  moveFx(pic,'scanWeft',{amount:16});
  tag('CH  08    •    SEARCHING',381,42,680,25,'#c1c3fb','left');
  tag('SP     00 : 08 : 17',1141,42,514,25,'#c1c3fb','right');
  breathe(decal('signal',1165,274,134,'#7874ee',6),0,-28,108);
  tag('Where are you?',720,678,1250,77,'#f7f8ff').glow=16;
  text('「信号不好，再说一遍吧。」',720,778,1300,42,'#e3e5fa',{weight:500});
  tag('▸  PLAY      /      STILL WAITING',435,900,774,32,'#bfc5ff','left');
  for(let k=0;k<15;k++)breathe(shape('缓冲格',950+32*k,900,26,21,k<6?'#9495ff':'#4a4b65'),0,0,100+k*6);
 }
 if(key==='diary'){
  W=1100;H=1360;bg='#f9f4eb';
  for(let n=0;n<22;n++)rule(550,92+n*57,1100,'#a2bcc6',1.8);
  shape('页边线',111,680,2,1360,'#dca19a');
  tag('SUN   /   16:38',348,64,393,33,'#584453','left');
  tag('A LETTER TO YOU',823,64,418,27,'#584453','right');
  shape('相纸阴影',570,537,857,707,'#c8bdba',{rotation:-5});
  shape('相纸',562,525,857,707,'#fffefc',{rotation:-5});
  const pic=photo(559,493,811,604,null,{rotation:-5});
  fx(pic,'toner',{amount:43,detail:43,speed:0},{color:'#432c41',color2:'#f9dabb'});
  tag('I was here,  so were you.',591,828,789,30,'#584453').rotation=-5;
  shape('半透明胶带',528,168,322,72,'#ffdd8b',{rotation:5,opacity:82});
  breathe(decal('flower',910,839,197,'#a4c957',13),-8,-15,102,25);
  display('见字如面',501,1030,738,131,'#ed709c','#642643','bubble',{rotation:-4});
  text('我们都曾路过同一个夏天。',559,1189,843,43,'#4a4658',{font:'serif',weight:500,rotation:-2});
  decal('heart',956,1250,92,'#f45985',11);
 }
 if(key==='nightbus'){
   W=1600;H=800;bg='#f0e4cb';
   const dark='#213439',orange='#c04e30';
   const pic=photo(584,386,1100,510);
   fx(pic,'pressDuplex',{detail:24,amount:96,speed:animated?1:0},{color:orange,color2:dark});
   tag('NIGHT SERVICE   /   ONE WAY',400,73,730,34,dark,'left');
   tag('01    24:00',954,73,362,37,orange,'right');
   for(let n=0;n<12;n++)shape('裁切线',1176,32+66*n,3,21,dark);
   text('去往无人车站',410,709,750,78,dark,{...title,align:'left'});
   tag('NO. 083719',912,718,422,38,dark,'right');
   text('夜行',1386,106,344,124,orange,title);
   rule(1386,218,326,dark,4);
   tag('PLATFORM',1386,272,320,38,dark);
   text('07',1386,406,338,215,dark,{wrap:false});
   for(let i=0;i<28;i++)shape('条码',1233+11.2*i,602,i%3===0?7:i%5===0?5:2,114,dark);
   tag('KEEP THIS TICKET',1386,707,320,28,dark);
 }
 if(key==='sender'){
   W=1400;H=1080;bg='#16181e';
   const mint='#c7ff8d',pic=photo(700,515,1296,750);
   fx(pic,'duskBits',{amount:94,detail:22,speed:animated?1:0},{color:'#11172b',color2:mint});
   moveFx(pic,'scanWeft',{amount:52});
   tag('AF://UNDELIVERED',430,76,755,42,mint,'left');
   tag('TX   0 / 1',1136,76,412,32,mint,'right');
   shape('警告窗口',700,521,710,238,'#16181e');
   shape('标题栏',700,423,710,58,mint);
   tag('TRANSMISSION ERROR',588,425,452,31,ink,'left');
   text('×',1010,422,62,48,ink);
   text('信号消失在这里。',700,546,660,71,mint,{font:'monospace'});
   tag('> RETRY',208,978,302,48,mint,'left');
   breathe(shape('终端光标',308,977,24,54,mint),16,0,70);
   tag('LAST SEEN  /  03:17',1020,978,650,32,mint,'right');
 }
 if(key==='bloom'){
   W=1200;H=1500;bg='#212042';
   const sun='#ffc85f',lime='#d4e1fa',pic=photo(600,642,1070,838);
   fx(pic,'duotone',{amount:95},{color:'#232048',color2:'#c799bf'});
   moveFx(pic,'riverLights',{detail:58,amount:74});
   tag('EXHIBITION    /    06',405,104,680,38,lime,'left');
   tag('20:00  —  23:00',918,104,432,32,lime,'right');
   for(let n=0;n<18;n++){
    const a=n*Math.PI/9,r=180;
    const ray=shape('放射线',857+Math.cos(a)*r,523+Math.sin(a)*r,140,5,sun,{rotation:n*20});
    breathe(ray,Math.cos(a)*30,Math.sin(a)*30,80);
   }
   dot(857,523,114,sun);
   text('花火圖譜',602,1218,1100,240,sun,{...title,textScaleX:1.05});
   rule(600,1370,1070,lime);
   tag('THE ATLAS OF LIGHT      /      SUMMER ARCHIVE',600,1430,1070,36,lime);
 }
 if(key==='eva'){
   W=1400;H=1000;bg='#100f0e';
   tag('AFTERIMAGE     /     THE LAST REEL',386,60,650,25,paper,'left');
   tag('FIN.   06',1220,60,230,25,paper,'right');
   rule(700,100,1280,paper);
   breathe(dot(1015,387,467,'#df3821','朱色日轮'),-65,0,104);
   text('請、',426,357,780,379,paper,{...title,textScaleX:.94,glow:6,glowColor:'#ffbf80'});
   text('我想',958,248,570,207,paper,{...title,textScaleX:.95});
   text('留\n在\n此\n刻',1275,436,170,139,paper,{...title,lineHeight:1.02});
   tag('A LETTER AT THE END OF THE WORLD',470,620,810,29,paper,'left');
   text('世界尚未結束',698,821,1360,215,paper,{...title,textScaleX:.99});
   rule(700,965,1280,red,6);
   effects.push(makeEffect('grain',{params:{amount:13,speed:animated?1:0}}));
 }
 if(key==='post'){
   W=1000;H=1420;bg='#fbfaf7';
   tag('4:41',113,48,132,27,ink,'left');tag('5G   ▰',886,48,120,24,ink,'right');
   text('‹',62,126,62,65,ink);
   text('Post',500,128,300,40,ink);rule(500,182,914,'#dfdfda');
   photo(100,273,106,106,null,{name:'头像 · 可替换',crop:{x:50,y:36,zoom:1.7},mask:{type:'ellipse',x:50,y:50,w:100,h:100,feather:0,invert:false}});
   text('沿途放映室',433,251,500,35,ink,{align:'left'});
   tag('@roadside.fm',433,300,500,27,'#646569','left');
   shape('关注按钮',848,272,196,66,ink);text('Follow',848,272,182,28,'#ffffff');
   text('傍晚六点，公路把最后一束光送到了山口。',500,396,908,39,ink,{align:'left',weight:500});
   const pic=photo(500,790,908,660,null,{name:'帖子照片 · 可替换'});
   moveFx(pic,'mirage',{amount:39});
   tag('6:34 PM  /  26 JUN 2026',347,1179,600,26,'#656965','left');
   tag('1,124 Views',806,1179,290,26,ink,'right');
   rule(500,1233,908,'#dfdfda');text('♡   36',141,1310,190,37,red,{align:'left'});
   text('↗   12',435,1310,190,37,ink,{align:'left'});
   text('☆   8',845,1310,190,37,ink,{align:'right'});
 }
 if(key==='memory'){
   W=1200;H=1270;bg='#f2eee0';
   const im=photo(600,540,1108,970,null);
   fx(im,'tone',{contrast:-13,saturation:-18,warmth:18});
   fx(im,'digital2008',{amount:78,resolution:520});
   moveFx(im,'filmweave',{amount:38});
   text("’08  07  23",925,956,368,48,'#ffb442',{...mono,weight:700,glow:4,glowColor:'#a72e12',align:'right'});
   text('best memories 2008',587,1112,1080,91,'#384884',{...title,weight:500,align:'left'});
   rule(600,1174,1106,'#6872a6');
   tag('PHOTO ALBUM    /    SUMMER TRIP',436,1210,775,23,'#425089','left');
   tag('014 / 036',995,1210,308,23,'#425089','right');
   effects.push(makeEffect('grain',{params:{amount:10,speed:0}}));
 }
 if(key==='phone'){
   W=1250;H=1120;bg='#06130f';
   const mint='#b5d6a7',deep='#173826';
   shape('机身边线',625,551,993,898,'#32453d');
   shape('深色机身',625,551,985,890,'#071812');
   for(let k=0;k<5;k++)shape('信号强度',238+k*23,219-k*9,12,18+k*18,mint);
   tag('pinyin',535,202,344,47,mint,'left');
   shape('电池外框',958,197,107,49,mint);
   shape('电池暗部',958,197,93,35,deep);shape('电池余量',941,197,54,26,mint);shape('电池触点',1016,197,10,24,mint);
   shape('发光液晶屏',625,554,820,572,mint);
   tag('SMS',344,328,177,43,deep,'left');tag('14 / 900',878,328,232,38,deep,'right');rule(625,374,746,deep,4);
   text('等我五分钟，\n再走好不好？',627,533,744,76,deep,{font:'monospace',weight:500,align:'left',lineHeight:1.28});
   breathe(shape('输入光标',722,575,9,82,deep),11,0,75);
   photo(626,728,727,149,'冷银暗房',{hidden:true,name:'屏幕照片 · 显示后可替换'});
   tag('选项',347,907,230,55,mint,'left');tag('清除',901,907,230,55,mint,'right');
   const a=7*Math.PI/180;
   for(const l of layers){const dx=l.x-625,dy=l.y-560;l.x=625+dx*Math.cos(a)-dy*Math.sin(a);l.y=560+dx*Math.sin(a)+dy*Math.cos(a);l.rotation=7}
   effects.push(makeEffect('lcdphoto',{params:{pitch:3,amount:47}}));
   if(animated)effects.push(makeEffect('filmweave'));
 }
 if(key==='game'){
   W=1600;H=1000;bg='#151435';
   const pic=photo(800,500,1600,1000);
   fx(pic,'digital2008',{resolution:350,amount:85});fx(pic,'tritone',{pivot:52},{color:'#14143d',color2:'#be517f'});
   moveFx(pic,'auroraInk',{scale:4,amount:36});
   shape('状态栏',248,83,374,66,'#171737');
   tag('SAVE   /   03',252,84,345,36,'#ffeaba');
   for(let i=0;i<3;i++)dot(1392+i*54,83,28,i===2?'#49336e':'#ffdf99','生命');
   shape('阴影',812,816,1452,288,'#10122c');
   shape('对白外框',800,804,1452,288,'#ffe6b2');
   shape('对白底色',800,804,1432,268,'#191735');
   rule(800,686,1402,'#7c538a',5);
   shape('姓名牌',274,658,287,78,'#ffb47d');
   text('旅人',274,658,260,43,'#261539');
   text('山谷的风停了。\n你要在这里保存回忆吗？',799,811,1276,54,'#fff1d9',{align:'left',font:'monospace',lineHeight:1.45});
   breathe(text('▼',1414,858,93,47,'#ffcc72'),0,17);
 }
 if(key==='millennium'){
   W=1600;H=1100;bg='#ecf2f5';
   const im=photo(800,492,1388,782,null);
   fx(im,'tone',{warmth:-28,saturation:-29,contrast:-14,exposure:.25});fx(im,'digital2008',{resolution:850,amount:46});
   moveFx(im,'tidal',{amount:33,scale:5});
   tag('AFTERIMAGE    /    CITY FILES',455,65,697,23,blue,'left');
   tag('VOL.  02',1312,65,362,23,blue,'right');
   text('千禧街角',337,977,466,86,blue,{...title,align:'left'});
   tag('2002 / SUMMER',1239,950,507,44,blue,'right');
   tag('1 4 : 3 0     + 0 8 : 0 0',1239,1008,510,22,blue,'right');
   for(let i=0;i<4;i++)shape('色标',633+i*45,977,37,67,['#163b99','#5482cd','#a1bcf0','#d2e0ed'][i]);
   rule(800,1054,1388,blue);
 }
 if(key==='album'){
   bg='#f3ce48';
   const pic=photo(600,600,1200,1200,null);
   fx(pic,'duotone',{amount:100},{color:'#151919',color2:'#eeba39'});
   moveFx(pic,'fluted',{scale:14,amount:36});
   shape('标题底版',600,213,1200,426,'#efc641');
   text('AFTER',453,125,830,233,ink,{weight:900,wrap:false,align:'left',textScaleX:1.01});
   text('HOURS',453,326,830,228,ink,{weight:900,wrap:false,align:'left',textScaleX:1.01});
   tag('HI  /  FI',1037,84,230,29,ink,'right');
   tag('33⅓ RPM',1037,130,230,29,ink,'right');
   breathe(dot(1034,288,212,red,'唱片标签'),0,0,107);
   text('A',1034,287,207,153,ink,{...title});
   shape('下缘',600,1136,1200,128,ink);
   tag('SIDE A  /  01',260,1137,423,38,paper,'left');
   tag('留声   •   PRIVATE PRESS',845,1138,612,32,paper,'right');
   effects.push(makeEffect('grain',{params:{amount:16,speed:0}}));
 }
 if(key==='collage'){
   bg='#dbd1b9';
   for(let j=0;j<12;j++)rule(600,96+j*93,1200,'#c7bea9');
   tag('FIELD NOTES   /   07',420,62,711,29,'#435249','left');
   dot(1082,90,85,'#b94b35','印章');text('旅',1082,89,80,48,paper,{font:'serif'});
   const card=(x,y,w,h,rot,look)=>{
     shape('相纸',x,y,w+40,h+75,'#faf7ee',{rotation:rot,shadow:17});
     const pic=photo(x,y-10,w,h,look,{rotation:rot});
     moveFx(pic,'filmweave',{amount:20});
   };
   card(422,546,632,767,-9,'夜景胶片');card(855,637,466,563,11,'冷银暗房');
   shape('纸胶带',364,155,317,66,'#b9aa78',{opacity:79,rotation:-13});
   shape('纸胶带',920,320,243,73,'#c6b98b',{opacity:84,rotation:16});
   shape('纸签',525,1028,884,137,'#f7f2dc',{rotation:-3,shadow:5});
   text('碎片也能组成一首歌',525,1028,810,71,'#303b35',{font:'serif',rotation:-3});
   tag('DAY   03',1018,1135,216,31,'#785140','right');
   effects.push(makeEffect('grain',{params:{amount:12,speed:0}}));
 }
 return {width:W,height:H,background:bg,transparent:false,layers,effects};

}
export function composePatch(key,W,H,make){const a=[],s=Math.min(W,H),x=W/2,y=H*.72,w=W*.78,h=s*.24;const rect=(name,x,y,w,h,color,opacity=100)=>a.push(make('shape',{name,x,y,w,h,color,opacity,shape:'rect'}));const txt=(content,x,y,w,size,color)=>a.push(make('text',{name:content,content,x,y,w,h:size*2,fontSize:Math.max(8,size),font:'monospace',weight:500,color,stroke:0,strokeColor:'#000000',layout:'normal',animate:false}));
 if(key==='rarecard'){const edge=s*.025;for(const [xx,yy,ww,hh] of [[x,y-h,w,edge],[x,y+h,w,edge],[x-w/2,y,edge,h*2],[x+w/2,y,edge,h*2]])rect('珍藏卡金边',xx,yy,ww,hh,'#d5b878');txt('RARE / 001     ✦',x,y+h*.8,w*.9,s*.035,'#f5dba1');}
 if(key==='quest'){rect('任务底板',x,y,w,h*.65,'#182c38',90);rect('任务标记',x-w*.46,y,s*.012,h*.65,'#eac487');txt('NEW QUEST / 在此写下你的任务',x,y,w*.85,s*.032,'#f2e7c9');}
 if(key==='pixelbot'){const unit=s*.02,pattern=['00111100','01111110','11011011','11111111','00111100','01100110'];pattern.forEach((row,j)=>Array.from(row).forEach((v,i)=>{if(v==='1')rect('机器人像素',x+(i-3.5)*unit,y+(j-2.5)*unit,unit,unit,j===2?'#ecf5c7':'#78ae9d')}));}
 if(key==='savepoint'||key==='starbadge'){txt(key==='savepoint'?'◇':'✦',x,y,s*.22,s*.15,'#bdebd3');a.at(-1).animate=true;a.at(-1).motion={enabled:true,dx:0,dy:-s*.025,rotation:0,scale:110};txt(key==='savepoint'?'SAVE / 回忆已记录':'RARE / 特别的一刻',x,y+s*.12,w,s*.025,'#f2e7c9');}
 if(key==='embers'){for(let k=0;k<8;k++){rect('上升火星',W*(.15+k*.1),H*(.4+(k%3)*.12),s*.006,s*.012,k%2?'#ffb34b':'#ff7947');a.at(-1).motion={enabled:true,dx:s*.03,dy:-s*.2,rotation:35,scale:60};}}
 if(key==='selection'){rect('蓝色透明选区',x,y,w*.7,h*.4,'#3989ed',38);for(const dx of [-w*.35,w*.35]){rect('选区光标',x+dx,y,Math.max(2,s*.004),h*.55,'#287ce0');a.push(make('shape',{name:'选区手柄',x:x+dx,y:y+(dx<0?-1:1)*h*.3,w:s*.025,h:s*.025,color:'#287ce0',shape:'circle'}));}}
 if(key==='dialog'||key==='window'){rect('窗口边框',x,y,w,h,'#eeeeee');rect('窗口内容',x,y,w-s*.015,h-s*.015,key==='dialog'?'#141d42':'#d7d7d0');if(key==='window'){rect('标题栏',x,y-h*.36,w-s*.03,h*.2,'#142c87');txt('MEMORY.EXE     _ □ ×',x,y-h*.36,w*.95,s*.025,'#ffffff');}txt('在这里写下你的对白。  ▼',x,y+h*.08,w*.9,s*.04,key==='dialog'?'#ffffff':'#202020');}
 if(key==='frame'||key==='filmframe'){const b=s*(key==='frame'?.06:.11),c=key==='frame'?'#faf8ef':'#111111';rect('上框',W/2,b/2,W,b,c);rect('下框',W/2,H-b/2,W,b,c);if(key==='frame'){rect('左框',b/2,H/2,b,H,c);rect('右框',W-b/2,H/2,b,H,c);}}
 return a;
}

