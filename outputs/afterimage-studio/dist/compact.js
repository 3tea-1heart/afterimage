// Compression is lossless. Keep the ordinary JSON interchange format independent.
export async function compress(text){
 const input=new Blob([text]);
 if(typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return input;
 return new Response(input.stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
export async function expand(blob,maxBytes){
 if(typeof DecompressionStream!=='function')throw Error('此设备不支持解压，请在新版浏览器中打开');
 const reader=blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const chunks=[];let size=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>maxBytes)throw Error('解压后的工程超过限制');
   chunks.push(value);
  }
 }finally{await reader.cancel().catch(()=>{})}
 return new Blob(chunks).text();
}
export const limit=70*1024*1024;
export async function smallFile(doc){
 if(typeof CompressionStream!=='function')throw Error('当前浏览器不支持紧凑工程，请使用保存工程');
 const seen=new Map(),layers=doc.layers.map((l,i)=>{
  if(l.type!=='image')return l;
  if(!seen.has(l.src)){seen.set(l.src,i);return l}
  return {...l,src:{fromLayer:seen.get(l.src)}};
 });
 const raw=JSON.stringify({...doc,layers});
 if(new Blob([raw]).size>limit)throw Error('工程数据过多，请减小素材或历史大小');
 return compress(raw);
}
export async function readSmall(file){
 const doc=JSON.parse(await expand(file,limit));
 if(!Array.isArray(doc.layers)||doc.layers.length>60)throw Error('紧凑工程图层无效');
 doc.layers.forEach((l,i)=>{
  if(l.type!=='image'||typeof l.src==='string')return;
  const key=l.src?.fromLayer;
  if(!Number.isInteger(key)||key<0||key>=i||doc.layers[key].type!=='image'||typeof doc.layers[key].src!=='string')
   throw Error('紧凑工程素材引用无效');
  l.src=doc.layers[key].src;
 });
 return doc;
}
