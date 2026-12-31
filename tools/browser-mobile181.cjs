'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const widths = [320,360,375,390,393,414,430,480,768,820,1024,1366,1440,1920];
const report = process.env.AGARTUU181_SCREENSHOTS;
const profiles = ['learner','teacher','owner','other'].map(name => name + '@example.invalid');
const [learner, teacher, owner, other] = profiles;
const screens = [
  ['/', '.ag18-layout', learner],
  ['/index.html#ranking', '.ag18-ranking', learner],
  ['/index.html#offline', '#offline', learner],
  ['/ort-platform.html#setup', '.ag-exam-center', learner],
  ['/ort-platform.html#home', '.ag-result-metrics', learner],
  ['/ort-platform.html#mistakes', '.ag-mistake-stats', learner],
  ['/topics.html', '.ag-topic-section', learner],
  ['/smart-study.html#calculator', '#calculatorForm', learner],
  ['/classroom13.html', 'main', learner],
  ['/account.html', '#accountRole', learner],
  ['/account.html#settings', '#settings[open]', learner],
  ['/account.html#myCertificates', '#myCertificates', learner],
  ['/support181.html', '[data-ag-support] form', learner],
  ['/legal181.html#privacy', '#privacy', learner],
  ['/index.html', '.ag18-hero', teacher],
  ['/classroom13.html', 'main', teacher],
  ['/formula.html', '#mathStudio', teacher],
  ['/question-bank17.html', 'main', teacher],
  ['/multiplayer.html', '#create', teacher],
  ['/admin16.html', '#adminPanel h1', owner],
  ['/admin16.html#users', '#adminPanel form', owner],
  ['/join.html', '#joinForm', null],
  ['/login14.html?role=student', '#submitAuth', null]
];
const baseRole = { [learner]:'student', [teacher]:'teacher', [owner]:'teacher', [other]:'student' };
const score = (id, score, days) => ({
  id, mode:'short-exam', score, maxScore:245, total:25, correct:18, day:new Date(Date.now()-days*864e5).toISOString().slice(0,10),
  completedAt:new Date(Date.now()-days*864e5).toISOString(), breakdown:[{ id:'A', correct:4, total:5 },{ id:'B', correct:3, total:5 }]
});

