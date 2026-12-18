const builtins={'Fusion Pixel':'缝合像素 · 简中',UnifrakturCook:'哥特体',Anton:'窄黑体',Bungee:'招牌体',Lobster:'连笔体'};
const families=[...Object.keys(builtins),'京華老宋體','得意黑','仲春仿宋','QIJIC','Microsoft YaHei','SimHei','SimSun','KaiTi','FangSong','DengXian','YouYuan','LiSu','STSong','STKaiti','STXingkai','STXinwei','STLiti','STHupo','STCaiyun','Bahnschrift','Impact','Georgia','Consolas','Arial','Times New Roman','Courier New'];
export function fontCSS(l,px=l.fontSize){
 const fallback=l.font==='serif'?'SimSun, serif':l.font==='monospace'?'Consolas, Microsoft YaHei, monospace':'Arial, Microsoft YaHei, sans-serif';
 return (l.italic?'italic ':'')+(l.weight||700)+' '+px+'px '+(l.fontFamily?'"'+l.fontFamily+'", ':'')+fallback;
}
// A browser-local alias avoids family collisions. Photoshop expects the PostScript name.
function postScriptName(bytes){
 try{
  const v=new DataView(bytes);
  for(let i=0;i<v.getUint16(4);i++){
   const entry=12+i*16;
   if(v.getUint32(entry)!==0x6e616d65)continue;
   const base=v.getUint32(entry+8),strings=base+v.getUint16(base+4);
   for(let j=0;j<v.getUint16(base+2);j++){
    const rec=base+6+12*j;
    if(v.getUint16(rec+6)!==6)continue;
    const start=strings+v.getUint16(rec+10),len=v.getUint16(rec+8);
    if(len>160)continue;
    const name=new TextDecoder(v.getUint16(rec)===1?'ascii':'utf-16be').decode(new Uint8Array(bytes,start,len));
    if(/^[\w.-]{1,80}$/.test(name))return name;
   }
  }
 }catch{/* Browser-decoded formats such as WOFF need not have a plain SFNT table. */}
}
const custom=new Map();
async function addFont(name,bytes){
 if(custom.has(name))return;
 const face=new FontFace(name,bytes);
 await face.load();document.fonts.add(face);custom.set(name,{face,psFont:postScriptName(bytes)});
}
function storage(fn){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('afterimage-type',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('faces',{keyPath:'name'});
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('faces','readwrite'),query=fn(tx.objectStore('faces'));
   tx.oncomplete=()=>{resolve(query.result);db.close()};tx.onabort=()=>{reject(tx.error);db.close()};
  };
 });
}
export async function loadFonts(){
 await Promise.allSettled(Object.keys(builtins).map(n=>document.fonts.load('32px '+n)));
 const faces=await storage(s=>s.getAll());
 await Promise.allSettled(faces.map(f=>addFont(f.name,f.bytes)));
}
export function typeTools(l,apply,notice){
 const root=document.querySelector('#layerProps [data-prop=font]');
 if(!root)return;
 const ui=document.createElement('div');ui.className='type-tools';
 ui.innerHTML='<select aria-label="具体字体" id="typeFamily"><option value="">默认字体</option></select><div><button id="typeBold" title="粗体">B</button><button id="typeItalic" title="斜体"><i>I</i></button><button id="fontLoad">导入字体</button><input hidden type="file" accept=".otf,.ttf,.woff,.woff2"></div><small>内置字体适用于拉丁文字，中文回退到系统字体。导入字体仅保存在本设备。</small>';
 root.closest('label').after(ui);
 const select=ui.querySelector('select'),input=ui.querySelector('input');
 for(const family of new Set([...custom.keys(),...families,l.fontFamily].filter(Boolean))){
  const o=new Option(builtins[family]?'内置 · '+builtins[family]+' '+family:family,family);o.style.fontFamily=family;select.add(o)
 }
 select.value=l.fontFamily||'';
 select.onchange=()=>apply({fontFamily:select.value||undefined,psFont:custom.get(select.value)?.psFont});
 root.addEventListener('change',()=>{if(l.fontFamily)apply({fontFamily:undefined,psFont:undefined})});
 for(const [id,key,val,on] of [['typeBold','weight',l.weight>=600?400:700,l.weight>=600],['typeItalic','italic',!l.italic,l.italic]]){
  const b=ui.querySelector('#'+id);b.setAttribute('aria-pressed',!!on);
  b.onclick=()=>apply({[key]:val});
 }
 ui.querySelector('#fontLoad').onclick=()=>input.click();
 input.onchange=async()=>{
  try{
   const f=input.files[0];if(!f)return;if(f.size>50000000)throw Error('字体上限 50 MB');
   const bytes=await f.arrayBuffer();
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   const name=(f.name.replace(/\.[^.]+$/,'').replace(/[^\w\u3400-\u9fff .-]/g,'').trim().slice(0,52)||'Font')+'-'+[...digest.slice(0,5)].map(v=>v.toString(16).padStart(2,'0')).join('');
   await addFont(name,bytes);
   try{await storage(s=>s.put({name,bytes}));notice('已导入字体 '+name)}catch{notice('本机存储不足，字体仅本次有效')}
   apply({fontFamily:name,psFont:custom.get(name)?.psFont});
  }catch(e){notice('字体读取失败 · '+e.message)}
 };
 ui.querySelectorAll('select,button').forEach(el=>el.disabled=!!l.locked);
}
