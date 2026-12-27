// Exercise the shipped editor and lab together. Only the outer test harness is
// generated. No template substitution or test hooks inside the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { HistoryTree } from '../outputs/afterimage-studio/dist/history-tree.js';
import { ProjectSession } from '../outputs/afterimage-studio/dist/project-session.js';

test('pair records follow ordered frames, not labels, snapshots or cursor',()=>{
  const h=new HistoryTree('one');
  const a=h.cursor;
  h.finish('two');
  const b=h.cursor;
  const key={a,b,ta:0,tb:1.25};
  const params={zoom:125.4,turn:-10.25,dx:2.35,dy:-1,ink:37,glow:63,tint:23};
  const original=JSON.stringify(h.nodes);
  assert.equal(h.rememberPair(key,{...params,a:'x',asset:'x'}),true);
  assert.equal(h.rememberPair(key,params),false);
  assert.deepEqual(h.findPair(key),{...key,...params});
  assert.equal(h.findPair({...key,a:b,b:a}),undefined);
  assert.equal(h.findPair({...key,tb:0}),undefined);
  assert.equal(h.current.id,b);
  assert.equal(JSON.stringify(h.nodes),original);
  h.undo();
  const restored=HistoryTree.from(JSON.parse(JSON.stringify(h)));
  assert.equal(restored.cursor,a);
  assert.deepEqual(restored.labPairs,h.labPairs);
  restored.rememberPair(key,{...params,dx:0});
  assert.equal(restored.labPairs.length,1);
  assert.equal(restored.findPair(key).dx,0);
  assert.equal(h.findPair(key).dx,2.35);
  restored.forgetPair(key);
  assert.equal('labPairs' in restored.toJSON(),false);
  assert.deepEqual(HistoryTree.from(restored.toJSON()).labPairs,[]);
});

test('invalid optional notes cannot poison a valid history or displace prior settings',()=>{
  const h=new HistoryTree('one');
  const key={a:h.cursor,b:h.cursor,ta:0,tb:1};
  const params={zoom:50,turn:45,dx:50,dy:-50,ink:100,glow:0,tint:0};
  const note={...key,...params};
  const invalid=[null,{...note,dx:'2'},{...note,zoom:200.01},{...note,turn:0.001},
    {...note,tint:Infinity},{...note,b:'absent'},{...note,ta:NaN}];
  const restored=HistoryTree.from({...h.toJSON(),labPairs:[...invalid,note,note]});
  assert.deepEqual(restored.labPairs,[note]);
  for(const x of invalid)assert.throws(()=>restored.rememberPair(x||key,x));
  assert.deepEqual(restored.labPairs,[note]);
  for(let tb=2;tb<=100;tb++)restored.rememberPair({...key,tb},params);
  assert.throws(()=>restored.rememberPair({...key,tb:101},params),/100/);
  assert.ok(restored.rememberPair(key,{...params,ink:1}));
  assert.equal(restored.labPairs.length,100);
});

test('a note alone prompts before closing even with an unchanged canvas',async()=>{
  let prompts=0;
  const s=new ProjectSession({restore:async()=>{},changed(){},capture:()=>({snapshot:'one'}),
    beforeClose:async()=>{prompts++;return false}});
  await s.open('one');
  s.entries[0].pairDirty=true;
  await s.close(s.active);
  assert.equal(prompts,1);
  assert.equal(s.entries.length,1);
});

