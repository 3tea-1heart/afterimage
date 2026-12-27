import {recipeTransfer} from './recipe-transfer.js';
import {mountParallel,authorForm} from './parallel.js';
import {groupAt,stamp,scaleGroup,detach,copyEffects} from './film.js';
import {discoverRecipes,discoverEffects,startCategory} from './discover.js';
import {mountSimple,organizeSettings,showDetails} from './simple.js';
import {mountTouchView} from './touch-view.js';
import {initScope,stepInScope,recipeEffects,inScope} from './scope.js';
import {sequenceTools,workRange} from './sequence.js';
import {mountBrushMask,showMatte} from './brush-mask.js';
import {motionProofs,renderSettings} from './motion-ui.js';
import {syncGuides,guideTools,exportSheets} from './sheets.js';
import {NET,drawNet} from './dialup.js';
import {openFactory} from './factory-ui.js';
import {arrange,displayHeight,WORD} from './poster.js';
import {openLab} from './ink-ui.js';
import {insertStyles,letterPanel} from './millennium-ui.js';
import {LETTERS,DECALS} from './millennium.js';
import {smallFile,readSmall} from './compact.js';
import {fontCSS,loadFonts,typeTools} from './type.js';
import {dataURL,importMedia,encodeStill,gifPlan,mountMedia,movie} from './media.js';
import {exportPSD,readPSD} from './exchange.js';
import {RASTER} from './raster-lab.js';
import {PRESS} from './press.js';
import {setBackend,gpuStatus} from './gpu.js';
import {KINETIC} from './kinetic.js';
try{setBackend(localStorage.getItem('afterimage-backend'))}catch{}
import {applyAppearance} from './appearance.js';
import {unitQuad,validQuad,documentQuad,homography,project,quadUV} from './perspective.js';
import {installPanelResizers} from './panels.js';
import {imagePoint} from './retouch.js';
import {HistoryTree} from './history-tree.js';
import {ProjectSession} from './project-session.js';
import {saveWorkspace,loadWorkspace} from './storage.js';
import {startLocalBridge} from './local-bridge.js';
import {snapTime,shiftClipKeys,splitLayerClip} from './interaction.js';
import {cropRect,transformMembers} from './editing.js';
import {TEMPLATES,PATCHES,composeTemplate,composePatch} from './templates.js';
import {wrapLines,clipRange,clipAlpha,shiftKeyframes} from './geometry.js';
import {validateProject} from './project.js';
import {EFFECTS,PRESETS,FAMILIES,makeEffect,buildChain,render,layerPose,canvas as newCanvas} from './engine.js';
import {saveDraft,loadDraft} from './storage.js';
import {encodeGif,quantizeFrame} from './gif.js';
import {buildWebm} from './webm.js';
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const assets=new Map();let state={version:1,title:'旷野来信 · 示例',width:1600,height:800,background:'#151818',transparent:false,duration:5,layers:[],effects:[],recipe:'原始画面'};
let ui,maskFocus=null,lastSelection,focusKey;
const currentLayer=()=>state.layers.find(l=>l.id===selected);
const scopeId=()=>$('effectScope').value==='all'?'all':selected;
const editable=l=>!!l&&!l.locked&&!l.hidden&&clipAlpha(l,time,state.duration)>0;
let refreshSelection,refreshSequence,exportSpan,refreshMaskBar;let paletteReady=false;let picking=false,comparePosition=.5,viewZoom=0,panX=0,panY=0,panMode=false,cropMode=false,groupMode=true,savedState=null;let groupDrag=null;
let selected=null,tab='presets',category='精选',playing=false,time=0,compare=false,dirty=true,importMode='base',exporting=false,exportCancel=false;let favorites=[];
let recipeStorageRaw;
try{
 const raw=localStorage.getItem('afterimage-recipes');
 const items=JSON.parse(raw??'[]');
 if(Array.isArray(items)){favorites=items;recipeStorageRaw=raw}
}catch{}
const cv=$('canvas'),ctx=cv.getContext('2d');
function tell(s){$('status').textContent=s;$('toast').textContent=s;$('toast').style.opacity=1;clearTimeout(tell.timer);tell.timer=setTimeout(()=>$('toast').style.opacity=0,2800)}
// 撤销快照不重复存图片 base64：同一份 src 用占位符代替，还原时再从表里取回。
const portableImages=new Map();
function portableProject(){const doc=structuredClone(state);for(const l of doc.layers){if(l.type!=='image'||l.src.startsWith('data:'))continue;let src=portableImages.get(l.src);if(!src){const im=assets.get(l.src);if(!im)throw new Error('图片尚未加载完成');const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);src=c.toDataURL('image/png');portableImages.set(l.src,src);}l.src=src;}return {...doc,app:'afterimage-studio',history:activeHistory?historyForFile(doc):undefined,manualSave:manualSaveMetadata()}}
const srcAlias=new Map(),srcAliasBack=new Map();let aliasSeq=0;
function aliasSrc(src){let a=srcAlias.get(src);if(!a){a='@img:'+(++aliasSeq);srcAlias.set(src,a);srcAliasBack.set(a,src)}return a}
function packValue(k,v){if(k==='history'||k==='manualSave'||k==='open')return undefined;if(k==='src'&&typeof v==='string'&&!v.startsWith('data:')&&assets.has(v)){let data=portableImages.get(v);if(!data){const im=assets.get(v),ca=newCanvas(im.width,im.height);ca.getContext('2d').drawImage(im,0,0);data=ca.toDataURL('image/png');portableImages.set(v,data);}v=data;}return typeof v==='string'&&v.startsWith('data:')&&v.length>512?aliasSrc(v):v;}
const packState=()=>JSON.stringify(state,packValue);
const unpackState=s=>JSON.parse(s,(k,v)=>typeof v==='string'&&v.startsWith('@img:')?srcAliasBack.get(v)||v:v);
let activeHistory=new HistoryTree(packState()),projectSession=null,restoringHistory=false,actionLabel='编辑',historyRenderTimer=0,lastHistoryRenderKey='';
function checkpoint(label){if(restoringHistory)return;activeHistory.begin(packState(),label||actionLabel);queueMicrotask(()=>{if(!restoringHistory){activeHistory.capture(packState());updateHistory();}});}
function updateHistory(){if(!activeHistory)return;$('undo').disabled=!activeHistory.canUndo;$('redo').disabled=!activeHistory.canRedo;const key=activeHistory.cursor+'|'+activeHistory.nodes.length+'|'+activeHistory.nodes.map(n=>n.mark).join('|')+'|'+state.title+'|'+(projectSession?.active||'');if(key!==lastHistoryRenderKey){lastHistoryRenderKey=key;clearTimeout(historyRenderTimer);historyRenderTimer=setTimeout(()=>{renderHistoryTree();renderProjectTabs();},80);}}
function historyCapture(){if(restoringHistory||!projectSession?.active)return;if(activeHistory.capture(packState()))updateHistory();}
function relevantPool(data){const keys=new Set((typeof data==='string'?data:JSON.stringify(data)).match(/@img:[0-9]+/g)||[]);return [...keys].map(k=>[k,srcAliasBack.get(k)]).filter(([,v])=>typeof v==='string');}
function importHistory(data,currentDoc){if(!data)return null;const remap=new Map();for(const [key,entry] of data.pool||[]){let value=entry;if(entry&&typeof entry==='object'&&Array.isArray(entry.ref)){value=currentDoc;for(const part of entry.ref){if(!['string','number'].includes(typeof part)||['__proto__','constructor','prototype'].includes(String(part))||!value||!Object.hasOwn(value,part))throw new Error('历史素材引用无效');value=value[part];}}if(typeof key!=='string'||typeof value!=='string'||!value.startsWith('data:'))throw new Error('历史素材无效');remap.set(key,aliasSrc(value));}const raw=structuredClone(data.tree||data);for(const n of raw.nodes||[])n.snapshot=JSON.stringify(JSON.parse(n.snapshot,(k,v)=>remap.get(v)||v));const history=HistoryTree.from(raw);for(const n of history.nodes)validateProject({...unpackState(n.snapshot),app:'afterimage-studio'});return history;}
function historyForFile(currentDoc=state){activeHistory.finish(packState());const tree=activeHistory.toJSON(),paths=new Map();function walk(value,path){if(typeof value==='string'&&value.startsWith('data:')){if(!paths.has(value))paths.set(value,path);}else if(value&&typeof value==='object')for(const key of Object.keys(value))if(key!=='history')walk(value[key],[...path,Array.isArray(value)?Number(key):key]);}walk(currentDoc,[]);return {tree,pool:relevantPool(tree).map(([key,value])=>[key,paths.has(value)?{ref:paths.get(value)}:value])};}
let draftTimer=0,draftFailed=false;
let recipeMode='replace',syncPin;
let autosaveRunning=false,autosaveRequested=0,autosaveCompleted=0,autosaveFingerprint='',lastAutosave=0;
function persistDraft(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>flushAutosave(),100);}
async function flushAutosave(){clearTimeout(draftTimer);const requested=++autosaveRequested;if(autosaveRunning){while(autosaveRunning&&autosaveCompleted<requested)await new Promise(r=>setTimeout(r,20));return !draftFailed;}autosaveRunning=true;try{while(autosaveCompleted<autosaveRequested){if(projectSession?.busy){await new Promise(r=>setTimeout(r,50));continue;}const target=autosaveRequested,bundle=projectSession?.active?projectSession.bundle():null,fingerprint=bundle?JSON.stringify(bundle):JSON.stringify(state);if(fingerprint!==autosaveFingerprint){const ok=bundle?await saveWorkspace({...bundle,pool:relevantPool(fingerprint)},fingerprint):await saveDraft(portableProject());if(!ok)throw new Error('自动保存空间不足');autosaveFingerprint=fingerprint;lastAutosave=Date.now();draftFailed=false;const el=$('autosaveStatus');if(el)el.textContent='已自动保存 '+new Date(lastAutosave).toLocaleTimeString();}autosaveCompleted=target;}}catch(e){draftFailed=true;tell(e.message+'，请手动保存工程备份');}finally{autosaveRunning=false;}return !draftFailed;}
function manualSaveMetadata(){const e=projectSession?.entries.find(e=>e.id===projectSession.active);return e?.saved?{snapshot:e.saved,node:e.savedNode||null,hasManual:!!e.manualSaved}:null;}
function change(o){historyCapture();dirty=true;updateLabels();if(o?.timeline!==false)renderTimeline();persistDraft()}
function updateLabels(){
 if(maskFocus&&maskFocus.id!=='all'&&!editable(currentLayer()))setEditorTool('select');
 if(lastSelection!==selected){
  if(maskFocus)setEditorTool('select');
  lastSelection=selected;
  $('effectScope').value='layer';
  scheduleLibraryRefresh();
 }
 refreshSelection?.();refreshMaskBar?.();
 const group=groupAt(state,scopeId());const durations=$('duration');if(![...durations.options].some(o=>+o.value===state.duration))durations.add(new Option(state.duration.toFixed(2)+' 秒',state.duration));const selectedLayer=state.layers.find(l=>l.id===selected);$('targetName').textContent=$('effectScope').value==='all'?'全局调整 · 所有图层':selectedLayer?selectedLayer.name:'请先选择图层';$('projectLabel').textContent=state.title;$('sizeLabel').textContent=`${state.width} × ${state.height}`;$('recipeName').textContent=group?.name||(inScope(state.effects,scopeId()).length?'自定义配方':'原始画面');markPresetSelection();$('recipeHint').textContent=state.effects.length?`${state.effects.length} 个效果 · 参数与顺序均可调整`:'选一个配方，开始实验';$('effectCount').textContent=state.effects.length;$('layerCount').textContent=state.layers.length;$('bgColor').value=state.background;$('transparent').checked=state.transparent;$('duration').value=state.duration;updateHistory();
 const id=scopeId(),l=currentLayer(),blocked=id!=='all'&&!editable(l);
 const next=[id,l?.name,blocked,state.layers.length].join('|');
 if(focusKey!==next){focusKey=next;renderStack()}
 $('recipeIntensity').disabled=blocked||!group;
 $('recipeIntensity').value=group?.strength??100;
 const badge=$('scopeBadge');
 if(badge){
  badge.textContent=(id==='all'?'整幅作品':l?.name||'未选图层')+' · '+inScope(state.effects,id).length+' 项'+(id!=='all'&&inScope(state.effects,'all').length?' · 全图另有 '+inScope(state.effects,'all').length+' 项':'');
  badge.title=badge.textContent+'，点此更换作用对象';
 }
 syncPin?.();
 ui?.sync();
}
function hydrate(){syncGuides(state);historyCapture();if(!state.layers.some(l=>l.id===selected))selected=state.layers.at(-1)?.id;updateLabels();renderStack();renderLayers();renderProps();renderTimeline();dirty=true;persistDraft()}
async function restoreHistorySnapshot(snapshot,view=activeHistory.current.filmView){restoringHistory=true;try{const doc=unpackState(snapshot);for(const l of doc.layers||[])if(l.type==='image'&&l.src==='demo-photo.jpg'){const im=await imageLoad(l.src),ca=newCanvas(im.width,im.height);ca.getContext('2d').drawImage(im,0,0);l.src=ca.toDataURL('image/png');}validateProject({...doc,app:'afterimage-studio'});await Promise.all(doc.layers.filter(l=>l.type==='image').map(l=>imageLoad(l.src)));state=doc;playing=false;endProof();setEditorTool('select');paletteReady=false;
 const target=view?.target??doc.effects.at(-1)?.target;
 selected=doc.layers.find(l=>l.id===(target==='all'?view?.selected:target))?.id||doc.layers.at(-1)?.id;
 lastSelection=selected;$('effectScope').value=target==='all'?'all':'layer';
 time=Math.min(Number(view?.time)||0,state.duration-.0001);hydrate();renderLibrary();renderProjectTabs();}finally{restoringHistory=false;}persistDraft();updateHistory();}
async function undoAction(forward=false){if(exporting||projectSession?.busy)return;historyCapture();const snapshot=forward?activeHistory.redo(packState()):activeHistory.undo(packState());await restoreHistorySnapshot(snapshot);}
function imageLoad(src){if(assets.has(src))return Promise.resolve(assets.get(src));return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{assets.set(src,im);resolve(im)};im.onerror=()=>reject(new Error('图片解码失败'));im.src=src})}
function baseLayer(type,extra={}){return {id:crypto.randomUUID(),type,name:type==='text'?'文字':type==='image'?'图片':'贴片',x:state.width/2,y:state.height/2,w:state.width*.5,h:state.height*.3,rotation:0,opacity:100,blend:'source-over',hidden:false,locked:false,shadow:0,...extra}}
function applyPreset(p,append=recipeMode==='append'){const target=effectTarget();if(!target)return;const chain=appliedChain(p).map(e=>({...e,target}));const result=recipeEffects(state.effects,chain,target,append);if(result.length>40)return tell('最多叠加 40 个效果，请先移除部分效果');setPanel('effects');checkpoint();state.effects=result;state.recipe=p.name;renderStack();change();markPresetSelection();scheduleLibraryRefresh();document.querySelector('[data-section=effects]').scrollTop=0;tell((target==='all'?'整幅作品':currentLayer().name)+' · '+`已${append?'追加':'应用'}「${p.name}」· ${chain.length} 个效果`)}
function addEffect(type){if(type==='remap'){if(effectTarget())openColors(undefined,scopeId());return}if(state.effects.length>=40)return tell('最多叠加 40 个效果');const e=makeEffect(type);e.target=effectTarget();if(!e.target)return;setPanel('effects');checkpoint();e.open=true;state.effects.push(e);state.recipe='自定义配方';renderStack();change();scheduleLibraryRefresh();showDetails('effects');
 requestAnimationFrame(()=>$('effectStack').querySelector('.effect-box:last-child')?.scrollIntoView({block:'nearest'}))}
function libraryCategories(){const cats=tab==='templates'?['全部']:tab==='elements'?['全部','考古','文字','贴片','形状']:tab==='presets'?['精选',...FAMILIES,'收藏']:['精选',...FAMILIES];$('categories').innerHTML=cats.map(x=>`<button class="${x===category?'active':''}" data-cat="${esc(x)}">${x}</button>`).join('');$('categories').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.cat;$('search').value='';nextLibraryScroll=0;libraryCategories();renderLibrary()})}
let libraryGeneration=0,libraryObserver=null,lastLibrarySignature='',libraryScrollAbort=null;const libraryPositions={};let activeLibraryTab='presets',nextLibraryScroll=null;
const thumbCache=new Map(),templateCache=new Map();
function thumbSignature(){const d=state;return recipeMode+JSON.stringify([d.fxMask,d.effects])+`${d.width}x${d.height}|${d.background}|${d.transparent?1:0}|`+d.layers.map(l=>[l.id,l.type,l.name,l.x|0,l.y|0,l.w|0,l.h|0,l.rotation,l.opacity,l.hidden?1:0,l.content||'',l.fontSize||0,l.color||'',l.fit||'',l.src?l.src.length+':'+l.src.slice(-24):'',l.mask?JSON.stringify(l.mask):'',l.timing?JSON.stringify(l.timing):'',l.motion?JSON.stringify(l.motion):'',l.keyframes?JSON.stringify(l.keyframes):'',JSON.stringify([l.crop,l.quad,l.paint,l.brushMask,l.fxMask,l.heals,l.pressStyle,l.liquid,l.bend,l.direction,l.envelope,l.mesh,l.badge,l.textureId,l.phaseOffset,l.reverseTime,l.textMotion,l.cycles,l.player?{...l.player,audio:undefined}:null]),l.textScaleX||1,l.glow||0,l.lettering,l.depth,l.decal,l.fontFamily,l.weight,l.italic,l.animate,l.stroke,l.strokeColor,l.font,l.layout].join('~')).join('|')}
function thumbFor(p,sig){const key=(preferences.fastThumbs===true?80:240)+'|'+p.cat+'|'+p.name+'|'+(p.strength??100)+'|'+(p.en||'')+'|'+sig;if(thumbCache.has(key))return thumbCache.get(key);let out=null;try{out=render(recipeDocument(state,p),assets,preferences.fastThumbs===true?80:240,0)}catch{}if(out){thumbCache.set(key,out);if(thumbCache.size>160)thumbCache.clear()}return out}
// 应用配方后只切换选中态，缩略图等到空闲再重建，避免每次点击都重算 66 张。
let libraryRefreshTimer=0;
function appliedChain(recipe){return stamp(buildChain(recipe),recipe.name,recipe.strength??100,EFFECTS)}
function currentRecipe(){return groupAt(state,scopeId())?.name||''}
function markPresetSelection(){const host=$('libraryContent');host.querySelectorAll('.preset-card').forEach(b=>b.classList.toggle('selected',b.dataset.preset===currentRecipe()))}
function scheduleLibraryRefresh(){clearTimeout(libraryRefreshTimer);libraryRefreshTimer=setTimeout(()=>{if(!exporting&&tab==='presets'&&!playing&&lastLibrarySignature!==thumbSignature()+'|'+$('effectScope').value+':'+selected)renderLibrary()},800)}
async function renderLibrary(){const hostScroll=nextLibraryScroll??$('libraryContent').scrollTop,windowX=window.scrollX,windowY=window.scrollY;nextLibraryScroll=null;try{libraryObserver?.disconnect();libraryScrollAbort?.abort();const generation=++libraryGeneration;const host=$('libraryContent'),q=$('search').value.trim().toLowerCase();
 const searching=q&&['effects','presets'].includes(tab);
 $('categories').hidden=!!searching;
 $('search').placeholder=tab==='presets'?(category==='收藏'?'搜索收藏':'搜索配方或效果名'):tab==='effects'?'搜索全部效果':tab==='templates'?'搜索模板':'搜索元素';
 const result=$('searchResult');
 if(result)result.hidden=!searching;
 if(tab==='templates'){renderTemplates(host,q);return}if(tab==='presets'){const list=discoverRecipes(PRESETS,favorites,EFFECTS,category,q);if(result&&q)result.textContent=(category==='收藏'?'收藏':'全部配方')+' · '+list.length+' 项匹配　清除';host.innerHTML=list.length?'<div class="preset-grid"></div>':(q?'<div class="empty">没有匹配的配方，请换个关键词或分类。</div>':'<div class="empty">这里还没有配方。<br>调整效果后，点击「收藏配方」。</div>');const grid=host.firstElementChild;
 if(category==='收藏'){
  const shortcut=document.createElement('button');
  shortcut.id='packShortcut';shortcut.textContent='迁移作者配方 · 导入 / 导出';shortcut.onclick=transferRecipes;
  host.prepend(shortcut);
 }
 if(!list.length)return;const sig=thumbSignature()+'|'+$('effectScope').value+':'+selected;lastLibrarySignature=sig;const pending=[];for(const p of list){const b=document.createElement('button');b.className='preset-card'+(currentRecipe()===p.name?' selected':'');b.dataset.preset=p.name;b.innerHTML=`<canvas width="112" height="96"></canvas><strong>${esc(p.name)}</strong><small>${esc(p.en||'MY RECIPE')}</small>`;b.onclick=event=>applyPreset(p,event.shiftKey||recipeMode==='append');
 const wrap=document.createElement('div'),plus=document.createElement('button');
 wrap.className='recipe-choice';plus.className='append-one';plus.textContent='＋';
 plus.title='叠加「'+p.name+'」 · 也可 Shift 点击配方';plus.setAttribute('aria-label',plus.title);
 plus.onclick=()=>applyPreset(p,true);wrap.append(b,plus);
 if(category==='收藏'){
  const edit=document.createElement('button');edit.className='editAuthor';edit.textContent='编辑 · '+(p.strength??100)+'%';
  edit.title=[p.author,p.tags,p.suitable,p.usage].filter(Boolean).join(' · ')||'编辑作者配方';
  edit.onclick=()=>editRecipe(p);wrap.append(edit);
 }
 grid.append(wrap);pending.push([b,p]);}const queue=[];let working=false;const pump=()=>{if(working||!queue.length||generation!==libraryGeneration)return;working=true;(window.requestIdleCallback||((fn)=>setTimeout(fn,30)))(()=>{try{if(generation!==libraryGeneration)return;const [b,p]=queue.shift(),out=thumbFor(p,sig);if(out&&b.isConnected){const thumb=b.querySelector('canvas');thumb.width=out.width;thumb.height=out.height;thumb.getContext('2d').drawImage(out,0,0);}}finally{working=false;pump();}},{timeout:100});};const queued=new Set(),enqueue=item=>{if(item&&!queued.has(item[0])){queued.add(item[0]);queue.push(item);}pump();};const observer=new IntersectionObserver(entries=>{if(generation!==libraryGeneration){observer.disconnect();return;}for(const entry of entries)if(entry.isIntersecting){enqueue(pending.find(([b])=>b===entry.target));observer.unobserve(entry.target);}},{root:host,rootMargin:'120px'});libraryObserver=observer;pending.forEach(([b])=>observer.observe(b));const scanVisible=()=>{if(generation!==libraryGeneration)return;const r=host.getBoundingClientRect();for(const item of pending){const b=item[0].getBoundingClientRect();if(b.bottom>=r.top-120&&b.top<=r.bottom+120)enqueue(item);}};libraryScrollAbort=new AbortController();host.addEventListener('scroll',scanVisible,{passive:true,signal:libraryScrollAbort.signal});setTimeout(scanVisible,60);}
 else if(tab==='effects'){const found=discoverEffects(EFFECTS,category,q);if(result&&q)result.textContent='全部效果 · '+found.length+' 项匹配　清除';host.innerHTML=found.map(([k,e])=>`<button class="effect-item" data-effect="${k}"><span>${e.icon}</span><div><strong>${e.name}</strong><small>${e.desc}</small></div><b>＋</b></button>`).join('')||'<div class="empty">没有匹配的效果</div>';host.querySelectorAll('[data-effect]').forEach(b=>b.onclick=()=>addEffect(b.dataset.effect))}
 else{host.innerHTML=`${category==='全部'||category==='文字'?'<div class="section-label">TYPE / 用文字构图</div><button class="text-add" data-add="text">Aa 自由文字<small>标题、自动换行、meme 文案</small></button><button class="text-add" data-add="circletext">◌ 环形文字<small>沿圆周排列，可旋转</small></button><button class="text-add" data-add="noisetext">░ 终端乱码<small>可编辑的字符贴片</small></button>':''}${category==='全部'||category==='贴片'?'<div class="section-label">MARKS / 符号贴片</div><div class="elements-grid">'+['✦','✳','✺','✧','＋','◎','↗','⌁','※','☻','✕','◒'].map(s=>`<button data-symbol="${s}">${s}</button>`).join('')+'</div><button class="text-add" data-add="tape">▰ 胶带色块<small>半透明材质感色块</small></button>':''}${category==='全部'||category==='形状'?'<div class="section-label">SHAPES / 基础构成</div><div class="elements-grid"><button data-shape="rect">■</button><button data-shape="circle">●</button><button data-shape="line">╱</button></div>':''}`;insertStyles(host,category,addElement);if(category==='全部'||category==='文字')factoryButton(host);host.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addElement(b.dataset.add));host.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>addElement('sticker',b.dataset.symbol));host.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>addElement('shape',b.dataset.shape));if(q)host.querySelectorAll('button').forEach(b=>{const alias=b.dataset.letter?'千禧 艺术字 文字 y2k':b.dataset.decal?'千禧 贴纸 贴片 sticker':b.dataset.shape?{rect:'矩形 方形 rectangle',circle:'圆形 circle',line:'线条 line'}[b.dataset.shape]:b.dataset.symbol?'符号 贴片 sticker':'';b.hidden=!(b.textContent+' '+alias+' '+(b.dataset.alias||'')).toLowerCase().includes(q)});}}finally{$('libraryContent').scrollTop=hostScroll;if(window.scrollY!==windowY||window.scrollX!==windowX)window.scrollTo(windowX,windowY);}}
