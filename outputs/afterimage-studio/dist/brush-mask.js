import {createSurface} from './surface.js';
import {paintStroke} from './painting.js';
import {documentQuad,quadUV,warp} from './perspective.js';

export function maskPoint(pose,p){
  const [x,y]=quadUV(documentQuad(pose),p.x,p.y);
  if(!(x>=0&&x<=1&&y>=0&&y<=1))return null;
  return {x,y};
}
export function validBrushMask(m){
  const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
  return m&&typeof m.invert==='boolean'&&typeof m.disabled==='boolean'&&
    Array.isArray(m.strokes)&&m.strokes.length<=200&&m.strokes.every(s=>s&&
      ['hide','show'].includes(s.mode)&&unit(s.radius)&&s.radius>=.00001&&unit(s.hardness)&&
      unit(s.opacity)&&Array.isArray(s.points)&&s.points.length&&s.points.length<=4096&&
      s.points.every(p=>p&&unit(p.x)&&unit(p.y)));
}

// Store the alpha removed by the strokes. The same matte is reused for animated frames.
const cache=new Map();
function raster(l,scale) {
  const f=Math.min(scale,4096/Math.max(l.w,l.h));
  const w=Math.max(1,Math.round(l.w*f)),h=Math.max(1,Math.round(l.h*f));
  const strokes=l.brushMask.strokes,signature=JSON.stringify(strokes);
  const key=l.id+'@'+w+'x'+h;
  let entry=cache.get(key);
  if(entry?.signature===signature)return entry.result;
  const prefix=JSON.stringify(strokes.slice(0,-1));
  const apply=(c,s)=>paintStroke(c,{...s,tool:s.mode==='hide'?'paint':'erase',color:'#ffffff'});
  let base;
  if(entry?.signature===prefix)base=entry.result;
  else if(entry?.prefix===prefix)base=entry.base;
  else{
    base=createSurface(w,h);
    for(const s of strokes.slice(0,-1))apply(base,s);
  }
  const result=createSurface(w,h);
  result.getContext('2d').drawImage(base,0,0);
  if(strokes.length)apply(result,strokes.at(-1));
  cache.delete(key);
  cache.set(key,{signature,prefix,base,result});
  let pixels=0;
  for(const [id,item] of [...cache].reverse()){
    pixels+=item.result.width*item.result.height;
    if((pixels>8000000||cache.size>5)&&id!==key)cache.delete(id);
  }
  return result;
}
export function applyBrushMask(c,l,scale){
  const m=l.brushMask;
  if(!m||m.disabled)return;
  const mask=createSurface(c.width,c.height),mx=mask.getContext('2d');
  mx.translate(l.x*scale,l.y*scale);mx.rotate(l.rotation*Math.PI/180);
  const w=l.w*scale,h=l.h*scale;
  mx.drawImage(raster(l,scale),-w/2,-h/2,w,h);
  const x=c.getContext('2d');
  x.save();x.globalCompositeOperation=m.invert?'destination-in':'destination-out';
  x.drawImage(mask,0,0);x.restore();
}

