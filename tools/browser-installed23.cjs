'use strict';
// Run on a local Chromium build with CDP PWA support, in a disposable browser profile.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'installed-ag23-'));
for(const k of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[k];
process.env.ORT_DATA_DIR=dir;
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({'test@example.invalid':{
  role:'student',verified:true,firebaseUid:'pwa',profile16:{name:'Айдана',language:'ru',target:222}
}}));
require('../firebase-server').verify=async()=>({email:'test@example.invalid',sub:'pwa',exp:Date.now()/1000+3600});
const {server,io}=require('../server');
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
    old.name=old.short_name='AGARTUU 24.0';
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
    await page.goto(base+'/index.html');
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{polling:100,timeout:45000});
    assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),base+'/sw.js');
    console.log('PASS old profile controlled before PWA.install');
    await page.evaluate(()=>localStorage.setItem('progress-marker','retained'));
    const app={manifestId:base+'/'};
    assert.equal(JSON.parse((await dev.send('Page.getAppManifest')).data).name,'AGARTUU 24.0');
    await dev.send('PWA.install',{...app,installUrlOrBundleUrl:base+'/index.html'});
    await dev.send('PWA.getOsAppState',app);
    await dev.send('PWA.openCurrentPageInApp',app);
    await page.waitForFunction(()=>matchMedia('(display-mode: standalone)').matches,null,{polling:100});
    legacy=false;
    await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true));
    const update=page.locator('.ag18-update button').first();
    await update.waitFor({timeout:60000});
    await Promise.all([page.waitForEvent('domcontentloaded'),update.click()]);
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
    assert.equal(state.manifest.name,'AGARTUU 27.0');assert.equal(state.manifest.short_name,state.manifest.name);
    assert.equal(state.cache.length,1);
    if(process.env.AG23_SHOTS)await page.screenshot({path:path.join(process.env.AG23_SHOTS,'installed.png')});
    console.log('PASS installed Chromium PWA, simulated previous manifest/worker, update, session, goal and local storage');
  }finally{await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{io.close();fs.rmSync(dir,{recursive:true,force:true})});
