import {LETTERS,DECALS,displayType,decal} from './millennium.js';

export function insertStyles(host,category,add){
 const group=(isText,list)=>{
  const section=document.createElement('section');section.className='y2k';
  const caption=document.createElement('div');caption.className='section-label';
  caption.textContent=isText?'TYPE / 千禧艺术字':'CLIP ART / 千禧贴纸';
  section.append(caption);
  for(const [key,[title,color,strokeColor]] of Object.entries(list)){
   const btn=document.createElement('button'),canvas=document.createElement('canvas');
   btn.dataset[isText?'letter':'decal']=key;btn.title=title;
   canvas.width=isText?240:140;canvas.height=112;
   const ctx=canvas.getContext('2d');ctx.translate(canvas.width/2,canvas.height/2);
   if(isText)displayType(ctx,{lettering:key,content:'千禧',color,strokeColor,font:'sans-serif',fontSize:76,w:224,weight:900},0,5);
   else decal(ctx,{decal:key,color,w:95,h:95});
   btn.append(canvas,title);section.append(btn);
   btn.onclick=()=>add(isText?'letter':'decal',key);
  }
  host.prepend(section);
 };
 if(category==='全部'||category==='贴片')group(false,DECALS);
 if(category==='全部'||category==='文字')group(true,LETTERS);
}
export function letterPanel(l,apply){
 const root=document.querySelector('#layerProps .type-tools');
 if(!root||l.type!=='text')return;
 const form=document.createElement('section');form.className='letter-settings';
 const select=document.createElement('select');
 select.setAttribute('aria-label','千禧艺术字');select.id='letterStyle';
 select.add(new Option('普通文字',''));
 for(const [id,[title]] of Object.entries(LETTERS))select.add(new Option(title,id));
 select.value=l.lettering||'';
 select.onchange=()=>{
  const style=LETTERS[select.value];
  apply(style?{lettering:select.value,color:style[1],strokeColor:style[2],depth:l.depth??11,layout:'normal'}:{lettering:undefined,depth:undefined});
 };
 form.append('千禧艺术字',select);
 if(l.lettering){
  const range=document.createElement('input'),label=document.createElement('label');
  range.type='range';range.min=0;range.max=28;range.value=l.depth??11;range.id='letterDepth';
  const update=()=>label.textContent='立体厚度　'+range.value;
  label.htmlFor=range.id;update();range.oninput=update;range.onchange=()=>apply({depth:Number(range.value)});
  const tip=document.createElement('small');tip.textContent='颜色与描边控制字面和侧面。开启文字动态可加入流光。';
  form.append(label,range,tip);
 }
 form.querySelectorAll('select,input').forEach(el=>el.disabled=l.locked);
 root.append(form);
}
