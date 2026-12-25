// Strength belongs to an applied group, not the last slider moved in the UI.
export function groupAt(doc,target){
 const list=doc.effects.filter(e=>e.target===target);
 const meta=list.findLast(e=>e.film)?.film;
 if(!meta)return null;
 return {...meta,items:list.filter(e=>e.film?.id===meta.id)};
}
export function scaleGroup(items,amount,effects){
 for(const e of items){
  e.film.strength=amount;
  for(const p of effects[e.type].params){
   const n=e.film.base[p.key];
   if(Number.isFinite(n))e.params[p.key]=Math.max(p.min,Math.min(p.max,Math.round(n*amount)/100));
  }
 }
}
export function stamp(items,name,strength,effects){
 const id=crypto.randomUUID();
 for(const e of items)e.film={id,name,strength,base:{...e.params}};
 if(strength!==100)scaleGroup(items,strength,effects);
 return items;
}
export function detach(doc,e){
 if(!e.film)return;
 const id=e.film.id;
 for(const item of doc.effects)if(item.film?.id===id&&item.target===e.target)delete item.film;
}
export function validateFilm(e,spec){
 const f=e.film;
 return f===undefined||!!(f&&typeof f.id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(f.id)&&typeof f.name==='string'&&f.name.length<=100&&Number.isFinite(f.strength)&&f.strength>=0&&f.strength<=200&&spec.params.every(p=>Number.isFinite(f.base?.[p.key])&&f.base[p.key]>=p.min&&f.base[p.key]<=p.max));
}
export function filmInfo(doc,view={}){
 const target=view.target??doc.effects.at(-1)?.target??doc.layers.at(-1)?.id;
 const group=groupAt(doc,target),layer=doc.layers.find(l=>l.id===target);
 return {target,title:group?.name||doc.recipe,strength:group?.strength,scope:target==='all'?'整幅作品':layer?.name||'未选图层',effects:doc.effects.filter(e=>e.target===target)};
}
export function versionTitle(n,index){
 return n.mark||(index===0?'初始画面':'当前编辑');
}
export function copyEffects(items,target){
 return structuredClone(items).map(e=>{
  e.id=crypto.randomUUID();e.target=target;delete e.film;return e;
 });
}
