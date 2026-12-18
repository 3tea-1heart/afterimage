const $=id=>document.getElementById(id);
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function loaded(v,event,run){
 return new Promise((resolve,reject)=>{
  const finish=err=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener('error',fail);err?reject(err):resolve()};
  const done=()=>finish(),fail=()=>finish(Error('浏览器无法解码此视频或定位失败'));
  const timer=setTimeout(fail,12000);
  v.addEventListener(event,done);v.addEventListener('error',fail);run();
 });
}
function sampling(duration,isGif){
 const d=document.createElement('dialog');
 d.innerHTML='<h2>导入动态片段</h2><p>将选取的片段采样成可循环的图像层，不含声音。长边最高 640 px，最多 90 帧。叠加到已有工程时跟随工程时长。</p><label class="field">从第几秒开始<input type="number" value="0" min="0" step=".1"></label><label class="field">截取秒数<input type="number" value="'+Math.min(duration,5).toFixed(2)+'" min=".05" step=".1"></label><label class="field">采样帧率<input type="number" value="12" min="1" max="30"></label><p role="status"></p><button>取消</button> <button>只取起始帧</button> <button class="primary">导入循环</button>';
 document.body.append(d);d.showModal();
 const [cancel,still,clip]=d.querySelectorAll('button');
 return new Promise(resolve=>{
  let result=null;
  const accept=single=>{
   const [start,len,fps]=[...d.querySelectorAll('input')].map(n=>n.valueAsNumber);
   const length=Math.min(duration-start,len),count=single?1:Math.max(1,Math.round(fps*length));
   if(!(start>=0&&start<duration&&length>0&&length<=30&&Number.isInteger(fps)&&fps>=1&&fps<=30&&count<=90)){
    d.querySelector('[role=status]').textContent='请检查输入。素材 '+duration.toFixed(2)+' 秒，最多取 30 秒、90 帧。';return
   }
   result={start,length,count};d.close();
  };
  cancel.onclick=()=>d.close();still.onclick=()=>accept(true);clip.onclick=()=>accept(false);
  d.onclose=()=>{d.remove();resolve(result)};
 });
}
async function movingImage(file,notice){
 let v,decoder,url,frames=[],duration=0,w,h;
 try{
  if(/\.gif$/i.test(file.name)){
   if(!window.ImageDecoder)return {src:await dataURL(file)};
   decoder=new ImageDecoder({data:await file.arrayBuffer(),type:'image/gif'});
   await decoder.tracks.ready;
   const n=decoder.tracks.selectedTrack.frameCount;
   if(n<2)return {src:await dataURL(file)};
   if(n>600)throw Error('GIF 超过 600 帧，请先截短');
   for(let i=0;i<n;i++){
    const {image}=await decoder.decode({frameIndex:i});
    w=image.displayWidth;h=image.displayHeight;duration+=Math.max(.01,(image.duration||100000)/1e6);
    frames.push(duration);image.close();
   }
  }else{
   v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   url=URL.createObjectURL(file);
   await loaded(v,'loadeddata',()=>v.src=url);
   duration=v.duration;w=v.videoWidth;h=v.videoHeight;
  }
  if(!(duration>0&&isFinite(duration)&&w&&h))throw Error('无法读取视频尺寸或时长');
  const opts=await sampling(duration,!!decoder);if(!opts)return null;
  const {start,length,count}=opts,cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);
  const sc=Math.min(1,(count===1?4096:640)/Math.max(w,h),Math.sqrt(20000000/(cols*rows*w*h)));
  w=Math.max(1,Math.floor(w*sc));h=Math.max(1,Math.floor(h*sc));
  const c=canvas(w*cols,h*rows),x=c.getContext('2d');
  for(let i=0;i<count;i++){
   const t=start+length*i/count;
   let frame=v;
   if(decoder)frame=(await decoder.decode({frameIndex:frames.findIndex(s=>s>t)})).image;
   else if(Math.abs(v.currentTime-t)>.0001)await loaded(v,'seeked',()=>v.currentTime=t);
   x.drawImage(frame,(i%cols)*w,Math.floor(i/cols)*h,w,h);
   if(decoder)frame.close();
   if(i%6===0)notice('正在采样 '+(i+1)+' / '+count);
  }
  const src=c.toDataURL(count===1?'image/png':'image/webp',.91);
  if(src==='data:,'||src.length>30000000)throw Error('片段体积过大，请缩短片段');
  return {src,...(count===1?{}:{filmstrip:{w,h,cols,count,length}})};
 }finally{decoder?.close();if(v){v.removeAttribute('src');v.load()}if(url)URL.revokeObjectURL(url)}
}
export function dataURL(f){
 return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(Error('文件读取失败'));r.readAsDataURL(f)});
}
export async function importMedia(file,notice){
 if(file.type.startsWith('video/')||/\.(gif|mp4|webm|m4v|mov|ogv)$/i.test(file.name))return movingImage(file,notice);
 if(/^image\/(png|jpeg|webp)$/.test(file.type))return {src:await dataURL(file)};
 let c;
 if(/\.tiff?$/i.test(file.name)){
  const {default:T}=await import('./vendor/tiff.js');
  const buffer=await file.arrayBuffer(),dir=T.decode(buffer).find(d=>d.t256&&d.t257);
  if(!dir||dir.t256[0]*dir.t257[0]>24000000)throw Error('TIFF 格式或尺寸不支持');
  T.decodeImage(buffer,dir);
  c=canvas(dir.width,dir.height);
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(T.toRGBA8(dir)),dir.width,dir.height),0,0);
 }else{
  const b=await createImageBitmap(file);const s=Math.min(1,4096/Math.max(b.width,b.height));
  c=canvas(Math.max(1,Math.round(b.width*s)),Math.max(1,Math.round(b.height*s)));
  c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close()
 }
 return {src:c.toDataURL('image/png')};
}
export async function encodeStill(c,type){
 const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data;
 if(type==='tif'){
  const {default:T}=await import('./vendor/tiff.js');
  return new Blob([T.encodeImage(d.buffer,w,h,{t338:[2]})],{type:'image/tiff'});
 }
 const row=(w*3+3)&~3,bytes=new Uint8Array(54+row*h),v=new DataView(bytes.buffer);
 bytes.set([66,77]);for(const [k,n] of [[2,bytes.length],[10,54],[14,40],[18,w],[22,h],[34,bytes.length-54]])v.setUint32(k,n,true);
 v.setUint16(26,1,true);v.setUint16(28,24,true);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(y*w+x)*4,b=54+(h-y-1)*row+x*3;bytes[b]=d[a+2];bytes[b+1]=d[a+1];bytes[b+2]=d[a];
 }
 return new Blob([bytes],{type:'image/bmp'});
}
export async function movie(doc,span,side,quality,frame,cancelled){
 const {Output,BufferTarget,Mp4OutputFormat,CanvasSource,canEncodeVideo}=await import('./vendor/movie.js');
 const scale=Math.min(1,side/Math.max(doc.width,doc.height)),fps=+$('movieFPS').value;
 const width=Math.max(2,2*Math.round(doc.width*scale/2)),height=Math.max(2,2*Math.round(doc.height*scale/2));
 const bitrate=Math.round(6000000*quality);
 if(!await canEncodeVideo('avc',{width,height,bitrate}))throw Error('当前设备不支持 H.264 编码，请选 WebM');
 const c=canvas(width,height),x=c.getContext('2d'),out=new Output({format:new Mp4OutputFormat(),target:new BufferTarget()});
 const src=new CanvasSource(c,{codec:'avc',bitrate});out.addVideoTrack(src,{frameRate:fps});
 await out.start();
 try{
  const total=Math.max(1,Math.round(fps*span.length));
  for(let i=0;i<total;i++){
   if(cancelled())throw Error('__cancelled');
   const f=await frame(Math.max(width,height),span.start+i/fps);
   x.fillStyle=doc.background;x.fillRect(0,0,width,height);x.drawImage(f.image||f,0,0,width,height);f.image?.close?.();
   await src.add(i/fps,1/fps);
   $('exportProgress').value=(i+1)*100/total;$('exportStatus').textContent='MP4 · '+(i+1)+' / '+total;
  }
  if(cancelled())throw Error('__cancelled');
  await out.finalize();return new Blob([out.target.buffer],{type:'video/mp4'});
 }catch(e){await out.cancel().catch(()=>{});throw e}
}
export function gifPlan(doc,span){
 const side=$('gifSide').valueAsNumber,fps=$('gifFPS').valueAsNumber;
 const total=$('gifCount').value===''?Math.max(1,Math.round(span.length*fps)):$('gifCount').valueAsNumber;
 if(!Number.isInteger(side)||side<16||side>2048||!Number.isInteger(fps)||fps<1||fps>50||!Number.isInteger(total)||total<1||total>Math.ceil(span.length*50)||total>900)throw Error('长边 16–2048，帧率 1–50，最多 900 帧且不超过每秒 50 帧');
 const sc=side/Math.max(doc.width,doc.height),width=Math.max(1,Math.round(doc.width*sc)),height=Math.max(1,Math.round(doc.height*sc));
 if(width*height*total>48000000)throw Error('当前设置超过 4800 万总像素，请降低尺寸、帧数或缩短区间');
 return {side,width,height,total,fps:total/span.length};
}
// Standalone conversion never enters the project or its undo history.
async function convert(file,save){
 const type=$('exportFormat').value,side=Number($('exportSize').value)||4096;
 const quality=Number($('exportQuality').value)||.86;
 if(!['png','jpeg','webp','bmp','tif'].includes(type))throw Error('请选择静态输出格式');
 if(!/\.(png|jpe?g|webp|bmp|tiff?|avif)$/i.test(file.name))throw Error('请选择 PNG、JPEG、WebP、BMP、TIFF 或 AVIF 静态图片');
 const image=new Image();
 image.src=(await importMedia(file,()=>{})).src;
 await image.decode();
 const scale=Math.min(1,side/Math.max(image.naturalWidth,image.naturalHeight));
 const c=canvas(Math.max(1,Math.round(image.naturalWidth*scale)),Math.max(1,Math.round(image.naturalHeight*scale)));
 const x=c.getContext('2d');
 if(type==='jpeg'||type==='bmp'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}
 x.drawImage(image,0,0,c.width,c.height);
 const custom=type==='bmp'||type==='tif';
 const blob=custom?await encodeStill(c,type):await new Promise(r=>c.toBlob(r,'image/'+type,quality));
 if(!blob||(!custom&&blob.type!=='image/'+type))throw Error('设备无法编码此格式');
 await save(blob,'Converted-'+Date.now()+'.'+(type==='jpeg'?'jpg':type));
 return '已转换 '+c.width+' × '+c.height+' · '+type.toUpperCase()+'，当前工程保持不变';
}
import {options} from './sheets.js';
export function mountMedia(save,getDoc){
 $('exportDialog').querySelector('.export-actions').insertAdjacentHTML('afterend',
  '<div id="convertRow"><input id="convertFile" type="file" hidden accept=".png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"><button id="convertOnly">另选图片 · 只转格式</button><small>沿用上方设置，不套滤镜。JPEG 和 BMP 填白底。</small></div>');
 $('convertOnly').onclick=()=>{if(!$('doExport').disabled)$('convertFile').click()};
 $('convertFile').onchange=async ev=>{
  const file=ev.target.files[0];ev.target.value='';
  if(!file||$('doExport').disabled)return;
  $('convertOnly').disabled=$('doExport').disabled=true;
  const status=$('exportStatus');status.textContent='正在转换…';
  try{status.textContent=await convert(file,save)}
  catch(e){status.textContent='转换失败 · '+e.message}
  finally{$('convertOnly').disabled=$('doExport').disabled=false}
 };
 $('exportFormat').insertAdjacentHTML('beforeend','<option value="sheets">轮播切图 · PNG 压缩包</option><option value="bmp">BMP · 24 位</option><option value="tif">TIFF · RGBA</option><option value="aiz">AIZ · 紧凑余像工程</option><option value="psd">PSD · Photoshop 工程</option><option value="mp4">MP4 · H.264 无声</option>');
 $('gifDither').closest('label').insertAdjacentHTML('beforebegin',`<label class="field" id="sheetRow" hidden>切图方式<select id="sheetExport">${options}</select></label><div id="gifPlan" hidden>
 <label>长边 px<input id="gifSide" type="number" min="16" max="2048" value="480"></label>
 <label>帧率 fps<input id="gifFPS" type="number" min="1" max="50" value="15"></label>
 <label>总帧数<input id="gifCount" type="number" placeholder="自动" min="1" max="900"></label><output id="gifEstimate"></output></div>
 <label class="field" hidden id="movieRate">视频帧率<select id="movieFPS">${[12,15,24,25,30,48,60].map(n=>'<option '+(n===30?'selected':'')+'>'+n+'</option>').join('')}</select></label>
 <label class="field" hidden id="embedRow"><input type="checkbox" id="embedDoc">嵌入可恢复的余像工程（含原图、隐藏层及嵌入音频，不含历史）</label>`);
 const update=()=>{
  const f=$('exportFormat').value;
  if(!$('doExport').disabled)$('exportStatus').textContent='';
  $('sheetRow').hidden=f!=='sheets';
  $('convertRow').hidden=['sheets','gif','mp4','video','psd','aiz'].includes(f);
  $('gifPlan').hidden=f!=='gif';$('movieRate').hidden=!['video','mp4'].includes(f);$('embedRow').hidden=f!=='psd';
  if(['sheets','aiz','psd','tif','bmp'].includes(f))$('exportQuality').closest('label').hidden=true;
  if(f==='psd'||f==='aiz'||f==='sheets')$('exportSize').closest('label').hidden=true;
  const desc={sheets:'按原画幅切分当前帧。从左到右、从上到下，按序打包为 PNG。参考线不导出。',aiz:'保留图层、素材与分支历史。用打开工程读取，需要新版余像。分享成片请改选图片。',gif:'填写总帧数会覆盖帧率。最多 4800 万总像素，GIF 不保留透明度。',psd:'原尺寸 RGB · 含可见成片与隐藏的编辑组。分享前留意隐藏内容。',mp4:'需要 H.264 编码支持，长边最高 1920，自动对齐偶数像素。',bmp:'24 位位图，透明区填充背景色。'};
  if(desc[f])$('exportDialog').querySelector('.small').textContent=desc[f];
 };
 $('exportFormat').addEventListener('change',update);$('exportOpen').addEventListener('click',()=>{$('sheetExport').value=getDoc().guides||'3x1';update()});
 $('imageFile').accept='image/*,video/*,.tif,.tiff,.psd,.aiz,.avif,.bmp,.mov,.mp4,.webm';
 $('projectFile').accept='.json,.psd,.aiz,application/json,application/gzip';
}
