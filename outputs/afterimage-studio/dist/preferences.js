const defaults={
 select:['选择','V'],move:['移动','M'],scale:['缩放图层','S'],rotate:['旋转','R'],pan:['平移','H'],zoom:['视图缩放','Z'],
 heal:['修复','J'],paint:['画笔','B'],erase:['橡皮','E'],perspective:['透视','P'],brushMask:['笔刷蒙版','K'],
 gradient:['渐变','G'],selectionRect:['矩形选区','U'],selectionEllipse:['椭圆选区','L'],markIn:['区间起点','I'],markOut:['区间终点','O'],
 invertSelection:['反选','Ctrl+Shift+I'],saveProject:['保存工程','Ctrl+S'],undo:['撤销','Ctrl+Z'],redo:['重做','Ctrl+Shift+Z'],
 play:['播放','Space'],exportOpen:['导出','Ctrl+Shift+E'],openPalette:['换色','Alt+C'],copy:['复制图层','Ctrl+D']
};
const read=()=>{try{return JSON.parse(localStorage.getItem('afterimage-hotkeys')||'{}')||{}}catch{return {}}};
let bindings=read();
export let hoverOn=localStorage.getItem('afterimage-hover')==='1';
const combo=e=>[e.metaKey||e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.code==='Space'?'Space':e.code?.startsWith('Key')?e.code.slice(3):e.key.toUpperCase()].filter(Boolean).join('+');
function titles(){
 document.querySelectorAll('button[data-editor-tool]').forEach(b=>{
  const key=b.dataset.editorTool;if(defaults[key])b.title=defaults[key][0]+' · '+(bindings[key]||defaults[key][1]);
 });
 for(const [key,[name,k]] of Object.entries(defaults)){
  const el=document.getElementById(key);if(el?.tagName==='BUTTON')el.title=name+' · '+(bindings[key]||k)
 }
}
export function hotkeys(select){
 titles();
 document.addEventListener('keydown',ev=>{
  if(ev.isComposing||ev.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
  const key=combo(ev);
  if(ev.key==='Escape'&&document.querySelector('#selectionStatus')?.textContent!=='未限制选区'){
   ev.preventDefault();ev.stopImmediatePropagation();document.getElementById('deselectImage').click();return
  }
  const command=Object.keys(defaults).find(k=>(bindings[k]||defaults[k][1])===key);
  if(!command&&!Object.values(defaults).some(([,k])=>k===key))return;
  if(key==='Space'&&ev.target.closest('button')&&ev.target.matches(':focus-visible'))return;
  ev.preventDefault();ev.stopImmediatePropagation();if(!command||ev.repeat)return;
  if(command==='copy')return document.querySelector('[data-layer="copy"]')?.click();
  if(['markIn','markOut'].includes(command)&&document.getElementById('timelinePanel').hidden)document.getElementById('timelineToggle').click();
  const b=document.getElementById(command);
  if(b?.tagName==='BUTTON')b.click();else select(command);
 },true);
}
export function settings(dialog){
 const s=document.createElement('section');
 s.innerHTML='<label><input type="checkbox" id="hoverFilter">悬停配方或滤镜时在画布试映</label><details id="keyEditor"><summary>自定义快捷键 · '+Object.keys(defaults).length+' 项</summary><p>点选右侧按键，按下新的字母或组合键。部分系统快捷键会被系统优先使用。</p><div></div><button>恢复默认键位</button><p role="status"></p></details>';
 dialog.querySelector('h2').after(s);
 const toggle=s.querySelector('input');toggle.checked=hoverOn;
 const form=s.querySelector('div'),fields={},note=s.querySelector('[role=status]');
 for(const [key,[title,fallback]] of Object.entries(defaults)){
  const label=document.createElement('label'),input=document.createElement('input');
  input.readOnly=true;input.dataset.binding=key;input.value=bindings[key]||fallback;fields[key]=input;
  label.append(title,input);form.append(label);
  input.onkeydown=e=>{
   if(['Tab','Escape'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();
   if(!/^(Key[A-Z]|Digit\d|Space)$/.test(e.code))return;
   const value=combo(e),dup=Object.keys(fields).find(k=>fields[k]!==input&&fields[k].value===value);
   if(dup){note.textContent=value+' 已分配给「'+defaults[dup][0]+'」';return}
   input.value=value;note.textContent='保存并关闭后生效';
  };
 }
 s.querySelector('button').onclick=()=>{for(const k in fields)fields[k].value=defaults[k][1];note.textContent='保存后恢复默认'};
 for(const p of dialog.querySelectorAll('p'))if(/V 选择|B 画笔/.test(p.textContent))p.textContent='快捷键见上方自定义列表。Esc 取消选区，方向键微移，Shift 加速。';
 return ()=>{
  bindings=Object.fromEntries(Object.keys(fields).map(k=>[k,fields[k].value]));
  hoverOn=toggle.checked;
  localStorage.setItem('afterimage-hotkeys',JSON.stringify(bindings));
  localStorage.setItem('afterimage-hover',hoverOn?'1':'0');titles();
 };
}
export function previewControls({show,clear,can}){
 let active,timer;
 function stop(){
  clearTimeout(timer);if(!active)return;active=null;clear();
 }
 document.addEventListener('pointerover',ev=>{
  if(ev.pointerType==='touch'||!hoverOn||!can())return;
  const tile=ev.target.closest('#libraryContent [data-effect],#libraryContent [data-preset],#motionWorkspace [data-motion-fx]');
  if(!tile||active===tile)return;
  stop();active=tile;
  timer=setTimeout(()=>{if(active===tile&&can()&&tile.isConnected&&tile.matches(':hover'))show(tile,ev.shiftKey)},240);
 });
 document.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget))stop()});
 document.addEventListener('pointerdown',stop,true);document.addEventListener('keydown',stop,true);
 document.addEventListener('scroll',stop,true);window.addEventListener('blur',stop);
 return stop;
}
