// Scope belongs to the view. Changing focus never moves effects between targets.
export const inScope=(effects,id)=>effects.filter(e=>e.target===id);
export function stepInScope(effects,e,step){
 const index=effects.indexOf(e);
 if(index<0)return -1;
 for(let i=index+step;i>=0&&i<effects.length;i+=step)if(effects[i].target===e.target)return i;
 return -1;
}
export function recipeEffects(effects,chain,target,append){
 const keep=append?effects:effects.filter(e=>e.target!==target);
 return [...keep,...chain.map(e=>({...e,target}))];
}
export function focusTitle(layer){
 return layer ? (layer.type==='adjustment'?'调整层 · ':'')+layer.name : '未选图层';
}
export function initScope({doc,layer,choose,mode,setMode,setAll,scope,openMask,openStack,reorder,preview,canEdit}){
 const $=id=>document.getElementById(id);
 const section=document.querySelector('[data-section=layers]'),fx=document.querySelector('[data-section=effects]');
 const entry=document.createElement('div');
 entry.id='applyBar';
 entry.innerHTML='<div class="applyLine"><span>作用于</span><select aria-label="配方和效果的作用对象"></select></div><div id="applyMode"><button data-mode="replace">替换</button><button data-mode="append">叠加</button></div><small></small>';
 document.querySelector('.library-filters').before(entry);
 for(const b of entry.querySelectorAll('button'))b.onclick=()=>setMode(b.dataset.mode);
 const select=entry.querySelector('select');
 const control=fx.querySelector('.target-control');
 for(const id of ['effectScope','targetName']){const el=$(id);el.hidden=true;document.body.append(el)}
 control.innerHTML='<div class="applyLine"><span>查看与编辑</span><select id="stackFocus" aria-label="查看与编辑的作用对象"></select></div><div class="fxSummary"><span></span><button id="fxBrush">效果蒙版</button></div>';
 // The original scope selector is retained for host shortcuts and automation.
 const brush=$('fxBrush');
 brush.onclick=()=>openMask(true);
 for(const input of [select,$('stackFocus')])input.onchange=()=>{
  if(input.value==='all')setAll(true);
  else choose(input.value,true);
 };
 const strip=document.querySelector('.recipe-strip');
 fx.querySelector('.panel-note').textContent='从上往下依次生效 · 点名称调参数';
 fx.append($('exposure'),strip);
 const guide=document.createElement('button');guide.textContent='操作说明';guide.id='scopeGuide';
 guide.onclick=()=>$('aboutOpen').click();strip.querySelector('.recipe-tools').append(guide);
 strip.querySelector('.eyebrow').textContent='作品 / 最近操作';
 const heading=section.querySelector('.layer-heading');
 const tools=document.createElement('div');
 tools.id='layerNav';
 tools.innerHTML='<div class="chosen"><strong></strong><button id="inspectChain">效果</button><button id="layerBrush">蒙版</button></div><div class="layerViews"><button data-page="list">列表</button><button data-page="props">属性</button><button data-page="tools">工具</button><button data-page="shape">形状蒙版</button></div>';
 section.prepend(tools);
 const bulk=document.createElement('div');
 bulk.id='stackOps';
 bulk.innerHTML='<button data-op="up">上移</button><button data-op="down">下移</button><button data-op="copy">复制</button><button data-op="delete">删除</button>';
 const search=$('layerSearch');
 const browse=document.createElement('button');
 browse.textContent='＋ 图层';browse.id='layerCreate';
 bulk.prepend(browse);
 browse.onclick=()=>{section.dataset.create=section.dataset.create==='yes'?'no':'yes';browse.setAttribute('aria-expanded',section.dataset.create==='yes')};
 search.type='search';search.placeholder='查找图层';
 heading.after(search,bulk);
 const adjustment=section.querySelector('.adjustment-tools');
 adjustment.hidden=true;
 $('newAdjustment').onclick=()=>{adjustment.hidden=!adjustment.hidden;$('newAdjustment').setAttribute('aria-expanded',!adjustment.hidden)};
 bulk.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>$('layerProps').querySelector('[data-layer="'+b.dataset.op+'"]')?.click());
 $('layerBrush').onclick=()=>openMask(false);
 $('inspectChain').onclick=openStack;
 function page(key){
  section.dataset.page=key;
  if(key!=='list'){section.dataset.create='no';adjustment.hidden=true;browse.setAttribute('aria-expanded','false')}
  tools.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===key));
  section.scrollTop=0;
  if(document.body.dataset.panel==='layers')document.querySelector('.inspector').scrollTop=0;
  if(key==='list')reveal();
 }
 function reveal(){
  const row=$('layers').querySelector('.active:not([hidden])'),host=$('layers');
  if(!row||!host.clientHeight)return;
  const a=host.getBoundingClientRect(),b=row.getBoundingClientRect();
  if(b.y<a.y||b.bottom>a.bottom)host.scrollTop+=b.y-a.y-(a.height-b.height)/2;
 }
 tools.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));
 let signature='',lastId;
 function sync(){
  const d=doc(),l=layer(),all=scope()==='all',id=all?'all':l?.id;
  const key=JSON.stringify(d.layers.map(x=>[x.id,x.name,x.locked,x.hidden,x.type]));
  if(key!==signature){
   signature=key;
   for(const s of [select,$('stackFocus')]){
    s.replaceChildren(new Option('整幅作品 · 合成后','all'),new Option('请选择图层',''));
    s.options[1].disabled=true;
    for(const [i,x] of [...d.layers].reverse().entries())s.add(new Option((d.layers.length-i)+' · '+focusTitle(x)+(x.locked?' (锁定)':x.hidden?' (隐藏)':''),x.id));
   }
  }
  if(lastId!==l?.id){
   lastId=l?.id;
   if(l&&search.value&&!l.name.toLowerCase().includes(search.value.toLowerCase()))search.value='';
   requestAnimationFrame(reveal)
  }
  if(!l&&section.dataset.page!=='list')page('list');
  const count=inScope(d.effects,id).length,global=inScope(d.effects,'all').length;
  const blocked=!all&&!canEdit(l);entry.dataset.context=blocked||count||global||d.layers.length>1||all||mode()==='append'?'show':'quiet';
  const caption=all?'整幅作品':focusTitle(l);
  for(const s of [select,$('stackFocus')]){s.value=id||'';s.title=caption}
  const append=mode()==='append';
  entry.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode()));
  const isRecipe=document.body.dataset.library==='presets';
  entry.dataset.blocked=String(!!blocked);
  entry.querySelector('small').textContent=blocked?(!l?'先选图层，或切到整幅作品':l.locked?'已锁定，请解锁后编辑':l.hidden?'已隐藏，请先显示图层':'当前时刻不可见'):(isRecipe?(append?'点击叠加，保留已有 '+count+' 项':count?'点击替换已有 '+count+' 项，＋ 单次叠加':'点击应用配方，＋ 单次叠加'):'点击添加一个效果，保留已有 '+count+' 项');
  const mask=all?d.fxMask:l?.type==='adjustment'?l.brushMask:l?.fxMask;
  brush.disabled=blocked||!count&&!mask;
  brush.textContent=(mask?mask.disabled?'已停用 · ':'● ':'＋ ')+'效果蒙版';
  control.querySelector('.fxSummary span').textContent=all?'所有图层合成后':l?.type==='adjustment'?'只改下方图层':'本层 '+count+' 项 · 全图另有 '+global+' 项';
  tools.querySelector('strong').textContent=captionFor(l);
  tools.querySelector('strong').title=focusTitle(l);
  $('inspectChain').textContent='效果 '+inScope(d.effects,l?.id).length;
  $('layerBrush').textContent=(l?.brushMask?'● ':'')+(l?.type==='adjustment'?'调整蒙版':'图层蒙版');
  $('layerBrush').disabled=!canEdit(l);$('inspectChain').disabled=!l;
  tools.querySelectorAll('[data-page]').forEach(b=>b.disabled=!l&&b.dataset.page!=='list');
  bulk.querySelectorAll('[data-op]').forEach(b=>b.disabled=!l||l.locked||b.dataset.op==='up'&&l===d.layers.at(-1)||b.dataset.op==='down'&&l===d.layers[0]);
  $('effectCount').textContent=count;
  $('reset').title='清空「'+caption+'」的 '+count+' 项效果';
  $('reset').disabled=!count||blocked;
  $('addEffectHint').disabled=blocked;
  for(const row of $('layers').children){
   const x=d.layers.find(v=>v.id===row.dataset.id);if(!x)continue;
   const n=inScope(d.effects,x.id).length;
   const note=(x.locked?'已锁 · ':x.hidden?'隐藏 · ':'')+({text:'文字',image:'图片',shape:'形状',adjustment:'调整下方',sticker:'贴纸'}[x.type])+(n?' · '+n+' 效果':'')+(x.brushMask||x.mask&&x.mask.type!=='none'?' · 层蒙版':'')+(x.fxMask?' · 效果蒙版':'');
   const meta=row.querySelector('small');if(meta&&meta.textContent!==note)meta.textContent=note;
  }
 }
 function captionFor(l){return l?(l.locked?'锁定 · ':l.hidden?'隐藏 · ':'')+l.name:'未选择'}
 const paths={
  lock:'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0v3',
  unlock:'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0',
  eye:'M2 12Q12 -2 22 12Q12 26 2 12z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  hidden:'M3 3l18 18 M2 12Q5 8 7 8M10 6Q17 5 22 12L19 15M15 18Q7 19 2 12'
 };
 function paintRow(el,l){
  el.dataset.id=l.id;
  const name=el.querySelector('.layer-name'),main=document.createElement('button');
  main.className='pickLayer';main.setAttribute('aria-pressed',l===layer());main.title=l.name+' · 再点一次编辑属性';
  el.prepend(main);const icon=el.querySelector('.layer-icon'),info=document.createElement('span');
  info.append(name,document.createElement('small'));main.append(icon,info);
  if(l.type==='image')preview(icon,l);
  else if(l.type==='shape')icon.style.borderBottom='4px solid '+l.color;
  main.onclick=e=>{
   if(l===layer()&&scope()===l.id){page('props');return}
   choose(l.id);
  };
  const grip=document.createElement('button');
  grip.className='grip';grip.title='拖动排序 · '+l.name;grip.setAttribute('aria-label',grip.title);
  grip.innerHTML='<svg viewBox="0 0 24 24"><path stroke-dasharray="0.1 5" stroke-width="3" d="M9 7v11M15 7v11"/></svg>';
  grip.disabled=l.locked;el.prepend(grip);
  grip.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();const i=doc().layers.indexOf(l);
   const target=doc().layers[i+(e.key==='ArrowUp'?1:-1)];if(!target)return;
   reorder(l.id,target.id,e.key==='ArrowUp');
   $('layers').querySelector('.active .grip')?.focus();
  };
  grip.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   e.preventDefault();grip.setPointerCapture(e.pointerId);
   const list=$('layers'),r=list.getBoundingClientRect(),start=e.clientY;
   let target,above,tick,y=start;
   const clear=()=>{if(target)delete target.dataset.drop};
   function draw(){
    if(!grip.isConnected)return;
    clear();target=null;
    if(Math.abs(y-start)>4){
     if(y<r.top+16)list.scrollTop-=7;else if(y>r.bottom-16)list.scrollTop+=7;
     const rows=[...list.children].filter(row=>!row.hidden);
     target=rows.find(row=>row.getBoundingClientRect().bottom>=y)||rows.at(-1);
     if(target&&target!==el){
      const b=target.getBoundingClientRect();above=y<b.top+b.height/2;
      target.dataset.drop=above?'above':'below';
     }
    }
    tick=requestAnimationFrame(draw);
   }
   draw();
   grip.onpointermove=ev=>{y=ev.clientY};
   grip.onpointerup=grip.onlostpointercapture=grip.onpointercancel=ev=>{
    cancelAnimationFrame(tick);clear();
    grip.onpointerup=grip.onlostpointercapture=grip.onpointercancel=grip.onpointermove=null;
    if(ev.type==='pointerup'&&target&&target!==el)reorder(l.id,target.dataset.id,above);
   };
  };
  for(const [role,key,label] of [['lock',l.locked?'lock':'unlock',l.locked?'解锁':'锁定'],['hide',l.hidden?'hidden':'eye',l.hidden?'显示':'隐藏']]){
   const b=el.querySelector('[data-'+role+']');
   b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';
   b.title=label+' '+l.name;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',role==='lock'?l.locked:l.hidden);
  }
 }
 new ResizeObserver(reveal).observe($('layers'));
 page('list');
 return {sync,page,paintRow,reveal};
}