function sliderMarkup(p,value,id){return `<div class="param"><label class="slider-label" for="${id}">${p.label}<output>${Number(value).toFixed(p.step<1?2:0)}</output></label><input id="${id}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}" data-key="${p.key}"></div>`}
function renderStack(){const id=scopeId(),list=inScope(state.effects,id),blocked=id!=='all'&&!editable(currentLayer());const meter=$('exposure');if(state.effects.length&&!meter.dataset.applied){meter.open=false;meter.dataset.applied='true'}else if(!state.effects.length&&meter.dataset.applied){meter.open=true;delete meter.dataset.applied}const section=document.querySelector('[data-section=effects]'),scroll=section.scrollTop;try{const host=$('effectStack');host.innerHTML=list.length?'':'<div class="empty">'+(blocked?'请选择可编辑的图层':'此处暂无效果 · 点 ＋ 添加')+'</div>';list.forEach((e,position)=>{const index=state.effects.indexOf(e),spec=EFFECTS[e.type],box=document.createElement('div');box.className='effect-box';box.dataset.effectId=e.id;box.innerHTML=`<div class="effect-top"><button class="switch" data-act="toggle" title="开关效果">${e.enabled?'◉':'○'}</button><button class="name" data-act="open">${spec.name}<small class="effect-target">${esc(e.target==='all'?'全局':state.layers.find(l=>l.id===e.target)?.name||'图层')}</small></button><button data-act="up" title="上移" ${position===0?'disabled':''}>↑</button><button data-act="down" title="下移" ${position===list.length-1?'disabled':''}>↓</button><button data-act="remove" title="删除">×</button></div>${e.open?`<div class="effect-params">${e.type==='curves'?curveMarkup(e):''}<label class="slider-label">将此效果移至</label><select class="target" aria-label="效果作用范围"><option value="all">整幅作品</option>${state.layers.map(l=>`<option value="${l.id}" ${l.locked||l.hidden?'disabled':''} ${e.target===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select>${spec.params.map(p=>sliderMarkup(p,e.params[p.key],`${e.id}-${p.key}`)).join('')}${e.color?`<label class="slider-label">颜色 <input type="color" data-color="color" value="${e.color}"></label>`:''}${e.color2?`<label class="slider-label">纸色 / 高光 <input type="color" data-color="color2" value="${e.color2}"></label>`:''}</div>`:''}`;host.append(box);if(e.type==='remap'&&e.open){
 const button=document.createElement('button');button.textContent='编辑替换色卡';button.onclick=()=>openColors(e);
 box.querySelector('.effect-params').prepend(button)}
 box.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=b.dataset.act;if(a==='open'){e.open=!e.open;renderStack();return}checkpoint();if(a==='toggle')e.enabled=!e.enabled;if(a==='remove')state.effects.splice(index,1);if(a==='up'||a==='down'){const j=stepInScope(state.effects,e,a==='up'?-1:1);if(j<0)return;[state.effects[index],state.effects[j]]=[state.effects[j],state.effects[index]]}state.recipe='自定义配方';renderStack();change()});box.querySelectorAll('input[type=range]').forEach(inp=>{let begun=false;const start=()=>{beginInteractive();if(!begun){checkpoint();begun=true}};inp.onpointerdown=start;inp.onkeydown=start;inp.onpointerup=endInteractive;inp.oninput=()=>{start();detach(state,e);e.params[inp.dataset.key]=Number(inp.value);inp.previousElementSibling.querySelector('output').textContent=Number(inp.value).toFixed(Number(inp.step)<1?2:0);state.recipe='自定义配方';refreshCurve(box,e);change({timeline:false})};inp.onchange=()=>{begun=false;endInteractive()}});box.querySelectorAll('[data-color]').forEach(inp=>{inp.onchange=()=>{checkpoint();e[inp.dataset.color]=inp.value;change()}});wireCurve(box,e);const target=box.querySelector('.target');if(target)target.onchange=()=>{
 const name=target.selectedOptions[0].textContent;
 checkpoint('移动效果');detach(state,e);e.target=target.value;state.recipe='自定义配方';
 renderStack();change();scheduleLibraryRefresh();tell('仅此效果已移至「'+name+'」');
 };
 if(blocked)box.querySelectorAll('button:not([data-act=open]),input,select').forEach(b=>b.disabled=true);
 if(blocked)box.querySelector('.curve-editor')?.setAttribute('inert','');
})}finally{section.scrollTop=scroll;}}
function renderLayers(){const host=$('layers'),scroll=host.scrollTop;host.innerHTML='';[...state.layers].reverse().forEach(l=>{const el=document.createElement('div');el.className='layer'+(l.id===selected?' active':'');el.innerHTML=`<span class="layer-icon">${l.type==='adjustment'?'◐':l.type==='image'?'▧':l.type==='text'?'T':l.type==='shape'?'□':'✦'}</span><span class="layer-name">${esc(l.name)}</span><button data-lock title="锁定">${l.locked?'▣':'◇'}</button><button data-hide title="显示 / 隐藏">${l.hidden?'○':'◉'}</button>`;ui?.paintRow(el,l);el.querySelector('[data-hide]').onclick=ev=>{ev.stopPropagation();checkpoint();l.hidden=!l.hidden;renderLayers();change()};el.querySelector('[data-lock]').onclick=ev=>{ev.stopPropagation();checkpoint();l.locked=!l.locked;renderLayers();renderProps();change()};host.append(el)});host.scrollTop=scroll;ui?.sync();const q=$('layerSearch').value.toLowerCase();host.querySelectorAll('.layer').forEach(el=>el.hidden=!el.querySelector('.layer-name').textContent.toLowerCase().includes(q));host.classList.toggle('noMatch',!!state.layers.length&&![...host.children].some(el=>!el.hidden))}
function numberProp(key,label,val,min,max,step=1){return `<label>${label}<input data-prop="${key}" type="number" value="${val}" min="${min}" max="${max}" step="${step}"></label>`}
function renderBaseProps(){const host=$('layerProps'),l=state.layers.find(l=>l.id===selected);if(!l){host.innerHTML='';return}host.innerHTML=`${l.type==='adjustment'?'<p class="adjustment-note">调整图层作用于下方图层。透明度控制强度，蒙版控制区域。</p><button id="editAdjustmentEffects">编辑此调整的效果参数 →</button>':''}<div class="layer-tools"><button data-layer="up" title="向前一层">上移</button><button data-layer="down">下移</button><button data-layer="copy">复制</button><button data-layer="delete" class="danger">删除</button></div><div class="props-grid"><label class="full">名称<input data-prop="name" value="${esc(l.name)}"></label>${l.type==='text'||l.type==='sticker'?`<label class="full">内容<textarea data-prop="content">${esc(l.content)}</textarea></label><label>字体<select data-prop="font"><option value="sans-serif">黑体 / Sans</option><option value="serif">宋体 / Serif</option><option value="monospace">等宽 / Mono</option></select></label>${numberProp('fontSize','字号',l.fontSize,8,600)}<label>排列<select data-prop="layout"><option value="normal">自由文字</option><option value="circle">环形文字</option></select></label><label>动态<select data-prop="animate"><option value="false">静态</option><option value="true">${l.layout==='circle'?'旋转':WORD[l.lettering]||l.textMotion?'排版动画':l.lettering?'流光':'波浪'}</option></select></label>${numberProp('stroke','描边',l.stroke||0,0,20)}<label>描边颜色<input type="color" data-prop="strokeColor" value="${l.strokeColor||'#17231e'}"></label>`:''}${numberProp('x','位置 X',Math.round(l.x),-state.width,state.width*2)}${numberProp('y','位置 Y',Math.round(l.y),-state.height,state.height*2)}${numberProp('w',l.layout==='circle'?'圆环直径':'宽度',Math.round(l.w),1,state.width*4)}${numberProp('h','高度',Math.round(l.h),1,state.height*4)}${numberProp('rotation','旋转 °',l.rotation,-360,360)}${numberProp('opacity','透明度 %',l.opacity,0,100)}${l.type!=='image'?`<label>颜色<input type="color" data-prop="color" value="${l.color}"></label>`:''}${numberProp('shadow','投影模糊',l.shadow||0,0,100)}<label class="full">混合模式<select data-prop="blend"><option value="source-over">正常</option><option value="multiply">正片叠底</option><option value="screen">滤色</option><option value="overlay">叠加</option><option value="soft-light">柔光</option><option value="difference">差值</option><option value="lighter">加亮</option></select></label><button class="full" data-layer="center">居中对齐</button>${l.type==='image'?'<button class="full" data-layer="replace">替换照片（保留版式）</button><button class="full" data-layer="cover">铺满当前画幅</button>':''}</div>`;
if($('editAdjustmentEffects'))$('editAdjustmentEffects').onclick=()=>{for(const e of state.effects)if(e.target===l.id)e.open=true;setPanel('effects');renderStack()};host.querySelectorAll('select[data-prop]').forEach(s=>s.value=String(l[s.dataset.prop]??'normal'));host.querySelectorAll('[data-prop]').forEach(inp=>{inp.disabled=l.locked;let begun=false;const update=()=>{if(!begun){checkpoint();begun=true}const key=inp.dataset.prop;l[key]=inp.type==='number'?Math.max(Number(inp.min),Math.min(Number(inp.max),Number(inp.value)||0)):key==='animate'?inp.value==='true':inp.value;if(['content','fontSize','w','font'].includes(key))fitTextHeight(l);renderLayers();if(key==='layout')renderProps();change()};if(inp.tagName==='SELECT'){inp.onchange=()=>{update();begun=false}}else{inp.oninput=update;inp.onchange=()=>{update();begun=false};inp.onblur=()=>{begun=false}}});host.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{if(l.locked){tell('请先解锁这个图层');return}const a=b.dataset.layer,i=state.layers.indexOf(l);if(a==='replace'){importMode='replace';$('imageFile').click();return}checkpoint();if(a==='up'&&i<state.layers.length-1)[state.layers[i],state.layers[i+1]]=[state.layers[i+1],state.layers[i]];if(a==='down'&&i>0)[state.layers[i],state.layers[i-1]]=[state.layers[i-1],state.layers[i]];if(a==='copy'){if(state.layers.length>=60||state.effects.length+inScope(state.effects,l.id).length>40)return tell('已到图层或效果上限');const c={...JSON.parse(JSON.stringify(l)),id:crypto.randomUUID(),name:l.name+' 副本',x:l.x+20,y:l.y+20};delete c.groupId;state.layers.splice(i+1,0,c);state.effects.push(...state.effects.filter(e=>e.target===l.id).map(e=>({...JSON.parse(JSON.stringify(e)),id:crypto.randomUUID(),target:c.id})));selected=c.id}if(a==='delete'){state.layers.splice(i,1);state.effects=state.effects.filter(e=>e.target!==l.id);selected=state.layers[Math.max(0,i-1)]?.id}if(a==='center'){l.x=state.width/2;l.y=state.height/2}if(a==='cover'){const im=assets.get(l.src),s=Math.max(state.width/im.width,state.height/im.height);l.w=im.width*s;l.h=im.height*s;l.x=state.width/2;l.y=state.height/2}hydrate()})}
function factoryButton(host,layer){
 const btn=document.createElement('button');btn.className='castLaunch';btn.id=layer?'editFactory':'newFactory';
 btn.disabled=!!layer?.locked;
 btn.textContent=layer?'疯狂艺术字工厂':'＋ 疯狂艺术字工厂';btn.dataset.alias='文字 变形 海报 wordart 字体 图片填充';
 host.prepend(btn);
 btn.onclick=()=>{
  if(exporting||layer?.locked)return;
  if(!layer&&state.layers.length>=60)return tell('最多添加 60 个图层');
  const size=Math.max(8,Math.min(400,state.width*.13,state.height*.24));
  const draft=layer||baseLayer('text',{name:'疯狂艺术字',content:'赛博小窝',wrap:false,lettering:'opal',font:'sans-serif',color:'#87fff5',strokeColor:'#432082',stroke:0,weight:900,fontSize:size,w:state.width*.86,animate:true,textMotion:'domino'});
  const doc=state;playing=false;
  openFactory(draft,state.layers,assets,props=>{
   if(state!==doc||exporting||layer&&(!state.layers.includes(layer)||layer.locked))return;
   checkpoint('疯狂艺术字工厂');
   const target=layer||draft;Object.assign(target,props);fitTextHeight(target);
   if(!layer)state.layers.push(target);
   selected=target.id;hydrate();setPanel('layers');showDetails('layers');tell('艺术字已应用 · 可重新打开工厂编辑');
  },state.duration);
 };
}
function addElement(type,arg){if(state.layers.length>=60)return tell('最多添加 60 个图层');setPanel('layers');showDetails('layers');checkpoint();let l;
 if(type==='letter'){
  const [name,color,strokeColor]=LETTERS[arg],size=Math.max(8,Math.min(400,state.width*.138,state.height*.24));
  l=baseLayer('text',{name,content:arg==='triple'?'design':LETTERS[arg][3]?'妙笔生花':'千禧一刻',lettering:arg,depth:LETTERS[arg][5]??11,color,stroke:0,strokeColor,font:'sans-serif',fontSize:size,weight:900,layout:'normal',animate:false,w:state.width*.82,h:size*1.5});if(WORD[arg])l.h=displayHeight(l);
 }else if(type==='decal'){
  const [name,color]=DECALS[arg],s=Math.max(4,Math.min(state.width,state.height)*.32);
  const net=NET[arg],aspect=net?.[2]||1,w=net?Math.min(state.width*.85,s*Math.max(1,aspect**.6)):s;
  l=baseLayer('shape',{name,color,shape:'rect',decal:arg,w,h:w/aspect,...net?{animate:true,badge:net[3]||undefined}:{}});
 }else if(type==='shape'||type==='tape')l=baseLayer('shape',{shape:arg||'rect',name:type==='tape'?'胶带色块':arg==='line'?'线条':'形状',w:state.width*.3,h:arg==='line'?1:type==='tape'?Math.max(1,state.width*.045):state.width*.2,color:type==='tape'?'#d3cbb1':'#dcef8b',opacity:type==='tape'?72:100,rotation:type==='tape'?-8:0,stroke:4});else l=baseLayer(type==='sticker'?'sticker':'text',{name:type==='circletext'?'环形文字':type==='noisetext'?'终端乱码':type==='sticker'?'符号 '+arg:'自由文字',content:type==='circletext'?' AFTERIMAGE · 余像 · MAKE IT YOURS · ':type==='noisetext'?'SYS_01 / MEMORY.EXE\n░▒▓ 0101 ▓▒░\nNO SIGNAL_':type==='sticker'?arg:'在此刻，留下余像。',color:'#ecf1d4',stroke:0,strokeColor:'#17231e',font:type==='noisetext'?'monospace':'sans-serif',fontSize:Math.max(8,Math.min(600,state.width*(type==='sticker'?.15:.045))),weight:700,layout:type==='circletext'?'circle':'normal',animate:false,w:state.width*(type==='sticker'?.2:.7),h:state.height*.2});state.layers.push(l);selected=l.id;hydrate();
 if(l.type==='text')ui?.page('props');
 else if(l.decal)ui?.page('tools');
 if(type==='letter')requestAnimationFrame(()=>document.querySelector('#layerProps textarea[data-prop=content]')?.scrollIntoView({block:'nearest'}));
 tell('已添加图层 · 用移动工具拖动位置')}
async function importImage(file){if(!file)return;if(/\.(psd|aiz)$/i.test(file.name)){$('imageFile').value='';return loadProject(file)}if(importMode==='layer'&&state.layers.length>=60)return tell('最多添加 60 个图层');if(file.size>100*1024*1024)return tell('素材上限 100 MB');playing=false;try{const doc=state,media=await importMedia(file,tell);if(!media||state!==doc)return;
 const {src,filmstrip}=media;if(src.length>43000000)throw Error('内嵌素材过大');
 const raw=await imageLoad(src),im=filmstrip?{width:filmstrip.w,height:filmstrip.h}:raw;if(state!==doc)return;checkpoint();if(importMode==='replace'){const l=state.layers.find(l=>l.id===selected&&l.type==='image');if(l){l.src=src;delete l.pressStyle;delete l.liquid;l.name=file.name;l.fit='cover';l.filmstrip=filmstrip;delete l.crop;delete l.paint;delete l.heals;delete l.selection}}else if(importMode==='base'){const scale=Math.min(1,4096/Math.max(im.width,im.height));state.width=Math.max(16,Math.round(im.width*scale));state.height=Math.max(16,Math.round(im.height*scale));paletteReady=false;setView(0);state.title=file.name;time=0;delete state.workArea;if(filmstrip)state.duration=Math.max(1,filmstrip.length);state.layers=[baseLayer('image',{name:file.name,src,filmstrip,w:state.width,h:state.height})];state.effects=state.effects.map(e=>({...e,target:'all'}));}else{const scale=Math.min(state.width*.7/im.width,state.height*.7/im.height);state.layers.push(baseLayer('image',{name:file.name,src,filmstrip,w:Math.max(1,im.width*scale),h:Math.max(1,im.height*scale)}))}if(importMode!=='replace')selected=state.layers.at(-1).id;hydrate();if(importMode==='base'){
 if(state.effects.length)setScope(true);
 activeHistory.finish(packState());activeHistory.current.filmSource=true;
 activeHistory.current.filmView={target:scopeId(),selected,time};
 }renderLibrary();tell('图片已载入，仅在本机处理')}catch(err){tell('导入失败 · '+err.message)}finally{$('imageFile').value=''}}
// 拖动滑块、播放或拖拽画布时先按低一档分辨率出图，停手后再补一帧全分辨率。
let interacting=false,settleTimer=0,areaW=0,areaH=0,wrapStyle='',cvSize='';
function beginInteractive(){interacting=true;clearTimeout(settleTimer)}
function endInteractive(){clearTimeout(settleTimer);settleTimer=setTimeout(()=>{interacting=false;dirty=true},160)}
let proof=null;
function draw(){
 if(!playing&&focusKey!==undefined){
  const l=currentLayer(),blocked=scopeId()!=='all'&&!editable(l);
  if(focusKey!==[scopeId(),l?.name,blocked,state.layers.length].join('|'))updateLabels();
 }
 if(proof&&!proof.tile.isConnected)endProof();const max=Number($('previewQuality').value)||600,side=(interacting||playing)?Math.max(320,Math.round(max*.7)):max,out=render(proof?.doc||state,assets,side,time);if(cv.width!==out.width||cv.height!==out.height){cv.width=out.width;cv.height=out.height}ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(out,0,0);updateMeter(out,playing||interacting);if(!proof&&!paletteReady&&state.layers.length){extractColors(out,false);paletteReady=true;}if(compare){const orig=render(state,assets,side,time,true);ctx.save();ctx.beginPath();ctx.rect(0,0,cv.width*comparePosition,cv.height);ctx.clip();ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(orig,0,0);ctx.restore()}const area=$('dropArea'),availableW=Math.max(1,area.clientWidth-36),availableH=Math.max(1,area.clientHeight-(area.clientHeight<180?42:area.clientHeight<280?80:106)),scale=viewZoom?state.width/cv.width*viewZoom:Math.min(availableW/cv.width,availableH/cv.height),transform=`translate(${panX}px,${panY}px)`;if(transform!==wrapStyle){$('canvasWrap').style.transform=transform;wrapStyle=transform}const box=Math.max(1,cv.width*scale)+'x'+Math.max(1,cv.height*scale);if(box!==cvSize){cv.style.width=Math.max(1,cv.width*scale)+'px';cv.style.height=Math.max(1,cv.height*scale)+'px';cvSize=box}$('compareLine').hidden=!compare;$('compareLine').style.left=(comparePosition*100)+'%';$('compareControl').hidden=!compare;dirty=false;refreshMatte();updateSelection();updatePlayhead();updateRepairOverlays()}
if(typeof ResizeObserver==='function')new ResizeObserver(es=>{const r=es[0].contentRect;areaW=r.width;areaH=r.height;dirty=true}).observe($('dropArea'));
let lastFrame=0,frameCost=0,playStart=0,playGlyph='',timeShown=-1;function loop(now){if(playing&&!exporting){const span=workRange(state);if(!playStart)playStart=now-(time>=span.start&&time<span.end?time-span.start:0)*1000;time=span.start+((now-playStart)/1000)%span.length;dirty=true}const budget=frameCost>40?70:33;if(dirty&&!exporting&&now-lastFrame>budget){const t0=performance.now();draw();frameCost=performance.now()-t0;lastFrame=now;if(time!==timeShown){timeShown=time;$('time').value=Math.round(time/state.duration*1000);$('timeLabel').textContent=time.toFixed(2).padStart(5,'0')}}const glyph=playing?'Ⅱ':'▶';if(glyph!==playGlyph){$('play').textContent=glyph;playGlyph=glyph}requestAnimationFrame(loop)}
let drag=null;cv.onpointerdown=ev=>{if(exporting)return;beginInteractive();hideInline();if(panMode){cv.setPointerCapture(ev.pointerId);drag={pan:true,x:ev.clientX,y:ev.clientY,ox:panX,oy:panY};return}if(cropMode){const l=state.layers.find(l=>l.id===selected);if(l?.type==='image'&&!l.locked){checkpoint();l.fit='cover';l.crop||={x:50,y:50,zoom:1};drag={crop:true,l,x:ev.clientX,y:ev.clientY,original:{...l.crop}};cv.setPointerCapture(ev.pointerId)}return;}if(picking){const r=cv.getBoundingClientRect(),px=Math.max(0,Math.min(cv.width-1,Math.floor((ev.clientX-r.left)/r.width*cv.width))),py=Math.max(0,Math.min(cv.height-1,Math.floor((ev.clientY-r.top)/r.height*cv.height))),col=ctx.getImageData(px,py,1,1).data;setPicked('#'+Array.from(col.slice(0,3)).map(v=>v.toString(16).padStart(2,'0')).join(''));picking=false;$('eyedropper').setAttribute('aria-pressed','false');cv.style.cursor='grab';tell('已取色 '+$('pickedHex').value);updateSelection();return;}const rect=cv.getBoundingClientRect(),px=(ev.clientX-rect.left)/rect.width*state.width,py=(ev.clientY-rect.top)/rect.height*state.height;const hits=[...state.layers].reverse().filter(source=>{const l=layerPose(source,time,state.duration);if(l.type==='adjustment'||l.hidden||clipAlpha(l,time,state.duration)<=0||l.locked)return false;const a=-l.rotation*Math.PI/180,dx=px-l.x,dy=py-l.y,x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a);if(l.quad){const [u,v]=quadUV(l.quad,x/l.w+.5,y/l.h+.5);return u>=0&&v>=0&&u<=1&&v<=1;}return Math.abs(x)<=l.w/2&&Math.abs(y)<=Math.max(l.h/2,(l.fontSize||0))});const hit=editorTool==='move'&&hits.includes(currentLayer())?currentLayer():ev.altKey?hits[(hits.findIndex(l=>l.id===selected)+1)%hits.length]:hits[0];
 if(!hit){endInteractive();return}playing=false;playStart=0;if(cropMode&&hit.id!==selected){cropMode=false;cv.style.cursor=panMode?'grab':'default'}if(editorTool==='select'){chooseLayer(hit.id);ui?.page('list');endInteractive();return}
 setPanel('layers');selected=hit.id;$('effectScope').value='layer';updateLabels();if(!canMoveGroup(hit))return;checkpoint();groupDrag=groupSnapshot(hit);drag={l:hit,x:px,y:py,ox:hit.x,oy:hit.y};cv.setPointerCapture(ev.pointerId);renderLayers();renderProps()};cv.onpointermove=ev=>{if(!drag)return;if(drag.pan){panX=drag.ox+ev.clientX-drag.x;panY=drag.oy+ev.clientY-drag.y;dirty=true;return}if(drag.crop){const l=drag.l,im=assets.get(l.src),r=cv.getBoundingClientRect(),a=-l.rotation*Math.PI/180,dx=(ev.clientX-drag.x)*state.width/r.width,dy=(ev.clientY-drag.y)*state.height/r.height,scale=Math.max(l.w/im.width,l.h/im.height)*l.crop.zoom,cr=cropRect(im,l);l.crop.x=Math.max(0,Math.min(100,drag.original.x-(dx*Math.cos(a)-dy*Math.sin(a))/scale/Math.max(1,im.width-cr.w)*100));l.crop.y=Math.max(0,Math.min(100,drag.original.y-(dx*Math.sin(a)+dy*Math.cos(a))/scale/Math.max(1,im.height-cr.h)*100));dirty=true;return;}const r=cv.getBoundingClientRect(),nx=drag.ox+(ev.clientX-r.left)/r.width*state.width-drag.x,ny=drag.oy+(ev.clientY-r.top)/r.height*state.height-drag.y,dx=nx-drag.l.x,dy=ny-drag.l.y;drag.l.x=nx;drag.l.y=ny;if(dx||dy)shiftKeyframes(drag.l,dx,dy);if(groupDrag)transformMembers(state.layers,groupDrag,drag.l.id);dirty=true;updateSelection()};cv.onpointerup=()=>{endInteractive();if(drag){drag=null;renderProps();change()}};cv.onpointercancel=()=>{endInteractive();drag=null;renderProps()};
async function download(blob,name){const cap=window.Capacitor;if(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.Filesystem){try{const fs=cap.Plugins.Filesystem;if(fs.requestPermissions){try{await fs.requestPermissions()}catch(e){}}const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)});const saved=await fs.writeFile({path:name,data,directory:'DOCUMENTS'});tell('已保存到本机文档：'+name);if(cap.Plugins.Share){cap.Plugins.Share.share({title:name,url:saved.uri}).catch(()=>{})}return}catch(err){throw new Error('本机保存失败：'+err.message)}}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
async function saveProject(){try{activeHistory.finish(packState());const packed=packState(),node=activeHistory.cursor,owner=projectSession.active,pairs=activeHistory.labPairs,doc=portableProject();doc.manualSave={snapshot:packed,node,hasManual:true};const blob=new Blob([JSON.stringify(doc)],{type:'application/json'});await download(blob,'余像-'+state.title.replace(/\.[^.]+$/,'')+'.json');if(owner===projectSession.active&&packed===packState())savedState=JSON.stringify(state);const active=projectSession.entries.find(e=>e.id===owner);if(active){if(owner===projectSession.active&&activeHistory.labPairs===pairs)delete active.pairDirty;active.saved=packed;active.savedNode=node;active.manualSaved=true;}renderProjectTabs();renderHistoryTree();await flushAutosave();tell('已发起工程下载，并记录手动保存节点');return true;}catch(e){tell('保存失败：'+e.message);return false;}}
function decodeManualSave(raw,doc){if(!raw?.snapshot)return null;const material=new Map();for(const [key,entry] of doc.history?.pool||[]){let value=entry;if(entry?.ref){value=doc;for(const part of entry.ref)value=value?.[part];}if(typeof value==='string')material.set(key,value);}const unpacked=JSON.parse(raw.snapshot,(k,v)=>material.get(v)||v);validateProject({...unpacked,app:'afterimage-studio'});return {saved:JSON.stringify(unpacked,packValue),savedNode:raw.node||null,manualSaved:raw.hasManual!==false};}
async function loadProject(file){if(!file)return;try{
 const psd=/\.psd$/i.test(file.name);
 if(psd){const doc=await readPSD(file);if(!doc)return;file=new Blob([JSON.stringify(doc)])}
 if(file.size>70*1024*1024)throw new Error('工程文件超过70MB');const v=validateProject(/\.aiz$/i.test(file.name)?await readSmall(file):JSON.parse(await file.text())),history=importHistory(v.history,v),manual=decodeManualSave(v.manualSave,v);delete v.history;delete v.manualSave;delete v.app;await Promise.all(v.layers.filter(l=>l.type==='image').map(l=>imageLoad(l.src)));const snapshot=JSON.stringify(v,(k,value)=>typeof value==='string'&&value.startsWith('data:')&&value.length>512?aliasSrc(value):value);await projectSession.open(snapshot,'打开工程',history?.toJSON(),manual||{saved:snapshot,savedNode:history?.cursor,manualSaved:true});savedState=manual&&manual.saved!==snapshot?null:JSON.stringify(state);tell(v.objectStudio?'已保留旧物件配置，3D 编辑请使用旧版':v.fxMask||v.layers.some(l=>l.fxMask)?'含效果蒙版，请另存新版工程，旧版可能无法显示':psd?'PSD 已在新标签打开':'工程已在新标签打开，历史分支已恢复')}catch(e){tell('打开失败：'+e.message)}finally{$('projectFile').value=''}}
// —— 导出用渲染线程：把逐帧渲染移出主线程，失败时自动回退主线程 ——
let exportDoc=null;
let renderWorker=null,renderWorkerBroken=false,renderSeq=0;const renderPending=new Map(),workerAssets=new Map();
function getRenderWorker(){
 if(renderWorkerBroken)return null;
 if(renderWorker)return renderWorker;
 if(typeof Worker!=='function'||typeof createImageBitmap!=='function'){renderWorkerBroken=true;return null}
 try{
  renderWorker=new Worker('./render-worker.js',{type:'module'});
  renderWorker.onmessage=e=>{const d=e.data||{},job=renderPending.get(d.id);if(!job)return;renderPending.delete(d.id);if(d.type==='frame')job.resolve({image:d.bitmap,width:d.width,height:d.height});else if(d.type==='error')job.reject(new Error(d.message||'渲染线程出错'))};
  renderWorker.onerror=()=>breakRenderWorker(new Error('渲染线程不可用'));
 }catch{renderWorkerBroken=true;renderWorker=null}
 return renderWorker;
}
function breakRenderWorker(error){renderWorkerBroken=true;renderWorker?.terminate();renderWorker=null;workerAssets.clear();for(const job of renderPending.values())job.reject(error);renderPending.clear()}
async function workerDocument(){
 const source=exportDoc||state;
 const w=getRenderWorker();if(!w)return null;
 const entries=[];
 for(const l of source.layers){
  if(l.type!=='image'||!l.src||workerAssets.has(l.src))continue;
  const im=assets.get(l.src);if(!im)return null;
  try{const bmp=await createImageBitmap(im);workerAssets.set(l.src,'asset'+(workerAssets.size+1));entries.push([workerAssets.get(l.src),bmp])}catch{return null}
 }
 if(entries.length)w.postMessage({type:'assets',entries},entries.map(e=>e[1]));
 return {...source,layers:source.layers.map(l=>l.type==='image'&&l.src&&workerAssets.has(l.src)?{...l,src:workerAssets.get(l.src)}:l)};
}
async function renderFrame(maxSide,t){
 const source=exportDoc||state;
 if(exportCancel)throw new Error('__cancelled');
 // Page webfonts are not inherited by workers; keep text on the font-ready main thread.
 if(source.layers.some(l=>!l.hidden&&(l.type==='text'||l.type==='sticker'))){await document.fonts.ready;return render(source,assets,maxSide,t)}
 const worker=getRenderWorker();
 if(worker){
  const doc=await workerDocument();
  if(doc){
   const id=++renderSeq;
   try{
    const pending=new Promise((resolve,reject)=>{const timer=setTimeout(()=>breakRenderWorker(new Error('渲染超时')),30000);renderPending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});worker.postMessage({type:'render',id,doc,maxSide,time:t,backend:gpuStatus().preference})});
    return await pending;
   }catch(e){renderPending.delete(id);if(exportCancel)throw new Error('__cancelled')}
  }
 }
 return render(source,assets,maxSide,t);
}
function frameSource(frame){return frame&&frame.image?frame.image:frame}
function releaseFrame(frame){frame&&frame.image&&frame.image.close&&frame.image.close()}
function frameCanvas(frame){if(!frame||!frame.image)return frame;const c=newCanvas(frame.width,frame.height);c.getContext('2d').drawImage(frame.image,0,0);releaseFrame(frame);return c}
async function exportImage(){if(exporting)return;exporting=true;exportCancel=false;exportDoc=structuredClone(state);exportSpan=$('rangeExport').value==='work'?workRange(exportDoc):{start:0,length:exportDoc.duration,end:exportDoc.duration};const format=$('exportFormat').value,side=$('exportSize').value==='original'?4096:Number($('exportSize').value),quality=Number($('exportQuality').value)||.86,progress=$('exportProgress'),cancel=$('exportCancel');$('doExport').disabled=true;playing=false;playStart=0;progress.hidden=false;progress.value=0;cancel.hidden=false;$('exportStatus').textContent='正在渲染…';await new Promise(r=>setTimeout(r,40));try{
 if(format==='sheets'){
  const plan=$('sheetExport').value;
  const frame=frameCanvas(await renderFrame(4096,time));
  const zip=await exportSheets(frame,plan,progress,()=>exportCancel);
  await download(zip,'Afterimage-pages-'+Date.now()+'.zip');progress.value=100;
  $('exportStatus').textContent='已导出当前帧 PNG 分页 · '+plan+' · '+(zip.size/1048576).toFixed(2)+' MB';return
 }
 if(format==='aiz'){
 const packed=await smallFile(portableProject());
 if(exportCancel)throw Error('__cancelled');
 await download(packed,'Afterimage-'+Date.now()+'.aiz');
 $('exportStatus').textContent='紧凑工程 · '+(packed.size/1048576).toFixed(2)+' MB · 已包含历史与原图';return
}
if(format==='psd'||format==='mp4'){
  const blob=format==='psd'?await exportPSD(exportDoc,assets,time,$('embedDoc').checked?portableProject():null,()=>exportCancel):
   await movie(exportDoc,exportSpan,Math.min(side,1920),quality,renderFrame,()=>exportCancel);
  if(exportCancel)throw Error('__cancelled');
  await download(blob,'Afterimage-'+Date.now()+'.'+format);progress.value=100;
  $('exportStatus').textContent=format.toUpperCase()+' 已导出 · '+(blob.size/1048576).toFixed(2)+' MB';return
 }
 if(format==='video'){await exportVideo(Math.min(side,1200),quality);return}if(format==='gif'){await exportGif();return}const result=frameCanvas(await renderFrame(side,time));if(exportCancel)throw new Error('__cancelled');progress.value=60;let out=result;if(['jpeg','bmp'].includes(format)&&exportDoc.transparent){out=newCanvas(result.width,result.height);const x=out.getContext('2d');x.fillStyle=exportDoc.background;x.fillRect(0,0,out.width,out.height);x.drawImage(result,0,0)}if(format==='bmp'||format==='tif'){
 const encoded=await encodeStill(out,format);if(exportCancel)throw Error('__cancelled');
 await download(encoded,'Afterimage-'+Date.now()+'.'+format);$('exportStatus').textContent='已导出 '+out.width+' × '+out.height;return
}const mime='image/'+format,blob=await new Promise(r=>out.toBlob(r,mime,quality));if(!blob)throw new Error('编码失败');if(blob.type!==mime)throw new Error('浏览器不支持此格式，请改用 PNG');progress.value=100;await download(blob,'余像-'+Date.now()+'.'+(format==='jpeg'?'jpg':format));$('exportStatus').textContent=`已导出 ${out.width} × ${out.height}，${(blob.size/1024/1024).toFixed(2)} MB`;tell('作品已导出')}catch(e){$('exportStatus').textContent=e.message==='__cancelled'?'已取消导出':'导出失败：'+e.message}finally{exportDoc=null;exporting=false;exportCancel=false;$('doExport').disabled=false;progress.hidden=true;cancel.hidden=true;dirty=true}}
async function exportVideo(side,quality=.86){const fps=Number($('movieFPS').value),total=Math.max(1,Math.round(exportSpan.length*fps)),sc=Math.min(1,side/Math.max(exportDoc.width,exportDoc.height)),out=newCanvas(Math.round(exportDoc.width*sc),Math.round(exportDoc.height*sc)),x=out.getContext('2d');if(typeof VideoEncoder==='function'&&typeof VideoFrame==='function'){try{return await exportVideoOffline(out,x,fps,total,quality)}catch(e){if(e.message==='__cancelled')throw e;console.warn('离线视频编码不可用，回退实时录制',e.message)}}return exportVideoLegacy(out,x,fps,total,quality)}
// WebCodecs 离线编码：逐帧编码成 VP9 / VP8，再由本地封装器写 WebM，不依赖页面在前台，也不受实时采样抖动影响。
async function exportVideoOffline(out,x,fps,total,quality){
 const maxSide=Math.max(out.width,out.height),candidates=[['vp09.00.10.08','V_VP9'],['vp8','V_VP8']];let picked=null;
 for(const [codec,codecId] of candidates){const config={codec,width:out.width,height:out.height,framerate:fps,bitrate:Math.round(6400000*quality/.86),latencyMode:'quality'};try{const support=await VideoEncoder.isConfigSupported(config);if(support?.supported){picked={config,codecId};break}}catch{}}
 if(!picked)throw new Error('浏览器没有可用的 WebCodecs 视频编码器');
 const chunks=[];let failure=null;
 const encoder=new VideoEncoder({output:chunk=>{const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);chunks.push({data,timestamp:chunk.timestamp,key:chunk.type==='key'})},error:e=>{failure=e}});
 encoder.configure(picked.config);
 try{
  for(let i=0;i<total;i++){
   if(exportCancel)throw new Error('__cancelled');
   if(failure)throw failure;
   const frame=await renderFrame(maxSide,Math.min(exportSpan.end-1e-6,exportSpan.start+i/fps));
   x.clearRect(0,0,out.width,out.height);
   if(exportDoc.transparent){x.fillStyle=exportDoc.background;x.fillRect(0,0,out.width,out.height)}
   x.drawImage(frameSource(frame),0,0);releaseFrame(frame);
   const vf=new VideoFrame(out,{timestamp:Math.round(i*1000000/fps),duration:Math.round(1000000/fps)});
   encoder.encode(vf,{keyFrame:i%(fps*2)===0});vf.close();
   while(encoder.encodeQueueSize>8&&!failure){await new Promise(r=>setTimeout(r,4));if(exportCancel)throw new Error('__cancelled')}
   const pct=Math.min(90,Math.round((i+1)/total*90));
   $('exportProgress').value=pct;$('exportStatus').textContent=`正在离线编码 ${pct}% · ${fps} fps · 无需保持前台`;
   if(i%6===0)await new Promise(r=>setTimeout(r));
  }
  $('exportStatus').textContent='正在封装 WebM…';
  try{await encoder.flush()}catch(e){failure=failure||e}
  if(failure)throw failure;
  if(exportCancel)throw new Error('__cancelled');
 }finally{try{if(encoder.state!=='closed')encoder.close()}catch{}}
 if(!chunks.length)throw new Error('编码结果为空');
 const bytes=buildWebm({width:out.width,height:out.height,fps,codec:picked.codecId,chunks});
 const blob=new Blob([bytes],{type:'video/webm'});
 await download(blob,'余像-动态-'+Date.now()+'.webm');
 $('exportProgress').value=100;
 $('exportStatus').textContent=`已导出 ${(total/fps).toFixed(2)} 秒 WebM · ${fps} fps · ${out.width}×${out.height} · ${(blob.size/1024/1024).toFixed(2)} MB`;
 tell('动态视频已导出')
}
async function exportVideoLegacy(out,x,fps,total,quality=.86){if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw new Error('此浏览器不支持视频导出，请使用 Chrome 或 Edge');const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw new Error('此浏览器没有可用的 WebM 编码器');let stream=out.captureStream(0),track=stream.getVideoTracks()[0];const manual=!!(track&&track.requestFrame);if(!manual){stream.getTracks().forEach(t=>t.stop());stream=out.captureStream(fps)}const chunks=[],rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.round(6400000*quality/.86)});const finished=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=resolve;rec.onerror=e=>reject(e.error||new Error('录制失败'))});rec.start(250);const start=performance.now();try{for(let i=0;i<total;i++){if(exportCancel)throw new Error('__cancelled');if(document.hidden)throw new Error('页面进入后台，录制已取消，请保持前台重试');const frame=await renderFrame(Math.max(out.width,out.height),Math.min(exportSpan.end-1e-6,exportSpan.start+i/fps));const wait=start+i*(1000/fps)-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));x.clearRect(0,0,out.width,out.height);if(exportDoc.transparent){x.fillStyle=exportDoc.background;x.fillRect(0,0,out.width,out.height)}x.drawImage(frameSource(frame),0,0);releaseFrame(frame);if(manual)track.requestFrame();const pct=Math.min(99,Math.round((i+1)/total*100));$('exportProgress').value=pct;$('exportStatus').textContent=`正在录制 ${pct}% · ${fps} fps · 保持页面前台`}await new Promise(r=>setTimeout(r,300));rec.stop();await finished;if(exportCancel)throw new Error('__cancelled');const blob=new Blob(chunks,{type:'video/webm'});if(!blob.size)throw new Error('录制结果为空，请重试或改用 GIF');await download(blob,'余像-动态-'+Date.now()+'.webm');$('exportStatus').textContent=`已导出 ${(total/fps).toFixed(2)} 秒 WebM · ${fps} fps · ${(blob.size/1024/1024).toFixed(2)} MB`;tell('动态视频已导出')}finally{if(rec.state!=='inactive')rec.stop();stream.getTracks().forEach(t=>t.stop())}}
async function exportGif(){const mode=$('gifDither')?.value||'fs',dither=mode==='off'?false:mode==='bayer'?true:'fs',{side,width,height,fps,total}=gifPlan(exportDoc,exportSpan),delay=exportSpan.length*100/total;const out=newCanvas(width,height),x=out.getContext('2d',{willReadFrequently:true}),frames=[];for(let i=0;i<total;i++){if(exportCancel)throw new Error('__cancelled');x.clearRect(0,0,out.width,out.height);if(exportDoc.transparent){x.fillStyle=exportDoc.background;x.fillRect(0,0,out.width,out.height)}const frame=await renderFrame(side,Math.min(exportSpan.end-1e-6,exportSpan.start+i/fps));x.drawImage(frameSource(frame),0,0);releaseFrame(frame);frames.push(quantizeFrame(x.getImageData(0,0,out.width,out.height).data,out.width,dither));$('exportProgress').value=Math.min(90,Math.round((i+1)/total*90));$('exportStatus').textContent=`正在渲染 GIF ${i+1}/${total} 帧`;if(i%4===0)await new Promise(r=>setTimeout(r))}$('exportStatus').textContent='正在编码 GIF…';await new Promise(r=>setTimeout(r,30));const bytes=encodeGif({width:out.width,height:out.height,frames,delay});if(exportCancel)throw new Error('__cancelled');const blob=new Blob([bytes],{type:'image/gif'});await download(blob,'余像-动图-'+Date.now()+'.gif');$('exportProgress').value=100;$('exportStatus').textContent=`已导出 GIF ${out.width}×${out.height} · ${total} 帧 · ${+fps.toFixed(2)} fps · ${(blob.size/1024/1024).toFixed(2)} MB`;tell('GIF 动图已导出')}
$('importBase').onclick=()=>{importMode='base';$('imageFile').click()};$('addImage').onclick=()=>{importMode='layer';$('imageFile').click()};$('imageFile').onchange=e=>importImage(e.target.files[0]);$('openProject').onclick=()=>$('projectFile').click();$('projectFile').onchange=e=>loadProject(e.target.files[0]);$('saveProject').onclick=saveProject;$('undo').onclick=()=>undoAction();$('redo').onclick=()=>undoAction(true);$('compare').onclick=()=>{compare=!compare;$('compare').setAttribute('aria-pressed',compare);$('compareLine').hidden=$('compareControl').hidden=!compare;dirty=true};$('reset').onclick=()=>{const target=effectTarget();if(!target)return;checkpoint();state.effects=state.effects.filter(e=>e.target!==target);state.recipe=state.effects.length?'自定义配方':'原始画面';$('recipeIntensity').disabled=true;markPresetSelection();renderStack();change();scheduleLibraryRefresh()};$('newText').onclick=()=>addElement('text');$('addEffectHint').onclick=()=>{tab='effects';category='全部';updateTab()};$('play').onclick=()=>{playing=!playing;playStart=0};$('time').oninput=()=>{playing=false;playStart=0;time=Number($('time').value)/1000*state.duration;dirty=true};$('duration').onchange=()=>{checkpoint();const next=Number($('duration').value);for(const l of state.layers)if(l.timing){l.timing.start=Math.min(l.timing.start,next-.05);l.timing.end=Math.max(l.timing.start+.05,Math.min(l.timing.end,next))}state.duration=next;delete state.workArea;time=0;playStart=0;change()};$('bgColor').onchange=()=>{checkpoint();state.background=$('bgColor').value;change()};$('transparent').onchange=()=>{checkpoint();state.transparent=$('transparent').checked;change()};$('ratio').onchange=()=>{if($('ratio').value==='original')return;checkpoint();const ratio=Number($('ratio').value),ow=state.width,oh=state.height;if(ow/oh>ratio)state.width=Math.round(oh*ratio);else state.height=Math.round(ow/ratio);const dx=(state.width-ow)/2,dy=(state.height-oh)/2;state.layers.forEach(l=>{l.x+=dx;l.y+=dy});$('ratio').value='original';hydrate();tell('已居中裁切画幅；原图保留，可拖动调整构图')};
function updateTab(){if(activeLibraryTab!==tab){libraryPositions[activeLibraryTab]=$('libraryContent').scrollTop;nextLibraryScroll=libraryPositions[tab]||0;activeLibraryTab=tab;}document.body.dataset.library=tab;ui?.sync();document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));libraryCategories();renderLibrary()}document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;category=startCategory(tab);nextLibraryScroll=0;$('search').value='';updateTab()});$('search').oninput=()=>{nextLibraryScroll=0;renderLibrary()};$('saveRecipe').onclick=()=>editRecipe();
function persistRecipes(list) {
 const key='afterimage-recipes';
 if(localStorage.getItem(key)!==recipeStorageRaw)
  throw Error('本机收藏已在其他页面改变，请保存工程并刷新后再试');
 const text=JSON.stringify(list);
 localStorage.setItem(key,text);
 recipeStorageRaw=text;
 favorites=list;
 thumbCache.clear();
}
function transferRecipes(){
 recipeTransfer({favorites,effects:EFFECTS,save:download,commit(list,count){
  persistRecipes(list);
  tab='presets';category='收藏';nextLibraryScroll=0;$('search').value='';
  updateTab();tell('已导入 '+count+' 条作者配方');
 }});
}
function editRecipe(old){
 const id=scopeId(),chain=structuredClone(inScope(state.effects,id));
 if(!old&&!chain.length){
 const status=document.querySelector('#filmWall [role=status]');
 if(status)status.textContent='先给当前对象添加效果，再保存配方';else tell('当前对象还没有效果');return
 }
 for(const e of chain){delete e.film;delete e.id;delete e.open;e.target='all'}
 const recipe=old||{name:currentRecipe()||'我的配方',en:'MY RECIPE',cat:'收藏',chain,strength:100,usage:id==='all'?'整幅作品':currentLayer()?.type==='adjustment'?'调整图层':'当前图层'};
 const persist=list=>{persistRecipes(list);renderLibrary();tell('已更新「配方 → 收藏」')};
 authorForm({...recipe,strength:recipe.strength??100,usage:recipe.usage||'当前图层'},v=>{
  if(favorites.some(f=>f!==old&&f.name===v.name))throw Error('已有同名配方');
  persist(old?favorites.map(f=>f===old?v:f):[v,...favorites]);
 },old?()=>persist(favorites.filter(f=>f!==old)):null);
}

$('exportOpen').onclick=()=>$('exportDialog').showModal();$('doExport').onclick=exportImage;$('exportCancel').onclick=()=>{exportCancel=true;breakRenderWorker(new Error('__cancelled'));$('exportStatus').textContent='正在取消导出…'};
function showInfo(html){$('infoContent').innerHTML=html;$('infoDialog').showModal()}
$('aboutOpen').onclick=()=>showInfo(`<span class="eyebrow">A SMALL GUIDE</span><h2>让图像多一种可能。</h2><p>① 导入照片，或使用内置摄影示例。② 选一个配方。③ 在右侧展开效果，调整参数、作用范围与顺序。④ 添加文字和贴片，再导出作品。</p><h3>选中与移动</h3><p>选择工具 V 点画布选层，Alt 点击循环选择重叠对象。移动工具 M 拖动图层，手形工具 H 移动画布。手机用双指缩放或平移，点「适应」回到完整画面。图层列表中拖动六点手柄排序，列表越靠上越靠前。点「属性」改文字与尺寸，点「工具」找构图、变形与对齐。</p><h3>效果作用于谁</h3><p>素材区顶部选择图层或整幅作品。选择只切换查看对象，点配方才生效。「替换」清除这个对象原有的效果，「叠加」保留原效果，卡片加号可单次叠加。点单项效果总是添加。右侧从上到下处理，点名称展开后可把单个效果移到别处。</p><h3>蒙版画在哪里</h3><p>「图层蒙版」擦去当前层内容。「效果蒙版」只擦去该对象的整组效果，露出处理前的画面。调整层只改变下方内容，所以共用调整蒙版。红色预览标出隐藏区，导出不含标记。每笔即时生效，点完成结束绘制。矩形和椭圆请到形状蒙版设置。</p><h3>快捷操作</h3><p>边框四角等比缩放，圆形箭头旋转，按 Shift 旋转吸附 15°。方向键微调，Shift 加速，Ctrl/Cmd+D 复制，Delete 删除。</p><p>图层面板含文字自动换行、段落对齐、行距，以及矩形/椭圆蒙版、反相和羽化。运动按全局时长往返循环，可设置位移、旋转与终点大小。编辑边框回到动画起点。曲线为五点分段线性映射，支持总 RGB 或单通道。</p><h3>图层与构图</h3><p>用移动工具拖动图层。尺寸、旋转、透明度、混合模式与投影都在右侧。裁切保留源图，拖动照片可重新构图。文字字号决定实际字形大小，宽高用于拖选范围；环形文字的宽度控制圆环直径。</p><h3>动态与导出</h3><p>播放键预览颗粒、扫描、色相、故障和动态文字。部分效果不是无缝循环。静态导出最高长边 4096，视频导出为无声 WebM、最高长边 1200；支持 WebCodecs 的设备逐帧离线编码，无需保持前台，不支持的浏览器回退到实时录制。GIF 输入目前只读首帧。</p><h3>展厅与取色</h3><p>风格展厅将当前图层生成 ${PRESETS.length} 种效果预览；选择卡片进入大图试映，支持原图对照、收藏，再应用配方。下载联系表会生成当前筛选下的对照图。取色按钮启动一次画布采样；色卡提取统计当前作品的近似主色，点色块选择，再用“用于图层”给选中的文字或形状上色。原图对比开启后，可拖动下方滑块移动分割线。</p><h3>保存</h3><p>编辑会自动保存在本机浏览器，重新载入后继续上次的作品。保存工程仍会下载含图片和参数的 JSON，建议重要作品另存备份。收藏配方仅保存在当前浏览器。Ctrl/Cmd+Z 撤销，Ctrl/Cmd+Shift+Z 重做；空格播放/暂停。</p><p>照片不上传服务器。云端私有站点只存放应用代码；浏览器可能请求字体文件。</p>`);
$('sourcesOpen').onclick=()=>showInfo(`<span class="eyebrow">BUILT WITH INTENTION</span><h2>效果与来源</h2><p>本版包含 ${Object.keys(EFFECTS).length} 个参数化效果、${PRESETS.length} 套配方。图像处理与图层引擎为本项目编写，没有打包调研中的商业贴图或第三方预设。内置照片来自 Unsplash，仅作为创作示例。</p><h3>界面设计参考</h3><p><a target="_blank" rel="noopener" href="https://www.awwwards.com/sites/cosmos">Cosmos</a> · <a target="_blank" rel="noopener" href="https://www.awwwards.com/sites/readymag-design-workout">Readymag Design Workout</a> · <a target="_blank" rel="noopener" href="https://www.awwwards.com/sites/playtype">Playtype</a>。参考图像主导的舞台、创作工具的直接操作与字体尺度；界面代码为原创实现。</p><p><a target="_blank" rel="noopener" href="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee">示例照片来源</a> · <a target="_blank" rel="noopener" href="https://unsplash.com/license">Unsplash 许可</a></p><h3>本轮参考</h3><p><a href="https://www.awwwards.com/sites/unseen-studio" target="_blank" rel="noopener">Unseen Studio</a> · <a href="https://www.awwwards.com/sites/lusion-labs" target="_blank" rel="noopener">Lusion Labs</a> · <a href="https://github.com/evanw/glfx.js" target="_blank" rel="noopener">glfx.js</a> · <a href="https://github.com/satyarth/pixelsort" target="_blank" rel="noopener">pixelsort</a>。用于交互与算法方向研究，本项目使用独立编写的 Canvas 实现。液态波纹是正弦位移，不是流体物理模拟。</p><h3>方法参考</h3><ul><li><a target="_blank" rel="noopener" href="https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web/">Bayer 抖色与复古图像处理</a></li><li><a target="_blank" rel="noopener" href="https://helpx.adobe.com/photoshop/using/filter-effects-reference.html">Adobe 滤镜行为参考</a></li><li><a target="_blank" rel="noopener" href="https://maximmcnair.com/webgl-image-processing">图像处理与混合模式</a></li><li><a target="_blank" rel="noopener" href="https://www.shutterevolve.com/create-orton-effect-photoshop/">Orton 柔焦思路</a></li></ul><h3>游戏美术实验室</h3><p>新增银箔、镭射、多彩、哑光、张力笔触、像素步进、伪体素与余烬。参考 Balatro、Disco Elysium、Stuffo、Bonfire Peaks 的视觉方向，均为独立算法与原创图层贴纸；油画不是生成式重绘，体素不是 3D 重建。动态速度 0 为冻结。</p><h3>本版边界</h3><p>胶片、CRT、蓝晒为视觉近似。色相循环不是索引色循环；局部色光是二维叠加；双色刊物是网点配色，并非真实印刷分色。当前不包含 AI 抠图、笔刷绘制蒙版、CUBE 导入或视频源处理；动图导出为自研 GIF 编码，视频导出为无声 WebM。</p>`);
const area=$('dropArea');area.ondragover=e=>{e.preventDefault();area.classList.add('dragover')};area.ondragleave=()=>area.classList.remove('dragover');area.ondrop=e=>{e.preventDefault();area.classList.remove('dragover');const f=e.dataTransfer.files[0];if(f&&/\.(json|psd|aiz)$/i.test(f.name))loadProject(f);else{importMode='base';importImage(f)}};
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoAction(e.shiftKey)}if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();playing=!playing;playStart=0}});window.addEventListener('resize',()=>dirty=true);window.addEventListener('beforeunload',e=>{if(draftFailed){e.preventDefault();e.returnValue=''}});
async function restoreDraft(){try{const raw=await loadDraft();if(!raw)return null;const v=validateProject(raw);delete v.app;await Promise.all(v.layers.filter(l=>l.type==='image').map(l=>imageLoad(l.src)));return v}catch{return null}}
async function init(){await loadFonts().catch(()=>{});try{const gd=$('gifDither'),gds=localStorage.getItem('afterimage-gif-dither');if(gds)gd.value=gds;gd.onchange=()=>{try{localStorage.setItem('afterimage-gif-dither',gd.value)}catch{}}}catch{}try{const bundle=await loadWorkspace();if(bundle){for(const [key,value]of bundle.pool||[]){srcAliasBack.set(key,value);srcAlias.set(value,key);aliasSeq=Math.max(aliasSeq,Number(key.split(':')[1])||0);}if(await projectSession.restoreBundle(bundle)){draw();requestAnimationFrame(loop);tell('已恢复工程标签、历史分支与编辑节点');return;}}}catch(e){tell('工作区恢复失败，将尝试旧草稿：'+e.message);}const draft=await restoreDraft();if(draft){state=draft;selected=state.layers.at(-1)?.id;savedState=JSON.stringify(state);startProjectSession('恢复草稿');hydrate();updateTab();draw();requestAnimationFrame(loop);tell('已恢复上次编辑 · 用「打开」可载入其他工程');return}try{
 const demo='demo-photo.jpg';
 await imageLoad(demo);
 // Preserve the original JPEG bytes instead of re-encoding the sample as a multi-MB PNG.
 try{
  const response=await fetch(demo);
  if(response.ok){
   const raw=await response.blob();
   const url=await dataURL(raw.slice(0,raw.size,'image/jpeg'));
   portableImages.set(demo,url);assets.set(url,assets.get(demo));
  }
 }catch{}
 state.layers=[baseLayer('image',{name:'旷野来信 · Unsplash',src:'demo-photo.jpg',w:1600,h:2400,y:500})];selected=state.layers[0].id;savedState=JSON.stringify(state);startProjectSession('初始示例');hydrate();updateTab();draw();requestAnimationFrame(loop)}catch(e){tell('示例加载失败，请导入照片开始');startProjectSession('空白工程');hydrate();updateTab();requestAnimationFrame(loop)}}init();

function setPanel(panel){document.body.dataset.panel=panel;
 if(panel==='layers')requestAnimationFrame(()=>ui?.reveal());
 if(panel==='effects')renderStack();if(matchMedia('(max-width:860px)').matches&&['settings','layers'].includes(document.body.dataset.view)){document.body.dataset.view=panel==='layers'?'layers':'settings';for(const b of document.querySelectorAll('#mobileDock button'))b.setAttribute('aria-pressed',b.dataset.view===document.body.dataset.view)}document.querySelectorAll('[data-panel]').forEach(b=>{if(b.tagName==='BUTTON'){b.classList.toggle('active',b.dataset.panel===panel);b.setAttribute('aria-pressed',b.dataset.panel===panel)}})}
document.querySelectorAll('.inspector-tabs button').forEach(b=>b.onclick=()=>setPanel(b.dataset.panel));
$('focusMode').onclick=()=>{const on=document.body.classList.toggle('focus-mode');$('focusMode').setAttribute('aria-pressed',on);$('focusMode').textContent=on?'退出专注 ↙':'专注模式 ⤢';dirty=true};
$('expandLibrary').onclick=()=>{const on=document.body.classList.toggle('library-expanded');$('expandLibrary').setAttribute('aria-expanded',on);$('expandLibrary').textContent=on?'收起档案 ↙':'展开全部 ↗';dirty=true};

// Exhibition and utility controls share the same document and renderer as export.
let galleryCategory='全部',galleryRenderToken=0;
let favoritesOnly=false,lookIndex=0,lookOriginal=false,lookSnapshot=null;
let favoriteLooks=[];try{const f=JSON.parse(localStorage.getItem('afterimage-favorite-looks')||'[]');if(Array.isArray(f))favoriteLooks=f.filter(v=>typeof v==='string')}catch{}
const galleryRecipes=()=>PRESETS.filter(p=>(!favoritesOnly||favoriteLooks.includes(p.en))&&(galleryCategory==='全部'||p.cat===galleryCategory)&&`${p.name} ${p.en} ${p.desc||''}`.toLowerCase().includes($('gallerySearch').value.toLowerCase()));
function setPicked(hex){if(!/^#[0-9a-f]{6}$/i.test(hex))return;$('pickedHex').value=hex.toUpperCase();$('pickedChip').style.background=hex;$('paletteColor').value=hex.toLowerCase()}
$('eyedropper').onclick=()=>{const next=!picking;setEditorTool('select');picking=next;$('eyedropper').setAttribute('aria-pressed',picking);updateSelection();cv.style.cursor=picking?'crosshair':'grab';if(picking)tell('点击画布采样颜色；再次点取色可取消')};
$('comparePosition').oninput=e=>{comparePosition=Number(e.target.value)/100;dirty=true};
$('applyPicked').onclick=()=>{const layer=state.layers.find(l=>l.id===selected);if(!layer||layer.type==='image'){tell('请先选择文字、符号或形状图层');return}if(layer.locked){tell('请先解锁图层');return}checkpoint();layer.color=$('pickedHex').value;renderProps();change();tell('图层颜色已更新')};
function extractColors(out,notify){const colors=swatches(out);$('paletteSwatches').innerHTML=colors.map(hex=>`<button title="选择 ${hex}" aria-label="选择颜色 ${hex}" data-hex="${hex}" style="background:${hex}"></button>`).join('');$('paletteSwatches').querySelectorAll('button').forEach(b=>b.onclick=()=>setPicked(b.dataset.hex));if(notify)tell(colors.length?'已提取当前画面的主色':'画面没有可见颜色')};
$('randomLook').onclick=()=>{$('search').value='';const list=PRESETS.filter(p=>p.name!==state.recipe);applyPreset(list[Math.floor(Math.random()*list.length)]);tab='presets';category='全部';updateTab()};
function galleryFilters(){$('galleryFilter').innerHTML=FAMILIES.map(cat=>`<button class="${cat===galleryCategory?'active':''}" data-gallery-cat="${cat}">${cat}<span>${cat==='全部'?PRESETS.length:PRESETS.filter(p=>p.cat===cat).length}</span></button>`).join('');$('galleryFilter').querySelectorAll('button').forEach(b=>b.onclick=()=>{galleryCategory=b.dataset.galleryCat;galleryFilters();renderGallery()})}
async function renderGallery(){const token=++galleryRenderToken,grid=$('galleryGrid');grid.innerHTML='';const snapshot=JSON.parse(JSON.stringify(state)),frameTime=time,list=galleryRecipes();$('galleryResultCount').textContent=list.length+' / '+PRESETS.length+' LOOKS';if(!list.length){grid.innerHTML='<p class="gallery-empty">没有匹配的风格，试试其他关键词。</p>';return}for(const [i,p] of list.entries()){if(token!==galleryRenderToken||!$('galleryDialog').open)return;const b=document.createElement('button');b.className='gallery-card';b.style.setProperty('--i',i);b.innerHTML=`<div class="gallery-image"><canvas></canvas><span class="try-look">进入试映 ↗</span></div><div class="gallery-meta"><span>${String(PRESETS.indexOf(p)+1).padStart(2,'0')} / ${p.cat}</span><span>↗</span></div><h3>${esc(p.en)}</h3><p>${esc(p.name)}</p><small class="look-description">${esc(p.desc||p.chain.map(e=>EFFECTS[e.type].name).join(' · '))}</small>`;grid.append(b);const out=render(recipeDocument(snapshot,p),assets,144,frameTime),c=b.querySelector('canvas');c.width=out.width;c.height=out.height;c.getContext('2d').drawImage(out,0,0);b.onclick=()=>openLook(p);await new Promise(r=>setTimeout(r,0))}}
function syncGalleryCounts(){const n=PRESETS.length,kicker=$('galleryKicker'),sub=$('gallerySubCount');if(kicker)kicker.textContent=`VOL. 18.0.0 / THE IMAGE CULTURE ISSUE / ${n} LOOKS`;if(sub)sub.textContent=`${n} 种成品配方。摄影、纸墨、旧屏幕，以及意料之外。`}
$('galleryOpen').onclick=()=>{playing=false;syncGalleryCounts();galleryFilters();$('galleryDialog').showModal();renderFeatured();renderGallery()};
$('galleryClose').onclick=()=>{$('galleryDialog').close();galleryRenderToken++};
$('contactSheet').onclick=async()=>{const button=$('contactSheet');button.disabled=true;button.textContent='正在生成…';try{const list=galleryRecipes();if(!list.length){tell('没有匹配的风格，请修改搜索词');return}const snapshot=JSON.parse(JSON.stringify(state)),frameTime=time,cols=4,cellW=360,cellH=260,pad=24,head=112,c=newCanvas(cols*cellW+pad*2,Math.ceil(list.length/cols)*cellH+head+pad),x=c.getContext('2d');x.fillStyle='#e9e7df';x.fillRect(0,0,c.width,c.height);x.fillStyle='#171916';x.font='bold 45px sans-serif';x.fillText('AFTERIMAGE / CONTACT SHEET',pad,58);x.font='14px sans-serif';x.fillText('余像 · '+snapshot.title+' / '+list.length+' LOOKS',pad,88);for(let i=0;i<list.length;i++){const p=list[i],out=render(recipeDocument(snapshot,p),assets,600,frameTime),left=pad+(i%cols)*cellW,top=head+Math.floor(i/cols)*cellH,scale=Math.min((cellW-18)/out.width,190/out.height);x.fillStyle='#161b13';x.fillRect(left,top,cellW-18,190);x.drawImage(out,left+(cellW-18-out.width*scale)/2,top+(190-out.height*scale)/2,out.width*scale,out.height*scale);x.fillStyle='#171916';x.font='bold 15px sans-serif';x.fillText(p.name,left,top+215);x.font='11px monospace';x.fillText(p.en,left,top+236);await new Promise(r=>setTimeout(r,0))}const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw new Error('编码失败');download(blob,'余像-风格联系表.png');tell('风格联系表已下载')}catch(e){tell('联系表生成失败：'+e.message)}finally{button.disabled=false;button.textContent='下载风格联系表 ↗'}};
function effectTarget(){
 if(scopeId()==='all')return 'all';
 const l=currentLayer();
 if(!editable(l)){tell(!l?'先选择图层或整幅作品':l.locked?'请先解锁这个图层':l.hidden?'请先显示这个图层':'图层在当前时间不可见');return null}
 return selected;
}
function recipeDocument(doc,recipe){
 const id=scopeId();
 return id?{...doc,effects:recipeEffects(doc.effects,appliedChain(recipe),id,recipeMode==='append')}:doc;
}
function setScope(all){
 if(maskFocus)setEditorTool('select');
 $('effectScope').value=all?'all':'layer';
 endProof();updateLabels();renderStack();renderLibrary();
}
$('effectScope').onchange=()=>setScope(scopeId()==='all');
function chooseLayer(id,keepPanel=false){
 if(exporting||!state.layers.some(l=>l.id===id))return;
 if(maskFocus||cropMode)setEditorTool('select');
 if(!keepPanel)setPanel('layers');
 if($('layerSearch').value&&!state.layers.find(l=>l.id===id).name.toLowerCase().includes($('layerSearch').value.toLowerCase()))$('layerSearch').value='';
 selected=id;$('effectScope').value='layer';
 updateLabels();renderLayers();renderProps();renderTimeline();dirty=true;endProof();scheduleLibraryRefresh();
}
function renderProps(){renderBaseProps();
 const textLayer=state.layers.find(l=>l.id===selected);
 const styleChange=props=>{
  if(!state.layers.includes(textLayer)||textLayer.locked||exporting)return;
  checkpoint('文字排印');Object.assign(textLayer,props);fitTextHeight(textLayer);hydrate();
 };
 if(textLayer){typeTools(textLayer,styleChange,tell);letterPanel(textLayer,styleChange)}
 renderEditorExtras();renderEditingTools();renderTemplateFields();updateSelection()}
function curveMarkup(e){return `<svg class="curve-editor" viewBox="-8 -8 272 272" role="img" aria-label="五点曲线，拖动控制点调整输出"><path class="curve-grid" d="M0 0V255H255V0Z M64 0V255 M128 0V255 M192 0V255 M0 64H255 M0 128H255 M0 192H255"/><path class="curve-diagonal" d="M0 255L255 0"/><polyline class="curve-line"/>${['black','shadows','mid','highlights','white'].map((key,i)=>`<circle data-curve="${key}" cx="${[0,64,128,192,255][i]}" cy="${255-e.params[key]}" r="6"/>`).join('')}</svg>`}
function refreshCurve(box,e){const svg=box.querySelector('.curve-editor');if(!svg)return;const keys=['black','shadows','mid','highlights','white'];svg.querySelector('.curve-line').setAttribute('points',keys.map((key,i)=>`${[0,64,128,192,255][i]},${255-e.params[key]}`).join(' '));keys.forEach(key=>svg.querySelector(`[data-curve="${key}"]`).setAttribute('cy',255-e.params[key]))}
function wireCurve(box,e){const svg=box.querySelector('.curve-editor');if(!svg)return;refreshCurve(box,e);let key=null;svg.onpointerdown=event=>{key=event.target.dataset.curve;if(!key)return;checkpoint();svg.setPointerCapture(event.pointerId);event.preventDefault()};svg.onpointermove=event=>{if(!key)return;const r=svg.getBoundingClientRect(),value=Math.round(Math.max(0,Math.min(255,255-((event.clientY-r.top)/r.height*272-8))));e.params[key]=value;const input=box.querySelector(`[data-key="${key}"]`);input.value=value;input.previousElementSibling.querySelector('output').textContent=value;refreshCurve(box,e);state.recipe='自定义配方';change()};svg.onpointerup=()=>key=null;svg.onpointercancel=()=>key=null}
function renderEditorExtras(){const host=$('editorExtras'),l=state.layers.find(l=>l.id===selected);if(!l){host.innerHTML='';return}const m=l.mask||{type:'none',x:50,y:50,w:100,h:100,feather:0,invert:false},motion=l.motion||{enabled:false,dx:0,dy:0,rotation:0,scale:100};
 const number=(group,key,label,value,min,max,step=1)=>`<label>${label}<input type="number" data-group="${group}" data-field="${key}" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
 host.innerHTML=`<details class="editor-section" open><summary>排版与对齐 <span>LAYOUT</span></summary><div class="align-tools"><button data-align="left">靠左</button><button data-align="centerX">水平居中</button><button data-align="right">靠右</button><button data-align="top">靠上</button><button data-align="centerY">垂直居中</button><button data-align="bottom">靠下</button></div>${l.type==='text'?`<div class="props-grid"><label>段落对齐<select data-group="text" data-field="align"><option value="left">左对齐</option><option value="center">居中</option><option value="right">右对齐</option></select></label><label>自动换行<select data-group="text" data-field="wrap"><option value="true">按文本框宽度</option><option value="false">仅手动换行</option></select></label>${number('text','lineHeight','行距倍数',l.lineHeight||1.35,.5,3,.05)}${number('text','textScaleX','字形横向宽度',l.textScaleX||1,.2,3,.01)}${number('text','glow','发光半径 px',l.glow||0,0,100)}<label>发光颜色<input type="color" data-group="text" data-field="glowColor" value="${l.glowColor||l.color||'#ffffff'}"></label></div>`:''}</details><details class="editor-section" open><summary>图层蒙版 <span>MASK</span></summary><label class="field">形状<select data-group="mask" data-field="type"><option value="none">无蒙版</option><option value="ellipse">椭圆</option><option value="rect">矩形</option></select></label><div class="props-grid">${number('mask','x','中心 X %',m.x,-100,200)}${number('mask','y','中心 Y %',m.y,-100,200)}${number('mask','w','宽度 %',m.w,1,200)}${number('mask','h','高度 %',m.h,1,200)}${number('mask','feather','羽化 px',m.feather,0,200)}<label>反相<select data-group="mask" data-field="invert"><option value="false">保留内部</option><option value="true">挖空内部</option></select></label></div><p class="editor-note">蒙版跟随图层移动；参数相对图层尺寸。原图保留。</p></details><details class="editor-section" open><summary>图层运动 <span>MOTION</span></summary><label class="field">循环<select data-group="motion" data-field="enabled"><option value="false">关闭</option><option value="true">往返 · 缓入缓出</option></select></label><div class="props-grid">${number('motion','dx','横向位移 px',motion.dx,-4096,4096)}${number('motion','dy','纵向位移 px',motion.dy,-4096,4096)}${number('motion','rotation','旋转增量 °',motion.rotation,-360,360)}${number('motion','scale','终点大小 %',motion.scale,10,300)}</div><p class="editor-note">0 秒为起点，时长一半到终点，再返回。拖动边框会回到起点编辑。</p><button id="previewLayerMotion" class="motion-preview">▶ 预览运动</button></details>`;
 host.querySelectorAll('[data-group]').forEach(input=>{const group=input.dataset.group,key=input.dataset.field;if(input.tagName==='SELECT')input.value=String(group==='text'?(key==='align'?l.align||'center':l.wrap!==false):group==='mask'?m[key]:motion[key]);input.disabled=l.locked;let began=false;const update=()=>{if(!began){checkpoint();began=true}let value=input.type==='number'?Math.min(Number(input.max),Math.max(Number(input.min),Number(input.value)||0)):['enabled','invert','wrap'].includes(key)?input.value==='true':input.value;if(group==='text'){l[key]=value;fitTextHeight(l);}else{if(!l[group])l[group]={...(group==='mask'?m:motion)};l[group][key]=value}change()};input.oninput=update;input.onchange=()=>{update();began=false};input.onblur=()=>began=false});
 host.querySelectorAll('[data-align]').forEach(b=>b.onclick=()=>{if(l.locked){tell('请先解锁图层');return}checkpoint();const action=b.dataset.align,bx=l.x,by=l.y;if(action==='left')l.x=l.w/2;if(action==='right')l.x=state.width-l.w/2;if(action==='top')l.y=l.h/2;if(action==='bottom')l.y=state.height-l.h/2;if(action==='centerX')l.x=state.width/2;if(action==='centerY')l.y=state.height/2;if(l.x!==bx||l.y!==by)shiftKeyframes(l,l.x-bx,l.y-by);time=0;playing=false;hydrate()});
 $('previewLayerMotion').onclick=()=>{if(!l.motion?.enabled){tell('先开启图层往返循环');return}playing=true;playStart=0;time=0;dirty=true};
}
function updateSelection(){syncGuides(state);const overlay=$('selectionOverlay'),l=state.layers.find(l=>l.id===selected);if(maskFocus||!l||l.hidden||clipAlpha(l,time,state.duration)<=0||l.locked||exporting||picking){overlay.hidden=true;$('selectionToolbar').hidden=true;return}overlay.hidden=compare;const pose=layerPose(l,time,state.duration),sx=cv.clientWidth/state.width,sy=cv.clientHeight/state.height,box=$('selectionBox');box.classList.toggle('oversized',pose.h>state.height||pose.w>state.width);const ww=pose.w*sx,hh=pose.h*sy,cx=pose.x*sx,cy=pose.y*sy;box.style.width=Math.max(10,ww)+'px';box.style.height=Math.max(10,hh)+'px';box.style.left=cx+'px';box.style.top=cy+'px';box.style.transform=`translate(-50%,-50%) rotate(${pose.rotation}deg)`;$('selectionName').textContent=(groupMode&&l.groupId?'组合 · ':'')+l.name;const tb=$('selectionToolbar');tb.hidden=compare||pose.w>=state.width&&pose.h>=state.height;const narrow=window.innerWidth<=740;
 const toolWidth=tb.offsetWidth||178;
 tb.style.left=(narrow?Math.max(toolWidth/2,Math.min(cv.clientWidth-toolWidth/2,cx)):cx)+'px';
 tb.style.top=(narrow&&cy+hh/2+42>cv.clientHeight&&cy-hh/2>42?cy-hh/2-42:Math.max(2,Math.min(cv.clientHeight-34,cy+hh/2+10)))+'px';
 if(narrow&&cv.clientWidth<toolWidth)tb.hidden=true;tb.querySelector('[data-tool="editText"]').hidden=!(l.type==='text'||l.type==='sticker')}
let transformDrag=null;
$('selectionOverlay').querySelectorAll('[data-transform]').forEach(handle=>{handle.onpointerdown=event=>{const l=state.layers.find(l=>l.id===selected);if(!l||l.locked||!canMoveGroup(l))return;groupDrag=groupSnapshot(l);event.stopPropagation();event.preventDefault();playing=false;playStart=0;checkpoint();const r=cv.getBoundingClientRect(),mx=(event.clientX-r.left)/r.width*state.width,my=(event.clientY-r.top)/r.height*state.height;transformDrag={layer:l,kind:handle.dataset.transform,x:mx,y:my,rotation:l.rotation,w:l.w,h:l.h,fontSize:l.fontSize,distance:Math.max(1,Math.hypot(mx-l.x,my-l.y)),angle:Math.atan2(my-l.y,mx-l.x)};handle.setPointerCapture(event.pointerId);dirty=true};handle.onpointermove=event=>{if(!transformDrag)return;const d=transformDrag,r=cv.getBoundingClientRect(),mx=(event.clientX-r.left)/r.width*state.width,my=(event.clientY-r.top)/r.height*state.height;if(d.kind==='rotate'){let angle=d.rotation+(Math.atan2(my-d.layer.y,mx-d.layer.x)-d.angle)*180/Math.PI;if(event.shiftKey)angle=Math.round(angle/15)*15;const next=((angle+540)%360)-180,drot=next-d.layer.rotation;d.layer.rotation=next;if(drot)shiftKeyframes(d.layer,0,0,drot)}else{const scale=Math.max(.05,Math.min(10,Math.hypot(mx-d.layer.x,my-d.layer.y)/d.distance)),factor=Math.min(scale,32768/d.w,32768/d.h);d.layer.w=Math.max(1,d.w*factor);d.layer.h=Math.max(1,d.h*factor);if(d.fontSize)d.layer.fontSize=Math.max(8,Math.min(600,d.fontSize*factor))}if(groupDrag)transformMembers(state.layers,groupDrag,d.layer.id);dirty=true;updateSelection()};handle.onpointerup=()=>{if(transformDrag){transformDrag=null;renderProps();change()}};handle.onpointercancel=()=>{transformDrag=null;renderProps();change()}});
function hideInline(){const ta=$('inlineEditor');if(!ta||ta.hidden)return;try{ta.blur()}catch{ta.hidden=true}}
function startInlineEdit(l){if(!l||l.locked||(l.type!=='text'&&l.type!=='sticker'))return;const ta=$('inlineEditor'),pose=layerPose(l,time,state.duration),sx=cv.clientWidth/state.width,sy=cv.clientHeight/state.height,px=Math.max(8,Math.round((l.fontSize||20)*sy));ta.style.left=Math.max(0,pose.x*sx-pose.w*sx/2)+'px';ta.style.top=Math.max(0,pose.y*sy-pose.h*sy/2)+'px';ta.style.width=Math.max(60,pose.w*sx)+'px';ta.style.height=Math.max(26,pose.h*sy)+'px';ta.style.font=fontCSS(l,px);ta.style.lineHeight=String(l.lineHeight||1.35);ta.style.color=l.color||'#ecf1d4';ta.style.textAlign=l.align||'left';ta.value=l.content||'';ta.hidden=false;try{ta.focus();ta.select()}catch{}let begun=false;ta.oninput=()=>{if(!begun){checkpoint();begun=true}l.content=ta.value;fitTextHeight(l);ta.style.height=Math.max(26,l.h*sy)+'px';dirty=true};ta.onblur=()=>{if(ta.hidden)return;ta.hidden=true;change()};ta.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();ta.blur()}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();ta.blur()}}}
$('selectionToolbar').addEventListener('click',ev=>{const btn=ev.target.closest('[data-tool]');if(!btn)return;const l=state.layers.find(x=>x.id===selected);if(!l||l.locked)return;const tool=btn.dataset.tool;if(tool==='editText'){startInlineEdit(l);return}if(tool==='opacityUp'||tool==='opacityDown'){checkpoint();l.opacity=Math.max(0,Math.min(100,l.opacity+(tool==='opacityUp'?10:-10)));renderProps();change();tell('不透明度 '+Math.round(l.opacity)+'%');return}const action=tool==='duplicate'?'copy':'delete';$('layerProps').querySelector(`[data-layer="${action}"]`)?.click()});
$('recipeAppend').onchange=()=>{recipeMode=$('recipeAppend').checked?'append':'replace';ui?.sync();endProof();renderLibrary();tell(recipeMode==='append'?'新配方将追加到现有效果之后':'新配方将替换同一作用范围内的旧效果')};
$('recipeIntensity').onpointerdown=()=>{checkpoint('配方强度');beginInteractive()};
$('recipeIntensity').oninput=()=>{
 const group=groupAt(state,scopeId());if(!group)return;
 beginInteractive();if(!activeHistory.pending)checkpoint('配方强度');
 scaleGroup(group.items,Number($('recipeIntensity').value),EFFECTS);
 renderStack();change({timeline:false});
};
$('recipeIntensity').onchange=()=>{endInteractive();change({timeline:false})};
$('layerSearch').oninput=()=>{const q=$('layerSearch').value.toLowerCase();$('layers').querySelectorAll('.layer').forEach(el=>el.hidden=!el.querySelector('.layer-name').textContent.toLowerCase().includes(q))};
$('gallerySearch').oninput=()=>{clearTimeout($('gallerySearch').timer);$('gallerySearch').timer=setTimeout(renderGallery,150)};
let savedColors=[];try{const v=JSON.parse(localStorage.getItem('afterimage-palette')||'[]');if(Array.isArray(v))savedColors=v.filter(x=>/^#[0-9a-f]{6}$/i.test(x)).slice(0,24)}catch{}
function showSavedColors(){$('savedSwatches').innerHTML=savedColors.map(hex=>`<button style="background:${hex}" title="${hex} · 选择颜色" aria-label="收藏颜色 ${hex}" data-hex="${hex}"></button>`).join('');$('savedSwatches').querySelectorAll('button').forEach(b=>b.onclick=()=>setPicked(b.dataset.hex))}
$('paletteColor').oninput=event=>setPicked(event.target.value);
$('pickedHex').onchange=event=>{let hex=event.target.value.trim();if(!hex.startsWith('#'))hex='#'+hex;if(/^#[0-9a-f]{6}$/i.test(hex))setPicked(hex);else{setPicked($('paletteColor').value);tell('请输入六位 HEX 颜色，例如 #D4EE76')}};
$('saveSwatch').onclick=()=>{const hex=$('paletteColor').value.toUpperCase();if(!savedColors.includes(hex)){savedColors.push(hex);savedColors=savedColors.slice(-24);try{localStorage.setItem('afterimage-palette',JSON.stringify(savedColors))}catch{tell('浏览器存储不足，请导出色板')}showSavedColors()}};
$('copyHex').onclick=async()=>{try{await navigator.clipboard.writeText($('paletteColor').value.toUpperCase());tell('颜色代码已复制')}catch{tell('复制受浏览器限制，可直接选择 HEX 文本复制')}};
$('exportPalette').onclick=async()=>{try{await download(new Blob([JSON.stringify({name:'AFTERIMAGE PALETTE',colors:savedColors.length?savedColors:[$('paletteColor').value]},null,2)],{type:'application/json'}),'余像-调色板.json')}catch(err){tell(err.message)}showSavedColors()};
document.addEventListener('keydown',event=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||document.querySelector('dialog[open]'))return;const l=state.layers.find(l=>l.id===selected);if(event.key==='Escape'&&maskFocus){setEditorTool('select');return}if(event.key==='Escape'){setEditorTool('select');selected=null;renderProps();renderLayers();updateLabels();dirty=true;return}if(!l||l.locked)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();if(!event.repeat)checkpoint();const step=event.shiftKey?10:1;l.x+=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0;l.y+=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;playing=false;renderProps();change()}if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();$('layerProps').querySelector('[data-layer="delete"]')?.click()}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='d'){event.preventDefault();$('layerProps').querySelector('[data-layer="copy"]')?.click()}});

