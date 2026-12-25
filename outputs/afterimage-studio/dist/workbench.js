// Layout and view-only controls. Document state stays in the editor.
const $ = id => document.getElementById(id);
const paths = {
  gradient:'M3 4h18v16H3zM6 5v14M9 5v14M12 5v14M16 5v14',
  brushMask:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18M8 5v14M5 8v8',
  select:'M5 3l14 10-6 .6-3 6z',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  scale:'M4 10V4h6M14 20h6v-6M4 4l16 16M14 4h6v6M4 14v6h6',
  rotate:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  pan:'M7 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 3l-3-6q0-3 4 1z',
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6M7 10h6M10 7v6',
  heal:'M3.5 14.5l11-11a4.3 4.3 0 0 1 6 6l-11 11a4.3 4.3 0 0 1-6-6M7 11l6 6m-2-10 6 6M12 12h.1',
  perspective:'M4 6l16-3v18L4 18zM12 5v14M4 12h16',
  paint:'M9 13L19 3q4-1 2 3l-9 10M3 21q2-2 2-5a3.5 3.5 0 1 1 7 1q-1 4-9 4z',
  erase:'M4 16l10-12 7 6-9 11H9zM8 11l8 7M12 21h9',
  mosaic:'M4 4h16v16H4zM4 12h16M12 4v16M4 8h8M8 4v8M16 12v8m-4-4h8',
  selectionRect:'M4 4h16v16H4z',selectionEllipse:'M21 12a9 8 0 1 1-18 0 9 8 0 1 1 18 0',
  undo:'M9 5l-6 6 6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6M20 11H10q-7 0-7 8',
  compare:'M12 2v20M9 5H3v14h6M15 5h6v14h-6', reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  importBase:'M12 15V3M7 8l5-5 5 5M4 14v6h16v-6',addImage:'M14 4H3v16h17v-9M4 17l5-6 3 3 2-2 6 6M19 2v6M16 5h6',
  eyedropper:'M4 20l1-5L16 4q4-3 5 2L9 19zM11 6l7 7',
  settings:'M3 7h6m4 0h8M3 17h10m4 0h4M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
  exportOpen:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  galleryOpen:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
  saveProject:'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7',
  openProject:'M3 19V5h7l2 3h8v3M3 19l3-8h16l-3 8z',
  motion:'M7 4v16l13-8z',layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  canvas:'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',
  more:'M4 12h1M11 12h1M18 12h1'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}" ${key.startsWith('selection')?'stroke-dasharray="3 3"':''}/></svg>`;

