'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agartuu-plans-browser-'));
const screenshots = process.env.AGARTUU_SUBSCRIPTION_SCREENSHOTS;
for (const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
process.env.ORT_DATA_DIR = root;
process.env.ORT_ADMIN_EMAIL = 'owner@example.invalid';
process.env.ORT_ADMIN_UID = 'owner';
const fixture = (name, attributes) => ({firebaseUid:name, verified:true,
  profile16:{name, language:'ru'}, ...attributes});
const accounts = {
  'owner@example.invalid':fixture('owner', {adminGranted:true}),
  'student@example.invalid':fixture('student', {profile16:{name:'Айжан Токтосунова', language:'ru'}}),
  'teacher@example.invalid':fixture('teacher', {role:'teacher'})
};
fs.writeFileSync(path.join(root,'accounts.json'),JSON.stringify(accounts));
require('../firebase-server').verify = async token => ({
  email:token+'@example.invalid', sub:token, exp:Date.now()/1000+3600
});
const {server,io} = require('../server');

async function verify(browser, base, output) {
  const errors = [];
  const newPrice = browser.browserType().name() === 'webkit' ? 331 : 329;
  const contexts = [];
  const open = async (who, viewport) => {
    const context = await browser.newContext({viewport, serviceWorkers:'block'});
    contexts.push(context);
    const response = await context.request.post(base+'/api/account/firebase',{data:{idToken:who}});
    assert.equal(response.status(),200);
    const me = await response.json();
    await context.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),me.profileId);
    const page = await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    page.on('dialog',dialog=>dialog.accept());
    page.setDefaultTimeout(9000);
    return {page,me};
  };
  async function capture(page, name) {
    if (!output) return;
    fs.mkdirSync(output,{recursive:true});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(output,name+'.png'),animations:'disabled',fullPage:false});
  }
  const noOverflow = async page => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  try {
    const {page:owner} = await open('owner',{width:1440,height:1000});
    const {page:student,me:pupil} = await open('student',{width:1440,height:1000});
    const {page:teacher} = await open('teacher',{width:390,height:844});
    await Promise.all([
      owner.goto(base+'/admin16.html#subscriptions'),
      student.goto(base+'/plans.html'),
      teacher.goto(base+'/plans.html')
    ]);

    await student.getByRole('heading',{name:'Тарифы для ученика'}).waitFor();
    await student.locator('#activePlan').getByText('STUDENT FREE').waitFor();
    await student.getByLabel('Срок',{exact:true}).selectOption('studentPremium-90');
    await student.getByRole('button',{name:'Рассчитать в тестовом режиме'}).click();
    await student.getByText(/Предварительная сумма.*90.*799/).waitFor();
    await teacher.getByRole('heading',{name:'TEACHER PRO'}).waitFor();
    await teacher.getByLabel('Срок',{exact:true}).selectOption('teacherPro-180');
    for (const [page,role,unavailable] of [[student,'student','TEACHER PRO'],[teacher,'teacher','PREMIUM']]) {
      assert.equal(await page.getByRole('heading',{name:unavailable,exact:true}).count(),0);
      assert.equal(await page.locator('.ag-plan-card').count(),2);
      const {plans} = await (await page.request.get(base+'/api/plans?role=admin')).json();
      assert.deepEqual([...new Set(plans.map(plan=>plan.role))],[role]);
      for (const [width,height,label] of [[1440,1000,'desktop'],[820,1050,'tablet'],[390,900,'mobile'],[320,768,'narrow']]) {
        await page.setViewportSize({width,height});
        await noOverflow(page);
        if (label!=='narrow') await capture(page,'plans-'+role+'-'+label);
      }
    }
    await student.setViewportSize({width:1440,height:1000});
    await teacher.evaluate(()=>window.AGARTUU16.setLanguage('ky'));
    await teacher.getByRole('heading',{name:'Мугалимдин тарифтери'}).waitFor();
    assert.equal(await teacher.locator('.winter21-strand').count(),0);
    await teacher.evaluate(()=>window.AGARTUU16.setLanguage('ru'));
    await teacher.getByRole('heading',{name:'Тарифы для учителя'}).waitFor();

    await owner.getByRole('heading',{name:'Тарифы и подписки',exact:true}).waitFor();
    await owner.getByText('STUDENT PREMIUM',{exact:true}).click();
    await owner.locator('input[name="studentPremium-30-price"]').fill(String(newPrice));
    await owner.getByRole('button',{name:'Сохранить тарифы'}).click();
    await owner.getByText('Тарифы сохранены.',{exact:true}).waitFor();
    await student.getByRole('button',{name:'Рассчитать в тестовом режиме'}).click();
    await student.getByText('Данные изменились. Обновите страницу.').waitFor();
    await owner.getByText('STUDENT PREMIUM',{exact:true}).click();
    await capture(owner,'plans-admin');
    await owner.goto(base+'/admin16.html#users/'+pupil.profileId);
    await owner.getByRole('heading',{name:'Айжан Токтосунова'}).waitFor();
    await owner.locator('#subscriptionGrant').getByLabel('Причина').fill('Проверка выдачи');
    await owner.getByRole('button',{name:'Изменить тариф',exact:true}).click();
    await owner.getByText('Тариф сохранён.',{exact:true}).waitFor();
    await student.reload();
    await student.locator('#activePlan').getByText('STUDENT PREMIUM').waitFor();
    await student.getByRole('button',{name:'Рассчитать в тестовом режиме'}).click();
    await student.getByText(new RegExp('Предварительная сумма.*30.*' + newPrice)).waitFor();
    assert.equal(await student.getByRole('heading',{name:'PREMIUM',exact:true}).count(),1);
    await owner.locator('#subscriptionGrant').getByRole('combobox',{name:/Действие/}).selectOption('revoke');
    await owner.locator('#subscriptionGrant').getByLabel('Причина').fill('Проверка отзыва');
    await owner.getByRole('button',{name:'Изменить тариф',exact:true}).click();
    await owner.getByText('Тариф сохранён.',{exact:true}).waitFor();
    await student.reload();
    await student.locator('#activePlan').getByText('STUDENT FREE').waitFor();
    assert.deepEqual(errors,[]);
  } finally {
    await Promise.all(contexts.map(context=>context.close()));
  }
}

test('Subscription preview and Super Admin flows on desktop and mobile',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(root,{recursive:true,force:true});
  });
  const base = 'http://127.0.0.1:'+server.address().port;
  const engines = [[chromium,{executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']},screenshots]];
  if (process.env.AGARTUU_WEBKIT === '1') engines.push([webkit,process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{},null]);
  for (const [engine,options,output] of engines) {
    const browser = await engine.launch(options);
    try { await verify(browser,base,output); }
    finally { await browser.close(); }
  }
});
