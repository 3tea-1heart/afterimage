// Keep discovery order independent of the renderer and the saved preset format.
export const picks=['潮汐暗房','钴蓝朱红','江户纸上','水晶橱窗','夜景胶片','掌机来信','撕开晚霞','蓝晒标本','失真信号','光盘里的海','极光地形','暖灰银盐'];
export const tools=['tone','pixelsort','rgb','riso','grain','cycle','woodprint','bars','pixel','glitch','lens','fluted'];
export const startCategory=tab=>['presets','effects'].includes(tab)?'精选':'全部';
const matches=(q,...values)=>values.join(' ').toLowerCase().includes(q);
export function discoverRecipes(presets,favorites,effects,category,q){
 const source=category==='收藏'?favorites:presets;
 if(q)return source.filter(p=>matches(q,p.name,p.en,p.desc,p.cat,p.tags,p.suitable,p.author,...p.chain.map(e=>effects[e.type]?.name)));
 if(category==='精选')return picks.map(name=>source.find(p=>p.name===name)).filter(Boolean);
 return source.filter(p=>category==='全部'||category==='收藏'||p.cat===category);
}
export function discoverEffects(effects,category,q){
 if(!q&&category==='精选')return tools.filter(k=>effects[k]).map(k=>[k,effects[k]]);
 return Object.entries(effects).filter(([key,e])=>q?matches(q,e.name,e.desc,key,e.cat):category==='全部'||e.cat===category);
}
