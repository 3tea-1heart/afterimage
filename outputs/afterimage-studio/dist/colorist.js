import {makeEffect,render} from './engine.js';
const palettes={
 '青瓷夜航':'121b31 1d3a50 1f636d 3e9095 82b4aa a9d6bc d6e3b8 f9f0d0',
 '丹砂水墨':'151416 37242d 68343a a33027 d85232 e68b57 edd1a5 f8efda',
 '梅雨胶片':'181633 392659 4c437e 79649c b17898 e19599 f9ba9f f3e7c4',
 '孔版蓝红':'12132e 202064 284cb4 5e66b9 f43665 f88185 f3c9b3 fff8dd',
 '冷光终端':'090d12 0c2231 083748 156069 1f9f86 6dcf83 c4ee64 ffffbe',
 '黑白银盐':'101010 303030 4c4c4c 727272 939393 b6b6b6 d4d4d4 f8f8f8'
};
const hex=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const lum=s=>parseInt(s.slice(1,3),16)*.26+parseInt(s.slice(3,5),16)*.62+parseInt(s.slice(5,7),16)*.12;
const sort=colors=>colors.slice().sort((a,b)=>lum(a)-lum(b));
export function swatches(out){
 const d=out.getContext('2d').getImageData(0,0,out.width,out.height).data,bins=new Map();
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<96)continue;
  const key=(d[i]>>5)*64+(d[i+1]>>5)*8+(d[i+2]>>5);
  let bin=bins.get(key);if(!bin){bin={n:0,sum:[0,0,0]};bins.set(key,bin)}
  bin.n++;for(let j=0;j<3;j++)bin.sum[j]+=d[i+j];
 }
 const found=[],list=[...bins.values()].sort((a,b)=>b.n-a.n).map(b=>b.sum.map(n=>n/b.n));
 for(const tolerance of [50,26,0])for(const c of list){
  if(found.length===8)break;
  if(found.every(f=>Math.hypot(...f.map((n,i)=>n-c[i]))>tolerance))found.push(c);
 }
 return sort(found.map(hex));
}
export function colorDialog(doc,assets,t,existing,save,notice,scope='all'){
 const base=render({...doc,effects:doc.effects.filter(e=>e!==existing)},assets,620,t);
 const effect=existing?structuredClone(existing):makeEffect('remap');
 if(!existing)effect.target=scope;
 const from=effect.map?.map(p=>p[0])||[...document.querySelectorAll('#paletteSwatches [data-hex]')].map(b=>b.dataset.hex);
 if(!from.length)return notice('先提取一组图像颜色');
 const d=document.createElement('dialog');d.id='inkDialog';
 d.innerHTML=`<div class="ink-heading"><strong>整幅换色</strong><button id="inkCancel">取消</button><button class="primary" id="inkOK">应用到作品</button></div>
 <div class="ink-body"><div class="ink-preview"><canvas></canvas><button id="inkOriginal">按住看原图</button></div>
 <section><p>上排是原色，点击下排色块逐一替换。</p><div id="colorPairs"></div>
 <div id="inkPicks"></div><div class="ink-actions"><button id="inkRandom">随机组合</button><button id="inkRef">从参考图取色</button><input type="file" accept="image/*" hidden></div>
 <label>强度<input id="inkAmount" type="range"></label><label>保留明暗<input id="inkLight" type="range"></label><label>过渡柔和度<input id="inkSoft" type="range"></label>
 <textarea aria-label="配色 HEX" id="inkText" rows="2"></textarea>
 <div class="ink-actions"><button id="inkCopy">复制配色</button><button id="inkPaste">粘贴配色</button><button id="inkRead">读取文本</button><button id="inkReset">重置</button></div>
 <p role="status"></p></section></div>`;
 if(effect.target!=='all'){d.querySelector('strong').textContent='当前图层换色';d.querySelector('#inkOK').textContent='应用到本层'}
 document.body.append(d);d.showModal();d.onclose=()=>d.remove();
 const $=id=>d.querySelector('#'+id),status=d.querySelector('[role=status]'),c=d.querySelector('canvas'),x=c.getContext('2d',{willReadFrequently:true});
 c.width=base.width;c.height=base.height;
 const inputs=from.map((s,i)=>{
  const label=document.createElement('label'),sw=document.createElement('span'),input=document.createElement('input');
  sw.style.background=s;sw.title=s;input.type='color';input.value=effect.map?.[i][1]||s;
  input.setAttribute('aria-label','替换 '+s);input.oninput=()=>draw();
  label.append(sw,input);$('colorPairs').append(label);return input;
 });
 function draw(plain=false){
  effect.map=from.map((s,i)=>[s,inputs[i].value]);$('inkText').value=inputs.map(n=>n.value).join(' ');
  x.clearRect(0,0,c.width,c.height);x.drawImage(base,0,0);
  if(!plain){
   const effects=existing?doc.effects.map(e=>e===existing?effect:e):[...doc.effects,effect];
   const output=render({...doc,effects},assets,620,t);
   x.clearRect(0,0,c.width,c.height);x.drawImage(output,0,0);
  }
 }
 const choose=colors=>{inputs.forEach((el,i)=>el.value=colors[Math.round(i*(colors.length-1)/Math.max(1,inputs.length-1))]);draw()};
 for(const [title,list] of Object.entries(palettes)){
  const colors=list.split(' ').map(s=>'#'+s),b=document.createElement('button');
  b.textContent=title;b.style.setProperty('--scheme','linear-gradient(90deg,'+colors.join(',')+')');b.onclick=()=>choose(colors);$('inkPicks').append(b);
 }
 for(const [id,name] of [['inkLight','light'],['inkAmount','amount'],['inkSoft','soft']]){
  const el=$(id);el.value=effect.params[name];el.oninput=()=>{effect.params[name]=+el.value;draw()};
 }
 $('inkOriginal').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);draw(true)};
 $('inkOriginal').onlostpointercapture=()=>draw();
 $('inkRandom').onclick=()=>choose(sort(Array.from({length:8},()=>hex([0,1,2].map(()=>Math.random()*255)))));
 $('inkReset').onclick=()=>choose(from);
 $('inkCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('inkText').value);status.textContent='已复制'}catch{$('inkText').select();status.textContent='请按 Ctrl+C 复制文本'}};
 $('inkRead').onclick=()=>{
  const colors=$('inkText').value.match(/#?[0-9a-f]{6}\b/gi);
  if(!colors?.length)return status.textContent='请输入六位 HEX 色值';
  choose(colors.map(s=>'#'+s.slice(-6)));status.textContent='已读取 '+colors.length+' 色';
 };
 $('inkPaste').onclick=async()=>{try{$('inkText').value=await navigator.clipboard.readText();$('inkRead').click()}catch{$('inkText').select();status.textContent='请粘贴到文本框，再点击读取文本'}};
 const file=d.querySelector('[type=file]');
 $('inkRef').onclick=()=>file.click();
 file.onchange=async()=>{
  if(!file.files[0])return;
  try{
   const img=await createImageBitmap(file.files[0]),sample=document.createElement('canvas');
   sample.width=sample.height=160;sample.getContext('2d').drawImage(img,0,0,160,160);img.close();
   const palette=swatches(sample);if(!palette.length)throw Error();choose(palette);
   status.textContent='已从参考图提取 '+palette.length+' 色，仅在本机处理';
  }catch{status.textContent='无法提取颜色'}finally{file.value=''}
 };
 $('inkCancel').onclick=()=>d.close();$('inkOK').onclick=()=>{save(effect);d.close()};
 draw();
}
