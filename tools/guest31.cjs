'use strict';
// Public release evidence. A new browser context has no student credentials.
// No exam submission, login, mock server responses or account writes.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const sha=process.argv[2];
const output=process.env.SHOTS31 || fs.mkdtempSync(path.join(os.tmpdir(),'guest31-'));

async function capture(base){
  fs.mkdirSync(output,{recursive:true});
  async function verify(){
    const res=await fetch(base+'/health',{redirect:'error',cache:'no-store'});
    assert.equal(res.status,200);
    const health=await res.json();
    if(sha)assert.equal(health.commit,sha);
    assert(health.ok);
    assert.equal(health.service,'AGARTUU 31.0');
    assert.equal(health.version,'31.0.0');
    console.log('Guest page release',health.service,health.commit||'local',health.assetRelease);
    return health.assetRelease;
  }
  const release=await verify();
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const [width,lang] of [[390,'ky'],[820,'ru'],[1440,'ky']]){
      const page=await browser.newPage({viewport:{width,height:width===390?900:980},serviceWorkers:'block',reducedMotion:'reduce'});
      await page.addInitScript(code=>localStorage.setItem('agartuu_language_v16',code),lang);
      for(const [route,selector,name] of [['/','#roleSelection .ag-role','guest'],['/ort-platform.html#setup','#ptMain .ag-exam-mode','setup']]){
        const response=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:60000});
        assert.equal(response.status(),200);
        assert.equal(response.headers()['x-agartuu-release'],release);
        await page.locator(selector).first().waitFor();
        await page.evaluate(()=>document.fonts.ready);
        assert.match(await page.title(),/AGARTUU 31\.0/);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+width);
        const key=name+'-'+width;
        await page.screenshot({path:path.join(output,key+'.png'),animations:'disabled'});
        if(process.env.GITHUB_ACTIONS==='true'&&name==='guest'){
          // A small view of the public landing page stays available in the log after artifact expiry.
          const jpg=await page.screenshot({type:'jpeg',quality:69,animations:'disabled'});
          console.log('::group::Guest '+width);
          for(const chunk of jpg.toString('base64').match(/.{1,4000}/g))console.log('GUEST31-'+width+' '+chunk);
          console.log('::endgroup::');
        }
        if(name==='setup'){
          const counts=await page.evaluate(()=>{
            const banks=[window.ORT_BANK_V7,window.ORT_RU72].map(rows=>rows.filter(r=>r.canonicalId?.startsWith('ort26-')));
            const active=banks.map(rows=>new Set(rows.filter(window.ORT_buildBank.eligible).map(r=>r.canonicalId)));
            return {total:banks.map(rows=>rows.length),active:active.map(ids=>ids.size),same:[...active[0]].every(id=>active[1].has(id))};
          });
          console.log(key,counts);
          assert(counts.active[0]>=3000&&counts.active[0]===counts.active[1]&&counts.same);
          assert.equal(counts.total[0],counts.total[1]);
        }
      }
      await page.close();
    }
    assert.equal(await verify(),release);
  }finally{await browser.close()}
}
async function main(){
  if(sha){
    assert.match(sha,/^[a-f0-9]{40}$/);
    return capture('https://agartuu-staging.onrender.com');
  }
  for(const k of ['DATABASE_URL','ORT_HTTPS','RENDER'])delete process.env[k];
  const dir=process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'guest-db-'));
  const {server,io}=require('../server');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{await capture('http://127.0.0.1:'+server.address().port)}
  finally{await new Promise(resolve=>io.close(resolve));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(error=>{console.error(error);process.exitCode=1});
