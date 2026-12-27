// These tests open the exact standalone file, offline, with touch input enabled.
// No personal pictures, device permissions or external network are needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const lab = new URL('../../outputs/afterimage-studio/dist/half-second.html',import.meta.url).href;
const phone = {width:390,height:844};
const narrow = {width:320,height:568};
const landscape = {width:844,height:390};

async function openLab(browser,viewport,t) {
  const ctx = await browser.newContext({
    viewport, isMobile:true, hasTouch:true, deviceScaleFactor:2, acceptDownloads:true,
    offline:true, locale:'zh-CN',
  });
  t.after(()=>ctx.close());
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6500);
  await page.goto(lab);
  await page.waitForFunction(()=>document.getElementById('screen').width===960);
  // WebKit can report maxTouchPoints=0 under emulation. Check the
  // delivered input rather than relying on capability detection.
  await page.evaluate(()=>{
    document.documentElement.dataset.taps='0';
    addEventListener('touchstart',e=>{
      if (e.isTrusted && e.touches.length) document.documentElement.dataset.taps++;
    },{capture:true,passive:true});
  });
  t.after(()=>assert.deepEqual(errors,[]));
  return page;
}

// Scroll only, never force clicks through an overlay. A fixed preview covering
// the import, alignment or download controls must fail the test.
async function reach(page,selector) {
  const target=page.locator(selector);
  await target.evaluate(el=>el.scrollIntoView({block:'end',inline:'nearest'}));
  return target;
}

async function tap(page,selector) {
  await (await reach(page,selector)).tap();
}

async function widthFits(page,selector='html') {
  const [scroll,client]=await page.locator(selector).evaluate(el=>[el.scrollWidth,el.clientWidth]);
  assert.ok(scroll<=client+1,selector+' is too wide: '+scroll+' > '+client);
}

async function source(page,name,color,type='image/png') {
  const data=await page.evaluate(({color,type})=>{
    const c=document.createElement('canvas');
    c.width=360; c.height=480;
    const pen=c.getContext('2d');
    pen.fillStyle=color; pen.fillRect(0,0,c.width,c.height);
    pen.fillStyle='#fcdb8b'; pen.fillRect(20,15,110,50);
    return c.toDataURL(type).split(',')[1];
  },{color,type});
  return {name,mimeType:type,buffer:Buffer.from(data,'base64')};
}

async function selectFile(page,id,file) {
  const chooser=page.waitForEvent('filechooser');
  await tap(page,'#'+id);
  await (await chooser).setFiles(file);
  await page.waitForFunction(()=>!document.getElementById('png').disabled);
}

async function download(page,id,dir) {
  const [file]=await Promise.all([page.waitForEvent('download'),tap(page,'#'+id)]);
  const target=join(dir,id==='png'?'result.png':'card.html');
  await file.saveAs(target);
  assert.equal(await file.failure(),null);
  return target;
}

async function point(page,x,y) {
  const r=await page.locator('#locator').boundingBox();
  assert.ok(r && r.width>80 && r.height>80,'landmarks need space');
  await page.touchscreen.tap(r.x+x*r.width,r.y+y*r.height);
}

for (const engine of [chromium,webkit]) {
  test(engine.name()+' mobile', {timeout:120000}, async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    for (const size of [phone,narrow,landscape]) {
      await t.test(size.width+' × '+size.height+' taps and alignment',async child=>{
        const page=await openLab(browser,size,child);
        await widthFits(page);
        await page.locator('#view').tap();
        assert.equal(await page.locator('html').getAttribute('data-taps'),'1');
        assert.equal(await page.inputValue('#bg'),'0');
        await page.locator('#view').tap();
        assert.equal(await page.inputValue('#bg'),'255');
        await tap(page,'#offsets summary');
        await tap(page,'#match');
        await widthFits(page,'#anchors');
        await point(page,.35,.4);
        await tap(page,'#backPoint');
        assert.match(await page.innerText('#stepTitle'),/^1 \/ 4/);
        await point(page,.35,.4);
        await point(page,.75,.4);
        await point(page,.25,.5);
        await point(page,.65,.5);
        await page.locator('#anchors').waitFor({state:'hidden'});
        assert.ok(Math.abs(Number(await page.inputValue('#dx'))-10)<1.5);
        assert.ok(Math.abs(Number(await page.inputValue('#dy'))+10)<1.5);
        await tap(page,'#undoAlign');
        assert.equal(await page.inputValue('#dx'),'0');
        assert.equal(await page.inputValue('#dy'),'0');
        await tap(page,'#match');
        await page.setViewportSize(size.width===phone.width?landscape:phone);
        await widthFits(page,'#anchors');
        await tap(page,'#cancelPoints');
        await widthFits(page);
      });
    }

    await t.test('file picker → actual download → inspect PNG and reopen offline card',async child=>{
      const page=await openLab(browser,phone,child);
      const dir=await mkdtemp(join(tmpdir(),'half-second-mobile-'));
      child.after(()=>rm(dir,{recursive:true,force:true}));
      const a=await source(page,'下午'+('长名字'.repeat(15))+'.png','#cc2211');
      const b=await source(page,'夜班.jpg','#1122cc','image/jpeg');
      await selectFile(page,'pickA',a);
      await selectFile(page,'pickB',b);
      assert.equal(await page.locator('html').getAttribute('data-taps'),'2');
      assert.equal(await page.innerText('#nameA'),a.name);
      assert.equal(await page.innerText('#nameB'),b.name);
      await widthFits(page);
      const png=await download(page,'png',dir);
      const bytes=await readFile(png);
      assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[360,480]);
      await selectFile(page,'proofFile',png);
      await page.locator('#proof').waitFor();
      await widthFits(page,'#proof');
      assert.match(await page.innerText('#verdict'),/不同的透明度/);
      await page.locator('#proofView').tap();
      assert.equal(await page.inputValue('#proofBG'),'0');
      await tap(page,'#closeProof');
      await selectFile(page,'proofFile',b);
      await page.locator('#proof').waitFor();
      assert.match(await page.innerText('#verdict'),/完全不透明/);
      await tap(page,'#closeProof');
      assert.equal(await page.innerText('#nameA'),a.name);
      const card=await download(page,'html',dir);
      await page.goto(pathToFileURL(card).href);
      await page.waitForFunction(()=>[...document.images].length===2 &&
        [...document.images].every(im=>im.complete && im.naturalWidth===360));
      await widthFits(page);
      assert.equal(await page.locator('script').count(),0);
      assert.ok(await page.locator('img.a').isVisible());
      assert.ok(!await page.locator('img.b').isVisible());
      await page.locator('img.a').tap();
      assert.ok(await page.locator('img.b').isVisible());
      await page.locator('img.b').tap();
      assert.ok(await page.locator('img.a').isVisible());
    });
  });
}