function fitTextHeight(l){if(l.type!=='text'||l.layout==='circle')return;ctx.save();ctx.font=fontCSS(l);l.h=displayHeight(l,wrapLines(ctx,l.content||'',l.w,l.wrap!==false).length);ctx.restore()}

// Volume 05: a curated cover and a dense, searchable archive share the actual render pipeline.
function renderFeatured(){const host=$('featuredLooks');host.innerHTML='';for(const name of ['海岸午后','玫蓝套印','热浪档案']){const p=PRESETS.find(p=>p.name===name),b=document.createElement('button');b.className='feature-look';b.innerHTML=`<canvas></canvas><span>${esc(p.en)} ↗</span><strong>${esc(p.name)}</strong>`;host.append(b);const out=render(recipeDocument(state,p),assets,144,time),c=b.querySelector('canvas');c.width=out.width;c.height=out.height;c.getContext('2d').drawImage(out,0,0);b.onclick=()=>openLook(p)}}
$('galleryTheme').onclick=()=>{const dark=$('galleryDialog').classList.toggle('gallery-dark');$('galleryTheme').setAttribute('aria-pressed',dark)};
$('galleryView').onclick=()=>{const index=$('galleryGrid').classList.toggle('index-view');$('galleryView').setAttribute('aria-pressed',index);$('galleryView').textContent=index?'▦ 海报视图':'☷ 索引视图'};

