import {profile,raster,replay,transfer,validLab,brushes,dab} from './ink-lab.js';
const slider=(id,label,min,max,val)=>'<label for="'+id+'">'+label+' <output></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'">';
export function openLab(raw,l,mode,commit){
 const ink=mode==='color',dialog=document.createElement('dialog');
 dialog.id='inkLab';dialog.setAttribute('aria-labelledby','labHeading');
 const title=ink?'双图风格迁移':'液化变形';
 dialog.innerHTML='<div class="labView"><canvas></canvas><i hidden></i></div><section><h2 id="labHeading">'+title+'</h2>'+
 (ink?'<label class="pickRef">选择参考图<input id="refFile" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label><canvas id="tones" width="256" height="30"></canvas>'+
 slider('inkColor','色彩',0,100,l.pressStyle?.color??85)+slider('inkLight','明暗',0,100,l.pressStyle?.light??60)+'<button id="clearStyle">移除迁移</button>':
 '<select aria-label="液化笔刷" id="warpTool">'+Object.entries(brushes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+
 slider('warpSize','半径 · 短边 %',1,40,14)+slider('warpPower','力度',1,100,68)+'<div><button id="undoDab">撤回一笔</button><button id="clearDabs">清空笔触</button></div>')+
 '<p>预览底图，先迁移再液化。裁切、绘画与滤镜在回到画布后合成。处理长边上限 4096 px。</p><output role="status" id="labStatus"></output><button id="labCompare">查看原图</button><div><button id="labCancel">取消</button><button id="labApply" class="primary">应用</button></div></section>';
 const find=s=>dialog.querySelector(s),cv=find('canvas'),ctx=cv.getContext('2d'),cursor=find('i'),status=find('#labStatus');
 const original=raster(raw,960),{width:w,height:h}=original;
 cv.width=w;cv.height=h;
 let style=structuredClone(l.pressStyle),strokes=structuredClone(l.liquid||[]),current,compare=false;
 const input=id=>Number(find('#'+id).value);
 const show=()=>ctx.putImageData(compare?original:current,0,0);
 function refresh(){
  current=new ImageData(new Uint8ClampedArray(original.data),w,h);
  if(ink&&style){
   style.color=input('inkColor');style.light=input('inkLight');
   const g=find('#tones').getContext('2d');
   style.ref.tones.forEach(([a,b],i)=>{
    const y=8+i*16;
    g.fillStyle='rgb('+(y+a)+','+(y-(54*a+19*b)/183)+','+(y+b)+')';
    g.fillRect(i*16,0,16,30);
   });
  }
  transfer(current,style);replay(current,strokes);show();
  status.textContent=ink?(style?'已匹配参考图的分区色调':'选一张照片或海报作为色调参考'):strokes.length+' 笔 · 在图片上拖动';
  find('#labApply').disabled=ink&&!style&&!l.pressStyle;
 }
 dialog.querySelectorAll('input[type=range]').forEach(sl=>{
  const update=()=>sl.previousElementSibling.querySelector('output').textContent=sl.value;
  update();sl.oninput=()=>{update();if(ink)refresh()};
 });
 if(ink){
  find('#refFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   let bmp;
   try{
    if(file.size>32000000)throw Error('参考图上限 32 MB');
    bmp=await createImageBitmap(file);
    style={ref:profile(raster(bmp,512))};refresh();
   }catch(err){status.textContent='参考图读取失败 · '+err.message}
   finally{bmp?.close();e.target.value=''}
  };
  find('#clearStyle').onclick=()=>{style=undefined;find('#tones').getContext('2d').clearRect(0,0,256,30);refresh()};
 }else{
  let active=null;
  const point=e=>{
   const r=cv.getBoundingClientRect(),box=cv.parentElement.getBoundingClientRect();
   cursor.hidden=false;
   cursor.style.cssText='left:'+(e.clientX-box.left)+'px;top:'+(e.clientY-box.top)+'px;width:'+2*input('warpSize')*.01*Math.min(r.width,r.height)+'px';
   return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(v=>Math.min(1,Math.max(0,v)));
  };
  function paint(pt){
   const s=active.stroke,prev=s.points.at(-1)||pt;
   s.points.push(pt);
   if(!validLab({type:'image',liquid:strokes})){
    s.points.pop();if(!s.points.length)strokes.pop();active=null;
    status.textContent='已达笔触预算，请撤回或清空后再画';return;
   }
   dab(current,s,pt,prev);
  }
  cv.style.touchAction='none';cv.style.cursor='crosshair';
  cv.onpointerdown=e=>{
   if(active||compare||e.button!==0)return;
   cv.setPointerCapture(e.pointerId);
   const stroke={tool:find('#warpTool').value,radius:input('warpSize')/100,power:input('warpPower')/100,points:[]};
   active={id:e.pointerId,stroke};strokes.push(stroke);paint(point(e));show();
  };
  cv.onpointermove=e=>{
   if(active&&active.id!==e.pointerId)return;
   const pt=point(e);if(!active)return;
   const s=active.stroke,prev=s.points.at(-1),dx=pt[0]-prev[0],dy=pt[1]-prev[1];
   const steps=Math.hypot(dx*w,dy*h)/Math.max(1,s.radius*Math.min(w,h)*.2);
   if(steps<.35)return;
   const n=Math.ceil(steps);
   for(let j=1;j<=n&&active;j++)paint([prev[0]+dx*j/n,prev[1]+dy*j/n]);
   show();
  };
  cv.onlostpointercapture=e=>{
   if(active?.id!==e.pointerId)return;
   if(active.stroke.tool==='push'&&active.stroke.points.length===1)strokes.pop();
   active=null;status.textContent=strokes.length+' 笔 · 在图片上拖动';
  };
  cv.onpointerleave=()=>cursor.hidden=true;
  find('#clearDabs').onclick=()=>{strokes=[];active=null;refresh()};
  find('#undoDab').onclick=()=>{strokes.pop();active=null;refresh()};
 }
 find('#labCompare').onclick=e=>{compare=!compare;show();e.target.textContent=compare?'返回效果':'查看原图'};
 find('#labCancel').onclick=()=>dialog.close();
 find('#labApply').onclick=()=>{
  commit(title,ink?{pressStyle:style}:{liquid:strokes.length?strokes:undefined});
  dialog.close();
 };
 dialog.onclose=()=>dialog.remove();
 refresh();document.body.append(dialog);dialog.showModal();
}