export function mountWorkbench({settingsButton,motionButton}) {
  settingsButton.id='settings';
  motionButton.id='motion';
  document.querySelector('.tabs').append(motionButton);
  document.querySelectorAll('.edit-rail button').forEach(b=>{
    b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(b.dataset.editorTool);
  });
  for(const [id,label] of Object.entries({
    importBase:'导入照片',addImage:'加图片',eyedropper:'取色',undo:'撤销',redo:'重做',
    compare:'原图对比',reset:'清除效果',settings:'设置',exportOpen:'导出作品',
    openProject:'打开',saveProject:'保存工程',galleryOpen:'风格展厅'
  })) {
    const b=$(id);
    b.title ||= label;
    b.setAttribute('aria-label',label);
    b.innerHTML=icon(id)+'<span>'+label+'</span>';
  }
  motionButton.textContent='动态';
  document.querySelector('.search span').innerHTML=icon('search');
  if(matchMedia('(min-width:1200px)').matches)$('previewQuality').value='1000';
  const quality=$('previewQuality');
  function qualityLabels(){
    for(const option of quality.options) {
      const label={360:'流畅',600:'均衡',1000:'精细'}[option.value];
      option.textContent=quality.closest('.workspace').clientWidth<600?label:label+' · '+option.value;
    }
  }
  new ResizeObserver(qualityLabels).observe(quality.closest('.workspace'));
  const media=matchMedia('(max-width:860px)');
  const dock=$('mobileDock'), menu=$('moreMenu');
  function show(view) {
    if(document.body.classList.contains('focus-mode') && view!=='canvas') $('focusMode').click();
    document.body.dataset.view=view;
    if(media.matches)document.querySelector('.inspector').scrollTop=0;
    for(const b of dock.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.view===view);
  }
  dock.innerHTML=[['canvas','画布'],['galleryOpen','素材'],['settings','调整'],['layers','图层'],['motion','动态']]
    .map(([key,label])=>`<button data-view="${key}">${icon(key)}${label}</button>`).join('');
  dock.onclick=e=>{
    const view=e.target.closest('button')?.dataset.view;
    if(!view)return;
    if(view==='motion') motionButton.click();
    if(view==='galleryOpen' && document.body.dataset.workspace==='motion') document.querySelector('.tabs .active')?.click();
    if(view==='settings'||view==='layers')document.querySelector('.inspector-tabs [data-panel='+(view==='layers'?'layers':'effects')+']').click();
    show(view);
  };
  show('galleryOpen');
  $('moreOpen').innerHTML=icon('more');
  const actions=['wallOpen','proofOpen','modeSwitch','tourOpen','settings','newProject','openProject','saveProject','galleryOpen','focusMode','aboutOpen','sourcesOpen'];
  $('moreOpen').onclick=()=>{
    menu.querySelectorAll('[data-action]').forEach(b=>b.remove());
    for (const id of actions) {
      const b=document.createElement('button');
      b.dataset.action=id;
      if(!$(id)||(['wallOpen','proofOpen','tourOpen','settings','modeSwitch'].includes(id)&&$(id).getClientRects().length))continue;
      b.textContent=id==='openProject'?'打开工程':$(id).textContent;
      b.onclick=()=>{menu.close();$(id).click()};
      menu.append(b);
    }
    menu.showModal();
  };
  $('focusMode').addEventListener('click',()=>{if(media.matches)show('canvas')});
  $('addEffectHint').onclick=()=>{
    document.querySelector('.tabs [data-tab=effects]').click();
    if(media.matches)show('galleryOpen');
    $('search').focus();
  };
  motionButton.addEventListener('click',()=>{if(media.matches)show('motion')});
  document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.addEventListener('click',()=>{
    if(media.matches)show('galleryOpen');
  }));
  document.querySelector('.edit-rail').addEventListener('click',e=>{
    if(media.matches && e.target.closest('button'))show('canvas');
  });
  document.querySelector('.inspector-tabs').addEventListener('click',e=>{
    if(media.matches && e.target.closest('button'))show(e.target.closest('button').dataset.panel==='layers'?'layers':'settings');
  });
  $('compareLine').onpointerdown=e=>{
    e.preventDefault();
    $('compareLine').setPointerCapture(e.pointerId);
  };
  $('compareLine').onpointermove=e=>{
    if(!$('compareLine').hasPointerCapture(e.pointerId))return;
    const r=$('canvas').getBoundingClientRect(), slider=$('comparePosition');
    slider.value=Math.round((e.clientX-r.left)*100/r.width);
    slider.dispatchEvent(new Event('input'));
  };
  const format=$('exportFormat');
  function updateExport() {
    const gif=format.value==='gif', video=format.value==='video';
    $('gifDither').closest('label').hidden=!gif;
    $('exportQuality').closest('label').hidden=gif||format.value==='png';
    $('exportSize').closest('label').hidden=gif;
    $('exportDialog').querySelector('.small').textContent=gif?'可设置长边、帧率与总帧数。GIF 不保留透明度。':video?'无声 WebM，最长边 1200 px。实时录制时请保持窗口在前台。':'按作品比例渲染，最长边 4096 px。';
  }
  format.addEventListener('change',updateExport);
  updateExport();
}

const sample=document.createElement('canvas');
const ctx=sample.getContext('2d',{willReadFrequently:true});
let last=-Infinity;
export function updateMeter(frame,interactive) {
  const now=performance.now();
  if(interactive && now-last<180)return;
  last=now;
  const scale=Math.min(1,192/Math.max(frame.width,frame.height));
  sample.width=Math.max(1,Math.round(frame.width*scale));
  sample.height=Math.max(1,Math.round(frame.height*scale));
  ctx.drawImage(frame,0,0,sample.width,sample.height);
  const a=ctx.getImageData(0,0,sample.width,sample.height).data;
  const bins=Array.from({length:3},()=>new Float32Array(128));
  let sum=0,count=0,peak=1;
  for(let i=0;i<a.length;i+=4){
    const weight=a[i+3]/255;
    if(!weight)continue;
    sum+=(a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722)*weight;
    count+=weight;
    for(let k=0;k<3;k++)peak=Math.max(peak,bins[k][a[i+k]>>1]+=weight);
  }
  $('luma').textContent=count?'亮度均值 '+Math.round(sum/count):'透明';
  const g=$('meter').getContext('2d');
  g.clearRect(0,0,512,112);
  g.globalCompositeOperation='lighter';
  bins.forEach((ch,k)=>{
    g.fillStyle=['#ff594baf','#49e8a791','#5686ffda'][k];
    g.beginPath();g.moveTo(0,112);
    ch.forEach((n,i)=>g.lineTo(i*4,112-108*Math.sqrt(n/peak)));
    g.lineTo(512,112);g.fill();
  });
}
