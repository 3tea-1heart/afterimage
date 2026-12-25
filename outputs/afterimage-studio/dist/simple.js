import {mountGuide} from './guide.js';
const $=id=>document.getElementById(id);
const body=document.body,phone=matchMedia('(max-width:860px)');
const defaults={simple:true,tips:true,delay:650,palette:true,hints:true,movement:true,projects:false};
const options={...defaults};
try{Object.assign(options,JSON.parse(localStorage.getItem('afterimage-ui-v1')||'{}'))}catch{}
let apply;
export function showDetails(panel){
 if(!options.simple)return;
 if(phone.matches)$('mobileDock').querySelector('[data-view='+(panel==='layers'?'layers':'settings')+']').click();
 else body.dataset.details='open';
}
export function mountSimple({effects,presets,tell,resetTool}){
 const buttons=document.querySelector('.workspace-toolbar>div:last-child');
 buttons.insertAdjacentHTML('beforeend','<button class="quick" id="adjustPhoto">调整</button><button class="quick" id="manageLayers">图层</button>');
 document.querySelector('.inspector').insertAdjacentHTML('afterbegin','<button class="quick" id="backLibrary">← 返回素材</button>');
 $('categories').after(Object.assign(document.createElement('button'),{id:'searchResult',hidden:true}));
 $('searchResult').onclick=()=>{const input=$('search');input.value='';input.dispatchEvent(new Event('input'));input.focus()};
 const intensity=$('recipeIntensity'),slider=intensity.parentElement;
 const bar=document.createElement('div');
 bar.id='quickBar';
 bar.innerHTML='<span id="quickText"></span><output for="recipeIntensity"></output>';
 $('play').after(bar);
 function sync(){
  const name=$('recipeName').textContent;
  $('quickText').textContent=intensity.disabled?($('effectStack').querySelector('.effect-box')?'点「调整」修改效果':'试试配方，或导入自己的照片'):name;
  bar.querySelector('output').textContent=intensity.value+'%';
  bar.dataset.active=String(!intensity.disabled);
 }
 new MutationObserver(sync).observe(intensity,{attributes:true,attributeFilter:['disabled']});
 new MutationObserver(sync).observe($('recipeName'),{subtree:true,childList:true,characterData:true});
 intensity.addEventListener('input',sync);sync();
 $('searchResult').setAttribute('aria-live','polite');
 $('tourOpen').setAttribute('aria-haspopup','dialog');
 $('settings').setAttribute('aria-haspopup','dialog');
 $('toast').setAttribute('role','status');
 const finish=document.createElement('button');
 finish.className='quick';finish.id='finishTool';
 $('importBase').after(finish);
 finish.onclick=resetTool;
 function toolChanged(){
  const tool=body.dataset.editorTool;
  finish.hidden=!tool||['select','pan','brushMask'].includes(tool);
  const label=document.querySelector('.edit-rail [data-editor-tool="'+tool+'"]')?.getAttribute('aria-label')?.split(' ')[0];
  finish.textContent='退出'+(label||'工具');
 }
 toolChanged();new MutationObserver(toolChanged).observe(body,{attributes:true,attributeFilter:['data-editor-tool']});
 function placeSlider(){
  if(options.simple&&$('timelinePanel').hidden&&body.dataset.workspace!=='motion')bar.querySelector('output').before(slider);
  else $('recipeAB').before(slider);
 }
 new MutationObserver(placeSlider).observe($('timelinePanel'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(placeSlider).observe(body,{attributes:true,attributeFilter:['data-workspace']});
 const back=()=>body.dataset.details='closed';
 $('backLibrary').onclick=back;
 for(const [id,panel] of [['adjustPhoto','effects'],['manageLayers','layers']]){
  $(id).onclick=()=>{
   if(body.dataset.details==='open'&&body.dataset.panel===panel)return back();
   document.querySelector('.inspector-tabs [data-panel='+panel+']').click();showDetails(panel);
  };
 }
 for(const id of ['addEffectHint','motion','galleryOpen'])$(id).addEventListener('click',back);
 document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',back));
 phone.addEventListener('change',back);
 const heading=document.querySelector('.library-heading h1');
 const updateHeading=()=>{
  const tab=body.dataset.workspace==='motion'?'motion':body.dataset.library;
  heading.textContent=options.simple?({presets:'风格配方',effects:'添加效果',elements:'文字与元素',templates:'设计模板',motion:'动态效果'}[tab]||'风格配方'):'素材库';
  $('randomLook').hidden=options.simple&&tab!=='presets';
 };
 new MutationObserver(updateHeading).observe(body,{attributes:true,attributeFilter:['data-library','data-workspace']});
 apply=(save=true)=>{
  if(save)try{localStorage.setItem('afterimage-ui-v1',JSON.stringify(options))}catch{tell('空间不足，界面偏好仅本次生效')}
  if(save&&body.dataset.simple!==String(options.simple))resetTool();
  for(const key of ['simple','palette','hints','movement','projects'])body.dataset[key]=String(options[key]);
  $('modeSwitch').textContent=options.simple?'进阶编辑':'简洁编辑';
  placeSlider();
  back();updateHeading();sync();
 };
 $('modeSwitch').onclick=()=>{options.simple=!options.simple;apply()};
 apply(false);
 mountGuide({effects,presets,options});
}
export function organizeSettings({preferences:p,settings,renderSettings,resetLayout,save}){
 const d=document.createElement('dialog');
 d.className='settings-dialog';d.setAttribute('aria-labelledby','prefTitle');
 d.innerHTML=`<div class="prefHeader"><h2 id="prefTitle">设置</h2><button aria-label="关闭设置" id="prefClose">×</button></div>
 <nav aria-label="设置分类"><button>工作台</button><button>外观</button><button>快捷键</button><button>性能与接口</button></nav>
 <div class="prefPages">
 <section><label>编辑模式<select id="prefMode"><option value="simple">简洁编辑</option><option value="full">进阶编辑</option></select></label>
 <p>简洁模式按需打开调整和图层。进阶模式常驻工具栏与属性面板。</p>
 <h3>操作帮助</h3>
 <label>悬停显示按钮说明<input type="checkbox" id="prefTips"></label>
 <label>等待时间<select id="prefDelay"><option value="350">快 · 0.35 秒</option><option value="650">标准 · 0.65 秒</option><option value="1200">慢 · 1.2 秒</option></select></label>
 <h3>显示与隐藏</h3>
 <label>简洁模式下显示单工程标签栏<input type="checkbox" id="prefProjects"></label>
 <label>简洁模式下显示操作提示<input type="checkbox" id="prefHints"></label>
 <label>属性面板中的图像色卡<input type="checkbox" id="prefPalette"></label>
 <label>界面动效<input type="checkbox" id="prefMovement"></label>
 <button id="prefDefault">恢复本页默认值</button></section>
 <section><label>工作台配色<select id="appearanceScheme"><option value="graphite">石墨</option><option value="porcelain">纸白</option><option value="sage">苔绿</option><option value="ink">墨蓝</option><option value="rose">烟玫瑰</option><option value="custom">自定义</option></select></label>
 <div id="colors"><label>底色<input id="appearanceBase" type="color"></label><label>强调色<input id="appearanceAccent" type="color"></label></div>
 <label>进阶布局<select id="appearanceLayout"><option value="left">素材在左侧</option><option value="right">素材在右侧</option></select></label>
 <label>界面密度<select id="appearanceDensity"><option value="comfortable">舒适</option><option value="compact">紧凑</option></select></label>
 <button id="resetPanelLayout">立即恢复面板尺寸</button></section>
 <section></section>
 <section><label>快速缩略图 · 仅影响预览<input id="fastThumbs" type="checkbox"></label>
 <h3>自动化</h3><label>启用程序 / AI 自动化接口<input id="prefApi" type="checkbox"></label><p>开启后接受同窗口命令及本机带令牌的 CLI 请求。CLI 按指定路径读取文件。关闭后拒绝新任务。</p>
 <label>运行命令 JSON<input id="apiCommandFile" type="file" accept="application/json"></label></section></div>
 <div class="prefActions"><span role="status">偏好仅保存在此设备</span><button id="prefsDone">保存并关闭</button></div>`;
 document.body.append(d);
 const pages=[...d.querySelector('.prefPages').children],nav=[...d.querySelectorAll('nav button')];
 // Keep the existing key binding validation and GPU capability detection.
 const saveKeys=settings(d),saveBackend=renderSettings(d);
 const hotkeys=$('keyEditor'),hover=$('hoverFilter').closest('label'),wrapper=hotkeys.parentNode;
 pages[0].querySelectorAll('h3')[1].before(hover);hover.append($('hoverFilter'));
 pages[2].append(hotkeys);hotkeys.open=true;wrapper.remove();
 pages[3].prepend($('backend').closest('section'));
 nav.forEach((b,i)=>b.onclick=()=>{pages.forEach((page,k)=>{page.hidden=k!==i;nav[k].setAttribute('aria-pressed',i===k)});d.querySelector('.prefPages').scrollTop=0});
 nav[0].click();
 const toggles={tips:'prefTips',projects:'prefProjects',hints:'prefHints',palette:'prefPalette',movement:'prefMovement'};
 function populate(ui){
  $('prefMode').value=ui.simple?'simple':'full';$('prefDelay').value=ui.delay;
  for(const [key,id] of Object.entries(toggles))$(id).checked=ui[key];
  $('prefDelay').disabled=!ui.tips;
 }
 populate(options);
 $('prefTips').onchange=()=>$('prefDelay').disabled=!$('prefTips').checked;
 $('prefDefault').onclick=()=>{populate(defaults);$('hoverFilter').checked=false};
 $('appearanceScheme').value=p.appearance||'graphite';
 $('appearanceScheme').onchange=()=>$('colors').hidden=$('appearanceScheme').value!=='custom';
 $('appearanceScheme').onchange();
 $('appearanceBase').value=p.baseColor||'#24272b';$('appearanceAccent').value=p.accentColor||'#ff8061';
 $('appearanceLayout').value=p.layout||'left';$('appearanceDensity').value=p.density||'comfortable';
 $('fastThumbs').checked=!!p.fastThumbs;$('prefApi').checked=!!p.api;
 const status=d.querySelector('.prefActions span');
 $('apiCommandFile').onchange=async e=>{
  try{const f=e.target.files[0];if(!f||f.size>20000000)throw new Error('命令文件无效或过大');
   await window.afterimage.applyCommands(JSON.parse(await f.text()));status.textContent='命令文件已执行'
  }catch(err){status.textContent=err.message}
 };
 $('resetPanelLayout').onclick=()=>{resetLayout();status.textContent='面板尺寸已恢复默认'};
 $('prefsDone').onclick=()=>{
  try{
   saveKeys();saveBackend();
   options.simple=$('prefMode').value==='simple';options.delay=Number($('prefDelay').value);
   for(const [key,id] of Object.entries(toggles))options[key]=$(id).checked;
   save({appearance:$('appearanceScheme').value,baseColor:$('appearanceBase').value,accentColor:$('appearanceAccent').value,layout:$('appearanceLayout').value,density:$('appearanceDensity').value,fastThumbs:$('fastThumbs').checked,api:$('prefApi').checked});
   apply();d.close();
  }catch{status.textContent='偏好未完全保存，请检查本地空间'}
 };
 $('prefClose').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
}
