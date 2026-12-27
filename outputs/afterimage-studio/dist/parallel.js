import {filmInfo,versionTitle} from './film.js';
import {zipPNGs} from './sheets.js';

const $=id=>document.getElementById(id);
const create=(tag,name,text)=>{
 const el=document.createElement(tag);if(name)el.className=name;if(text!=null)el.textContent=text;return el;
};
function dialog(name,markup){
 const d=create('dialog','filmDialog');d.id=name;d.innerHTML=markup;
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 d.querySelector('.filmClose').onclick=()=>d.close();return d;
}
function button(text,fn,title){
 const b=create('button','',text);b.onclick=fn;if(title)b.title=title;return b;
}
const safe=name=>name.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,55);
const png=canvas=>new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(Error('无法编码 PNG')),'image/png'));
const header=(section,title)=>'<div class="filmHead"><div><small>'+section+'</small><h2>'+title+'</h2></div><button class="filmClose" aria-label="关闭">×</button></div>';
const notify=(d,msg)=>d.querySelector('[role=status]').textContent=msg;
const label=info=>info.title+(info.strength==null?'':' · '+info.strength+'%');

export function mountParallel(api){
 const pins=new Map();
 const {effects,save,renderFrame,commit,tree,project,unpack,tell}=api;
 const pinned=()=>tree().nodes.find(n=>n.id===pins.get(project())?.id);
 function entry(n,view=n.filmView){
  const doc=unpack(n.snapshot);
  return {id:n.id,name:versionTitle(n,n===tree().nodes[0]?0:1),mark:n.mark,view,doc,info:filmInfo(doc,view)};
 }
 const current=()=>entry(tree().current,api.view());
 const ensure=()=>{api.pause();tree().finish(api.pack())};
 function pin(v){
  pins.set(project(),{id:v.id,view:v.view});
  $('recipeAB').textContent='对照 A / B';
  tell('已固定 A · '+label(v.info)+'，换配方后点「对照 A / B」');
 }
 function mark(v,name){
  const n=tree().nodes.find(n=>n.id===v.id);
  if(!n)throw Error('此版本已不存在');
  const text=name.trim().slice(0,80)||v.info.title;
  if(tree().nodes.some(x=>x!==n&&x.mark===text))throw Error('已有同名版本，请换一个名字');
  n.mark=text;n.filmView=v.view;commit();
 }
 // Keep the two stills in memory. Neither a project snapshot nor the asset pool
 // crosses the boundary. Only explicitly recorded numeric settings survive.
 const frameTime=v=>Math.max(0,Math.min(Number(v.view?.time)||0,v.doc.duration));
 function updatePairCount(){
  const b=$('filmNotes');
  if(b){b.hidden=!tree().labPairs.length;b.textContent='暗房记录 · '+tree().labPairs.length;}
 }
 function pairList(){
  const history=tree(),owner=project();
  const d=dialog('filmNotesList',header('HALF SECOND','暗房记录')+
   '<p role="status">最近记录在前。移除记录会保留底片和历史分支。</p><div class="notes"></div>');
  const list=d.querySelector('.notes');
  const byId=new Map(history.nodes.map((n,i)=>[n.id,{n,i}]));
  const title=(id,t)=>{
   const {n,i}=byId.get(id);
   return '#'+(i+1)+' '+versionTitle(n,i)+' · '+t.toFixed(2)+' s';
  };
  const active=()=>d.open&&owner===project()&&history===tree();
  function refresh(){
   list.replaceChildren();
   for(const note of history.labPairs){
    const {a,b,ta,tb}=note;
    const row=create('section');
    row.append(create('p','','A　'+title(a,ta)),create('p','','B　'+title(b,tb)));
    const actions=create('div','filmActions');
    const open=button('回到暗房',()=>{
     if(!active())return;
     const load=(id,time)=>entry(byId.get(id).n,{time});
     d.close();
     openLab(load(a,ta),load(b,tb));
    });
    open.className='filmPrimary';
    const remove=button('移除',()=>{
     if(!active())return;
     const cancel=button('取消',()=>{actions.replaceChildren(open,remove);remove.focus()});
     const confirm=button('确认移除记录',()=>{
      if(!active())return;
      if(history.forgetPair(note)){commit(true);updatePairCount()}
      if(!history.labPairs.length)d.close();else refresh();
     });
     actions.replaceChildren(cancel,confirm);cancel.focus();
    });
    actions.append(open,remove);row.append(actions);list.append(row);
   }
  }
  refresh();d.showModal();
 }
 async function openLab(a,b){
  if(!a||!b||$('filmLab'))return;
  const owner=project(),history=tree();
  const key={a:a.id,b:b.id,ta:frameTime(a),tb:frameTime(b)};
  const d=dialog('filmLab',header('HALF SECOND','半秒 · 双图暗房')+
   '<p role="status">准备两张底片…</p>');
  d.setAttribute('aria-label','半秒 · 双图暗房');
  d.querySelector('.filmClose').setAttribute('aria-label','退出暗房，放弃未记录的调整');
  const frame=create('iframe');
  frame.title='双图对齐与导出';
  frame.hidden=true;
  d.showModal();
  try{
   const images=[];
   for(const [i,v] of [a,b].entries()){
    notify(d,'正在渲染 '+(i?'B':'A')+' · '+v.name);
    const canvas=await renderFrame(v,2048);
    if(!d.open)return;
    images.push({canvas,name:v.name});
   }
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('暗房加载超时，请检查网络后重试')),15000);
    const done=()=>{clearTimeout(timer);resolve()};
    frame.addEventListener('load',done,{once:true});
    d.addEventListener('close',done,{once:true});
    frame.src='./half-second.html';
    d.append(frame);
   });
   if(!d.open)return;
   const receive=frame.contentWindow.loadFilmPair;
   if(typeof receive!=='function')throw Error('未能加载暗房，请刷新页面或使用独立实验页');
   const valid=()=>d.open&&project()===owner&&tree()===history;
   if(!valid())throw Error('工程已切换，请重新打开');
   receive(images,save,{
    saved:history.findPair(key)?{...history.findPair(key)}:null,
    record(settings){
     if(!valid())throw Error('工程已切换，请重新打开');
     if(history.rememberPair(key,settings)){commit(true);updatePairCount()}
    }
   });
   d.querySelector('[role=status]').hidden=true;
   frame.hidden=false;
   frame.focus();
  }catch(e){
   frame.remove();
   if(d.open)notify(d,'未能打开双图暗房 · '+e.message);
  }
 }
 function compare(a,b){
  const d=dialog('filmCompare',header('A / B　·　仅供对照','比较底片')+
   '<div class="filmModes"><button data-kind="pair">并排</button><button data-kind="split">分割</button><button data-kind="a">仅 A</button><button data-kind="b">仅 B</button></div><div class="filmPair"></div><input id="filmDivider" aria-label="分割位置" type="range" min="0" max="100" value="50" hidden><div class="filmCaptions"></div><p role="status">只读预览 · 关闭后回到原来的编辑位置</p>');
  const pair=d.querySelector('.filmPair'),captions=d.querySelector('.filmCaptions'),divider=d.querySelector('input');
  const select=kind=>{
   d.dataset.kind=kind;divider.hidden=kind!=='split';
   for(const btn of d.querySelectorAll('[data-kind]'))btn.setAttribute('aria-pressed',kind===btn.dataset.kind);
  };
  divider.oninput=()=>pair.style.setProperty('--cut',divider.value+'%');
  for(const btn of d.querySelectorAll('[data-kind]'))btn.onclick=()=>select(btn.dataset.kind);
  d.querySelector('.filmModes').append(button('送入半秒',()=>openLab(a,b),'按 A、B 顺序进入双图暗房'));
  select('pair');d.showModal();
  for(const [i,v] of [a,b].entries()){
   const side=i?'B':'A',caption=create('section'),box=create('div'),info=v.info;
   pair.append(box);captions.append(caption);
   caption.append(create('strong','',side+'　'+(v.mark||info.title)),create('small','',info.scope+' · '+label(info)),
    create('small','',info.effects.map(e=>effects[e.type].name+(e.enabled?'':'（关）')).join(' → ')||'无效果'));
   const edit=button('继续编辑 '+side,async()=>{try{await api.restore(v);d.close();$('filmWall')?.close()}catch(e){notify(d,e.message)}});
   const keep=button('命名 '+side,()=>nameVersion(v,()=>{notify(d,'已保存到平行底片');caption.firstChild.textContent=side+'　'+tree().nodes.find(n=>n.id===v.id).mark}));
   caption.append(edit,keep);
   renderFrame(v,1350).then(c=>{if(d.open)box.append(c)}).catch(e=>notify(d,e.message));
  }
 }
 function nameVersion(v,done){
  const d=dialog('filmName',header('VERSION','版本名称')+'<form><input aria-label="版本名称" maxlength="80" required><p role="status"></p><button class="filmPrimary">保存版本</button></form>');
  const input=d.querySelector('input');input.value=v.mark||v.info.title;
  d.querySelector('form').onsubmit=e=>{e.preventDefault();try{mark(v,input.value);d.close();done()}catch(e){notify(d,e.message)}};
  d.showModal();input.select();
 }
 async function wall(){
  ensure();
  const d=dialog('filmWall',header('AFTERIMAGE　/　18','平行底片')+
   '<div class="filmActions"><button class="filmPrimary" id="filmSave">＋ 保存当前版本</button><button id="pinCurrent">固定当前为 A</button><button id="usePin">A / B 对照</button><button id="filmNotes" hidden>暗房记录</button><button id="filmAuthor">收藏为配方</button><button id="filmTransfer">迁移配方</button></div><p role="status"></p><div class="filmGrid"></div><div class="filmFoot"><span></span><button id="filmDiff">对照两版</button><button id="filmPairLab" title="按勾选顺序放入表图 A、里图 B">送入半秒</button><select id="filmSize" aria-label="导出长边"><option value="4096">作品尺寸</option><option value="1600">1600 px</option><option value="800">800 px</option></select><button id="filmExport" class="filmPrimary">导出所选</button></div>');
  $('filmNotes').onclick=pairList;
  updatePairCount();
  const grid=d.querySelector('.filmGrid'),chosen=new Map(),live=current();
  let generation=0,busy=false;
  const showSelection=()=>{
   d.querySelector('.filmFoot span').textContent='已选 '+chosen.size+' 版';
   $('filmDiff').disabled=$('filmPairLab').disabled=chosen.size!==2;
   const ids=[...chosen.keys()];
   for(const card of grid.children){
    const order=ids.findIndex(id=>String(id)===card.dataset.version);
    card.dataset.frame=order<0||ids.length>2?card.dataset.number:order?'B · 里图':'A · 表图';
   }
   $('filmExport').disabled=!chosen.size;
   $('filmExport').textContent=chosen.size>1?'导出 ZIP':'导出 PNG';
  };
  const refresh=async()=>{
   const token=++generation;grid.replaceChildren();chosen.clear();showSelection();
   const origin=tree().nodes.findLast(n=>n.filmSource)||tree().nodes[0];
   const nodes=[origin,...tree().nodes.filter(n=>n!==origin&&(n.mark||n.id===live.id||n===pinned()))];
   $('usePin').disabled=!pinned();
   notify(d,pinned()?'已固定 A · '+label(entry(pinned(),pins.get(project()).view).info)+'　/　B 为当前编辑':'保存值得保留的画面。先勾表图 A，再勾里图 B，点「送入半秒」。多选可导出。');
   const queue=[];
   for(const n of nodes){
    const isLive=n.id===live.id;
    const v=entry(n,isLive&&!n.mark?live.view:n.filmView),card=create('article'),img=create('button','filmThumb'),check=create('input'),name=create('label'),meta=create('small'),actions=create('div','filmRow');
    if(n===origin&&!v.mark)v.name='初始画面';
    card.dataset.number=card.dataset.frame=String(queue.length+1).padStart(2,'0');
    check.type='checkbox';check.onchange=()=>{if(check.checked)chosen.set(v.id,v);else chosen.delete(v.id);showSelection()};
    card.dataset.current=String(isLive);card.dataset.version=n.id;
    name.append(check,create('strong','',v.name));
    if(isLive)name.append(create('em','','当前'));
    meta.textContent=label(v.info)+'　'+v.doc.width+' × '+v.doc.height;
    img.setAttribute('aria-label','查看 '+v.name);img.title='和当前画面对照';img.onclick=()=>compare(v,live);
    const edit=button('继续编辑',async()=>{try{await api.restore(v);d.close();$('filmWall')?.close()}catch(e){notify(d,e.message)}});
    actions.append(edit,button(v.mark?'改名':'命名',()=>nameVersion(v,refresh)),button('复制效果',()=>copyPicker(v,d), '选择一个效果或整组，追加到当前编辑对象'));
    if(v.mark)actions.append(button('×',()=>{n.mark='';commit();refresh();notify(d,'已取消命名，历史记录保留')},'取消命名，历史节点仍保留'));
    card.append(img,name,meta,actions);grid.append(card);
    queue.push(async()=>{try{const c=await renderFrame(v,480);img.append(c)}catch{img.textContent='预览失败 · 请检查素材'}});
   }
   for(const job of queue){await new Promise(r=>requestAnimationFrame(r));if(!d.open||generation!==token)return;await job()}
  };
  $('filmSave').onclick=()=>nameVersion(current(),refresh);
  $('pinCurrent').onclick=()=>{pin(current());d.close()};
  $('usePin').onclick=()=>compare(entry(pinned(),pins.get(project()).view),live);
  $('filmPairLab').onclick=()=>openLab(...chosen.values());
  $('filmDiff').onclick=()=>compare(...chosen.values());
  $('filmAuthor').onclick=()=>api.author();
  $('filmTransfer').onclick=()=>api.transfer();
  $('filmExport').onclick=async()=>{
   if(busy)return;busy=true;
   const list=[...chosen.values()],size=Number($('filmSize').value),files=[],names=[];
   grid.inert=true;d.querySelector('.filmFoot').inert=true;d.querySelector('.filmActions').inert=true;
   try{
    let bytes=0;
    for(const [i,v] of list.entries()){
     notify(d,'生成第 '+(i+1)+' / '+list.length+' 张，关闭可取消');
     await new Promise(r=>setTimeout(r,20));if(!d.open)return;
     const c=await renderFrame(v,size),blob=await png(c);c.width=c.height=1;
     if(!d.open)return;
     bytes+=blob.size;if(bytes>180*1024*1024)throw Error('导出超过 180 MB，请减少版本数或尺寸');
     names.push(String(i+1).padStart(2,'0')+'-'+safe(v.name)+'.png');
     if(list.length===1)await save(blob,names[0]);else files.push(new Uint8Array(await blob.arrayBuffer()));
    }
    if(files.length&&d.open)await save(zipPNGs(files,names),'Afterimage-versions.zip');
    notify(d,'已生成 '+list.length+' 张 PNG · 当前编辑未变化');
   }catch(e){notify(d,e.message)}finally{busy=false;grid.inert=d.querySelector('.filmFoot').inert=d.querySelector('.filmActions').inert=false}
  };
  d.showModal();refresh();
 }
 function copyPicker(v,wall){
  const d=dialog('filmCopy',header('COPY','复制效果')+'<p></p><select aria-label="选择效果"></select><p role="status"></p><button class="filmPrimary">追加到当前对象</button>');
  const list=d.querySelector('select');
  list.add(new Option('全部效果 · '+v.doc.effects.length,'all'));
  v.doc.effects.forEach((e,i)=>list.add(new Option(effects[e.type].name+' · '+(e.target==='all'?'整幅作品':v.doc.layers.find(l=>l.id===e.target)?.name),String(i))));
  d.querySelector('p').textContent=v.name+' → '+current().info.scope+'。只复制效果，不带蒙版。';
  d.querySelector('.filmPrimary').disabled=!v.doc.effects.length;
  d.querySelector('.filmPrimary').onclick=()=>{try{api.copy(list.value==='all'?v.doc.effects:[v.doc.effects[Number(list.value)]]);d.close();wall.close()}catch(e){notify(d,e.message)}};
  d.showModal();
 }
 $('wallOpen').onclick=wall;
 $('recipeAB').onclick=()=>{ensure();if(!pinned())pin(current());else compare(entry(pinned(),pins.get(project()).view),current())};
 $('proofOpen').onclick=async()=>{
  ensure();const d=dialog('cleanProof','<button class="filmClose" aria-label="退出试映">×</button>');
  d.showModal();
  d.onclick=()=>d.close();d.onkeydown=e=>{if(e.key.toLowerCase()==='f')d.close()};
  try{const frame=await renderFrame(current(),Math.max(innerWidth,innerHeight)*devicePixelRatio);if(d.open)d.append(frame)}catch(e){d.close();tell(e.message)}
 };
 document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.key.toLowerCase()!=='f'||e.target.closest('input,select,textarea,[contenteditable]')||document.querySelector('dialog[open]')||api.bound('F'))return;
  e.preventDefault();e.stopImmediatePropagation();$('proofOpen').click();
 },true);
 return ()=>{$('recipeAB').textContent=pinned()?'对照 A / B':'固定 A'};
}

