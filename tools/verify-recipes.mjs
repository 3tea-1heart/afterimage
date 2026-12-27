import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeRecipes,decodeRecipes,planImport,byteLimit} from '../outputs/afterimage-studio/dist/recipe-pack.js';
import {PRESETS,EFFECTS,buildChain} from '../outputs/afterimage-studio/dist/engine.js';

const specs={glow:{params:[{key:'gain',min:-5,max:10}],color:'#fffabc'}};
function sample(gain=4) {
  return {name:'一张未寄出的底片',author:'A',tags:'街景',suitable:'傍晚',usage:'整幅作品',strength:0,
    chain:[{type:'glow',enabled:false,params:{gain},color:'#ABCDEF'}]};
}
test('portable settings preserve zero strength and disabled effects, omit private fields',()=>{
  const recipe=sample();
  recipe.photo='DO-NOT-SHARE';
  Object.assign(recipe.chain[0],{layerId:'DO-NOT-SHARE',mask:'DO-NOT-SHARE',target:'DO-NOT-SHARE'});
  recipe.chain[0].params.path='DO-NOT-SHARE';
  const raw=encodeRecipes([recipe],specs);
  assert.ok(!raw.includes('DO-NOT-SHARE'));
  const [copy]=decodeRecipes(raw,specs);
  assert.equal(copy.strength,0);
  assert.equal(copy.chain[0].enabled,false);
  assert.equal(copy.chain[0].target,'all');
  assert.equal(copy.chain[0].color,'#abcdef');
  assert.equal(copy.author,recipe.author);
  assert.equal(encodeRecipes([copy],specs),raw);
});
test('same names never overwrite local settings, retries are idempotent',()=>{
  const local=[sample()],incoming=[sample(2),sample(2),sample(),sample(5)];
  const before=JSON.stringify([local,incoming]);
  const plan=planImport(local,incoming,specs);
  assert.deepEqual(plan.map(p=>p.action),['rename','skip','skip','rename']);
  assert.equal(plan[0].recipe.name,'一张未寄出的底片 (2)');
  assert.equal(plan[3].recipe.name,'一张未寄出的底片 (3)');
  const after=[...plan.filter(p=>p.action==='rename').map(p=>p.recipe),...local];
  assert.ok(planImport(after,incoming,specs).every(p=>p.action==='skip'));
  assert.equal(JSON.stringify([local,incoming]),before);
});
test('renamed entries fit the editor even at the Unicode length boundary',()=>{
  const old=sample(),incoming=sample(0);
  old.name=incoming.name='x'.repeat(35)+'🌙夜景图';
  const [entry]=planImport([old],[incoming],specs);
  assert.ok(entry.recipe.name.length<=40 && !entry.recipe.name.includes('\ud83c'));
});
test('one broken effect rejects the whole incoming batch',()=>{
  const text=encodeRecipes([sample(),sample(0)],specs);
  for (const change of [
    p=>p.version++,p=>p.recipes[1].strength=201,p=>p.recipes[1].chain[0].color='red',
    p=>p.recipes[1].chain[0].params.gain=15,p=>p.recipes[1].chain[0].enabled='yes',
    p=>p.recipes[1].chain[0].type='constructor',p=>p.recipes[1].chain[0].type='__proto__',
    p=>p.recipes[1].chain=[],p=>p.recipes[1].chain=Array(41).fill(p.recipes[0].chain[0])
  ]) {
    const invalid=JSON.parse(text);
    change(invalid);
    assert.throws(()=>decodeRecipes(JSON.stringify(invalid),specs));
  }
  assert.throws(()=>decodeRecipes('x'.repeat(byteLimit+1),specs));
  assert.throws(()=>encodeRecipes(Array(101).fill(sample()),specs));
  assert.throws(()=>decodeRecipes('[]',specs));
});
test('all shipped preset effect chains survive the portable format',()=>{
  for (const p of PRESETS) {
    const chain=buildChain(p);
    const text=encodeRecipes([{name:p.name,chain}],EFFECTS);
    const [roundTrip]=decodeRecipes(text,EFFECTS);
    const restored=buildChain(roundTrip);
    assert.equal(restored.length,chain.length);
    for (const [i,e] of restored.entries()) {
      assert.equal(e.type,chain[i].type);
      for(const spec of EFFECTS[e.type].params) assert.equal(e.params[spec.key],chain[i].params[spec.key]);
    }
  }
});
