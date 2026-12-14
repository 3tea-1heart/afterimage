export function selectionTools({bar,canvas,tool,selected,point,options,notice,change,start,finish,refresh}){
 const $=id=>document.getElementById(id);
 bar.insertAdjacentHTML('beforeend',`<label id="featherLabel">羽化 px <input id="featherPx" type="number" min="0" max="200" value="0"></label>
 <div id="gradientTools"><select id="gradientStyle" aria-label="渐变方式"><option value="linear">线性渐变</option><option value="radial">径向渐变</option><option value="fade">至透明</option></select>
 <input type="color" value="#f06a55" id="gradientEnd" aria-label="渐变终点颜色"><button id="gradientFlip">交换</button><small>在图上拖动</small></div>
 <button id="fillSelection">填充选区</button><button id="clearSelection">清空选区</button>`);
 const feather=$('featherPx');
 const notify=()=>{
  const a=selected()?.selection;
  if(a&&feather!==document.activeElement)feather.value=a.feather||0;
 };
 feather.onchange=()=>{
  const px=Math.max(0,Math.min(200,feather.valueAsNumber||0));feather.value=px;
  if(selected()?.selection)change('选区羽化',l=>l.selection.feather=px);
 };
 $('gradientFlip').onclick=()=>{
  const a=$('gradientEnd'),b=$('brushColor');[a.value,b.value]=[b.value,a.value];b.oninput();
 };
 let drag;
 const info=()=>({color:options().color,opacity:options().opacity,selection:structuredClone(selected()?.selection),block:.01,hardness:1,radius:.1});
 function ready(){
  const l=selected();
  if(l?.type!=='image'||l.locked||l.hidden||l.filmstrip){notice('请选择未锁定的静态图片层');return false}
  if(l.paint?.length>=200){notice('当前层已满 200 笔');return false}
  return true;
 }
 for(const [id,kind] of [['fillSelection','fill'],['clearSelection','clear']]){
  $(id).onclick=()=>{
   if(!ready())return;
   if(!selected().selection)return notice('请先建立选区，整幅可点全选');
   const s={...info(),tool:kind,points:[{x:0,y:0}]};
   change($(id).textContent,l=>(l.paint??=[]).push(s));
  };
 }
 canvas.addEventListener('pointerdown',ev=>{
  if(tool()!=='gradient')return;
  ev.stopImmediatePropagation();ev.preventDefault();
  if(drag||!ready())return;
  const p=point(ev);if(!p)return notice('请从图片内开始拖动');
  const a={x:p.x,y:p.y},s={...info(),tool:'gradient',style:$('gradientStyle').value,end:$('gradientEnd').value,points:[a,a]};
  start();(p.l.paint??=[]).push(s);drag={s,l:p.l,id:ev.pointerId};canvas.setPointerCapture(ev.pointerId);
 },true);
 function update(ev){
  const p=point(ev);
  if(p&&p.l===drag.l){drag.s.points[1]={x:p.x,y:p.y};refresh()}
 }
 canvas.addEventListener('pointermove',ev=>{if(drag?.id===ev.pointerId){ev.stopImmediatePropagation();update(ev)}},true);
 for(const event of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(event,ev=>{
  if(drag?.id!==ev.pointerId)return;
  ev.stopImmediatePropagation();if(event==='pointerup')update(ev);
  const [a,b]=drag.s.points;if(event==='pointercancel'||a.x===b.x&&a.y===b.y)drag.l.paint.pop();
  drag=null;finish();
 },true);
 return notify;
}
