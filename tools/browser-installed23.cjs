'use strict';
// Run on a local Chromium build with CDP PWA support, in a disposable browser profile.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'installed-ag23-'));
for(const k of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[k];
process.env.ORT_DATA_DIR=dir;
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({'test@example.invalid':{
  role:'student',verified:true,firebaseUid:'pwa',
  results:[{id:'attempt-old',score:176,maxScore:245,mode:'exam',total:150,correct:99,
    completedAt:new Date().toISOString(),breakdown:[{id:'A',correct:21,total:30}]}],profile16:{name:'Айдана',language:'ru',target:222}
}}));
require('../firebase-server').verify=async()=>({email:'test@example.invalid',sub:'pwa',exp:Date.now()/1000+3600});
const {server,io}=require('../server');
const legacyName='AGARTUU '+(process.env.AG_LEGACY_VERSION||'22.0');
let legacy=true;
// Emulate a previous manifest and controlling worker without changing production code.
const handlers=server.listeners('request');
server.removeAllListeners('request');
server.on('request',(req,res)=>{
  if(legacy && req.url==='/prepare-legacy'){
    res.setHeader('Content-Type','text/html');
    return res.end('<!doctype html><title>Old installation profile</title>');
  }
  if(legacy && req.url.startsWith('/manifest.webmanifest')){
    const old=JSON.parse(fs.readFileSync(path.join(__dirname,'../manifest.webmanifest')));
    old.name=old.short_name=legacyName;
    res.setHeader('Content-Type','application/manifest+json');return res.end(JSON.stringify(old));
  }
  if(legacy && req.url==='/sw.js'){
    res.setHeader('Content-Type','application/javascript');
    return res.end("self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',()=>{});");
  }
  handlers.forEach(fn=>fn.call(server,req,res));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const context=await chromium.launchPersistentContext(path.join(dir,'profile'),{
    headless:true,viewport:null,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']
  });
  try{
    const page=context.pages()[0],dev=await context.newCDPSession(page);
    const profile=await (await context.request.post(base+'/api/account/firebase',{data:{idToken:'pwa'}})).json();
    // Prepare the old installation before loading the new client. A first
    // navigation can otherwise be uncontrolled while the legacy worker starts.
    await page.goto(base+'/prepare-legacy');
    await page.evaluate(async()=>{
      await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});
      await navigator.serviceWorker.ready;
    });
    await page.evaluate(id=>localStorage.setItem('ort12_active_profile',id),profile.profileId);
    await page.goto(base+'/index.html');
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{polling:100,timeout:45000});
    assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),base+'/sw.js');
    console.log('PASS old profile controlled before PWA.install');
    const prior=await page.evaluate(async()=>{
      localStorage.setItem('progress-marker','retained');
      const key=window.ORT_PROFILE12.key('ort_platform_6_state');
      const draft={items:[{id:'demo-preexisting'}],answers:[null],flags:[0],mode:'practice',index:0};
      localStorage.setItem(key,JSON.stringify({bankVersion:7,draft}));
      const old=await caches.open('ort-math-lab-agartuu-obsolete');
      await old.put('/premium31.css',new Response('obsolete'));
      const data=await caches.open('independent-storage');
      await data.put('/marker',new Response('keep'));
      return {key,draft,results:(await (await fetch('/api/account/results')).json()).results};
    });
    assert.equal(prior.results[0].score,176);
    const app={manifestId:base+'/'};
    assert.equal(JSON.parse((await dev.send('Page.getAppManifest')).data).name,legacyName);
    await dev.send('PWA.install',{...app,installUrlOrBundleUrl:base+'/index.html'});
    await dev.send('PWA.getOsAppState',app);
    await dev.send('PWA.openCurrentPageInApp',app);
    await page.waitForFunction(()=>matchMedia('(display-mode: standalone)').matches,null,{polling:100});
    legacy=false;
    await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true));
    const update=page.locator('.ag18-update button').first();
    await update.waitFor({timeout:60000});
    await page.evaluate(()=>document.body.classList.add('ag17-testing'));
    // Compact windows hide the notice entirely. Exercise the guard even
    // when an activation is triggered through keyboard or script.
    if(await update.isVisible())await update.click();
    else {
      assert.equal(await update.evaluate(b=>b.closest('.ag18-update').getClientRects().length),0);
      await update.evaluate(b=>b.click());
    }
    assert.match(await page.locator('.ag18-update').textContent(),/Завершите|аяктаңыз/);
    await page.evaluate(()=>document.body.classList.remove('ag17-testing'));
    await Promise.all([page.waitForEvent('domcontentloaded'),update.click()]);
    await page.waitForSelector('.learn31');
    assert.match(await page.title(),/AGARTUU 31\.0/);
    await page.waitForFunction(()=>document.querySelector('.ag181-footer-meta')?.innerText.includes('31.0'));
    if(process.env.AG23_SHOTS)await page.screenshot({path:path.join(process.env.AG23_SHOTS,'launch31.png')});
    const after=await page.evaluate(async key=>({
      results:(await (await fetch('/api/account/results')).json()).results,
      draft:JSON.parse(localStorage.getItem(key)).draft,
      marker:await (await caches.match('/marker')).text(),
      assets:await Promise.all(['/premium31.css','/premium31.js','/artwork/tian31.webp'].map(async path=>
        (await caches.match(path,{ignoreSearch:true}))?.headers.get('X-AGARTUU-Release')))
    }),prior.key);
    assert.deepEqual(after.results,prior.results);
    assert.deepEqual(after.draft,prior.draft);
    assert.equal(after.marker,'keep');
    assert.ok(after.assets[0]&&new Set(after.assets).size===1);
    await context.setOffline(true);
    const offline=await page.evaluate(async()=>Promise.all([document.querySelector('link[rel=manifest]').href,
      document.querySelector('script[src*="premium31.js"]').src,'/artwork/tian31.webp'].map(async url=>{
        const r=await fetch(url);return r.ok&&r.headers.get('X-AGARTUU-Release');
      })));
    assert.deepEqual(offline,after.assets);
    await context.setOffline(false);
    await page.goto(base+'/journey23.html');
    await page.locator('.stop').first().waitFor();
    const state=await page.evaluate(async()=>({
      installed:matchMedia('(display-mode: standalone)').matches,
      progress:localStorage.getItem('progress-marker'),
      me:await (await fetch('/api/account/me')).json(),
      manifest:await (await fetch(document.querySelector('link[rel=manifest]').href)).json(),
      cache:(await caches.keys()).filter(k=>k.startsWith('ort-math-lab-agartuu-'))
    }));
    assert(state.installed);assert.equal(state.progress,'retained');
    assert.equal(state.me.profileId,profile.profileId);assert.equal(state.me.profile.target,222);
    assert.equal(state.manifest.name,'AGARTUU 31.0');assert.equal(state.manifest.short_name,state.manifest.name);
    assert.equal(state.cache.length,1);
    if(process.env.AG23_SHOTS)await page.screenshot({path:path.join(process.env.AG23_SHOTS,'installed.png')});
    console.log('PASS installed Chromium PWA, simulated previous manifest/worker, update, session, goal and local storage');
  }finally{await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{io.close();fs.rmSync(dir,{recursive:true,force:true})});
