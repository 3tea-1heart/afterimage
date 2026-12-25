const tips={
 wallOpen:'保存命名版本、对照画面、复制效果或批量导出。',proofOpen:'隐藏所有编辑标记查看成片。按 F 试映，Esc 退出。',
 editAdjustmentEffects:'打开调整图层的效果列表，点效果名称修改参数。',previewLayerMotion:'播放当前图层的运动，查看位置和缩放变化。',softEdge:'柔化当前图层的边缘，让它自然融入背景。',twoImage:'选择另一张参考图，把色调和纹理风格带到当前图片。',liquify:'像推开颜料一样拖动图片局部，改变轮廓。',cropReset:'恢复照片在图框中的初始位置与缩放。',makeGroup:'让勾选的图层一起移动和变换。',ungroup:'恢复各个图层的独立移动和变换。',motionPreview:'从播放头所在的位置播放或暂停画面。',historyUndo:'回到上一个编辑状态。',historyRedo:'恢复刚刚撤销的编辑。',historyMark:'给当前版本起名，方便在历史中找回。',restoreManualSave:'回到上次保存时的画面，后续编辑仍可从历史分支找回。',createProject:'按上面的尺寸创建一张新画布。',cancelNewProject:'取消新建，保留原来的工程。',repairAuto:'自动选择相邻区域的像素来修补污点。',repairClear:'移除当前图层的修复笔触。',invertSelection:'让选区内外互换，可以只处理原来选区以外的位置。',deselectImage:'取消选区限制，继续编辑整张图片。',resetPaint:'移除当前图层的绘画笔触。',startBrushMask:'在图层蒙版上涂抹，局部隐藏或恢复内容。',startPerspective:'拖动四个角，让照片贴合倾斜的平面。',resetPerspective:'恢复图片原本的矩形边界。',musicBack:'本地播放位置后退十秒。',musicForward:'本地播放位置前进十秒。',musicPlay:'切换播放卡中本地音频的播放状态。',musicCaptureProgress:'将当前播放位置记录在卡片的进度条上。',openPalette:'替换代表色，或从另一张照片借用配色。',
 frameBack:'把播放头向前移动一帧。',frameNext:'把播放头向后移动一帧。',clipStartAt:'让所选图层从当前时间开始出现。',clipEndAt:'让所选图层在当前时间结束显示。',clipSplit:'在播放头处分成两个可单独编辑的片段。',
 newAdjustment:'在下方图层的合成画面上添加一组可单独控制的效果。',newPaintLayer:'新建一张透明图层并开始绘画。',newMusicPlayer:'用照片、文字和本地音频制作播放卡片，成片不含声音。',finishTool:'回到选择工具，保留刚才的编辑。',selectAllImage:'将整张图片设为选区。',motionAddKey:'记录这一刻的位置和外观。移动播放头后可以再记录一次。',
 galleryClose:'返回当前作品，保留编辑进度。',contactSheet:'把多张配方预览排在同一张图片里下载。',galleryTheme:'只切换展厅的明暗，保留工作台配色。',galleryView:'切换配方大图与紧凑索引。',favoritesOnly:'在展厅中只浏览标记过的风格。',lookClose:'结束试映，回到风格展厅。',lookOriginal:'在试映效果和原图间切换。',lookFavorite:'标记或取消展厅收藏。',lookApply:'把试映的配方应用到编辑器当前作用对象。',lookPrevious:'试映上一款配方。',lookNext:'试映下一款配方。',prefClose:'关闭设置，放弃尚未保存的偏好。',resetPanelLayout:'立即还原工作台面板尺寸，不改变画布大小。',scopeGuide:'查看图层选择、效果叠加与蒙版用法。',
 importBase:'导入照片会替换现有图层，保留效果。想保留图层请点「加图片」。',addImage:'把另一张图片叠在上面，原来的画面会保留。',eyedropper:'点画布取色，用于文字、图形或色卡。',
 undo:'退回上一次编辑，照片原文件不受影响。',redo:'重新执行刚才撤销的操作。',compare:'切换原图对比，拖动分界查看处理前后。',reset:'只清除当前作用对象上的效果。其他图层保留。',
 settings:'设置工作台、悬停提示、快捷键和性能。',moreOpen:'新建、打开或保存工程，也可以浏览风格展厅。',modeSwitch:'在简洁和进阶布局之间切换。进阶布局显示完整工具栏和属性。',tourOpen:'跟随高亮区域，学习从导入到导出。不会改变作品。',
 openProject:'载入保存的工程，继续修改图层和效果。',saveProject:'下载可再次编辑的工程文件，保留图层和效果。',newProject:'按尺寸创建一张空白画布。',galleryOpen:'放大浏览配方样张，查看各自用了哪些效果。',focusMode:'隐藏或恢复侧栏，单独查看作品。',
 exportOpen:'选择图片或动画格式、尺寸，再保存到本机。',doExport:'按当前格式和尺寸生成文件。大图和动画可能需要一点时间。',exportCancel:'停止当前导出，保留画布上的编辑。',prefsDone:'将偏好和快捷键保存在当前设备，下次打开继续使用。',prefDefault:'重设工作台选项，点保存后生效。不会清除作品。',
 randomLook:'随机应用一个配方，不喜欢可以撤销。',play:'播放或暂停动态预览。静态配方可在「动态」中添加运动。',motion:'为画面加入随时间变化的效果。',timelineToggle:'展开或收起时间轴，调整图层出现和结束的时间。',
 adjustPhoto:'查看效果的顺序、开关和参数。再点一次返回素材。',manageLayers:'选择图片或文字，调整位置、顺序与蒙版。',backLibrary:'回到素材列表。刚才的调整已生效。',addEffectHint:'打开效果库，选择一个效果追加到当前对象。',fxBrush:'用画笔控制这组效果出现的位置，保留图层本身。',layerBrush:'用画笔隐藏或恢复这一层的局部内容。',maskDone:'退出蒙版绘制，保留笔画。每笔都可以撤销。',inspectChain:'查看只作用于选中图层的效果。',layerCreate:'添加图片、文字或调整图层。',newText:'添加可以继续编辑的文字图层。',
 saveRecipe:'把当前对象的效果组合存到本机收藏。',recipeAB:'先固定 A，再调出另一版。再次点击打开对照，不影响当前工程。',viewFit:'让整张作品重新居中并适应可见区域。',view100:'以原始像素大小检查细节。',panToggle:'拖动画面查看局部，再点一次退出平移。',extractPalette:'从画面中提取代表色。',copyHex:'复制所选颜色的十六进制色值。',saveSwatch:'将当前颜色存入本地色卡。',applyPicked:'把当前颜色应用到所选的文字或形状。',exportPalette:'导出色卡，方便在另一张作品中复用。',aboutOpen:'查看编辑步骤、图层与快捷键说明。',sourcesOpen:'查看素材来源和效果说明。',searchResult:'清除搜索文字，回到先前浏览的分类。'
};
const tools={select:'点击对象选中它，拖动控制点改变大小。',move:'拖动所选图层，改变它在作品中的位置。',pan:tips.panToggle,zoom:'放大画布查看细节，导出尺寸不变。',scale:'拖动改变选中图层的大小。',rotate:'拖动改变选中图层的角度。',heal:'在照片上涂抹小污点，用周围像素修补。',paint:'在画面上画出彩色笔触。',erase:'擦去绘画笔触。',mosaic:'在希望遮挡的部位涂抹马赛克。',brushMask:tips.layerBrush,perspective:'拖动图片的四个角，调整透视。'};
const tabs={presets:'一组搭配好的效果。选配方直接试，看不满意可以撤销。',effects:'一次添加一个效果，保留已有效果。',templates:'选择带有版式的设计，再替换图片和文字。',elements:'添加可编辑的文字、贴纸和几何形状。'};
const panels={effects:'查看当前对象上的效果，点击名称展开参数。',layers:'选择、隐藏、锁定或排列图层。',document:'修改画布尺寸、背景与透明度。',history:'查看操作记录，回到之前的版本。'};
const views={canvas:'收起面板查看画布，双指缩放和平移。',galleryOpen:'浏览配方、效果、模板和元素。',layers:panels.layers,settings:panels.effects,motion:tips.motion};
const pages={list:'点名称选中图层，拖动把手调整前后顺序。',props:'调整选中图层的位置、大小和外观。',tools:'对选中图层使用修复、绘画等工具。',shape:'用形状限制图层的可见范围。'};
function describe(b,{effects,presets},title){
 const d=b.dataset, key=b.id||d.action;
 if(b.disabled&&key==='undo')return '还没有可撤销的编辑。';
 if(b.disabled&&key==='redo')return '先撤销一次，才能重做。';
 if(b.disabled&&key==='fxBrush')return '先给当前对象添加效果，再绘制效果蒙版。';
 if(b.disabled&&key==='reset')return '当前没有可清除的效果，或图层不可编辑。';
 if(b.closest('.layer')){
  if(d.hide!==undefined)return '显示或隐藏这一层，导出也会同步改变。';
  if(d.lock!==undefined)return '锁定或解锁这一层，防止意外拖动和修改。';
  if(b.matches('.pickLayer'))return '选中这一层，再打开属性修改大小、文字或颜色。';
 }
 if(d.preset){
  const item=presets.find(p=>p.name===d.preset);
  const chain=item?.chain.map(e=>effects[e.type]?.name).filter(Boolean).join('、');
  return d.preset+' · '+(chain||'收藏配方')+'。'+(document.querySelector('[data-mode=append][aria-pressed=true]')?'点击叠加。':'点击替换当前对象的效果，按住 Shift 点击可叠加。');
 }
 if(d.mode)return d.mode==='replace'?'下一次选配方时，替换当前对象已有的效果。':'下一次选配方时，保留已有的效果，一起使用。';
 if(d.cat)return d.cat==='精选'?'只看精选的 12 项，点「全部」可浏览完整目录。':d.cat==='收藏'?'查看你在调整面板收藏的配方。':'浏览「'+d.cat+'」分类中的素材。';
 const fx=effects[d.effect||d.motionFx];if(fx)return fx.name+' · '+fx.desc+'。点击添加。';
 if(d.act)return ({up:'提前执行这项效果。',down:'延后执行这项效果。',remove:'只移除这项效果。',toggle:'暂时停用或恢复这项效果，保留参数。',open:'展开或收起效果参数，也可以更改它的作用对象。'})[d.act]||title;
 if(d.patch)return '把这组元素加到当前设计上，保留原来的版式。';
 if(d.quickImage)return '仅替换这张照片，保留模板中的图框。';
 if(d.quickVisible)return '切换这张照片是否显示在模板中。';
 if(d.deleteKey!==undefined)return '删除这个时刻的关键帧，保留其余关键帧。';
 if(d.seekKey!==undefined)return '把播放头定位到这个关键帧。';
 if(d.hex)return '选取 '+d.hex+'，用于文字或形状。';
 if(d.motionRecipe)return '给当前图层设置「'+b.textContent+'」动态，点播放可查看。';
 if(d.adjustment)return '新建「'+b.textContent+'」调整层，控制下方图层的效果。';
 if(d.transform)return d.transform==='rotate'?'按住拖动，旋转选中的图层。':'拖动角点，调整选中图层的大小。';
 if(d.tool)return ({editText:'在画布上直接编辑文字。',opacityDown:'降低选中图层的不透明度。',opacityUp:'提高选中图层的不透明度。',duplicate:'复制选中的图层。',delete:'删除选中的图层。'})[d.tool]||title;
 if(b.closest('.template-grid'))return '套用这个版式会重排画面，可以撤销。随后可替换文字和照片。';
 if(b.closest('.project-tab'))return b.textContent.trim()==='×'?'关闭这个工程，稍后可从最近关闭恢复。':'切换到这个工程，各工程有独立的编辑历史。';
 if(d.op)return '对当前图层执行「'+b.textContent.trim()+'」。';
 if(d.shape||d.symbol||d.decal||d.letter||d.add)return '添加独立图层，可在「图层」中调整位置和外观。'+(title||b.textContent.trim());
 if(b.closest('.settings-dialog nav'))return '查看「'+b.textContent+'」设置，保存后生效。';
 return tips[key]||tools[d.editorTool]||tabs[d.tab]||panels[d.panel]||pages[d.page]||views[d.view]||title||b.getAttribute('aria-label')||b.innerText.trim().slice(0,90);
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function position(el,r){
 const w=el.offsetWidth,h=el.offsetHeight;
 el.style.left=clamp(r.x+(r.width-w)/2,10,innerWidth-w-10)+'px';
 const below=r.bottom+10;
 el.style.top=clamp(below+h+12<innerHeight?below:r.top-h-10,12,innerHeight-h-12)+'px';
}
function tour(){
 const d=document.createElement('dialog');d.id='walk';d.setAttribute('aria-labelledby','walkTitle');
 d.innerHTML='<div id="spot"></div><article aria-live="polite"><div><span></span><button aria-label="退出教程">×</button></div><h2 id="walkTitle"></h2><p></p><div><button>上一步</button><button class="primary">下一步</button></div></article>';
 const steps=[
  ['#importBase,#dropArea','从一张照片开始','导入自己的图片，或直接用示例试一试。所有编辑都在本机完成。'],
  ['.tabs,[data-view="galleryOpen"],#backLibrary,#modeSwitch','先选配方','在素材的「配方」中点一张缩略图，画面立即更新。用「精选」找灵感，搜效果名也能找到配方。'],
  ['#applyBar,.preset-card,.tabs,[data-view="galleryOpen"],#backLibrary','替换，还是叠加？','选另一个配方会按当前模式替换或叠加。点缩略图的 ＋ 可单次叠加。「效果」每次只加一项。'],
  ['#adjustPhoto,[data-view="settings"],.inspector-tabs,#modeSwitch','把效果调到刚好','应用配方后拖动强度。打开「调整」或右侧效果面板，点效果名微调。用图层选择对象，蒙版只改局部。'],
  ['#compare,#undo,#dropArea','比较前后','点原图对比查看差异。不喜欢就撤销。手机上双指捏合缩放，双指一起移动画布。'],
  ['#exportOpen,#moreOpen','保存你的作品','导出图片或动画发给朋友。想保留图层和参数，在更多操作里选「保存工程」。']
 ];
 document.body.append(d);d.showModal();
 const [exit,prev,next]=d.querySelectorAll('button'),spot=d.querySelector('#spot'),card=d.querySelector('article');
 let index=0;
 function draw(){
  if(!d.open)return;
  const [selectors,title,text]=steps[index];
  const anchor=selectors.split(',').map(s=>document.querySelector(s)).find(el=>el?.getClientRects().length)||document.querySelector('#dropArea');
  const r=anchor.getBoundingClientRect();
  Object.assign(spot.style,{left:r.x-3+'px',top:r.y-3+'px',width:r.width+6+'px',height:r.height+6+'px'});
  card.querySelector('span').textContent='快速入门  /  '+(index+1)+' · '+steps.length;
  card.querySelector('h2').textContent=title;card.querySelector('p').textContent=text;
  prev.disabled=index===0;next.textContent=index===steps.length-1?'开始创作':'下一步';
  position(card,r);
 }
 exit.onclick=()=>d.close();prev.onclick=()=>{index--;draw()};next.onclick=()=>{if(++index===steps.length)d.close();else draw()};
 window.addEventListener('resize',draw);d.onclose=()=>{window.removeEventListener('resize',draw);d.remove()};
 draw();next.focus();
}
export function mountGuide(context){
 const tip=document.createElement('div');tip.id='buttonHelp';tip.setAttribute('role','tooltip');
 tip.hidden=true;document.body.append(tip);
 let timer,active,title,aria;
 function stop(){
  clearTimeout(timer);tip.hidden=true;
  if(active){
   if(title&&!active.title)active.title=title;
   if(active.getAttribute('aria-describedby')===tip.id){
    if(aria)active.setAttribute('aria-describedby',aria);else active.removeAttribute('aria-describedby');
   }
  }
  active=null;
 }
 function schedule(e){
  if(e.pointerType==='touch')return;
  const b=e.target.closest?.('button');
  if(!b||active===b||b.closest('#walk'))return;
  stop();active=b;title=b.title;aria=b.getAttribute('aria-describedby');
  if(title)b.removeAttribute('title');
  if(!context.options.tips)return;
  timer=setTimeout(()=>{
   if(!b.isConnected||!b.getClientRects().length||(!b.matches(':hover')&&!b.matches(':focus-visible')))return stop();
   const message=describe(b,context,title);if(!message)return;
   (b.closest('dialog')||document.body).append(tip);
   tip.textContent=message;tip.hidden=false;
   b.setAttribute('aria-describedby',tip.id);position(tip,b.getBoundingClientRect());
  },context.options.delay);
 }
 document.addEventListener('pointerover',schedule,true);
 document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))schedule(e)},true);
 document.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget))stop()},true);
 for(const type of ['focusout','pointerdown','scroll','close'])document.addEventListener(type,stop,true);
 window.addEventListener('blur',stop);window.addEventListener('resize',stop);
 document.addEventListener('keydown',e=>{if(!tip.hidden&&e.key==='Escape')e.stopImmediatePropagation();stop()},true);
 document.getElementById('tourOpen').onclick=tour;
}
