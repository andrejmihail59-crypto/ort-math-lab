'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const admin = 'test-teacher@example.invalid';
const learner = 'test-student@example.invalid';
const browserErrors = [];
const appCode = 'export const initializeApp = config => config;';
const authCode = `
  const user = { emailVerified: true, reload: async () => {}, getIdToken: async () => 'student' };
  export const inMemoryPersistence = {};
  export const browserPopupRedirectResolver = {};
  export const initializeAuth = () => ({});
  export const sendPasswordResetEmail = async () => {};
  export const sendEmailVerification = async () => {};
  export const createUserWithEmailAndPassword = async () => ({user:{...user,emailVerified:false,getIdToken:async()=> 'registered'}});
  export const signInWithEmailAndPassword = async () => ({user});
  export const signInWithPopup = async () => ({user});
  export const GoogleAuthProvider = class {};
  export const signOut = async () => {};
`;

async function run() {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-browser-'));
  let server, io, browser, drainRoomStorage;
  try {
    delete process.env.RENDER;
    delete process.env.DATABASE_URL;
    delete process.env.ORT_HTTPS;
    process.env.ORT_DATA_DIR = data;
    process.env.ORT_ADMIN_EMAIL = admin;
    process.env.ORT_ADMIN_UID = 'teacher';
    process.env.ORT_ADMIN_SETUP_KEY = 'browser-fixture-key-not-for-production-012345';
    await fs.writeFile(path.join(data, 'accounts.json'), JSON.stringify({
      [admin]: { role: 'teacher', verified: true, firebaseUid: 'teacher', results: [] }
    }));
    require('../firebase-server').verify = async token => {
      const users = { teacher: admin, student: learner, registered: 'test-registration@example.invalid' };
      if (!users[token]) throw Error('Fixture token');
      return { sub: token, email: users[token], exp: Math.floor(Date.now() / 1000) + 3600 };
    };
    ({ server, io, drainRoomStorage } = require('../server'));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    console.log('Chromium · launch');
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--no-sandbox']
    });
    const pageFor = async options => {
      const context = await browser.newContext(options);
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.setDefaultNavigationTimeout(35_000);
      page.on('pageerror', error => browserErrors.push(error.message));
      page.on('dialog', dialog => dialog.accept());
      return page;
    };
    async function submitOnMobile(button) {
      await button.evaluate(control => control.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await button.press('Enter');
    }
    const sdkMocks = async page => {
      await page.route('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js', route =>
        route.fulfill({ contentType: 'application/javascript', body: appCode, headers: { 'Access-Control-Allow-Origin': '*' } }));
      await page.route('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js', route =>
        route.fulfill({ contentType: 'application/javascript', body: authCode, headers: { 'Access-Control-Allow-Origin': '*' } }));
    };

    async function homeScreenshot(page, filename) {
      const destination = process.env.AGARTUU_HOME_SCREENSHOTS;
      if (!destination) return;
      await fs.mkdir(destination, { recursive: true });
      await page.evaluate(async () => { window.scrollTo(0, 0); await document.fonts.ready; });
      await page.screenshot({ path: path.join(destination, filename), fullPage: !filename.endsWith('-phone.png'), animations: 'disabled' });
    }
    console.log('Chromium · offline cache');
    const homeDesktop = await pageFor({ viewport: { width: 1440, height: 950 }, colorScheme: 'dark' });
    await homeDesktop.goto(base);
    await homeDesktop.getByRole('heading', { name: 'Ким катары киресиз?' }).waitFor();
    await homeDesktop.waitForFunction(() => !!navigator.serviceWorker.controller);
    const release = await homeDesktop.evaluate(async () => {
      const cacheNames = await caches.keys();
      const currentCache = await caches.open(cacheNames.find(name => name.startsWith('ort-math-lab-')));
      const assets = ['/classic-home.css', '/navigation16.js', '/i18n181.js'];
      const oldAsset = '/* old asset from an earlier deployment */';
      for (const pathname of assets) {
        await currentCache.put(pathname, new Response(oldAsset, { headers: {
          'Content-Type': pathname.endsWith('css') ? 'text/css' : 'text/javascript'
        } }));
      }
      const health = await (await fetch('/health')).json();
      const current = await Promise.all(assets.map(async pathname => {
        const el = document.querySelector(`[href^="${pathname}"]`) || document.querySelector(`[src^="${pathname}"]`);
        const url = new URL(el.href || el.src);
        if (pathname === '/i18n181.js') await currentCache.put(url, new Response(oldAsset, { headers: {
          'Content-Type': 'text/javascript', 'X-AGARTUU-Release':'previous-release'
        } }));
        const res = await fetch(url);
        return { version: url.searchParams.get('v'), release: res.headers.get('X-AGARTUU-Release'), stale: (await res.text()).includes(oldAsset) };
      }));
      return { expected: health.assetRelease, current };
    });
    assert.match(release.expected, /^[a-f0-9]{16}$/);
    for (const asset of release.current) assert.deepEqual(asset, { version: release.expected, release: release.expected, stale: false });
    await homeDesktop.context().setOffline(true);
    await homeDesktop.reload();
    await homeDesktop.getByRole('heading', { name: 'Ким катары киресиз?' }).waitFor();
    await homeDesktop.context().setOffline(false);
    await homeDesktop.reload();
    await homeDesktop.locator('.ag-welcome-stats strong').first().filter({ hasText: /\d/ }).waitFor();
    await homeScreenshot(homeDesktop, '01-home-dark-desktop.png');
    await homeDesktop.locator('#ag17ProfileToggle').click();
    await homeDesktop.locator('#ag16Theme').selectOption('light');
    await homeDesktop.locator('#ag17ProfileToggle').click();
    await homeScreenshot(homeDesktop, '02-home-light-desktop.png');
    await homeDesktop.locator('#ag17ProfileToggle').click();
    await homeDesktop.locator('#ag16Language').selectOption('ru');
    await homeDesktop.getByRole('heading', { name: 'Как вы хотите войти?' }).waitFor();
    await homeDesktop.locator('[data-role="teacher"]').click();
    await homeDesktop.getByRole('heading', { name: 'Войти как учитель' }).waitFor();

    console.log('Chromium · mobile account');
    const phone = await pageFor({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await phone.goto(base);
    await phone.locator('.ag-welcome').waitFor();
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await phone.locator('#ag16Toggle').isVisible(), false);
    await phone.locator('.ag-welcome-stats strong').first().filter({ hasText: /\d/ }).waitFor();
    await homeScreenshot(phone, '06-home-light-phone.png');
    await phone.locator('#ag17ProfileToggle').click();
    await phone.locator('#ag16Theme').selectOption('dark');
    await phone.reload();
    assert.equal(await phone.locator('body').evaluate(el => el.classList.contains('dark')), true);

    await sdkMocks(phone);
    await homeScreenshot(phone, '03-home-dark-phone.png');
    await phone.getByRole('link', { name: 'Аккаунтсуз машыгуу', exact: true }).click();
    await phone.locator('#agModules').waitFor();
    await phone.locator('#ag16Toggle').click();
    await phone.locator('#ag16Nav a[href="subject15.html"]').waitFor();
    await phone.keyboard.press('Escape');
    assert.equal((await phone.request.get(base + '/api/account/me').then(response => response.json())).email, null);
    await phone.locator('#agChooseRole').click();
    await phone.locator('[data-role="student"]').click();
    await phone.getByRole('heading', { name: 'Окуучунун аккаунтуна кирүү' }).waitFor();
    await phone.locator('#password').fill('ExamplePassword-2026');
    await phone.locator('#togglePassword').click();
    assert.equal(await phone.locator('#password').getAttribute('type'), 'text');
    await phone.locator('#togglePassword').click();
    assert.equal(await phone.locator('#password').getAttribute('type'), 'password');
    await phone.locator('#email').fill(learner);
    await phone.locator('#register').click();
    await phone.locator('#confirmPassword').fill('DifferentPassword-2026');
    await phone.locator('#submitAuth').click();
    await phone.getByText('Паролдор дал келген жок.').waitFor();
    await phone.locator('#confirmPassword').fill('ExamplePassword-2026');
    await phone.locator('#submitAuth').click();
    await phone.getByText('Ырастоону текшер', { exact: true }).waitFor();
    await phone.locator('#cancelAuth').click();
    await phone.locator('#register').click();
    await phone.locator('#password').fill('AnotherPassword-2026');
    await phone.locator('#rememberMe').check();
    await phone.locator('#submitAuth').click();
    await phone.waitForURL('**/index.html');
    await phone.locator('.summit31').waitFor();
    assert.equal(await phone.locator('#ag16Nav a[href="admin16.html"]').count(), 0);
    assert.equal(await phone.locator('#ag16Nav a[href="multiplayer.html"]').count(), 0);
    assert.equal((await phone.request.get(base + '/teacher14.html')).status(), 403);
    assert.equal(await phone.locator('#ag17ProfileToggle').getAttribute('aria-label'), 'Профиль менюсу');
    assert.equal(await phone.locator('#ag16Profile').isVisible(), false);
    assert.equal(await phone.locator('.winter21-quick a').count(),4);
    await homeScreenshot(phone,'04-student-phone.png');
    await phone.locator('.score31 a[href="index.html#results"]').click();
    await phone.locator('.ag18-metric').first().waitFor();
    assert.equal(await phone.locator('.ag18-metric').count(),4);
    await phone.locator('.winter21-result-heading a').click();
    await phone.locator('.extra31 summary').first().click();
    await phone.locator('.winter21-summary').waitFor();
    await phone.locator('#ag16Toggle').click();
    await phone.locator('.drawerSearch31').click();
    await phone.locator('.ag17-search input').fill('Митоз');
    await phone.locator('.ag17-search').getByRole('link', { name: /Митоз жана мейоз/ }).waitFor();
    await phone.locator('.ag17-search input').fill('Биология');
    await phone.locator('.ag17-search').getByRole('link', { name: 'Биология', exact: true }).waitFor();
    await phone.locator('.ag17-search input').fill('администратор');
    await phone.locator('.ag17-search').getByText('Эч нерсе табылган жок.').waitFor();
    await phone.keyboard.press('Escape');
    const session = (await phone.context().cookies()).find(cookie => cookie.name === 'ort7session');
    assert(session.httpOnly && session.expires > Date.now() / 1000);

    console.log('Chromium · exam');
    await phone.goto(base + '/ort-platform.html#setup');
    await phone.locator('.ag-exam-mode').filter({ has: phone.locator('input[value="full"]') }).click();
    await phone.getByText('150 суроо · 215 мүнөт · 5 бөлүм', { exact: true }).waitFor();
    await phone.locator('.ag-exam-mode').filter({ has: phone.locator('input[value="practice"]') }).click();
    await phone.getByText(/убакыт чектелбейт/).waitFor();
    await phone.locator('.ag-exam-mode').filter({ has: phone.locator('input[value="short"]') }).click();
    await phone.locator('[data-action=start]').click();
    await phone.locator('[data-answer]').first().waitFor();
    assert.equal(await phone.locator('.ag16-toolbar').isVisible(), false);
    await phone.locator('[data-answer]').first().click();
    await phone.locator('[data-action=flag]').click();
    await phone.reload();
    await phone.locator('.pt-option.selected').first().waitFor();
    assert.equal(await phone.locator('.pt-option.selected').count(), 1);
    assert.equal(await phone.locator('.pt-num.flagged').count(), 1);
    await phone.locator('[data-ag-exam-map]').click();
    await phone.locator('[data-action=submit]').click();
    await phone.locator('.pt-result').waitFor();
    assert.match(await phone.locator('.pt-result').textContent(), /\/ 245/);

    await phone.goto(base + '/subject15.html?subject=math');
    await phone.getByRole('tab', { name: 'Теория' }).waitFor();
    assert.equal(await phone.getByRole('tab', { name: 'Теория' }).getAttribute('aria-selected'), 'true');
    const chapter = phone.getByRole('tabpanel', { name: 'Теория' }).getByText('Парабола жана квадраттык моделдер', { exact: true });
    await chapter.click();
    await phone.getByText('Кадамдык мисалдар · 15', { exact: true }).waitFor();
    await phone.getByRole('button', { name: 'Ушул темадан машыгуу' }).click();
    assert.equal(await phone.locator('#agTopic').inputValue(), 'Парабола жана квадраттык моделдер');
    await phone.locator('#agCount').selectOption('2');
    await phone.getByRole('button', { name: 'Машыгууну баштоо', exact: true }).click();
    await phone.locator('#quiz input[name=q0]').first().check();
    await submitOnMobile(phone.getByRole('button', { name: 'Текшерүү', exact: true }));
    await phone.getByText('Жоопсуз: 1', { exact: false }).waitFor();
    await phone.waitForFunction(async () => (await (await fetch('/api/account/subject-results')).json()).results.length === 1);
    await phone.waitForFunction(() => !!navigator.serviceWorker.controller);
    await phone.context().setOffline(true);
    await phone.goto(base + '/ort-platform.html#setup');
    await phone.locator('.ag-exam-mode').filter({ has: phone.locator('input[value="short"]') }).click();
    await phone.locator('[data-action=start]').waitFor();
    await phone.goto(base + '/subject15.html?subject=biology');
    await phone.getByRole('tab', { name: 'Теория' }).focus();
    await phone.keyboard.press('ArrowRight');
    await phone.getByRole('button', { name: 'Машыгууну баштоо', exact: true }).waitFor();
    await phone.locator('#agCount').selectOption('1');
    await phone.getByRole('button', { name: 'Машыгууну баштоо', exact: true }).click();
    await phone.locator('#quiz input[name=q0]').first().check();
    await submitOnMobile(phone.getByRole('button', { name: 'Текшерүү', exact: true }));
    await phone.getByText('Жыйынтык ушул түзмөккө сакталды.').waitFor();
    assert.equal(await phone.evaluate(async () => {
      try { await fetch('/api/account/me'); return true; } catch { return false; }
    }), false);
    await phone.context().setOffline(false);
    await phone.waitForFunction(async () => (await (await fetch('/api/account/subject-results')).json()).results.length === 2);

    await phone.getByRole('tab', { name: 'Сынамык тест' }).click();
    await phone.getByRole('button', { name: 'Сынамык тестти баштоо' }).click();
    await phone.getByRole('timer').waitFor();
    assert.equal(await phone.locator('#quiz fieldset').count(), 40);
    assert.equal(await phone.locator('#quiz details').count(), 0);
    await phone.locator('#quiz input[name=q0]').first().check();
    await phone.getByRole('tab', { name: 'Статистика' }).click();
    await phone.getByRole('tab', { name: 'Сынамык тест' }).click();
    assert.equal(await phone.locator('#quiz input[name=q0]').first().isChecked(), true);
    await phone.evaluate(() => { window.realDateNow = Date.now; Date.now = () => window.realDateNow() + 61 * 60000; });
    await phone.getByText('Убакыт бүттү. Тест автоматтык түрдө аяктады.').waitFor();
    await phone.evaluate(() => { Date.now = window.realDateNow; delete window.realDateNow; });
    await phone.getByRole('button', { name: 'Статистиканы көрүү' }).click();
    await phone.getByText(/Сынамык тест: 1/).waitFor();
    await phone.waitForFunction(async () => (await (await fetch('/api/account/subject-results')).json()).results.some(row => row.mode === 'mock' && row.subject === 'biology'));
    await phone.reload();
    await phone.getByRole('tab', { name: 'Статистика' }).click();
    await phone.getByText(/Сынамык тест: 1/).waitFor();
    await phone.goto(base + '/study-guide.html#deep-percent');
    await phone.getByRole('heading', { name: 'Математика: пайыздын базасы жана тескери эсеп' }).waitFor();
    await phone.goto(base + '/topics.html#percent');
    await phone.getByRole('heading', { name: 'Математика: пайыздын базасы жана тескери эсеп' }).waitFor();


    const google = await pageFor();
    await sdkMocks(google);
    await google.goto(base + '/login14.html');
    await google.locator('#google').click();
    await google.waitForURL('**/index.html');
    assert.equal((await google.request.get(base + '/api/account/me').then(r => r.json())).email, learner);

    console.log('Chromium · teacher tools');
    const host = await pageFor({ viewport: { width: 1366, height: 900 } });
    const signIn = await host.request.post(base + '/api/account/firebase', { data: { idToken: 'teacher', remember: true } });
    assert.equal(signIn.status(), 200);
    async function drawSignature(page, scope) {
      const pad = scope.locator('canvas');
      await pad.waitFor({ timeout: 30_000 });
      await pad.scrollIntoViewIfNeeded();
      const rect = await pad.boundingBox();
      await page.mouse.move(rect.x + 30, rect.y + 70);
      await page.mouse.down();
      await page.mouse.move(rect.x + 160, rect.y + 25, { steps: 10 });
      await page.mouse.move(rect.x + 100, rect.y + 95, { steps: 8 });
      await page.mouse.move(rect.x + 212, rect.y + 76, { steps: 6 });
      await page.mouse.up();
    }
    await host.goto(base + '/account.html#teacherSignature17');
    const teacherSignature = host.locator('#teacherSignature17');
    await drawSignature(host, teacherSignature);
    await teacherSignature.getByLabel('Аты-жөнү', { exact: true }).fill('Айжан Мугалим');
    await teacherSignature.getByRole('checkbox').check();
    await teacherSignature.getByRole('button', { name: 'Кол тамганы сактоо', exact: true }).click();
    await teacherSignature.getByText('Жөндөө сакталды.', { exact: true }).waitFor();
    await host.goto(base + '/');
    await host.locator('#ag16Nav').getByRole('link', { name: 'Суроолор банкы', exact: true }).click();
    await host.locator('#bankForm input[name=name]').fill('Playwright подборка');
    await host.locator('#saveBank').click();
    await host.getByRole('heading', { name: 'Playwright подборка · 5', exact: true }).waitFor();
    assert.equal((await phone.request.get(base + '/question-bank17.html')).status(), 403);
    assert.equal((await phone.request.get(base + '/formula.html')).status(), 403);
    assert.equal(await host.request.get(base + '/test-builder.html', { maxRedirects: 0 }).then(r => r.headers().location), '/question-bank17.html');
    process.env.ORT_FEATURE_LEGACY_BUILDER = 'on';
    process.env.ORT_FEATURE_CUP = 'on';
    process.env.ORT_FEATURE_PAPER_SCAN = 'on';
    process.env.ORT_FEATURE_DIAGNOSTIC = 'on';
    await host.goto(base + '/classroom13.html');
    await host.getByText('Жаңы группа түзүү', { exact: true }).click();
    await host.getByLabel('Группанын аты', { exact: true }).fill('Playwright Classroom');
    await host.getByRole('button', { name: 'Группа түзүү', exact: true }).click();
    await host.getByRole('heading', { name: 'Playwright Classroom', exact: true }).waitFor();
    await host.getByRole('link', { name: 'Группаны ачуу · Playwright Classroom' }).click();
    await host.getByText('Окуучу кошуу', { exact: true }).click();
    await host.getByRole('button', { name: 'QR кодду ачуу', exact: true }).click();
    await host.locator('.ag16-invite-qr').waitFor();
    const invitation = await host.getByRole('link', { name: 'Кошулуу шилтемеси', exact: true }).getAttribute('href');
    await phone.goto(invitation);
    await phone.getByLabel('Псевдоним', { exact: true }).fill('Сыноочу');
    await phone.getByRole('button', { name: 'Кошулуу', exact: true }).click();
    await phone.getByRole('dialog').getByText('Псевдоним жана баллдарды бөлүшүүгө макулдук керек.').waitFor();
    await phone.getByLabel('Мугалимге машыгуу баллдарымды көрсөтүүгө макулмун').check();
    await phone.getByRole('button', { name: 'Кошулуу', exact: true }).click();
    await phone.getByRole('heading', { name: 'Playwright Classroom', exact: true }).waitFor();
    await phone.locator('#ag17Notifications').click();
    await phone.locator('dialog').getByText('Группага кошулдуң', { exact: true }).waitFor();
    await phone.keyboard.press('Escape');
    await host.reload();
    await host.getByText('Электрондук журнал', { exact: true }).click();
    const [excelFile] = await Promise.all([
      host.waitForEvent('download'),
      host.getByRole('button', { name: 'Excel отчетун жүктөө' }).click()
    ]);
    assert.equal(excelFile.suggestedFilename(), 'AGARTUU-classroom.xml');
    assert.match(await fs.readFile(await excelFile.path(), 'utf8'), /urn:schemas-microsoft-com:office:spreadsheet/);
    await host.evaluate(() => { window.print = () => {}; });
    await host.getByRole('button', { name: 'PDF катары басып чыгаруу' }).click();
    assert.equal((await host.pdf({ format: 'A4' })).subarray(0, 4).toString(), '%PDF');

    await host.goto(base + '/test-builder.html');
    await host.locator('#testForm input[name=name]').fill('Playwright тест');
    await host.locator('#testForm input[name=seconds]').fill('15');
    await host.locator('[data-field=question]').fill('3 + 5 = ?');
    for (const [i, option] of ['8', '9', '7', '6'].entries()) await host.locator('[data-option="' + i + '"]').fill(option);
    await host.locator('[data-field=explanation]').fill('3ке 5ти кошсок, 8 болот.');
    await host.getByRole('button', { name: 'Тестти сактоо', exact: true }).click();
    await host.getByText('Тест сакталды.', { exact: true }).waitFor();
    await host.evaluate(() => { window.print = () => { window.printFixture = true; }; });
    await host.locator('#printTest').click();
    await host.waitForFunction(() => window.printFixture);
    const printPDF = await host.pdf({ format: 'A4' });
    assert.equal(printPDF.subarray(0, 4).toString(), '%PDF');
    assert.equal(await host.locator('.ag16-omr-sheet').count(), 2);
    if (process.env.AGARTUU_TEST_PDF) await fs.writeFile(process.env.AGARTUU_TEST_PDF, printPDF);
    const printed = await host.locator('.ag16-omr-sheet').first().textContent();
    const paperCode = printed.match(/\b[0-9A-F]{12}\b/)[0];
    const { variant } = await host.request.get(base + '/api/account/paper-variants/' + paperCode).then(response => response.json());
    const layout = require('../scan-sheet');
    const picture = await pageFor({ viewport: { width: 950, height: 1200 } });
    const ambiguous = [[variant.key[0], (variant.key[0] + 1) % 4]];
    await picture.setContent('<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#b8b7af"><div style="transform:rotate(5deg) skewY(-2deg);display:flex">' +
      layout.sheet(paperCode, 1, { title: 'Playwright', answers: ambiguous }) + '</div></body>');
    const photo = await picture.screenshot();
    const scan = await host.context().newPage();
    scan.on('pageerror', error => browserErrors.push(error.message));
    await scan.goto(base + '/scan.html');
    await scan.locator('#scanFile').setInputFiles({ name: 'filled-paper-test.png', mimeType: 'image/png', buffer: photo });
    await scan.getByText('1 белгини кол менен такта.').waitFor();
    await scan.getByLabel('Суроо 1 жообу').selectOption(String(variant.key[0]));
    await scan.locator('#scanGroup').selectOption({ label: 'Playwright Classroom' });
    await scan.locator('#scanMember').selectOption({ label: 'Сыноочу' });
    await scan.locator('#scanSaveButton').click();
    await scan.getByText('Журналга сакталды · 1/1 · 100%').waitFor();
    await phone.goto(base + '/classroom13.html');
    await phone.getByRole('link', { name: 'Группаны ачуу · Playwright Classroom' }).click();
    await phone.getByText('Менин кагаз тесттерим', { exact: true }).click();
    await phone.getByText('Playwright тест · 1/1 · 100%').waitFor();

    const cup = await host.context().newPage();
    cup.on('pageerror', error => browserErrors.push(error.message));
    await cup.goto(new URL(await host.locator('#cupTest').getAttribute('href'), base).href);
    await cup.locator('#cupForm input[name=name]').fill('Playwright CUP');
    await cup.locator('#cupForm input[name=duration]').fill('2');
    await cup.getByRole('button', { name: 'Олимпиаданы түзүү', exact: true }).click();
    await cup.waitForURL('**/cup.html?cup=*');
    await cup.getByRole('heading', { name: 'Playwright CUP', exact: true }).waitFor();
    await phone.goto(cup.url());
    await phone.getByLabel('Псевдоним', { exact: true }).fill('CUP Сыноочу');
    await phone.getByRole('button', { name: 'Катышууну баштоо', exact: true }).click();
    await phone.locator('input[name="cup-question-0"]').first().check();
    await phone.reload();
    assert(await phone.locator('input[name="cup-question-0"]').first().isChecked());
    await phone.getByRole('button', { name: 'Олимпиаданы бүтүрүү', exact: true }).click();
    await phone.getByText('Сакталган жооптор 1/1.', { exact: false }).waitFor();
    assert.equal(await phone.getByText('Туура жооп:', { exact: false }).count(), 0);

    await host.locator('#shareTest').click();
    await host.locator('#onlineLink').waitFor();
    const share = await host.locator('#onlineLink').getAttribute('href');
    await phone.goto(share);
    await phone.getByRole('button', { name: 'Тестти ачуу / улантуу', exact: true }).click();
    await phone.locator('input[name=q0]').first().check();
    await phone.getByRole('button', { name: 'Тестти бүтүрүү', exact: true }).click();
    await phone.getByText('1/1 туура · 100%').waitFor();

    const nexusScreens = process.env.NEXUS_SCREENSHOTS;
    async function nexusScreenshot(page, filename) {
      if (!nexusScreens) return;
      await fs.mkdir(nexusScreens, { recursive: true });
      await page.evaluate(async () => { window.scrollTo(0, 0); await document.fonts.ready; });
      await page.screenshot({ path: path.join(nexusScreens, filename), fullPage: true, animations: 'disabled' });
    }

    await host.setViewportSize({ width: 1440, height: 1000 });
    await host.locator('#liveTest').click();
    await host.locator('#savedVariant.active').waitFor();
    for (const theme of ['aurora', 'crystal', 'royal', 'nature', 'minimal', 'quantum']) {
      await host.locator('[data-theme-choice="' + theme + '"]').click();
      assert.equal(await host.locator('body').getAttribute('data-theme'), theme);
    }
    await host.getByText('Үн жана кыймыл', { exact: true }).click();
    await host.getByLabel('Музыканын үнү').fill('30');
    await host.getByLabel('Эффекттердин үнү').fill('25');
    await host.getByLabel('Кыймыл сапаты').selectOption('lite');
    assert(await host.locator('body').evaluate(body => body.classList.contains('live-lite')));
    await host.getByLabel('Кыймыл сапаты').selectOption('ultra');
    await host.getByText('Үн жана кыймыл', { exact: true }).click();
    assert.deepEqual(await host.evaluate(() => JSON.parse(localStorage.getItem('agartuu_live_sound'))), { music: 30, effects: 25 });
    await host.locator('#contestName').fill('AGARTUU · Жазгы таймаш');
    await host.locator('#organizerName').fill('Айжан Мугалим');
    await nexusScreenshot(host, '01-command-center.png');
    await host.locator('#create').click();
    await host.locator('#qr img').waitFor();
    const code = await host.locator('#code').textContent();
    assert.match(code, /^[A-HJ-NP-Z2-9]{5}$/);
    const qrImage = await host.locator('#qr img').getAttribute('src');
    assert(qrImage.startsWith('data:image/png;base64,'));
    if (nexusScreens) await fs.writeFile(path.join(nexusScreens, 'qr-test.png'), Buffer.from(qrImage.split(',')[1], 'base64'));
    console.log('Chromium · QR players');
    const players = await Promise.all(['Ак илбирс', 'Ала-Тоо', 'Жылдыз', 'Күн нуру'].map(async (name, index) => {
      const page = await pageFor({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: index === 3 ? 'reduce' : 'no-preference' });
      if (!index) {
        const auth = await page.request.post(base + '/api/account/firebase', { data: { idToken: 'student' } });
        assert(auth.ok());
        const update = await page.request.post(base + '/api/account/profile', { data: { name: 'Өмүр Үсөн уулу', target: null } });
        assert(update.ok());
      }
      await page.goto(base + '/join.html?room=' + code);
      await page.locator('#name').fill(name);
      if (index !== 1) await page.locator('#shareName').check();
      if (!index) await nexusScreenshot(page, '02-player-join.png');
      await page.locator('#join').click();
      await page.locator('#s-wait').waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      return page;
    }));
    await host.waitForFunction(() => document.querySelectorAll('#orbitAvatars .nexus-avatar').length === 4);
    await players[0].waitForFunction(() => document.querySelector('#pCount').textContent === '4');
    await host.locator('#lobbySeconds').selectOption('45');
    await host.waitForFunction(() => document.querySelector('#lobbySeconds').dataset.seconds === '45');
    await host.locator('#fs').click();
    assert.equal(await host.locator('#fs').getAttribute('aria-pressed'), 'true');
    assert.equal(await host.locator('#players').isVisible(), false);
    for(const client of [host,players[0]]){
      const names=await client.locator('#orbitAvatars').innerText();
      assert(!names.includes('Ала-Тоо'));assert(names.includes('Жылдыз'));
    }
    await nexusScreenshot(host,'projector-lobby.png');
    await host.locator('#fs').click();
    await nexusScreenshot(host, '03-quantum-lobby.png');
    await host.locator('#start').click();
    await host.locator('#s-q').waitFor();
    assert.equal(await host.locator('#qRoute .current').count(), 1);
    assert(Number(await host.locator('#qTimer').textContent()) > 30);
    await nexusScreenshot(host, '04-teacher-question.png');
    await nexusScreenshot(players[0], '05-player-question.png');
    await host.locator('#pause').click();
    await players[0].getByText('Тыныгуу', { exact: true }).waitFor();
    assert.equal(await players[0].locator('#qOpts button:disabled').count(), 4);
    const port = server.address().port;
    console.log('Chromium · room recovery');
    await drainRoomStorage();
    await new Promise(resolve => io.close(resolve));
    delete require.cache[require.resolve('../server')];
    ({ server, io, drainRoomStorage } = require('../server'));
    await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
    await Promise.all([host, ...players].map(page => page.reload()));
    await host.getByRole('button', { name: 'Улантуу', exact: true }).waitFor();
    await players[0].getByText('Тыныгуу', { exact: true }).waitFor();
    await host.locator('#pause').click();
    await players[0].locator('#qOpts button').first().click();
    await players[0].getByText('✓ Жооп бекитилди', { exact: true }).waitFor();
    await players[0].evaluate(()=>new Promise((resolve,reject)=>{
      const deadline=setTimeout(()=>reject(Error('QR reconnection timeout')),15000);
      socket.once('connect',()=>{clearTimeout(deadline);resolve(true)});
      socket.io.engine.close();
    }));
    await players[0].waitForFunction(()=>!joining&&socket.connected&&answered);
    const repeated=await players[0].evaluate(()=>new Promise(resolve=>socket.timeout(10000).emit('player:answer',{choice:1,index:1},(error,response)=>resolve(error?null:response))));
    assert.equal(repeated.ok,false);
    await players[0].reload();
    await players[0].getByText('✓ Жооп бекитилди', { exact: true }).waitFor();
    assert.equal(await players[0].locator('#qOpts button.selected:disabled').count(), 1);
    await Promise.all(players.slice(1).map(page => page.locator('#qOpts button').nth(1).click()));
    await host.locator('#revealBox:not(.hide)').waitFor();
    await host.locator('#fs').click();
    assert(!(await host.locator('#top5').innerText()).includes('Ала-Тоо'));
    await host.locator('#fs').click();
    await host.locator('#next').click();
    await host.locator('#s-end').waitFor();
    await host.locator('.live-confetti span').first().waitFor({ state: 'attached' });
    assert.equal(await host.locator('#podium .pod').count(), 3);
    assert(!(await host.locator('#podium').innerText()).includes('Ала-Тоо'));
    assert.match(await host.locator('#finalBoard').textContent(), /Ала-Тоо/);
    await players[3].locator('#s-end').waitFor();
    assert.equal(await players[3].locator('.live-confetti').count(), 0);
    await host.waitForFunction(()=>document.querySelector('#podium .p1.awarded'));
    assert(!(await host.locator('#podium').innerText()).includes('Ала-Тоо'));
    assert.equal(await host.locator('#podium .p1 .nm').innerText(),'Ак илбирс');
    assert.match(await host.locator('#podium .p1 small').textContent(),/1 \/ 1/);
    assert.equal(await host.locator('#podium .p2 .sc').textContent(),'0 упай');
    assert(!(await host.locator('#stageBoard24').textContent()).includes('Ала-Тоо'));
    await host.locator('#replay').click();
    await host.locator('#skip24').click();
    assert.equal(await host.locator('#podium .awarded').count(),3);
    await players[0].locator('#diplomaButton').click();
    console.log('Chromium · awards');
    const dialog = players[0].locator('dialog[open]');
    await dialog.waitFor();
    const firstFrameText = await dialog.locator('canvas').evaluate(canvas => {
      const { data } = canvas.getContext('2d').getImageData(980, 465, 1550, 140);
      let dark = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] < 35 && data[i + 1] < 100 && data[i + 2] > 45) dark++;
      return dark;
    });
    assert(firstFrameText > 2000, 'The first certificate frame must contain its heading');
    assert.match(await dialog.locator('canvas').getAttribute('aria-label'), /Өмүр Үсөн уулу.*Жазгы таймаш/);
    const organizerProof = await host.request.get(base + '/api/account/certificates/organized').then(response => response.json());
    assert.equal(organizerProof.certificates[0].organizer, 'Айжан Мугалим');
    await nexusScreenshot(players[0], '09-certificate-mobile.png');
    const [certificate] = await Promise.all([
      players[0].waitForEvent('download'), dialog.getByRole('button', { name: 'PDF', exact: true }).click()
    ]);
    assert.match(certificate.suggestedFilename(), /^AGARTUU-1-[0-9a-f]{8}-ky\.pdf$/);
    assert((await fs.readFile(await certificate.path())).subarray(0, 8).toString().startsWith('%PDF-1.4'));
    await dialog.locator('select').selectOption('ru');
    const [png] = await Promise.all([
      players[0].waitForEvent('download'), dialog.getByRole('button', { name: 'PNG', exact: true }).click()
    ]);
    const bytes = await fs.readFile(await png.path());
    assert.equal(bytes.readUInt32BE(16), 3508);
    assert.equal(bytes.readUInt32BE(20), 2480);
    assert.equal(bytes.toString('ascii', 37, 41), 'pHYs');
    assert.equal(bytes.readUInt32BE(41), 11811);
    if (nexusScreens) await png.saveAs(path.join(nexusScreens, 'certificate-ru.png'));
    const verification = new URL(await dialog.locator('a').getAttribute('href'));
    await players[0].addScriptTag({ url: base + '/assets/jsqr.js' });
    const scannedCertificate = await dialog.locator('canvas').evaluate(canvas => {
      const x = Math.floor(canvas.width * 1365 / 1491) - 3;
      const y = Math.floor(canvas.height * 727 / 1055) - 3;
      const size = 208;
      const qr = canvas.getContext('2d').getImageData(x, y, size, size);
      return window.jsQR(qr.data, size, size)?.data;
    });
    assert.equal(scannedCertificate, verification.href);
    const certificateId = verification.searchParams.get('id');
    const verify = await pageFor();
    await verify.goto(verification.href);
    await verify.locator('#certificateFacts div').first().waitFor();
    assert(!(await verify.locator('main').innerText()).includes('Өмүр Үсөн уулу'));
    await verify.locator('#recipient').fill('Өмүр Үсөн уулу');
    await verify.locator('form button').click();
    await verify.getByText('Аты-жөнү дал келет.').waitFor();
    assert.equal((await verify.request.get(base + '/api/certificates/document/' + certificateId)).status(), 404);
    const documentUrl = base + '/api/certificates/document/' + certificateId + '?format=svg&lang=ky';
    assert.equal((await verify.request.get(documentUrl)).status(), 404);
    const originalSvg = await host.request.get(documentUrl).then(r => r.text());
    assert.match(originalSvg, /class="certificate-signature"/);
    assert.match(originalSvg, /Өмүр Үсөн уулу/);
    assert.match(originalSvg, /Упай · [0-9]+/);
    assert.equal((await verify.request.get(base + '/api/certificates/verify/' + certificateId).then(r => r.text())).includes('signature'), false);
    const savedSignature = await host.request.get(base + '/api/account/certificate-signature').then(r => r.json());
    assert.equal((await host.request.post(base + '/api/account/certificate-signature', {
      data: { action: 'revoke', revision: savedSignature.signature.revision }
    })).status(), 200);
    assert.equal(await host.request.get(documentUrl).then(r => r.text()), originalSvg);
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click();
    assert.equal(await host.locator('#diplomaSelect option').count(), 3);
    const teacherAward=host.locator('dialog.certificate-dialog[open]');
    await host.locator('#diplomaSelect').selectOption({ index: 1 });
    await host.locator('#diplomaButton').click();
    await teacherAward.waitFor();
    assert.match(await teacherAward.locator('canvas').getAttribute('aria-label'), /Ала-Тоо/);
    await nexusScreenshot(host, '10-certificate-teacher.png');
    await teacherAward.getByRole('button',{name:/^(Жабуу|Закрыть)$/}).click();
    await teacherAward.waitFor({state:'detached'});
    await host.locator('#diplomaSelect').selectOption({ index: 2 });
    await host.locator('#diplomaButton').click();
    await teacherAward.waitFor();
    await nexusScreenshot(host, '14-certificate-third-place.png');
    await teacherAward.getByRole('button',{name:/^(Жабуу|Закрыть)$/}).click();
    await teacherAward.waitFor({state:'detached'});
    const [csv] = await Promise.all([host.waitForEvent('download'), host.locator('#exportQR12').click()]);
    assert(!(await fs.readFile(await csv.path(), 'utf8')).includes('Ала-Тоо'));
    assert(!(await players[0].locator('#endBoard').textContent()).includes('Ала-Тоо'));
    await players[3].locator('#endMe').waitFor();
    assert.match(await players[3].locator('#endMe').textContent(), /упай/);
    if (nexusScreens) await certificate.saveAs(path.join(nexusScreens, 'certificate.pdf'));
    await nexusScreenshot(host, '06-glory-stage.png');
    await nexusScreenshot(players[0], '07-player-result.png');
    await players[0].goto(base + '/account.html');
    await players[0].locator('#myCertificates li').first().waitFor();
    assert.equal(await players[0].locator('#myCertificates li').count(), 1);
    console.log('Chromium · diagnostics');
    const smart = players[0];
    await smart.goto(base + '/smart-study.html');
    await smart.locator('#diagnosticSetup').waitFor();
    await smart.locator('#calculatorRows fieldset').first().locator('[name=correct]').fill('8');
    assert.equal(await smart.locator('#calculatorRows [name=incorrect]').count(), 0);
    await submitOnMobile(smart.locator('#calculatorForm button'));
    await smart.getByText('9 / 245 · 5%').waitFor();
    await nexusScreenshot(smart, '11-smart-mobile.png');
    await smart.locator('#smartLanguage').selectOption('ru');
    await smart.getByText('Диагностический тест', { exact: true }).waitFor();
    await smart.waitForFunction(async () => (await (await fetch('/api/account/me')).json()).profile.language === 'ru');
    await smart.reload();
    await smart.getByText('Диагностический тест', { exact: true }).waitFor();
    await smart.locator('#smartLanguage').selectOption('ky');
    await smart.locator('#diagnosticSetup button').click();
    await smart.locator('#diagnosticQuestion:not([hidden])').waitFor();
    const safe = await smart.request.get(base + '/api/account/diagnostic').then(response => response.json());
    assert.equal(Object.hasOwn(safe.attempt.question, 'right'), false);
    assert.equal(Object.hasOwn(safe.attempt.question, 'explanation'), false);
    await smart.reload();
    await smart.getByText('Суроо 1 / 15', { exact: true }).waitFor();
    for (let number = 1; number <= 15; number++) {
      await smart.getByText('Суроо ' + number + ' / 15', { exact: true }).waitFor();
      await smart.locator('#diagnosticSkip').click();
    }
    await smart.locator('#diagnosticResult:not([hidden])').waitFor();
    assert.match(await smart.locator('#diagnosticResult').innerText(), /0 \/ 15/);
    const savedReport = await smart.request.get(base + '/api/account/diagnostic').then(response => response.json());
    assert.equal(savedReport.history[0].skipped, 15);
    assert(savedReport.history[0].sections.every(section => section.percent === null));
    await smart.getByText('Даярдык · Маалымат жетишсиз', { exact: true }).waitFor();
    assert.equal(savedReport.last.review.length, 15);
    assert.equal((await smart.request.get(base + '/api/account/admin/smart-flags')).status(), 403);
    await nexusScreenshot(smart, '12-diagnostic-result.png');

    await host.waitForFunction(async () => (await (await fetch('/api/account/live-history')).json()).games.length === 1);
    await host.locator('#again').click();
    await host.locator('#savedVariant.active').waitFor();
    await host.locator('[data-theme-choice="aurora"]').click();
    await host.locator('[data-v="custom"]').click();
    await host.locator('#customQuestions').fill(String.raw`Кошуңуз \(\frac{1}{2} + \frac{1}{2}\) | 1 | 2 | 3 | 4 | 1
Квадраттын канча жагы бар? | 4 | 3 | 5 | 6 | 1`);
    await host.locator('#create').click();
    await host.locator('#qr img').waitFor();
    await host.waitForFunction(previous => {
      const value = document.getElementById('code').textContent;
      return /^[A-HJ-NP-Z2-9]{5}$/.test(value) && value !== previous;
    }, code);
    const auroraCode = await host.locator('#code').textContent();
    console.log('Chromium · live game');
    const aurora = await pageFor({ viewport: { width: 320, height: 730 }, isMobile: true, hasTouch: true });
    const roomLink = base + '/join.html?room=' + auroraCode;
    const feedQR = await host.request.get(base + '/api/qr?text=' + encodeURIComponent(roomLink)).then(r => r.json());
    await aurora.addInitScript(url => {
      navigator.mediaDevices.getUserMedia = async () => {
        const frame = document.createElement('canvas');
        frame.width = frame.height = 320;
        const image = new Image();
        image.src = url;
        await image.decode();
        const stream = frame.captureStream(10);
        const context = frame.getContext('2d');
        const draw = () => {
          if (!stream.active) return;
          context.fillStyle = 'white';
          context.fillRect(0, 0, 320, 320);
          context.drawImage(image, 30, 30, 260, 260);
          requestAnimationFrame(draw);
        };
        draw();
        window.testCamera = stream;
        return stream;
      };
    }, feedQR.dataUrl);
    await aurora.goto(base + '/join.html');
    await aurora.locator('#name').fill('Аалам');
    await aurora.getByRole('button', { name: 'QR камераны ачуу', exact: true }).click();
    await aurora.locator('#s-wait').waitFor();
    assert.equal(await aurora.evaluate(() => window.testCamera.getVideoTracks()[0].readyState), 'ended');
    await aurora.reload();
    await aurora.locator('#s-wait').waitFor();
    assert.equal(await aurora.locator('body').getAttribute('data-theme'), 'aurora');
    assert(await aurora.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await host.locator('#start').click();
    await aurora.locator('#qText math').waitFor();
    await nexusScreenshot(aurora, '08-aurora-math.png');
    await aurora.locator('#qOpts button').first().click();
    await aurora.locator('#s-res .result.ok').waitFor();
    await host.locator('#nextSeconds').selectOption('60');
    await host.waitForFunction(() => document.querySelector('#nextSeconds').dataset.seconds === '60');
    await host.locator('#next').click();
    await aurora.locator('#s-q.on').waitFor();
    assert.equal(await aurora.locator('#qRoute .visited').count(), 1);
    assert.match(await aurora.locator('#leaders24').innerText(),/#1.*[0-9]{3}/);
    assert(!(await aurora.locator('#leaders24').innerText()).includes('Аалам'));
    assert(Number(await aurora.locator('#qTimer').textContent()) > 55);
    await aurora.locator('#qOpts button').first().click();
    await aurora.locator('#s-res .result.ok').waitFor();
    await host.locator('#next').click();
    await aurora.locator('#s-end').waitFor();
    assert.equal(await aurora.locator('body').getAttribute('data-theme'), 'aurora');

    console.log('NEXUS: six themes, mobile/desktop, QR, projector privacy, timer, restart recovery, scoring, motion and exports passed');

    console.log('Chromium · profile');
    await phone.goto(base + '/university.html');
    await phone.locator('#universityCity').selectOption('Ош');
    assert((await phone.locator('#universityCards article').count()) >= 2);
    await phone.getByRole('button', { name: 'Салыштырууга сактоо · ОшМУ' }).click();
    await phone.locator('#universityCompare').waitFor();
    await phone.locator('#universityField').selectOption('health');
    await phone.locator('#oshsu a[href*="id=oshsu"]').first().click();
    await phone.getByRole('link', { name: 'Биология', exact: true }).click();
    await phone.locator('#subjectTheory').getByText('Митоз жана мейоз', { exact: true }).waitFor();
    await phone.locator('#subjectTheory').getByText('Митоз жана мейоз', { exact: true }).click();
    await phone.getByText('Баштапкы 2n=12 клетканы салыштыр.').waitFor();
    await phone.goto(base + '/study-guide.html#guide-columns');
    const guide = phone.locator('#guide-columns');
    await guide.locator('input[type=radio]').first().check();
    await guide.getByRole('button', { name: 'Жоопторду текшер', exact: true }).click();
    await guide.getByText('1/3 туура жооп.', { exact: true }).waitFor();

    await host.goto(base + '/formula.html');
    assert.equal((await phone.request.get(base + '/math-studio17.js')).status(), 403);
    assert.equal(await host.evaluate(() => performance.getEntriesByType('resource').some(row => row.name.endsWith('/math-studio17.js'))), false);
    await host.locator('#studioOpen').click();
    await host.locator('#studioWorkspace canvas').waitFor();
    await host.locator('#studioWorkspace select[name=shape]').selectOption('vector');
    await host.locator('#studioWorkspace input[name=cut]').check();
    assert.match(await host.locator('#studioWorkspace output').textContent(), /v = \(1; 1; 1\)/);
    await host.locator('#lessonLoad').click();
    await host.locator('#lessonQuestion').waitFor();
    assert.equal(await host.locator('#lessonAnswer').isVisible(), false);
    await host.locator('#lessonAnswerButton').click();
    await host.locator('#lessonAnswer').waitFor();
    await host.locator('#lessonNext').click();
    assert.equal(await host.locator('#lessonAnswer').isVisible(), false);
    await host.locator('#graphType').selectOption('vector');
    assert.match(await host.locator('#graphCaption').textContent(), /Вектор/);
    await host.getByRole('button', { name: 'Квадраттык тамыр', exact: true }).click();
    await host.locator('#formulaPreview math msqrt').waitFor({ state: 'attached' });
    assert.equal(await host.request.get(base + '/assets/katex.js').then(response => response.status()), 200);
    await host.goto(base + '/index.html');
    await host.locator('.ag-hero').waitFor();
    assert.equal(await host.locator('#ag16Nav a[href="admin16.html"]').count(), 0);
    assert.equal(await host.locator('#ag16Nav a[href="multiplayer.html"]').count(), 1);
    assert.equal(await host.locator('#agModules .ag-tile').count(), 5);
    await homeScreenshot(host, '05-teacher-desktop.png');
    await host.locator('#ag16Toggle').click();
    assert.equal(await host.locator('#ag16Toggle').getAttribute('aria-expanded'), 'false');
    await host.locator('#ag16Toggle').click();
    assert.equal(await host.locator('#ag16Mode').isVisible(), false);
    assert.equal((await host.request.get(base + '/api/account/me').then(response => response.json())).role, 'teacher');
    const activation = await host.request.post(base + '/api/account/admin/activate',
      { data: { key: process.env.ORT_ADMIN_SETUP_KEY } });
    assert.equal(activation.status(), 200);
    await host.goto(base + '/admin16.html');
    await host.getByText('Катталган аккаунттар', { exact: true }).waitFor();
    await host.locator('#ag16Nav [data-menu-key=control]').waitFor();
    await host.locator('#ag16Nav [data-menu-key=adminSignatures]').waitFor();
    assert.equal(await host.locator('#ag16Nav a[href="multiplayer.html"]').count(), 0);
    await homeScreenshot(host, '07-admin-desktop.png');
    const adminPhone = await pageFor({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      colorScheme: 'dark', storageState: await host.context().storageState() });
    await adminPhone.goto(base + '/admin16.html');
    await adminPhone.getByText('Катталган аккаунттар', { exact: true }).waitFor();
    assert.equal(await adminPhone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await adminPhone.locator('#ag16Toggle').click();
    await adminPhone.locator('#ag16Nav [data-menu-key=adminSignatures]').waitFor();
    await homeScreenshot(adminPhone, '08-admin-menu-phone.png');
    await host.locator('#ag16Nav [data-menu-key=adminSignatures]').click();
    const directorSignature = host.locator('#adminPanel');
    await drawSignature(host, directorSignature);
    await directorSignature.getByLabel('Аты-жөнү', { exact: true }).fill('Директор Өмүрбек');
    await directorSignature.getByRole('checkbox').check();
    await directorSignature.getByRole('button', { name: 'Алдын ала көрүү', exact: true }).click();
    await directorSignature.getByRole('img', { name: 'Сертификаттын алдын ала көрүнүшү' }).waitFor();
    await nexusScreenshot(host, '16-admin-signature.png');
    await directorSignature.getByRole('button', { name: 'Кол тамганы сактоо', exact: true }).click();
    await directorSignature.getByText('Жөндөө сакталды.', { exact: true }).waitFor();
    await host.locator('#ag16Nav [data-menu-key=adminUsers]').click();
    await host.getByRole('searchbox', { name: 'Аты же email' }).fill('test-student');
    await host.getByRole('button', { name: 'Издөө', exact: true }).click();
    await host.getByText(/test-student@example.invalid/).waitFor();
    await host.locator('#ag16Nav [data-menu-key=adminFeatures]').click();
    await host.getByRole('switch', { name: 'Сертификаттар' }).waitFor();
    await host.locator('#ag16Nav [data-menu-key=adminQuestions]').click();
    await host.getByText('Суроолордун сапатын текшерүү', { exact: true }).waitFor();
    const coverage = host.locator('details').filter({ has:host.locator('summary', { hasText:'Темалардын жетиштүүлүгү' }) });
    await coverage.locator('summary').click();
    await coverage.getByRole('table').waitFor();
    await coverage.locator('#coverageLanguage').selectOption('ru');
    await coverage.locator('#coverageItems').selectOption('all');
    const spelling=coverage.getByRole('row').filter({hasText:'E · Орфография'});
    await spelling.waitFor();
    assert(Number(await spelling.locator('td').nth(1).textContent())>=7);
    assert.equal(await coverage.getByText(/Тема не размечена/u).count(),0);
    await nexusScreenshot(host, '13-question-audit.png');
    await host.locator('#ag17ProfileToggle').click();
    await host.locator('#ag16Mode').selectOption('student');
    await host.waitForURL('**/index.html');
    assert.equal((await host.request.get(base + '/api/account/me').then(response => response.json())).role, 'admin');
    assert.equal((await phone.request.get(base + '/api/account/admin')).status(), 403);

    await phone.goto(base + '/account.html#settings');
    await phone.locator('[data-profile-tab=avatar]').click();
    await phone.locator('#profilePhoto').setInputFiles({ name: 'invalid.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
    await phone.locator('#profileDialogStatus').getByText('PNG, JPEG же WebP сүрөтүн тандаңыз. Чеги — 10 МБ.').waitFor();
    await phone.locator('#profileClose').click();

    await phone.goto(base + '/tutor72.html');
    await phone.locator('#choices button').first().waitFor();
    assert.equal(await phone.locator('#language').inputValue(), 'ky');
    await phone.locator('#hint').click();
    assert((await phone.locator('#aiText').textContent()).trim());
    assert.equal(await phone.locator('#local').isVisible(), false);

    await phone.goto(base + '/');
    await phone.locator('#ag17ProfileToggle').click();
    await phone.locator('#ag16Logout').click();
    await phone.waitForURL('**/index.html');
    assert.equal((await phone.request.get(base + '/api/account/me').then(r => r.json())).email, null);
    assert.deepEqual(browserErrors, []);
    console.log('PASS Chromium: mobile, dark, registration form, password visibility, email/Google fixture login, exam resume, offline PWA, subject tabs, expiration and sync, Classroom QR, Test Builder PDF, Scan review and journal, CUP resume and submission, University filters and guide practice, online grading, four-player NEXUS pause, restart and final, bilingual certificates and verification, diagnostic resume and score calculator, formula, role modes, admin search, Excel/PDF reports and logout.');
  } finally {
    await browser?.close();
    if (io) await new Promise(resolve => io.close(resolve));
    else if (server?.listening) await new Promise(resolve => server.close(resolve));
    await fs.rm(data, { recursive: true, force: true });
  }
}

run().catch(error => {
  console.error(error);
  if (process.env.GITHUB_ACTIONS === 'true') {
    const details = String(error.stack || error).slice(0, 3500).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    console.error('::error title=Chromium suite failed::' + details);
  }
  process.exitCode = 1;
});