export function authorForm(recipe,onSave,onDelete){
 const d=dialog('filmRecipe',header('MY RECIPE','作者配方')+
  '<form><label>名称<input name="name" maxlength="40" required></label><label>作者<input name="author" maxlength="40" placeholder="可选"></label><label>标签<input name="tags" maxlength="100" placeholder="胶片、夜景"></label><label>推荐照片<input name="suitable" maxlength="100" placeholder="例如，暖光逆光人像"></label><label>建议范围<select name="usage"><option>当前图层</option><option>整幅作品</option><option>调整图层</option></select></label><label>默认强度 %<input name="strength" type="number" min="0" max="200" required></label><p role="status">保存在本机「配方 → 收藏」。应用时以当前作用对象为准。</p><button class="filmPrimary">保存配方</button></form>');
 const form=d.querySelector('form');
 for(const field of form.elements)if(field.name)field.value=recipe[field.name]??'';
 if(onDelete)form.append(button('删除配方',e=>{e.preventDefault();if(confirm('从本机移除此配方？')){try{onDelete();d.close()}catch(err){notify(d,err.message)}}}));
 form.onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(form));values.name=values.name.trim();values.strength=Number(values.strength);
  try{if(!values.name)throw Error('请输入名称');onSave({...recipe,...values});d.close()}catch(err){notify(d,err.message)}};
 d.showModal();form.elements.namedItem('name').select();
}