function openLook(p){lookIndex=PRESETS.indexOf(p);lookOriginal=false;lookSnapshot=JSON.parse(JSON.stringify(state));$('lookDialog').showModal();renderLook()}
let lookRenderToken=0;
function renderLook(){const token=++lookRenderToken;const p=PRESETS[lookIndex],out=render(lookOriginal?{...lookSnapshot,effects:[]}:recipeDocument(lookSnapshot,p),assets,160,time),c=$('lookCanvas');c.width=out.width;c.height=out.height;c.getContext('2d').drawImage(out,0,0);$('lookTitle').textContent=p.name;$('lookCategory').textContent=p.cat+' / '+p.en;$('lookDescription').textContent=p.desc||'调整好的效果组合，应用后仍可逐项修改。';$('lookPosition').textContent=String(lookIndex+1).padStart(2,'0')+' / '+PRESETS.length;$('lookChain').textContent=p.chain.map(e=>EFFECTS[e.type].name).join(' → ');$('lookBadge').textContent=lookOriginal?'原图 · 全部效果关闭':'效果预览';$('lookOriginal').textContent=lookOriginal?'返回效果':'查看原图';$('lookOriginal').setAttribute('aria-pressed',lookOriginal);const favorite=favoriteLooks.includes(p.en);$('lookFavorite').textContent=favorite?'♥ 已收藏':'♡ 收藏';$('lookFavorite').setAttribute('aria-pressed',favorite);$('lookBadge').textContent+=' · 正在细化';setTimeout(()=>{if(token!==lookRenderToken||!$('lookDialog').open)return;const full=render(lookOriginal?{...lookSnapshot,effects:[]}:recipeDocument(lookSnapshot,p),assets,Math.min(2048,Math.max(state.width,state.height)),time);c.width=full.width;c.height=full.height;c.getContext('2d').drawImage(full,0,0);$('lookBadge').textContent=(lookOriginal?'原图':'效果预览')+' · '+full.width+' × '+full.height},80)}
$('lookClose').onclick=()=>$('lookDialog').close();
$('lookOriginal').onclick=()=>{lookOriginal=!lookOriginal;renderLook()};
$('lookFavorite').onclick=()=>{const key=PRESETS[lookIndex].en;favoriteLooks=favoriteLooks.includes(key)?favoriteLooks.filter(v=>v!==key):[...favoriteLooks,key];try{localStorage.setItem('afterimage-favorite-looks',JSON.stringify(favoriteLooks))}catch{tell('浏览器存储不可用，本次收藏仍可使用')}renderLook();if(favoritesOnly)renderGallery()};
$('lookPrevious').onclick=()=>{lookIndex=(lookIndex-1+PRESETS.length)%PRESETS.length;lookOriginal=false;renderLook()};
$('lookNext').onclick=()=>{lookIndex=(lookIndex+1)%PRESETS.length;lookOriginal=false;renderLook()};
$('lookApply').onclick=()=>{applyPreset(PRESETS[lookIndex]);$('lookDialog').close();$('galleryDialog').close();galleryRenderToken++;tab='presets';category='全部';updateTab()};
$('favoritesOnly').onclick=()=>{favoritesOnly=!favoritesOnly;$('favoritesOnly').setAttribute('aria-pressed',favoritesOnly);$('favoritesOnly').textContent=favoritesOnly?'♥ 我的收藏':'♡ 只看收藏';renderGallery()};

