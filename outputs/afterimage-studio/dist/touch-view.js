// Pointer coordinates stay in CSS pixels. Keep the image point under the
// original midpoint under the moving midpoint, even with an existing pan.
export function pinchView(start,a,b){
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 const z=Math.max(start.min,Math.min(start.max,start.zoom*Math.hypot(a.x-b.x,a.y-b.y)/start.span));
 const k=z/start.zoom;
 return {zoom:z,panX:start.panX+x-start.x+(start.x-start.cx)*(1-k),
  panY:start.panY+y-start.y+(start.y-start.cy)*(1-k)};
}
export function mountTouchView(area,canvas,read,write){
 const points=new Map();
 let anchor,pending,live,nav=false;
 const pos=e=>({x:e.clientX,y:e.clientY});
 function begin(){
  const [a,b]=points.values(),r=canvas.getBoundingClientRect(),v=read();
  anchor={...v,x:(a.x+b.x)/2,y:(a.y+b.y)/2,cx:r.left+r.width/2,cy:r.top+r.height/2,
   span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 }
 function consume(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function relay(type,record){
  const {target,id,x,y}=record;
  // Dispatch once through the same brush, selection and transform handlers.
  const event=new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:true,
   clientX:x,clientY:y,button:0,buttons:type==='pointerdown'?1:0,bubbles:true,cancelable:true});
  event.fromView=true;target.dispatchEvent(event);
 }
 area.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.fromView||e.target.closest('input,select,textarea,.view-tools,#selectionToolbar,button:not([data-transform],#perspectiveOverlay button)'))return;
  const rec={...pos(e),target:e.target,id:e.pointerId};
  points.set(rec.id,rec);e.target.setPointerCapture(rec.id);consume(e);
  if(points.size===1&&!nav){pending=rec;return}
  pending=null;nav=true;
  if(live){relay('pointercancel',live);live=null}
  if(points.size===2)begin();
 },true);
 area.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId)||e.fromView)return;
  const v=pos(e);points.set(e.pointerId,{...points.get(e.pointerId),...v});
  if(nav){
   consume(e);
   if(points.size===2&&anchor)write(pinchView(anchor,...points.values()));
   return;
  }
  if(pending){
   if(Math.hypot(v.x-pending.x,v.y-pending.y)<7){consume(e);return}
   live=pending;pending=null;relay('pointerdown',live);
  }
 },true);
 function end(e){
  if(e.fromView||!points.has(e.pointerId))return;
  points.delete(e.pointerId);
  if(nav){
   consume(e);
   if(points.size===2)begin();
   if(!points.size){nav=false;anchor=null}
   return;
  }
  if(pending&&e.type==='pointerup')relay('pointerdown',pending);
  pending=null;live=null;
 }
 for(const type of ['pointerup','pointercancel'])area.addEventListener(type,end,true);
 window.addEventListener('blur',()=>{points.clear();anchor=pending=live=null;nav=false});
}
