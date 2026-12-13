const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
fs.mkdirSync('work',{recursive:true});
const server=spawn(process.execPath,['outputs/local-server.cjs'],{env:{...process.env,AFTERIMAGE_PORT:'4197'},windowsHide:true});
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
try{
const p=await b.newPage();
p.on('pageerror',e=>console.log(e.message));
await p.goto('http://127.0.0.1:4197/');
const report=await p.evaluate(async()=>{
const {setBackend,gpuStatus,runEffects}=await import('./gpu.js'),{makeEffect,applyEffect,render}=await import('./engine.js');
const cv=new OffscreenCanvas(800,500),x=cv.getContext('2d',{willReadFrequently:true});
const im=new Image();im.src='demo-photo.jpg';await im.decode();
function frame(mode,types){setBackend(mode);const effects=types.map(t=>makeEffect(t));x.drawImage(im,0,-290,800,1200);
 runEffects(cv,effects,1.3,5,applyEffect);return x.getImageData(0,0,800,500).data}
const deltas={};
for(const type of gpuStatus().types){
 const a=frame('cpu',[type]),b=frame('webgl',[type]);let max=0,sum=0,alpha=0;
 for(let i=0;i<a.length;i++){let diff=Math.abs(a[i]-b[i]);if(i%4===3)alpha+=diff;else{sum+=diff;max=Math.max(max,diff)}}
 deltas[type]=[+(sum/1200000).toFixed(4),max,alpha];
}
const ms={};
for(const mode of ['cpu','webgl']){
 const ts=[];for(let i=0;i<13;i++){const t=performance.now();frame(mode,['tone','film','caustics','tidal']);ts.push(performance.now()-t)}
 ms[mode]=ts.slice(3).sort((a,b)=>a-b)[5];
}
const source=window.afterimage.getProject().layers[0],assets=new Map([[source.src,im]]);
const doc={width:1600,height:800,duration:5,transparent:true,layers:[source]};
const adj={type:'adjustment',id:'adj',x:800,y:400,w:1600,h:800,rotation:0,opacity:100,blend:'source-over',
 brushMask:{disabled:false,invert:false,strokes:[{mode:'hide',radius:.15,opacity:1,hardness:1,points:[{x:.5,y:.5}]}]}};
const checks={};
const pixel=(c,x)=>[...c.getContext('2d').getImageData(x,200,1,1).data];
const original=render({...doc,effects:[]},assets,800,1.3);
for(const target of [source.id,'all','adj']){
 const before=gpuStatus().passes;
 const c=render({...doc,layers:target==='adj'?[source,adj]:[source],effects:[{...makeEffect('cyanotype'),target}]},assets,800,1.3);
 const equal=x=>pixel(c,x).join()===pixel(original,x).join();
 checks[target==='all'?'global':target==='adj'?'adjustment':'layer']={passes:gpuStatus().passes-before,maskedCenter:equal(400),outerChanged:!equal(125)};
}
return {gpu:gpuStatus(),deltas,ms,checks};
});
console.log(report);fs.writeFileSync('work/gpu16.json',JSON.stringify(report,null,2));
if(!report.gpu.passes)throw Error('WebGL unavailable, measured CPU fallback only');
if(!report.checks.adjustment.maskedCenter||Object.values(report.checks).some(c=>!c.passes||!c.outerChanged))throw Error('compositing check failed');
if(Object.values(report.deltas).some(([mean,,alpha])=>mean>1||alpha))throw Error('unexpected channel difference');
}finally{await b.close()}
})().finally(()=>server.kill())
