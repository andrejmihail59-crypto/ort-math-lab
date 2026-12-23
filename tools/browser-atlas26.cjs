'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
for(const name of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[name];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab24-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
const folder=process.env.AG23_SHOTS||dir;
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const errors=[];

    fs.mkdirSync(folder,{recursive:true});
    for(const mobile of [false,true]){
      const page=await browser.newPage({serviceWorkers:'block',viewport:mobile?{width:390,height:844}:{width:1440,height:1020},hasTouch:mobile,isMobile:mobile});
      page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
      page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,150))});
      if(!mobile)await page.addInitScript(()=>localStorage.setItem('agartuu_language_v16','ru'));
      await page.goto(base+'/lab23.html#heart');
      for(const id of (process.env.ATLAS26_IDS||'cubeSum brain heart lungs skeleton').split(' ')){
        await page.evaluate(id=>{location.hash=id},id);
        await page.waitForFunction(id=>document.querySelector('#models23').value===id,id);
        await page.locator('#scene[data-renderer=webgl]').waitFor();
        if(id!=='cubeSum')await page.locator('#scene[data-anatomy=glb]').waitFor();
        await page.waitForTimeout(400);
        const file=path.join(folder,(mobile?'phone-':'pc-')+id);
        await page.locator('.stage').screenshot({path:file+'.png'});
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
        const btn=page.locator('.modes25 button');
        await btn.nth(3).click();
        await page.waitForTimeout(850);
        await page.locator('.stage').screenshot({path:file+'-split.png'});
        await btn.nth(4).click();await page.waitForTimeout(650);
        await page.locator('#parts button').first().click();
        assert.match(await page.locator('#explain').innerText(),/ — /);
        console.log(mobile,id,(await page.locator('#explain').innerText()).slice(0,78));
        await page.locator('#parts button').first().click();
        if(id==='cubeSum'){
          const next=page.locator('.study26 button').last();
          for(let i=0;i<4;i++)await next.click();
          assert.match(await page.locator('#explain').innerText(),/4\/4 .*343$/);
          await page.locator('#variables input').first().fill('5');
          assert.match(await page.locator('#formula').innerText(),/512/);
        }else if(id==='heart'){
          await page.locator('.study26 input').first().fill('0.1');
          await page.locator('.stage').screenshot({path:file+'-cut.png'});
          await page.locator('#parts button').nth(4).click();
          await page.locator('.study26 button').first().click();
          await page.locator('.study26 button').nth(1).click();
          await page.locator('#controls button').first().click();
          await page.waitForTimeout(400);
          await page.locator('#controls button').first().click();
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
  .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
