'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {chromium,webkit} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const root = fs.mkdtempSync(path.join(os.tmpdir(),'agartuu-checkout-'));
const screenshots = process.env.AGARTUU_CHECKOUT_SCREENSHOTS;
for (const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
process.env.ORT_DATA_DIR = root;
process.env.AGARTUU_BILLING_TEST = '1';
require('../firebase-server').verify = async token=>({email:token+'@example.invalid',sub:token,exp:Date.now()/1000+3600});
fs.writeFileSync(path.join(root,'accounts.json'),JSON.stringify(Object.fromEntries(['chromium','webkit'].map(engine=>[
  'teacher-'+engine+'@example.invalid',{verified:true,role:'teacher',firebaseUid:'teacher-'+engine,profile16:{language:'ru'}}
]))));
const {server,io} = require('../server');

test('Mobile checkout, school and Olympiad practice, AI link and QR from the test builder',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(root,{recursive:true,force:true});
  });
  const base = 'http://127.0.0.1:'+server.address().port;
  const engines = [[chromium,{executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']}]];
  if (process.env.AGARTUU_WEBKIT==='1') engines.push([webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{}]);
  for (const [engine,options] of engines) {
    const browser = await engine.launch(options);
    try {
      const context = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
      const session = await context.request.post(base+'/api/account/firebase',{data:{idToken:'student-'+engine.name()}});
      assert.equal(session.status(),200);
      const {profileId} = await session.json();
      const language = await context.request.post(base+'/api/account/language',{data:{profileId,language:'ru'}});
      assert.equal(language.status(),200);
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(base+'/plans.html');
      await page.getByRole('button',{name:'Активировать подарок'}).click();
      await page.getByText('Подарок активирован.').waitFor();
      await page.getByRole('link',{name:'Подключить тариф'}).click();
      await page.getByRole('heading',{name:'Оформление подписки'}).waitFor();
      await page.getByRole('button',{name:'Создать тестовый заказ'}).click();
      const qr = page.getByRole('img',{name:'Тестовый QR-код для открытия заказа'});
      await qr.waitFor();
      await qr.evaluate(image=>image.decode());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if (screenshots && engine.name()==='chromium') {
        fs.mkdirSync(screenshots,{recursive:true});
        await page.screenshot({path:path.join(screenshots,'checkout-finik-mobile.png'),animations:'disabled'});
      }
      await page.getByRole('button',{name:'Подтвердить тестовую оплату'}).click();
      await page.getByRole('heading',{name:'Тестовая оплата подтверждена'}).waitFor();
      await page.getByRole('button',{name:'Выполнить тестовый возврат'}).click();
      await page.getByRole('heading',{name:'Тестовый возврат выполнен'}).waitFor();
      await page.getByRole('button',{name:'Новый заказ'}).click();
      await page.getByRole('radio',{name:'Freedom Pay'}).check();
      await page.setViewportSize({width:1440,height:960});
      if (screenshots && engine.name()==='chromium')
        await page.screenshot({path:path.join(screenshots,'checkout-freedom-desktop.png'),animations:'disabled'});
      await page.getByRole('button',{name:'Создать тестовый заказ'}).click();
      await page.getByRole('heading',{name:'Ожидает подтверждения'}).waitFor();
      assert.equal(await qr.count(),0);
      await page.getByRole('button',{name:'Отменить заказ'}).click();
      await page.getByRole('heading',{name:'Отменён',exact:true}).waitFor();
      await page.reload();
      await page.getByText(/Тестовые заказы ·/).click();
      await page.getByRole('button',{name:/Freedom Pay.*Отменён/}).click();
      await page.getByRole('heading',{name:'Отменён',exact:true}).waitFor();
      await page.setViewportSize({width:390,height:844});
      await page.goto(base+'/school22.html');
      await page.getByRole('button',{name:'Практика',exact:true}).click();
      // Start and answer share a POST endpoint. Do not reload as soon as
      // the start response arrives while the selection is still in flight.
      const [saved]=await Promise.all([
        page.waitForResponse(response=>{
          const req=response.request();
          if(!response.url().endsWith('/api/account/school22') || req.method()!=='POST')return false;
          const body=req.postDataJSON();
          return body.action==='answer' && body.track==='school' && body.index===0;
        }),
        page.getByRole('radio',{name:'9',exact:true}).check()
      ]);
      assert.equal(saved.status(),200);
      const {exam}=await saved.json();
      assert.equal(exam.id,saved.request().postDataJSON().id);
      assert.equal(exam.items[0].options[exam.answers[0]],'9');
      await page.reload();
      assert(await page.getByRole('radio',{name:'9',exact:true}).isChecked());
      await page.getByRole('button',{name:'Завершить',exact:true}).click();
      await page.getByText('Результат · 1 / 1').waitFor();
      if (screenshots && engine.name()==='chromium') {
        await page.setViewportSize({width:1250,height:1000});
        await page.screenshot({path:path.join(screenshots,'school-curriculum.png'),animations:'disabled',fullPage:true});
        await page.setViewportSize({width:390,height:844});
      }
      const statusResponse=page.waitForResponse(response=>response.url().endsWith('/api/account/ai20/status'));
      await page.getByRole('link',{name:'Подсказка AI'}).click();
      assert.equal((await statusResponse).status(),200);
      await page.locator('#ai20App > *').first().waitFor();
      await page.goto(base+'/olympiad22.html');
      await page.getByRole('combobox',{name:'Уровень подготовки'}).selectOption('2');
      await page.getByRole('button',{name:'Начать олимпиаду',exact:true}).click();
      await page.getByRole('timer').waitFor();
      await page.getByRole('radio',{name:'Нет, клеток двух цветов стало разное число',exact:true}).check();
      await page.getByRole('group',{name:/На сетке идут/}).getByRole('radio',{name:'4',exact:true}).check();
      await page.getByRole('radio',{name:'Вторник',exact:true}).check();
      await page.getByRole('group',{name:/Из девяти монет/}).getByRole('radio',{name:'2',exact:true}).check();
      await page.getByRole('button',{name:'Завершить',exact:true}).click();
      await page.getByText('Результат · 4 / 4').waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if (screenshots && engine.name()==='chromium')
        await page.screenshot({path:path.join(screenshots,'olympiad-school.png'),animations:'disabled'});

      const teacher = await browser.newContext({serviceWorkers:'block'});
      assert.equal((await teacher.request.post(base+'/api/account/firebase',{data:{idToken:'teacher-'+engine.name()}})).status(),200);
      const host = await teacher.newPage();
      host.setDefaultTimeout(10000);
      host.on('pageerror',error=>errors.push(error.message));
      await host.goto(base+'/test-builder.html?schoolLesson=physics-7-2');
      assert.equal(await host.locator('[data-field=question]').first().inputValue(),'Масса 240 г, объём 80 см³. Какова плотность?');
      await host.locator('#testForm input[name=name]').fill('Proba');
      await host.locator('[data-field=kind]').first().selectOption('boolean');
      await host.locator('[data-field=question]').first().fill('3 × 3 = 9');
      await host.locator('#testForm button[type=submit]').click();
      await host.waitForFunction(()=>document.querySelector('#liveTest').href.includes('?test='));
      await host.locator('#liveTest').click();
      await host.locator('#create').click();
      await host.getByText('Свободные места 15 / 15').waitFor();
      assert.deepEqual(errors,[]);
    } finally { await browser.close(); }
  }
});
