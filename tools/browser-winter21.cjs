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
  'winter-admin@example.invalid':{firebaseUid:'winter-admin',verified:true,adminGranted:true,
    footerContacts181:{contacts:{instagram:'agartuu_test',whatsapp:'996555000000',telegram:'agartuu_preview',email:'support@example.invalid'}}},
  'winter-student@example.invalid':{firebaseUid:'winter-student',verified:true,profile16:{name:'Айдана Сыноо',target:215},
    results:[{id:'winter-result',score:173,maxScore:245,mode:'exam',total:25,correct:18,completedAt:new Date().toISOString()}]},
  'winter-empty@example.invalid':{firebaseUid:'winter-empty',verified:true,profile16:{name:'Текшерүү'}}
}));
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Math.floor(Date.now()/1000)+3600});
const {server,io}=require('../server');
const widths=[320,360,375,390,414,768,1024,1366,1440,1920];

async function check(browser,base,screenshots) {
  const artwork=['winter21','winter217-banner','winter217-footer'];
  for (const file of artwork) {
    const art=await fetch(`${base}/artwork/${file}.webp`);
    assert.match(art.headers.get('content-type'),/image\/webp/i);
  }
  const manifest=await fetch(base+'/manifest.webmanifest');
  assert.match(manifest.headers.get('cache-control'),/no-store/);
  const installed=await manifest.json();
  assert.equal(installed.id,'/');
  assert.equal(installed.name,`AGARTUU ${require('../package.json').version.replace(/\.0$/,'')}`);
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
  page.setDefaultNavigationTimeout(35_000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let enabled=true;
  const winterFixture = route=>route.fulfill({json:{
    enabled,exam:false,expiresAt:new Date(Date.now()+60*60*1000).toISOString()
  }});
  await page.route('**/api/winter21',winterFixture);
  const fixed=(file)=>page.goto(base+'/'+file);
  const shot=async (name,target=page)=>{
    if(!screenshots)return;
    fs.mkdirSync(screenshots,{recursive:true});
    await target.evaluate(async(files)=>{
      await document.fonts.ready;
      await Promise.all(files.map(file=>{
        const background=new Image();
        background.src=`/artwork/${file}.webp`;
        return background.decode();
      }));
    },artwork);
    await target.screenshot({path:path.join(screenshots,name+'.png'),animations:'disabled'});
  };
  await page.setViewportSize({width:1440,height:1000});
  await fixed('index.html');
  await page.locator('.extra31 > summary').click();
  await page.locator('.winter21-quick').waitFor();
  await page.locator('html.winter21-motion').waitFor({state:'attached'});
  const sidebarLogo=page.locator('.ag-brand img');
  await page.waitForFunction(()=>document.querySelector('.ag-brand img')?.naturalWidth>0);
  assert.match(await sidebarLogo.getAttribute('src'),/^\/icons\/agartuu-(standard|winter)\.png$/);
  assert.equal(await page.locator('.ag18-metric').count(),0);
  assert.equal(await page.locator('.winter21-quick a svg').count(),4);
  await page.locator('.season31 .winter21-edition').waitFor();
  assert.equal(await page.locator('.winter21-quote').textContent(),'Жаңы жылга жаңы билим, жаңы максаттар менен!');
  const model=await (await learner.request.get(base+'/api/account/dashboard18')).json();
  const ring=page.locator('.winter21-score-ring');
  assert.equal(await ring.getAttribute('aria-label'),`Акыркы тест · ${model.last.score} / ${model.last.maximum}`);
  assert.equal(await ring.locator('strong').textContent(),Math.round(model.last.score/model.last.maximum*100)+'%');
  assert.equal((await (await learner.request.get(base+'/api/account/ai20/status')).json()).enabled,false);
  assert.equal(await page.locator('.winter21-study-links a[href="ai20.html"]').count(),0);
  const contactLinks=page.locator('.ag181-contact-actions');
  await contactLinks.locator('a[href="mailto:support@example.invalid"]').waitFor({state:'attached'});
  for (const href of ['https://www.instagram.com/agartuu_test','https://wa.me/996555000000','https://t.me/agartuu_preview'])
    assert.equal(await contactLinks.locator(`a[href="${href}"] svg`).count(),1);
  await page.locator('.season31 .winter21-snow').waitFor();
  await page.locator('.season31').scrollIntoViewIfNeeded();
  const flake=page.locator('.season31 .winter21-crystal:visible').first();
  assert.equal(await flake.evaluate(node=>getComputedStyle(node).animationName),'winter21-fall');
  const transform=await flake.evaluate(node=>getComputedStyle(node).transform);
  await page.waitForFunction(previous=>getComputedStyle(document.querySelector('.season31 .winter21-crystal')).transform!==previous,transform);
  assert.equal(await page.locator('.season31 .winter21-wire path').count(),1);
  assert.equal(await page.locator('.season31 .winter21-strand i').first().evaluate(node=>getComputedStyle(node).animationName),'winter21-glow');
  const glow=page.locator('.season31 .winter21-artwork i').first();
  assert.equal(await glow.evaluate(node=>getComputedStyle(node).animationName),'winter217-tree-glow');
  const footer=page.locator('footer.ag181-footer');
  await footer.locator('.winter21-snow').waitFor();
  assert.match(await footer.evaluate(node=>getComputedStyle(node).backgroundImage),/winter217-footer\.webp/);
  for (const icon of await footer.locator('.ag181-footer-emblem,.ag181-social-mark').all())
    assert.equal(await icon.evaluate(node=>getComputedStyle(node,'::after').content),'""');
  await shot('dashboard-desktop');
  if (screenshots) await footer.screenshot({path:path.join(screenshots,'footer-desktop.png')});
  for(const width of widths) {
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>scrollTo(0,0));
  await shot('dashboard-mobile');
  if (screenshots) await footer.screenshot({path:path.join(screenshots,'footer-mobile.png')});
  await page.route('**/api/account/ai20/status',route=>route.fulfill({json:{enabled:true,eligible:true,exam:false}}));
  await page.evaluate(()=>window.AGARTUU_I18N.activate('ru'));
  await page.getByText('В новый год — с новыми знаниями и новыми целями!',{exact:true}).waitFor();
  await page.locator('.winter21-study-links a[href="ai20.html"]').waitFor();
  await page.unroute('**/api/account/ai20/status');
  await page.evaluate(()=>window.AGARTUU_I18N.activate('ky'));
  await page.getByText('Жаңы жылга жаңы билим, жаңы максаттар менен!',{exact:true}).waitFor();
  await page.locator('.winter21-study-links a[href="ai20.html"]').waitFor({state:'detached'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('html.winter21-motion').waitFor({state:'detached'});
  assert.equal(await page.locator('.season31 .winter21-snow').isVisible(),false);
  assert.equal(await glow.isVisible(),false);
  assert.equal(await footer.locator('.winter21-snow').isVisible(),false);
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
  await page.locator('.extra31 > summary').click();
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
  const headerPhoto=page.locator('#ag17Avatar img');
  await headerPhoto.waitFor();
  const uploaded=(await me()).profile.photo;
  assert.match(uploaded,/^data:image\/webp;base64,/);
  assert.equal(await headerPhoto.getAttribute('src'),uploaded);
  const avatarStyle=await headerPhoto.evaluate(image=>{
    const parent=image.closest('summary'), bounds=image.getBoundingClientRect();
    return {circle:getComputedStyle(parent).borderRadius, border:getComputedStyle(parent).borderTopWidth,
      fit:getComputedStyle(image).objectFit, square:Math.abs(bounds.height-bounds.width)<1};
  });
  assert.deepEqual(avatarStyle,{circle:'50%',border:'0px',fit:'cover',square:true});
  await fixed('index.html');
  await headerPhoto.waitFor();
  assert.equal(await headerPhoto.getAttribute('src'),uploaded);
  assert.equal((await learner.request.post(base+'/api/account/logout',{data:{}})).status(),200);
  await fixed('index.html');
  await page.locator('#roleSelection').waitFor();
  await headerPhoto.waitFor({state:'detached'});
  assert.equal((await signIn(learner,'winter-student')).status(),200);
  await fixed('account.html#settings');
  await headerPhoto.waitFor();
  assert.equal(await headerPhoto.getAttribute('src'),uploaded);
  await page.locator('[data-profile-tab=avatar]').click();
  const replacement=await sharp({create:{width:400,height:256,channels:3,background:'#846761'}}).png().toBuffer();
  await page.locator('#profilePhoto').setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:replacement});
  await page.locator('#avatarPreview21').waitFor();
  await page.locator('#profileSettings button[type=submit]').click();
  await page.locator('#profileDialogStatus').getByText('Профиль сакталды.').waitFor();
  const replaced=(await me()).profile.photo;
  assert.notEqual(replaced,uploaded);
  await headerPhoto.waitFor();
  assert.equal(await headerPhoto.getAttribute('src'),replaced);
  await page.locator('#removePhoto').click();
  await page.locator('#profileSettings button[type=submit]').click();
  await page.locator('#profileDialogStatus').getByText('Профиль сакталды.').waitFor();
  assert.equal((await me()).profile.photo,'');
  await headerPhoto.waitFor({state:'detached'});
  assert.equal(await page.locator('#ag17Avatar').textContent(),'АС');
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
  await page.locator('.extra31 > summary').click();
  await page.locator('#ag18-continue21 a[href="topics.html#percent"]').waitFor();
  assert.deepEqual(errors,[]);
  const empty=await browser.newContext();
  assert.equal((await signIn(empty,'winter-empty')).status(),200);
  const noScore=await empty.newPage();
  await noScore.goto(base);
  await noScore.locator('.extra31 > summary').click();
  await noScore.getByText('Биринчи тесттен кийин прогресс көрүнөт.').waitFor();
  assert.equal(await noScore.locator('.winter21-score-ring').count(),0);
  await empty.close();
  const login=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await login.route('**/api/winter21',winterFixture);
  await login.route('https://www.gstatic.com/firebasejs/**',route=>route.fulfill({
    contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},
    body:route.request().url().endsWith('/firebase-app.js')?'export const initializeApp = value => value;':
      'export const inMemoryPersistence={};export const browserPopupRedirectResolver={};export const initializeAuth=()=>({});export const signOut=async()=>{};export const sendPasswordResetEmail=async()=>{};'
  }));
  await login.goto(base);
  await login.locator('#roleSelection .ag-role').first().waitFor();
  await login.locator('html.winter21').waitFor({state:'attached'});
  await shot('role-selection-desktop',login);
  await login.setViewportSize({width:390,height:844});
  await shot('role-selection-mobile',login);
  await login.setViewportSize({width:1440,height:1000});
  await login.locator('#roleSelection a[data-role="teacher"]').click();
  await login.locator('#submitAuth:enabled').waitFor();
  await login.getByRole('heading',{name:'Мугалимдин аккаунтуна кирүү',exact:true}).waitFor();
  await login.locator('html.winter21').waitFor({state:'attached'});
  assert.equal(await login.locator('#google img').evaluate(img=>img.complete && img.naturalWidth>0),true);
  await shot('teacher-login-desktop',login);
  await login.locator('#authBack').click();
  await login.locator('#roleSelection a[data-role="student"]').click();
  await login.locator('#submitAuth:enabled').waitFor();
  await login.locator('#authLanguage21').selectOption('ru');
  await login.getByRole('heading',{name:'Войти как ученик',exact:true}).waitFor();
  assert.equal(await login.locator('html').getAttribute('lang'),'ru');
  await login.locator('html.winter21').waitFor({state:'attached'});
  await shot('student-login-desktop',login);
  await login.locator('#register').click();
  await login.getByRole('heading',{name:'Регистрация ученика'}).waitFor();
  await login.setViewportSize({width:390,height:844});
  assert(await login.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await shot('register-mobile',login);
  await login.locator('#register').click();
  await login.locator('#reset').click();
  await login.getByRole('heading',{name:'Восстановить пароль'}).waitFor();
  await login.locator('#passwordFields').waitFor({state:'hidden'});
  await login.locator('#email').fill('winter-reset@example.invalid');
  await login.locator('#submitAuth').click();
  await login.locator('#authStatus').getByText(/Если адрес зарегистрирован/).waitFor();
  await shot('reset-mobile',login);
  console.log(`PASS ${browser.browserType().name()} Winter 21: score ring, contact links, motion, photo crop and delete, role selection, both languages, registration, password reset, PWA name and 10 widths.`);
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
