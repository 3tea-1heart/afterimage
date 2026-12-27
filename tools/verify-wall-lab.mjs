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

}

test('version wall → lab → both downloads → original selection', {skip:!process.env.CHROME_BIN},async()=>{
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
