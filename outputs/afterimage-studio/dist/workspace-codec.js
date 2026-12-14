import {compress,expand} from './compact.js';
const prefix='media-171/', marker='media-revision', key='workspace-v13';
let known=new Map(),revision=null;
function binary(url){
 const head=url.slice(0,url.indexOf(',')+1);
 if(!/^data:[\w./+-]+;base64,$/.test(head))return {url};
 const bytes=atob(url.slice(head.length)),a=new Uint8Array(bytes.length);
 for(let i=0;i<a.length;i++)a[i]=bytes.charCodeAt(i);
 return {head,blob:new Blob([a])};
}
function decode(item){
 if(!item)throw Error('工作区缺少素材');
 if(item.url)return item.url;
 return new Promise((resolve,reject)=>{
  const r=new FileReader();
  r.onload=()=>resolve(item.head+r.result.slice(r.result.indexOf(',')+1));
  r.onerror=()=>reject(r.error);r.readAsDataURL(item.blob);
 });
}
// A single IndexedDB transaction publishes both the history and any changed media.
// A different tab's revision invalidates our local reuse assumptions.
export async function writeWorkspace(db,bundle,serialized){
 const {pool=[],...body}=bundle;
 const raw=serialized??JSON.stringify(body);
 const zipped=typeof CompressionStream==='function'&&typeof DecompressionStream==='function'&&raw.length>8192;
 const data=zipped?await compress(raw):new Blob([raw]);
 const next=new Map(pool),id=crypto.randomUUID(),names=[...next.keys()];
 const changes=new Map();
 for(const [k,url] of next)if(known.get(k)!==url)changes.set(k,binary(url));
 await new Promise((resolve,reject)=>{
  const tx=db.transaction('drafts','readwrite'),s=tx.objectStore('drafts');
  const check=s.get(marker);
  check.onsuccess=()=>{
   const previous=check.result;
   for(const [k,url] of next){
    if(previous?.id===revision&&known.get(k)===url)continue;
    s.put(changes.get(k)||binary(url),prefix+k);
   }
   for(const k of previous?.keys||[])if(!next.has(k))s.delete(prefix+k);
   s.put({id,keys:names},marker);
   s.put({format:171,data,zipped,names,size:new Blob([raw]).size},key);
  };
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 });
 known=next;revision=id;
}
export async function readWorkspace(db){
 const {record,entries,id}=await new Promise((resolve,reject)=>{
  const tx=db.transaction('drafts'),s=tx.objectStore('drafts'),r=s.get(key),m=s.get(marker),entries=[];
  r.onsuccess=()=>{if(r.result?.format===171)for(const name of r.result.names){
   const f=s.get(prefix+name);f.onsuccess=()=>entries.push([name,f.result]);
  }};
  tx.oncomplete=()=>resolve({record:r.result,entries,id:m.result?.id});tx.onabort=()=>reject(tx.error);
 });
 if(record?.format!==171)return record||null;
 const doc=JSON.parse(await (record.zipped?expand(record.data,record.size):record.data.text()));
 const pool=[];
 for(const [name,item] of entries)pool.push([name,await decode(item)]);
 known=new Map(pool);revision=id;
 return {...doc,pool};
}