// Blend premultiplied pixels so partially transparent edges retain coverage.
export function filterWithMask(c,m,box,apply){
 if(!m||m.disabled||!m.strokes.length&&!m.invert)return apply();
 if(!m.strokes.length&&m.invert)return;
 const ctx=c.getContext('2d'),w=c.width,h=c.height;
 const original=ctx.getImageData(0,0,w,h);
 apply();
 const matte=createSurface(w,h),mx=matte.getContext('2d');
 mx.fillStyle='#fff';mx.fillRect(0,0,w,h);
 applyBrushMask(matte,{...box,id:'fx:'+box.id,rotation:0,brushMask:m},1);
 const coverage=mx.getImageData(0,0,w,h).data;
 const result=ctx.getImageData(0,0,w,h),a=original.data,b=result.data;
 for(let i=0;i<b.length;i+=4){
  const t=coverage[i+3]/255;if(t===1)continue;
  const x=(1-t)*a[i+3],y=t*b[i+3],alpha=x+y;
  for(let k=0;k<3;k++)b[i+k]=alpha?(a[i+k]*x+b[i+k]*y)/alpha:0;
  b[i+3]=alpha;
 }
 ctx.putImageData(result,0,0);
}
// Only the editing overlay uses red. It is not part of the exported canvas.
export function showMatte(overlay,pose){
 const mask=pose?.brushMask;
 overlay.hidden=!mask||mask.disabled||!document.getElementById('showMatte').checked;
 if(overlay.hidden)return;
 const w=overlay.width,h=overlay.height,scale=w/Number(overlay.dataset.width);
 const ctx=overlay.getContext('2d');ctx.clearRect(0,0,w,h);
 const layer={...pose,brushMask:{...mask,invert:!mask.invert}};
 const sw=Math.min(1536,Math.max(1,Math.round(pose.w*scale))),sh=Math.min(1536,Math.max(1,Math.round(pose.h*scale)));
 const source=createSurface(sw,sh),g=source.getContext('2d');
 g.fillStyle='#ff1749';g.fillRect(0,0,sw,sh);
 applyBrushMask(source,{...layer,w:sw,h:sh,x:sw/2,y:sh/2,rotation:0},1);
 if(pose.quad)ctx.drawImage(warp(source,documentQuad(pose).map(([x,y])=>[x*scale,y*scale]),w,h),0,0);
 else{
  ctx.save();ctx.translate(pose.x*scale,pose.y*scale);ctx.rotate(pose.rotation*Math.PI/180);
  ctx.drawImage(source,-pose.w*scale/2,-pose.h*scale/2,pose.w*scale,pose.h*scale);ctx.restore();
 }
}
export function mountBrushMask({canvas,active,point,pose,tool,select,options,canEdit,start,move,end,commit,notice}) {
  const $=id=>document.getElementById(id);
  const bar=$('paintToolbar');
  const group=document.createElement('div');
  group.id='brushActions';
  group.innerHTML='<select id="maskMode" aria-label="蒙版笔刷"><option value="hide">涂抹隐藏</option><option value="show">涂抹恢复</option></select><button id="maskReverse">反相</button><button id="maskBypass">停用</button><button id="maskClear">移除蒙版</button><small id="maskCount"></small>';
  const context=document.createElement('div');
  context.id='maskContext';
  context.innerHTML='<strong></strong><label title="红色表示被隐藏的笔刷区域"><input type="checkbox" id="showMatte">红色预览</label><button id="maskDone">完成</button>';
  bar.prepend(context);bar.append(group);
  $('maskDone').onclick=()=>select('select');
  function refresh(){
    const layer=active(),m=layer?.brushMask;
    context.querySelector('strong').textContent=layer?.maskLabel||'';
    $('maskDone').title='每笔立即生效，完成退出绘制，撤销可退回一笔';
    $('maskCount').textContent=(m?.strokes.length||0)+' 笔'+(m?.invert?' · 已反相':'');
    $('maskBypass').textContent=m?.disabled?'启用':'停用';
    $('maskMode').options[0].textContent=m?.invert?'涂抹显示':'涂抹隐藏';
    $('maskMode').options[1].textContent=m?.invert?'涂抹隐藏':'涂抹恢复';
    $('maskClear').disabled=$('maskBypass').disabled=!m;
  }
  const blank=()=>({strokes:[],invert:false,disabled:false});
  for(const [id,action] of [['maskReverse','invert'],['maskBypass','disabled'],['maskClear','clear']]){
    $(id).onclick=()=>{
      const l=active();
      if(!canEdit(l))return notice('请先选择未锁定的可见图层');
      commit('笔刷蒙版 · '+$(id).textContent,()=>{
        if(action==='clear')l.brushMask=undefined;
        else{const m=l.brushMask??=blank();m[action]=!m[action]}
      });
      refresh();
    };
  }
  document.addEventListener('keydown',e=>{
    if(!e.altKey&&!e.metaKey&&!e.ctrlKey&&e.key.toLowerCase()==='k'&&!e.target.closest('input,select,textarea,[contenteditable]')&&!document.querySelector('dialog[open]'))select('brushMask');
  });
  let gesture;
  function push(e){
    const {stroke,frame}=gesture;
    const p=maskPoint(frame,point(e)),prev=stroke.points.at(-1);
    if(!p||stroke.points.length>=4096)return;
    if(prev&&Math.hypot((p.x-prev.x)*frame.w,(p.y-prev.y)*frame.h)<.5)return;
    stroke.points.push(p);move();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(tool()!=='brushMask')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(gesture)return;
    const l=active();
    if(!canEdit(l))return notice('请先选择当前时刻可见且未锁定的图层');
    if(l.brushMask?.disabled)return notice('请先启用笔刷蒙版');
    if(l.brushMask?.strokes.length>=200)return notice('每层最多 200 笔蒙版');
    const frame=pose(l);
    if(!maskPoint(frame,point(e)))return notice('请在图层范围内绘制');
    const brush=options(),stroke={mode:$('maskMode').value,radius:Math.min(1,Math.max(.00001,brush.size/2/Math.max(frame.w,frame.h))),hardness:brush.hardness,opacity:brush.opacity,points:[]};
    const created=!l.brushMask;start();(l.brushMask??=blank()).strokes.push(stroke);
    canvas.setPointerCapture(e.pointerId);gesture={id:e.pointerId,stroke,frame,l,created};
    push(e);refresh();
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    push(e);
  },true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    e.stopImmediatePropagation();
    if(event==='pointerup')push(e);
    if(event==='pointercancel'&&e.fromView){
      const {l,stroke,created}=gesture;
      if(l.brushMask?.strokes.at(-1)===stroke)l.brushMask.strokes.pop();
      if(created)l.brushMask=undefined;
    }
    gesture=null;end();refresh();
  },true);
  refresh();
  return refresh;
}
