import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyEffect,buildChain,EFFECTS,makeEffect,PRESETS} from '../outputs/afterimage-studio/dist/engine.js';
import {PRESS_LOOKS} from '../outputs/afterimage-studio/dist/press.js';
import {TEMPLATES,composeTemplate} from '../outputs/afterimage-studio/dist/templates.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
import {mergeText} from '../outputs/afterimage-studio/dist/exchange.js';
import {gifPlan,encodeStill} from '../outputs/afterimage-studio/dist/media.js';
const doc={app:'afterimage-studio',version:1,title:'V17',recipe:'测试',width:256,height:128,
 layers:[],background:'#000000',transparent:true,duration:5,effects:[]};
const make=(type,opts)=>({type,opacity:100,shadow:0,rotation:0,hidden:false,locked:false,blend:'source-over',id:crypto.randomUUID(),...opts});
const photo=make('image',{name:'test',x:128,y:64,w:256,h:128,src:'data:image/png;base64,YWJj'});
test('all press recipes and both versions of every template can be reopened',()=>{
 assert.ok(Object.keys(EFFECTS).length>=90&&PRESETS.length>=108&&TEMPLATES.length>=11);
 for(const p of PRESS_LOOKS)validateProject({...doc,effects:buildChain(p)});
 for(const [key] of TEMPLATES)for(const motion of [false,true]){
  const parsed=validateProject({...doc,...composeTemplate(key,photo,make,motion)});
  assert.ok(parsed.layers.some(l=>l.type==='text'),key);
  if(key==='easy')assert.ok(!parsed.layers.some(l=>l.type==='image'));
  else if(key!=='eva')assert.ok(parsed.layers.some(l=>l.type==='image'),key);
 }
});
const source=Uint8ClampedArray.from({length:192*108*4},(_,i)=>(i*79+i%11)%256);
function frame(e,t){
 const data=source.slice();
 const ctx={getImageData:()=>({data}),putImageData(){}};
 applyEffect({width:192,height:108,getContext:()=>ctx},e,t,5);
 return data;
}
test('new motion stages loop exactly and keep transparency',()=>{
 for(const name of ['inkDrift','riverLights','scanWeft','duskBits']){
  const e=makeEffect(name),a=frame(e,0),b=frame(e,1.3);
  assert.ok(frame(e,5).every((v,i)=>v===a[i]),name);
  assert.ok(a.some((v,i)=>v!==b[i]),name);
  assert.ok(source.every((v,i)=>i%4!==3||v===b[i]),name);
  e.params.amount=0;
  assert.ok(frame(e,3).every((v,i)=>source[i]===v),name);
 }
});
test('neutral mapping is lossless, replacement changes RGB only',()=>{
 const e=makeEffect('remap');e.map=[['#221122','#221122']];
 assert.deepEqual(frame(e,0),source);
 e.map[0][1]='#44ee77';
 const b=frame(e,0);
 assert.ok(source.some((v,i)=>v!==b[i]));
 assert.ok(source.every((v,i)=>i%4!==3||v===b[i]));
 for(const map of [[],[['red','green']],Array(9).fill(e.map[0])])
  assert.throws(()=>validateProject({...doc,effects:[{...e,map}]}),/换色/);
});
test('project validation rejects broken gradients, unsafe font names and oversize strips',()=>{
 const g={tool:'gradient',style:'fade',color:'#000000',end:'#ffffff',points:[{x:0,y:0},{x:1,y:1}],
  radius:.1,hardness:1,opacity:.8,block:.1,selection:{type:'rect',x0:0,y0:0,x1:1,y1:1,invert:true,feather:55}};
 const check=o=>validateProject({...doc,layers:[{...photo,...o}]});
 check({paint:[g]});
 for(const o of [{paint:[{...g,style:'bad'}]},{paint:[{...g,points:[]}]},{fontFamily:'<bad>'},
  {filmstrip:{w:320,h:160,cols:10,count:91,length:3}},{selection:{...g.selection,feather:201}}])
  assert.throws(()=>check(o));
});
test('Photoshop text merge keeps styling and effects, refuses duplicate or missing matches',()=>{
 const text={name:'title',type:'text',layout:'normal',content:'before',italic:true};
 const layer={name:'title',text:{text:'abc\rdef'}};
 const project={...doc,layers:[text],effects:[makeEffect('inkDrift')]};
 const expected=structuredClone(project);expected.layers[0].content='abc\ndef';
 assert.deepEqual(mergeText(project,[{children:[layer]}]),expected);
 for(const parts of [[],[layer,layer]])assert.throws(()=>mergeText(project,parts));
 assert.throws(()=>mergeText({...project,layers:[text,{...text}]},[layer]));
});
test('custom GIF frame count takes priority and output stays within budget',()=>{
 const input={gifSide:612,gifCount:17,gifFPS:24};
 globalThis.document={getElementById:id=>({value:String(input[id]),valueAsNumber:input[id]})};
 try{
  const plan=()=>gifPlan(doc,{length:5});
  assert.deepEqual(plan(),{side:612,width:612,height:306,total:17,fps:3.4});
  input.gifCount='';assert.equal(plan().total,120);
  input.gifSide=2048;assert.throws(plan,/4800/);
  input.gifCount=251;assert.throws(plan,/50/);
 }finally{delete globalThis.document}
});
test('odd width BMP has padded bottom-up BGR rows',async()=>{
 const bmp=await encodeStill({width:1,height:2,getContext:()=>({getImageData:()=>({data:[1,2,3,255,4,5,6,255]})})},'bmp');
 const bytes=new Uint8Array(await bmp.arrayBuffer());
 assert.equal(bytes.length,62);
 assert.deepEqual([...bytes.slice(54)],[6,5,4,0,3,2,1,0]);
});
