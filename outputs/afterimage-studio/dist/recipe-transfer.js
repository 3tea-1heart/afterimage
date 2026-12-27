import {byteLimit,encodeRecipes,decodeRecipes,planImport} from './recipe-pack.js';

function node(tag,text) {
  const el=document.createElement(tag);
  if (text!=null) el.textContent=text;
  return el;
}

export function recipeTransfer({favorites,effects,save,commit}) {
  const d=node('dialog');
  d.className='filmDialog';
  d.id='recipeTransfer';
  d.setAttribute('aria-labelledby','recipePackTitle');
  d.innerHTML=`
    <div class="filmHead"><div><small>AFTERIMAGE / JSON</small><h2 id="recipePackTitle">迁移作者配方</h2></div>
      <button type="button" aria-label="关闭">×</button></div>
    <p>只携带配方名称、作者、标签、推荐场景、用途、强度与效果参数。不含照片、图层、蒙版和工程历史。每包最多 100 条、2 MB。</p>
    <div class="filmActions">
      <button id="packLocal">本机收藏</button>
      <button id="packOpen">打开配方包…</button>
      <input id="packFile" type="file" accept=".json,application/json" hidden>
    </div>
    <div class="packSelect"><label><input type="checkbox" id="packAll"> 全选</label><small id="packCount"></small></div>
    <div id="packList"></div>
    <p role="status"></p>
    <button class="filmPrimary" id="packSubmit"></button>`;
  const $=id=>d.querySelector('#'+id);
  const status=d.querySelector('[role=status]'), submit=$('packSubmit'), all=$('packAll');
  let incoming=null, selected=[], batch=[], busy=false;
  const items=()=>incoming??favorites;
  function update() {
    const chosen=items().filter((_,i)=>selected[i]);
    const count=chosen.length;
    all.disabled=!items().length;
    all.checked=count>0 && count===items().length;
    all.indeterminate=count>0 && !all.checked;
    $('packCount').textContent='已选 '+count+' / '+items().length;
    batch=[];
    submit.disabled=true;
    submit.textContent=incoming?'确认导入':'导出所选';
    if (!count || count>100) for (const el of d.querySelectorAll('.packOutcome')) el.textContent='';
    if (!count) {
      status.textContent=items().length?'请选择配方。':'本机还没有作者配方。可打开配方包，或在编辑器中先收藏效果。';
      return;
    }
    if (count>100) { status.textContent='请分批选择，每批最多 100 条。'; return; }
    if (incoming) {
      const plan=planImport(favorites,chosen,effects);
      batch=plan.filter(p=>p.action!=='skip').map(p=>p.recipe);
      let i=0;
      for (const [index,el] of [...d.querySelectorAll('.packOutcome')].entries()) {
        const p=selected[index]?plan[i++]:null;
        el.textContent=!p?'':p.action==='skip'?'已存在，跳过':p.action==='rename'?'另存为 '+p.recipe.name:'新增';
      }
      status.textContent='将新增 '+batch.length+' 条，跳过 '+(count-batch.length)+' 条。不会覆盖本机同名配方。';
    } else {
      batch=chosen;
      status.textContent='请检查作者信息和标签，再把文件发给别人。';
    }
    submit.disabled=!batch.length;
  }
  function render() {
    const list=$('packList');
    list.replaceChildren();
    $('packLocal').setAttribute('aria-pressed',String(!incoming));
    $('packOpen').setAttribute('aria-pressed',String(!!incoming));
    selected=items().map(()=>!!incoming);
    items().forEach((v,i)=>{
      const row=node('label'), box=node('input'), info=node('span');
      box.type='checkbox';
      box.checked=selected[i];
      box.onchange=()=>{ selected[i]=box.checked; update(); };
      info.append(node('strong',v?.name||'无名配方'),
        node('small',[v?.author,v?.tags,(v?.strength??100)+'%',(v?.chain?.length??0)+' 项效果'].filter(Boolean).join(' · ')));
      if (incoming) {
        const action=node('small');
        action.className='packOutcome';
        info.append(action);
      }
      row.append(box,info);
      list.append(row);
    });
    update();
  }
  function lock(value) {
    busy=value;
    $('packLocal').disabled=$('packOpen').disabled=submit.disabled=value;
    $('packList').inert=all.disabled=value;
  }
  d.querySelector('.filmHead button').onclick=()=>d.close();
  d.onclose=()=>d.remove();
  $('packLocal').onclick=()=>{incoming=null;render()};
  $('packOpen').onclick=()=>$('packFile').click();
  $('packFile').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if (!file || busy) return;
    lock(true);
    try {
      if (file.size>byteLimit) throw Error('文件超过 2 MB');
      const parsed=decodeRecipes(await file.text(),effects);
      if (!d.open) return;
      incoming=parsed;
      lock(false);
      render();
    } catch (err) {
      incoming=null;
      lock(false);
      render();
      status.textContent=err.message+'。本机收藏未改变。';
    }
  };
  all.onchange=()=>{
    selected.fill(all.checked);
    for (const box of d.querySelectorAll('#packList input')) box.checked=all.checked;
    update();
  };
  submit.onclick=async()=>{
    if (busy || !batch.length) return;
    lock(true);
    try {
      if (incoming) {
        commit([...batch,...favorites],batch.length);
        d.close();
        return;
      }
      const text=encodeRecipes(batch,effects);
      await save(new Blob([text],{type:'application/json'}),'Afterimage-recipes.json');
      status.textContent='已请求保存 '+batch.length+' 条配方。';
    } catch (err) {
      status.textContent='未完成 · '+err.message;
    } finally {
      lock(false);
    }
  };
  document.body.append(d);
  render();
  d.showModal();
}
