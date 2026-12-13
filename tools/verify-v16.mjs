import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyEffect, buildChain, EFFECTS, makeEffect, PRESETS} from '../outputs/afterimage-studio/dist/engine.js';
import {KINETIC, MOTION_PRINTS} from '../outputs/afterimage-studio/dist/kinetic.js';
import {gpuStatus,runEffects,setBackend} from '../outputs/afterimage-studio/dist/gpu.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
import {validBrushMask,maskPoint} from '../outputs/afterimage-studio/dist/brush-mask.js';
import {workRange,trimToWork,copyAt} from '../outputs/afterimage-studio/dist/sequence.js';

import {encodeGif} from '../outputs/afterimage-studio/dist/gif.js';
test('GIF delays distribute centisecond rounding across one second',()=>{
  const frames=Array.from({length:15},()=>new Uint8Array(1));
  const bytes=encodeGif({width:1,height:1,frames,delay:100/15});
  let sum=0;
  bytes.forEach((b,i)=>{if(i>780&&b===0x21&&bytes[i+1]===0xf9)sum+=bytes[i+4]});
  assert.equal(sum,100);
});
const doc={app:'afterimage-studio',version:1,title:'V16',recipe:'测试',width:256,height:128,
  layers:[],background:'#000000',transparent:true,duration:5,effects:[],workArea:{start:1,end:2}};
test('motion recipes and work areas survive project validation',()=>{
  assert.ok(Object.keys(EFFECTS).length>=85 && PRESETS.length>=100);
  for(const p of MOTION_PRINTS)validateProject({...doc,effects:buildChain(p)});
  for(const workArea of [{start:-1,end:1},{start:2,end:2},{start:1,end:6},{}])
    assert.throws(()=>validateProject({...doc,workArea}),/工作区间/);
});
test('periodic motion changes pixels and preserves alpha',()=>{
  const source=Uint8ClampedArray.from({length:192*108*4},(_,i)=>(i*79+i%11)%256);
  function frame(e,t){
    const data=source.slice();
    const ctx={getImageData:()=>({data}),putImageData(){}};
    applyEffect({width:192,height:108,getContext:()=>ctx},e,t,5);
    return data;
  }
  for(const type of Object.keys(KINETIC)){
    const e=makeEffect(type),a=frame(e,0),b=frame(e,1.3);
    assert.deepEqual(frame(e,5),a);
    assert.ok(a.some((v,i)=>v!==b[i]),type);
    assert.ok(source.every((v,i)=>i%4!==3||v===b[i]),type);
    e.params.amount=0;
    assert.deepEqual(frame(e,3),source);
  }
});
test('CPU fallback keeps effect order and skips disabled stages',()=>{
  for(const mode of ['auto','webgl','cpu']){
    setBackend(mode);
    const seen=[];
    runEffects({width:900,height:500},['tone','grain','tidal','film'].map(type=>({type,enabled:type!=='film'})),1,5,(_,e)=>seen.push(e.type));
    assert.deepEqual(seen,['tone','grain','tidal']);
  }
  setBackend('auto');
  assert.ok(gpuStatus().types.length>=11);
});
test('local brush mask coordinates, bounds, input validation',()=>{
  const pose={x:100,y:50,w:200,h:100,rotation:90};
  const pt=maskPoint(pose,{x:100,y:100});
  assert.ok(Math.abs(pt.x-.75)<1e-5 && Math.abs(pt.y-.5)<1e-5);
  assert.equal(maskPoint(pose,{x:180,y:50}),null);
  const m={disabled:false,invert:true,strokes:[{mode:'show',points:[pt],hardness:.7,opacity:1,radius:.1}]};
  assert.ok(validBrushMask(m));
  for(const props of [{points:[]},{mode:'paint'},{opacity:2},{points:[{x:-1,y:1}]}])
    assert.ok(!validBrushMask({...m,strokes:[{...m.strokes[0],...props}]}));
});
test('trim and copy retain the original animation phase, independent effects and keys',()=>{
  const l={id:'a',name:'clip',keyframes:[{t:1.5}]};
  assert.deepEqual(workRange(doc),{start:1,end:2,length:1});
  l.timing=trimToWork(l,doc);
  assert.deepEqual(l.timing,{start:1,end:2,sourceStart:0,sourceEnd:5,fadeIn:0,fadeOut:0});
  const {copy,effects}=copyAt(l,[{target:'a',params:{speed:1}},{target:'all'}],3,5);
  assert.deepEqual([copy.timing.start,copy.timing.end,copy.timing.sourceStart,copy.timing.sourceEnd],[3,4,2,7]);
  assert.equal(copy.keyframes[0].t,3.5);
  assert.equal(l.keyframes[0].t,1.5);
  assert.equal(effects.length,1);
  assert.equal(effects[0].target,copy.id);
  assert.throws(()=>trimToWork(copy,doc));
  assert.throws(()=>copyAt(l,[],5,5));
});
