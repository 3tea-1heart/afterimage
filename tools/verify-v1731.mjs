import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EDITORIAL,EDITIONS} from '../outputs/afterimage-studio/dist/editorial.js';
import {slices,layouts,zipPNGs} from '../outputs/afterimage-studio/dist/sheets.js';
import {applyEffect,buildChain,makeEffect,EFFECTS,PRESETS} from '../outputs/afterimage-studio/dist/engine.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
const base={app:'afterimage-studio',version:1,title:'afterimage',width:320,height:160,duration:5,recipe:'',background:'#333333',transparent:true,layers:[],effects:[]};
test('editorial presets reopen with all stages, no duplicate names or missing effect definitions',()=>{
 assert.ok(Object.keys(EFFECTS).length>=97&&PRESETS.length>=122);
 for(const p of EDITIONS){
  assert.equal(PRESETS.filter(q=>p.name===q.name).length,1);
  validateProject({...base,effects:buildChain(p)});
 }
});
test('editorial loops preserve alpha, zero strength and end frame',()=>{
 const source=Uint8ClampedArray.from({length:232*116*4},(_,i)=>i*71%255);
 for(const name of Object.keys(EDITORIAL)){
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

test('every page covers a distinct region even at odd dimensions',()=>{
 for(const key of Object.keys(layouts)){
  const w=137,h=91,coverage=new Uint8Array(w*h);
  for(const r of slices(w,h,key)){
   assert.ok(r.x>=0&&r.x+r.w<=w&&r.y>=0&&r.y+r.h<=h);
   for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)coverage[y*w+x]++;
  }
  assert.ok(coverage.every(x=>x===1));
  validateProject({...base,guides:key,safeMargin:true});
 }
 assert.throws(()=>validateProject({...base,guides:'constructor'}));
 assert.throws(()=>slices(1,1,'3x1'));
});
test('page archive contains standard CRC32 and central directory offsets',async()=>{
 const blob=zipPNGs([new TextEncoder().encode('123456789'),new Uint8Array([0,1,2])]);
 const v=new DataView(await blob.arrayBuffer()),end=v.byteLength-22;
 assert.equal(v.getUint32(14,true),0xcbf43926);
 assert.equal(v.getUint32(end,true),0x06054b50);
 assert.equal(v.getUint16(end+10,true),2);
 const start=v.getUint32(end+16,true);
 assert.equal(v.getUint32(start,true),0x02014b50);
 assert.equal(start+v.getUint32(end+12,true),end);
});
