'use strict';
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {setup,check}=require('./start26-check.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'start26-'));
for(const key of ['RENDER','DATABASE_URL','ORT_HTTPS'])delete process.env[key];
process.env.ORT_DATA_DIR=dir;
process.env.AGARTUU_BILLING_TEST='1';
process.env.ORT_ADMIN_EMAIL='owner@example.invalid';
process.env.ORT_ADMIN_UID='owner';
const file=path.join(dir,'accounts.json');
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Date.now()/1000+3600});
fs.writeFileSync(file,JSON.stringify({
      ['owner@example.invalid']:{adminGranted:true,verified:true,firebaseUid:'owner',profile16:{language:'ru',name:'Айдана'}},
      ['student@example.invalid']:{role:'student',verified:true,firebaseUid:'student',profile16:{language:'ky',name:'Нурбек'}}
    }));
const {server,io}=require('../server');
async function run(engine,opts){
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await engine.launch(opts);
  const folder=process.env.AG23_SHOTS;
  if(folder)fs.mkdirSync(folder,{recursive:true});
  const errors=[];
  try{
    for(const role of ['owner','student']){
      const student=role==='student',lang=student?'ky':'ru';
      const page=await browser.newPage({serviceWorkers:'block',viewport:{width:student?390:1440,height:900}});
      page.setDefaultTimeout(25000);
      page.on('pageerror',e=>{
        errors.push(e.message);
        // Annotate only static source locations, never messages, URLs or page values.
        if(process.env.GITHUB_ACTIONS!=='true')return;
        const frame=e.stack?.split('\n').slice(1).find(line=>line.includes(base+'/'));
        const local=frame?.split(base+'/')[1]?.match(/^([a-zA-Z0-9_-]+\.(?:js|html))(?:[?#][^\s()]*)?:(\d+):\d+/);
        const file=local&&fs.existsSync(path.join(__dirname,'..',local[1]))?local[1]:null;
        const at=file?file+',line='+local[2]:'tools/browser-start26.cjs';
        const type=['TypeError','AbortError','SyntaxError','ReferenceError','RangeError','InvalidStateError','NetworkError'].includes(e.name)?e.name:'Error';
        console.error('::error file='+at+'::Browser pageerror '+engine.name()+' '+type);
      });
      page.on('dialog',d=>d.accept());
      const response=await page.request.post(base+'/api/account/firebase',{data:{idToken:role}});
      const account=await response.json();
      const {profileId}=account;
      assert.equal(account.role,student?'student':'admin');
      assert.match(profileId,/^[a-f0-9]{32}$/);
      const stale=await page.request.get(base+'/api/account/results',{headers:{'X-AGARTUU-Profile':'stale'}});
      assert.equal(stale.status(),409);
      assert(!Object.hasOwn(await stale.json(),'results'));
      const own=await page.request.get(base+'/api/account/results',{headers:{'X-AGARTUU-Profile':profileId}});
      assert.equal(own.status(),200);
      assert.equal((await own.json()).profileId,profileId);
      await page.addInitScript(({profileId,lang})=>{
        localStorage.setItem('ort12_active_profile',profileId);
        localStorage.setItem('agartuu_language_v16',lang);
      },{profileId,lang});
      if(!student){
        await page.goto(base+'/admin16.html#subscriptions');
        await page.locator('#ag16Mode option[value=student]').waitFor({state:'attached',timeout:15000});
        if(!await page.locator('#ag16Mode').isVisible())await page.locator('#ag17ProfileToggle').click();
        // Hold /me across navigation, reproducing the WebKit cancellation
        // after role switching. Keep pageerror active through the whole exam.
        let release;
        const held=new Promise(resolve=>{release=resolve});
        const delayed=async route=>{
          if(new URL(route.request().frame().url()).pathname==='/index.html'){
            // Navigation cancels the routed request. Never continue it twice.
            await held;
            return;
          }
          await route.continue();
        };
        const pattern='**/api/account/me';
        await page.route(pattern,delayed);
        const pending=page.waitForRequest(req=>req.url()===base+'/api/account/me'&&
          new URL(req.frame().url()).pathname==='/index.html');
        try{
          await Promise.all([page.waitForEvent('domcontentloaded'),page.locator('#ag16Mode').selectOption('student'),pending]);
          await page.goto(base+'/ort-platform.html#setup',{waitUntil:'domcontentloaded'});
        }finally{
          release();
          await page.unroute(pattern,delayed);
        }
      }
      const ids=[];
      let fault=student?'slow':null;
      await page.route('**/api/account/question-exposure',async route=>{
        const body=route.request().postDataJSON();
        if(body?.action!=='build')return route.continue();
        ids.push(body.id);
        if(typeof fault==='number')return route.fulfill({status:fault,json:{}});
        const response=await route.fetch();
        if(fault==='slow')await page.waitForTimeout(7000);
        if(fault==='lost')return route.abort('failed');
        return route.fulfill({response});
      });
      let button=await setup(page,base);
      assert.equal(await page.evaluate(()=>window.ORT_PROFILE12.id),profileId);
      await button.click();
      if(student){
        await page.locator('[aria-busy=true][data-action=start]:disabled').waitFor();
        await button.evaluate(b=>b.click());
        if(folder)await page.screenshot({path:path.join(folder,'loading.png')});
      }
      await check(page,100,'ky',folder&&role+'-'+engine.name());
      assert.equal(ids.length,1);
      if(student){
        button=await setup(page,base,{lang:'ru',section:'B',count:3,level:'Орто'});
        for(const [code,pattern] of [[401,/Сеанс/],[403,/уруксат/],[500,/Сервер/]]){
          fault=code;
          const n=ids.length;
          await button.click();
          await page.waitForFunction(()=>document.querySelector('#ptStartStatus')?.textContent.length);
          assert.match(await page.locator('#ptStartStatus').innerText(),pattern);
          assert.equal(ids.length,n+1);
        }
        fault='lost';
        await button.click();
        await page.waitForFunction(()=>document.querySelector('#ptStartStatus')?.textContent.includes('Интернет'));
        fault=null;
        await button.click();
        await check(page,3,'ru');
        assert.equal(new Set(ids.slice(-3)).size,1);
        assert.equal(JSON.parse(fs.readFileSync(file))['student@example.invalid'].subscriptionUsage22.shortTestsPerDay.count,2);
        await (await setup(page,base)).click();
        await page.waitForFunction(()=>document.querySelector('#ptStartStatus')?.textContent.length);
        assert.match(await page.locator('#ptStartStatus').innerText(),/тариф/iu);
      }else{
        for(const lang of ['ky','ru']){
          await (await setup(page,base,{lang,mode:'full'})).click();
          await check(page,150,lang);
          for(const level of ['Жеңил','Орто','Кыйын','Өтө кыйын']){
            await (await setup(page,base,{lang,mode:'practice',section:'B',count:2,level})).click();
            if(lang==='ru'&&level==='Жеңил'){
              // Capacity can grow with each reviewed release.
              await page.locator('#ptBankShortage button, .pt-option').first().waitFor();
              if(!await page.locator('#ptBankShortage button').isVisible()){await check(page,2,lang);continue;}
              await page.locator('#ptBankShortage button').click();
              await check(page,1,lang);
            }else await check(page,2,lang);
          }
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{
  const engine=process.argv.includes('--webkit')?webkit:chromium;
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    await run(engine,engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:
      process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{});
  }finally{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  }
  if(engine===chromium && process.env.AGARTUU_WEBKIT==='1')
    require('node:child_process').execFileSync(process.execPath,[__filename,'--webkit'],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exitCode=1});
