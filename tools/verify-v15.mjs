import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,readFile,unlink,rmdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import createBridge from '../outputs/local-api.cjs';
import {DARKROOM, PRINTS} from '../outputs/afterimage-studio/dist/darkroom.js';
import {applyEffect, buildChain, EFFECTS, PRESETS, makeEffect} from '../outputs/afterimage-studio/dist/engine.js';
import {validateProject} from '../outputs/afterimage-studio/dist/project.js';
import {ProjectSession} from '../outputs/afterimage-studio/dist/project-session.js';

const source=Uint8ClampedArray.from({length:32*24*4},(_,i)=>i%4===3?i%7*42:(i*29)%256);
function run(effect,time=0) {
  const data=source.slice();
  const ctx={getImageData:()=>({data}),putImageData(){}};
  applyEffect({width:32,height:24,getContext:()=>ctx},effect,time,5);
  return data;
}
test('edition and new recipes validate for save/reopen',()=>{
  assert.equal(Object.keys(EFFECTS).length,80);
  assert.equal(PRESETS.length,94);
  for(const p of PRINTS)validateProject({app:'afterimage-studio',version:1,title:'v15',recipe:p.name,width:32,height:24,
    layers:[],background:'#000000',transparent:true,duration:5,effects:buildChain(p)});
});
for(const type in DARKROOM)test(type+' preserves alpha and bypasses at zero strength',()=>{
  const e=makeEffect(type), output=run(e);
  assert.notDeepEqual(output,source);
  for(let i=3;i<source.length;i+=4)assert.equal(output[i],source[i]);
  if(type==='caustics'){
    assert.notDeepEqual(output,run(e,1.25));
    assert.deepEqual(output,run(e,5));
  }
  e.params.amount=0;
  assert.deepEqual(run(e),source);
});
test('failed reopen retains the closed entry and active project',async()=>{
  const s=new ProjectSession({capture:()=>({}),restore:async()=>{throw Error('read failed')}});
  s.entries=[{id:'current'}];s.active='current';s.closed=[{id:'retry'}];
  await assert.rejects(s.reopen('retry'),/read failed/);
  assert.equal(s.active,'current');assert.equal(s.entries.length,1);assert.equal(s.closed[0].id,'retry');
});
async function queue(t){
  let now=0,route;
  const root=await mkdtemp(join(tmpdir(),'afterimage-test-'));
  const server=createServer((req,res)=>route(req,res,req.url));
  server.listen(0,'127.0.0.1');await once(server,'listening');
  route=createBridge({root,port:server.address().port,now:()=>now});
  const session=join(root,'work','local-api-session.json');
  const {url,token}=JSON.parse(await readFile(session));
  t.after(async()=>{
    server.close();
    await unlink(session);await rmdir(join(root,'work'));await rmdir(root);
  });
  async function request(path='',method='GET',payload,code=200,auth=true){
    const response=await fetch(url+'/api/jobs'+path,{method,headers:auth?{authorization:'Bearer '+token}:{},body:JSON.stringify(payload)});
    const data=await response.json();
    assert.equal(response.status,code,JSON.stringify(data));
    return data;
  }
  const post=()=>request('','POST',{op:'commands',commands:[{op:'addText',text:'test'}]},202);
  return {request,post,tick:n=>now+=n};
}
test('HTTP authentication, invalid messages, expiry and single completion',async t=>{
  const {request,post,tick}=await queue(t);
  await request('','GET',undefined,401,false);
  await request('','POST',null,400);
  const first=await post();
  tick(60001);assert.equal(await request('/next'),null);
  await request('/'+first.id,'GET',undefined,404);
  const {id}=await post(), path='/'+id;
  await request(path,'PUT',{result:true},409);
  assert.equal((await request('/next')).commands[0].text,'test');
  assert.equal((await request(path)).commands,undefined);
  assert.equal(await request('/next'),null);
  await request(path,'PUT',{},400);
  await request(path,'PUT',{result:true});
  await request(path,'PUT',{error:'late'},409);
  assert.equal((await request(path)).result,true);
  tick(300001);await request(path,'GET',undefined,404);
});
test('100 pending jobs block admission, completed jobs release slots',async t=>{
  const {request,post}=await queue(t);
  for(let i=0;i<100;i++)await post();
  await request('','POST',{op:'png'},429);
  for(let i=0;i<101;i++){
    const {id}=await request('/next');
    await request('/'+id,'PUT',{result:i});
    await post();
  }
});