function seek(seconds){playing=false;playStart=0;time=Math.max(0,Math.min(state.duration-.001,seconds));dirty=true;updatePlayhead()}
function updatePlayhead(){const ruler=$('timeRuler');if(ruler){$('clockReadout').textContent=time.toFixed(2)+' s';ruler.style.setProperty('--cursor',time/state.duration*100+'%');ruler.setAttribute('aria-valuenow',time.toFixed(3))}const host=$('timelineTracks');if(host)host.style.setProperty('--playhead',(time/state.duration*100)+'%')}
function timingFor(l){return l.timing??(l.timing={start:0,end:state.duration,fadeIn:0,fadeOut:0})}
function renderTimeline(){refreshSequence?.();const host=$('timelineTracks');if(!host)return;host.innerHTML=state.layers.slice().reverse().map(l=>{const r=clipRange(l,state.duration);return `<div class="timeline-row ${l.id===selected?'selected':''}"><button class="track-name" data-select="${l.id}">${esc(l.name)}</button><div class="track-lane" data-lane="${l.id}"><div class="clip" data-clip="${l.id}" style="left:${r.start/state.duration*100}%;width:${(r.end-r.start)/state.duration*100}%"><button data-trim="start" aria-label="裁剪入点"></button><span>${r.start.toFixed(1)}—${r.end.toFixed(1)}s</span><button data-trim="end" aria-label="裁剪出点"></button></div>${(l.keyframes||[]).map((k,i)=>`<button class="kf" data-kfseek="${l.id}:${i}" style="left:${Math.max(0,Math.min(100,k.t/state.duration*100))}%" title="关键帧 ${k.t.toFixed(2)}s"></button>`).join('')}<i class="track-playhead"></i></div></div>`}).join('');
 const l=state.layers.find(l=>l.id===selected),r=l?clipRange(l,state.duration):{start:0,end:state.duration};for(const [id,value] of [['clipStart',r.start],['clipEnd',r.end],['clipFadeIn',l?.timing?.fadeIn||0],['clipFadeOut',l?.timing?.fadeOut||0]]){$(id).value=value;$(id).disabled=!l||l.locked;$(id).max=state.duration}host.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>{selected=b.dataset.select;hydrate()});host.querySelectorAll('[data-kfseek]').forEach(b=>{const [id,index]=b.dataset.kfseek.split(':');b.onclick=e=>{e.stopPropagation();const layer=state.layers.find(x=>x.id===id);selected=id;if(layer?.keyframes?.[index])seek(layer.keyframes[index].t);hydrate()}});host.querySelectorAll('[data-kfseek]').forEach(b=>{b.onpointerdown=e=>{const [id,index]=b.dataset.kfseek.split(':'),l=state.layers.find(l=>l.id===id),k=l?.keyframes?.[index];if(!k||l.locked)return;e.preventDefault();e.stopPropagation();const start=k.t,px=e.clientX,r=b.parentElement.getBoundingClientRect();let moved=false;b.setPointerCapture(e.pointerId);b.onpointermove=ev=>{if(Math.abs(ev.clientX-px)<2&&!moved)return;if(!moved){checkpoint();moved=true;}k.t=snapTime(start+(ev.clientX-px)/r.width*state.duration,state.duration,30,ev.shiftKey);b.style.left=k.t/state.duration*100+'%';b.title=k.t.toFixed(3)+'s';playing=false;time=k.t;dirty=true;updatePlayhead();};b.onpointerup=()=>{b.onpointermove=null;if(moved){selected=l.id;hydrate();}};b.onpointercancel=()=>{b.onpointermove=null;k.t=start;hydrate();};};});host.querySelectorAll('[data-lane]').forEach(lane=>{lane.onpointerdown=e=>{if(e.target.closest('[data-clip]'))return;const r=lane.getBoundingClientRect();seek((e.clientX-r.left)/r.width*state.duration)}});
 host.querySelectorAll('[data-clip]').forEach(clip=>{clip.onpointerdown=e=>{const l=state.layers.find(l=>l.id===clip.dataset.clip);if(!l||l.locked)return;e.preventDefault();e.stopPropagation();selected=l.id;playing=false;playStart=0;checkpoint();const z=timingFor(l),start={...z},originalKeys=structuredClone(l.keyframes||[]),px=e.clientX,rect=clip.parentElement.getBoundingClientRect(),kind=e.target.dataset.trim;clip.setPointerCapture(e.pointerId);clip.onpointermove=ev=>{const d=Math.round((ev.clientX-px)/rect.width*state.duration*20)/20;if(kind==='start')z.start=Math.max(0,Math.min(start.end-.05,start.start+d));else if(kind==='end')z.end=Math.min(state.duration,Math.max(start.start+.05,start.end+d));else{z.start=Math.max(0,Math.min(state.duration-(start.end-start.start),start.start+d));z.end=z.start+start.end-start.start;if(originalKeys.length)l.keyframes=shiftClipKeys(originalKeys,z.start-start.start,state.duration);for(const k of ['sourceStart','sourceEnd'])if(Number.isFinite(start[k]))z[k]=start[k]+z.start-start.start;}clip.style.left=z.start/state.duration*100+'%';clip.style.width=(z.end-z.start)/state.duration*100+'%';clip.querySelector('span').textContent=z.start.toFixed(2)+'—'+z.end.toFixed(2)+'s';dirty=true};clip.onpointerup=clip.onpointercancel=()=>{clip.onpointermove=null;hydrate()}}});renderKeyframes(l);updatePlayhead()}
