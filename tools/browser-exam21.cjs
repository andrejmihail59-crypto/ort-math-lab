'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const fixture=require('../tests/fixtures/assessment17.cjs');
const output=process.env.AGARTUU_EXAM_SCREENSHOTS;
const widths=[320,360,375,390,414,768,1024,1366,1440,1920];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ag21-exam-'));
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
process.env.ORT_DATA_DIR=dir;
process.env.AGARTUU_ASSESSMENT_BANK_FILE=path.join(dir,'private.json');
fs.writeFileSync(process.env.AGARTUU_ASSESSMENT_BANK_FILE,JSON.stringify(fixture()));
require('../firebase-server').verify=async token=>({email:token+'@example.invalid',sub:token,exp:Math.floor(Date.now()/1000)+3600});
const {server,io}=require('../server');

async function check(browser,base,screens) {
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(9000);
  page.setDefaultNavigationTimeout(35_000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let winter=true;
  await page.route('**/api/winter21',route=>route.fulfill({json:{enabled:winter,exam:false,expiresAt:new Date(Date.now()+3600000)}}));
  const signed=await page.request.post(base+'/api/account/firebase',{data:{idToken:'exam21-'+browser.browserType().name()}});
  const {profileId}=await signed.json();
  assert.equal(signed.status(),200);
  await page.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),profileId);
  const shot=async name=>{
    if (!screens) return;
    fs.mkdirSync(screens,{recursive:true});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(screens,name+'.png'),animations:'disabled'});
  };
  const noOverflow=async name=>{
    for(const width of widths) {
      await page.setViewportSize({width,height:844});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+width);
    }
  };
  const setup=base+'/ort-platform.html#setup';
  const choose=mode=>page.locator('.ag-exam-mode').filter({has:page.locator(`input[value="${mode}"]`)}).click();
  await page.goto(setup);
  const active214 = await page.evaluate(async()=>{
    await window.AGARTUU_PRACTICE.ready('ky');
    const raw=window.ORT_buildBank(window).all;
    const rows=window.AGARTUU_PRACTICE.apply(raw,'ky');
    return {archived:raw.some(row=>String(row.id)==='1211320') && !rows.some(row=>String(row.id)==='1211320'),
      math:rows.find(row=>row.id==='ort214-walk-on-graph-ky')?.figure?.startsWith('<svg'),
      reading:rows.filter(row=>row.passageId==='ort214-museum-fiction').length};
  });
  assert.deepEqual(active214,{archived:true,math:true,reading:10});
  const authored215=await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort215-'));
    const math=rows.find(row=>row.id==='ort215-two-directions-ky');
    const reading=rows.find(row=>row.id==='ort215-ky-seed-cards');
    const comparison=rows.find(row=>row.id==='ort215-strict-negative-ky');
    return {total:rows.length,skills:new Set(rows.map(row=>row.skillFamilyId)).size,
      graph:math?.diagram.startsWith('<svg'),text:reading?.passage.split('\n\n').length,columns:comparison?.columns.length};
  });
  assert.deepEqual(authored215,{total:70,skills:7,graph:true,text:2,columns:2});
  const authored216=await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort216-'));
    const byId=new Map(rows.map(row=>[row.id,row]));
    return {
      total:rows.length, families:new Set(rows.map(row=>row.skillFamilyId)).size,
      columns:byId.get('ort216-a-median-areas')?.columns.length,
      diagram:byId.get('ort216-a-median-areas')?.figure.includes('<svg'),
      table:byId.get('ort216-b-split-odometer')?.figure.includes('<table'),
      passage:rows.filter(row=>row.passageId==='ort216-reading-market-bell').length
    };
  });
  assert.deepEqual(authored216,{total:410,families:41,columns:2,diagram:true,table:true,passage:5});
  const authored217=await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217-'));
    const graph=rows.find(row=>row.id==='ort217-a-graph-duration');
    const table=rows.find(row=>row.id==='ort217-b-graph-wait-resume');
    const passage=rows.filter(row=>row.passageId==='ort217-reading-reed-roof');
    return {total:rows.length,columns:graph?.columns.length,diagram:graph?.figure.startsWith('<svg'),
      table:table?.figure.startsWith('<table'),passage:passage.length,paragraphs:passage[0]?.passage.split('\n\n').length};
  });
  assert.deepEqual(authored217,{total:200,columns:2,diagram:true,table:true,passage:5,paragraphs:3});
  const expansion = await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217b-'));
    return {total:rows.length, families:new Set(rows.map(row=>row.skillFamilyId)).size,
      figure:rows.find(row=>row.id==='ort217b-b-coordinate-space-diagonal-missing-edge')?.figure?.startsWith('<svg'),
      passages:new Set(rows.filter(row=>row.sec==='D').map(row=>row.passageId)).size};
  });
  assert.deepEqual(expansion,{total:240,families:24,figure:true,passages:10});
  const batch4A = await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217c-'));
    return {total:rows.length,families:new Set(rows.map(row=>row.skillFamilyId)).size,
      columns:rows.find(row=>row.id==='ort217c-a-parallel-figures-midline-sum')?.columns.length,
      table:rows.find(row=>row.id==='ort217c-a-graph-or-rate-meet-speed')?.figure?.startsWith('<table')};
  });
  assert.deepEqual(batch4A,{total:100,families:10,columns:2,table:true});
  const batch4B = await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217d-'));
    return {total:rows.length,families:new Set(rows.map(row=>row.skillFamilyId)).size,
      graph:rows.find(row=>row.id==='ort217d-b-journey-interpolation-intersection')?.figure?.startsWith('<svg')};
  });
  assert.deepEqual(batch4B,{total:50,families:5,graph:true});
  const pairedReading = await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217e-'));
    return {total:rows.length,passages:new Set(rows.map(row=>row.passageId)).size,
      intact:rows.every(row=>row.passage.startsWith('I үзүндү.') && row.passage.includes('\n\nII үзүндү.\n\n'))};
  });
  assert.deepEqual(pairedReading,{total:50,passages:10,intact:true});
  const lastExpansion = await page.evaluate(()=>{
    const rows=window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
      .filter(row=>String(row.id).startsWith('ort217f-'));
    return {total:rows.length,families:new Set(rows.map(row=>row.skillFamilyId)).size,
      columns:rows.find(row=>row.id==='ort217f-a-bounded-algebra-operand-order')?.columns.length,
      table:rows.find(row=>row.id==='ort217f-b-sample-space-restricted-colors')?.figure?.startsWith('<table')};
  });
  assert.deepEqual(lastExpansion,{total:50,families:5,columns:2,table:true});
  await page.locator('link[rel=icon][href^="/icons/agartuu-app22-32.png?v="]').waitFor({state:'attached'});
  const winterManifest=await (await page.request.get(base+'/manifest.webmanifest?edition=winter')).json();
  const standardManifest=await (await page.request.get(base+'/manifest.webmanifest')).json();
  assert.equal(winterManifest.id,standardManifest.id);
  assert.deepEqual(winterManifest.icons,standardManifest.icons);
  assert(standardManifest.icons.some(icon=>icon.src==='/icons/agartuu-app22-512.png'));
  assert.equal(await page.locator('.ag-exam-mode').count(),4);
  assert.equal(await page.locator('.ag-exam-setup-grid').isVisible(),false);
  await noOverflow('setup');
  await page.setViewportSize({width:1440,height:1000});
  await shot('exam-setup-desktop');
  winter=false;
  await page.reload();
  await page.locator('link[rel=icon][href^="/icons/agartuu-app22-32.png?v="]').waitFor({state:'attached'});
  await choose('short');
  await shot('exam-quick-desktop');
  await page.setViewportSize({width:390,height:900});
  await shot('exam-quick-phone');
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#ptSection').selectOption('B');
  await page.locator('#ptCount').selectOption('2');
  await page.locator('#ptLanguage').selectOption('ru');
  await page.locator('[data-action=start]').click();
  await page.locator('.pt-option').first().click();
  assert.equal(await page.locator('.pt-num').count(),2);
  assert.match(await page.locator('#ptClock').textContent(),/^\d\d:\d\d:\d\d$/);
  page.on('dialog',dialog=>dialog.accept());
  await page.locator('[data-action=submit]').click();
  const quick=page.locator('.short213-card');
  await quick.getByRole('heading',{ name:'Ыкчам тесттин жыйынтыгы' }).waitFor();
  assert.equal(await quick.locator('.short213-medal').count(),1);
  assert.match(await quick.getByRole('link',{ name:'Толук сынамык ОРТ' }).getAttribute('href'),/assessment17/);
  for (const [format,size] of [['png',[1440,960]],['story',[1080,1920]]]) {
    const [file] = await Promise.all([page.waitForEvent('download'),quick.locator(`[data-short-image="${format}"]`).click()]);
    const metadata = await require('sharp')(await file.path()).metadata();
    assert.deepEqual([metadata.width,metadata.height],size);
  }
  await shot('short-test-achievement');
  assert.equal(await page.locator('[data-action=certificate]').count(),0);
  await page.locator('[data-go=setup]').first().click();
  await choose('practice');
  await page.locator('#ptSection').selectOption('');
  await page.locator('#ptTopic').selectOption('percent');
  await page.locator('#ptCount').selectOption('1');
  await page.locator('[data-action=start]').click();
  await page.locator('.pt-option').first().waitFor();
  assert.equal(await page.locator('#ptClock').textContent(),'Машыгуу');
  await page.locator('[data-action=submit]').click();
  await page.locator('.exam21-result-card').waitFor();
  await page.locator('[data-go=setup]').first().click();
  assert.equal(await page.locator('.exam21-diagnostic').getAttribute('href'),'smart-study.html#diagnostic');
  await page.goto(base+'/assessment17.html');
  await page.locator('[data-action=full]').click();
  await page.locator('[data-choice]').first().click();
  await page.locator('.ag-exam-numbers .answered').waitFor();
  await page.locator('[data-action=flag]').click();
  await page.locator('.ag-exam-numbers .flagged').waitFor();
  const timed=async()=> (await (await page.request.get(base+'/api/account/assessment17')).json()).attempt;
  const before=await timed();
  await page.reload();
  await page.locator('#assessmentClock').waitFor();
  const after=await timed();
  assert.equal(after.deadline,before.deadline);
  assert.equal(after.id,before.id);
  assert.equal(after.answered,1);
  assert.equal(await page.locator('html.winter21-motion').count(),0);
  assert.equal(await page.locator('.winter21-snow:visible,.winter21-strand:visible,.winter21-tree:visible').count(),0);
  await noOverflow('protected exam');
  await page.setViewportSize({width:1440,height:1000});
  await shot('protected-exam-desktop');
  await page.setViewportSize({width:390,height:844});
  await shot('protected-exam-mobile');
  await page.locator('[data-ag-exam-map]').click();
  await page.locator('dialog.ag181-sheet [data-index="1"]').click();
  await page.locator('.ag-exam-heading h1').getByText('2 / 30').waitFor();
  await page.setViewportSize({width:1440,height:1000});
  for(let part=0;part<5;part++) {
    await page.locator('.ag-exam-map [data-action=advance]').click();
    if(part<4) await page.waitForFunction(async expected=>{
      const r=await fetch('/api/account/assessment17',{cache:'no-store'});
      return (await r.json()).attempt?.part===expected;
    },part+1);
    if (part<4) await page.locator('.ag-exam-heading h1').getByText('1 / 30').waitFor();
  }
  await page.locator('#assessmentResult .exam21-result-card').waitFor();
  await page.locator('#assessmentResult a[href^="https://testing.kg/videolessons/"]').first().waitFor();
  await noOverflow('protected result');
  await page.setViewportSize({width:1440,height:1000});
  await shot('exam-result-desktop');
  await page.setViewportSize({width:390,height:844});
  await shot('exam-result-mobile');
  const review = page.locator('[data-answer-review]');
  await review.locator('[data-review-retry]').click();
  await review.locator('.ag-exam-choices button').first().click();
  await review.locator('[role=status]').filter({hasText:'Туура жооп'}).waitFor();
  await shot('retry-mobile');
  await review.getByRole('button',{name:'Талдоого кайтуу'}).click();
  await review.locator('[data-review-retry]').waitFor();
  await page.locator('[data-action=certificate]').click();
  const dialog=page.locator('.achievement21-dialog[open]');
  await dialog.locator('img').evaluate(image=>image.decode());
  await dialog.getByText('Аты-жөнүмдү жашыруу').click();
  assert.match(await dialog.locator('img').getAttribute('src'),/anonymous=1/);
  await dialog.locator('img').evaluate(image=>image.decode());
  await shot('certificate-mobile');
  assert.match(await dialog.getByRole('link',{name:'PDF'}).getAttribute('href'),/format=pdf/);
  assert.match(await dialog.getByRole('link',{name:'Instagram Stories · 9:16'}).getAttribute('href'),/format=story/);
  await page.goto(await dialog.getByRole('link',{name:'Аныктыгын текшерүү'}).getAttribute('href'));
  await page.getByText('AGARTUU сертификаты ырасталды.').waitFor();
  assert.deepEqual(errors,[]);
  await context.close();
}

test('Stage 2 exam layouts, stable server timer, acknowledged results and certificate journey',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  });
  const base='http://127.0.0.1:'+server.address().port;
  const engines=[[chromium,{executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']},output]];
  if(process.env.AGARTUU_WEBKIT==='1') engines.push([webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{},null]);
  for(const [engine,options,screens] of engines) {
    const browser=await engine.launch(options);
    try { await check(browser,base,screens); }
    finally { await browser.close(); }
  }
});
