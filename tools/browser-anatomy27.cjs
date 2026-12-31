'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const k of ['DATABASE_URL','ORT_HTTPS','RENDER'])delete process.env[k];
process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'atlas27-'));
const {server,io}=require('../server');
async function verify(engine){
  const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader','--no-sandbox'],executablePath:process.env.CHROMIUM_PATH}:{executablePath:process.env.WEBKIT_PATH||undefined});
  try{
    const errors=[],p=await browser.newPage({serviceWorkers:'block',viewport:{width:1280,height:860}});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,150))});
    p.setDefaultTimeout(45000);
    await p.addInitScript(()=>localStorage.setItem('agartuu_language_v16','ru'));
    await p.goto('http://127.0.0.1:'+server.address().port+'/lab23.html#skeleton');
    const l=s=>p.locator(s);
    await l('#atlasOpen').click();await l('#atlas27 canvas[data-loaded="0"]').waitFor();
    assert.equal(await l('#aList button').count(),206);
    const shot=async name=>{
      await p.waitForTimeout(280);
      assert(await l('#atlas27').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      if(process.env.AG23_SHOTS&&engine===chromium)await p.screenshot({path:path.join(process.env.AG23_SHOTS,'atlas-'+name+'.png')});
    };
    await shot('skeleton');
    if(!await l('#atlas27 canvas').evaluate(e=>e.getContext('webgl2')!==null)){
      assert(!process.env.REQUIRE_WEBGL&&engine===webkit);console.log('WebKit fallback');return;
    }
    await l('#aCombine summary').click();
    const vessels=l('#aLayers input[value="2"]');
    await vessels.check();
    await p.waitForFunction(()=>document.querySelectorAll('#aList button').length>206);
    await shot('combined');
    await vessels.uncheck();
    await l('#aCombine summary').click();
    assert.equal(await l('#aList button').count(),206);
    await l('#aSearch').fill('Femur');
    assert.equal(await l('#aList button').count(),2);
    await l('#aSearch').fill('бедренная');
    await l('#aList button').first().click();await shot('femur');
    assert.match(await l('#aInfo').textContent(),/головка/i);
    assert.equal(await l('#aStudy').getAttribute('href'),'#microKnee');
    await l('#aNeighbors summary').click();
    assert.equal(await l('#aPairs button').count(),3);
    const knee=l('#aPairs button').filter({hasText:'Надколенник'}).first();
    await knee.click();
    assert.equal(await knee.getAttribute('aria-pressed'),'true');
    assert.equal(await l('#aActions input').count(),0);
    await shot('knee');
    await l('#aPairs button').last().click();
    assert.match(await l('#aName').innerText(),/Надколенник/);
    await l('#aPairs button').first().click();
    await l('#aPairs button').last().click();
    assert.match(await l('#aName').innerText(),/Бедренная/);
    await l('#aActions button').last().click();assert.match(await l('#aList button').first().innerText(),/○/);
    await l('#aTools button').last().click();
    for(const n of [1,2,3,4,5,6,7,8,9,10,-1]){
      await l('#aSystem').selectOption(String(n));
      await l('#atlas27 canvas[data-loaded="'+n+'"]').waitFor();
      if(n===10){
        assert.equal(await l('#aList button').count(),1);
        await l('#aList button').click();
        assert.equal(await l('#aStudy').getAttribute('href'),'#microSkin');
      }
      await shot('system-'+n);
    }
    await l('#aSearch').fill('Почки');
    await l('#aList button').first().click();
    const planes=l('#aActions select[aria-label="Плоскость сечения"]');
    for(const mode of ['0','1','2']){
      await planes.selectOption(mode);
      await l('#aActions input').first().fill('42');
      await l('#aActions input').last().fill('55');
      await shot('renal-'+mode);
    }
    await l('#aActions button').filter({hasText:'Собрать'}).click();
    await p.waitForFunction(()=>document.querySelector('#aActions input')?.value==='0');
    await l('#aSearch').fill('Торчо');await l('#aList button').first().click();
    assert.match(await l('#aName').innerText(),/Сетчатка/);
    await p.setViewportSize({width:375,height:812});await shot('mobile');
    await l('#aSearch').fill('Стремечко');await l('#aList button').first().click();await shot('stirrup');
    for(const m of [1,2,3,4,5]){
      await l('#aQuiz').selectOption(String(m));
      await p.waitForFunction(()=>document.querySelector('#aAsk').textContent.length>0);
      if(m>=3){
        assert.equal(await l('#aChoices button').count(),4);
        for(let i=0;i<4&&await l('#aChoices button').count();i++)await l('#aChoices button').nth(i).click();
        assert.match(await l('#aAsk').textContent(),/Верно/);
      }else{
        const s=(await l('#aAsk').textContent()).split('место · ').pop();
        await l('#aList').getByRole('button',{name:s,exact:true}).click();
        assert.match(await l('#aAsk').textContent(),/Верно/);
      }
    }
    await l('#aClose').click();await l('#atlas27').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);console.log('PASS',engine.name(),'206 bones, 11 layers, global view, hide, bilingual search, isolation and 5 activities');
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{try{await verify(chromium);if(process.env.AGARTUU_WEBKIT==='1')await verify(webkit)}catch(e){console.error(e);process.exitCode=1}finally{io.close()}});
