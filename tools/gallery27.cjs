'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
for(const name of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[name];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab-sections-'));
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
    const width=Number(process.env.WIDTH||410);
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:960},deviceScaleFactor:1});
    page.setDefaultTimeout(45000);
    page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)});
    page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,120))});
    await page.addInitScript(l=>localStorage.setItem('agartuu_language_v16',l),width>820?'ru':'ky');
    const catalogue=require('../lab23-models').filter(m=>!process.env.IDS||process.env.IDS.split(',').includes(m.id));
    await page.goto(base+'/lab23.html#'+catalogue[0].id);
    for(const model of catalogue){
      await page.evaluate(id=>{location.hash=id},model.id);
      await page.waitForFunction(id=>document.querySelector('#models23').value===id,model.id);
      const scene=page.locator('#scene[data-renderer=webgl]');
      await scene.waitFor();
      if(model.atlasParts)await page.locator('#scene[data-anatomy=glb]').waitFor();
      const name=path.join(folder,model.subject+'-'+model.id);

      if(model.id==='globe')await page.locator('#scene[data-map=natural-earth]').waitFor();
      await scene.evaluate(el=>{el.blur();el.scrollIntoView({block:'center',behavior:'instant'})});
      await page.waitForTimeout(260);
      await scene.screenshot({path:name+'.png'});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),model.id);
      console.log('PASS',model.id);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
  .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
