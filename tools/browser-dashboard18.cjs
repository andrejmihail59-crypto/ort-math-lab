'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

async function run() {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'agartuu-browser18-'));
  let browser, desktopContext, io, proxy;
  try {
    for (const key of ['RENDER','DATABASE_URL','ORT_HTTPS','ORT_ADMIN_EMAIL']) delete process.env[key];
    process.env.ORT_DATA_DIR = data;
    process.env.AGARTUU_ASSESSMENT_BANK_FILE = path.join(data, 'assessment-fixture.json');
    await fs.writeFile(process.env.AGARTUU_ASSESSMENT_BANK_FILE, JSON.stringify(require('../tests/fixtures/assessment17.cjs')()));
    const learner = 'dashboard@example.invalid';
    const peer = 'peer@example.invalid';
    const group = 'Аналитика';
    const teacher = 'teacher@example.invalid';
    const { dateInBishkek } = require('../dashboard18-server');
    const today = dateInBishkek();
    const completedAt = new Date(today + 'T12:00:00+06:00').toISOString();
    const record = (id, score, ago) => ({ id, score, maxScore:245, mode:'exam', total:25, correct:19,
      completedAt:new Date(Date.parse(completedAt) - 60_000 - ago * 86_400_000).toISOString(), breakdown:[{ id:'B', total:15, correct:13 }, { id:'D', total:10, correct:6 }] });
    await fs.writeFile(path.join(data, 'accounts.json'), JSON.stringify({
      [learner]: { role:'student', verified:true, firebaseUid:'learner', results:[record('first', 168, 5), record('second', 192, 2), record('last', 216, 0)],
        profile16:{name:'Айдана Токтосунова', target:230}, assessment17:{ history:[{ id:'math', date:completedAt,
          mode:'mathematics', score:48, maximum:60, total:60, correct:48, breakdown:[{ section:'B', total:60, correct:48 }] }] } },
      [teacher]:{ role:'teacher', verified:true, firebaseUid:'teacher', groups13:[{
        id:'group', name:group, code:'GROUPCODE', members:[{ email:learner }, { email:peer }]
      }] },
      [peer]: { role:'student', verified:true, firebaseUid:'peer', ranking13:{ enabled:true, alias:'Тоо' },
        dailyChallenge18:{ [today]:{ result:{ correct:3, total:5 } } } }
    }));
    require('../firebase-server').verify = async token => {
      assert.equal(token, 'learner');
      return { email:learner, sub:token, exp:Math.floor(Date.now()/1000)+3600 };
    };
    const server = require('../server');
    io = server.io;
    await new Promise(resolve => server.server.listen(0, '127.0.0.1', resolve));
    const appPort = server.server.address().port;
    let newWorker = false;
    proxy = http.createServer((request, response) => {
      const forwarded = http.request({ host:'127.0.0.1', port:appPort, path:request.url, method:request.method, headers:request.headers }, upstream => {
        if (newWorker && request.url === '/sw.js') {
          // Serve a second real worker with a changed byte. Keep the fixture's asset release intact.
          const { 'content-length':_length, etag:_etag, ...headers } = upstream.headers;
          response.writeHead(upstream.statusCode, headers);
          upstream.on('data', chunk => response.write(chunk));
          upstream.on('end', () => response.end('\n// Second worker fixture\n'));
        } else {
          response.writeHead(upstream.statusCode, upstream.headers);
          upstream.pipe(response);
        }
      });
      forwarded.on('error', () => { response.writeHead(502); response.end(); });
      request.pipe(forwarded);
    });
    await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + proxy.address().port;
    browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'] });
    const errors = [];
    const open = async options => {
      const context = await browser.newContext(options);
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      return page;
    };
    async function signIn(page) {
      const session = await page.request.post(base + '/api/account/firebase', { data:{ idToken:'learner' } });
      assert.equal(session.status(), 200);
      const { profileId } = await session.json();
      await page.addInitScript(id => window.localStorage.setItem('ort12_active_profile', id), profileId);
    }
    async function screenshot(page, name) {
      const output = process.env.AGARTUU18_SCREENSHOTS;
      if (!output) return;
      await fs.mkdir(output, { recursive:true });
      await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); });
      await page.screenshot({ path:path.join(output, name), animations:'disabled' });
    }

    desktopContext = await chromium.launchPersistentContext(path.join(data, 'desktop'), {
      executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox'],
      viewport:{ width:1440, height:1000 }, colorScheme:'light', headless:true
    });
    const desktop = desktopContext.pages()[0];
    desktop.on('pageerror', error => errors.push(error.message));
    await signIn(desktop);
    await desktop.goto(base);
    await desktop.getByRole('heading', { name:/Айдана/ }).waitFor();
    assert.equal(await desktop.locator('.winter21-quick a').count(),4);
    assert.equal(await desktop.locator('.ag18-metric').count(),0);
    assert.equal(await desktop.locator('#ag16Nav a[href="admin16.html"]').count(),0);
    assert.equal((await desktop.request.get(base + '/admin16.html')).status(),403);
    const primary = await desktop.locator('.summit31 .start31').evaluate(element => {
      const style = getComputedStyle(element);
      return { text:style.color, background:style.backgroundColor };
    });
    assert.deepEqual(primary, { text:'rgb(255, 255, 255)', background:'rgb(6, 63, 255)' });
    await desktop.locator('.extra31 > summary').click();
    assert.match(await desktop.locator('.winter21-quick').innerText(),/230/);
    await desktop.locator('.ag24-progress summary').click();
    await desktop.locator('.ag24-progress [data-ag-achievement]').first().waitFor();
    assert.equal(await desktop.locator('.ag24-progress a').getAttribute('href'),'journey23.html');
    await desktop.locator('.ag24-progress summary').click();
    assert.equal(await desktop.locator('.ag-footer-official').count(),0);
    await screenshot(desktop, 'dashboard-light-desktop.png');
    await desktop.locator('.score31 a[href="index.html#results"]').click();
    await desktop.waitForFunction(() => document.querySelector('.ag18-metric strong')?.textContent === '192');
    assert.deepEqual(await desktop.locator('.ag18-metric strong').evaluateAll(rows => rows.map(row=>row.dataset.agCount)), ['192','216','48','4']);
    assert.equal(await desktop.locator('.ag18-trend svg[role="img"] circle').count(),3);
    assert.equal(await desktop.locator('.ag18-week > div').count(),7);
    assert.equal(await desktop.locator('.ag18-goal-ring').evaluate(el=>el.style.getPropertyValue('--goal-progress')), '94');


    await desktop.locator('#ag17ProfileToggle').click();
    await desktop.locator('#ag16Theme').selectOption('dark');
    await desktop.waitForFunction(() => document.body.classList.contains('dark'));
    await desktop.locator('#ag16Theme').selectOption('system');
    await desktop.emulateMedia({ colorScheme:'light' });
    await desktop.waitForFunction(() => !document.body.classList.contains('dark'));
    await desktop.emulateMedia({ colorScheme:'dark' });
    await desktop.waitForFunction(() => document.body.classList.contains('dark'));
    await desktop.locator('#ag17ProfileToggle').click();

    const ranking = desktop.locator('.ag18-ranking-settings');
    await ranking.locator('summary').click();
    await ranking.locator('[name=alias]').fill('Ала-Тоо');
    await ranking.locator('[name=enabled]').check();
    await ranking.getByRole('button', { name:'Сактоо' }).click();
    await desktop.locator('.ag18-ranking').getByText(group, { exact:true }).waitFor();
    assert.equal(await desktop.locator('.ag18-leaders li').count(),2);
    assert(!(await desktop.locator('.ag18-ranking').innerText()).includes(peer));
    await ranking.locator('summary').click();
    await ranking.locator('[name=enabled]').uncheck();
    await ranking.getByRole('button', { name:'Сактоо' }).click();
    await desktop.getByText('Рейтингге кошулуу ыктыярдуу.', { exact:false }).waitFor();

    await desktop.goto(base);
    await desktop.locator('.extra31 > summary').click();
    await desktop.locator('[data-ag-daily]').click();
    const daily = desktop.locator('.ag18-dialog');
    await daily.locator('fieldset').first().waitFor();
    assert.equal(await daily.locator('fieldset').count(), 5);
    for (const field of await daily.locator('fieldset').all()) await field.locator('input').first().check();
    await daily.getByRole('button', { name:'Жоопторду тапшыруу' }).click();
    await daily.locator('.ag18-daily-result').waitFor();
    await desktop.keyboard.press('Escape');
    await desktop.getByRole('button', { name:/Жоопторду көрүү/ }).waitFor();

    await desktop.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const installability = await desktop.context().newCDPSession(desktop);
    const { installabilityErrors } = await installability.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    const cached = await desktop.evaluate(async () => {
      const names = await caches.keys();
      const requests = await Promise.all(names.map(async name => (await (await caches.open(name)).keys()).map(key=>new URL(key.url).pathname)));
      return requests.flat();
    });
    assert(cached.includes('/index.html'));
    assert(!cached.some(url=>url.startsWith('/api/') || url === '/admin16.html'));

    // The new real worker remains waiting until the update is accepted.
    const changed = desktop.waitForEvent('domcontentloaded');
    newWorker = true;
    await desktop.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await desktop.locator('.ag18-update').getByRole('button', { name:'Жаңыртуу' }).waitFor();
    assert(await desktop.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting)));
    await desktop.locator('.ag18-update').getByRole('button', { name:'Жаңыртуу' }).click();
    await changed;
    await desktop.locator('.summit31').waitFor();

    const phone = await open({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, colorScheme:'dark', reducedMotion:'reduce' });
    await signIn(phone);
    await phone.goto(base);
    await phone.locator('.summit31').waitFor();
    assert.equal(await phone.locator('.ag18-hero').evaluate(el=>getComputedStyle(el).animationName), 'none');
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await phone.locator('#ag16Bottom').isVisible(), true);
    await screenshot(phone, 'dashboard-dark-phone.png');

    const tablet = await open({ viewport:{ width:820, height:1180 }, hasTouch:true });
    await signIn(tablet);
    await tablet.goto(base);
    await tablet.locator('.summit31').waitFor();
    assert(await tablet.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await tablet.goto(base + '/topics.html');
    await tablet.locator('nav.ag18-bottom').getByRole('link', {name:'Профиль'}).waitFor();
    assert(await tablet.locator('meta[name=viewport]').getAttribute('content').then(value=>value.includes('viewport-fit=cover')));

    assert.equal((await desktop.goto(base + '/tutor72.html')).status(), 200);
    const exam = await desktop.request.post(base + '/api/account/assessment17', {
      data:{ action:'start', mode:'mathematics', language:'ky' }
    });
    assert.equal(exam.status(), 200);
    const blockedTutor = await desktop.goto(base + '/tutor72.html');
    assert.equal(blockedTutor.status(), 403);
    assert(!(await desktop.evaluate(async () => (await caches.match('/tutor72.html')) !== undefined)));
    await tablet.goto(base + '/assessment17.html');
    await tablet.locator('body.ag-study-testing').waitFor();
    assert.equal(await tablet.locator('nav.ag18-bottom').isVisible(), false);

    const ios = await open({ viewport:{ width:375, height:812 }, isMobile:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1' });
    await ios.goto(base);
    await ios.getByRole('button', { name:'AGARTUU тиркемесин орнотуу' }).click();
    await ios.locator('.ag18-install-dialog').getByText(/Safari/).waitFor();
    await ios.keyboard.press('Escape');

    await ios.evaluate(() => {
      const event = new Event('beforeinstallprompt');
      event.prompt = async () => { window.ag18PromptUsed = true; };
      event.userChoice = Promise.resolve({ outcome:'accepted' });
      dispatchEvent(event);
    });
    await ios.getByRole('button', { name:'AGARTUU тиркемесин орнотуу' }).click();
    assert(await ios.evaluate(() => window.ag18PromptUsed));

    const offline = await open({});
    await offline.goto(base);
    await offline.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await offline.goto(base + '/topics.html');
    await offline.locator('main h1').waitFor();
    const title = await offline.title();
    await offline.context().setOffline(true);
    await offline.reload();
    assert.equal(await offline.title(), title);
    await offline.goto(base);
    await offline.getByRole('heading', { name:'Ким катары киресиз?' }).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS Chromium: dashboard, roles and opt-in, saved daily grade, themes, responsive layouts, reduced motion, installability, iOS guidance, worker update and offline material.');
  } finally {
    await desktopContext?.close();
    await browser?.close();
    if (proxy) await new Promise(resolve => proxy.close(resolve));
    if (io) await new Promise(resolve => io.close(resolve));
    await fs.rm(data, { recursive:true, force:true });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
