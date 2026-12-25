import test from 'node:test';
import assert from 'node:assert/strict';
import {stamp,groupAt,scaleGroup,copyEffects,validateFilm,detach} from '../outputs/afterimage-studio/dist/film.js';
import {EFFECTS,PRESETS,buildChain} from '../outputs/afterimage-studio/dist/engine.js';
import {HistoryTree} from '../outputs/afterimage-studio/dist/history-tree.js';
function recipe(i,target){
 const p=PRESETS[i];return stamp(buildChain(p),p.name,100,EFFECTS).map(e=>({...e,target}));
}
test('all preset baselines valid, including saved zero strength',()=>{
 for(let i=0;i<PRESETS.length;i++){
  const group=recipe(i,'l');scaleGroup(group,0,EFFECTS);
  for(const e of group)assert.ok(validateFilm(e,EFFECTS[e.type]),PRESETS[i].name);
  const e=group[0];e.film.strength=201;assert.equal(validateFilm(e,EFFECTS[e.type]),false);
 }
});
test('strength is scope-specific and reconstructed from saved parameters',()=>{
 const doc={effects:[...recipe(0,'l'),...recipe(1,'all')]};
 const original=structuredClone(doc);
 scaleGroup(groupAt(doc,'l').items,0,EFFECTS);
 const next=JSON.parse(JSON.stringify(doc));
 assert.equal(groupAt(next,'l').strength,0);assert.equal(groupAt(next,'all').strength,100);
 scaleGroup(groupAt(next,'l').items,100,EFFECTS);assert.deepEqual(next,original);
 detach(next,next.effects[0]);assert.equal(groupAt(next,'l'),null);assert.ok(groupAt(next,'all'));
});
test('version copies have independent ids, targets and parameters',()=>{
 const source=recipe(2,'x'),copy=copyEffects(source,'all');copy[0].params.foo=1;
 assert.notEqual(copy[0].id,source[0].id);assert.equal(source[0].params.foo,undefined);
 assert.equal(copy[0].film,undefined);assert.equal(copy[0].target,'all');
});
test('named version cursor and time survive roundtrip, reject corrupted view',()=>{
 const t=new HistoryTree('old');t.mark('A');t.current.filmView={target:'all',time:2};t.finish('B');
 const restored=HistoryTree.from(t.toJSON());restored.undo('B');assert.equal(restored.current.mark,'A');assert.equal(restored.current.filmView.time,2);
 restored.current.filmView.time=-1;assert.throws(()=>HistoryTree.from(restored.toJSON()));
});
