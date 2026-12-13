// Work directly in the source buffer. None of these processes changes coverage.
const dial = (key, label, value, min = 0, max = 100) => ({key, label, value, min, max, step: 1});
const strength = value => dial('amount', '强度', value);

export const DARKROOM = {
  splitprint: {
    name: '分区染色', cat: '摄影', icon: '◒', desc: '独立染影调和高光，保留中间调',
    color: '#184f65', color2: '#ffb671',
    params: [strength(65), dial('balance', '分界亮度', 51, 10, 90), dial('silver', '去色', 48)]
  },
  contours: {
    name: '等高线印相', cat: '印刷', icon: '≋', desc: '沿亮度分界刻线，叠加纸色',
    color: '#142943', color2: '#ffebbc',
    params: [strength(88), dial('bands', '色阶数量', 9, 3, 30), dial('width', '线宽', 22, 1, 80)]
  },
  infrared: {
    name: '红外假色', cat: '实验', icon: '◈', desc: '将植被与暖色映射到紫红，压暗蓝天',
    params: [strength(85), dial('shift', '洋红偏移', 60), dial('sky', '天空压暗', 65)]
  },
  caustics: {
    name: '水光映射', cat: '摄影', icon: '≈', desc: '交错波面汇聚的明亮水纹，可循环',
    color: '#bafffa', params: [strength(62), dial('scale', '波纹密度', 7, 2, 22),
      dial('focus', '聚焦', 52), dial('speed', '循环圈数', 1, 0, 4)]
  }
};
const fx = (type, params = {}, colors = {}) => ({type, params, ...colors});
const grain = fx('grain', {amount: 8, speed: 0});
export const PRINTS = [
  {name:'潮汐暗房', en:'TIDELINE', cat:'摄影', chain:[fx('splitprint'), grain]},
  {name:'海拔手记', en:'RELIEF MAP', cat:'印刷', chain:[fx('contours'), grain]},
  {name:'绯红行星', en:'FALSE COLOUR', cat:'实验', chain:[fx('infrared'), fx('tone',{contrast:16})]},
  {name:'泳池来信', en:'POOL LIGHT', cat:'摄影', chain:[fx('splitprint',{silver:19}, {color:'#115670',color2:'#a8e7df'}), fx('caustics')]},
  {name:'朱砂拓片', en:'VERMILION', cat:'印刷', chain:[fx('contours',{bands:6,width:40,amount:100},{color:'#9d2117',color2:'#ffdfaf'}),grain]},
  {name:'紫调夜航', en:'NIGHT FERRY', cat:'复古', chain:[fx('tone',{exposure:-.45,contrast:28}),fx('splitprint',{amount:93,balance:37,silver:72},{color:'#382868',color2:'#fa9288'}),grain]}
];

const rgb = hex => hex?.slice(1).match(/../g).map(v => parseInt(v, 16));
export function develop(canvas, effect, time, duration) {
  const {params:p, type} = effect;
  if (!p.amount) return canvas;
  const {width:w, height:h} = canvas;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const frame = ctx.getImageData(0,0,w,h), a = frame.data;
  const low = rgb(effect.color), high = rgb(effect.color2), amount = p.amount / 100;
  const phase = Math.PI * 2 * (time % duration) / duration * Math.round(p.speed || 0);
  const frequency = p.scale * Math.PI / Math.max(w,h);
  const {sin, cos, abs, max, min} = Math;
  for (let y=0, i=0; y<h; y++) {
    const v = y * frequency;
    for (let x=0; x<w; x++, i+=4) {
      if (!a[i+3]) continue;
      const r=a[i], g=a[i+1], b=a[i+2], l=.2126*r+.7152*g+.0722*b, t=l/255;
      if (type==='splitprint') {
        const balance=p.balance/100;
        const z=min(1,max(0,(t-balance)*1.65+.5)), mix=z*z*(3-2*z);
        for(let k=0;k<3;k++) {
          const base=a[i+k]+(l-a[i+k])*p.silver/100;
          const ink=low[k]+mix*(high[k]-low[k]);
          a[i+k]+=amount*(base-a[i+k]+(ink-l)*(.54+.26*abs(2*mix-1)));
        }
      } else if (type==='contours') {
        const z=t*p.bands, distance=abs(z-Math.round(z));
        const line=min(1,max(0,(p.width/200-distance)*18+.5));
        const tone=(.15+.85*Math.floor(z)/p.bands)*(1-line*.87);
        for(let k=0;k<3;k++) a[i+k]+=amount*(low[k]+(high[k]-low[k])*tone-a[i+k]);
      } else if (type==='infrared') {
        const leaves=max(0,g-(r+b)*.5), sky=max(0,b-r)*p.sky/100, pink=p.shift/100;
        a[i]+=amount*((g-r)*.52+leaves*2.3+max(0,r-b)*.56-sky);
        a[i+1]+=amount*(-leaves*.6-(r-b)*.24-sky*.45);
        a[i+2]+=amount*((r-b)*pink+leaves*.65-sky*.8);
      } else {
        const u=x*frequency;
        const wave=sin(u*2+sin(v*2+phase)+phase)+cos(v*1.7+sin(u*1.3-phase)-phase)
          +.54*sin((u+v)*3.1+cos(v-phase));
        const light=amount*(.08+.92/(1+wave*wave*(10+p.focus*1.5)));
        for(let k=0;k<3;k++) a[i+k]+=(255-a[i+k])*light*low[k]/255;
      }
    }
  }
  ctx.putImageData(frame,0,0);
  return canvas;
}
