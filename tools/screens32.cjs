'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const widths = [320,360,375,390,393,414,430,480,768,820,1024,1366,1440,1920];
const report = process.env.AGARTUU181_SCREENSHOTS;
const dark=process.argv.includes('--dark-ru');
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
    profile16:{name:email===learner ? 'Айдана Токтосунова' : asUser(email), target:230, language:dark?'ru':'ky'},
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
    if(dark)await context.addInitScript(()=>{
      localStorage.setItem('ort14_theme','dark');
      localStorage.setItem('agartuu_language_v16','ru');
    });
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

  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
    if(process.argv.includes('--staff')){
      const staff=await open(browser,teacher,{isMobile:false});
      const student=await open(browser,learner,{isMobile:false});
      const api=async(session,data)=>{
        const reply=await session.context.request.fetch(base+'/api/account/classroom',{method:data?'POST':'GET',data});
        assert.equal(reply.status(),200);
        return reply.json();
      };
      await api(staff,{action:'create',name:'ЖРТ · 11'});
      const {id,code}=(await api(staff)).groups[0];
      await api(student,{action:'join',code,alias:'Айдана',consent:true});
      await api(staff,{action:'assignment-create',id,title:'Геометрия',instructions:dark?'Постройте сечение куба.':'Кубдун кесилишин түзгүлө.'});
      const {page,go}=staff;
      const url='/classroom13.html?group='+encodeURIComponent(id);
      await page.setViewportSize({width:1440,height:960});
      const capture=async(name,selector)=>{
        for(const width of [1440,390]){
          await page.setViewportSize({width,height:width===390?860:960});
          await page.waitForTimeout(320);
          if(selector)await page.locator(selector).first().evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
          await screenshot(page,width+'-'+name);
          await noOverflow(page,name);
          console.log(width,name);
        }
      };
      await go(url);
      const panels=page.locator('.ag-classroom-detail > details');
      await panels.nth(4).waitFor({timeout:30000});
      const labels=await panels.locator(':scope > summary').allTextContents();
      assert.deepEqual([labels[1],labels[3],labels[4]],dark?['Электронный журнал','Посещаемость','Домашние задания']:['Электрондук журнал','Сабакка катышуу','Үй тапшырмалары']);
      for(const [n,name] of [[1,'journal'],[3,'attendance'],[4,'homework']]){
        await panels.nth(n).locator(':scope > summary').click();
        await capture(name,'.ag-classroom-detail > details[open]');
        await panels.nth(n).locator(':scope > summary').click();
      }
      await api(staff,{action:'archive-group',id,archived:true});
      await go(url);
      await panels.nth(2).locator(':scope > summary').click();
      await capture('archive','.ag-classroom-detail > details[open]');
      await page.setViewportSize({width:1440,height:960});
      await page.locator('#ag17Notifications').click();
      await page.locator('#ag17NotificationsHeading').waitFor();
      await capture('notifications');
      assert.deepEqual(errors,[]);
      return;
    }
    const shots=[
      [0,'home'],[3,'exam'],[9,'profile'],[10,'settings'],[14,'teacher'],[15,'classroom'],[18,'live'],[19,'admin'],[20,'users'],[22,'login'],[22,'register'],[['/login14.html?role=teacher&mode=reset','#submitAuth',null],'reset'],
      [['/plans.html','main',learner],'plans'],[['/olympiad22.html','main',learner],'olympiad'],[['/lab23.html#heart','#scene[data-anatomy=glb]',learner],'lab'],[['/subject15.html','main',learner],'subjects']
    ];
    const devices=new Map();
    for(const [n,id] of shots){
      if(process.env.AG32_ONLY && !process.env.AG32_ONLY.split(',').includes(id))continue;
      const [url,selector,user]=typeof n==='number'?screens[n]:n;
      if(!devices.has(user))devices.set(user,await open(browser,user,{isMobile:false}));
      const {page,go}=devices.get(user);
      await page.setViewportSize({width:1440,height:960});
      await go(url);await page.locator(selector).first().waitFor({timeout:30000});
      if(id==='register')await page.locator('#register').click();
      for(const width of [1440,390]){
        await page.setViewportSize({width,height:width===390?860:960});await page.waitForTimeout(310);
        await screenshot(page,width+'-'+id);
        await noOverflow(page,id);
        console.log(id,width,new URL(page.url()).pathname);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    await Promise.all([browser?.close(),safari?.close()]);
    await new Promise(resolve=>io.close(resolve));
    await fs.rm(dir,{recursive:true,force:true});
  }
}

run().catch(error => { console.error(error); process.exitCode=1; });
