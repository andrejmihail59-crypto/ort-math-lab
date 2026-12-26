'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'agartuu-brand-'));
for (const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
process.env.ORT_DATA_DIR=dir;
const {server,io}=require('../server');

test('PWA branding on Windows and Android Chromium device profiles and iPhone WebKit',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  });
  const base='http://127.0.0.1:'+server.address().port;
  const chrome={executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']};
  const engines=[[chromium,chrome,[
    {viewport:{width:1440,height:900},userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36'},
    devices['Pixel 7']
  ]]];
  if (process.env.AGARTUU_WEBKIT==='1') engines.push([webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{},[devices['iPhone 13']]]);
  for (const [engine,config,profiles] of engines) {
    const browser=await engine.launch(config);
    try {
      for (const profile of profiles) {
        const ctx=await browser.newContext(profile);
        const page=await ctx.newPage();
        await page.goto(base);
        await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:35000});
        const design=await page.evaluate(async()=>{
          const sizes={};
          for (const rel of ['manifest','apple-touch-icon','icon']) sizes[rel]=document.querySelector('link[rel="'+rel+'"]').getAttribute('href');
          const response=await fetch(sizes.manifest);
          const manifest=await response.json();
          const release=response.headers.get('X-AGARTUU-Release');
          const original=manifest.icons.find(icon=>icon.sizes==='192x192' && icon.purpose==='any').src+'?v='+release;
          const cache=await caches.open('ort-math-lab-agartuu-'+release);
          await cache.put(original,new Response('old icon',{headers:{'Content-Type':'image/png','X-AGARTUU-Release':'obsolete'}}));
          const img=await fetch(original);
          const image=await createImageBitmap(await img.blob());
          return {sizes,name:manifest.name,id:manifest.id,width:image.width,refreshed:img.headers.get('X-AGARTUU-Release')===release};
        });
        assert.equal(design.name,'AGARTUU 27.0');
        assert.equal(design.id,'/');
        assert.match(design.sizes.manifest,/\/manifest\.webmanifest\?v=/);
        assert.match(design.sizes['apple-touch-icon'],/agartuu-app22-apple\.png\?v=/);
        assert.match(design.sizes.icon,/agartuu-app22\.ico\?v=/);
        assert.equal(design.width,192);
        assert(design.refreshed);
        await ctx.close();
      }
    } finally { await browser.close(); }
  }
});
