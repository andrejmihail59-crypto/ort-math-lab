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
      if(model.id==='plant')assert.equal(await scene.getAttribute('data-botany'),'dicot');
      if(['circulation','visualPath','digestion','plant'].includes(model.id)){
      await scene.evaluate(el=>{el.blur();el.scrollIntoView({block:'center',behavior:'instant'})});
        await scene.screenshot({path:name+'-whole.png'});
        await page.locator('#controls button').first().click();
        await page.waitForTimeout(600);
        await page.locator('#controls button').first().click();
      }
      const panel=page.locator('.slice26');
      if(!model.sectionable){
        assert.equal(await panel.isVisible(),false,model.id);
        assert.equal(await page.locator('.study26 input[min="-0.95"]').count(),0,model.id);
        console.log('PASS no slice',model.id);
        continue;
      }
      await panel.locator('summary').click();
      await panel.locator('button').nth(2).click();
      await panel.locator('button').nth(3).click();
      const bisect=panel.getByRole('button',{name:/Тең көлөм|Равные объёмы/});
      const measurable=Boolean(require('../geometry23').sectionData(model.id,model.vars.map(v=>v.value),0,0));
      assert.equal(await bisect.count(),Number(measurable),model.id);
      if(measurable){
        await bisect.click();
        const result=await panel.locator('output').innerText();
        assert.match(result,/V₂/);
        const volumes=result.split(/V[₁₂] ≈ /).slice(1).map(x=>x.split(' ')[0]);
        assert.equal(volumes[0],volumes[1],model.id);
      }
      await scene.press('ArrowRight');
      await page.waitForTimeout(220);
      await scene.evaluate(el=>{el.blur();el.scrollIntoView({block:'center',behavior:'instant'})});
      await scene.screenshot({path:name+'.png'});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),model.id);
      if(['cube','prism','circulation','heart','field'].includes(model.id)){
        await panel.locator('button').nth(1).click();
        await panel.locator('button').nth(5).click();
        await page.locator('.study26 input').first().fill('0.2');
        await panel.locator('button').nth(0).click();
        await panel.locator('button').nth(4).click();
        await page.locator('.experiment').screenshot({path:name+'-controls.png'});
      }
      await panel.locator('button').last().click();
      assert.equal(await page.locator('.study26 input').first().inputValue(),'1');
      console.log('PASS',model.id);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
  .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