const dist = fileURLToPath(new URL('../outputs/afterimage-studio/dist/',import.meta.url));
async function exercise() {
  const host = document.querySelector('iframe');
  const editor = host.contentWindow;
  const doc = host.contentDocument;
  const find = selector => doc.querySelector(selector);
  function check(ok, msg) { if (!ok) throw Error(msg); }
  async function until(fn,why) {
    for (let i=0;i<400;i++) {
      const result = fn();
      if (result) return result;
      await new Promise(r=>setTimeout(r,50));
    }
    throw Error(why+' / '+(find('#filmLab [role=status]')?.textContent || find('#toast')?.textContent || ''));
  }
  const preset = await until(()=>find('.preset-card'),'initial recipe list');
  preset.click();
  find('#wallOpen').click();
  const boxes = [...doc.querySelectorAll('#filmWall input[type=checkbox]')];
  check(boxes.length >= 2,'missing initial or current version');
  const first = boxes.at(-1), last = boxes[0];
  const selected = [first,last].map(box=>box.closest('article').dataset.version);
  first.click();
  check(find('#filmPairLab').disabled,'single selection');
  last.click();
  check(!find('#filmPairLab').disabled,'double selection');
  check(first.closest('article').dataset.frame.startsWith('A'),'first selection as A');
  check(last.closest('article').dataset.frame.startsWith('B'),'second selection as B');
  const names = [first,last].map(box=>box.closest('label').querySelector('strong').textContent);
  find('#filmPairLab').click();
  const frame = await until(()=>find('#filmLab iframe:not([hidden])'),'embedded lab');
  const lab = frame.contentDocument;
  const get = id=>lab.getElementById(id);
  check(get('nameA').textContent===names[0] && get('nameB').textContent===names[1],'pair order');
  check(frame.clientWidth>220 && frame.clientHeight>250,'usable lab viewport');
  check(lab.documentElement.scrollWidth<=frame.clientWidth+2,'lab horizontal overflow');
  check(lab.querySelector('header').hidden && lab.querySelector('footer').hidden,'embedded controls');
  const settings={zoom:110.2,turn:2.5,dx:1.25,dy:-3.5,ink:42,glow:57,tint:32};
  const edit=(id,n)=>{
    get(id).value=n;
    get(id).dispatchEvent(new frame.contentWindow.Event('input'));
  };
  const matches=page=>Object.entries(settings).every(([id,n])=>Number(page.getElementById(id).value)===n);
  check(!get('recordPanel').hidden && !get('recordPair').disabled,'record button');
  const beforeRecord=editor.afterimage.history();
  for(const [id,n] of Object.entries(settings))edit(id,n);
  get('recordPair').click();
  const history=editor.afterimage.history();
  check(history.labPairs?.length===1 && history.cursor===beforeRecord.cursor &&
    history.nodes.length===beforeRecord.nodes.length,'metadata only / '+get('recordStatus').textContent);
  check(find('.project-tab.active button').textContent.includes('•'),'unsaved marker');
  edit('turn',-12);
  get('recallPair').click();
  check(matches(lab),'restore explicit settings');
  get('swap').click();
  check(get('recordPair').disabled,'reverse must not overwrite');
  get('swap').click();
  get('recallPair').click();
  check(matches(lab),'original sources restored');
  // Read the exact Blobs handed to the editor download anchor in this fresh profile.
  const saved = new Map();
  const original = editor.HTMLAnchorElement.prototype.click;
  editor.HTMLAnchorElement.prototype.click = function(){
    if (!this.download) return original.call(this);
    saved.set(this.download,fetch(this.href).then(r=>r.blob()));
  };
  try {
    get('png').click();
    const png = await until(()=>saved.get('half-second.png'),'PNG download');
    const bitmap = await createImageBitmap(png);
    check(bitmap.width>0 && bitmap.height>0 && Math.max(bitmap.width,bitmap.height)<=2048,'PNG size');
    bitmap.close();
    get('html').click();
    const file = await until(()=>saved.get('half-second-card.html'),'card download');
    const card = new DOMParser().parseFromString(await file.text(),'text/html');
    check(card.images.length===2 && card.images[0].src!==card.images[1].src,'two distinct renders');
    check(!card.scripts.length,'script-free card');
  } finally { editor.HTMLAnchorElement.prototype.click = original; }
  find('#filmLab .filmClose').click();
  await until(()=>!find('#filmLab'),'close lab');
  check(find('#filmWall').open && first.checked && last.checked,'selection after close');
  check([first,last].every((box,i)=>box.closest('article').dataset.version===selected[i]),'original nodes');
  find('#filmPairLab').click();
  const again=await until(()=>find('#filmLab iframe:not([hidden])'),'same pair');
  check(matches(again.contentDocument),'reuse on direct reopen');
  again.contentDocument.getElementById('demo').click();
  check(again.contentDocument.getElementById('recordPair').disabled,'demo cannot overwrite pair');
  find('#filmLab .filmClose').click();
  await until(()=>!find('#filmLab'),'back to wall');
  find('#filmDiff').click();
  const open = find('#filmCompare .filmModes button:last-child');
  check(open.textContent==='送入半秒','comparison route');
  open.click();
  find('#filmLab .filmClose').click();
  await until(()=>!find('#filmLab'),'cancel rendering');
  check(find('#filmCompare').open,'comparison after cancel');
  find('#filmCompare .filmClose').click();
  await until(()=>!find('#filmCompare'),'close comparison');
  find('#filmAuthor').click();
  const form=find('#filmRecipe form');
  form.elements.namedItem('name').value='底片 01';
  form.elements.namedItem('strength').value='0';
  form.requestSubmit();
  await until(()=>!find('#filmRecipe'),'save favorite');
  find('#filmTransfer').click();
  check(find('#packSubmit').disabled,'no implicit export');
  find('#packAll').click();
  let captured;
  editor.HTMLAnchorElement.prototype.click=function(){captured=fetch(this.href).then(r=>r.text());};
  try {
    find('#packSubmit').click();
    await until(()=>captured,'export author recipes');
  } finally {editor.HTMLAnchorElement.prototype.click=original;}
  const pack=JSON.parse(await captured);
  check(pack.recipes[0].name==='底片 01' && pack.recipes[0].strength===0,'recipe and strength');
  check(!JSON.stringify(pack).includes('demo-photo.jpg'),'asset omitted');
  const key='afterimage-recipes', storage=editor.localStorage, before=storage.getItem(key);
  async function read(raw) {
    const input=find('#packFile');
    const files=new editor.DataTransfer();
    files.items.add(new editor.File([raw],'samples.json',{type:'application/json'}));
    input.files=files.files;
    input.dispatchEvent(new editor.Event('change'));
    await until(()=>!find('#packOpen').disabled,'reading pack');
  }
  await read(JSON.stringify(pack));
  check(find('#packSubmit').disabled && find('.packOutcome').textContent.includes('跳过'),'same settings');
  await read('not JSON');
  check(storage.getItem(key)===before && find('#packSubmit').disabled,'bad input did not write');
  pack.recipes[0].strength=55;
  await read(JSON.stringify(pack));
  check(find('.packOutcome').textContent.includes('另存为'),'non-destructive preview');
  check(storage.getItem(key)===before,'confirmation required');
  find('#packSubmit').click();
  await until(()=>!find('#recipeTransfer'),'import confirmed');
  check(JSON.parse(storage.getItem(key)).length===2,'two separate versions');
  find('#filmWall .filmClose').click();
  await until(()=>!find('#filmWall'),'close wall');
  find('#packShortcut').click();
  await read(JSON.stringify({...pack,recipes:[{...pack.recipes[0],name:'new'}]}));
  storage.setItem(key,'[]');
  find('#packSubmit').click();
  check(storage.getItem(key)==='[]' && find('#recipeTransfer [role=status]').textContent.includes('其他页面'),'stale tab');
  find('#recipeTransfer').close();
  await until(()=>!find('#recipeTransfer'),'close transfer');

  let projectFile;
  editor.HTMLAnchorElement.prototype.click=function(){
    if(this.download?.endsWith('.aiz'))projectFile=fetch(this.href).then(r=>r.blob());
    else return original.call(this);
  };
  try {
    find('#exportOpen').click();
    find('#exportFormat').value='aiz';
    find('#doExport').click();
    const exported=await until(()=>projectFile,'download AIZ');
    await until(()=>!find('#doExport').disabled,'finish AIZ');
    if(find('#exportDialog').open)find('#exportDialog').close();
    const projectBefore=editor.afterimage.projects().active;
    const input=find('#projectFile'),files=new editor.DataTransfer();
    files.items.add(new editor.File([exported],'pair.aiz',{type:'application/octet-stream'}));
    input.files=files.files;
    input.dispatchEvent(new editor.Event('change'));
    await until(()=>editor.afterimage.projects().active!==projectBefore,'open AIZ');
  } finally { editor.HTMLAnchorElement.prototype.click=original; }
  check(editor.afterimage.history().labPairs?.length===1,'note round trip');
  find('#wallOpen').click();
  check(!find('#filmNotes').hidden,'list available without choosing frames');
  find('#filmNotes').click();
  find('#filmNotesList .filmPrimary').click();
  const fromFile=await until(()=>find('#filmLab iframe:not([hidden])'),'recorded frames');
  check(matches(fromFile.contentDocument),'AIZ settings recovered');
  let regenerated;
  editor.HTMLAnchorElement.prototype.click=function(){
    if(this.download==='half-second.png')regenerated=fetch(this.href).then(r=>r.blob());
    else return original.call(this);
  };
  try {
    fromFile.contentDocument.getElementById('png').click();
    const after=await until(()=>regenerated,'re-export restored PNG');
    const before=await saved.get('half-second.png');
    const x=new Uint8Array(await before.arrayBuffer()),y=new Uint8Array(await after.arrayBuffer());
    check(x.length===y.length && x.every((v,i)=>v===y[i]),'same PNG bytes after AIZ reopen');
  } finally {editor.HTMLAnchorElement.prototype.click=original;}
  find('#filmLab .filmClose').click();
  await until(()=>!find('#filmLab')&&!find('#filmNotesList'),'return after file');
  find('#filmNotes').click();
  const actions=()=>find('#filmNotesList .filmActions');
  actions().lastElementChild.click();
  actions().firstElementChild.click();
  check(editor.afterimage.history().labPairs.length===1,'cancel removal');
  actions().lastElementChild.click();
  actions().lastElementChild.click();
  check(!editor.afterimage.history().labPairs && find('#filmNotes').hidden,'remove confirmed');
  find('#filmWall .filmClose').click();
  await until(()=>!find('#filmWall'),'close after removing note');
  const unsaved=()=>find('.project-tab.active [role=tab]').textContent.endsWith(' •');
  check(unsaved(),'record removal requires saving');
  let json;
  editor.HTMLAnchorElement.prototype.click=function(){
    if(this.download?.endsWith('.json'))json=fetch(this.href).then(r=>r.json());
    else return original.call(this);
  };
  try {
    find('#saveProject').click();
    const data=await until(()=>json,'manual JSON save');
    check(!data.history.tree.labPairs,'no stale record in JSON');
    await until(()=>!unsaved(),'manual save clears marker');
    const tabs=doc.querySelectorAll('.project-tab [role=tab]');
    tabs[0].click();
    await until(()=>editor.afterimage.history().labPairs?.length===1 && find('.project-tab [role=tab]')?.getAttribute('aria-selected')==='true','original project still has its note');
    check(unsaved(),'second project save does not clear first marker');
  } finally {editor.HTMLAnchorElement.prototype.click=original;}

}

