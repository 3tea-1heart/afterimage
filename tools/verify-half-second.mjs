import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../outputs/afterimage-studio/dist/half-second.html', import.meta.url),'utf8');
const source = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const {compose, fit, placement, postcard, registerPoints, alphaReport} = new Function(source + '\nreturn {compose, fit, placement, postcard, registerPoints, alphaReport};')();

function pixel(a,b,x=.5,y=.5) {
  const result = new Uint8ClampedArray(4);
  const clashes = compose([a,a,a,255],[b,b,b,255],result,x,y);
  const [r,g,blue,alpha] = result;
  const dark = Math.round(r*alpha/255);
  return {dark, light:dark+255-alpha, clashes, grey:r===g && g===blue, alpha};
}

test('all 65,536 balanced grey pairs recover both requested tones', () => {
  for (let a=0; a<256; a++) for (let b=0; b<256; b++) {
    const p = pixel(a,b);
    assert.equal(p.clashes,0);
    assert.equal(p.dark,Math.round(b*.5));
    assert.equal(p.light,Math.round((255+a)*.5));
    assert.ok(p.grey);
  }
});

test('full contrast projects only inverted pairs onto their midpoint', () => {
  for (let a=0; a<256; a++) for (let b=0; b<256; b++) {
    const p = pixel(a,b,1,1);
    assert.equal(p.clashes,Number(b>a));
    assert.equal(p.light,b>a ? Math.round((a+b)/2) : a);
    assert.equal(p.dark,b>a ? Math.round((a+b)/2) : b);
  }
});

test('zero coverage and zero gains are transparent without stale RGB', () => {
  const result = new Uint8ClampedArray(8).fill(255);
  compose(result.slice(),new Uint8ClampedArray(8),result,1,1);
  assert.ok(result.every(x=>x===0));
  assert.equal(pixel(17,236,0,0).alpha,0);
});

test('red, green and blue produce the expected luma on black', () => {
  const b = [255,0,0,255,0,255,0,255,0,0,255,255];
  const out = new Uint8ClampedArray(12);
  assert.equal(compose(b,b,out,0,1),0);
  assert.deepEqual([out[3],out[7],out[11]],[54,182,19]);
});

test('invalid buffers and gains fail early', () => {
  assert.throws(()=>compose([],[],[1],0,0),RangeError);
  assert.throws(()=>compose([1],[1],[1],0,0),RangeError);
  for (const bad of [NaN,1.1,-.1,Infinity]) assert.throws(()=>compose([],[],[],bad,.5),RangeError);
});

test('image size and B alignment scale together at preview and export', () => {
  assert.deepEqual(fit(1280,720,2048),[1280,720]);
  assert.deepEqual(fit(3000,4000,2048),[1536,2048]);
  assert.deepEqual(fit(1,10000,960),[1,960]);
  assert.deepEqual(placement(400,300,100,200,1,0,0),[0,-250,400,800]);
  const args = [1200,800,1.25,.17,-.12];
  const rect = placement(800,600,...args);
  assert.deepEqual(rect.map(n=>n*2),placement(1600,1200,...args));
});

test('postcard has two embedded frames, no script and no external fetches', () => {
  const png = 'data:image/png;base64,AA==';
  const card = postcard(png,png);
  assert.equal(card.split(png).length,3);
  assert.ok(card.includes('input:checked') && card.includes('for="switch"'));
  assert.ok(!/https?:|<script|<iframe/i.test(card));
  assert.throws(()=>postcard(png,png+'"><script>'));
});

test('UI script parses and all static element references resolve uniquely', () => {
  const ui = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  new Function(source + '\n' + ui);
  const ids = [...html.split('<script id="core">')[0].matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for (const [,id] of ui.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id),id);
});

