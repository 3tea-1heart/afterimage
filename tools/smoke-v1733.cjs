const {chromium}=require("playwright"),{spawn}=require("child_process"),assert=require("node:assert/strict"),fs=require("fs");
fs.mkdirSync('work',{recursive:true});
const port=4336,server=spawn(process.execPath,['outputs/local-server.cjs'],{env:{...process.env,AFTERIMAGE_PORT:String(port)},windowsHide:true});
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,acceptDownloads:true});
p.setDefaultTimeout(4300);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
const wait=ms=>p.waitForTimeout(ms),click=s=>p.click(s),shot=async n=>{await wait(250);await p.screenshot({path:'work/'+n+'.png'})},doc=()=>p.evaluate(()=>afterimage.getProject()),mobile=async()=>p.setViewportSize({width:390,height:844});
try{
await p.goto('http://127.0.0.1:'+port+'/');await p.waitForFunction(()=>window.afterimage?.getProject().layers.length);await wait(500);
const visible=s=>p.locator(s).first().isVisible();
const initial=await doc();
assert.equal(await p.locator('.preset-card').count(),12);
assert.equal(await visible('.inspector'),false);
await shot('simple1733');
await click('#tourOpen');for(let i=0;i<6;i++){
 assert.ok(await visible('#spot'));if(i===1)await shot('guide1733');
 await click('#walk .primary');
}
assert.deepEqual(await doc(),initial);
await p.hover('#undo');await wait(850);assert.match(await p.innerText('#buttonHelp'),/撤销/);
await p.hover('#importBase');await wait(850);assert.match(await p.innerText('#buttonHelp'),/导入/);
await click('#settings');await shot('prefs1733');await p.selectOption('#prefDelay','350');
await p.uncheck('#prefPalette');await p.uncheck('#prefMovement');await p.check('#prefProjects');
await click('#prefsDone');assert.ok(await visible('#projectTabs'));
await p.reload();await p.waitForFunction(()=>window.afterimage?.getProject().layers.length);await wait(450);
assert.ok(await visible('#projectTabs'));assert.equal(await p.getAttribute('body','data-movement'),'false');
await click('#settings');assert.equal(await p.inputValue('#prefDelay'),'350');
await click('#prefDefault');await click('#prefsDone');assert.equal(await visible('#projectTabs'),false);
console.log('guide / preferences / tooltips ok');
await p.fill('#search','胶片颗粒');assert.ok(await visible('[data-preset="水晶橱窗"]'));
await click('#searchResult');await click('[data-cat="全部"]');assert.equal(await p.locator('.preset-card').count(),122);
await click('[data-cat="精选"]');
const pick=p.waitForEvent('filechooser');await click('#importBase');await (await pick).setFiles('outputs/afterimage-studio/dist/demo-photo.jpg');
await p.waitForFunction(()=>afterimage.getProject().title==='demo-photo.jpg');
await click('[data-preset="钴蓝朱红"]');const count=(await doc()).effects.length;assert.ok(count);
await p.locator('#recipeIntensity').focus();await p.keyboard.press('ArrowLeft');await wait(350);assert.equal(await p.inputValue('#recipeIntensity'),'99');
await click('[data-mode=append]');await click('[data-preset="潮汐暗房"]');assert.ok((await doc()).effects.length>count);
await click('#undo');await p.waitForFunction(c=>afterimage.getProject().effects.length===c,count);
await click('[data-mode=replace]');await click('[data-preset="水晶橱窗"]');await click('#compare');await p.locator('#compareLine').waitFor({state:'visible'});await shot('compare1733');await click('#compare');
await click('.tabs [data-tab=effects]');assert.equal(await p.locator('.effect-item').count(),12);
await click('[data-effect=grain]');assert.ok(await visible('#effectStack'));await click('#backLibrary');
await click('[data-cat="全部"]');assert.equal(await p.locator('.effect-item').count(),97);
await click('#modeSwitch');assert.ok(await visible('.edit-rail'));await click('#modeSwitch');
await click('#exportOpen');await p.selectOption('#exportFormat','png');await p.selectOption('#exportSize','800');
const dl=p.waitForEvent('download',{timeout:15000});await click('#doExport');const file=await dl;await file.saveAs('work/out33.png');
const buf=fs.readFileSync('work/out33.png');assert.equal(buf[0],137);assert.equal(Math.max(buf.readUInt32BE(16),buf.readUInt32BE(20)),800);
console.log('import, strength, append, undo, replace, compare, effect, advanced and PNG ok',buf.readUInt32BE(16),buf.readUInt32BE(20));
assert.deepEqual(errors,[]);console.log("passed")
}catch(e){await shot("failed1733");throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill())
