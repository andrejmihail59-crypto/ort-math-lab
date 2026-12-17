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
const {server,io} = require('../server');

test('Mobile Finik and Freedom Pay checkout simulations, gift, cancellation and refund',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(root,{recursive:true,force:true});
  });
  const base = 'http://127.0.0.1:'+server.address().port;
  const engines = [[chromium,{executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']}]];
  if (process.env.AGARTUU_WEBKIT==='1') engines.push([webkit,{}]);
  for (const [engine,options] of engines) {
    const browser = await engine.launch(options);
    const stop = ()=>browser.close();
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
      await page.getByRole('link',{name:'Оформить тестовый заказ'}).click();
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
      await page.getByRole('combobox').selectOption('freedomPay');
      await page.getByRole('button',{name:'Создать тестовый заказ'}).click();
      await page.getByRole('heading',{name:'Ожидает подтверждения'}).waitFor();
      assert.equal(await qr.count(),0);
      await page.getByRole('button',{name:'Отменить заказ'}).click();
      await page.getByRole('heading',{name:'Отменён',exact:true}).waitFor();
      await page.setViewportSize({width:1440,height:960});
      if (screenshots && engine.name()==='chromium')
        await page.screenshot({path:path.join(screenshots,'checkout-freedom-desktop.png'),animations:'disabled'});
      await page.reload();
      await page.getByRole('heading',{name:'Тестовые заказы'}).waitFor();
      await page.getByRole('button',{name:/Freedom Pay.*Отменён/}).click();
      await page.getByRole('heading',{name:'Отменён',exact:true}).waitFor();
      assert.deepEqual(errors,[]);
    } finally { await stop(); }
  }
});
