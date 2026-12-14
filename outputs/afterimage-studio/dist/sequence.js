import {clipRange} from './geometry.js';
import {snapTime} from './interaction.js';

export function workRange(doc){
  const {duration,workArea:a}=doc;
  const start=a?.start??0,end=a?.end??duration;
  return {start,end,length:end-start};
}
export function trimToWork(layer,doc){
  const r=clipRange(layer,doc.duration),a=workRange(doc);
  const start=Math.max(a.start,r.start),end=Math.min(a.end,r.end);
  if(end-start<.049)throw Error('片段与工作区间需至少重合 0.05 秒');
  return {fadeIn:0,fadeOut:0,sourceStart:r.start,sourceEnd:r.end,...layer.timing,start,end};
}
export function copyAt(layer,effects,at,duration,id=()=>crypto.randomUUID()){
  const r=clipRange(layer,duration),start=snapTime(at,duration);
  if(duration-start<.049)throw Error('播放头太靠近结尾');
  const delta=start-r.start,copy=structuredClone(layer),z=copy.timing||{};
  copy.id=id();delete copy.groupId;
  copy.name=(layer.name.slice(0,290)+' · 副本');
  copy.timing={fadeIn:0,fadeOut:0,...z,start,end:Math.min(duration,r.end+delta),
    sourceStart:(z.sourceStart??r.start)+delta,sourceEnd:(z.sourceEnd??r.end)+delta};
  // Retain off-screen keys. Clamping them would change the interpolation before the cut.
  for(const k of copy.keyframes||[])k.t+=delta;
  if(copy.keyframes?.some(k=>k.t<0||k.t>30)||copy.timing.sourceStart< -30||copy.timing.sourceEnd>60)
    throw Error('复制会超出工程关键帧时间范围，请先调整播放头');
  return {copy,effects:effects.filter(e=>e.target===layer.id).map(e=>({...structuredClone(e),target:copy.id,id:id()}))};
}

export function sequenceTools({doc,selected,clock,seek,notice,edit}){
  const $=id=>document.getElementById(id);
  const strip=document.createElement('section');
  strip.id='sequenceTools';
  strip.innerHTML=`<div class="ruler-line"><output id="clockReadout"></output><div id="timeRuler" aria-label="拖动定位播放头" role="slider" tabindex="0" aria-valuemin="0">
    <div id="rangeFill"></div><div id="ticks"></div><i></i></div></div>
    <div class="range-tools"><button id="markIn" title="I · 设置工作区间起点">I 起点</button>
    <button id="markOut" title="O · 设置工作区间终点">O 终点</button>
    <button id="rangeClip">取片段区间</button><button id="rangeReset">全长</button>
    <output id="rangeLabel"></output></div>`;
  document.querySelector('.timeline-head').before(strip);
  $('clipSplit').insertAdjacentHTML('afterend','<button id="trimWork">裁到区间</button><button id="copyHere">复制到此</button>');
  $('exportFormat').closest('label').insertAdjacentHTML('afterend','<label class="field" id="rangeExportRow" hidden>导出范围<select id="rangeExport"><option value="full">整段</option><option value="work">工作区间</option></select></label>');
  const ruler=$('timeRuler');
  function sync(){
    const state=doc(),r=workRange(state),d=state.duration;
    ruler.setAttribute('aria-valuemax',d);
    ruler.style.setProperty('--start',r.start/d*100+'%');
    ruler.style.setProperty('--length',r.length/d*100+'%');
    $('ticks').innerHTML=Array.from({length:6},(_,i)=>'<span>'+Number((i*d/5).toFixed(2))+'s</span>').join('');
    $('rangeLabel').textContent=(state.workArea?'循环 ':'全长 ')+r.start.toFixed(2)+' – '+r.end.toFixed(2)+' s';
    $('trimWork').disabled=!state.workArea;
    $('rangeReset').disabled=!state.workArea;
    $('rangeExportRow').hidden=!state.workArea||!['gif','video','mp4'].includes($('exportFormat').value);
    $('rangeExport').options[1].textContent='工作区间 · '+r.length.toFixed(2)+' 秒';
    $('timelineToggle').textContent=(state.workArea?'区间':'时间轴')+($('timelinePanel').hidden?' ▾':' ▴');
  }
  const locate=e=>{const b=ruler.getBoundingClientRect();seek(snapTime((e.clientX-b.left)/b.width*doc().duration,doc().duration,30,e.shiftKey))};
  ruler.onpointerdown=e=>{e.preventDefault();ruler.setPointerCapture(e.pointerId);locate(e)};
  ruler.onpointermove=e=>{if(ruler.hasPointerCapture(e.pointerId))locate(e)};
  ruler.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();seek(clock()+(e.key==='ArrowLeft'?-1:1)/30);
  };
  function set(start,end){
    if(end-start<.049)return notice('起点要早于终点至少 0.05 秒');
    edit('修改工作区间',()=>{doc().workArea={start,end}});
  }
  $('markIn').onclick=()=>set(snapTime(clock(),doc().duration),workRange(doc()).end);
  $('markOut').onclick=()=>set(workRange(doc()).start,snapTime(clock(),doc().duration));
  $('rangeReset').onclick=()=>edit('恢复全长',()=>delete doc().workArea);
  $('rangeClip').onclick=()=>{
    const layer=selected();if(!layer)return notice('请先选择一个片段');
    const r=clipRange(layer,doc().duration);set(r.start,r.end);
  };
  $('trimWork').onclick=()=>{
    const layer=selected();if(!layer||layer.locked)return notice('请选择未锁定的片段');
    try{
      const z=trimToWork(layer,doc());edit('裁到工作区间',()=>layer.timing=z);
    }catch(e){notice(e.message)}
  };
  $('copyHere').onclick=()=>{
    const layer=selected(),state=doc();
    if(!layer||layer.locked)return notice('请选择未锁定的片段');
    try{
      const part=copyAt(layer,state.effects,clock(),state.duration);
      if(state.layers.length>=60||state.effects.length+part.effects.length>40)return notice('图层或效果数量已达上限');
      edit('复制片段到播放头',()=>{
        state.layers.splice(state.layers.indexOf(layer)+1,0,part.copy);
        state.effects.push(...part.effects);
      },part.copy.id);
    }catch(e){notice(e.message)}
  };
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
    const id=({i:'markIn',o:'markOut'})[e.key.toLowerCase()];
    if(id){if($('timelinePanel').hidden)$('timelineToggle').click();$(id).click()}
  });
  $('timelineToggle').addEventListener('click',sync);
  $('exportOpen').addEventListener('click',()=>{$('rangeExport').value=doc().workArea?'work':'full';sync()});
  $('exportFormat').addEventListener('change',sync);
  sync();return sync;
}
