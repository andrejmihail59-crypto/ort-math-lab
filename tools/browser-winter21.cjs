'use strict';

const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'agartuu-winter21-'));
for (const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
process.env.ORT_DATA_DIR=directory;
process.env.ORT_ADMIN_EMAIL='winter-admin@example.invalid';
process.env.ORT_ADMIN_UID='winter-admin';
fs.writeFileSync(path.join(directory,'accounts.json'),JSON.stringify({
  'winter-admin@example.invalid':{firebaseUid:'winter-admin',verified:true,adminGranted:true},
  'winter-student@example.invalid':{firebaseUid:'winter-student',verified:true,profile16:{name:'Айдана Сыноо'}}
}));
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Math.floor(Date.now()/1000)+3600});
const {server,io}=require('../server');
const widths=[320,360,375,390,414,768,1024,1366,1440,1920];

async function check(browser,base,screenshots) {
  const art=await fetch(base+'/artwork/winter21.webp');
  assert.match(art.headers.get('content-type'),/image\/webp/i);
  const learner=await browser.newContext({serviceWorkers:'block'});
  const owner=await browser.newContext();
  const signIn=(ctx,id)=>ctx.request.post(base+'/api/account/firebase',{data:{idToken:id}});
  assert.equal((await signIn(learner,'winter-student')).status(),200);
  assert.equal((await signIn(owner,'winter-admin')).status(),200);
  const flag=async ctx=>(await ctx.request.get(base+'/api/winter21')).json();
  const toggle=(ctx,enabled)=>ctx.request.post(base+'/api/account/admin/smart-flags',
    {data:{key:'winter',enabled,confirmation:'ЫРАСТАЙМ'}});
  assert.equal((await toggle(learner,false)).status(),403);
  const todaysFlag=await flag(learner);
  if(todaysFlag.enabled) {
    assert.equal((await toggle(owner,false)).status(),200);
    assert.equal((await flag(learner)).enabled,false);
    assert.equal((await toggle(owner,true)).status(),200);
    assert.equal((await flag(learner)).enabled,true);
  }
  const page=await learner.newPage();
  page.setDefaultTimeout(10_000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let enabled=true;
  await page.route('**/api/winter21',route=>route.fulfill({json:{
    enabled,exam:false,expiresAt:new Date(Date.now()+60*60*1000).toISOString()
  }}));
  const fixed=(file)=>page.goto(base+'/'+file);
  const shot=async name=>{
    if(!screenshots)return;
    fs.mkdirSync(screenshots,{recursive:true});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(screenshots,name+'.png'),animations:'disabled'});
  };
  await page.setViewportSize({width:1440,height:1000});
  await fixed('index.html');
  await page.locator('.winter21-quick').waitFor();
  await page.locator('html.winter21-motion').waitFor({state:'attached'});
  assert.equal(await page.locator('.ag18-metric').count(),0);
  assert.equal(await page.locator('.winter21-quick a').count(),4);
  await page.locator('.ag18-hero .winter21-snow').waitFor();
  assert.equal(await page.locator('.ag18-hero .winter21-snow i').first().evaluate(node=>getComputedStyle(node).animationName),'winter21-fall');
  await shot('dashboard-desktop');
  for(const width of widths) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
  }
  await page.setViewportSize({width:390,height:844});
  await shot('dashboard-mobile');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('html.winter21-motion').waitFor({state:'detached'});
  assert.equal(await page.locator('.ag18-hero .winter21-snow').isVisible(),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>document.body.classList.add('ag-study-testing'));
  await page.locator('html.winter21').waitFor({state:'detached'});
  await page.evaluate(()=>document.body.classList.remove('ag-study-testing'));
  await page.locator('html.winter21').waitFor({state:'attached'});
  await fixed('subject15.html?subject=math');
  await page.locator('html.winter21').waitFor({state:'attached'});
  await page.getByRole('tab',{name:'Машыгуу',exact:true}).click();
  await page.getByRole('button',{name:'Машыгууну баштоо',exact:true}).click();
  await page.locator('#quiz .b15-q').first().waitFor();
  await page.locator('html.winter21').waitFor({state:'detached'});
  await fixed('join.html');
  await page.locator('html.winter21').waitFor({state:'attached'});
  await page.evaluate(()=>{document.body.dataset.screen='q';});
  await page.locator('html.winter21').waitFor({state:'detached'});
  enabled=false;
  const winterResponse=page.waitForResponse(response=>response.url()===base+'/api/winter21');
  await fixed('index.html');
  assert.equal((await (await winterResponse).json()).enabled,false);
  await page.locator('.winter21-quick').waitFor();
  await page.locator('html.winter21').waitFor({state:'detached'});

  const png=await sharp({create:{width:256,height:400,channels:3,background:'#224777'}}).png().toBuffer();
  await fixed('account.html#settings');
  await page.locator('[data-profile-tab=avatar]').click();
  await page.locator('#profilePhoto').setInputFiles({name:'photo.png',mimeType:'image/png',buffer:png});
  await page.locator('#avatarPreview21').waitFor();
  await page.locator('#avatarZoom21').press('ArrowRight');
  await page.locator('#profileSettings button[type=submit]').click();
  await page.locator('#profileDialogStatus').getByText('Профиль сакталды.').waitFor();
  const me=async()=>(await learner.request.get(base+'/api/account/me')).json();
  assert.match((await me()).profile.photo,/^data:image\/webp;base64,/);
  await page.locator('#removePhoto').click();
  await page.locator('#profileSettings button[type=submit]').click();
  await page.locator('#profileDialogStatus').getByText('Профиль сакталды.').waitFor();
  assert.equal((await me()).profile.photo,'');
  await page.locator('[data-profile-back]:visible').click();
  await page.locator('[data-profile-tab=preferences]').click();
  await page.locator('#winterMotion21').uncheck();
  assert.equal(await page.evaluate(()=>localStorage.getItem('agartuu21_winter_motion')),'off');
  enabled=true;
  await fixed('index.html');
  await page.locator('html.winter21').waitFor({state:'attached'});
  assert.equal(await page.locator('html.winter21-motion').count(),0);
  await fixed('topics.html#percent');
  await page.waitForFunction(async()=>{
    const response=await fetch('/api/account/dashboard18',{cache:'no-store'});
    return (await response.json()).resume?.href==='topics.html#percent';
  });
  await fixed('index.html');
  await page.locator('#ag18-continue21 a[href="topics.html#percent"]').waitFor();
  assert.deepEqual(errors,[]);
  const login=await browser.newPage({viewport:{width:1440,height:1000}});
  await login.route('https://www.gstatic.com/firebasejs/**',route=>route.fulfill({
    contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},
    body:route.request().url().endsWith('/firebase-app.js')?'export const initializeApp = value => value;':
      'export const inMemoryPersistence={};export const browserPopupRedirectResolver={};export const initializeAuth=()=>({});export const signOut=async()=>{};'
  }));
  await login.goto(base+'/login14.html');
  await login.locator('#submitAuth:enabled').waitFor();
  await login.locator('#authLanguage21').selectOption('ru');
  await login.getByRole('heading',{name:'Вход в аккаунт',exact:true}).waitFor();
  assert.equal(await login.locator('html').getAttribute('lang'),'ru');
  if(screenshots)await login.screenshot({path:path.join(screenshots,'login-desktop.png'),animations:'disabled'});
  await login.locator('#register').click();
  await login.getByRole('heading',{name:'Регистрация ученика'}).waitFor();
  await login.setViewportSize({width:390,height:844});
  assert(await login.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(screenshots)await login.screenshot({path:path.join(screenshots,'register-mobile.png'),animations:'disabled'});
  console.log(`PASS ${browser.browserType().name()} Winter 21: compact dashboard, seasonal controls, photo crop and delete, login locale, and 10 viewport widths.`);
}

async function run() {
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    await check(browser,base,process.env.AGARTUU_WINTER_SCREENSHOTS);
    await browser.close();
    if (process.env.AGARTUU_WEBKIT==='1') {
      browser=await webkit.launch(process.env.WEBKIT_PATH ? {executablePath:process.env.WEBKIT_PATH} : {});
      await check(browser,base);
    }
  } finally {
    await browser?.close();
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(directory,{recursive:true,force:true});
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
