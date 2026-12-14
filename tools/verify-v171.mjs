import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSmall,smallFile,compress,expand} from '../outputs/afterimage-studio/dist/compact.js';
import {LETTERS,DECALS} from '../outputs/afterimage-studio/dist/millennium.js';
import {RASTER,RADIO} from '../outputs/afterimage-studio/dist/raster-lab.js';
import {applyEffect,buildChain,makeEffect,EFFECTS,PRESETS} from '../outputs/afterimage-studio/dist/engine.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
const base={app:'afterimage-studio',version:1,title:'afterimage',width:320,height:160,duration:5,recipe:'',background:'#333333',transparent:true,layers:[],effects:[]};
const photo={type:'image',name:'image',id:'p',x:160,y:80,w:320,h:160,rotation:0,opacity:100,blend:'source-over',src:'data:image/png;base64,'+'YWJj'.repeat(500)};
test('AIZ reconstructs repeated images and preserves Unicode, history, and manual backup',async()=>{
 const original={...base,title:'你好 ✦',layers:[photo,{...photo,id:'p2'}],history:{nodes:[{snapshot:'old'}]},manualSave:{node:'p'}};
 const copy=structuredClone(original);
 const file=await smallFile(original);
 assert.ok(file.size<JSON.stringify(original).length);
 assert.deepEqual(await readSmall(file),original);
 assert.deepEqual(original,copy);
});
test('invalid compact references and oversized streams fail before loading the project',async()=>{
 await assert.rejects(readSmall(await compress(JSON.stringify({...base,layers:[{...photo,src:{fromLayer:0}}]}))),/引用/);
 await assert.rejects(expand(await compress('X'.repeat(500000)),64),/超过/);
});
test('millennium styles and decals are validated by layer type',()=>{
 const layer={...photo,type:'text',font:'sans-serif',weight:900,fontSize:42,layout:'normal',animate:false,content:'Live',color:'#ffffff'};
 const check=l=>validateProject({...base,layers:[l]});
 for(const lettering of Object.keys(LETTERS))check({...layer,lettering,depth:28});
 for(const decal of Object.keys(DECALS))check({...layer,type:'shape',shape:'rect',decal});
 for(const prop of [{lettering:'constructor'},{depth:29},{decal:'heart'}])assert.throws(()=>check({...layer,...prop}));
});
test('raster presets reopen with all stages, no duplicate names or missing effect definitions',()=>{
 assert.ok(Object.keys(EFFECTS).length>=93&&PRESETS.length>=114);
 for(const p of RADIO){
  assert.equal(PRESETS.filter(q=>p.name===q.name).length,1);
  validateProject({...base,effects:buildChain(p)});
 }
});
test('raster loops preserve alpha, zero strength and end frame',()=>{
 const source=Uint8ClampedArray.from({length:232*116*4},(_,i)=>i*71%255);
 for(const name of Object.keys(RASTER)){
  const e=makeEffect(name);e.params.speed=1;
  function frame(t){
   const data=source.slice();
   applyEffect({width:232,height:116,getContext:()=>({getImageData:()=>({data}),putImageData(){}})},e,t,5);
   return data;
  }
  const a=frame(0),b=frame(1.4);
  assert.deepEqual(a,frame(5));assert.ok(a.some((v,i)=>v!==b[i]));
  assert.ok(a.every((v,i)=>i%4!==3||v===source[i]));
  e.params.amount=0;assert.deepEqual(source,frame(2));
 }
});
