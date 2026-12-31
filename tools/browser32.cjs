'use strict';
// Local, isolated rendering. No network service or question API is exercised.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[key];
const folder=process.env.AG23_SHOTS, width=Number(process.env.WIDTH);
assert(folder&&[390,820,1440].includes(width));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab30-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
   const page=await b.newPage({serviceWorkers:'block',viewport:{width,height:960},hasTouch:width<1000});
   const errors=[];
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   fs.mkdirSync(folder,{recursive:true});
   await page.addInitScript(l=>localStorage.setItem('agartuu_language_v16',l),width>820?'ru':'ky');
   const base='http://127.0.0.1:'+server.address().port+'/lab23.html#';
   await page.goto(base+'cube');
   const scene=page.locator('#scene[data-renderer=webgl]');
   const bench=page.locator('.bench32');
   const shot=async id=>{
     await page.waitForTimeout(260);
     await scene.screenshot({path:path.join(folder,id+'.png')});
     assert.ok(await scene.evaluate(el=>+el.dataset.calls>0&&!el.getContext('webgl2').isContextLost()&&document.documentElement.scrollWidth<=innerWidth+1));
     assert.deepEqual(errors,[]);console.log(id);
   };
   await scene.waitFor();
   await bench.locator('summary').click();
   for(const name of ['A','B','H'])await bench.getByRole('button',{name,exact:true}).click();
   assert.match(await bench.locator('output').textContent(),/∠ABH = 90°/);
   await shot('angle');
   for(const id of ['water','co2','ammonia','methane']){
     await page.goto(base+id);await page.locator('#scene:not([data-vertices])').waitFor();
     await page.waitForFunction(id=>document.querySelector('#models23').value===id,id);
     const count=await scene.getAttribute('data-calls');
     await bench.locator(':scope > button').last().click();
     await page.locator('#scene[data-packing=space]').waitFor();
     assert.ok(+await scene.getAttribute('data-calls')<+count);
     await shot(id);
   }
   await page.goto(base+'microTooth');await bench.locator('input').fill('Dentinum');
   assert.equal(await page.locator('#parts button:visible').count(),1);
   await page.locator('#parts button:visible').click();
   assert.ok((await page.locator('#explain').textContent()).includes('Dentinum'));
   const save=bench.locator(':scope > button').first(),restore=bench.locator(':scope > button').nth(1);
   await scene.press('ArrowLeft');await save.click();
   const view=await page.evaluate(()=>localStorage.getItem('ag.lab.camera.1.microTooth'));
   assert.ok(view);
   await page.reload();await scene.waitFor();await restore.click();await save.click();
   assert.equal(await page.evaluate(()=>localStorage.getItem('ag.lab.camera.1.microTooth')),view);
   await page.locator('.work31 summary').click();
   await page.getByRole('button',{name:width>820?'Найти ошибку':'Катаны тап',exact:true}).click();
   await page.locator('.work31 div').last().locator('button').first().click();
   assert.ok((await page.locator('.work31 output').textContent()).includes(' — '));
   await shot('bench');
   await page.goto(base+'microLens');
   const plot=bench.locator('.plot32');
   await plot.locator('summary').click();
   await plot.locator('svg[aria-label]').waitFor();
   assert.match(await plot.locator('svg').getAttribute('aria-label'),/20/);
   await plot.locator('button').last().click();
   assert.equal(await page.locator('#variables input').first().inputValue(),'21');
   assert.match(await plot.locator('output').textContent(),/Туура|Верно/);
   assert.ok(await plot.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await plot.screenshot({path:path.join(folder,'graph.png')});
   await shot('lens');
 }finally{await b.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
 .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