async function run() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-mobile181-'));
  const bank = path.join(dir,'assessment.json');
  const asUser = name => name.split('@')[0];
  process.env.ORT_DATA_DIR = dir;
  process.env.ORT_ADMIN_EMAIL = owner;
  process.env.ORT_ADMIN_UID = 'owner';
  process.env.AGARTUU_ASSESSMENT_BANK_FILE = bank;
  for (const key of ['DATABASE_URL','RENDER','ORT_HTTPS']) delete process.env[key];
  const fixture = require('../tests/fixtures/assessment17.cjs')();
  const example = fixture.questions.find(question=>question.id==='A0');
  const columns = ['\\(\\frac{3}{8} + \\frac{1}{4}\\)', '\\(\\frac{\\sqrt{49}}{12}\\)'];
  example.languages = {
    ky:{ prompt:'А жана Б колонкаларындагы чоңдуктарды салыштырыңыз.', columns,
      explanation:'5/8 саны 7/12 санынан чоң, анткени 60 > 56.' },
    ru:{ prompt:'Сравните величины в колонках А и Б.', columns,
      explanation:'5/8 больше 7/12, так как 60 > 56.' }
  };
  await fs.writeFile(bank, JSON.stringify(fixture));
  await fs.writeFile(path.join(dir,'accounts.json'), JSON.stringify(Object.fromEntries(profiles.map(email => [email,{
    role:baseRole[email], firebaseUid:asUser(email), verified:true, adminGranted:email===owner,
    profile16:{name:email===learner ? 'Айдана Токтосунова' : asUser(email), target:230, language:'ky'},
    results:email===learner ? [score('previous-mobile',188,2),score('recent-mobile',216,0)] : []
  }]))));
  require('../firebase-server').verify = async token => {
    const email = profiles.find(mail=>asUser(mail)===token);
    if (!email) throw Error('Unknown test session');
    return { sub:token, email, exp:Math.floor(Date.now()/1000)+3600 };
  };
  const { server, io } = require('../server');
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser, safari;
  const errors = [];
  const screenshot = async (page, name, element) => {
    if (!report) return;
    await fs.mkdir(report,{recursive:true});
    await page.bringToFront();
    await page.evaluate(()=>document.fonts.ready);
    if (await page.locator('dialog.ag181-sheet[open]').count()) await page.waitForFunction(() =>
      Number(getComputedStyle(document.querySelector('dialog.ag181-sheet[open]')).opacity) === 1);
    const file = path.join(report,name+'.png');
    if (element) await element.screenshot({path:file,animations:'disabled'});
    else await page.screenshot({path:file,animations:'disabled'});
  };
  async function open(engine, user, mobile = {}) {
    const context = await engine.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, colorScheme:'light', ...mobile });
    await context.route('https://www.gstatic.com/firebasejs/**', route => route.fulfill({
      contentType:'application/javascript', headers:{ 'Access-Control-Allow-Origin':'*' },
      body:route.request().url().endsWith('/firebase-app.js') ? 'export const initializeApp = value => value;' : `
        export const inMemoryPersistence={}; export const browserPopupRedirectResolver={}; export const initializeAuth=()=>({});
        export const signOut=async()=>{};`
    }));
    let profileId;
    if (user) {
      const session = await context.request.post(base+'/api/account/firebase',{data:{idToken:asUser(user)}});
      assert.equal(session.status(),200);
      ({profileId} = await session.json());
      await context.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),profileId);
    }
    const page = await context.newPage();
    page.on('pageerror', problem => errors.push([page.url(),problem.message]));
    page.setDefaultTimeout(8000);
    page.setDefaultNavigationTimeout(35_000);
    return { context, page, profileId, go:route=>page.goto(base+route) };
  }
  async function noOverflow(page, name) {
    const size = await page.evaluate(()=>({doc:document.documentElement.scrollWidth, body:document.body.scrollWidth, screen:innerWidth}));
    assert(Math.max(size.doc,size.body)<=size.screen+1,`${name}: ${JSON.stringify(size)}`);
  }
  const profile = page => page.locator('#ag17ProfileToggle');
  const sheet = page => page.locator('dialog.ag181-sheet[open]');
  async function switchLocale(page, value) {
    await profile(page).click();
    await sheet(page).locator('#ag16Language').selectOption(value);
    await page.waitForFunction(language=>document.documentElement.lang===language,value);
    await sheet(page).locator('.ag181-close').click();
  }
  async function checkMobileLocale(device) {
    const { page, go } = device;
    const session = await page.request.post(base+'/api/account/firebase',{data:{idToken:'learner'}});
    assert.equal(session.status(),200);
    const { profileId } = await session.json();
    await page.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),profileId);
    await go('/');
    for (const [language,heading,logout] of [['ky','Бүгүнкү машыгуу','Чыгуу'],['ru','Тренировка на сегодня','Выйти'],['ky','Бүгүнкү машыгуу','Чыгуу']]) {
      await switchLocale(page,language);
      await page.locator('.extra31').waitFor();
      if(!await page.locator('.extra31').evaluate(el=>el.open))await page.locator('.extra31 > summary').click();
      const daily = page.locator('#ag18Daily');
      await daily.getByRole('heading',{name:heading,exact:true}).waitFor();
      assert.equal(await page.locator('html').getAttribute('translate'),'no');
      assert.equal(await page.locator('meta[name=google]').getAttribute('content'),'notranslate');
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      assert.equal(await page.locator('.learn31 h1 [translate=no]').textContent(),'Айдана');
      assert.equal(await page.locator('#ag17ProfileIdentity').locator('> :first-child').textContent(),'Айдана Токтосунова');
      await profile(page).click();
      await sheet(page).getByRole('button',{name:logout,exact:true}).waitFor();
      await sheet(page).locator('.ag181-close').click();
    }
    await go('/account.html#settings');
    await page.locator('[data-profile-tab=preferences]').click();
    await page.locator('#profileSettings select[name=language]').selectOption('ru');
    await page.waitForFunction(()=>document.documentElement.lang==='ru');
    await page.locator('#storage').getByText('Используется локальное хранилище сервера.',{exact:true}).waitFor({state:'attached'});
    const me=await (await page.request.get(base+'/api/account/me')).json();
    assert.equal(me.profile.language,'ru');
    await page.reload();
    await page.getByRole('heading',{name:'Личный кабинет',exact:true}).waitFor();
    await go('/ort-platform.html#setup');
    await page.getByRole('heading',{name:'Пробный ОРТ',exact:true}).waitFor();
    await switchLocale(page,'ky');
    await page.getByRole('heading',{name:'Сынамык ЖРТ',exact:true}).waitFor();
  }
  try {
    browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'] });
    const devicesByUser = new Map();
    for (const user of [learner, teacher, owner, other, null]) devicesByUser.set(user,await open(browser,user));
    for (const [url, ready, user] of screens) {
      const { page, go } = devicesByUser.get(user);
      await page.setViewportSize({width:390,height:844});
      const response = await go(url);
      if (response) assert.equal(response.status(),200,url);
      await page.locator(ready).first().waitFor();
      assert.match(await page.title(),/AGARTUU 31\.0/,url);
      assert.equal(await page.locator('meta[name="application-name"]').getAttribute('content'),'AGARTUU 31.0',url);
      for (const width of widths) {
        await page.setViewportSize({width,height:844});
        await noOverflow(page,`${url} width ${width}`);
      }
    }
    console.log(`PASS Chromium viewport sweep: ${screens.length} screens × ${widths.length} widths.`);

    const {page:student,go:goStudent,profileId} = devicesByUser.get(learner);
    await student.setViewportSize({width:390,height:844});
    await goStudent('/');
    await student.locator('.extra31 > summary').click();
    await student.locator('.winter21-quick').waitFor();
    const home = ['Бүгүнкү машыгуу','Менин прогрессим','Окууну улантуу'];
    for (const label of home) await student.getByText(label,{exact:true}).first().waitFor();
    await student.locator('#ag18Daily a[href="learning20.html#daily"]').getByText('Убакытты тандаңыз',{exact:true}).waitFor();
    const forbiddenRu = /Добрый вечер|Тренировка на сегодня|Задание дня|Средний балл|Последний тест|Пройденные тесты|Начните подготовку/;
    assert.doesNotMatch(await student.locator('main').innerText(),forbiddenRu);
    assert.deepEqual(await student.locator('#ag16Bottom a span').allTextContents(),['Башкы','ЖРТ','Темалар','Натыйжа','Профиль']);
    for (const target of await student.locator('#ag16Bottom a:visible, .ag-top-actions > button:visible').all()) {
      const size=await target.boundingBox();
      assert(size.width>=44 && size.height>=44);
    }
    await screenshot(student,'01-kyrgyz-mobile-light');
    await student.locator('.score31 a[href="index.html#results"]').click();
    for (const label of ['Орточо балл','Жеке рекорд','Акыркы тест','Тапшырылган тесттер'])
      await student.getByText(label,{exact:true}).first().waitFor();
    await student.waitForFunction(()=>document.querySelector('.ag18-metric strong')?.textContent==='202');
    assert.doesNotMatch(await student.locator('main').innerText(),forbiddenRu);
    await profile(student).click();
    await sheet(student).getByText('Интерфейстин тили',{exact:true}).waitFor();
    assert.equal(await sheet(student).locator('#ag16Mode').isVisible(),false);
    await screenshot(student,'02-profile-sheet');
    await sheet(student).locator('.ag181-close').click();
    assert(await profile(student).evaluate(element=>document.activeElement===element));

    const requester = await student.request.post(base+'/api/account/feedback',{data:{ kind:'question',profileId,source:'mobile-example',message:'Мисал: шартты текшериңиз.' }});
    assert.equal(requester.status(),200);
    const {item} = await requester.json();
    const {page:admin,go:goAdmin} = devicesByUser.get(owner);
    await admin.setViewportSize({width:390,height:844});
    await goAdmin('/admin16.html#feedback');
    await admin.getByText(item.message,{exact:true}).waitFor();
    await switchLocale(admin,'ru');
    await admin.getByText('Ошибка в тесте · mobile-example',{exact:true}).waitFor();
    await switchLocale(admin,'ky');
    await admin.getByText('Тесттеги ката · mobile-example',{exact:true}).waitFor();
    await admin.request.post(base+'/api/account/admin/feedback/'+item.id,{data:{confirmation:'ЫРАСТАЙМ'}});
    const {page:unrelated} = devicesByUser.get(other);
    assert.deepEqual((await (await unrelated.request.get(base+'/api/account/feedback/mine')).json()).items,[]);
    assert.equal((await unrelated.request.get(base+'/api/account/admin/feedback')).status(),403);
    await goStudent('/support181.html');
    await student.getByText('Каралды',{exact:false}).waitFor();
    await student.locator('textarea[name=message]').fill('Жаңы тесттик сунуш.');
    await student.locator('button[type=submit]').click();
    await student.getByText('Кайрылуу жөнөтүлдү.',{exact:true}).waitFor();

    await goStudent('/');
    await student.locator('.ag18-hero').waitFor();
    await switchLocale(student,'ru');
    await student.locator('.extra31 > summary').click();
    for (const label of ['Тренировка на сегодня','Мой прогресс','Продолжить обучение'])
      await student.getByText(label,{exact:true}).first().waitFor();
    await student.locator('#ag18Daily a[href="learning20.html#daily"]').getByText('Выбрать время',{exact:true}).waitFor();
    assert.doesNotMatch(await student.locator('main').innerText(),/Бүгүнкү машыгуу|Күндүн тапшырмасы|Орточо балл|Тапшырылган тесттер/);
    await screenshot(student,'03-russian-mobile-light');
    await student.locator('.score31 a[href="index.html#results"]').click();
    for (const label of ['Средний балл','Личный рекорд','Последний тест','Завершённые тесты'])
      await student.getByText(label,{exact:true}).first().waitFor();
    await student.waitForFunction(()=>document.querySelector('.ag18-metric strong')?.textContent==='202');
    assert.doesNotMatch(await student.locator('main').innerText(),/Орточо балл|Тапшырылган тесттер/);
    const freshDevice = await open(browser,learner);
    await freshDevice.go('/');
    await freshDevice.page.locator('.extra31 > summary').click();
    await freshDevice.page.locator('#ag18Daily').getByRole('heading',{name:'Тренировка на сегодня',exact:true}).waitFor();
    assert.equal(await freshDevice.page.locator('html').getAttribute('lang'),'ru');
    await freshDevice.context.close();
    await profile(student).click();
    await sheet(student).locator('#ag16Theme').selectOption('dark');
    await sheet(student).locator('.ag181-close').click();
    assert(await student.locator('body.dark').count());
    await screenshot(student,'04-russian-mobile-dark');

    await goStudent('/assessment17.html');
    await student.locator('[data-action=mathematics]').click();
    await student.locator('#assessmentClock').waitFor();
    const state = (await (await student.request.get(base+'/api/account/assessment17')).json()).attempt;
    const index = state.questions.findIndex(question => question.columns?.some(column=>column.includes('\\frac')));
    assert(index>=0,'MathML fixture is missing from the comparison section');
    await student.locator('[data-ag-exam-map]').click();
    await sheet(student).locator(`[data-index="${index}"]`).click();
    await student.locator('.ag-compare math mfrac').first().waitFor({state:'attached'});
    await student.locator('.ag-compare math msqrt').first().waitFor({state:'attached'});
    await student.locator('[data-choice="0"]').click();
    await student.locator('[data-choice="0"][aria-pressed="true"]').waitFor();
    await student.locator('[data-ag-exam-map]').click();
    await sheet(student).locator('.answered').first().waitFor();
    await sheet(student).locator('.ag181-close').click();
    assert.equal(await student.locator('#ag16Bottom').isVisible(),false);
    assert.equal(await student.locator('.ag16-toolbar').isVisible(),false);
    assert(await student.locator('#assessmentClock').isVisible());
    await student.reload();
    await student.locator('#assessmentClock').waitFor();
    assert.equal(await student.locator('.ag-exam-heading h1').textContent(), `${index+1} / ${state.questions.length}`);
    await student.locator('[data-choice="0"][aria-pressed="true"]').waitFor();
    await noOverflow(student,'active server assessment');
    await screenshot(student,'05-ort-mobile');
    await student.context().setOffline(true);
    await student.locator('[data-choice]').nth(1).click();
    await student.getByText('Связь прервана.',{exact:false}).waitFor();
    await student.context().setOffline(false);

    const {page:guest,go:goGuest} = devicesByUser.get(null);
    await goAdmin('/admin16.html#contacts');
    const editor = admin.locator('.ag181-contact-editor');
    await editor.locator('input[name=instagram]').fill('@agartuu');
    await editor.locator('input[name=whatsapp]').fill('+996 555 000 000');
    await editor.locator('input[name=telegram]').fill('@agartuu_school');
    const footerPreview = editor.locator('.ag181-contact-preview');
    await footerPreview.getByText('Биз менен байланышыңыз',{exact:true}).waitFor();
    assert.equal(await footerPreview.locator('[data-contact]').count(),3);
    assert.equal(await footerPreview.locator('[data-contact][href]').count(),0);
    assert.deepEqual((await (await guest.request.get(base+'/api/footer-contacts')).json()).contacts,{});
    await screenshot(admin,'07-admin-contact-preview',editor);
    admin.once('dialog',dialog=>dialog.accept());
    await editor.getByRole('button',{name:'Байланыштарды сактоо'}).click();
    await editor.getByText('Байланыштар сакталды.',{exact:true}).waitFor();

    await guest.setViewportSize({width:390,height:844});
    await goGuest('/');
    const contacts = guest.locator('.ag181-contact-block');
    await contacts.getByRole('link',{name:'WhatsApp аркылуу колдоо'}).waitFor();
    assert.equal(await contacts.locator('[data-contact=whatsapp]').getAttribute('href'),'https://wa.me/996555000000');
    assert.equal(await contacts.locator('[data-contact=email]').count(),0);
    await noOverflow(guest,'public footer contacts at 390');
    await guest.setViewportSize({width:320,height:780});
    await noOverflow(guest,'public footer contacts at 320');
    await guest.setViewportSize({width:390,height:844});
    await guest.locator('.ag181-footer').scrollIntoViewIfNeeded();
    await screenshot(guest,'08-footer-contact-card',guest.locator('.ag181-footer'));
    const footer = guest.locator('.ag181-footer');
    await footer.locator('details').first().waitFor();
    assert.equal(await footer.locator('details[open]').count(),0);
    await footer.getByText('Платформа',{exact:true}).click();
    await footer.getByRole('link',{name:'ОРТ темалары'}).waitFor();
    await screenshot(guest,'06-public-footer',footer);
    await guest.evaluate(()=>window.scrollTo(0,0));
    await switchLocale(guest,'ru');
    await contacts.getByRole('link',{name:'Поддержка в WhatsApp'}).waitFor();
    await profile(guest).click();
    await sheet(guest).locator('#ag16Theme').selectOption('dark');
    await sheet(guest).locator('.ag181-close').click();
    await screenshot(guest,'09-footer-dark-ru',footer);
    await guest.evaluate(()=>window.scrollTo(0,0));
    await switchLocale(guest,'ky');

    await goGuest('/login14.html?role=student');
    await guest.locator('#register').click();
    await guest.getByRole('heading',{name:'Окуучу катары катталуу'}).waitFor();
    await noOverflow(guest,'registration');
    const android = await open(browser,null,devices['Pixel 7']);
    await android.go('/');
    await android.page.getByRole('button',{name:'AGARTUU тиркемесин орнотуу',exact:true}).click();
    await android.page.locator('.ag18-install-dialog').getByText(/Chrome/).waitFor();
    await android.page.keyboard.press('Escape');
    await checkMobileLocale(android);
    await android.context.close();

    if (process.env.AGARTUU_WEBKIT === '1') {
      safari = await webkit.launch(process.env.WEBKIT_PATH ? {executablePath:process.env.WEBKIT_PATH} : {});
      const iphone = await open(safari,null,devices['iPhone 13']);
      await iphone.go('/');
      await noOverflow(iphone.page,'WebKit iPhone home');
      await iphone.page.getByRole('button',{name:'AGARTUU тиркемесин орнотуу',exact:true}).click();
      await iphone.page.locator('.ag18-install-dialog').getByText(/Safari/).waitFor();
      await iphone.page.keyboard.press('Escape');
      await checkMobileLocale(iphone);
      await iphone.context.close();
      console.log('PASS WebKit with iPhone 13 Safari settings.');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS Chromium mobile: Kyrgyz and Russian, cross-device language, support privacy and status, footer, themes, profile, ORT, install and console.');
  } finally {
    await Promise.all([browser?.close(),safari?.close()]);
    await new Promise(resolve=>io.close(resolve));
    await fs.rm(dir,{recursive:true,force:true});
  }
}

run().catch(error => { console.error(error); process.exitCode=1; });
