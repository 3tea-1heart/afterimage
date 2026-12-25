// Geometry is computed once in document pixels. The guides never enter the renderer.
export const layouts={'3x1':'横向三连','2x1':'横向双页','4x1':'横向四连','5x1':'横向五连','1x3':'纵向三连','2x2':'四宫格','3x3':'九宫格'};
export function slices(w,h,layout){
 if(!Object.hasOwn(layouts,layout))throw Error('未知分栏');
 const [cols,rows]=layout.split('x').map(Number);
 if(w<cols||h<rows)throw Error('图片太小');
 return Array.from({length:cols*rows},(_,k)=>{
  const i=k%cols,j=Math.floor(k/cols),x=Math.round(w*i/cols),y=Math.round(h*j/rows);
  return {x,y,w:Math.round(w*(i+1)/cols)-x,h:Math.round(h*(j+1)/rows)-y};
 });
}
const table=Uint32Array.from({length:256},(_,index)=>{
 let x=index;for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);return x;
});
// Stored entries avoid recompressing PNG bytes. Filenames are generated locally.
export function zipPNGs(files,names){
 const body=[],central=[];
 let offset=0,bytes=0;
 for(const [i,data] of files.entries()){
  const name=new TextEncoder().encode(names?.[i]||'Afterimage-'+String(i+1).padStart(2,'0')+'.png');
  let crc=-1;for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);
  function header(index){
   const a=new Uint8Array((index?46:30)+name.length),v=new DataView(a.buffer);
   let p=0;
   function word(x){v.setUint16(p,x,true);p+=2}
   function long(x){v.setUint32(p,x,true);p+=4}
   long(index?0x02014b50:0x04034b50);
   if(index)word(20);
   word(20);word(names?2048:0);word(0);word(0);word(33);long(~crc);long(data.length);long(data.length);word(name.length);word(0);
   if(index){word(0);word(0);word(0);long(0);long(offset)}
   a.set(name,p);return a;
  }
  const file=header(false),entry=header(true);
  body.push(file,data);central.push(entry);offset+=file.length+data.length;bytes+=entry.length;
 }
 const tail=new Uint8Array(22),v=new DataView(tail.buffer);
 v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);
 v.setUint32(12,bytes,true);v.setUint32(16,offset,true);
 return new Blob([...body,...central,tail],{type:'application/zip'});
}
export async function exportSheets(frame,layout,progress,cancelled){
 const pages=slices(frame.width,frame.height,layout),files=[];
 const page=document.createElement('canvas');
 for(const {x,y,w,h} of pages){
  if(cancelled())throw Error('__cancelled');
  page.width=w;page.height=h;page.getContext('2d').drawImage(frame,-x,-y);
  const blob=await new Promise(r=>page.toBlob(r,'image/png'));
  if(!blob)throw Error('切片编码失败');
  files.push(new Uint8Array(await blob.arrayBuffer()));progress.value=files.length/pages.length*95;
 }
 if(cancelled())throw Error('__cancelled');
 return zipPNGs(files);
}
export const options=Object.entries(layouts).map(([v,k])=>'<option value="'+v+'">'+k+'</option>').join('');
export function guideTools(host,getDoc,change){
 const form=document.createElement('details');
 form.className='sheetTools';form.open=!!getDoc().guides;
 form.innerHTML='<summary>分栏参考线 / 轮播切图</summary><select aria-label="分栏参考线" id="sheetLayout"><option value="">不显示参考线</option>'+options+'</select><label><input id="safeMargin" type="checkbox"> 每页 5% 安全边距</label><small id="pageInfo"></small><button id="pageSave">分栏导出 PNG</button>';
 host.querySelector('.template-grid').before(form);
 const layout=form.querySelector('select'),safe=form.querySelector('input');
 function update(){
  const doc=getDoc(),key=doc.guides;
  layout.value=key||'';safe.checked=!!doc.safeMargin;safe.disabled=!key;
  const plan=slices(doc.width,doc.height,key||'3x1'),{w,h}=plan[0];
  form.querySelector('small').textContent=key?plan.length+' 页 · '+w+' × '+h+' px'+(plan.some(r=>r.w!==w||r.h!==h)?'（相差 1 px）':''):'参考线不会出现在导出图片中';
 }
 layout.onchange=()=>{change(layout.value||undefined,!!layout.value&&safe.checked);update()};
 safe.onchange=()=>{change(layout.value,safe.checked);update()};
 form.querySelector('button').onclick=()=>{
  document.getElementById('exportOpen').click();
  const target=document.getElementById('exportFormat');target.value='sheets';target.dispatchEvent(new Event('change'));
 };
 form.sync=update;update();
}
export function syncGuides(doc){
 const host=document.getElementById('sheetOverlay');
 if(!host)return;
 const k=[doc.guides,doc.safeMargin,doc.width,doc.height].join('|');
 if(k===host.dataset.key)return;
 host.dataset.key=k;host.replaceChildren();
 document.querySelector('.sheetTools')?.sync?.();
 if(!doc.guides)return;
 for(const {x,y,w,h} of slices(doc.width,doc.height,doc.guides)){
  const b=document.createElement('i');
  Object.assign(b.style,{left:x/doc.width*100+'%',top:y/doc.height*100+'%',width:w/doc.width*100+'%',height:h/doc.height*100+'%'});
  if(doc.safeMargin)b.append(document.createElement('span'));
  host.append(b);
 }
}
