import {RASTER,raster} from './raster-lab.js';
import {PRESS,printFrame} from './press.js';
import {makeEffect} from './engine.js';
import {kineticCPU,KINETIC} from './kinetic.js';
import {gpuStatus,setBackend} from './gpu.js';

export function motionProofs(pane,source,isPlaying){
  const gallery=document.createElement('div');
  gallery.className='motion-proofs';
  pane.querySelector('[data-motion-fx]').before(gallery);
  const still=document.createElement('canvas');
  still.width=192;still.height=112;
  const scale=Math.max(still.width/source.width,still.height/source.height);
  const w=source.width*scale,h=source.height*scale;
  still.getContext('2d').drawImage(source,(192-w)/2,(112-h)/2,w,h);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  for(const type of [...Object.keys(RASTER),...Object.keys(PRESS).filter(k=>k!=='remap'),...Object.keys(KINETIC)]){
    const tile=pane.querySelector('[data-motion-fx="'+type+'"]'),effect=makeEffect(type);
    gallery.append(tile);
    const c=document.createElement('canvas');
    c.width=192;c.height=112;tile.prepend(c);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const frame=t=>{
      ctx.clearRect(0,0,192,112);ctx.drawImage(still,0,0);
      (RASTER[type]?raster:PRESS[type]?printFrame:kineticCPU)(c,effect,t,3);
    };
    frame(0);
    let id,last;
    function loop(t){
      if(!tile.isConnected||pane.hidden||reduce.matches||!tile.matches(':hover,:focus-visible')){id=null;return}
      if(!isPlaying()&&(!last||t-last>=75)){last=t;frame(t/1000)}
      id=requestAnimationFrame(loop);
    }
    const start=()=>{if(!id&&!reduce.matches)id=requestAnimationFrame(loop)};
    tile.onpointerenter=start;tile.onfocus=start;
    tile.onpointerleave=tile.onblur=()=>{cancelAnimationFrame(id);id=null;frame(0)};
  }
}

export function renderSettings(dialog){
  const status=gpuStatus(),section=document.createElement('section');
  section.innerHTML='<label>效果计算<select id="backend"><option value="auto">自动 · 优先硬件加速</option><option value="webgl">WebGL 2 · 含软件设备</option><option value="cpu">CPU · 兼容模式</option></select></label><p></p><p>11 种效果支持加速。小图和不支持的效果自动使用 CPU。K 笔刷蒙版 · I / O 设置循环起止。</p>';
  dialog.querySelector('h2').after(section);
  section.querySelector('p').textContent=(status.disabled?'已回退 CPU · '+status.disabled:status.renderer||'按需初始化 WebGL 2')+' · 本页累计 '+status.passes+' 次着色器处理';
  const select=section.querySelector('select');
  select.value=status.preference;
  return ()=>{
    setBackend(select.value);
    try{localStorage.setItem('afterimage-backend',select.value)}catch{}
  };
}