test('version wall → lab → AIZ reopen → identical PNG and separate project saves', {skip:!process.env.CHROME_BIN},async()=>{
  const profile = await mkdtemp(join(tmpdir(),'wall-test-'));
  const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml',
    '.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
  let done;
  const result = new Promise(resolve=>{done=resolve});
  const server = createServer(async (req,res)=>{
    try {
      const url = new URL(req.url,'http://localhost');
      if (url.pathname==='/result') {
        res.end('ok');
        done(url.searchParams.get('status'));
        return;
      }
      if (url.pathname==='/') {
        res.setHeader('Content-Type','text/html; charset=utf-8');
        res.end(`<!doctype html><iframe src="/index.html" width="390" height="844"></iframe>
          <script>function report(status){fetch('/result?status='+encodeURIComponent(status))}
          window.onload=()=> (${exercise.toString()})().then(()=>report('pass'),e=>report(String(e)));
          </script>`);
        return;
      }
      const file = resolve(dist,'.'+decodeURIComponent(url.pathname));
      if (!file.startsWith(resolve(dist)+sep)) throw Error();
      const bytes = await readFile(file);
      res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
      res.end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const chrome = spawn(process.env.CHROME_BIN,['--headless','--disable-gpu','--no-first-run',
    '--disable-background-networking','--user-data-dir='+profile,'--window-size=1100,1000',
    'http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'});
  const exited = once(chrome,'exit');
  const timer = setTimeout(()=>done('timeout'),90000);
  try {
    const status = await Promise.race([result,exited.then(()=> 'Chrome exited early')]);
    assert.equal(status,'pass');
  } finally {
    clearTimeout(timer);
    chrome.kill();
    server.close();
    server.closeAllConnections();
    await exited.catch(()=>{});
    await rm(profile,{recursive:true,force:true,maxRetries:5});
  }
});
