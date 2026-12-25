import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EFFECTS,PRESETS} from '../outputs/afterimage-studio/dist/engine.js';
import {discoverEffects,discoverRecipes,startCategory} from '../outputs/afterimage-studio/dist/discover.js';
import {normalizeObjectConfig} from '../outputs/afterimage-studio/dist/object-config.js';
const recipes=(category,q='')=>discoverRecipes(PRESETS,[],EFFECTS,category,q);
test('curated shelves have 12 distinct working entries each and keep the full library accessible',()=>{
 const top=recipes(startCategory('presets'));
 assert.equal(new Set(top.map(p=>p.name)).size,12);
 for(const p of top)for(const e of p.chain)assert.ok(EFFECTS[e.type]);
 const effects=discoverEffects(EFFECTS,startCategory('effects'),'');
 assert.equal(new Set(effects.map(([k])=>k)).size,12);
 assert.equal(recipes('全部').length,PRESETS.length);
 assert.equal(discoverEffects(EFFECTS,'全部','').length,Object.keys(EFFECTS).length);
 assert.equal(startCategory('elements'),'全部');
});
test('search by effect name finds recipes outside the active category, favorites stay separate',()=>{
 const all=recipes('摄影','胶片颗粒');
 assert.ok(all.some(p=>p.cat!=='摄影'));
 assert.ok(all.some(p=>p.name==='水晶橱窗'));
 assert.deepEqual(recipes('收藏','胶片颗粒'),[]);
 assert.ok(discoverEffects(EFFECTS,'精选','曲线').some(([k])=>k==='curves'));
 assert.equal(recipes('精选','not-a-real-preset-386').length,0);
});
test('the retired object editor is absent and old object data is preserved',()=>{
 for(const path of ['index.html','app.js','workbench.js']){
  const text=readFileSync(new URL('../outputs/afterimage-studio/dist/'+path,import.meta.url),'utf8');
  assert.doesNotMatch(text,/objectStudioOpen|object-studio\.(js|css)/);
 }
 const obj=normalizeObjectConfig({kind:'cd',title:'old'});
 assert.equal(obj.kind,'cd');assert.equal(obj.title,'old');
});