test('two-point registration recovers rotated, translated landscape and portrait pairs', () => {
  for (const [w,h] of [[1600,900],[900,1600],[800,800]]) {
    for (const zoom of [.5,.8,1,1.25,2]) for (const turn of [-45,-27,0,13,45]) {
      const angle=turn*Math.PI/180, dx=.047,dy=-.065;
      const b=[[w*.42,h*.46],[w*.6,h*.54]];
      const a=b.map(([x,y])=>[
        w*(.5+dx)+zoom*((x-w/2)*Math.cos(angle)-(y-h/2)*Math.sin(angle)),
        h*(.5+dy)+zoom*((x-w/2)*Math.sin(angle)+(y-h/2)*Math.cos(angle))
      ]);
      const result=registerPoints([...a,...b],w,h);
      for (const [key,value] of Object.entries({zoom:zoom*100,turn,dx:dx*100,dy:dy*100}))
        assert.ok(Math.abs(result[key]-value)<1e-7,key);
    }
  }
});

test('registration rejects implausible or ambiguous pairs', () => {
  const a=[[30,50],[70,50]];
  for (const b of [[[39,50],[40,50]],[[70,50],[30,50]],[[30,50],[40,50]],[[NaN,50],[80,50]]])
    assert.throws(()=>registerPoints([...a,...b],100,100));
});

test('shared tint keeps neutral or opposite colors grey and preserves direction', () => {
  function render(a,b,amount) {
    const out = new Uint8ClampedArray(4);
    compose([...a,255],[...b,255],out,.5,.5,amount);
    return [...out];
  }
  const red=[230,80,45],neutral=[80,80,80];
  assert.deepEqual(render(red,neutral,1),render(red,neutral,0));
  assert.deepEqual(render(neutral,red,1),render(neutral,red,0));
  assert.deepEqual(render(red,red.map(n=>255-n),1),render(red,red.map(n=>255-n),0));
  const warm=render(red,[255,120,95],1);
  assert.ok(warm[0]>warm[1] && warm[0]>warm[2]);
  assert.throws(()=>render(red,red,1.1),RangeError);
});

test('shared tint keeps alpha and changes decoded luma by at most one byte', () => {
  const n=20000;
  const a=new Uint8ClampedArray(n*4), b=a.slice(), plain=a.slice(), color=a.slice();
  let seed=412;
  for (let i=0;i<a.length;i++) {
    a[i]=(seed=seed*16807%2147483647)%256;
    b[i]=(seed=seed*16807%2147483647)%256;
  }
  for (const [ga,gb] of [[.5,.5],[1,.8],[.25,.65],[0,0]]) {
    assert.equal(compose(a,b,plain,ga,gb),compose(a,b,color,ga,gb,1));
    for (let i=0;i<a.length;i+=4) {
      const alpha=color[i+3]/255;
      assert.equal(plain[i+3],color[i+3]);
      const y=(54*Math.round(color[i]*alpha)+183*Math.round(color[i+1]*alpha)+19*Math.round(color[i+2]*alpha))/256;
      assert.ok(Math.abs(y-Math.round(plain[i]*alpha))<=1);
    }
  }
});

test('inspection distinguishes flat images, binary cutouts and a continuous mask', () => {
  const report = (...alpha)=>alphaReport(alpha.flatMap(a=>[20,30,40,a]));
  assert.ok(report(255,255).verdict.includes('完全不透明'));
  assert.ok(report(0,0).verdict.includes('整张透明'));
  assert.ok(report(128,128).verdict.includes('相同'));
  assert.ok(report(0,255).verdict.includes('缺少半透明'));
  const data=report(23,77,250,255);
  assert.equal(data.min,23);
  assert.equal(data.max,255);
  assert.equal(data.partial,3);
  assert.throws(()=>alphaReport([]));
});

// Optional real-canvas smoke test. Set CHROME_BIN to an installed Chrome binary.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

