'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const directory = fs.mkdtempSync(path.join(os.tmpdir(),'agartuu-learning20-'));
delete process.env.DATABASE_URL;
delete process.env.RENDER;
process.env.ORT_DATA_DIR = directory;
process.env.ORT_FEATURE_DIAGNOSTIC = 'on';
require('../firebase-server').verify = async token => ({
  email:token+'@example.invalid', sub:token, exp:Math.floor(Date.now()/1000)+3600
});
const {server,io} = require('../server');
const screenshots = process.env.AGARTUU_LEARNING_SCREENSHOTS;

async function run() {
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    for (const mobile of [false,true]) {
      const label = mobile ? 'mobile' : 'desktop';
      const page = await browser.newPage({viewport:mobile ? {width:390,height:844} : {width:1440,height:1000},
        isMobile:mobile,hasTouch:mobile,colorScheme:mobile ? 'dark' : 'light'});
      page.setDefaultTimeout(12_000);
      page.setDefaultNavigationTimeout(35_000);
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      assert.equal((await page.request.post(base+'/api/account/firebase',{data:{idToken:'learning-'+label}})).status(),200);
      await page.goto(base+'/smart-study.html#diagnostic');
      const form = page.locator('#diagnosticSetup');
      await form.waitFor().catch(async error=>{
        throw Error((await page.locator('main').innerText())+' '+errors.join(' '),{cause:error});
      });
      assert.equal(await form.getByRole('link').getAttribute('href'),'/ort-platform.html#setup');
      if (mobile) {
        await page.locator('#smartLanguage').selectOption('ru');
        await form.getByRole('button',{name:'Начать',exact:true}).waitFor();
      }
      await form.getByRole('button',{name:mobile?'Начать':'Баштоо',exact:true}).click();
      const sections = new Set();
      const keys = new Set();
      for (let number=1; number<=15; number++) {
        await page.waitForFunction(n=>document.querySelector('#diagnosticProgress').textContent.endsWith(n+' / 15'),number);
        const response = await page.request.get(base+'/api/account/diagnostic');
        assert.match(response.headers()['cache-control'],/no-store/);
        const {attempt} = await response.json();
        assert.equal(attempt.number,number);
        assert.equal(attempt.language,mobile?'ru':'ky');
        assert(!keys.has(attempt.question.canonicalId));
        keys.add(attempt.question.canonicalId);
        sections.add(attempt.question.section);
        for (const field of ['right','explanation','solution']) assert(!Object.hasOwn(attempt.question,field));
        if (number % 5 === 0) await page.locator('#diagnosticSkip').click();
        else {
          await page.locator('#diagnosticAnswers input').first().check();
          await page.locator('#diagnosticQuestion [type=submit]').click();
        }
      }
      assert.equal(sections.size,5);
      await page.locator('#diagnosticResult .smart-knowledge-preview').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const saved = await page.request.get(base+'/api/account/diagnostic').then(response=>response.json());
      assert.equal(saved.last.report.total,15);
      assert.equal(saved.last.report.skipped,3);
      assert.equal(saved.last.report.sections.length,5);
      assert(saved.last.review.some(row=>row.solution));
      if (screenshots) {
        fs.mkdirSync(screenshots,{recursive:true});
        await page.evaluate(()=>document.fonts.ready);
        await page.locator('#diagnosticResult').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(screenshots,'diagnostics-'+label+'.png'),animations:'disabled'});
      }
      await page.goto(base+'/learning20.html#map');
      await page.locator('.learning20-topic').first().waitFor();
      const before = await page.locator('.learning20-topic').count();
      await page.locator('.learning20-filters select').first().selectOption('D');
      assert(await page.locator('.learning20-topic').count()<before);
      const target = await page.locator('.learning20-topic h3 a').first().getAttribute('href');
      assert.match(target,/^\/topics\.html#/);
      const accountMap = await page.request.get(base+'/api/account/learning20/map?language='+saved.last.report.language)
        .then(response=>response.json());
      assert(accountMap.topics.some(row=>row.evidence>0));
      const anonymous = await browser.newContext();
      assert.equal((await anonymous.request.get(base+'/api/account/learning20/map')).status(),401);
      await anonymous.close();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if (screenshots) await page.screenshot({path:path.join(screenshots,'knowledge-map-'+label+'.png'),animations:'disabled'});
      await page.goto(base+'/learning20.html#practice');
      await page.getByRole('button',{name:mobile?'Начать практику':'Машыгууну баштоо'}).click();
      for (let number=1; number<=6; number++) {
        await page.waitForFunction(n=>document.querySelector('.learning20-panel > p')?.textContent?.startsWith(n+' / 6'),number);
        const snapshot = await page.request.get(base+'/api/account/learning20/training').then(response=>response.json());
        assert.equal(snapshot.attempt.number,number);
        assert.equal(snapshot.result,null);
        assert(!Object.hasOwn(snapshot.attempt.question,'answer'));
        assert(!Object.hasOwn(snapshot.attempt.question,'solution'));
        await page.locator('.learning20-question input').first().check();
        await page.locator('.learning20-question [type=submit]').click();
      }
      await page.locator('.ag-answer-card').first().waitFor();
      await page.locator('.ag-answer-card summary').first().click();
      await page.locator('.ag-review-rationales, .ag-review-body ol').first().waitFor();
      const practice = await page.request.get(base+'/api/account/learning20/training').then(response=>response.json());
      assert.equal(practice.result.total,6);
      assert(practice.result.review.every(row=>row.solution));
      if (screenshots) await page.screenshot({path:path.join(screenshots,'adaptive-'+label+'.png'),animations:'disabled'});
      await page.goto(base+'/learning20.html#daily');
      await page.locator('.learning20-week').waitFor();
      await page.locator('details summary').filter({hasText:mobile?'Дни отдыха':'Эс алуу күндөрү'}).click();
      await page.locator('.learning20-rest [type=checkbox]').last().check();
      await page.locator('.learning20-rest [type=submit]').click();
      await page.getByRole('status').filter({hasText:mobile?'Сохранено':'Сакталды'}).waitFor();
      await page.locator('.learning20-panel select').selectOption('5');
      await page.getByRole('button',{name:mobile?'Начать практику':'Машыгууну баштоо'}).click();
      for (let number=1; number<=4; number++) {
        await page.waitForFunction(n=>document.querySelector('.learning20-panel > p')?.textContent?.startsWith(n+' / 4'),number);
        await page.locator('.learning20-question input').first().check();
        await page.locator('.learning20-question [type=submit]').click();
      }
      await page.locator('.learning20-week-day').filter({hasText:'✓'}).waitFor();
      const daily = await page.request.get(base+'/api/account/learning20/training?mode=daily').then(response=>response.json());
      assert.deepEqual(daily.calendar.restDays,[7]);
      assert.equal(daily.calendar.week.length,7);
      assert.equal(daily.calendar.month.questions,4);
      assert.equal(daily.result.minutes,5);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if (screenshots) await page.screenshot({path:path.join(screenshots,'daily-'+label+'.png'),animations:'disabled'});
      await page.goto(base+'/ai20.html');
      await page.getByText(mobile?'AI-учитель сейчас отключён.':'AI мугалим азыр өчүк.',{exact:false}).waitFor();
      assert.equal(await page.locator('.ai20-compose textarea').count(),0);
      assert.equal((await page.request.get(base+'/api/account/admin/ai20')).status(),403);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if (screenshots) await page.screenshot({path:path.join(screenshots,'ai-status-'+label+'.png'),animations:'disabled'});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('PASS Chromium learning: bilingual diagnostics, knowledge map, adaptive practice, daily calendar and disabled AI fallback.');
  } finally {
    await browser?.close();
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(directory,{recursive:true,force:true});
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
