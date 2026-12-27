// Optional, image-free settings for ordered pairs of rendered history frames.
const controls={zoom:[50,200,10],turn:[-45,45,20],dx:[-50,50,20],dy:[-50,50,20],
 ink:[0,100,1],glow:[0,100,1],tint:[0,100,1]};
const samePair=(x,y)=>x.a===y.a&&x.b===y.b&&x.ta===y.ta&&x.tb===y.tb;
function cleanPair(raw,ids){
 if(!raw||![raw.a,raw.b].every(id=>ids.has(id)&&id.length<=128)||
    ![raw.ta,raw.tb].every(t=>Number.isFinite(t)&&t>=0&&t<=3600))return null;
 const note={a:raw.a,b:raw.b,ta:raw.ta,tb:raw.tb};
 for(const [key,[min,max,factor]] of Object.entries(controls)){
  const n=raw[key];
  if(!Number.isFinite(n)||n<min||n>max||Math.abs(n*factor-Math.round(n*factor))>1e-6)return null;
  note[key]=Math.round(n*factor)/factor;
 }
 return note;
}
function readPairs(data,ids){
 const result=[];
 if(Array.isArray(data))for(const raw of data.slice(0,100)){
  const note=cleanPair(raw,ids);
  if(note&&!result.some(x=>samePair(x,note)))result.push(note);
 }
 return result;
}

export class HistoryTree{
 labPairs=[];
 findPair(key){return this.labPairs.find(x=>samePair(x,key));}
 rememberPair(key,settings){
  const note=cleanPair({...settings,a:key.a,b:key.b,ta:key.ta,tb:key.tb},new Set(this.nodes.map(n=>n.id)));
  if(!note)throw Error('底片或参数无效，请重新选择');
  const previous=this.findPair(key);
  if(previous&&Object.keys(note).every(k=>previous[k]===note[k]))return false;
  if(!previous&&this.labPairs.length>=100)throw Error('已有 100 组记录，请先在版本墙移除一组');
  this.labPairs=[note,...this.labPairs.filter(x=>x!==previous)];
  return true;
 }
 forgetPair(key){
  const old=this.findPair(key);
  if(!old)return false;
  this.labPairs=this.labPairs.filter(x=>x!==old);
  return true;
 }
 constructor(snapshot,label='初始状态'){this.nodes=[{id:crypto.randomUUID(),parent:null,snapshot,label,created:Date.now(),mark:''}];this.cursor=this.nodes[0].id;this.pending=null;this.preferred={};}
 get current(){return this.nodes.find(n=>n.id===this.cursor)}
 begin(snapshot,label='编辑'){this.capture(snapshot);this.pending={parent:this.cursor,label,id:null};}
 capture(snapshot){if(snapshot===this.current.snapshot)return false;if(!this.pending)this.pending={parent:this.cursor,label:'编辑',id:null};let node=this.pending.id&&this.nodes.find(n=>n.id===this.pending.id);if(!node){node={id:crypto.randomUUID(),parent:this.pending.parent,label:this.pending.label,snapshot,created:Date.now(),mark:''};this.nodes.push(node);this.pending.id=node.id;this.preferred[node.parent]=node.id;}else node.snapshot=snapshot;this.cursor=node.id;return true;}
 finish(snapshot){if(snapshot!==undefined)this.capture(snapshot);this.pending=null;}
 undo(snapshot){this.finish(snapshot);const p=this.current.parent;if(p)this.cursor=p;return this.current.snapshot;}
 redo(snapshot){this.finish(snapshot);const children=this.nodes.filter(n=>n.parent===this.cursor),n=children.find(n=>n.id===this.preferred[this.cursor])||children.at(-1);if(n)this.cursor=n.id;return this.current.snapshot;}
 jump(id,snapshot){this.finish(snapshot);const n=this.nodes.find(n=>n.id===id);if(!n)throw new Error('历史节点不存在');this.cursor=id;if(n.parent)this.preferred[n.parent]=id;return n.snapshot;}
 mark(name){this.current.mark=String(name||'关键节点').slice(0,100);}
 get canUndo(){return !!this.current.parent}get canRedo(){return this.nodes.some(n=>n.parent===this.cursor)}
 toJSON(){return {version:1,nodes:this.nodes,cursor:this.cursor,preferred:this.preferred,...(this.labPairs.length?{labPairs:this.labPairs}:{})};}
 static from(data){if(!data||data.version!==1||!Array.isArray(data.nodes)||!data.nodes.length)throw new Error('历史记录格式无效');const seen=new Set();for(const n of data.nodes){if(!n||typeof n.id!=='string'||seen.has(n.id)||n.parent!==null&&!seen.has(n.parent)||typeof n.snapshot!=='string'||n.snapshot.length>75000000||typeof n.label!=='string')throw new Error('历史分支结构无效');seen.add(n.id);}if(!seen.has(data.cursor)||data.nodes.filter(n=>n.parent===null).length!==1)throw new Error('历史节点无效');for(const n of data.nodes){
 const v=n.filmView;
 if(v!==undefined&&(!v||typeof v!=='object'||!Number.isFinite(v.time)||v.time<0||v.time>3600||
   [v.selected,v.target].some(id=>id!=null&&(typeof id!=='string'||id.length>80))))throw Error('版本的预览位置无效');
 }
 const h=Object.create(HistoryTree.prototype);h.nodes=structuredClone(data.nodes).map(n=>({...n,label:n.label.slice(0,150),mark:String(n.mark||'').slice(0,100)}));h.cursor=data.cursor;h.preferred=data.preferred&&typeof data.preferred==='object'?{...data.preferred}:{};h.pending=null;h.labPairs=readPairs(data.labPairs,seen);return h;}
}
