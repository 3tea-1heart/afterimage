import {validateFilm} from './film.js';
import {layouts} from './sheets.js';
import {NET} from './dialup.js';
import {validFoundry} from './foundry.js';
import {validLab} from './ink-lab.js';
import {FORMS,MOVES} from './poster.js';
import {LETTERS,DECALS} from './millennium.js';
import {validMap} from './press.js';
import {validBrushMask} from './brush-mask.js';
import {validQuad} from './perspective.js';
import {normalizeObjectConfig} from './object-config.js';
import {EFFECTS} from './engine.js';
export function validateProject(v){
 const fail=s=>{throw new Error(s)},color=/^#[0-9a-f]{6}$/i,id=/^[a-zA-Z0-9_-]{1,80}$/;
 const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
 if(!v||v.app!=='afterimage-studio'||v.version!==1)fail('不是受支持的余像工程');
 if(!Number.isInteger(v.width)||!Number.isInteger(v.height)||!num(v.width,16,4096)||!num(v.height,16,4096))fail('画幅尺寸无效');
 if(typeof v.title!=='string'||v.title.length>300||typeof v.recipe!=='string'||v.recipe.length>100)fail('工程名称无效');
 if(!Array.isArray(v.layers)||v.layers.length>60||!Array.isArray(v.effects)||v.effects.length>40)fail('工程图层或效果超出限制');
 if(!color.test(v.background)||!num(v.duration,1,30)||typeof v.transparent!=='boolean')fail('工程设置无效');
 if(v.workArea!==undefined){const a=v.workArea;if(!a||!num(a.start,0,v.duration)||!num(a.end,0,v.duration)||a.end-a.start<.049)fail('工作区间无效')}
 if(v.guides!==undefined&&(typeof v.guides!=='string'||!Object.hasOwn(layouts,v.guides))||v.safeMargin!==undefined&&typeof v.safeMargin!=='boolean')fail('分栏参数无效');
 if(v.fxMask!==undefined&&!validBrushMask(v.fxMask))fail('全图效果蒙版无效');
 const ids=new Set();
 for(const l of v.layers){
  if(!l||!['image','text','sticker','shape','adjustment'].includes(l.type)||!id.test(l.id)||ids.has(l.id))fail('图层类型或标识无效');ids.add(l.id);
  if(typeof l.name!=='string'||l.name.length>300)fail('图层名称无效');
  if(!num(l.x,-32768,32768)||!num(l.y,-32768,32768)||!num(l.w,1,32768)||!num(l.h,1,32768)||!num(l.rotation,-360,360)||!num(l.opacity,0,100)||!num(l.shadow??0,0,100))fail('图层参数无效');
  if(!['source-over','multiply','screen','overlay','soft-light','difference','lighter'].includes(l.blend))fail('混合模式无效');
  if(l.filmstrip!==undefined){
   const s=l.filmstrip;
   if(l.type!=='image'||!s||![s.w,s.h,s.cols,s.count].every(n=>Number.isInteger(n)&&n>=1)||s.w>640||s.h>640||s.count>90||s.cols>10||!num(s.length,.001,30))fail('动态片段无效');
  }
  if(!validFoundry(l))fail('艺术字工厂参数无效');
  if(!validLab(l))fail('迁移或液化参数无效');
  if(l.lettering!==undefined&&(l.type!=='text'||typeof l.lettering!=='string'||!Object.hasOwn(LETTERS,l.lettering)))fail('艺术字样式无效');
  for(const [field,choices] of [['envelope',FORMS],['textMotion',MOVES]]){
   if(l[field]!==undefined&&(l.type!=='text'||typeof l[field]!=='string'||!Object.hasOwn(choices,l[field])))fail('排版选项无效');
  }
  if(l.direction!==undefined&&!num(l.direction,-180,180)||l.bend!==undefined&&!num(l.bend,-100,100)||l.cycles!==undefined&&(!Number.isInteger(l.cycles)||!num(l.cycles,1,6)))fail('艺术字参数无效');
  if(l.depth!==undefined&&!num(l.depth,0,28))fail('立体厚度无效');
  if(l.badge!==undefined&&(!NET[l.decal]?.[3]||typeof l.badge!=='string'||l.badge.length>60))fail('徽章文字无效');
  if(l.type==='shape'&&l.animate!==undefined&&typeof l.animate!=='boolean')fail('贴片动态无效');
  if(l.decal!==undefined&&(l.type!=='shape'||typeof l.decal!=='string'||!Object.hasOwn(DECALS,l.decal)))fail('贴纸样式无效');
  if(l.fontFamily!==undefined&&(typeof l.fontFamily!=='string'||!/^[\w\u3400-\u9fff .-]{1,80}$/.test(l.fontFamily)))fail('字体名称无效');
  if(l.psFont!==undefined&&(typeof l.psFont!=='string'||!/^[\w.-]{1,80}$/.test(l.psFont)))fail('字体标识无效');
  if(l.italic!==undefined&&typeof l.italic!=='boolean')fail('文字倾斜无效');
  if(l.mask!==undefined){const m=l.mask;if(!m||!['none','ellipse','rect'].includes(m.type)||!num(m.x,-100,200)||!num(m.y,-100,200)||!num(m.w,1,200)||!num(m.h,1,200)||!num(m.feather,0,200)||typeof m.invert!=='boolean')fail('蒙版参数无效')}
  if(l.timing!==undefined){const z=l.timing;if(!z||!num(z.start,0,30)||!num(z.end,0,30)||z.end-z.start<.049||!num(z.fadeIn,0,30)||!num(z.fadeOut,0,30))fail('时间片段无效');for(const k of ['sourceStart','sourceEnd'])if(z[k]!==undefined&&!num(z[k],-30,60))fail('片段源时间无效')}
  if(l.motion!==undefined){const m=l.motion;if(!m||typeof m.enabled!=='boolean'||!num(m.dx,-4096,4096)||!num(m.dy,-4096,4096)||!num(m.rotation,-360,360)||!num(m.scale,10,300))fail('运动参数无效')}
  if(l.keyframes!==undefined){if(!Array.isArray(l.keyframes)||l.keyframes.length>60)fail('关键帧数量无效');
   for(const k of l.keyframes){if(!k||!num(k.t,0,30)||!num(k.x,-32768,32768)||!num(k.y,-32768,32768)||!num(k.rotation,-360,360)||!num(k.scale,10,3000)||!num(k.opacity,0,100))fail('关键帧参数无效');if(k.ease!==undefined&&!['smooth','linear','hold','easeIn','easeOut','sine'].includes(k.ease))fail('关键帧缓动无效')}}
  if(l.align!==undefined&&!['left','center','right'].includes(l.align)||l.wrap!==undefined&&typeof l.wrap!=='boolean'||l.lineHeight!==undefined&&!num(l.lineHeight,.5,3))fail('文字排版参数无效');
  if(l.glow!==undefined&&!num(l.glow,0,100)||l.textScaleX!==undefined&&!num(l.textScaleX,.2,3)||l.glowColor!==undefined&&!color.test(l.glowColor))fail('文字材质无效');
  if(l.groupId!==undefined&&!id.test(l.groupId))fail('分组标识无效');
  if(l.crop!==undefined&&(!l.crop||!num(l.crop.x,0,100)||!num(l.crop.y,0,100)||!num(l.crop.zoom,1,5)))fail('框内裁切参数无效');
  if(l.fit!==undefined&&!['cover','stretch'].includes(l.fit))fail('图片适配方式无效');
  if(l.player!==undefined){const m=l.player;if(l.type!=='image'||!m||typeof m.title!=='string'||m.title.length>300||typeof m.artist!=='string'||m.artist.length>300||!['cloud','charcoal','rose'].includes(m.theme)||!color.test(m.accent)||!num(m.progress,0,1)||!num(m.duration,0,86400)||!num(m.volume,0,1)||typeof m.loop!=='boolean'||m.audio!==undefined&&(typeof m.audio!=='string'||m.audio.length>22000000||!/^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(m.audio)))fail('音乐播放组件参数无效');}
  if(l.fxMask!==undefined&&!validBrushMask(l.fxMask))fail('效果蒙版无效');
  if(l.brushMask!==undefined&&!validBrushMask(l.brushMask))fail('笔刷蒙版无效');
  if(l.quad!==undefined&&!validQuad(l.quad))fail('透视四角无效或交叉');
  const selection=a=>a&&(a.feather===undefined||num(a.feather,0,200))&&(a.sourceSide===undefined||num(a.sourceSide,1,200000))&&['rect','ellipse'].includes(a.type)&&['x0','y0','x1','y1'].every(k=>num(a[k],0,1))&&typeof a.invert==='boolean';
  if(l.selection!==undefined&&!selection(l.selection))fail('选区无效');
  if(l.paint!==undefined){if(l.type!=='image'||!Array.isArray(l.paint)||l.paint.length>200)fail('绘画笔触无效');for(const z of l.paint)if(!z||!['paint','erase','mosaic','gradient','fill','clear'].includes(z.tool)||z.tool==='gradient'&&(!color.test(z.end)||!['linear','radial','fade'].includes(z.style)||z.points?.length!==2)||!num(z.radius,.00001,.5)||!num(z.hardness,0,1)||!num(z.opacity,0,1)||!color.test(z.color)||!num(z.block,.001,.5)||!Array.isArray(z.points)||!z.points.length||z.points.length>4096||z.points.some(p=>!num(p.x,0,1)||!num(p.y,0,1))||z.selection!==undefined&&!selection(z.selection))fail('绘画笔触参数无效');}
  if(l.heals!==undefined){if(l.type!=='image'||!Array.isArray(l.heals)||l.heals.length>500)fail('修复笔触无效');for(const h of l.heals)if(!h||!num(h.x,0,1)||!num(h.y,0,1)||!num(h.r,.00001,.5)||!num(h.strength,0,1)||typeof h.auto!=='boolean'||!['heal','clone'].includes(h.mode)||!h.auto&&(!num(h.sx,0,1)||!num(h.sy,0,1)))fail('修复笔触参数无效');}
  if(l.type==='image'){if(typeof l.src!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(l.src))fail('工程只接受内嵌图片');}
  else if(!color.test(l.color))fail('图层颜色无效');
  if(l.type==='text'||l.type==='sticker'){
   if(typeof l.content!=='string'||l.content.length>10000||!num(l.fontSize,8,600)||!['sans-serif','serif','monospace'].includes(l.font)||![400,500,600,700,800,900].includes(l.weight))fail('文字参数无效');
   if(!['normal','circle'].includes(l.layout)||typeof l.animate!=='boolean'||!num(l.stroke??0,0,20)||!color.test(l.strokeColor||'#17231e'))fail('文字样式无效');
  }
  if(l.type==='shape'&&!['rect','circle','line'].includes(l.shape))fail('形状类型无效');
 }
 const effectIds=new Set();
 for(const e of v.effects){
  const spec=e&&EFFECTS[e.type];if(!spec||!id.test(e.id)||effectIds.has(e.id))fail('效果标识无效');effectIds.add(e.id);if(!validateFilm(e,spec))fail('配方强度数据无效');
  if(typeof e.enabled!=='boolean'||(e.target!=='all'&&!ids.has(e.target)))fail('效果作用范围无效');
  if(e.map!==undefined&&!validMap(e.map))fail('换色方案无效');
  for(const p of spec.params)if(!num(e.params?.[p.key],p.min,p.max))fail('效果参数超出范围');
  if(spec.color&&!color.test(e.color)||spec.color2&&!color.test(e.color2))fail('效果颜色无效');
 }
 if(v.objectStudio!==undefined){if(!v.objectStudio||typeof v.objectStudio!=='object')fail('物件设置无效');v.objectStudio=normalizeObjectConfig(v.objectStudio)}
 return v;
}
