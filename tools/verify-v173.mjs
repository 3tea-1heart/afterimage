import {test} from 'node:test';
import assert from 'node:assert/strict';
import {glyphs,envelopeAt,flatMesh,meshStart,validFoundry,CASTS,KINETIC,assetKey} from '../outputs/afterimage-studio/dist/foundry.js';
import {NET} from '../outputs/afterimage-studio/dist/dialup.js';
import {composeTemplate,TEMPLATES} from '../outputs/afterimage-studio/dist/templates.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
import {smallFile,readSmall} from '../outputs/afterimage-studio/dist/compact.js';
const base={app:'afterimage-studio',version:1,title:'Home',duration:5,recipe:''};
const make=(type,props)=>({id:crypto.randomUUID(),type,opacity:100,rotation:0,blend:'source-over',...props});
const photo={src:'data:image/png;base64,YWJj'};
const doc=name=>({...base,...composeTemplate(name,photo,make,true)});
test('new layouts, badges and editable labels are wired to the registry',()=>{
 assert.ok(TEMPLATES.length>=25);
 assert.equal(Object.keys(NET).length,16);
 const project=doc('homepage');
 for(const [decal,info] of Object.entries(NET)){
  const layer=project.layers.find(l=>l.decal==='blinkie');
  validateProject({...project,effects:[],layers:[{...layer,decal,badge:info[3]||undefined}]});
  assert.throws(()=>validateProject({...project,effects:[],layers:[{...layer,decal,badge:'x'.repeat(61)}]}));
 }
});
test('cubic envelope keeps boundaries in order and preserves straight lines',()=>{
 for(let i=0;i<=100;i++){
  assert.deepEqual(envelopeAt(flatMesh,i/100),[0,1]);
  assert.ok(envelopeAt(meshStart,i/100)[1]>.19);
 }
 assert.deepEqual(envelopeAt(meshStart,0),[(meshStart[0]+meshStart[4])/2,1+meshStart[4]-meshStart[0]]);
 assert.ok(validFoundry({type:'text',mesh:meshStart}));
 for(const bad of [{mesh:[1]},{mesh:[.4,0,0,0,-.8,0,0,0]},{textureId:'data:file'},{phaseOffset:-101},{reverseTime:1}])
  assert.equal(validFoundry({type:'text',...bad}),false);
});
test('motion can be combined with each material and keeps graphemes intact',()=>{
 assert.deepEqual(glyphs('小窝👍🏻é'),['小','窝','👍🏻','é']);
 const project=doc('knockout'),l=project.layers.find(v=>v.textureId);
 for(const lettering of Object.keys(CASTS))for(const textMotion of Object.keys(KINETIC)){
  validateProject({...project,layers:[{...l,lettering,textMotion,reverseTime:true,phaseOffset:40}]});
 }
});
test('AIZ photo type uses a stable reference and no extra embedded image',async()=>{
 const project=doc('knockout'),copy=await readSmall(await smallFile(project));
 const layer=copy.layers.find(v=>v.textureId),picture=copy.layers.find(v=>v.type==='image');
 assert.equal(layer.textureId,picture.id);
 assert.equal(layer.src,undefined);
 assert.deepEqual(layer.mesh,project.layers.find(v=>v.textureId).mesh);
 validateProject({...copy,layers:copy.layers.filter(v=>v!==picture)});
 assert.equal(assetKey(picture),assetKey(picture));
 assert.notEqual(assetKey(picture),assetKey({...picture}));
});