test('Chrome draws both scenes, flips, aligns and encodes both formats', {skip: !process.env.CHROME_BIN}, () => {
  const dir = mkdtempSync(join(tmpdir(),'afterimage-'));
  try {
    const file = join(dir,'check.html');
    // Run beside the real page scripts, without modifying the distributed HTML.
    const checks = `<script>
      function check(value, label) { if (!value) throw Error(label); }
      try {
        paint();
        check(screenCanvas.width === 960 && screenCanvas.height === 720, 'preview');
        check(document.documentElement.scrollWidth <= innerWidth, 'overflow');
        check(preview.mix.count === 0, 'balance');
        const bytes = screenCanvas.getContext('2d').getImageData(0,0,960,720).data;
        check(bytes.some((v,i) => i%4===3 && v>0 && v<255), 'alpha');
        $('view').click();
        paint();
        check(value('bg') === 0 && modes[1].getAttribute('aria-pressed') === 'true', 'flip');
        $('dx').value = 10;
        $('dx').dispatchEvent(new Event('input'));
        paint();
        check(mode === 'align' && getComputedStyle($('grey')).display === 'none', 'align');
        $('swap').click();
        paint();
        check(value('dx') === 0 && $('nameA').textContent.includes('夜班'), 'swap');
        $('offsets').open=true;
        $('match').click();
        check(anchors.open && locator.width===1200, 'open point picker');
        function place(x,y) {
          const r=locator.getBoundingClientRect();
          cursor=null;
          locate({clientX:r.left+x*r.width,clientY:r.top+y*r.height});
          storePoint();
        }
        locator.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
        locator.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
        check(points[0][0]===601,'keyboard point');
        place(.501,.5);
        check(points.length===1 && $('pointError').textContent,'coincident landmarks');
        $('backPoint').click();
        check(points.length===0, 'undo landmark');
        place(.35,.4); place(.75,.4); place(.25,.5); place(.65,.5);
        paint();
        check(!anchors.open && value('dx')===10 && value('dy')===-10, 'registration');
        check(value('turn')===0 && value('zoom')===100, 'point scale');
        $('undoAlign').click();
        check(value('dx')===0 && value('dy')===0 && $('undoAlign').hidden, 'undo transform');
        $('match').click();
        place(.35,.4); place(.75,.4); place(.65,.5); place(.25,.5);
        check(anchors.open && points.length===2 && $('pointError').textContent, 'reversed points');
        $('cancelPoints').click();
        check(value('dx')===0 && value('dy')===0, 'cancel transform');
        modes[3].click();
        $('view').click();
        paint();
        check(second && mode === 'card', 'card');
        const pair = frames(2048);
        const png = mix(pair).canvas.toDataURL('image/png');
        check(png.startsWith('data:image/png;base64,') && png.length > 5000, 'PNG');
        const cardDoc = new DOMParser().parseFromString(postcard(...pair.map(c=>c.toDataURL())), 'text/html');
        check(cardDoc.images.length === 2 && !cardDoc.scripts.length, 'postcard');
        const originalA=sources[0], originalB=sources[1];
        $('tint').value=100;
        $('tint').dispatchEvent(new Event('input'));
        paint();
        const rgba=preview.mix.canvas.getContext('2d').getImageData(0,0,960,720).data;
        check(rgba.some((v,i)=>i%4===0 && v!==rgba[i+1]),'tinted demo');
        inspectPhoto(preview.mix.canvas,'<test>.png');
        check($('proof').open && $('proofName').textContent==='<test>.png','inspection');
        check($('verdict').textContent.includes('不同的透明度'),'mask');
        $('proofView').click();
        check(value('proofBG')===0,'black proof');
        $('closeProof').click();
        check(sources[0]===originalA && sources[1]===originalB && value('tint')===100,'edit preserved');
        document.body.dataset.result = 'passed';
      } catch(e) { document.body.textContent = 'failed: '+e.message; }
    </script>`;
    writeFileSync(file,html.replace('</body>',()=>checks+'</body>'));
    for (const size of ['390,844','1280,900']) {
      const dom = execFileSync(process.env.CHROME_BIN,[
        '--headless','--disable-gpu','--no-first-run','--disable-background-networking',
        '--user-data-dir='+dir,'--window-size='+size,'--dump-dom',pathToFileURL(file).href,
      ],{encoding:'utf8',timeout:30000});
      assert.match(dom,/<body data-result="passed">/,size+' '+dom.slice(-240));
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
