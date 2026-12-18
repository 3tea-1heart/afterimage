import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arrange,displayHeight} from '../outputs/afterimage-studio/dist/poster.js';
import {validLab,profile,transfer,replay} from '../outputs/afterimage-studio/dist/ink-lab.js';
import {TEMPLATES,composeTemplate} from '../outputs/afterimage-studio/dist/templates.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';

const make=(type,props)=>({id:crypto.randomUUID(),type,opacity:100,rotation:0,blend:'source-over',...props});
const base={app:'afterimage-studio',version:1,title:'Test',duration:5,recipe:''};
const source={src:'data:image/png;base64,YWJj'};
test('all static and animated layouts survive JSON validation',()=>{
 for(const [name] of TEMPLATES)for(const animated of [false,true]){
  const doc={...base,...composeTemplate(name,source,make,animated)};
  validateProject(JSON.parse(JSON.stringify(doc)));
 }
});
test('poster controls reject invalid geometry and animation keys',()=>{
 const doc={...base,...composeTemplate('easy',null,make,true)};
 validateProject(doc);
 const layer=doc.layers.find(l=>l.lettering==='inferno');
 assert.ok(layer.h===displayHeight(layer)&&layer.h>2*layer.fontSize);
 for(const delta of [{direction:181},{cycles:2.5},{textMotion:'__proto__'},{bend:101},{envelope:'invisible'}])
  assert.throws(()=>validateProject({...doc,layers:[{...layer,...delta}]}));
});
test('even gaps use the rotated dimensions',()=>{
 const layers=[{x:10,w:20,h:40,rotation:0},{x:30,w:20,h:40,rotation:90},{x:110,w:20,h:40,rotation:0}];
 assert.deepEqual(arrange(layers,'x','gap').map(m=>m.delta),[0,30,0]);
 assert.deepEqual(arrange(layers,'x','center').map(m=>m.delta),[50,30,-50]);
});
test('transfer moves colour toward the reference and ignores transparent pixels',()=>{
 const ref=profile({data:[220,50,30,255,10,100,100,0]});
 const image={data:new Uint8ClampedArray([120,120,120,255,2,3,4,0])};
 transfer(image,{ref,color:100,light:100});
 assert.ok(image.data[0]>210&&image.data[2]<36);
 assert.deepEqual([...image.data.slice(4)],[2,3,4,0]);
 assert.ok(validLab({type:'image',pressStyle:{ref,color:100,light:100}}));
 assert.throws(()=>profile({data:[0,0,0,0]}));
});
test('all five brush types are deterministic, local, and bounded',()=>{
 const data=Uint8ClampedArray.from({length:32*32*4},(_,i)=>i%4===3?255:(i>>2)%251);
 for(const tool of ['push','grow','shrink','twist','reverse']){
  const stroke={tool,points:[[.4,.5],[.5,.5]],radius:.28,power:.75};
  assert.ok(validLab({type:'image',liquid:[stroke]}));
  const run=()=>{const img={data:data.slice(),width:32,height:32};replay(img,[stroke]);return img.data};
  const result=run();assert.notDeepEqual(result,data);assert.deepEqual(result,run());
  assert.deepEqual(result.slice(0,500),data.slice(0,500));
  assert.ok(!validLab({type:'image',liquid:[{...stroke,points:[[3,1]]}]}));
  assert.ok(!validLab({type:'image',liquid:Array(90).fill(stroke)}));
 }
});
