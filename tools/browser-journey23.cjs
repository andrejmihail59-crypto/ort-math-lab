'use strict';
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'journey23-'));
for(const key of ['RENDER','DATABASE_URL','ORT_HTTPS'])delete process.env[key];
process.env.ORT_DATA_DIR=dir;
process.env.ORT_ADMIN_EMAIL='owner@example.invalid';
process.env.ORT_ADMIN_UID='owner';
const learner='student@example.invalid',staff='teacher@example.invalid';
const today=new Date().toISOString();
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({
  ['owner@example.invalid']:{adminGranted:true,verified:true,firebaseUid:'owner',profile16:{language:'ru',name:'Айдана'}},
  [learner]:{role:'student',verified:true,firebaseUid:'student',profile16:{language:'ky',name:'Айдана Токтосунова',target:230},
    journey23:{job:'Инженер',university:'knu',pace:3},
    results:[{id:'practice23',mode:'exam',score:178,maxScore:245,total:25,correct:18,completedAt:today,breakdown:[{id:'B',total:25,correct:18}]}]},
  ['peer@example.invalid']:{role:'student',verified:true,firebaseUid:'peer',profile16:{language:'ru'}},
  [staff]:{role:'teacher',verified:true,firebaseUid:'teacher',profile16:{language:'ru'}}
}));
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Date.now()/1000+3600});
const {server,io}=require('../server');
async function check(engine,opts){
  const browser=await engine.launch(opts);
  const base='http://127.0.0.1:'+server.address().port;
  const folder=process.env.AG23_SHOTS;
  async function shot(name,target=page){
    if(folder&&engine===chromium){
      fs.mkdirSync(folder,{recursive:true});await target.evaluate(()=>document.fonts.ready);
      await target.screenshot({path:path.join(folder,name+'.png'),animations:'disabled'});
    }
  }
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1672,height:941}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.setDefaultTimeout(12000);
  const request=page.request;
  // Leaving the lesson while its initial GET or post-submit refresh is
  // outstanding aborts a same-origin request in WebKit. Verify both boundaries.
  const results=method=>page.waitForResponse(r=>r.url()===base+'/api/account/subject-results'&&r.request().method()===method);
  async function readResult(response){
    const timer=AbortSignal.timeout(12000);
    return Promise.race([response.json(),new Promise((_,reject)=>{
      timer.addEventListener('abort',()=>reject(new Error('Timed out reading subject '+response.request().method())),{once:true});
    })]);
  }
  async function open(path){
    if(!path.startsWith('subject15.html'))return page.goto(base+'/'+path);
    const [loaded]=await Promise.all([results('GET'),page.goto(base+'/'+path)]);
    assert.equal(loaded.status(),200);
    assert(Array.isArray((await readResult(loaded)).results));
  }
  async function submitSubject(){
    const [saved,loaded]=await Promise.all([results('POST'),results('GET'),page.locator('#quiz form > button').click()]);
    assert.equal(saved.status(),200);
    assert.equal(loaded.status(),200);
    const {id,subject}=saved.request().postDataJSON();
    const {result}=await readResult(saved);
    assert(id&&result.id===id&&result.subject===subject);
    assert.deepEqual((await readResult(loaded)).results.find(r=>r.id===id),result);
    assert(await page.evaluate(id=>{
      const pending=window.ORT_PROFILE12.key('agartuu16_subject_pending');
      return !JSON.parse(localStorage.getItem(pending)||'[]').some(r=>r.id===id);
    },id));
  }
  async function login(idToken){
    const user=await (await request.post(base+'/api/account/firebase',{data:{idToken}})).json();
    // API-only test logins skip the profile activation normally performed by the login screen.
    // Initialise it before the dashboard opens to avoid a concurrent profile-migration reload.
    assert.match(user.profileId,/^[a-f0-9]{32}$/);
    if(page.url()==='about:blank'){
      await page.addInitScript(id=>{
        if(!localStorage.getItem('ort12_active_profile'))localStorage.setItem('ort12_active_profile',id);
      },user.profileId);
    }else{
      await page.evaluate(id=>localStorage.setItem('ort12_active_profile',id),user.profileId);
    }
    return user;
  }
  try{
    assert.equal((await request.get(base+'/api/account/journey23')).status(),401);
    const owner=await login('owner');
    const mode=async value=>{
      if(!await page.locator('#ag16Mode').isVisible())await page.locator('#ag17ProfileToggle').click();
      await Promise.all([page.waitForEvent('domcontentloaded'),page.locator('#ag16Mode').selectOption(value)]);
    };
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:900});
      // The shell mounts before the three account-bound subscription reads.
      // Await the actual editor before navigating or replacing the owner session.
      await open('admin16.html#subscriptions');
      await page.locator('#subscriptionCatalog').waitFor({state:'attached'});
      await page.locator('#ag16Mode option[value=student]').waitFor({state:'attached'});
      await mode('student');
      await page.locator('#ag16Nav .ag17-more .ag24-archive').waitFor({state:'attached'});
      assert.equal(await page.locator('#ag16Nav [data-menu-key=journey]').count(),1);
      assert.equal(await page.locator('#ag16Nav .ag17-more [data-menu-key=journey]').getAttribute('href'),'journey23.html');
      assert.equal(await page.locator('#ag16Bottom [data-menu-key=journey]').count(),0);
      assert.deepEqual(await page.locator('#ag16Nav .ag24-archive a').evaluateAll(as=>as.map(a=>a.dataset.menuKey)),['mistakes','challenge']);
      assert.equal(await page.locator('#ag16Bottom [data-menu-key=challenge],#ag16Bottom [data-menu-key=mistakes]').count(),0);
      assert.equal(await page.evaluate(()=>window.ORT_PROFILE12.id),owner.profileId);
      await open('journey23.html');
      await page.locator('.stop').first().waitFor();
      assert.match(await page.locator('#routeInfo').innerText(),/Предпросмотр/);
      await shot('preview-'+width);
      await page.locator('.stop').nth(3).click();
      await page.locator('[name=target]').fill('210');
      await page.locator('#content button.cta:not([type=button])').click();
      await page.getByText('210+',{exact:true}).waitFor();
      assert.equal((await request.get(base+'/api/account/journey23')).status(),403);
      assert.equal((await request.get(base+'/api/account/me')).status(),200);
      await open('plans.html');
      const pair=async(role)=>{
        await page.locator('.ag-plan-card').first().waitFor();
        assert.deepEqual(await page.locator('.ag-plan-card h2').allTextContents(),role==='teacher'?['TEACHER FREE','TEACHER PRO']:['FREE','PREMIUM']);
        assert.equal(await page.locator('#planCards a[href*=checkout]').count(),0);
        assert.equal(await page.locator('[data-menu-key=lab]').count(),0);
        assert.equal((await (await request.get(base+'/api/account/me')).json()).role,'admin');
        await shot('preview-'+role+'-'+width);
      };
      await pair('student');
      await mode('teacher');await pair('teacher');
      assert.equal(await page.locator('#ag16Nav [data-menu-key=journey]').count(),0);
      await mode('admin');
      await page.waitForURL('**/admin16.html#subscriptions');
      await page.locator('#subscriptionCatalog').waitFor({state:'attached'});
    }
    await page.setViewportSize({width:1672,height:941});
    const teacher=await login('teacher');
    const goal={target:230,university:'knu',pace:3,job:'Инженер'};
    const post=data=>request.post(base+'/api/account/journey23',{data:{...goal,...data}});
    assert.equal((await post({profileId:teacher.profileId})).status(),403);
    assert.equal((await post({profileId:owner.profileId})).status(),409);
    // Test the shared geometry with a fresh student cache, before any teacher studio can load.
    const fresh=await browser.newPage({viewport:{width:390,height:820},hasTouch:true,isMobile:true});
    const signed=await (await fresh.request.post(base+'/api/account/firebase',{data:{idToken:'student'}})).json();
    await fresh.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),signed.profileId);
    await fresh.goto(base+'/subject15.html?subject=math');
    const chapter=fresh.locator('details[data-topic="Геометрия"]');
    await chapter.locator('summary').first().tap();
    await chapter.locator('.scene-trigger').first().tap();
    await fresh.locator('#scene[data-renderer]').waitFor({timeout:20000});
    assert.equal(await fresh.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('math-studio17.js'))),false);
    assert.equal((await fresh.request.get(base+'/math-studio17.js')).status(),403);
    await fresh.close();
    await open('lab23.html#cell');
    await page.locator('#scene[data-renderer]').waitFor();await shot('cell-ru');
    const {profileId}=await login('student');
    assert.equal((await post({profileId:teacher.profileId})).status(),409);
    assert.equal((await post({profileId,target:300})).status(),400);
    assert.equal((await post({profileId})).status(),200);
    await open('journey23.html');
    await page.locator('.stop').first().waitFor();
    assert.equal(await page.locator('.stop').count(),5);
    assert((await page.locator('#progress').innerText()).includes('178'));
    for(const [width,height] of [[1672,941],[1280,768],[820,1050],[390,846],[320,690]]){
      await page.setViewportSize({width,height});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
      await shot('journey-'+width);
    }
    await page.locator('.stop').nth(3).click();
    await page.locator('[name=target]').fill('222');
    await page.locator('#content button.cta:not([type=button])').click();
    await page.waitForSelector('dialog:not([open])',{state:'attached'});
    await page.reload();
    await page.getByText('222+',{exact:true}).waitFor();
    await page.locator('#theme').click();await shot('dark');
    await page.locator('#progress .heading').click();await page.locator('dialog h2').waitFor();
    await page.setViewportSize({width:1280,height:850});
    await open('lab23.html#cube');
    await page.waitForFunction(()=>document.querySelector('#formula').textContent.includes('27'));
    await page.locator('#scene[data-renderer]').waitFor();
    await shot('lab');
    await page.locator('#predict input').fill('64');await page.locator('#predict button').click();
    assert.match(await page.locator('#answer').innerText(),/Туура|Верно/);
    for(const m of require('../lab23-models')){
      await page.evaluate(id=>{location.hash=id},m.id);
      await page.waitForFunction(id=>document.querySelector('#models23').value===id,m.id);
      await page.locator('#variables input').first().press('ArrowRight');
      assert((await page.locator("#lesson").innerText()).length>35,m.id);
      assert.equal(await page.locator('#formula math').count(),m.value(...m.vars.map(v=>v.value)).length,m.id);
      assert(await page.locator('#rule math').count()>0,m.id);
      assert(!/NaN|Infinity|undefined/.test(await page.locator('#formula').innerText()),m.id);
    }
    await page.locator('#controls button').first().click();
    await page.locator('#controls button').first().click();
    for(const [subject,topic,id,width] of [['biology','Анатомия','heart',390],['physics','Механика','newton',820],['math','Геометрия','cube',1440]]){
      await page.setViewportSize({width,height:910});
      await open('subject15.html?subject='+subject);
      const lesson=page.locator('#subjectTheory details[data-topic="'+topic+'"]');
      await lesson.locator('summary').first().waitFor();
      assert(!await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('three.module'))));
      await lesson.locator('summary').first().click();
      await lesson.locator('.scene-trigger').first().click();
      const stage=page.locator('#scene[data-renderer]');
      await stage.waitFor();
      const renderer=await stage.getAttribute('data-renderer');
      if(process.env.REQUIRE_WEBGL==='1'&&engine===chromium)assert.equal(renderer,'webgl');
      assert.equal(await page.locator('#models23').inputValue(),id);
      if(id==='heart'&&renderer==='webgl')await page.locator('#scene[data-anatomy=glb]').waitFor({timeout:45000});
      await stage.press('ArrowRight');
      await page.locator('#controls button').nth(2).click();
      await stage.evaluate(canvas=>canvas.scrollIntoView({block:'center'}));
      await shot('embedded-'+id);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'overflow '+subject);
      if(subject==='biology'){
        await page.locator('#models23').selectOption('lungs');
        if(renderer==='webgl')await page.locator('#scene[data-anatomy=glb]').waitFor({timeout:45000});
        await page.locator('#parts button').first().click();
        await shot('embedded-lungs');
      }
      if(subject==='math'){
        await lesson.getByRole('button',{name:/Тема боюнча тест|Тест по теме/}).click();
        await page.locator('#quiz .scene-trigger').first().click();
        await page.locator('#quiz #scene[data-renderer]').waitFor();
        assert.equal(await page.locator('#quiz :is(#variables,#formula,#predict,#lesson,#explain,#parts)').count(),0);
        await shot('test-figure');
        for(const field of await page.locator('#quiz fieldset').all())await field.locator('input').first().check();
        await submitSubject();
        await page.locator('#quiz .replay23').waitFor();
      }
    }
    await open('subject15.html?subject=history');
    await page.locator('#subjectTheory button').filter({hasText:'1992'}).click();
    assert.match(await page.locator('#subjectTheory [aria-live=polite]').first().innerText(),/2-март|2 марта/);
    await open('subject15.html?subject=geography');
    await page.locator('#subjectTheory .scene-badge').first().waitFor();
    assert.equal(await page.locator('#scene').count(),0);
    await page.getByRole('tab').nth(1).click();
    await page.locator('#agCount').selectOption('2');
    await page.locator('#subjectPractice button').first().click();
    await page.locator('#quiz input[name=q0]').first().check();
    await page.locator('#quiz input[name=q0]').nth(1).check();
    await page.locator('#quiz input[name=q1]').first().check();
    await submitSubject();
    await page.locator('#quiz .replay23 nav button').first().click();
    assert.match(await page.locator('#quiz details[open]').first().innerText(),/→/);
    await open('challenge23.html#story');
    const download=page.waitForEvent('download');
    await page.locator('#stories button').first().click();
    const file=await (await download).path();
    const meta=await require('sharp')(file).metadata();
    assert.equal(meta.width,1080);assert.equal(meta.height,1920);
    await page.locator('#round button').first().click();
    await page.locator('#round fieldset').first().waitFor();
    const questions=await page.locator('#round legend').allTextContents();
    for(const field of await page.locator('#round fieldset').all())await field.locator('input').first().check();
    await page.locator('#round form button').click();
    await page.locator('#round > button').click();
    const url=await page.locator('#round input[readonly]').inputValue();
    assert.match(url,/challenge23.html#[-a-f0-9]{36}$/);
    await shot('challenge');
    // A recipient opens the invite in their own session. Reusing the sender's tab
    // races the home page reload when the active local profile changes in WebKit.
    const peer=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:910}});
    peer.on('pageerror',e=>errors.push(e.message));
    const recipient=await (await peer.request.post(base+'/api/account/firebase',{data:{idToken:'peer'}})).json();
    assert(recipient.profileId && recipient.profileId!==profileId);
    await peer.goto(url);
    await peer.locator('#round button').first().waitFor();
    const started=peer.waitForResponse(r=>r.url().endsWith('/api/account/challenge23'));
    await peer.locator('#round button').first().click();
    const response=await (await started).json();
    assert.equal(typeof response.opponent,'number');
    assert(!JSON.stringify(response).match(/answer|explanation|@example|profileId/));
    await peer.locator('#round fieldset').first().waitFor();
    assert.deepEqual(await peer.locator('#round legend').allTextContents(),questions);
    await peer.goto(base+'/journey23.html');await peer.locator('.stop').first().waitFor();
    assert.equal(await peer.locator('#progress b').first().innerText(),'—');
    await shot('journey-ru',peer);
    if(errors.length)throw Error(errors.join('\n'));
    console.log('PASS Journey, goal ownership, responsive layouts and all Lab scenes',engine.name());
  }catch(e){console.error(errors,await page.locator('body').innerText().then(s=>s.slice(0,270)));throw e}
  finally{await browser.close()}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    await check(chromium,{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
    if(process.env.AGARTUU_WEBKIT==='1')await check(webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{});
  }finally{await new Promise(resolve=>io.close(resolve));fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
