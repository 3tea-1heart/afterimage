import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepInScope,recipeEffects} from '../outputs/afterimage-studio/dist/scope.js';
import {pinchView} from '../outputs/afterimage-studio/dist/touch-view.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
import {filterWithMask} from '../outputs/afterimage-studio/dist/brush-mask.js';

test('append and replace only affect the requested target',()=>{
 const effects=[{target:'a'},{target:'all'},{target:'b'}],recipe=[{target:'all',type:'tone'}];
 for(const id of ['a','b','all']){
  const replaced=recipeEffects(effects,recipe,id,false),appended=recipeEffects(effects,recipe,id,true);
  assert.deepEqual(replaced.slice(0,-1),effects.filter(e=>e.target!==id));
  assert.deepEqual(appended.slice(0,-1),effects);
  assert.equal(appended.at(-1).target,id);
 }
 assert.equal(recipe[0].target,'all');
});
test('stack arrows skip unrelated scopes and stop at their own boundary',()=>{
 const list=['a','b','all','a','b'].map(target=>({target}));
 assert.equal(stepInScope(list,list[0],1),3);
 assert.equal(stepInScope(list,list[4],-1),1);
 assert.equal(stepInScope(list,list[2],-1),-1);
 assert.equal(stepInScope(list,list[3],1),-1);
});
test('moving midpoint preserves its image position with an existing pan',()=>{
 const origin={cx:200,cy:100,x:250,y:130,zoom:.5,min:.1,max:3,panX:20,panY:-5,span:80};
 const move=pinchView(origin,{x:190,y:155},{x:350,y:155});
 assert.deepEqual(move,{zoom:1,panX:-10,panY:-10});
 assert.equal(pinchView(origin,{x:0,y:0},{x:0,y:0}).zoom,.1);
 assert.equal(pinchView(origin,{x:0,y:0},{x:999,y:0}).zoom,3);
});
test('effect mattes reject malformed document and layer data, old projects still load',()=>{
 const doc={app:'afterimage-studio',version:1,title:'poster',width:320,height:160,duration:5,recipe:'',background:'#333333',transparent:true,layers:[],effects:[]};
 const mask={strokes:[],invert:false,disabled:false};
 validateProject(doc);validateProject({...doc,fxMask:mask});
 assert.throws(()=>validateProject({...doc,fxMask:{...mask,strokes:[{}]}}),/效果蒙版/);
 const layer={id:'one',type:'shape',name:'Rect',shape:'rect',x:160,y:80,w:320,h:160,opacity:100,rotation:0,blend:'source-over',color:'#333333'};
 validateProject({...doc,layers:[{...layer,fxMask:mask}]});
 assert.throws(()=>validateProject({...doc,layers:[{...layer,fxMask:{...mask,invert:0}}]}),/效果蒙版/);
});
test('blank, inverted and disabled effect mattes preserve the expected input',()=>{
 let count=0;const apply=()=>count++,mask={strokes:[],invert:true,disabled:false};
 filterWithMask(null,mask,null,apply);assert.equal(count,0);
 filterWithMask(null,{...mask,disabled:true},null,apply);
 filterWithMask(null,{...mask,invert:false},null,apply);
 filterWithMask(null,undefined,null,apply);assert.equal(count,3);
});
