import {NET} from './dialup.js';
import {WORD,FORMS,MOVES} from './poster.js';
import {LETTERS,DECALS,displayType,decal} from './millennium.js';

export function insertStyles(host,category,add){
 const group=(isText,list,web=false)=>{
  const section=document.createElement('section');section.className='y2k';
  const caption=document.createElement('div');caption.className='section-label';
  if(web)section.classList.add('dial');
  caption.textContent=web?'WWW / 互联网考古':isText?'WORD ART / 复古艺术字':'CLIP ART / 千禧贴纸';
  section.append(caption);
  for(const [key,[title,color,strokeColor]] of Object.entries(list)){
   const btn=document.createElement('button'),canvas=document.createElement('canvas');
   btn.dataset[isText?'letter':'decal']=key;btn.title=title;if(web)btn.dataset.alias=NET[key][4]+' 考古 互联网';
   canvas.width=isText||web?240:140;canvas.height=112;
   const ctx=canvas.getContext('2d');ctx.translate(canvas.width/2,canvas.height/2);
   if(isText)displayType(ctx,{lettering:key,content:key==='triple'?'design':WORD[key]?'艺术字':'千禧',color,strokeColor,font:'sans-serif',fontSize:key==='triple'?36:key==='inferno'?38:WORD[key]?52:76,w:224,weight:key==='triple'?400:900},0,5);
   else if(web){const ratio=NET[key][2],h=Math.min(95,224/ratio);decal(ctx,{decal:key,color,w:ratio*h,h})}
   else decal(ctx,{decal:key,color,w:95,h:95});
   btn.append(canvas,title);section.append(btn);
   btn.onclick=()=>add(isText?'letter':'decal',key);
  }
  host.prepend(section);
 };
 if(category==='全部'||category==='贴片')group(false,Object.fromEntries(Object.entries(DECALS).filter(([key])=>!NET[key])));
 if(category==='全部'||category==='考古'||category==='贴片')group(false,NET,true);
 if(category==='全部'||category==='文字')group(true,LETTERS);
}
export function letterPanel(l,apply){
 const root=document.querySelector('#layerProps .type-tools');
 if(!root||l.type!=='text')return;
 const form=document.createElement('section');form.className='letter-settings';
 const select=document.createElement('select');
 select.setAttribute('aria-label','艺术字');select.id='letterStyle';
 select.add(new Option('普通文字',''));
 for(const [id,[title]] of Object.entries(LETTERS))select.add(new Option(title,id));
 select.value=l.lettering||'';
 select.onchange=()=>{
  const style=LETTERS[select.value];
  apply(style?{textureId:undefined,mesh:undefined,lettering:select.value,color:style[1],strokeColor:style[2],depth:style[5]??11,envelope:undefined,bend:undefined,direction:undefined,layout:'normal'}:{textureId:undefined,mesh:undefined,lettering:undefined,depth:undefined,envelope:undefined,bend:undefined});
 };
 form.append('艺术字',select);
 const choice=(key,title,options,current,change)=>{
  const node=document.createElement('select');node.id=key;node.setAttribute('aria-label',title);
  for(const [id,name] of Object.entries(options))node.add(new Option(name,id));
  node.value=current;node.onchange=()=>change(node.value);form.append(title,node);
 };
 const slider=(key,title,min,max,val)=>{
  const node=document.createElement('input'),label=document.createElement('label');
  node.id=key;node.type='range';node.min=min;node.max=max;node.value=val;label.htmlFor=key;
  node.oninput=()=>label.textContent=title+'　'+node.value;
  node.oninput();node.onchange=()=>apply({[key]:Number(node.value)});form.append(label,node);
 };
 const word=WORD[l.lettering];
 if(l.layout==='normal'&&(word||!l.lettering)){
  choice('envelope','字形变形',FORMS,l.envelope||word?.[3]||'flat',envelope=>apply({envelope,bend:envelope==='mesh'?100:l.bend??(word?.[4]||60)}));
  if((l.envelope||word?.[3]||'flat')!=='flat')slider('bend','弯曲幅度',-100,100,l.bend??word?.[4]??60);
  if(word&&l.lettering!=='triple')slider('direction','投影角度',-180,180,l.direction??(l.lettering==='steel'?158:65));
  choice('textMotion','排版动画',{'':'静止',...(!word&&!l.envelope?{default:'逐字跳动'}:{}),...MOVES},l.animate?l.textMotion||(word||l.envelope?'ripple':'default'):'',v=>apply({animate:!!v,textMotion:v&&v!=='default'?v:undefined}));
  if(l.animate&&l.textMotion)slider('cycles','每段循环次数',1,6,l.cycles||1);
 }
 if(l.lettering){
  const range=document.createElement('input'),label=document.createElement('label');
  range.type='range';range.min=0;range.max=28;range.value=l.depth??word?.[5]??11;range.id='letterDepth';
  const update=()=>label.textContent=(l.lettering==='triple'?'三联间距　':'立体厚度　')+range.value;
  label.htmlFor=range.id;update();range.oninput=update;range.onchange=()=>apply({depth:Number(range.value)});
  const tip=document.createElement('small');tip.textContent=word?'修改颜色与描边可更换主色与侧面色。播放时间轴预览动画。':'颜色与描边控制字面和侧面。开启文字动态可加入流光。';
  form.append(label,range,tip);
 }
 form.querySelectorAll('select,input').forEach(el=>el.disabled=l.locked);
 root.append(form);
}