function sortedKeys(l){return (l?.keyframes||[]).slice().sort((a,b)=>a.t-b.t)}
function nearestKey(l){const keys=sortedKeys(l);if(!keys.length)return -1;let best=0;keys.forEach((k,i)=>{if(Math.abs(k.t-time)<Math.abs(keys[best].t-time))best=i});return best}
function addKeyframe(){const l=state.layers.find(l=>l.id===selected);if(!l||l.locked)return;checkpoint();const t=Math.round(time*100)/100,pose=layerPose(l,t,state.duration),keys=sortedKeys(l).filter(k=>Math.abs(k.t-t)>.03);keys.push({t,x:Math.round(pose.x*100)/100,y:Math.round(pose.y*100)/100,rotation:Math.round(pose.rotation*100)/100,scale:Math.round(pose.w/Math.max(1,l.w)*1e4)/100,opacity:Math.round(pose.opacity*100)/100,ease:'smooth'});keys.sort((a,b)=>a.t-b.t);l.keyframes=keys;if(l.motion)l.motion.enabled=false;change();tell(`已在 ${t.toFixed(2)} 秒记录关键帧`)}
function deleteKeyframe(index){const l=state.layers.find(l=>l.id===selected),keys=sortedKeys(l);if(!l||l.locked||index<0||index>=keys.length)return;checkpoint();keys.splice(index,1);if(keys.length)l.keyframes=keys;else delete l.keyframes;change()}
function renderKeyframes(l){
 const host=$('keyframeBar');if(!host)return;
 const keys=sortedKeys(l),near=nearestKey(l);
 host.innerHTML=`<div class="kf-tools"><button id="kfAdd" title="在当前播放头记录图层的位置、旋转、缩放与不透明度">◆ 打关键帧</button><label>缓动<select id="kfEase" aria-label="当前关键帧缓动"><option value="smooth">平滑</option><option value="linear">线性</option><option value="hold">定格</option></select></label><span class="kf-count">${keys.length} 帧${keys.length>1?' · 覆盖运动预设':''}</span></div><div class="kf-list">${keys.length?keys.map((k,i)=>`<span class="kf-chip${i===near?' near':''}"><button class="kf-goto" data-kfseek="${i}" title="跳到 ${k.t.toFixed(2)} 秒">◆ ${k.t.toFixed(2)}s</button><button class="kf-del" data-kfdel="${i}" title="删除这一帧">×</button></span>`).join(''):'<span class="kf-empty">还没有关键帧：把播放头移到想记录的时刻，点「打关键帧」。</span>'}</div>${keys.length?`<div class="kf-fields"><span>当前帧数值</span>${[['x','X px',-32768,32768,1],['y','Y px',-32768,32768,1],['rotation','旋转 °',-360,360,1],['scale','缩放 %',10,3000,1],['opacity','透明 %',0,100,1]].map(([key,label,min,max,step])=>`<label>${label}<input type="number" data-kfield="${key}" value="${Math.round((keys[near]?.[key]??0)*100)/100}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>`:''}`;
 $('kfEase').disabled=!keys.length;$('kfAdd').disabled=!l||l.locked;
 if(keys.length)$('kfEase').value=keys[near]?.ease||'smooth';
 $('kfAdd').onclick=()=>addKeyframe();
 $('kfEase').onchange=()=>{const layer=state.layers.find(x=>x.id===selected),index=nearestKey(layer);if(!layer||layer.locked||index<0)return;const all=sortedKeys(layer);all[index].ease=$('kfEase').value;layer.keyframes=all;change();tell(`第 ${index+1} 个关键帧改用${$('kfEase').selectedOptions[0].textContent}缓动`)};
 host.querySelectorAll('[data-kfdel]').forEach(b=>b.onclick=e=>{e.stopPropagation();deleteKeyframe(Number(b.dataset.kfdel))});
 host.querySelectorAll('[data-kfseek]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=keys[Number(b.dataset.kfseek)];if(k)seek(k.t)});
 host.querySelectorAll('[data-kfield]').forEach(input=>{let began=false;const write=()=>{const layer=state.layers.find(x=>x.id===selected),index=nearestKey(layer);if(!layer||layer.locked||index<0)return;if(!began){checkpoint();began=true}const all=sortedKeys(layer),v=Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value)||0));all[index][input.dataset.kfield]=Math.round(v*100)/100;layer.keyframes=all;dirty=true;persistDraft()};input.oninput=write;input.onchange=()=>{write();began=false};input.onblur=()=>began=false});
}
for(const [id,key] of [['clipStart','start'],['clipEnd','end'],['clipFadeIn','fadeIn'],['clipFadeOut','fadeOut']])$(id).onchange=()=>{const l=state.layers.find(l=>l.id===selected);if(!l||l.locked)return;const v=Number($(id).value);if(!Number.isFinite(v))return;checkpoint();const z=timingFor(l);z[key]=Math.max(0,Math.min(state.duration,v));if(key==='start')z.start=Math.min(z.start,z.end-.05);if(key==='end')z.end=Math.max(z.end,z.start+.05);change()};
const splitClipButton=document.createElement('button');splitClipButton.id='clipSplit';splitClipButton.textContent='在播放头分割';$('clipEndAt').after(splitClipButton);splitClipButton.onclick=()=>{try{const l=state.layers.find(l=>l.id===selected);if(!l)throw new Error('先选择图层片段');const cut=splitLayerClip(l,state.effects,snapTime(time,state.duration),state.duration);if(state.layers.length>=60||state.effects.length+cut.effects.length>40)throw new Error('图层或效果数量已达上限');checkpoint();const i=state.layers.indexOf(l);state.layers.splice(i,1,cut.left,cut.right);state.effects.push(...cut.effects);selected=cut.right.id;hydrate();tell('已分割；保留运动、淡入淡出和效果相位');}catch(e){tell(e.message)}};
$('clipStartAt').onclick=()=>{$('clipStart').value=time;$('clipStart').onchange()};$('clipEndAt').onclick=()=>{$('clipEnd').value=time;$('clipEnd').onchange()};
$('frameBack').onclick=()=>seek(time-1/30);$('frameNext').onclick=()=>seek(time+1/30);
$('previewQuality').onchange=()=>{dirty=true};$('timelineToggle').onclick=()=>{const p=$('timelinePanel');p.hidden=!p.hidden;$('timelineToggle').setAttribute('aria-expanded',!p.hidden);dirty=true};
$('motionQuick').onchange=()=>{const l=state.layers.find(l=>l.id===selected),v=$('motionQuick').value;if(!l||l.locked||!v)return;checkpoint();const z=timingFor(l);l.motion={enabled:v!=='none'&&v!=='fade',dx:0,dy:v==='float'?-45:0,rotation:v==='swing'?12:0,scale:v==='zoom'?118:100};z.fadeIn=v==='fade'?.5:0;z.fadeOut=v==='fade'?.5:0;$('motionQuick').value='';hydrate()};

let animateTemplate=false;
function renderTemplates(host,q){host.innerHTML='<select id="templateRoute" aria-label="套用模板方式"><option value="keep">保留当前版本，再套用</option><option value="new">从模板新建工程</option><option value="replace">替换当前画幅</option></select><label class="template-mode"><input type="checkbox" id="animatedTemplate"> 动态版 · 应用后播放</label><p class="template-note">套用会重排作品，可撤销。照片和文字可替换。</p><div class="template-grid"></div>';$('animatedTemplate').checked=animateTemplate;$('animatedTemplate').onchange=()=>{animateTemplate=$('animatedTemplate').checked};guideTools(host,()=>state,(guides,safeMargin)=>{
 if(exporting)return;
 checkpoint('分栏参考线');Object.assign(state,{guides,safeMargin});syncGuides(state);change();
});const grid=host.lastElementChild,tsig=thumbSignature();for(const [key,name,desc] of TEMPLATES){if(!(name+desc).toLowerCase().includes(q))continue;const b=document.createElement('button');b.className='template-card';b.dataset.template=key;b.innerHTML=`<canvas></canvas><strong>${esc(name)}</strong><small>${esc(desc)}</small>`;grid.append(b);const source=state.layers.find(l=>l.id===selected&&l.type==='image')||state.layers.find(l=>l.type==='image');const tkey=key+'|'+(source?.id||'none')+'|'+tsig;let out=templateCache.get(tkey);if(!out){const draft=composeTemplate(key,source,baseLayer);out=render({...state,...draft},assets,300,0);templateCache.set(tkey,out);if(templateCache.size>120)templateCache.clear()}const cv=b.querySelector('canvas');cv.width=out.width;cv.height=out.height;cv.getContext('2d').drawImage(out,0,0);b.onclick=async()=>{if(!source&&!['eva','easy'].includes(key)){tell('请先导入一张照片');return}const route=$('templateRoute').value;
 const draft={...composeTemplate(key,source,baseLayer,animateTemplate),recipe:name,title:name,template:key,guides:['crimson','panorama'].includes(key)?'3x1':undefined,safeMargin:false};
 let slot=0;for(const layer of draft.layers)if(layer.type==='image')layer.name='图位 '+(++slot)+' · '+layer.name;
 if(route==='new'){
  try{await projectSession.open(JSON.stringify({...JSON.parse(blankDocument()),...draft},packValue),'模板 · '+name);
   playing=animateTemplate;setPanel('layers');showDetails('layers');return tell('已在新工程打开 '+name)
  }catch(e){return tell(e.message)}
 }
 if(route==='keep'){
  activeHistory.finish(packState());
  if(!activeHistory.current.mark){activeHistory.mark('套版前 · '+(currentRecipe()||state.title));activeHistory.current.filmView={target:scopeId(),selected,time}}
 }
 checkpoint('套用模板 · '+name);Object.assign(state,draft);delete state.workArea;delete state.fxMask;setEditorTool("select");time=0;setView(0);playStart=0;playing=animateTemplate;paletteReady=false;$('recipeIntensity').disabled=true;selected=state.layers.find(l=>l.type==='image'&&!l.hidden)?.id||state.layers.find(l=>l.type==='text')?.id||state.layers.at(-1)?.id;hydrate();setPanel('layers');showDetails('layers');tell('模板已应用 · 可撤销，文字和照片分别编辑');};}const footer=document.createElement('div');footer.className='patch-tools';footer.innerHTML='<h3>直接叠加 / PATCHES</h3>'+PATCHES.map(([k,n])=>`<button data-patch="${k}">＋ ${n}</button>`).join('')+'<button id="softEdge">◌ 选中图层边缘羽化</button>';host.append(footer);footer.querySelectorAll('[data-patch]').forEach(b=>b.onclick=()=>{const a=composePatch(b.dataset.patch,state.width,state.height,baseLayer),groupId=crypto.randomUUID();a.forEach(l=>l.groupId=groupId);if(state.layers.length+a.length>60){tell('图层已达上限，请先删除部分图层');return}checkpoint();state.layers.push(...a);selected=a.at(-1).id;hydrate();setPanel('layers')});footer.querySelector('#softEdge').onclick=()=>{const l=state.layers.find(l=>l.id===selected);if(!l||l.locked){tell('请选择一个未锁定图层');return}checkpoint();l.mask={type:'rect',x:50,y:50,w:90,h:90,feather:Math.min(200,Math.min(l.w,l.h)*.05),invert:false};hydrate();setPanel('layers');tell('已添加羽化蒙版，可在图层蒙版中调节')};}

function groupSnapshot(l){return groupMode&&l.groupId?state.layers.filter(x=>x.groupId===l.groupId).map(x=>JSON.parse(JSON.stringify(x))):null}
function canMoveGroup(l){if(groupMode&&l.groupId&&state.layers.some(x=>x.groupId===l.groupId&&x.locked)){tell('组内包含锁定图层，请解锁或关闭整组变换');return false}return true}
function renderEditingTools(){let host=$('editingTools');if(!host){host=document.createElement('section');host.id='editingTools';$('layerProps').before(host)}const l=state.layers.find(x=>x.id===selected);if(!l){host.innerHTML='';return}host.innerHTML=`<details open><summary>快速编辑 / QUICK EDIT</summary>${l.type==='image'?`${l.filmstrip?"":'<div class="labButtons"><button id="twoImage">双图风格迁移</button><button id="liquify">液化变形</button></div>'}<button id="cropToggle">${cropMode?'✓ 完成框内构图':'▧ 调整框内照片'}</button><label>照片缩放 <input id="cropZoom" type="range" min="1" max="5" step="0.01" value="${l.crop?.zoom||1}"></label><button id="cropReset">重置构图</button>`:''}<label><input id="groupMode" type="checkbox" ${groupMode?'checked':''}> 画布整组移动 / 缩放 / 旋转</label>${l.groupId?'<button id="ungroup">解散当前组</button>':''}<details><summary>多层对齐、分布与分组</summary><div class="group-list">${state.layers.map(x=>`<label><input type="checkbox" data-group-layer="${x.id}" ${x.id===selected?'checked':''}> ${esc(x.name)}</label>`).join('')}</div><div class="batchArrange"></div><button id="makeGroup">组合勾选图层</button></details></details>`;
 if(l.type==='text')factoryButton(host,l);
 if(NET[l.decal]){
  const form=document.createElement('div');form.className='badgeProps';
  const caption=NET[l.decal][3];
  form.innerHTML=(caption?'<label>贴纸文字<input type="text" maxlength="60" id="webCaption"></label>':'')+'<label><input type="checkbox" id="webAnimate"> 播放贴纸动画</label>';
  host.prepend(form);
  const save=delta=>{if(l.locked)return;checkpoint('考古贴纸');Object.assign(l,delta);change()};
  if(caption){const field=$('webCaption');field.value=l.badge||caption;field.onchange=()=>{field.value=field.value.trim()||caption;save({badge:field.value})}}
  const toggle=$('webAnimate');toggle.checked=!!l.animate;toggle.onchange=()=>save({animate:toggle.checked});
  form.querySelectorAll('input').forEach(input=>input.disabled=l.locked);
  if(['link88','blinkie'].includes(l.decal)){
   const [width,height]=l.decal==='link88'?[88,31]:[150,20];
   const btn=document.createElement('button');btn.id='saveBadge';
   btn.textContent='单独导出 '+width+' × '+height+' GIF';
   btn.onclick=async()=>{
    try{
     const c=newCanvas(width,height),ctx=c.getContext('2d',{willReadFrequently:true}),frames=[];
     ctx.translate(width/2,height/2);
     const count=l.animate?32:1;
     for(let i=0;i<count;i++){
      drawNet(ctx,{...l,w:width,h:height},i,count);
      frames.push(quantizeFrame(ctx.getImageData(0,0,width,height).data,width,false));
     }
     await download(new Blob([encodeGif({width,height,frames,delay:10})],{type:'image/gif'}),'Afterimage-'+l.decal+'-'+Date.now()+'.gif');
     tell('已导出独立徽章 · '+count+' 帧');
    }catch(e){tell('导出失败 · '+e.message)}
   };
   form.append(btn);
  }
 }
 for(const [id,mode] of [['twoImage','color'],['liquify','liquid']]){
  const button=$(id);if(!button)continue;
  button.disabled=l.locked;
  button.onclick=()=>{
   const raw=assets.get(l.src);if(!raw||exporting||l.locked)return tell('请先选中可编辑的照片');
   playing=false;
   try{
    openLab(raw,l,mode,(title,props)=>{
     if(!state.layers.includes(l)||l.locked||exporting)return;
     checkpoint(title);Object.assign(l,props);paletteReady=false;templateCache.clear();hydrate();tell(title+' · 已应用，可撤销');
    });
   }catch(err){tell(err.message)}
  };
 }
 if($('cropToggle')){$('cropToggle').onclick=()=>{if(l.locked)return tell('请先解锁照片');cropMode=!cropMode;panMode=false;playing=false;time=0;dirty=true;renderEditingTools();tell(cropMode?'拖动框内照片；使用缩放滑杆调整，完成后再次点击按钮':'框内构图已完成')};let begun=false;$('cropZoom').oninput=()=>{if(l.locked)return;if(!begun){checkpoint();begun=true}l.fit='cover';l.crop={x:l.crop?.x??50,y:l.crop?.y??50,zoom:Number($('cropZoom').value)};dirty=true};$('cropZoom').onchange=()=>{begun=false;change()};$('cropReset').onclick=()=>{if(l.locked)return;checkpoint();l.crop={x:50,y:50,zoom:1};hydrate()}}
 for(const [name,axis,action] of [['靠左','x','start'],['水平居中','x','center'],['靠右','x','end'],['靠上','y','start'],['垂直居中','y','center'],['靠下','y','end'],['水平等距','x','gap'],['垂直等距','y','gap']]){
  const btn=document.createElement('button');btn.textContent=name;
  host.querySelector('.batchArrange').append(btn);
  btn.onclick=()=>{
   const ids=new Set([...host.querySelectorAll('[data-group-layer]:checked')].map(el=>el.dataset.groupLayer));
   const list=state.layers.filter(v=>ids.has(v.id));
   const min=action==='gap'?3:2;
   if(list.length<min)return tell('请至少勾选 '+min+' 个图层');
   if(list.some(v=>v.locked||v.type==='adjustment'||v.quad))return tell('请取消勾选锁定层、调整层或透视层');
   const moves=arrange(list,axis,action);
   if(moves.some(({layer,delta})=>[layer,...layer.keyframes||[]].some(k=>Math.abs(k[axis]+delta)>32768)))return tell('移动超出范围');
   checkpoint(name);
   for(const {layer,delta} of moves){layer[axis]+=delta;shiftKeyframes(layer,axis==='x'?delta:0,axis==='y'?delta:0)}
   playing=false;time=0;hydrate();
   const group=$('editingTools').querySelector('.group-list');group.parentElement.open=true;
   group.querySelectorAll('[data-group-layer]').forEach(el=>el.checked=ids.has(el.dataset.groupLayer));tell(name+' · '+list.length+' 个图层');
  };
 }
 $('groupMode').onchange=()=>{groupMode=$('groupMode').checked};if($('ungroup'))$('ungroup').onclick=()=>{checkpoint();const id=l.groupId;state.layers.filter(x=>x.groupId===id).forEach(x=>delete x.groupId);hydrate()};$('makeGroup').onclick=()=>{const ids=[...host.querySelectorAll('[data-group-layer]:checked')].map(x=>x.dataset.groupLayer);if(ids.length<2)return tell('至少勾选两个图层');checkpoint();const id=crypto.randomUUID();state.layers.filter(x=>ids.includes(x.id)).forEach(x=>x.groupId=id);hydrate();tell('已组合，拖动组内任意元素可整体变换')};
}
const viewBar=document.createElement('div');viewBar.className='view-tools';viewBar.innerHTML='<button id="viewFit">适应</button><button id="view100">100%</button><select id="viewZoom" aria-label="画布缩放"><option value="0">适应画布</option><option value="0.25">25%</option><option value="0.5">50%</option><option value="1">100%</option><option value="2">200%</option></select><button id="panToggle" aria-pressed="false">✥ 平移画布</button>';$('dropArea').append(viewBar);
function syncZoomMenu(){const sel=$('viewZoom');let live=sel.querySelector('option[data-live]');if(!live){live=document.createElement('option');live.dataset.live='1';sel.append(live)}live.hidden=!viewZoom||[.25,.5,1,2].includes(viewZoom);live.value=String(viewZoom);live.textContent=Math.round(viewZoom*100)+'%';sel.value=String(viewZoom)}
function setView(z){viewZoom=z;panX=panY=0;syncZoomMenu();dirty=true}
$('viewFit').onclick=()=>setView(0);$('view100').onclick=()=>setView(1);$('viewZoom').onchange=()=>setView(Number($('viewZoom').value));
cv.addEventListener('wheel',ev=>{if(exporting)return;ev.preventDefault();const wrap=$('canvasWrap'),r=wrap.getBoundingClientRect(),area=$('dropArea'),fit=Math.max(.001,Math.min((area.clientWidth-36)/state.width,(area.clientHeight-(area.clientHeight<180?42:area.clientHeight<280?80:106))/state.height)),old=viewZoom||fit,next=Math.max(fit*.5,Math.min(4,old*Math.exp(-ev.deltaY*0.0012)));if(Math.abs(next-old)<1e-4)return;const k=next/old,dx=ev.clientX-(r.left+r.width/2),dy=ev.clientY-(r.top+r.height/2);panX+=dx*(1-k);panY+=dy*(1-k);viewZoom=next;syncZoomMenu();dirty=true},{passive:false});$('panToggle').onclick=()=>setEditorTool(panMode?'select':'pan');
cv.ondblclick=()=>{const l=state.layers.find(x=>x.id===selected);if(!l)return;if(l.type==='image'&&!l.locked){cropMode=true;panMode=false;setPanel('layers');renderProps();tell('已进入框内构图，拖动照片或调整照片缩放')}else startInlineEdit(l)};


const TEMPLATE_TITLES={crimson:'绯红画报',panorama:'沿途通信',bass:'低频节',flute:'折射展',photocopy:'地下印社',nightstory:'深夜动态',scrapbook:'昨日纸片',lookbook:'慢速穿行',homepage:'我的赛博小窝',offline:'离线留言',warez:'装机宝典',sodaPop:'奶油贴纸机',knockout:'影像切片',afterdark:'午夜电台',easy:'妙笔生花',rally:'街头大赛',vesper:'夜刊',parade:'文字游行',mixdisc:'随身听 2002',neonflyer:'千禧派对',linkloss:'等你上线',diary:'夹页来信',nightbus:'夜行车票',sender:'发送失败',bloom:'花火图谱',eva:'终幕 / 大字宣言',post:'一条影像动态',memory:'Best memories 2008',phone:'未发送的短信',game:'存档点 1998',millennium:'千禧街角',album:'独立专辑 / SIDE A',collage:'剪贴日记'};
function templateFieldLabel(l,index){const name=(l.name||'').trim(),content=(l.content||'').trim();if(l.type==='image')return l.mask&&l.mask.type==='ellipse'?'头像照片':'照片';if(/^@/.test(name)||/^@/.test(content)||/账号|username|handle/i.test(name))return '账号 / @';if(/name|姓名|名字/i.test(name))return '姓名';if(/follow|关注/i.test(name))return '按钮文字';if(/时间|日期|date|year|\d{1,2}:\d{2}/i.test(name))return '时间 / 日期';if(/title|标题|宣言|post/i.test(name))return '标题';if(content.length>=14)return '正文';return '文字 '+(index+1)}
function renderTemplateFields(){const host=$('editingTools');if(!host||!state.layers.some(l=>l.type==='text'))return;const title=TEMPLATE_TITLES[state.template],texts=state.layers.filter(l=>l.type==='text'),images=state.layers.filter(l=>l.type==='image'),section=document.createElement('details');section.className='template-fields';section.open=false;section.innerHTML=`<summary>作品内容 / 快速填入</summary>${title?`<p class="template-current">当前模板：${esc(title)} <button type="button" data-clear-template>不再按模板显示</button></p><p>按模板字段填入，版式保持不变。</p>`:'<p>直接修改文字或替换照片；复杂排版仍可在图层中微调。</p>'}`+texts.map((l,i)=>`<label>${templateFieldLabel(l,i)}<textarea data-quick-text="${l.id}" ${l.locked?'disabled':''}>${esc(l.content)}</textarea></label>`).join('')+images.map(l=>`<div class="quick-image"><button data-quick-image="${l.id}" ${l.locked?'disabled':''}>替换：${templateFieldLabel(l,0)}</button><button data-quick-visible="${l.id}" ${l.locked?'disabled':''}>${l.hidden?'显示':'隐藏'}</button></div>`).join('');host.append(section);const clear=section.querySelector('[data-clear-template]');if(clear)clear.onclick=()=>{state.template=undefined;renderProps()};section.querySelectorAll('[data-quick-text]').forEach(input=>{let begun=false;input.oninput=()=>{const l=state.layers.find(x=>x.id===input.dataset.quickText);if(!begun){checkpoint();begun=true}l.content=input.value;fitTextHeight(l);dirty=true};input.onchange=()=>{begun=false;change()}});section.querySelectorAll('[data-quick-image]').forEach(b=>b.onclick=()=>{selected=b.dataset.quickImage;importMode='replace';$('imageFile').click()});section.querySelectorAll('[data-quick-visible]').forEach(b=>b.onclick=()=>{const l=state.layers.find(x=>x.id===b.dataset.quickVisible);checkpoint();l.hidden=!l.hidden;hydrate()});}

// Object studio is loaded only on demand; original image layers remain editable.

// V11 workspace tools and bounded automation API.
let editorTool='select',toolGesture=null;
function setEditorTool(name){
 if(name!=='brushMask')maskFocus=null;
 else if(!maskFocus){
  if(!editable(currentLayer()))return tell('先选择可见、未锁定的图层');
  maskFocus={kind:'layer',id:selected};
 }
 if(name==='brushMask')requestAnimationFrame(()=>document.querySelector('[data-editor-tool=brushMask].active,button[data-editor-tool=brushMask]')?.scrollIntoView({block:'nearest',inline:'nearest'}));$('eyedropper').setAttribute('aria-pressed','false');editorTool=name;panMode=name==='pan';$('panToggle').setAttribute('aria-pressed',panMode);cropMode=false;picking=false;document.body.dataset.editorTool=name;refreshMaskBar?.();dirty=true;cv.style.cursor={select:'default',move:'move',scale:'nwse-resize',rotate:'crosshair',pan:'grab',zoom:'zoom-in',brushMask:'crosshair',heal:'crosshair'}[name];document.querySelectorAll('[data-editor-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.editorTool===name));}
const editRail=document.createElement('div');editRail.className='edit-rail';editRail.setAttribute('aria-label','图像操作工具');editRail.innerHTML=[['select','↖','选择 V'],['move','✥','移动 M'],['scale','⤢','缩放 S'],['rotate','⟳','旋转 R'],['pan','✋','平移 H'],['zoom','⌕','视图 Z']].map(([k,i,n])=>`<button data-editor-tool="${k}" title="${n}" aria-label="${n}"><b>${i}</b><small>${n}</small></button>`).join('');document.querySelector('.tool-rail').prepend(editRail);editRail.querySelectorAll('button').forEach(b=>b.onclick=()=>setEditorTool(b.dataset.editorTool));setEditorTool('select');
const originalDown=cv.onpointerdown,originalMove=cv.onpointermove,originalUp=cv.onpointerup;
cv.onpointerdown=ev=>{if(exporting)return;if(editorTool==='zoom'){viewZoom=Math.max(.1,Math.min(4,(viewZoom||cv.clientWidth/state.width)*(ev.shiftKey?.8:1.25)));syncZoomMenu();dirty=true;return;}if(['rotate','scale'].includes(editorTool)){const l=state.layers.find(l=>l.id===selected);if(!l||l.locked||!canMoveGroup(l))return;playing=false;checkpoint();const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)*state.width/r.width,y=(ev.clientY-r.top)*state.height/r.height;toolGesture={l,before:groupSnapshot(l),x,y,angle:Math.atan2(y-l.y,x-l.x),distance:Math.max(1,Math.hypot(x-l.x,y-l.y)),w:l.w,h:l.h,rotation:l.rotation,font:l.fontSize};cv.setPointerCapture(ev.pointerId);return;}originalDown(ev);if(editorTool==='select'&&!panMode&&!cropMode)drag=null;};
cv.onpointermove=ev=>{if(!toolGesture)return originalMove(ev);const d=toolGesture,r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)*state.width/r.width,y=(ev.clientY-r.top)*state.height/r.height;if(editorTool==='rotate'){let v=d.rotation+(Math.atan2(y-d.l.y,x-d.l.x)-d.angle)*180/Math.PI;if(ev.shiftKey)v=Math.round(v/15)*15;const next=((v+540)%360)-180,delta=((next-d.l.rotation+540)%360)-180;d.l.rotation=next;if(d.l.keyframes)for(const k of d.l.keyframes)k.rotation=((k.rotation+delta+540)%360)-180;}else{const factor=Math.max(.05,Math.min(5,Math.hypot(x-d.l.x,y-d.l.y)/d.distance));d.l.w=Math.max(1,Math.min(32768,d.w*factor));d.l.h=Math.max(1,Math.min(32768,d.h*factor));if(d.font)d.l.fontSize=Math.max(8,Math.min(600,d.font*factor));}if(d.before)transformMembers(state.layers,d.before,d.l.id);dirty=true;updateSelection();};cv.onpointerup=ev=>{if(toolGesture){toolGesture=null;renderProps();change();return;}originalUp(ev)};cv.onpointercancel=()=>{toolGesture=null;drag=null;change()};
const motionButton=document.createElement('button');motionButton.textContent='◷ 动态';motionButton.title='动态与剪辑工作区';document.querySelector('.tool-rail').append(motionButton);const motionPane=document.createElement('section');motionPane.id='motionWorkspace';motionPane.hidden=true;document.querySelector('.library').append(motionPane);
let autoTimeline=false;
$('timelineToggle').addEventListener('click',()=>{autoTimeline=false});
function motionWorkspace(){document.body.dataset.workspace='motion';$('libraryContent').hidden=true;motionPane.hidden=false;if(matchMedia('(min-width:861px)').matches&&$('timelinePanel').hidden){$('timelineToggle').click();autoTimeline=true}renderMotionWorkspace();}
motionButton.onclick=motionWorkspace;document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{if(autoTimeline&&!$('timelinePanel').hidden)$('timelineToggle').click();document.body.dataset.workspace='edit';$('libraryContent').hidden=false;motionPane.hidden=true;}));
function addMotionRecipe(name){const l=state.layers.find(l=>l.id===selected);if(!l||l.locked)return tell('请选择未锁定图层');checkpoint();const r=clipRange(l,state.duration),span=r.end-r.start,at=(u,x,y,scale,opacity,rotation)=>({t:r.start+span*u,x:Math.max(-32768,Math.min(32768,l.x+x)),y:Math.max(-32768,Math.min(32768,l.y+y)),scale,opacity:opacity*l.opacity/100,rotation:((l.rotation+rotation+540)%360)-180,ease:'smooth'});const W=state.width,H=state.height;const recipes={float:[at(0,0,0,100,100,0),at(.3,0,-H*.04,103,100,-2),at(.65,W*.02,H*.02,99,100,1),at(1,0,0,100,100,0)],reveal:[at(0,-W*.15,H*.03,94,0,-5),at(.2,0,0,102,100,1),at(.35,0,0,100,100,0),at(.85,0,0,100,100,0),at(1,W*.1,0,98,0,2)],orbit:[at(0,0,0,100,100,0),at(.25,W*.05,-H*.05,108,100,4),at(.5,0,-H*.1,112,100,0),at(.75,-W*.05,-H*.05,108,100,-4),at(1,0,0,100,100,0)],zoom:[at(0,0,0,100,100,0),at(.5,-W*.025,-H*.02,115,100,1),at(1,0,0,100,100,0)]};l.keyframes=recipes[name];l.motion=undefined;time=r.start;hydrate();renderMotionWorkspace();tell('已应用多段动画，可编辑每个关键帧');}
function renderMotionWorkspace(){const l=state.layers.find(l=>l.id===selected);motionPane.innerHTML=`<h2>动态工作区</h2><p>选择图层后编排运动、粒子与材质动态。</p><div class="motion-presets">${[['float','呼吸漂浮'],['reveal','入场与离场'],['orbit','环绕推进'],['zoom','镜头推拉']].map(([k,n])=>`<button data-motion-recipe="${k}">${n}</button>`).join('')}</div><h3>动态图像处理</h3>${[...Object.entries({...RASTER,...PRESS}).filter(([k])=>k!=='remap').map(([k,v])=>[k,v.name]),...Object.entries(KINETIC).map(([k,v])=>[k,v.name]),['caustics','水光映射'],['glasslens','游动折射镜'],['lightcurtain','窗光流帘'],['highlightstreak','高光呼吸光轨'],['filmweave','放映机微动'],['particleflow','粒子流场'],['liquidfield','液态流场'],['tileorbit','分片重组'],['embers','余烬与萤火'],['confetti','纸屑礼花'],['rainfall','雨幕玻璃'],['bokehdrift','景深光斑']].map(([k,n])=>`<button data-motion-fx="${k}">＋ ${n}</button>`).join('')}<h3>${esc(l?.name||'未选择图层')}</h3><button id="motionAddKey">＋ 记录当前时刻</button><button id="motionPreview">播放 / 暂停</button><div class="motion-keys">${(l?.keyframes||[]).map((k,i)=>`<div><button data-seek-key="${i}">◆ ${k.t.toFixed(2)}s</button><label>时间<input type="number" data-key-time="${i}" min="0" max="${state.duration}" step=".01" value="${k.t}"></label>${[['x','X',-32768,32768],['y','Y',-32768,32768],['scale','缩放 %',10,3000],['rotation','旋转',-360,360],['opacity','不透明度',0,100]].map(([field,label,min,max])=>`<label>${label}<input type="number" data-key-value="${i}:${field}" min="${min}" max="${max}" step=".1" value="${k[field]}"></label>`).join('')}<label>缓动<select data-key-ease="${i}">${['smooth','linear','hold','easeIn','easeOut','sine'].map(e=>`<option ${e===k.ease?'selected':''}>${e}</option>`).join('')}</select></label><button data-delete-key="${i}">删除</button></div>`).join('')}</div><p>轨道支持拖动入点 / 出点。关键帧数值和缓动在此编辑；动态效果参数在右侧效果面板调整。</p>`;
 motionProofs(motionPane,cv,()=>playing);
 motionPane.querySelectorAll('[data-motion-recipe]').forEach(b=>b.onclick=()=>addMotionRecipe(b.dataset.motionRecipe));motionPane.querySelectorAll('[data-motion-fx]').forEach(b=>b.onclick=()=>{if(!l||l.locked)return tell('请选择未锁定图层');if(state.effects.length>=40)return tell('效果已达上限');checkpoint();state.effects.push({...makeEffect(b.dataset.motionFx),target:l.id});renderStack();change();});motionPane.querySelector('#motionPreview').onclick=()=>{playing=!playing;playStart=0};motionPane.querySelector('#motionAddKey').onclick=()=>{if(!l||l.locked)return;if((l.keyframes||[]).length>=60)return;checkpoint();l.keyframes||=[];const pose=layerPose(l,time,state.duration),k={t:time,x:pose.x,y:pose.y,rotation:pose.rotation,opacity:pose.opacity,scale:pose.w/l.w*100,ease:'smooth'};const i=l.keyframes.findIndex(k=>Math.abs(k.t-time)<.01);if(i>=0)l.keyframes[i]=k;else l.keyframes.push(k);hydrate();renderMotionWorkspace()};motionPane.querySelectorAll('[data-seek-key]').forEach(b=>b.onclick=()=>{playing=false;time=l.keyframes[+b.dataset.seekKey].t;dirty=true});motionPane.querySelectorAll('[data-key-time]').forEach(el=>el.onchange=()=>{if(l.locked)return;checkpoint();l.keyframes[+el.dataset.keyTime].t=Math.max(0,Math.min(state.duration,Number(el.value)||0));hydrate();renderMotionWorkspace()});motionPane.querySelectorAll('[data-key-value]').forEach(el=>el.onchange=()=>{if(l.locked)return;const [i,k]=el.dataset.keyValue.split(':');checkpoint();l.keyframes[+i][k]=Math.max(Number(el.min),Math.min(Number(el.max),Number(el.value)||0));change();});motionPane.querySelectorAll('[data-key-ease]').forEach(el=>el.onchange=()=>{if(l.locked)return;checkpoint();l.keyframes[+el.dataset.keyEase].ease=el.value;change()});motionPane.querySelectorAll('[data-delete-key]').forEach(b=>b.onclick=()=>{if(l.locked)return;checkpoint();l.keyframes.splice(+b.dataset.deleteKey,1);hydrate();renderMotionWorkspace()});}
let lastMotionSignature='';setInterval(()=>{if(motionPane.hidden||motionPane.contains(document.activeElement))return;const l=state.layers.find(l=>l.id===selected),signature=JSON.stringify([selected,state.duration,l?.keyframes,l?.locked,l?.name]);if(lastMotionSignature!==signature){lastMotionSignature=signature;renderMotionWorkspace()}},300);

const settingsButton=document.createElement('button');settingsButton.textContent='设置 ⚙';document.querySelector('.header-actions').prepend(settingsButton);let preferences={theme:'neutral',api:false};try{Object.assign(preferences,JSON.parse(localStorage.getItem('afterimage-settings')||'{}'))}catch{}
function applyPreferences(){document.body.dataset.uiTheme=preferences.theme;applyAppearance(preferences);}applyPreferences();
settingsButton.onclick=()=>organizeSettings({
 preferences,settings,renderSettings,resetLayout:()=>panelLayout.reset(),
 save(values){
  Object.assign(preferences,values);
  localStorage.setItem('afterimage-settings',JSON.stringify(preferences));
  applyPreferences();thumbCache.clear();renderLibrary();dirty=true;
 }
});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==='s'){e.preventDefault();saveProject();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;const map={v:'select',m:'move',s:'scale',r:'rotate',h:'pan',z:'zoom'};if(map[k]){e.preventDefault();setEditorTool(map[k])}});
window.afterimage={version:'18.0.0',capabilities:()=>['getProject','applyCommands','importFile','exportPNG','history','projects','refreshPreview'],getProject:()=>structuredClone(portableProject()),async importFile(file){if(!preferences.api)throw new Error('请在设置启用自动化接口');if(!(file instanceof Blob)||file.size>20000000)throw new Error('文件无效或过大');const src=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});return this.applyCommands([{op:'addImage',src}])},async applyCommands(commands){if(!preferences.api)throw new Error('请在设置启用自动化接口');if(exporting)throw new Error('正在导出');if(!Array.isArray(commands)||commands.length>100)throw new Error('命令数量无效');const baseline=JSON.stringify(state),doc=structuredClone(portableProject());for(const cmd of commands){if(cmd.op==='addImage'){if(typeof cmd.src!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(cmd.src)||cmd.src.length>20000000)throw new Error('只接受内嵌图片');await imageLoad(cmd.src);const im=assets.get(cmd.src),sc=Math.min(doc.width/im.width,doc.height/im.height);doc.layers.push(baseLayer('image',{src:cmd.src,x:doc.width/2,y:doc.height/2,w:im.width*sc,h:im.height*sc,name:String(cmd.name||'接口导入图片').slice(0,100)}));}else if(cmd.op==='setLayer'){const l=doc.layers.find(l=>l.id===cmd.id);if(!l||l.locked)throw new Error('图层不可编辑');for(const k of ['x','y','w','h','rotation','opacity','content','color','fontSize','font','fontFamily','italic','weight','align','lineHeight','mask','keyframes','timing','motion','heals','paint','brushMask','selection','quad','blend','player'])if(cmd.values&&k in cmd.values)l[k]=structuredClone(cmd.values[k]);}else if(cmd.op==='addAdjustment'){if(!EFFECTS[cmd.type])throw new Error('未知调整效果');const l=baseLayer('adjustment',{name:EFFECTS[cmd.type].name+' · 调整',x:doc.width/2,y:doc.height/2,w:doc.width,h:doc.height,color:'#ffffff'}),effect=neutralAdjustment(makeEffect(cmd.type));effect.target=l.id;if(cmd.params)effect.params={...effect.params,...cmd.params};const index=doc.layers.findIndex(x=>x.id===(cmd.above||selected));doc.layers.splice(index<0?doc.layers.length:index+1,0,l);doc.effects.push(effect);}else if(cmd.op==='addText'){doc.layers.push(baseLayer('text',{name:String(cmd.name||'接口文字').slice(0,100),content:String(cmd.text||'').slice(0,8000),x:doc.width/2,y:doc.height/2,w:doc.width*.7,h:180,fontSize:72,color:'#ffffff',weight:700,font:'sans-serif',layout:'normal',animate:false,stroke:0}));}else if(cmd.op==='removeLayer'){const l=doc.layers.find(l=>l.id===cmd.id);if(!l||l.locked)throw new Error('图层不可编辑');doc.layers=doc.layers.filter(l=>l.id!==cmd.id);doc.effects=doc.effects.filter(e=>e.target!==cmd.id);}else if(cmd.op==='setCanvas'){if(cmd.values?.duration!==undefined&&cmd.values.duration!==doc.duration)delete doc.workArea;for(const k of ['width','height','duration','background','transparent'])if(cmd.values&&k in cmd.values)doc[k]=cmd.values[k];}else if(cmd.op==='setObject'){doc.objectStudio=cmd.config;}else if(cmd.op==='addEffect'){if(!EFFECTS[cmd.type])throw new Error('未知效果');doc.effects.push({...makeEffect(cmd.type),target:cmd.target||selected||'all',...(cmd.params?{params:{...makeEffect(cmd.type).params,...cmd.params}}:{})});}else throw new Error('未知命令：'+cmd.op);}validateProject(doc);if(JSON.stringify(state)!==baseline)throw new Error('编辑器已改变，请重试命令');checkpoint();delete doc.app;delete doc.history;delete doc.manualSave;state=doc;hydrate();return {ok:true,layers:state.layers.map(l=>({id:l.id,name:l.name}))}},exportPNG:async()=>{if(!preferences.api)throw new Error('接口未启用');const snapshot=structuredClone(state),at=time;await document.fonts.ready;const out=render(snapshot,assets,2400,at);return new Promise(r=>out.toBlob(r,'image/png'))}};
window.addEventListener('message',async e=>{if(!preferences.api||e.source!==window||e.origin!==location.origin||e.data?.type!=='afterimage:commands')return;try{const result=await window.afterimage.applyCommands(e.data.commands);window.postMessage({type:'afterimage:result',requestId:e.data.requestId,result},location.origin)}catch(err){window.postMessage({type:'afterimage:result',requestId:e.data.requestId,error:err.message},location.origin)}});

startLocalBridge(window.afterimage,()=>preferences.api);

// V13 independent projects and non-destructive branch history.
const projectBar=document.createElement('div');projectBar.id='projectTabs';projectBar.setAttribute('aria-label','工程标签');document.querySelector('main').before(projectBar);
const historyTab=document.createElement('button');historyTab.dataset.panel='history';historyTab.textContent='历史';historyTab.onclick=()=>{setPanel('history');renderHistoryTree()};document.querySelector('.inspector-tabs').append(historyTab);
const historyPanel=document.createElement('section');historyPanel.className='panel-section history-panel';historyPanel.dataset.section='history';historyPanel.innerHTML='<div class="panel-heading"><h2>历史与编辑节点</h2></div><div class="history-actions"><button id="historyUndo">撤销</button><button id="historyRedo">重做</button><input id="historyMarkName" maxlength="100" placeholder="关键节点名称"><button id="historyMark">＋ 保存编辑节点</button></div><p>回到旧节点后继续编辑，会保留原分支。点击任意节点恢复画面。</p><div id="historyTree" role="tree"></div>';document.querySelector('.palette-panel').before(historyPanel);
function blankDocument(){return JSON.stringify({version:1,title:'未命名工程 '+(projectSession?.entries.length+1||1),width:1200,height:1200,background:'#202428',transparent:false,duration:5,layers:[],effects:[],recipe:'原始画面'});}
function startProjectSession(label){activeHistory=new HistoryTree(packState(),label);const entry={id:crypto.randomUUID(),snapshot:packState(),history:activeHistory.toJSON(),view:{selected,time:0},saved:packState(),savedNode:activeHistory.cursor,manualSaved:false};projectSession.entries=[entry];projectSession.active=entry.id;renderProjectTabs();}
function renderProjectTabs(){if(!projectSession)return;const host=projectBar,scroll=host.scrollLeft;host.innerHTML='';for(const e of projectSession.entries){let title='工程';try{title=JSON.parse(e.snapshot).title}catch{}if(e.id===projectSession.active)title=state.title;const item=document.createElement('div');item.className='project-tab'+(e.id===projectSession.active?' active':'');const b=document.createElement('button');b.textContent=title+(e.pairDirty||e.saved!==(e.id===projectSession.active?packState():e.snapshot)?' •':'');b.title=title;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(e.id===projectSession.active));b.onclick=()=>projectSession.activate(e.id).catch(e=>tell(e.message));const close=document.createElement('button');close.className='close-project';close.textContent='×';close.title='关闭工程（保留在最近关闭）';close.setAttribute('aria-label','关闭 '+title);close.onclick=()=>projectSession.close(e.id).catch(e=>tell(e.message));item.append(b,close);host.append(item);}const add=document.createElement('button');add.id='newProject';add.textContent='＋ 新建';add.onclick=()=>openNewProjectDialog();host.append(add);const select=document.createElement('select');select.id='closedProjects';select.setAttribute('aria-label','重新打开关闭的工程');select.add(new Option('最近关闭…',''));for(const e of projectSession.closed){let title='工程';try{title=JSON.parse(e.snapshot).title}catch{}select.add(new Option(title,e.id));}select.onchange=()=>{if(select.value)projectSession.reopen(select.value).catch(e=>{select.value="";tell(e.message)});};host.append(select);if(document.querySelector('#autosaveStatus'))host.append($('autosaveStatus'));else{const status=document.createElement('span');status.id='autosaveStatus';status.textContent=lastAutosave?'已自动保存 '+new Date(lastAutosave).toLocaleTimeString():'本机自动保存';host.append(status);}host.scrollLeft=scroll;}
function openNewProjectDialog(){const d=document.createElement('dialog');d.className='new-project-dialog';d.innerHTML='<h2>新建工程</h2><label>名称<input id="newProjectName" maxlength="300" value="未命名工程"></label><label>宽度<input id="newProjectWidth" type="number" min="16" max="4096" value="1200"></label><label>高度<input id="newProjectHeight" type="number" min="16" max="4096" value="1200"></label><label>背景<input id="newProjectBackground" type="color" value="#202428"></label><label><input id="newProjectTransparent" type="checkbox">透明画布</label><button id="createProject">创建工程</button><button id="cancelNewProject">取消</button>';document.body.append(d);d.querySelector('#cancelNewProject').onclick=()=>d.close();d.querySelector('#createProject').onclick=async()=>{const doc=JSON.parse(blankDocument());doc.title=d.querySelector('#newProjectName').value.trim()||'未命名工程';doc.width=Math.round(Number(d.querySelector('#newProjectWidth').value));doc.height=Math.round(Number(d.querySelector('#newProjectHeight').value));doc.background=d.querySelector('#newProjectBackground').value;doc.transparent=d.querySelector('#newProjectTransparent').checked;try{validateProject({...doc,app:'afterimage-studio'});await projectSession.open(JSON.stringify(doc),'新建工程');d.close();}catch(e){tell(e.message)}};d.onclose=()=>d.remove();d.showModal();}
function renderHistoryTree(){if(!document.querySelector('#historyTree')||!activeHistory)return;const host=$('historyTree'),scroll=host.scrollTop;host.innerHTML='';const depth=new Map();for(const n of activeHistory.nodes){const level=n.parent?(depth.get(n.parent)||0)+1:0;depth.set(n.id,level);const row=document.createElement('div');row.className='history-node'+(n.id===activeHistory.cursor?' active':'');row.style.setProperty('--depth',Math.min(level,12));const button=document.createElement('button');button.dataset.history=n.id;button.setAttribute('role','treeitem');button.setAttribute('aria-level',level+1);button.setAttribute('aria-selected',String(n.id===activeHistory.cursor));button.textContent=(n.parent&&activeHistory.nodes.filter(x=>x.parent===n.parent).length>1?'⑂ ':'')+(n.mark?'★ ':'')+(n.mark||n.label);button.title=n.label+' / '+new Date(n.created).toLocaleTimeString();button.onclick=async()=>{if(exporting||projectSession.busy)return;try{const snapshot=activeHistory.jump(n.id,packState());await restoreHistorySnapshot(snapshot);tell('已回到 '+(n.mark||n.label));}catch(e){tell(e.message)}};row.append(button);host.append(row);}host.scrollTop=scroll;$('historyUndo').disabled=!activeHistory.canUndo;$('historyRedo').disabled=!activeHistory.canRedo;}
$('historyUndo').onclick=()=>undoAction();$('historyRedo').onclick=()=>undoAction(true);$('historyMark').onclick=()=>{activeHistory.finish(packState());activeHistory.current.filmView={target:scopeId(),selected,time};activeHistory.mark($('historyMarkName').value.trim()||'编辑节点 '+new Date().toLocaleTimeString());$('historyMarkName').value='';renderHistoryTree();persistDraft();tell('关键编辑节点已保存；保存工程会携带此节点和分支。')};
projectSession=new ProjectSession({beforeClose:confirmProjectClose,blank:blankDocument,capture:()=>{activeHistory.finish(packState());return {snapshot:packState(),history:activeHistory.toJSON(),view:{selected,time,viewZoom,panX,panY,target:scopeId()},saved:projectSession.entries.find(e=>e.id===projectSession.active)?.saved??packState()}},restore:async e=>{const doc=unpackState(e.snapshot);for(const l of doc.layers||[])if(l.type==='image'&&l.src==='demo-photo.jpg'){const im=await imageLoad(l.src),ca=newCanvas(im.width,im.height);ca.getContext('2d').drawImage(im,0,0);l.src=ca.toDataURL('image/png');}validateProject({...doc,app:'afterimage-studio'});delete doc.app;delete doc.history;delete doc.manualSave;await Promise.all(doc.layers.filter(l=>l.type==='image').map(l=>imageLoad(l.src)));restoringHistory=true;try{state=doc;paletteReady=false;activeHistory=HistoryTree.from(e.history);selected=e.view?.selected||doc.layers.at(-1)?.id;lastSelection=selected;$('effectScope').value=(e.view?.target??activeHistory.current.filmView?.target??doc.effects.at(-1)?.target)==='all'?'all':'layer';time=e.view?.time||0;viewZoom=e.view?.viewZoom||0;syncZoomMenu();panX=e.view?.panX||0;panY=e.view?.panY||0;savedState=e.saved===e.snapshot?JSON.stringify(state):null;playing=false;playStart=0;cropMode=false;drag=null;toolGesture=null;setEditorTool('select');$('recipeIntensity').disabled=true;hydrate();updateTab();}finally{restoringHistory=false;}},changed:()=>{syncPin?.();renderProjectTabs();updateHistory();persistDraft();dirty=true;}});
for(const type of ['click','input','change','pointerdown','keydown'])document.addEventListener(type,e=>{const el=e.target.closest?.('button,input,select,textarea');if(el)actionLabel=(el.title||el.getAttribute('aria-label')||el.closest('label')?.textContent||el.textContent||'编辑').trim().replace(/\s+/g,' ').slice(0,80);},{capture:true});
for(const type of ['click','input','change','pointerup','keyup'])document.addEventListener(type,()=>{queueMicrotask(()=>{if(restoringHistory)return;historyCapture();if(type==='change'||type==='pointerup'||type==='click')activeHistory.finish(packState());});},{capture:true});
window.afterimage.history=()=>structuredClone(activeHistory.toJSON());window.afterimage.projects=()=>({active:projectSession.active,open:projectSession.entries.map(e=>({id:e.id,title:e.id===projectSession.active?state.title:JSON.parse(e.snapshot).title})),closed:projectSession.closed.map(e=>({id:e.id,title:JSON.parse(e.snapshot).title}))});

const adjustmentTools=document.createElement('section');adjustmentTools.className='adjustment-tools';adjustmentTools.innerHTML='<strong>新建调整图层</strong><div>'+[['grain','胶片颗粒'],['balance','色彩平衡'],['curves','曲线'],['tone','对比度 / 调色'],['levels','色阶']].map(([key,name])=>'<button data-adjustment="'+key+'">◐ '+name+'</button>').join('')+'</div>';document.querySelector('[data-section=layers] .layer-heading').after(adjustmentTools);
function neutralAdjustment(e){if(e.type==='curves')Object.assign(e.params,{black:0,shadows:64,mid:128,highlights:192,white:255});if(e.type==='balance')for(const key of Object.keys(e.params))e.params[key]=0;return e;}
function addAdjustment(type){if(state.layers.length>=60||state.effects.length>=40)return tell('图层或效果数量达到上限');checkpoint('新建 '+EFFECTS[type].name+' 调整图层');const l=baseLayer('adjustment',{name:EFFECTS[type].name+' · 调整',w:state.width,h:state.height,color:'#ffffff'}),effect=neutralAdjustment(makeEffect(type));effect.target=l.id;effect.open=true;const index=state.layers.findIndex(x=>x.id===selected);state.layers.splice(index<0?state.layers.length:index+1,0,l);state.effects.push(effect);selected=l.id;hydrate();setPanel('effects');tell('已添加独立调整图层，可在图层中修改顺序、蒙版与强度。');}
adjustmentTools.querySelectorAll('button').forEach(b=>b.onclick=()=>addAdjustment(b.dataset.adjustment));
const adjustmentShortcut=document.createElement('button');adjustmentShortcut.id='newAdjustment';adjustmentShortcut.textContent='◐ 调整图层';adjustmentShortcut.onclick=()=>{setPanel('layers');};$('newText').before(adjustmentShortcut);
const healButton=document.createElement('button');healButton.dataset.editorTool='heal';healButton.title='污点修复 J · Alt 点击取样';healButton.innerHTML='<b>◌</b><small>修复 J</small>';healButton.onclick=()=>setEditorTool('heal');editRail.append(healButton);
const repairPanel=document.createElement('div');repairPanel.id='repairToolbar';repairPanel.hidden=true;repairPanel.innerHTML='<strong>污点修复</strong><label>直径<input id="repairSize" type="range" min="4" max="240" value="40"><output id="repairSizeValue">40</output></label><label>模式<select id="repairMode"><option value="heal">融合修复</option><option value="clone">仿制取样</option></select></label><label>强度<input id="repairStrength" type="range" min="10" max="100" value="100"></label><button id="repairAuto" aria-pressed="true">自动取样</button><button id="repairClear">清除当前层修复</button><span id="repairHint">点击或涂抹污点；Alt 点击指定取样源。原图保留。</span>';document.querySelector('.workspace-toolbar').after(repairPanel);
let repairSource=null,repairGesture=null;
$('repairSize').oninput=()=>{$('repairSizeValue').textContent=$('repairSize').value;};$('repairAuto').onclick=()=>{repairSource=null;$('repairAuto').setAttribute('aria-pressed','true');$('repairHint').textContent='自动选择邻域样本，点击或涂抹污点。';};$('repairClear').onclick=()=>{const l=state.layers.find(l=>l.id===selected);if(!l||l.type!=='image'||l.locked)return;checkpoint('清除污点修复');delete l.heals;change();};
function repairPoint(ev){const l=state.layers.find(l=>l.id===selected);if(!l||l.type!=='image'||l.locked||l.filmstrip)return null;const im=assets.get(l.src);if(!im)return null;const r=cv.getBoundingClientRect(),pt={x:(ev.clientX-r.left)*state.width/r.width,y:(ev.clientY-r.top)*state.height/r.height},pose=layerPose(l,time,state.duration),mapped=imagePoint(pose,im,pt);return mapped?{l,im,...mapped}:null;}
function applyRepair(ev){const p=repairPoint(ev);if(!p||p.l.heals?.length>=500)return;if(repairGesture?.last&&Math.hypot((p.x-repairGesture.last.x)*p.im.width,(p.y-repairGesture.last.y)*p.im.height)<Number($('repairSize').value)*p.pixelsPerDocument*.22)return;const r=Number($('repairSize').value)/2*p.pixelsPerDocument/Math.max(p.im.width,p.im.height),sample=repairSource&&repairSource.layer===p.l.id?repairSource:null;const sx=sample?Math.max(0,Math.min(1,sample.x+p.x-repairGesture.origin.x)):0,sy=sample?Math.max(0,Math.min(1,sample.y+p.y-repairGesture.origin.y)):0;p.l.heals??=[];p.l.heals.push({x:p.x,y:p.y,r:Math.max(.00001,Math.min(.5,r)),auto:!sample,sx,sy,mode:$('repairMode').value,strength:Number($('repairStrength').value)/100});repairGesture.last=p;dirty=true;}
const beforeHealDown=cv.onpointerdown,beforeHealMove=cv.onpointermove,beforeHealUp=cv.onpointerup;
cv.onpointerdown=ev=>{if(editorTool!=='heal')return beforeHealDown(ev);ev.preventDefault();const p=repairPoint(ev);if(!p)return tell('请先选择一个未锁定的图片图层。');if(ev.altKey){repairSource={layer:p.l.id,x:p.x,y:p.y};$('repairAuto').setAttribute('aria-pressed','false');$('repairHint').textContent='已指定样本；涂抹时取样位置跟随笔触移动。';return;}if(p.l.heals?.length>=500)return tell('当前层已有500个修复点，请保存工程或换层继续。');playing=false;checkpoint('污点修复笔触');repairGesture={origin:p,last:null};cv.setPointerCapture(ev.pointerId);beginInteractive();applyRepair(ev);};
cv.onpointermove=ev=>{if(editorTool==='heal'){if(repairGesture)applyRepair(ev);return;}return beforeHealMove(ev);};cv.onpointerup=ev=>{if(repairGesture){repairGesture=null;endInteractive();change();return;}return beforeHealUp(ev);};cv.addEventListener('pointercancel',()=>{if(repairGesture){repairGesture=null;endInteractive();change();}});
const repairObserver=new MutationObserver(()=>{repairPanel.hidden=editorTool!=='heal';if(editorTool==='heal'){cv.style.cursor='crosshair';updateSelection();}});repairObserver.observe(document.body,{attributes:true,attributeFilter:['data-editor-tool']});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='j'){e.preventDefault();setEditorTool('heal');}if(editorTool==='heal'&&['[',']'].includes(e.key)){$('repairSize').value=Math.max(4,Math.min(240,Number($('repairSize').value)+(e.key==='['?-4:4)));$('repairSize').oninput();}});

const panelLayout=installPanelResizers(()=>{dirty=true;});

window.afterimage.refreshPreview=()=>{draw();return {width:cv.width,height:cv.height}};

const repairCursor=document.createElement('div');repairCursor.id='repairCursor';repairCursor.hidden=true;document.body.append(repairCursor);let repairPointer=null;
function updateRepairOverlays(){if(!repairCursor)return;const p=repairPointer,visible=editorTool==='heal'&&p&&repairPoint(p);repairCursor.hidden=!visible;if(!visible)return;const size=Number($('repairSize').value)*cv.clientWidth/state.width;repairCursor.style.width=repairCursor.style.height=Math.max(4,size)+'px';repairCursor.style.transform='translate('+(p.clientX-size/2)+'px,'+(p.clientY-size/2)+'px)';}
cv.addEventListener('pointermove',e=>{repairPointer={clientX:e.clientX,clientY:e.clientY};updateRepairOverlays();});cv.addEventListener('pointerleave',()=>{repairPointer=null;repairCursor.hidden=true});

if(!$('autosaveStatus')){const autosaveLabel=document.createElement('span');autosaveLabel.id='autosaveStatus';autosaveLabel.textContent='本机自动保存';projectBar.append(autosaveLabel);}
async function confirmProjectClose(entry){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='close-project-dialog';let title='当前工程';try{title=JSON.parse(entry.snapshot).title}catch{}d.innerHTML='<h2>关闭工程前保存？</h2><p class="closing-project-name"></p><p>有尚未手动保存的修改。自动恢复进度会保留在本机，关闭后也可从最近关闭重新打开。</p><div><button data-close="save">保存并关闭</button><button data-close="skip">不保存并关闭</button><button data-close="cancel">取消</button></div>';d.querySelector('.closing-project-name').textContent=title;document.body.append(d);let resolved=false;const finish=value=>{if(resolved)return;resolved=true;d.close();d.remove();resolve(value);};d.querySelector('[data-close=cancel]').onclick=()=>finish(false);d.querySelector('[data-close=skip]').onclick=async()=>{await flushAutosave();finish(true)};d.querySelector('[data-close=save]').onclick=async()=>{const previous=projectSession.active;if(previous!==entry.id)await projectSession.activate(entry.id);const ok=await saveProject();if(previous!==entry.id&&projectSession.entries.some(e=>e.id===previous))await projectSession.activate(previous);finish(ok)};d.addEventListener('cancel',e=>{e.preventDefault();finish(false)});d.showModal();});}
const revertManualButton=document.createElement('button');revertManualButton.id='restoreManualSave';revertManualButton.textContent='↶ 回到手动保存';revertManualButton.title='保留当前分支，恢复上次手动保存的画面';$('historyMark').after(revertManualButton);revertManualButton.onclick=async()=>{const e=projectSession.entries.find(e=>e.id===projectSession.active);if(!e?.saved)return tell('没有可恢复的保存基线');historyCapture();const node=activeHistory.nodes.find(n=>n.id===e.savedNode&&n.snapshot===e.saved);if(node)activeHistory.jump(node.id,packState());else{activeHistory.begin(packState(),'回到保存基线');activeHistory.capture(e.saved);activeHistory.finish();}await restoreHistorySnapshot(e.saved);tell(e.manualSaved?'已回到上次手动保存；后续修改仍保留在历史分支':'已回到新建/打开时状态；后续修改仍保留在历史分支');};
for(const type of ['change','pointerup'])document.addEventListener(type,()=>queueMicrotask(()=>{if(!restoringHistory)flushAutosave()}));document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAutosave()});addEventListener('pagehide',()=>flushAutosave());window.afterimage.flushAutosave=flushAutosave;

// V14 direct manipulation: tools act on the selected, unlocked image.
const paintOptions={size:48,hardness:.7,opacity:1,color:'#d5a775',block:.025};
for(const [name,icon,label]of [['perspective','⬡','透视 P'],['paint','╱','画笔 B'],['erase','▱','橡皮 E'],['mosaic','▦','马赛克'],['gradient','◩','渐变 G'],['brushMask','◐','笔刷蒙版 K'],['selectionRect','□','矩形选区'],['selectionEllipse','◯','椭圆选区']]){const b=document.createElement('button');b.dataset.editorTool=name;b.innerHTML='<b>'+icon+'</b><small>'+label+'</small>';b.title=label;b.onclick=()=>setEditorTool(name);editRail.append(b);}
const paintBar=document.createElement('div');paintBar.id='paintToolbar';paintBar.hidden=true;paintBar.innerHTML='<label>直径 <input id="brushSize" type="range" min="1" max="400" value="48"><output id="brushSizeValue">48</output></label><label>硬度 <input id="brushHardness" type="range" min="0" max="100" value="70"></label><label>不透明度 <input id="brushOpacity" type="range" min="1" max="100" value="100"></label><input id="brushColor" aria-label="画笔颜色" type="color" value="#d5a775"><label>马赛克块 <input id="brushBlock" type="range" min="2" max="150" value="25"></label><button id="invertSelection">反选</button><button id="deselectImage">取消选区</button><button id="resetPaint">清除绘画</button><span id="selectionStatus">未限制选区</span>';repairPanel.after(paintBar);
for(const [id,key,scale]of [['brushSize','size',1],['brushHardness','hardness',.01],['brushOpacity','opacity',.01],['brushBlock','block',.001]])$(id).oninput=()=>{paintOptions[key]=Number($(id).value)*scale;$('brushSizeValue').textContent=paintOptions.size;};$('brushColor').oninput=()=>paintOptions.color=$('brushColor').value;
function editSelected(label,fn){const l=state.layers.find(l=>l.id===selected);if(!l||l.locked)return tell('请先选择未锁定的图层');checkpoint(label);fn(l);change();}
$('invertSelection').onclick=()=>editSelected('反选',l=>{l.selection??={type:'rect',x0:0,y0:0,x1:1,y1:1,invert:false};l.selection.invert=!l.selection.invert;});$('deselectImage').onclick=()=>editSelected('取消选区',l=>delete l.selection);$('resetPaint').onclick=()=>editSelected('清除绘画',l=>delete l.paint);
const perspectiveOverlay=document.createElement('div');perspectiveOverlay.id='perspectiveOverlay';perspectiveOverlay.hidden=true;document.body.append(perspectiveOverlay);let perspectiveGesture=null,paintGesture=null,selectionGesture=null;
const pointsOverlay=document.createElementNS('http://www.w3.org/2000/svg','svg');pointsOverlay.id='imageSelectionOverlay';pointsOverlay.innerHTML='<polygon fill="none" stroke="white" stroke-width="1.5" stroke-dasharray="5 4"/>';document.body.append(pointsOverlay);
function screenPoint(p){const r=cv.getBoundingClientRect();return [r.left+p[0]*r.width/state.width,r.top+p[1]*r.height/state.height];}
function documentPoint(ev){const r=cv.getBoundingClientRect();return {x:(ev.clientX-r.left)*state.width/r.width,y:(ev.clientY-r.top)*state.height/r.height};}
function updateV14Overlay(){if(['paint','erase','mosaic','brushMask'].includes(editorTool)&&repairPointer&&(editorTool==='brushMask'||repairPoint(repairPointer))){const r=cv.getBoundingClientRect(),size=paintOptions.size*r.width/state.width;repairCursor.hidden=false;repairCursor.style.width=repairCursor.style.height=Math.max(3,size)+'px';repairCursor.style.transform='translate('+(repairPointer.clientX-size/2)+'px,'+(repairPointer.clientY-size/2)+'px)';}const l=state.layers.find(x=>x.id===selected),pose=l&&layerPose(l,time,state.duration);perspectiveOverlay.hidden=editorTool!=='perspective'||!l||l.locked||l.type==='adjustment';if(!perspectiveOverlay.hidden){const q=documentQuad(pose);[...perspectiveOverlay.children].forEach((b,i)=>{const [x,y]=screenPoint(q[i]);b.style.left=x+'px';b.style.top=y+'px';});}const a=l?.selection;pointsOverlay.style.display=a&&l.type==='image'?'block':'none';if(a&&l.type==='image'){const im=assets.get(l.src);if(im){let cw=im.width,ch=im.height,ox=0,oy=0;if(l.fit==='cover'){const z=Math.max(pose.w/im.width,pose.h/im.height)*(l.crop?.zoom||1);cw=pose.w/z;ch=pose.h/z;ox=(im.width-cw)*(l.crop?.x??50)/100;oy=(im.height-ch)*(l.crop?.y??50)/100;}const h=homography(documentQuad(pose));const vertices=a.type==='ellipse'?Array.from({length:48},(_,i)=>[(a.x0+a.x1)/2+Math.abs(a.x1-a.x0)/2*Math.cos(i/48*Math.PI*2),(a.y0+a.y1)/2+Math.abs(a.y1-a.y0)/2*Math.sin(i/48*Math.PI*2)]):[[a.x0,a.y0],[a.x1,a.y0],[a.x1,a.y1],[a.x0,a.y1]];const points=vertices.map(([x,y])=>screenPoint(project(h,(x*im.width-ox)/cw,(y*im.height-oy)/ch)).join(',')).join(' ');pointsOverlay.firstChild.setAttribute('points',points);}}$('selectionStatus').textContent=a?(a.invert?'反向选区':'限定选区'):'未限制选区';}
for(let i=0;i<4;i++){const b=document.createElement('button');b.title='透视角 '+(i+1);b.setAttribute('aria-label',b.title);b.textContent=String(i+1);perspectiveOverlay.append(b);b.onpointerdown=e=>{const l=state.layers.find(x=>x.id===selected);if(exporting||!l||l.locked)return;e.preventDefault();e.stopPropagation();checkpoint('拖动透视角');playing=false;l.quad??=unitQuad();perspectiveGesture={l,index:i};b.setPointerCapture(e.pointerId);beginInteractive();};b.onpointermove=e=>{if(!perspectiveGesture)return;const {l,index}=perspectiveGesture,p=documentPoint(e),pose=layerPose(l,time,state.duration),a=-pose.rotation*Math.PI/180,dx=p.x-pose.x,dy=p.y-pose.y,q=structuredClone(l.quad);q[index]=[Math.max(-.75,Math.min(1.75,(dx*Math.cos(a)-dy*Math.sin(a))/pose.w+.5)),Math.max(-.75,Math.min(1.75,(dx*Math.sin(a)+dy*Math.cos(a))/pose.h+.5))];if(validQuad(q)){l.quad=q;dirty=true;updateV14Overlay();}};b.onpointerup=b.onpointercancel=()=>{if(perspectiveGesture){perspectiveGesture=null;endInteractive();change();}};}
const previousOverlays=updateRepairOverlays;updateRepairOverlays=function(){previousOverlays();updateV14Overlay();};
const previousProps=renderProps;renderProps=function(){previousProps();let host=$('v14LayerTools');if(!host){host=document.createElement('section');host.id='v14LayerTools';$('layerProps').before(host);}const l=state.layers.find(x=>x.id===selected);host.innerHTML=l?'<details open><summary>图层合成与透视</summary><label>不透明度 <input id="quickOpacity" type="range" min="0" max="100" value="'+l.opacity+'"></label><label>混合 <select id="quickBlend">'+['source-over','multiply','screen','overlay','soft-light','difference','lighter'].map((x,i)=>'<option value="'+x+'">'+['正常','正片叠底','滤色','叠加','柔光','差值','线性减淡'][i]+'</option>').join('')+'</select></label><button id="startBrushMask">笔刷蒙版 K</button><button id="startPerspective">四角透视 P</button><button id="resetPerspective">复位透视</button><p>选择透视工具后直接拖动四个角。拖角不可交叉。</p></details>':'';if(l){$('quickBlend').value=l.blend;$('quickBlend').onchange=()=>editSelected('混合模式',l=>l.blend=$('quickBlend').value);$('quickOpacity').oninput=()=>{if(l.locked)return;if(!activeHistory.pending)checkpoint('图层不透明度');l.opacity=Number($('quickOpacity').value);dirty=true;};$('quickOpacity').onchange=()=>change();$('startBrushMask').onclick=()=>setEditorTool('brushMask');$('startPerspective').onclick=()=>setEditorTool('perspective');$('resetPerspective').onclick=()=>editSelected('复位透视',l=>delete l.quad);}};
async function ensurePaintLayer(force=false){let l=force?null:state.layers.find(l=>l.id===selected);if(l?.type==='image')return l;if(l)return null;if(state.layers.length>=60)return null;const c=newCanvas(state.width,state.height),src=c.toDataURL();await imageLoad(src);checkpoint('新建透明绘画图层');l=baseLayer('image',{src,w:state.width,h:state.height,name:'绘画图层'});state.layers.push(l);selected=l.id;hydrate();return l;}
function paintAt(ev){const p=repairPoint(ev);if(!p||!paintGesture||p.l.id!==paintGesture.layer)return;const points=paintGesture.stroke.points,last=points.at(-1);if(points.length>=4096)return;if(!last||Math.hypot((p.x-last.x)*p.im.width,(p.y-last.y)*p.im.height)>Math.max(1,paintOptions.size*p.pixelsPerDocument*.08)){points.push({x:p.x,y:p.y});dirty=true;}}
const paintDown=cv.onpointerdown,paintMove=cv.onpointermove,paintUp=cv.onpointerup;
cv.onpointerdown=async ev=>{if(['paint','erase','mosaic'].includes(editorTool)){ev.preventDefault();if(exporting)return;if(!currentLayer()||currentLayer().type!=='image')await ensurePaintLayer();const p=repairPoint(ev);if(!p)return tell('请先选择未锁定的图片；空白工程会自动创建绘画图层');if(p.l.paint?.length>=200)return tell('当前层达到200笔，请新建绘画图层');checkpoint('绘画 / '+editorTool);playing=false;const stroke={tool:editorTool,radius:Math.max(.00001,Math.min(.5,paintOptions.size*.5*p.pixelsPerDocument/Math.max(p.im.width,p.im.height))),hardness:paintOptions.hardness,opacity:paintOptions.opacity,color:paintOptions.color,block:paintOptions.block,points:[],...(p.l.selection?{selection:structuredClone(p.l.selection)}:{})};p.l.paint??=[];p.l.paint.push(stroke);paintGesture={layer:p.l.id,stroke};cv.setPointerCapture(ev.pointerId);beginInteractive();paintAt(ev);return;}if(['selectionRect','selectionEllipse'].includes(editorTool)){ev.preventDefault();const p=repairPoint(ev);if(!p)return tell('请先选择一个未锁定的图片图层');checkpoint('创建选区');p.l.selection={type:editorTool==='selectionEllipse'?'ellipse':'rect',x0:p.x,y0:p.y,x1:p.x,y1:p.y,invert:false,feather:Math.min(200,Math.max(0,Number($('featherPx').value)||0)),sourceSide:Math.max(p.im.width,p.im.height)};selectionGesture={l:p.l};cv.setPointerCapture(ev.pointerId);playing=false;return;}if(editorTool==='perspective')return;return paintDown(ev);};
cv.onpointermove=ev=>{if(paintGesture){paintAt(ev);return;}if(selectionGesture){const p=repairPoint(ev);if(p&&p.l===selectionGesture.l){p.l.selection.x1=p.x;p.l.selection.y1=p.y;dirty=true;}return;}return paintMove(ev);};
function finishPainting(){if(!paintGesture&&!selectionGesture)return false;if(paintGesture&&!paintGesture.stroke.points.length){const l=state.layers.find(x=>x.id===paintGesture.layer);l.paint.pop();}paintGesture=selectionGesture=null;endInteractive();change();return true;}
cv.onpointerup=ev=>{if(finishPainting())return;return paintUp(ev);};cv.addEventListener('pointercancel',finishPainting);
new MutationObserver(()=>{paintBar.hidden=!['paint','erase','mosaic','brushMask','gradient','selectionRect','selectionEllipse'].includes(editorTool);if(!paintBar.hidden)cv.style.cursor='crosshair';updateV14Overlay();}).observe(document.body,{attributes:true,attributeFilter:['data-editor-tool']});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&e.shiftKey&&k==='i'){e.preventDefault();$('invertSelection').click();return;}if(k==='escape'&&state.layers.find(l=>l.id===selected)?.selection){e.preventDefault();$('deselectImage').click();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;const tool={b:'paint',e:'erase',p:'perspective'}[k];if(tool){e.preventDefault();setEditorTool(tool);}if(['paint','erase','mosaic','brushMask'].includes(editorTool)&&['[',']'].includes(k)){$('brushSize').value=Math.max(1,Math.min(400,paintOptions.size+(k==='['?-4:4)));$('brushSize').oninput();}});
renderProps();

const playerAudio=new Map();
function playerAudioFor(l){let entry=playerAudio.get(l.id);if(!l.player?.audio)return null;if(!entry||entry.src!==l.player.audio){entry?.audio.pause();if(entry?.url)URL.revokeObjectURL(entry.url);const comma=l.player.audio.indexOf(','),mime=l.player.audio.slice(5,l.player.audio.indexOf(';')),bytes=Uint8Array.from(atob(l.player.audio.slice(comma+1)),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:mime})),audio=new Audio(url);entry={src:l.player.audio,audio,url};playerAudio.set(l.id,entry);audio.addEventListener('timeupdate',()=>{if(selected===l.id){const seek=$('musicSeek'),clock=$('musicTime');if(seek)seek.value=audio.duration?audio.currentTime/audio.duration:0;if(clock)clock.textContent=Math.floor(audio.currentTime)+' / '+Math.floor(audio.duration||0)+' s';}});audio.addEventListener('ended',()=>{if($('musicPlay'))$('musicPlay').textContent='播放';});}entry.audio.volume=l.player.volume;entry.audio.loop=l.player.loop;return entry.audio;}
function stopOtherPlayers(id){for(const [key,e]of playerAudio)if(key!==id)e.audio.pause();}
const addMusicButton=document.createElement('button');addMusicButton.id='newMusicPlayer';addMusicButton.textContent='♫ 音乐播放卡';$('newText').before(addMusicButton);addMusicButton.onclick=async()=>{if(state.layers.length>=60)return tell('图层数量达到上限');checkpoint('新建音乐播放卡');const cover=state.layers.find(l=>l.id===selected&&l.type==='image')?.src||state.layers.find(l=>l.type==='image')?.src;let src=cover;if(!src){const c=newCanvas(256,256),x=c.getContext('2d'),g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,'#d5c3b6');g.addColorStop(1,'#57646d');x.fillStyle=g;x.fillRect(0,0,256,256);src=c.toDataURL();await imageLoad(src);}const h=Math.min(state.height*.85,900),l=baseLayer('image',{name:'音乐播放组件',src,w:h*380/520,h,player:{title:'After the rain',artist:'YOUR PERSONAL COLLECTION',theme:'cloud',accent:'#9d7567',progress:0,duration:0,volume:.7,loop:false}});state.layers.push(l);selected=l.id;hydrate();setPanel('layers');};
const musicProps=renderProps;renderProps=function(){musicProps();let host=$('musicPlayerPanel');if(!host){host=document.createElement('section');host.id='musicPlayerPanel';$('layerProps').before(host);}const l=state.layers.find(l=>l.id===selected);if(!l?.player){host.innerHTML='';return;}const m=l.player;host.innerHTML='<details open><summary>音乐组件 / NEUMORPHISM</summary><label>曲名<input id="musicTitle" maxlength="300"></label><label>艺术家<input id="musicArtist" maxlength="300"></label><label>材质<select id="musicTheme"><option value="cloud">云灰</option><option value="charcoal">炭黑</option><option value="rose">雾玫瑰</option></select></label><label>强调色<input id="musicAccent" type="color"></label><label>替换封面<input id="musicCoverFile" type="file" accept="image/png,image/jpeg,image/webp"></label><label>本地音频（≤15MB，嵌入工程）<input id="musicAudioFile" type="file" accept="audio/*"></label><div class="music-controls"><button id="musicBack">−10秒</button><button id="musicPlay">播放</button><button id="musicForward">+10秒</button></div><input id="musicSeek" aria-label="播放进度" type="range" min="0" max="1" step="0.001"><output id="musicTime">未加载音频</output><label>音量<input id="musicVolume" type="range" min="0" max="1" step="0.01"></label><label><input id="musicLoop" type="checkbox">循环播放</label><button id="musicCaptureProgress">记录当前进度到画面</button><p>音频可实际播放；作品导出保存组件画面，暂不将音频混入视频。</p></details>';for(const [id,key]of [['musicTitle','title'],['musicArtist','artist'],['musicTheme','theme'],['musicAccent','accent'],['musicVolume','volume']]){$(id).value=m[key];$(id).onchange=()=>{if(l.locked)return;checkpoint('编辑音乐组件');m[key]=key==='volume'?Number($(id).value):$(id).value;const audio=playerAudioFor(l);if(audio&&key==='volume')audio.volume=m.volume;change();};}$('musicLoop').checked=m.loop;$('musicLoop').onchange=()=>{if(l.locked)return;checkpoint('音乐循环');m.loop=$('musicLoop').checked;playerAudioFor(l);change();};const audio=playerAudioFor(l);$('musicSeek').value=audio?.duration?audio.currentTime/audio.duration:m.progress;$('musicPlay').textContent=audio&&!audio.paused?'暂停':'播放';$('musicPlay').onclick=async()=>{const a=playerAudioFor(l);if(!a)return tell('先选择一份本地音频');try{stopOtherPlayers(l.id);if(a.paused){await a.play();$('musicPlay').textContent='暂停';}else{a.pause();$('musicPlay').textContent='播放';}}catch(e){tell('音频无法播放：'+e.message)}};for(const [id,delta]of [['musicBack',-10],['musicForward',10]])$(id).onclick=()=>{const a=playerAudioFor(l);if(a&&Number.isFinite(a.duration))a.currentTime=Math.max(0,Math.min(a.duration,a.currentTime+delta));};$('musicSeek').oninput=()=>{const a=playerAudioFor(l);if(a&&Number.isFinite(a.duration))a.currentTime=Number($('musicSeek').value)*a.duration;};$('musicCaptureProgress').onclick=()=>{if(l.locked)return;const a=playerAudioFor(l);checkpoint('记录音乐画面进度');m.progress=a?.duration?a.currentTime/a.duration:Number($('musicSeek').value);m.duration=Number.isFinite(a?.duration)?a.duration:0;change();};$('musicAudioFile').onchange=async e=>{if(l.locked)return;const file=e.target.files[0];if(!file)return;if(file.size>15*1024*1024||!file.type.startsWith('audio/'))return tell('请选择15MB以内的音频文件');try{const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});checkpoint('嵌入音乐');m.audio=src;const a=playerAudioFor(l);a.addEventListener('loadedmetadata',()=>{if(Number.isFinite(a.duration)&&a.duration<=86400){m.duration=a.duration;change();}},{once:true});a.addEventListener('error',()=>tell('浏览器不支持该音频编码'),{once:true});change();}catch(e){tell(e.message)}};$('musicCoverFile').onchange=async e=>{if(l.locked)return;const file=e.target.files[0];if(!file||file.size>15000000)return;try{const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});await imageLoad(src);checkpoint('更换音乐封面');l.src=src;change();}catch(e){tell(e.message)}};};
// Audio belongs to an open project, and must not continue after switching/closing it.
setInterval(()=>{for(const [id,e]of playerAudio)if(!state.layers.some(l=>l.id===id&&l.player)){e.audio.pause();URL.revokeObjectURL(e.url);playerAudio.delete(id);}},500);
renderProps();


const selectAllButton=document.createElement('button');selectAllButton.id='selectAllImage';selectAllButton.textContent='全选';$('invertSelection').before(selectAllButton);selectAllButton.onclick=()=>editSelected('选择全部',l=>l.selection={type:'rect',x0:0,y0:0,x1:1,y1:1,invert:false});

const beforePlayerDown=cv.onpointerdown;cv.onpointerdown=ev=>{if(editorTool==='select'&&!exporting){const p=repairPoint(ev);if(p?.l.player){const u=p.x,v=p.y;if(v>.85&&v<.97){ev.preventDefault();const id=u<.39?'musicBack':u>.61?'musicForward':'musicPlay';if(!$(id)){setPanel('layers');renderProps();}$(id)?.click();return;}if(v>.76&&v<.85){ev.preventDefault();const a=playerAudioFor(p.l);if(a&&Number.isFinite(a.duration))a.currentTime=Math.max(0,Math.min(1,(u-.113)/.774))*a.duration;return;}}}return beforePlayerDown(ev);};

const newPaintLayerButton=document.createElement('button');newPaintLayerButton.id='newPaintLayer';newPaintLayerButton.textContent='＋ 透明绘画层';$('resetPaint').before(newPaintLayerButton);newPaintLayerButton.onclick=async()=>{await ensurePaintLayer(true);setEditorTool('paint');setPanel('layers');};

import {mountWorkbench, updateMeter} from './workbench.js';
$('extractPalette').onclick=()=>extractColors(render(state,assets,160,time),true);
mountWorkbench({settingsButton,motionButton});
mountMedia(download,()=>state);
refreshSequence=sequenceTools({doc:()=>state,selected:()=>state.layers.find(l=>l.id===selected),clock:()=>time,seek,notice:tell,
  edit(label,apply,id){if(exporting)return;checkpoint(label);playing=false;playStart=0;apply();if(id)selected=id;hydrate();scheduleLibraryRefresh()}
});
const matteOverlay=document.createElement('canvas');
matteOverlay.id='matteOverlay';matteOverlay.hidden=true;cv.after(matteOverlay);
function refreshMatte(){
 const l=maskSubject();
 if(!l){matteOverlay.hidden=true;return}
 if(matteOverlay.width!==cv.width||matteOverlay.height!==cv.height){
  matteOverlay.width=cv.width;matteOverlay.height=cv.height;
 }
 matteOverlay.dataset.width=state.width;
 showMatte(matteOverlay,l.id==='all'?l:layerPose(l,time,state.duration));
}
refreshMaskBar=mountBrushMask({
  canvas:cv,active:maskSubject,point:documentPoint,
  pose:l=>l.id==='all'?l:layerPose(l,time,state.duration),tool:()=>editorTool,select:setEditorTool,options:()=>paintOptions,
  canEdit:l=>!exporting&&l&&!l.hidden&&!l.locked&&clipAlpha(l,time,state.duration)>0,
  start(){playing=false;checkpoint('笔刷蒙版');beginInteractive()},
  move(){dirty=true},end(){endInteractive();change();scheduleLibraryRefresh()},
  commit(label,apply){checkpoint(label);apply();change();scheduleLibraryRefresh()},notice:tell
});
import {hotkeys,settings,previewControls} from './preferences.js';
import {selectionTools} from './selection-tools.js';
import {colorDialog,swatches} from './colorist.js';

function openColors(existing,addTo='all'){
 if(exporting)return;
 if(!existing&&state.effects.length>=40)return tell('效果达到上限');
 playing=false;
 const current=state;
 if(!existing)extractColors(render(state,assets,160,time),false);
 colorDialog(current,assets,time,existing,e=>{
  if(state!==current||exporting)return;
  checkpoint('色卡映射');e.open=true;
  if(existing)Object.assign(existing,e);else{e.target=addTo;state.effects.push(e)}$('effectScope').value=e.target==='all'?'all':'layer';
  state.recipe='自定义配方';paletteReady=false;setPanel('effects');hydrate();scheduleLibraryRefresh();
 },tell,addTo);
}
$('extractPalette').insertAdjacentHTML('beforebegin','<button id="openPalette">整幅换色</button>');
$('openPalette').onclick=()=>openColors();
const proofLabel=document.createElement('span');proofLabel.id='proofLabel';proofLabel.hidden=true;$('dropArea').append(proofLabel);
const endProof=previewControls({
 can:()=>!playing&&!exporting&&!compare&&!interacting&&!document.querySelector('dialog[open]'),
 clear(){if(proof){proof=null;proofLabel.hidden=true;dirty=true}},
 show(tile,shift){
  const t=tile.dataset.effect||tile.dataset.motionFx;
  const target=tile.dataset.motionFx?selected:$('effectScope').value==='all'?'all':selected;
  const preset=tile.dataset.preset&&(category==='收藏'?favorites:PRESETS).find(p=>p.name===tile.dataset.preset);
  if(!target||target!=='all'&&!editable(currentLayer())||(!preset&&!t)||t==='remap')return;
  const append=!preset||shift||recipeMode==='append';
  const keep=append?state.effects:state.effects.filter(e=>e.target!==target);
  const steps=(preset?appliedChain(preset):[makeEffect(t)]).map(e=>({...e,target}));
  if(steps.length+keep.length>40)return;
  proof={tile,doc:{...state,effects:keep.concat(steps)}};
  proofLabel.textContent='试映 · '+(append?'叠加 ':'替换 ')+(preset?.name||EFFECTS[t].name);
  proofLabel.hidden=false;dirty=true;
 }
});
refreshSelection=selectionTools({
 canvas:cv,bar:paintBar,tool:()=>editorTool,selected:()=>state.layers.find(l=>l.id===selected),
 point:repairPoint,options:()=>paintOptions,notice:tell,change:editSelected,
 start(){playing=false;checkpoint('渐变');beginInteractive()},refresh(){dirty=true},
 finish(){endInteractive();change();scheduleLibraryRefresh()}
});
hotkeys(setEditorTool);
function updateEstimate(){
 try{
  const a=$('rangeExport').value==='work'?workRange(state):{length:state.duration};
  const p=gifPlan(state,a);
  $('gifEstimate').textContent=p.width+' × '+p.height+'  ·  '+p.total+' 帧  ·  '+p.fps.toFixed(2)+' fps';
 }catch(e){$('gifEstimate').textContent=e.message}
}
for(const id of ['gifSide','gifCount','gifFPS','rangeExport','exportFormat'])$(id).addEventListener('input',updateEstimate);
$('exportOpen').addEventListener('click',updateEstimate);

// The brush editor writes to exactly one owner until Done, Escape or re-selection.
function maskSubject(){
 if(!maskFocus)return null;
 const full=maskFocus.id==='all',owner=full?state:currentLayer();
 if(!owner||!full&&owner.id!==maskFocus.id)return null;
 const filter=maskFocus.kind==='effects',field=filter?'fxMask':'brushMask';
 const box=full?{id:'all',x:state.width/2,y:state.height/2,w:state.width,h:state.height,rotation:0}:owner;
 const what=filter?'效果蒙版 · 保留原图':owner.type==='adjustment'?'调整蒙版 · 影响下方':'图层蒙版 · 隐藏内容';
 return {id:box.id,x:box.x,y:box.y,w:box.w,h:box.h,rotation:box.rotation,quad:box.quad,
  motion:box.motion,keyframes:box.keyframes,timing:box.timing,hidden:box.hidden,locked:box.locked,
  maskLabel:(full?'整幅作品':owner.name)+' / '+what,
  get brushMask(){return owner[field]},
  set brushMask(m){if(m)owner[field]=m;else delete owner[field]}
 };
}
function startMask(filter){
 const id=filter?scopeId():selected,full=id==='all';
 if(!full&&!editable(currentLayer()))return tell('请先选中可见、未锁定的图层');
 if(filter&&!inScope(state.effects,id).length&&!(full?state:currentLayer())?.fxMask)return tell('先添加一个效果');
 if(!filter)$('effectScope').value='layer';
 maskFocus={id,kind:filter&&(full||currentLayer().type!=='adjustment')?'effects':'layer'};
 playing=false;endProof();$('maskMode').value='hide';setEditorTool('brushMask');
 if(matchMedia('(max-width:860px)').matches)$('mobileDock').querySelector('[data-view=canvas]').click();
 paintBar.scrollTop=0;updateLabels();tell('每笔立即生效 · 完成退出 · 撤销退一笔');
}
$('showMatte').onchange=refreshMatte;
ui=initScope({
 doc:()=>state,layer:currentLayer,choose:chooseLayer,mode:()=>recipeMode,
 setMode:m=>{$('recipeAppend').checked=m==='append';$('recipeAppend').onchange()},
 setAll:setScope,scope:scopeId,canEdit:editable,openMask:startMask,
 openStack:()=>{setScope(false);setPanel('effects');document.querySelector('[data-section=effects]').scrollTop=0},
 reorder(id,target,above){
  const layers=state.layers,l=layers.find(v=>v.id===id),to=layers.find(v=>v.id===target);
  if(exporting||!l||l.locked||!to||l===to)return;
  const order=layers.filter(v=>v!==l);order.splice(order.indexOf(to)+Number(above),0,l);
  if(layers.indexOf(l)===order.indexOf(l))return;
  checkpoint('图层排序');state.layers=order;selected=id;hydrate();ui.reveal();
 },
 preview(icon,l){
  const im=assets.get(l.src);if(!im)return;
  const c=document.createElement('canvas');c.width=c.height=72;
  const w=l.filmstrip?.w||im.width,h=l.filmstrip?.h||im.height,r=Math.min(72/w,72/h);
  c.getContext('2d').drawImage(im,0,0,w,h,(72-w*r)/2,(72-h*r)/2,w*r,h*r);
  icon.replaceChildren(c);
 }
});
$('layerSearch').addEventListener('input',()=>{
 const host=$('layers');host.classList.toggle('noMatch',!!state.layers.length&&![...host.children].some(el=>!el.hidden));
});
document.querySelector('button[data-panel=layers]').addEventListener('click',()=>{if(maskFocus)setEditorTool('select');ui.page('list')});
$('layerSearch').addEventListener('search',()=>ui.reveal());
$('mobileDock').addEventListener('click',e=>{
 if(e.target.closest('[data-view=layers]'))ui.page('list');
 if(maskFocus&&e.target.closest('button:not([data-view=canvas])'))setEditorTool('select');
});
mountTouchView($('dropArea'),cv,()=>{
 const zoom=cv.getBoundingClientRect().width/state.width;
 const fit=Math.min(($('dropArea').clientWidth-36)/state.width,$('dropArea').clientHeight/state.height);
 return {zoom,panX,panY,min:Math.max(.002,Math.min(zoom,fit*.35)),max:Math.max(6,zoom)};
},view=>{
 if(exporting)return;
 viewZoom=view.zoom;panX=view.panX;panY=view.panY;syncZoomMenu();dirty=true;
});

mountSimple({effects:EFFECTS,presets:PRESETS,tell,resetTool:()=>setEditorTool('select')});

const badge=document.createElement('button');badge.id='scopeBadge';
$('projectLabel').after(badge);
badge.onclick=()=>{setPanel('effects');showDetails('effects');$('stackFocus').focus()};
syncPin=mountParallel({
 effects:EFFECTS,project:()=>projectSession.active,tree:()=>activeHistory,pack:packState,unpack:unpackState,
 view:()=>({selected,target:scopeId(),time}),pause(){playing=false;endProof()},
 bound:key=>{try{return Object.values(JSON.parse(localStorage.getItem('afterimage-hotkeys')||'{}')).includes(key)}catch{return false}},
 commit(pairChanged=false){
  if(pairChanged){
   projectSession.entries.find(e=>e.id===projectSession.active).pairDirty=true;
   renderProjectTabs();
  }
  updateHistory();renderHistoryTree();persistDraft();
 },tell,save:download,author:()=>editRecipe(),transfer:transferRecipes,
 async renderFrame(v,size){
  await document.fonts.ready;
  await Promise.all(v.doc.layers.filter(l=>l.type==='image').map(l=>imageLoad(l.src)));
  return render(v.doc,assets,Math.min(4096,size),Math.max(0,Math.min(Number(v.view?.time)||0,v.doc.duration)));
 },
 async restore(v){
  const prev=activeHistory.cursor;
  try{await restoreHistorySnapshot(activeHistory.jump(v.id,packState()),v.view)}
  catch(err){activeHistory.cursor=prev;throw err}
  tell('继续编辑 · '+v.name);
 },
 copy(items){
  const id=effectTarget();if(!id)throw Error('请选择可编辑对象');
  if(state.effects.length+items.length>40)throw Error('最多可叠加 40 项效果');
  checkpoint('复制版本效果');state.effects.push(...copyEffects(items,id));state.recipe='自定义配方';
  hydrate();setPanel('effects');showDetails('effects');scheduleLibraryRefresh();tell('已追加 '+items.length+' 项效果');
 }
});
if(projectSession?.active)updateLabels();
