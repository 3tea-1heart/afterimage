import {WORD,FORMS,MOVES,posterText} from './poster.js';
import {meshStart,flatMesh} from './foundry.js';
import {fontCSS} from './type.js';
const slider=(key,label,min,max,val)=>'<label>'+label+' <output></output><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" value="'+val+'"></label>';
export function openFactory(layer,layers,assets,commit,duration=5){
 const dlg=document.createElement('dialog'),l={...layer,layout:'normal'};
 dlg.id='foundry';dlg.setAttribute('aria-label','疯狂艺术字工厂');
 if(!WORD[l.lettering])Object.assign(l,{lettering:'opal',color:WORD.opal[1],strokeColor:WORD.opal[2],depth:10});
 if(!l.content)l.content='我的赛博小窝';
 l.mesh=[...(l.mesh||meshStart)];
 dlg.innerHTML=`<header><strong>疯狂艺术字工厂</strong><span>WORD ART　/　17.3</span><button id="castClose">取消</button><button id="castSave">应用</button></header>
 <section class="castView"><div class="pressBoard"><canvas width="1200" height="600"></canvas><svg viewBox="0 0 1200 600" aria-label="拖动八个控制点改变字形"></svg></div>
 <div class="curveBar"><button id="castFree">自由拉形</button><button id="castReset">拉直</button><button id="castPlay">暂停</button><button id="castBg">换底色</button></div>
 <div class="swatchRack"></div></section>
 <section class="castEdit">
 <label>文字<textarea rows="2" id="castText" maxlength="10000"></textarea></label>
 <label>字体<select id="castFont"></select></label>
 <div class="castInks"><label>主色 <input type="color" id="castInk"></label><label>描边 <input type="color" id="castEdge"></label></div>
 <label>图片填充<select id="castImage"></select></label>
 <label>字形<select id="castForm"></select></label>
 ${slider('castBend','弯曲',-100,100,l.bend??WORD[l.lettering][4])}
 ${slider('castDepth','厚度 / 间距',0,28,l.depth??10)}
 ${slider('castAngle','投影角度',-180,180,l.direction??(l.lettering==='steel'?158:65))}
 <label>排版动画<select id="castMotion"></select></label>
 ${slider('castCycles','循环次数',1,6,l.cycles||1)}
 ${slider('castPhase','起始相位 %',-100,100,l.phaseOffset||0)}
 <label><input type="checkbox" id="castReverse"> 反向播放</label>
 <small>预览首行。填充使用照片原图。删除来源层后回到材质色。沿弧线适合短标题，每行最多 256 个字符。</small>
 </section>`;
 const el=id=>dlg.querySelector('#'+id),cv=dlg.querySelector('canvas'),g=cv.getContext('2d'),svg=dlg.querySelector('svg');
 const select=(id,items,val)=>{for(const [v,label] of Object.entries(items))el(id).add(new Option(label,v));el(id).value=val};
 select('castFont',{'':'默认字体','Fusion Pixel':'缝合像素 · 简中',UnifrakturCook:'哥特体',Anton:'窄黑体',Bungee:'招牌体',Lobster:'连笔体',SimSun:'宋体',KaiTi:'楷体',...(l.fontFamily?{[l.fontFamily]:l.fontFamily}:{})},l.fontFamily||'');
 const photos=layers.filter(v=>v.type==='image'&&!v.filmstrip);
 select('castImage',{'':'使用材质色',...Object.fromEntries(photos.map(v=>[v.id,v.name]))},l.textureId||'');
 select('castForm',FORMS,l.envelope||WORD[l.lettering][3]);
 select('castMotion',{'':'静止',...MOVES},l.animate?l.textMotion||'ripple':'');
 el('castReverse').checked=!!l.reverseTime;
 el('castText').value=l.content;el('castInk').value=l.color;el('castEdge').value=l.strokeColor;
 let playing=true,last=0,elapsed=0,frame,drag=-1,bg=0,metrics;
 const refresh=()=>{
  for(const input of dlg.querySelectorAll('input[type=range]'))input.previousElementSibling.textContent=input.value;
  const v=id=>el(id).value;
  Object.assign(l,{fontFamily:v('castFont')||undefined,content:v('castText'),color:v('castInk'),strokeColor:v('castEdge'),textureId:v('castImage')||undefined,
   envelope:v('castForm'),bend:+v('castBend'),depth:+v('castDepth'),direction:+v('castAngle'),textMotion:v('castMotion')||undefined,animate:!!v('castMotion'),
   cycles:+v('castCycles'),phaseOffset:+v('castPhase'),reverseTime:el('castReverse').checked});
  if(l.fontFamily!==layer.fontFamily)l.psFont=undefined;
  if(l.envelope!=='mesh')svg.style.display='none';else svg.style.display='block';
  el('castPlay').disabled=!l.animate;
  draw();
 };
 function draw(){
  g.clearRect(0,0,1200,600);
  const sample=l.content.split('\n').find(Boolean)||'Aa';
  g.font=fontCSS(l,100);
  const factor=g.measureText(sample).width/100||1;
  const s=Math.min(l.lettering==='triple'?126:190,910/(factor*(l.textScaleX||1)),l.envelope==='path'?710/factor:500);
  const width=factor*s*(l.textScaleX||1);
  metrics={x:600-width/2,width,s};
  g.save();g.translate(600,300);
  posterText(g,{...l,align:'center',content:sample,fontSize:s,w:factor*s,texture:assets.get(photos.find(v=>v.id===l.textureId)?.src)},elapsed,duration);
  g.restore();
  if(l.envelope!=='mesh')return;
  const coords=l.mesh.map((y,i)=>[metrics.x+width*(i%4)/3,300+(y+(i<4?-.5:.5))*s]);
  for(let j=0;j<2;j++){
   const p=coords.slice(j*4,j*4+4);
   svg.children[j].setAttribute('d','M'+p[0]+' C'+p.slice(1).join(' '));
   svg.children[j+2].setAttribute('points',p.join(' '));
  }
  coords.forEach(([x,y],i)=>{const node=svg.children[i+4];node.setAttribute('cx',x);node.setAttribute('cy',y)});
 }
 svg.innerHTML='<path/><path/><polyline/><polyline/>'+Array.from({length:8},(_,i)=>'<circle r="17" data-k="'+i+'"/>').join('');
 svg.onpointerdown=e=>{
  if(e.target.dataset.k===undefined)return;
  drag=Number(e.target.dataset.k);svg.setPointerCapture(e.pointerId);
 };
 svg.onpointermove=e=>{
  if(drag<0)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const y=(pt.y-300)/metrics.s+(drag<4?.5:-.5);
  const bound=drag<4?Math.min(.85,l.mesh[drag+4]+.8):Math.max(-.85,l.mesh[drag-4]-.8);
  l.mesh[drag]=Math.round((drag<4?Math.max(-.85,Math.min(y,bound)):Math.min(.85,Math.max(y,bound)))*100)/100;
  el('castBend').value=100;refresh();
 };
 svg.onlostpointercapture=()=>drag=-1;
 const mesh=points=>{l.mesh=[...points];el('castForm').value='mesh';el('castBend').value=100;refresh()};
 el('castFree').onclick=()=>mesh(meshStart);el('castReset').onclick=()=>mesh(flatMesh);
 el('castForm').onchange=()=>{if(!+el('castBend').value||el('castForm').value==='mesh')el('castBend').value=el('castForm').value==='mesh'?100:58;refresh()};
 el('castPlay').onclick=()=>{playing=!playing;el('castPlay').textContent=playing?'暂停':'播放';last=0;tick(0)};
 el('castBg').onclick=()=>dlg.querySelector('.pressBoard').style.background=['#1d1640','#f7efce','#e63e94','#062e27'][++bg%4];
 for(const [key,[name,color,strokeColor,form,bend,depth]] of Object.entries(WORD)){
  const b=document.createElement('button'),c=document.createElement('canvas');
  c.width=216;c.height=104;b.dataset.cast=key;b.setAttribute('aria-pressed',key===l.lettering);
  const ctx=c.getContext('2d');ctx.translate(108,50);
  posterText(ctx,{lettering:key,color,strokeColor,content:'余像',w:206,font:'sans-serif',weight:900,fontSize:key==='triple'?34:key==='inferno'?37:52},0,5);
  b.append(c,name);dlg.querySelector('.swatchRack').append(b);
  b.onclick=()=>{
   dlg.querySelectorAll('[data-cast]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
   l.lettering=key;
   for(const [id,v] of Object.entries({castInk:color,castEdge:strokeColor,castDepth:depth,castForm:form,castAngle:key==='steel'?158:65,castBend:bend}))el(id).value=v;
   refresh();
  };
 }
 function tick(now){
  cancelAnimationFrame(frame);
  if(!dlg.open||!playing||!l.animate){last=0;return}
  if(now-last>=40){elapsed+=last?(now-last)/1000:0;last=now;draw()}
  frame=requestAnimationFrame(tick);
 }
 dlg.oninput=()=>{refresh();tick(performance.now())};
 dlg.onclose=()=>{cancelAnimationFrame(frame);dlg.remove()};
 el('castClose').onclick=()=>dlg.close();
 el('castSave').onclick=()=>{
  refresh();
  if(!l.content.trim()){el('castText').focus();return}
  if(l.envelope!=='mesh')delete l.mesh;
  commit({...l,mesh:l.mesh});dlg.close();
 };
 document.body.append(dlg);dlg.showModal();refresh();tick(0);
}
