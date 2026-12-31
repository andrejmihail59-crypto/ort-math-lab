'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[key];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab30-touch-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.addInitScript(()=>localStorage.setItem('agartuu_language_v16','ky'));
    await page.goto('http://127.0.0.1:'+server.address().port+'/lab23.html#cube');
    const loc=s=>page.locator(s),can=loc('#scene[data-renderer=webgl]');
    await can.waitFor();await can.scrollIntoViewIfNeeded();
    const prior=await can.screenshot();
    const touch=await page.context().newCDPSession(page);
    const r=await can.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
    const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((a,id)=>({id,x:x+a,y}))});
    for(const [a,b] of [[[0],[50]],[[-35,35],[-55,55]]]){
      await send('touchStart',a);await send('touchMove',b);await send('touchEnd',[]);
      await page.waitForTimeout(600);
      const changed=await can.screenshot();
      assert.ok(!prior.equals(changed));
      if(a.length===1)await loc('#controls button').nth(4).tap();
    }
    const save=async(el,name)=>{
      assert.deepEqual(errors,[]);
      if(process.env.AG23_SHOTS)await el.screenshot({path:path.join(process.env.AG23_SHOTS,name+'.png')});
    };
    for(const id of ['cube','box','frustum']){
      await page.evaluate(id=>location.hash=id,id);
      await page.waitForFunction(id=>document.querySelector('#models23').value===id,id);
      await loc('.lab-pattern30 summary').tap();
      const label=loc('.lab-pattern30 p');
      const first=await label.innerText();assert.ok(first);
      await loc('#variables input').first().fill('6');
      assert.notEqual(await label.innerText(),first);
      await save(loc('.lab-pattern30'),'net-'+id);
    }
    await loc('#atlasOpen').tap();
    const atlas=loc('#atlas27 canvas');
    await loc('#atlas27 canvas[data-loaded="0"]').waitFor();
    const region=loc('#atlas27 select[aria-label="Скелеттин бөлүгү"]');
    for(const [index,label] of ['skull','spine','thorax','shoulder','elbow','hip','knee'].entries()){
      await region.selectOption(String(index));
      await page.waitForTimeout(350);
      const n=await loc('#aList button').count();
      assert(n>0&&n<206);
      if(['skull','spine','knee'].includes(label))await save(atlas,label);
    }
    await region.selectOption('-1');assert.equal(await loc('#aList button').count(),206);
    await loc('#aSystem').selectOption('6');await loc('#atlas27 canvas[data-loaded="6"]').waitFor();
    await loc('[data-key=kidney]').click();
    await loc('#aActions button').first().click();
    await loc('#aActions input[aria-label="Азимут"]').fill('90');
    await loc('#aActions input').first().fill('50');
    await loc('#aActions button').filter({hasText:'тик кароо'}).click();
    await page.waitForTimeout(500);
    assert.ok(Number(await atlas.getAttribute('data-sections'))>0);
    await save(atlas,'kidney-azimuth');
    assert.deepEqual(errors,[]);
    console.log('PASS touch rotation, pinch, 3 patterns, 7 skeletal groups, renal azimuth');
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
 .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
