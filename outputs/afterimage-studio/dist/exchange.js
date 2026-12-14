import {render,makeEffect,applyLayerMask} from './engine.js';
import {layerPose} from './geometry.js';
import {validateProject} from './project.js';
import {dataURL} from './media.js';
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const modes={'source-over':'normal',multiply:'multiply',screen:'screen',overlay:'overlay','soft-light':'soft light',difference:'difference',lighter:'linear dodge'};
const channel=n=>Math.round(Math.min(255,Math.max(0,n)));
function color(css){let [r,g,b]=css.match(/../g).map(n=>parseInt(n,16));return {r,g,b}}
function nativeText(l){
 const a=l.rotation*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
 const f=l.font==='serif'?'SimSun':l.font==='monospace'?'Consolas':'MicrosoftYaHei';
 return {text:l.content,transform:[c,s,-s,c,l.x,l.y+l.fontSize*.34],style:{
  font:{name:l.psFont||l.fontFamily||f},fontSize:l.fontSize,fillColor:color(l.color.slice(1)),fauxBold:l.weight>=600,fauxItalic:!!l.italic},
  paragraphStyle:{justification:'center'}};
}
async function metadata(doc){
 const {history,manualSave,...current}=doc;
 const src=await dataURL(new Blob([JSON.stringify(current)],{type:'application/json'}));
 if(src.length>64*1024*1024)throw Error('嵌入工程超过 64 MB，请关闭工程嵌入');
 return '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:afi="https://3tea-1heart.github.io/afterimage/1.0/"><afi:Project>'+src.split(',')[1]+'</afi:Project></rdf:Description></rdf:RDF></x:xmpmeta>';
}
export async function exportPSD(doc,assets,t,project,cancelled){
 const {width,height}=doc;
 if(width*height*(3+doc.layers.filter(l=>l.type!=='adjustment').length+doc.layers.filter(l=>l.mask||l.brushMask).length)>95000000)throw Error('分层 PSD 过大，请减少图层或缩小画布');
 const {writePsd}=await import('./vendor/photoshop.js');
 const composite=render(doc,assets,4096,t),parts=[];
 if(!doc.transparent){
  const bg=canvas(width,height),x=bg.getContext('2d');x.fillStyle=doc.background;x.fillRect(0,0,width,height);
  parts.push({name:'底纸',canvas:bg});
 }
 for(const l of doc.layers){
  await new Promise(r=>setTimeout(r,0));if(cancelled())throw Error('__cancelled');
  const pose=layerPose(l,t,doc.duration);
  const part={name:l.name,hidden:!!l.hidden,opacity:pose.opacity/100,blendMode:modes[l.blend]};
  if(l.type==='adjustment'){
   const tone=doc.effects.find(e=>e.enabled&&e.target===l.id&&e.type==='tone');
   if(!tone)continue;
   part.adjustment={type:'brightness/contrast',brightness:Math.round(tone.params.exposure*40),contrast:tone.params.contrast};
  }else{
   const source={...l,opacity:100,hidden:false,blend:'source-over',timing:undefined,keyframes:undefined,motion:undefined,
    x:pose.x,y:pose.y,rotation:pose.rotation,w:pose.w,h:pose.h};
   if(!l.quad){delete source.mask;delete source.brushMask}
   part.canvas=render({...doc,layers:[source],transparent:true,effects:[]},assets,4096,t);
   if(l.type==='text'&&l.layout==='normal')part.text=nativeText(pose);
  }
  if(!l.quad&&(l.brushMask||l.mask&&l.mask.type!=='none')){
   const matte=canvas(width,height),x=matte.getContext('2d');
   x.fillStyle='white';x.fillRect(0,0,width,height);
   applyLayerMask(matte,{...pose,motion:undefined,keyframes:undefined},1,t,doc.duration);
   x.globalCompositeOperation='destination-over';x.fillStyle='black';x.fillRect(0,0,width,height);
   part.mask={canvas:matte,defaultColor:0,top:0,left:0};
  }
  parts.push(part);
 }
 const psd={width,height,canvas:composite,children:[...(parts.length?[{name:'余像 · 编辑层',hidden:true,children:parts}]:[]),{name:'余像 · 成片',canvas:composite}]};
 if(project)psd.imageResources={xmpMetadata:await metadata(project)};
 const buffer=writePsd(psd,{trimImageData:true});
 return new Blob([buffer],{type:'image/vnd.adobe.photoshop'});
}
// Only import text when the identity is unambiguous. Do not match on layer order alone.
export function mergeText(project,parts){
 const text=[];
 function collect(items){for(const p of items){if(p.text)text.push(p);if(p.children)collect(p.children)}}
 collect(parts);
 const original=project.layers.filter(l=>l.type==='text'&&l.layout==='normal');
 let count=0;
 for(const l of original){
  const matches=text.filter(p=>p.name===l.name);
  if(matches.length!==1||original.some(other=>other!==l&&other.name===l.name))continue;
  l.content=matches[0].text.text.replace(/\r\n?/g,'\n');count++;
 }
 if(!count)throw Error('找不到唯一同名文字层。请选读取编辑层或恢复原工程');
 return project;
}
function choose(hasMeta,hasComposite){
 const d=document.createElement('dialog');d.innerHTML='<h2>从 PSD 打开</h2><p>读取编辑层可保留常见文字、透明度和混合模式。像素蒙版合入图像，复杂图层样式和调整可能变化。需要保留最终外观时选合成图。</p>'+
 (hasMeta?'<button value="merge">合并 PS 文字与余像效果</button><p>仅更新名称唯一且同名的文字内容，保留原样式、滤镜、蒙版与时间轴。</p><button value="doc">恢复导出时的余像工程</button><p>恢复原工程不包含后续 Photoshop 修改。</p>':'')+
 '<button value="layers">读取 PSD 编辑层</button> '+(hasComposite?'<button value="flat">读取合成图</button> ':'')+'<button value="">取消</button>';
 document.body.append(d);d.showModal();
 return new Promise(resolve=>{d.querySelectorAll('button').forEach(b=>b.onclick=()=>d.close(b.value));d.onclose=()=>{d.remove();resolve(d.returnValue)}});
}
export async function readPSD(file){
 if(file.size>250000000)throw Error('PSD 输入上限 250 MB');
 const {readPsd}=await import('./vendor/photoshop.js');
 const buf=await file.arrayBuffer(),v=new DataView(buf);
 if(v.getUint32(14)>4096||v.getUint32(18)>4096)throw Error('请先将 PSD 缩小到 4096 px 以内');
 const psd=readPsd(buf,{totalMemoryLimit:500000000,skipThumbnail:true});
 const {width,height}=psd,meta=psd.imageResources?.xmpMetadata?.match(/<afi:Project>([A-Za-z0-9+/=\s]+)<\/afi:Project>/);
 const action=await choose(!!meta,!!psd.canvas);if(!action)return;
 if(action==='doc'||action==='merge'){
  const bytes=Uint8Array.from(atob(meta[1]),s=>s.charCodeAt(0));
  const project=validateProject(JSON.parse(new TextDecoder().decode(bytes)));
  return action==='doc'?project:validateProject(mergeText(project,psd.children||[]));
 }
 const doc={app:'afterimage-studio',version:1,title:file.name.slice(0,300),recipe:'PSD',width,height,background:'#ffffff',transparent:true,duration:5,layers:[],effects:[]};
 function read(parts,hidden=false,opacity=1){
  for(const p of parts){
   const alpha=(p.opacity??1)*opacity;
   if(p.children){read(p.children,hidden||p.hidden,alpha);continue}
   if(doc.layers.length>=60)throw Error('图层超过 60，请改用合成图');
   const w=p.canvas?.width||Math.max(1,(p.right||width)-(p.left||0)),h=p.canvas?.height||Math.max(1,(p.bottom||height)-(p.top||0));
   const layer={id:crypto.randomUUID(),name:(p.name||'PSD').slice(0,300),x:(p.left||0)+w/2,y:(p.top||0)+h/2,w,h,rotation:0,opacity:100*alpha,hidden:!!(hidden||p.hidden),locked:false,shadow:0,
     blend:Object.keys(modes).find(k=>modes[k]===p.blendMode)||'source-over',color:'#ffffff'};
   if(p.text&&!p.mask?.canvas){
    const style={...p.text.style,...p.text.styleRuns?.[0]?.style},f=style.font?.name||'',rgb=style.fillColor;
    Object.assign(layer,{type:'text',content:p.text.text.replace(/\r\n?/g,'\n'),layout:'normal',animate:false,font:'sans-serif',
     italic:!!style.fauxItalic,weight:style.fauxBold||/Bold/i.test(f)?700:400,fontSize:Math.min(600,Math.max(8,style.fontSize||32)),wrap:false});
    if(rgb&&'r' in rgb)layer.color='#'+[rgb.r,rgb.g,rgb.b].map(n=>channel(n).toString(16).padStart(2,'0')).join('');
    if(/^[\w\u3400-\u9fff .-]{1,80}$/.test(f))layer.fontFamily=f;
   }else if(p.adjustment?.type==='brightness/contrast'){
    Object.assign(layer,{type:'adjustment',w:width,h:height,x:width/2,y:height/2});
    const e=makeEffect('tone');e.target=layer.id;e.params.contrast=Math.max(-80,Math.min(100,p.adjustment.contrast||0));
    e.params.exposure=Math.max(-2,Math.min(2,(p.adjustment.brightness||0)/40));doc.effects.push(e);
   }else if(p.canvas){
    const m=p.mask;
    if(m?.canvas&&!m.disabled){
     const a=canvas(w,h),x=a.getContext('2d');
     x.fillStyle=m.defaultColor?'white':'black';x.fillRect(0,0,w,h);
     x.drawImage(m.canvas,(m.left||0)-(p.left||0),(m.top||0)-(p.top||0));
     const mask=x.getImageData(0,0,w,h),c=p.canvas.getContext('2d'),px=c.getImageData(0,0,w,h);
     for(let i=0;i<px.data.length;i+=4)px.data[i+3]*=mask.data[i]/255;
     c.putImageData(px,0,0);
    }
    layer.type='image';layer.src=p.canvas.toDataURL();
   }else continue;
   doc.layers.push(layer);
  }
 }
 const parts=psd.children||[],group=parts.find(p=>p.name==='余像 · 编辑层'&&p.children);
 read(action==='flat'?[{name:'合成图',canvas:psd.canvas}]:group?.children||parts);
 if(!doc.layers.length)throw Error('未检测到可编辑图层，请改用合成图');
 return validateProject(doc);
}
