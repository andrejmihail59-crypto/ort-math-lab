'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = path.resolve(__dirname, '..');
const review = process.env.AGARTUU_TEACHER_REVIEW_FILE;
const destination = process.env.AGARTUU_EDUCATION_SCREENSHOTS;
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'agartuu-visual-stage2-'));
const checked = require('../tests/fixtures/assessment17.cjs')();
const localBank = review
  ? { version: 'local-review-fixture', questions: JSON.parse(fs.readFileSync(review, 'utf8')).questions
      .filter(row => row.scope === 'main').map(row => ({ ...row, assessment: true })) }
  : checked;
const newFile = path.join(data, 'local-fixture.json');
fs.writeFileSync(newFile, JSON.stringify(localBank));
delete process.env.DATABASE_URL;
delete process.env.RENDER;
delete process.env.ORT_HTTPS;
process.env.ORT_DATA_DIR = data;
process.env.ORT_ADMIN_EMAIL = 'pdf-admin@example.invalid';
process.env.ORT_ADMIN_UID = 'pdf-admin';
process.env.ORT_ADMIN_SETUP_KEY = 'fixture-pdf-admin-key-for-local-tests';
process.env.ORT_FEATURE_DIAGNOSTIC = 'on';
process.env.AGARTUU_ASSESSMENT_BANK_FILE = newFile;
require(root + '/firebase-server').verify = async token => ({
  email: token + '@example.invalid', sub: token, exp: Math.floor(Date.now() / 1000) + 3600
});
const { server, io } = require(root + '/server');
async function run() {
  let browser;
  const errors=[];
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const status=await fetch(base+'/api/assessment17/status').then(r=>r.json());
    assert.equal(status.modes.mathematics,true);
    for(const screen of ['desktop','phone']){
      const mobile=screen==='phone';
      const viewport=mobile?{width:390,height:844}:{width:1440,height:950};
      const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,colorScheme:mobile?'dark':'light'});
      page.on('pageerror',e=>errors.push(screen+': '+e.message));
      page.on('dialog',d=>d.accept());
      const signIn=await page.request.post(base+'/api/account/firebase',{data:{idToken:screen+'-stage2'}});
      assert.equal(signIn.status(),200);
      const go=url=>page.goto(base+'/'+url);
      async function shot(name, viewportOnly = false){
       await page.evaluate(()=>document.fonts.ready);
       if (destination) {
         fs.mkdirSync(destination, { recursive: true });
         await page.screenshot({path:path.join(destination,name+'-'+screen+'.png'),fullPage:!mobile&&!viewportOnly,animations:'disabled'});
       }
       assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,name+' '+screen);
      }
      await go('ort-platform.html#setup');
      await page.getByRole('heading',{name:'Сынамык ЖРТ'}).waitFor();
      await shot('01-ort-setup',true);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await page.evaluate(() => localStorage.setItem('agartuu19_published_practice_ky',
        JSON.stringify({removed:[],published:[{id:14900001,question:'Stale bank fixture'}]})));
      await page.locator('label').filter({has:page.locator('input[value="full"]')}).click();
      await page.locator('[data-action=start]').press('Enter');
      const shorter = page.locator('#ptBankShortage button');
      await page.waitForFunction(()=>Boolean(document.querySelector('#ptBankShortage button,[data-answer]')));
      if(await shorter.isVisible()) await shorter.press('Enter');
      await page.locator('[data-answer]').first().click();
      const chosen = await page.locator('.pt-option.selected').first().innerText();
      const getCounts=async()=>{
        const response=await page.request.get(base+'/api/account/question-exposure');
        assert.equal(response.headers()['cache-control'],'no-store');
        return Object.values((await response.json()).counts).reduce((sum,value)=>sum+value,0);
      };
      const reserved=await getCounts();
      assert(reserved>0);
      await page.context().setOffline(true);
      await page.reload();
      assert.equal(await page.locator('.pt-option.selected').first().innerText(), chosen);
      assert.equal(await page.evaluate(() => window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
        .some(row => [14900001,710280].includes(row.id))),false);
      assert.equal(await page.locator('.ag-comparison-instruction').count(),1);
      assert.equal(await page.locator('.ag-compare > div').count(),2);
      assert.deepEqual(await page.locator('.pt-option').allTextContents(),['А','Б','В','Г']);
      await shot('25-comparison',true);
      await page.locator('[data-action=next]').press('Enter');
      assert.equal(await page.locator('.ag-comparison-instruction').count(),0);
      const advance = async last => {
        if (mobile) await page.locator('[data-ag-exam-map]').click();
        await page.locator('[data-jump="' + last + '"]').click();
        await page.locator('[data-action=next]').press('Enter');
      };
      await advance(29);
      await advance(59);
      assert.equal(await page.locator('#scratchToggle').getAttribute('aria-expanded'),'false');
      await page.locator('#scratchToggle').click();
      assert.equal(await page.locator('#scratchToggle').getAttribute('aria-expanded'),'true');
      await advance(89);
      assert.equal(await page.locator('details.ag-exam-passage').getAttribute('open'),'');
      assert.equal(await page.getByRole('button',{name:'Сап номерлери'}).getAttribute('aria-pressed'),'true');
      if(mobile){
        await page.locator('.ag-reading-text').evaluate(node=>node.scrollTop=125);
        await page.waitForFunction(()=>document.querySelector('.ag-reading-text').scrollTop>100);
        await page.locator('.readSwitch25').click();
        await page.locator('.pt-option').first().waitFor();
        await page.locator('.readSwitch25').click();
        assert(await page.locator('.ag-reading-text').evaluate(node=>node.scrollTop>100));
      }
      assert.deepEqual(await page.locator('.ag-reading-line > span:first-child').allTextContents()
        .then(values=>values.filter(Boolean).slice(0,3)),['5','10','15']);
      await page.locator('[data-action=next]').press('Enter');
      assert.equal(await page.getByRole('button',{name:'Сап номерлери'}).getAttribute('aria-pressed'),'true');
      await shot('19-reading-lines',true);
      await page.context().setOffline(false);
      assert.equal(await getCounts(),reserved);
      if(mobile) await page.locator('[data-ag-exam-map]').click();
      await page.locator('[data-action=submit]').click();
      await page.locator('.pt-result').waitFor();
      await shot('02-ort-result',true);
      if(!mobile) {
        await go('ort-platform.html#setup');
        await page.evaluate(()=>{
          localStorage.removeItem('agartuu21_published_practice_ky');
          localStorage.removeItem('agartuu20_published_practice_ky');
          localStorage.removeItem('agartuu1945_published_practice_ky');
          localStorage.removeItem('agartuu1944_published_practice_ky');
          localStorage.removeItem('agartuu1942_published_practice_ky');
          localStorage.removeItem('agartuu1941_published_practice_ky');
          localStorage.setItem('agartuu194_published_practice_ky',JSON.stringify({revision:'19.4',
            removed:['700006'],published:[{id:'old-published-fixture',question:'Old cached question'}]}));
        });
        await page.context().setOffline(true);
        await page.reload();
        assert(await page.evaluate(()=>window.AGARTUU_PRACTICE.isArchived('ky','700006')));
        assert(!(await page.evaluate(()=>window.AGARTUU_PRACTICE.apply(window.ORT_buildBank(window).all,'ky')
          .some(row=>row.id==='old-published-fixture'))));
        await page.locator('label').filter({has:page.locator('input[name=ptMode][value="short"]')}).click();
        await page.locator('#ptCount').selectOption('5');
        assert.match(await page.locator('#ptMinutes').textContent(),/^5 /);
        await page.locator('[data-action=start]').press('Enter');
        // A saved test resumes offline (checked above). A new signed-in
        // attempt must reserve its quota on the server before it can start.
        await page.waitForFunction(()=>document.querySelector('#ptStartStatus')?.textContent.includes('Интернет'));
        assert.equal(await page.locator('[data-answer]').count(),0);
        await page.context().setOffline(false);
        await page.waitForFunction(()=>navigator.onLine);
        assert.equal(await getCounts(),reserved);
        await page.locator('[data-action=start]').press('Enter');
        await page.locator('[data-answer]').first().waitFor();
        await page.waitForFunction(()=>!Object.keys(localStorage).some(key=>key.startsWith(window.ORT_PROFILE12.key('agartuu194_exposure_event_'))));
        assert.equal(await getCounts(),reserved+5);
        await page.locator('[data-action=submit]').click();
        await page.locator('.pt-result').waitFor();
      }
      if (mobile) {
        await page.locator('[data-go="setup"]').last().click();
        await page.locator('label').filter({has:page.locator('input[name=ptMode][value="short"]')}).click();
        await page.locator('#ptLanguage').selectOption('ru');
        await page.locator('#ptCount').selectOption('5');
        assert.match(await page.locator('#ptMinutes').textContent(),/^5 /);
        await page.locator('[data-action=start]').press('Enter');
        await page.getByText('Сравните величины в колонках А и Б.').waitFor();
        await page.locator('[data-action=next]').press('Enter');
        await page.locator('[data-action=next]').press('Enter');
        await page.locator('.pt-question[lang="ru"]').waitFor();
        assert.equal(await page.locator('#scratchToggle').textContent(),'Открыть');
        await page.locator('[data-action=next]').press('Enter');
        await page.getByRole('button',{name:'Номера строк'}).click();
        assert.equal(await page.locator('.ag-reading-text').getAttribute('lang'),'ru');
        await page.locator('[data-ag-exam-map]').click();
        await page.locator('[data-action=submit]').click();
        await page.locator('.pt-result').waitFor();
      }
      await go('ort-platform.html#mistakes');
      await page.locator('.ag-mistake-stats').waitFor();
      await shot('03-mistakes',true);
      await go('ort-platform.html#setup');
      await page.evaluate(()=>{
        const ids=['ort192-inequality-reversal-ky','ort194-radical-offshoot-ky','ort1942-analogy-seal',
          'ort1942-catalog-link','ort1942-grammar-case','ort194-notice-common-topic-ky',700164];
        const bank=window.ORT_buildBank(window).all;
        const items=ids.map(id=>bank.find(row=>row.id===id));
        const key=window.ORT_PROFILE12.key('ort_platform_6_state');
        const state=JSON.parse(localStorage.getItem(key));
        state.draft={items,answers:[0,0,null,2,2,items[5].answer,items[6].answer],flags:[],index:0,seconds:0,deadline:null,mode:'practice',
          started:Date.now(),language:'ky'};
        localStorage.setItem(key,JSON.stringify(state));
      });
      await go('ort-platform.html#resume');
      await page.reload();
      await page.locator('.pt-question').waitFor();
      assert.equal(await page.locator('[data-answer-review]').count(),0);
      if(mobile)await page.locator('[data-ag-exam-map]').click();
      await page.locator('[data-action=submit]').click();
      const reviewPanel=page.locator('[data-answer-review]');
      await reviewPanel.locator('[data-review-filter="incorrect"]').click();
      assert.equal(await reviewPanel.locator('.ag-answer-card:not([hidden])').count(),1);
      await reviewPanel.locator('.ag-answer-card:not([hidden]) summary').click();
      await reviewPanel.getByRole('heading',{name:'Кадамдар',exact:true}).waitFor();
      assert.equal(await reviewPanel.locator('.ag-answer-card:not([hidden]) math').count()>0,true);
      await reviewPanel.locator('[data-review-filter="unanswered"]').click();
      assert.equal(await reviewPanel.locator('.ag-answer-card:not([hidden])').count(),1);
      await reviewPanel.locator('.ag-answer-card:not([hidden]) summary').click();
      await reviewPanel.getByRole('heading',{name:'Варианттарды талдоо'}).waitFor();
      await reviewPanel.locator('[data-review-filter="all"]').click();
      const readingCard=reviewPanel.locator('.ag-answer-card').nth(3);
      await readingCard.locator('summary').first().click();
      const evidenceButtons=readingCard.locator('.ag-review-evidence button');
      await evidenceButtons.last().click();
      assert.equal(await evidenceButtons.count(),2);
      assert.equal(await readingCard.locator('.ag-review-reading [data-line]:focus mark').count()>0,true);
      const firstLine=await evidenceButtons.first().textContent();
      await page.setViewportSize(mobile?{width:320,height:780}:{width:860,height:950});
      assert.equal(await evidenceButtons.first().textContent(),firstLine);
      await page.setViewportSize(viewport);
      await readingCard.locator('.ag-review-reader').evaluate(el=>el.scrollIntoView({block:'center'}));
      await shot('20-deep-reading-review',true);
      const newReadingCard=reviewPanel.locator('.ag-answer-card').nth(5);
      await newReadingCard.locator('summary').click();
      const newEvidence=newReadingCard.locator('.ag-review-evidence button');
      await newEvidence.last().click();
      assert.equal(await newEvidence.count(),2);
      assert.equal(await newReadingCard.locator('.ag-review-reading [data-line]:focus mark').count()>0,true);
      const newGrammarCard=reviewPanel.locator('.ag-answer-card').nth(6);
      await newGrammarCard.locator('summary').click();
      await newGrammarCard.getByRole('heading',{name:'Кошумча мисал'}).waitFor();
      assert.match(await newGrammarCard.innerText(),/Балдар короодо чуркашты/u);
      const mathCard=reviewPanel.locator('.ag-answer-card').first();
      await mathCard.locator('summary').first().click();
      await mathCard.getByRole('link',{name:'Окшош тапшырманы чыгаруу'}).click();
      await page.locator('#practice .op').first().waitFor();
      const topicUpdated=page.waitForResponse(response=>response.url().endsWith('/api/account/topic-learning') &&
        response.request().method()==='POST' && response.ok());
      await page.locator('#practice .op').first().click();
      const practicedTopic=new URL(page.url()).hash.slice(1).split('/')[0];
      assert.equal((await (await topicUpdated).json()).topics[practicedTopic].total,1);
      await go('topics.html');
      await page.locator('#list nav > a').first().waitFor();
      assert.equal(await page.locator('#list nav > a').count(),5);
      await shot('04-topics');
      await page.locator('#list a[href="#section-B"]').click();
      await page.locator('#list a[href="#section-B/percent"]').click();
      await page.locator('#list a[href="#percent"]').click();
      await shot('13-topic-lesson', true);
      await page.locator('#topicTest').click();
      await page.locator('#practice .op').first().waitFor();
      const emptyTopic=await page.evaluate(async()=>{
        const practice=window.AGARTUU_PRACTICE;
        await practice.ready('ky');
        const used=new Set(practice.apply(window.ORT_buildBank(window).all,'ky').map(row=>row.topicId));
        const curriculum=window.AGARTUU_CURRICULUM193;
        return window.ORT_TOPICS.find(topic=>topic.sec==='B' && curriculum.canonical(topic.id)===topic.id &&
          !curriculum.related(topic.id).some(id=>used.has(id)) && !practice.isTopicArchived('ky',topic.id))?.id;
      });
      if (emptyTopic) {
        await go('topics.html#'+emptyTopic);
        await page.locator('#topicTest').click();
        await page.getByText('Бул темада активдүү суроо жок.', {exact:true}).waitFor();
        assert.equal(await page.locator('#practice .op').count(),0);
      }
      await go('topics.html#plane');
      await page.locator('#topicTest').click();
      await page.locator('#practice .op').first().click();
      assert.equal(await page.locator('#practice .ok').count(),0);
      const savedProgress = page.waitForResponse(response=>response.url().endsWith('/api/account/topic-learning') &&
        response.request().method()==='POST' && response.ok());
      await page.getByRole('button',{name:'Тестти текшерүү'}).click();
      assert(await page.locator('#practice .ok').count()>0);
      assert((await (await savedProgress).json()).topics.plane.total>0);
      await go('topics.html#frac');
      const chart = page.locator('#app svg[role="img"]').first();
      const range = page.locator('#app input[type="range"]').first();
      await range.waitFor();
      const before = await chart.getAttribute('aria-label');
      await range.press('ArrowRight');
      assert.notEqual(await chart.getAttribute('aria-label'),before);
      if (mobile) {
        for (const width of [320,360,390,430]) {
          await page.setViewportSize({width,height:844});
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'lesson width '+width);
        }
        await page.setViewportSize(viewport);
      }
      await page.evaluate(()=>window.AGARTUU_I18N.activate('ru',{persist:false}));
      await page.getByRole('heading',{name:'Сравнение дробей',exact:true}).first().waitFor();
      await page.locator('#topicTest').click();
      await page.locator('#practice .op').first().waitFor();
      await page.evaluate(()=>window.AGARTUU_I18N.activate('ky',{persist:false}));
      await go('study-guide.html');
      await page.locator('.guide-nav a[href="#A"]').click();
      await page.locator('#A math mfrac').first().waitFor({state:'attached'});
      await page.reload();
      await page.locator('#guideResume').waitFor();
      assert.equal(await page.locator('#guideResume').getAttribute('href'),'#A');
      await page.evaluate(()=>window.scrollTo(0,0));
      await shot('05-guide',true);
      await page.locator('.guide-nav a[href="#B"]').click();
      const slider=page.locator('#guideLine input[name=slope]');
      await slider.waitFor();
      await slider.press('ArrowRight');
      await page.waitForFunction(()=>document.querySelector('#guideLine output').value.includes('a = 2'));
      await go('subject15.html');
      await page.locator('.ag-subject-choice').first().waitFor();
      assert.equal(await page.locator('.ag-subject-choice').count(),9);
      await shot('06-subjects',true);
      await page.locator('.ag-subject-choice[href*="biology"]').click();
      await page.getByRole('tab',{name:'Сынамык тест'}).click();
      await page.getByText('Расмий предметтик тест: 40 суроо, 60 мүнөт.').waitFor();
      await shot('07-subject-workspace',true);
      const catalog = await page.request.get(base + '/api/catalog').then(res => res.json());
      assert(catalog.mainLanguages.ru > 0);
      assert(catalog.subjectModules.find(subject => subject.id === 'chemistry').questions < 100);
      const russianDiagnostic = await page.request.post(base + '/api/account/diagnostic',
        {data:{action:'start',total:15,language:'ru'}});
      assert.equal(russianDiagnostic.status(),200);
      assert.equal((await russianDiagnostic.json()).attempt.language,'ru');
      await go('logic14.html');
      await shot('14-logic-setup', true);
      await page.locator('#logicCategory').selectOption('sudoku');
      await page.locator('#logicSize').selectOption(mobile?'6':'9');
      await page.locator('#logicStart').click();
      assert.equal(await page.locator('.ag-sudoku input').count(),mobile?36:81);
      await shot('08-logic-sudoku',true);
      await go('university.html');
      assert((await page.locator('#universityCards article').count())>8);
      await page.locator('#universityCity').selectOption('Ош');
      await page.locator('#oshsu a[href*="id=oshsu"]').first().click();
      await page.getByText('Босого балл',{exact:true}).waitFor();
      await page.getByText(/2026–2027-жылдагы расмий тарифтер/).waitFor();
      await shot('09-universities',true);
      await go('smart-study.html#calculator');
      await page.locator('#calculatorForm').waitFor();
      await shot('10-calculator',true);
      await go('assessment17.html');
      await page.locator('[data-action=mathematics]').click();
      await page.locator('.ag-compare').waitFor();
      const response=await page.request.get(base+'/api/account/assessment17').then(r=>r.json());
      assert.equal(response.attempt.questions.some(q=>Object.hasOwn(q,'answer')),false);
      let index=response.attempt.questions.findIndex(q=>q.diagram);
      if(index<0)index=response.attempt.questions.findIndex(q=>q.columns.some(x=>x.includes('\\frac')));
      const openQuestionMap = async () => { if(mobile) await page.locator('[data-ag-exam-map]').click(); };
      if(index>=0) { await openQuestionMap(); await page.locator('[data-index="'+index+'"]').click(); }
      await page.locator('.ag-compare').waitFor();
      await shot('11-comparisons',true);
      await page.locator('[data-choice="0"]').click();
      await page.locator('[data-choice="0"][aria-pressed="true"]').waitFor();
      await page.getByRole('button',{name:'Белгилөө',exact:true}).click();
      await page.locator('.ag-exam-numbers .flagged').waitFor({state:'attached'});
      await page.reload();
      await page.locator('.ag-exam-numbers').waitFor({state:'attached'});
      assert.equal(await page.locator('.ag-exam-numbers .flagged').count(),1);
      await openQuestionMap();
      await page.locator('[data-action=advance]').click();
      await page.locator('.ag-exam-heading').getByText(/ · Математика$/).waitFor();
      assert.equal(await page.locator('[data-choice]').count(),5);
      await shot('12-mathematics',true);
      await openQuestionMap();
      await page.locator('[data-action=advance]').click();
      await page.locator('#assessmentResult').waitFor();
      assert.equal(await page.locator('.ag-exam-review').count(),60);
      await shot('15-assessment-result', true);
      await go('ort-platform.html#home');
      await page.getByRole('link',{name:'Сынактардын тарыхы',exact:true}).click();
      await page.locator('#assessmentHistory .ag-assessment-history a').first().click();
      await page.locator('#assessmentResult .ag-exam-review').first().waitFor();
      assert.equal(await page.locator('#assessmentResult .ag-exam-review').count(),60);
      await page.close();
    }
    const archived = await browser.newPage({serviceWorkers:'block'});
    await archived.route('**/api/topic-lessons',route=>route.fulfill({json:{lessons:[],archived:['discount14']}}));
    await archived.goto(base+'/topics.html#percent');
    await archived.locator('nav.nav a[href="#percentup14"]').waitFor();
    assert.equal(await archived.locator('a[href="#discount14"]').count(),0);
    await archived.goto(base+'/topics.html#discount14');
    await archived.getByText('Бул тема архивде. Мурунку прогресс сакталган.',{exact:true}).waitFor();
    await archived.close();
    const importer=await browser.newPage({viewport:{width:1120,height:950}});
    importer.on('pageerror',error=>errors.push('PDF: '+error.message));
    importer.on('dialog',dialog=>dialog.accept());
    const adminSignIn=await importer.request.post(base+'/api/account/firebase',{data:{idToken:'pdf-admin'}});
    assert.equal(adminSignIn.status(),200);
    const activate=await importer.request.post(base+'/api/account/admin/activate',{data:{key:process.env.ORT_ADMIN_SETUP_KEY}});
    assert.equal(activate.status(),200);
    await importer.goto(base+'/admin16.html#questions');
    const panel=importer.locator('.ag194-import');
    await panel.getByText('PDF импорт',{exact:true}).click();
    await panel.locator('input[type=file]').setInputFiles({name:'original-fixture.pdf',mimeType:'application/pdf',
      buffer:require('../tests/fixtures/pdf194.cjs')()});
    await panel.getByLabel('Автор же укук ээси').fill('AGARTUU Fixture');
    await panel.getByLabel('Лицензия',{exact:true}).selectOption('AGARTUU-ORIGINAL');
    await panel.getByRole('checkbox').check();
    await panel.getByRole('button',{name:'PDFти ачуу',exact:true}).click();
    const candidate=panel.getByLabel('Табылган тапшырма');
    await candidate.locator('option[value="0"]').waitFor({state:'attached'});
    await candidate.selectOption('0');
    assert.match(await panel.getByLabel('Суроонун шарты',{exact:true}).inputValue(),/square is cut/);
    await panel.getByLabel('Тема',{exact:true}).selectOption('square14');
    await panel.getByLabel('Туура жооп · 1–5').fill('1');
    await panel.getByLabel('Чыгарылышы же түшүндүрмөсү').fill('The diagonal joins opposite vertices and divides the square into two triangles.');
    const drawing=panel.locator('canvas');
    await drawing.scrollIntoViewIfNeeded();
    const bounds=await drawing.boundingBox();
    await importer.mouse.move(bounds.x+bounds.width*.06,bounds.y+bounds.height*.64);
    await importer.mouse.down();
    await importer.mouse.move(bounds.x+bounds.width*.3,bounds.y+bounds.height*.92);
    await importer.mouse.up();
    await panel.getByRole('img',{name:'Чийменин үзүндүсү'}).waitFor();
    await panel.getByRole('button',{name:'Партияга кошуу',exact:true}).click();
    const result=importer.waitForResponse(response=>response.url().endsWith('/api/account/admin/pdf-imports'));
    await panel.getByRole('button',{name:'Долбоорлорду сактоо',exact:true}).click();
    assert.equal((await result).status(),201);
    await panel.getByRole('button',{name:/Долбоорду кароо/}).click();
    await importer.locator('#adminPanel .ag194-diagram img').waitFor();
    await importer.close();
    assert.deepEqual(errors,[]);
    console.log('PASS Chromium education: setup, results, mistakes, topics, guide, subject tabs, Sudoku, universities, calculator, closed-bank grading, and PDF import with diagram cropping.');
  } finally {
    await browser?.close();
    await new Promise(resolve => io.close(resolve));
    fs.rmSync(data, { recursive: true, force: true });
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
