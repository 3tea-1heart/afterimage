const {chromium}=require("playwright"),{spawn}=require("child_process"),assert=require("node:assert/strict"),fs=require("fs");
fs.mkdirSync('work',{recursive:true});
const port=4338,server=spawn(process.execPath,['outputs/local-server.cjs'],{env:{...process.env,AFTERIMAGE_PORT:String(port)},windowsHide:true});
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,acceptDownloads:true});
p.setDefaultTimeout(4300);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
const wait=ms=>p.waitForTimeout(ms),click=s=>p.click(s),shot=async n=>{await wait(250);await p.screenshot({path:'work/'+n+'.png'})},doc=()=>p.evaluate(()=>afterimage.getProject()),mobile=async()=>p.setViewportSize({width:390,height:844});
try{
await p.goto('http://127.0.0.1:'+port+'/');await p.waitForFunction(()=>window.afterimage?.getProject().layers.length);await wait(500);
const recipe=n=>click('[data-preset="'+n+'"]');
const mark=async name=>{await click('#wallOpen');await click('#filmSave');await p.fill('#filmName input',name);await click('#filmName .filmPrimary');await click('#filmWall .filmClose')};
const changeStrength=async num=>p.locator('#recipeIntensity').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},num);
const close=s=>click(s+' .filmClose');
await recipe('潮汐暗房');await changeStrength(78);await mark('A · 海拔来信');await click('#wallOpen');await click('#pinCurrent');
await recipe('钴蓝朱红');await mark('B · 铜版红');const prev=await doc();
await click('#wallOpen');await click('#usePin');await p.waitForSelector('.filmPair canvas');await shot('ab18');
assert.match(await p.innerText('.filmCaptions'),/78%/);await click('button[data-kind="split"]');
await close('#filmCompare');await close('#filmWall');assert.deepEqual(await doc(),prev);
await recipe('江户纸上');await mark('C · 纸上群山');await click('#wallOpen');await p.waitForFunction(()=>document.querySelectorAll('.filmGrid canvas').length>=4);await shot('wall18');
await p.locator('.filmGrid article').nth(1).locator('.filmRow button').first().click();await p.waitForSelector('#filmWall',{state:'hidden'});await wait(350);
assert.equal(await p.inputValue('#recipeIntensity'),'78');console.log('restored', (await doc()).recipe);
await p.keyboard.press('f');await shot('clean18');await p.keyboard.press('Escape');

const batch=async file=>{
 await click('#wallOpen');await p.waitForFunction(()=>document.querySelectorAll('.filmGrid canvas').length>=4);
 const cards=p.locator('.filmGrid article');for(let i=1;i<=3;i++)await cards.nth(i).locator('input').check();
 await p.selectOption('#filmSize','800');const orig=await doc();
 const dl=p.waitForEvent('download',{timeout:30000});await click('#filmExport');await (await dl).saveAs('work/'+file+'.zip');await close('#filmWall');assert.deepEqual(await doc(),orig);
};
await batch('versions18');
await click('#exportOpen');await p.selectOption('#exportFormat','aiz');let dl=p.waitForEvent('download',{timeout:20000});await click('#doExport');await (await dl).saveAs('work/reopen18.aiz');await p.keyboard.press('Escape');
const loadFile=async path=>{const before=await p.evaluate(()=>afterimage.projects().open.length);await p.setInputFiles('#projectFile',path);await p.waitForFunction(n=>afterimage.projects().open.length>n,before,{timeout:9000});await wait(300)};
await loadFile('work/reopen18.aiz');await batch('versions18b');
assert.ok(fs.readFileSync('work/versions18.zip').equals(fs.readFileSync('work/versions18b.zip')));
console.log('3 PNG entries identical after AIZ reopen');
await click('#wallOpen');await p.locator('.filmGrid article').nth(2).getByText('复制效果').click();await p.selectOption('#filmCopy select','0');await click('#filmCopy .filmPrimary');assert.equal((await doc()).effects.length,3);await click('#backLibrary');
await click('#wallOpen');await click('#filmAuthor');await p.fill('[name=name]','余像作者版');await p.fill('[name=tags]','暖橘档案');await p.fill('[name=strength]','62');await click('#filmRecipe .filmPrimary');await close('#filmWall');
await click('[data-cat=收藏]');await p.fill('#search','暖橘');await click('[data-preset=余像作者版]');assert.equal(await p.inputValue('#recipeIntensity'),'62');
await click('.tabs [data-tab=templates]');await p.selectOption('#templateRoute','new');await click('[data-template=crimson]');await p.waitForFunction(()=>afterimage.getProject().width===3240);await wait(400);
assert.equal(await p.evaluate(()=>afterimage.projects().open.length),3);
await p.keyboard.press('f');await shot('poster18');await p.keyboard.press('Escape');
if(fs.existsSync('work/local1731.aiz'))await loadFile('work/local1731.aiz');console.log('template, recipe and copy OK');assert.deepEqual(errors,[]);console.log("passed")
}catch(e){await shot("failed18");throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill())
