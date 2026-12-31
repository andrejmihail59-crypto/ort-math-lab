'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
for(const name of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[name];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lab24-'));
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');
const folder=process.env.AG23_SHOTS;
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const errors=[];
    const join=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
    join.on('pageerror',error=>errors.push(error.message));
    await join.addInitScript(()=>{
      localStorage.setItem('agartuu_language_v16','ru');
      navigator.mediaDevices.getUserMedia=async()=>{ throw new DOMException('denied','NotAllowedError') };
    });
    await join.goto(base+'/join.html');
    await join.locator('#conn.ok').waitFor();
    await join.getByRole('button',{name:'Открыть QR-камеру',exact:true}).click();
    await join.getByText('Камера недоступна. Введите код приглашения вручную.',{exact:true}).waitFor();
    await join.evaluate(()=>window.AGARTUU_I18N.activate('ky'));
    assert.equal(await join.locator('#qrJoinCamera button').innerText(),'QR камераны ачуу');
    assert.match(await join.locator('#qrJoinCamera p').innerText(),/^Камера жеткиликсиз/);
    assert.equal(await join.locator('#conn').innerText(),'Туташты');
    assert.equal(await join.locator('.live-sound-controls summary').innerText(),'Үн жана кыймыл');
    assert.equal(await join.locator('.live-sound-controls input').count(),2);
    await join.close();
    for(const fallback of [true,false]){
      const page=await browser.newPage({serviceWorkers:'block',viewport:{width:fallback?360:1230,height:850}});
      page.on('pageerror',error=>errors.push(error.message));
      if(fallback)await page.addInitScript(()=>{
        const native=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...rest){
          return type.startsWith('webgl')?null:native.call(this,type,...rest);
        };
      });
      await page.goto(base+'/lab23.html#water');
      const canvas=page.locator('#scene[data-renderer]');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-renderer'),fallback?'2d':'webgl');
      if(fallback){
        const drawn=await canvas.evaluate(node=>node.getContext('2d').getImageData(0,0,node.width,node.height).data.some(v=>v>0));
        assert(drawn);
      }
      await page.locator('#controls button').last().click();
      await page.locator('.stage.expanded24').waitFor();
      await page.locator('#controls button').last().click();
      await page.locator('.stage.expanded24').waitFor({state:'detached'});
      for(const id of ['water','globe','relief','series','heart','section','brain','triangle25','tank','earthLayers','dna','meeting']){
        await page.evaluate(value=>{location.hash=value},id);
        await page.waitForFunction(value=>document.querySelector('#models23').value===value,id);
        if(!fallback&&id==='globe')await page.locator('#scene[data-map=natural-earth]').waitFor();
        if(!fallback&&id==='brain'){
          await page.locator('#scene[data-anatomy=glb]').waitFor();
          await page.locator('.modes25 button').nth(3).click();
          await page.waitForTimeout(560);
          if(folder)await page.locator('.stage').screenshot({path:path.join(folder,'brain-parts.png')});
          await page.locator('.modes25 button').last().click();
        }
        if(!fallback){
          await page.locator('#parts button').first().click();
          assert.equal(await page.locator('#parts button').first().getAttribute('aria-pressed'),'true');
          await page.locator('#parts button').first().click();
        }
        await page.locator('#variables input').first().press('ArrowRight');
        const original=await page.locator('#formula').innerText();
        await canvas.press('ArrowRight');
        await page.locator('#controls button').nth(4).click();
        assert.equal(await page.locator('#formula').innerText(),original);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
        if(folder){
          fs.mkdirSync(folder,{recursive:true});
          await page.locator('.stage').screenshot({path:path.join(folder,(fallback?'2d-':'webgl-')+id+'.png')});
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS bilingual scanner and camera denial, Lab WebGL2, Natural Earth map, explicit 2D fallback, controls, parts, camera, fullscreen and mobile width');
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1})
  .finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
