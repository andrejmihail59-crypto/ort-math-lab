'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS','ORT_ADMIN_EMAIL'])delete process.env[key];
const dir=process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'ag31-'));
const email='preview@example.invalid',sub='preview31';
const rows=[121,144,138,164,156,179,193].map((score,i)=>({id:'trial'+i,score,maxScore:245,mode:'exam',total:150,correct:Math.floor(score*150/245),completedAt:new Date(Date.now()-(7-i)*86400000).toISOString(),breakdown:[{id:'A',correct:17,total:30}]}));
fs.writeFileSync(path.join(dir,'accounts.json'),JSON.stringify({[email]:{role:'student',verified:true,firebaseUid:sub,results:rows,profile16:{name:'Айдана Токтосунова',language:'ky'}}}));
require('../firebase-server').verify=async token=>{assert.equal(token,sub);return {email,sub,exp:Math.floor(Date.now()/1000)+3600}};
const {server,io}=require('../server');
async function run(){
 const base='http://127.0.0.1:'+server.address().port,folder=process.env.SHOTS31;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({serviceWorkers:'block',hasTouch:true});
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',d=>d.accept());
 await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
 const r=await page.request.post(base+'/api/account/firebase',{data:{idToken:sub}});
 assert.ok(r.ok());
 await page.addInitScript(id=>localStorage.setItem('ort12_active_profile',id),(await r.json()).profileId);
 const shot=async name=>{
   await page.waitForTimeout(400);
   const info=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.body.innerText.slice(0,38).replaceAll('\n',' ')]);
   console.log(name,...info);
   if(folder)await page.screenshot({path:path.join(folder,info[0]+'-'+name+'.png'),animations:'disabled'});
   if(info[1]>info[0]+1)errors.push(name+' '+info.join(' '));
 };
 if(process.env.CHECK31||process.argv.includes("--flows")){
   await page.setViewportSize({width:390,height:880});
   await page.goto(base+'/index.html');
   await page.locator('.learn31').waitFor();
   assert.match(await page.title(),/AGARTUU 31\.0/);
   assert.equal(await page.locator('.learn31 a[href*=lab23]').count(),0);
   assert.equal(await page.locator('.edition31').textContent(),'AGARTUU 31.0');
   assert.equal(await page.locator('#ag16Bottom a').count(),5);
   await page.locator('.switch31').click();
   await page.waitForFunction(()=>document.documentElement.lang==='ru'&&document.querySelector('.summit31 h2')?.textContent==='Пробный ОРТ');
   await shot('russian');
   await page.goto(base+'/ort-platform.html?mode=short#setup');
   await page.locator('#ptLanguage').waitFor();
   const footer=page.locator('.platform-wrap footer [data-ky]');
   assert.equal(await footer.innerText(),'Пробный ОРТ');
   await page.goto(base+'/index.html');
   await page.locator('.switch31').click();
   await page.waitForFunction(()=>document.documentElement.lang==='ky'&&document.querySelector('.summit31 h2')?.textContent==='Сынамык ЖРТ');
   for(const [section,lang,clock,count] of [['C1','ky',false,5],['C2','ru',true,5],['','ky',true,10]]){
     await page.goto(base+'/ort-platform.html?mode=short#setup');
     assert.equal(await footer.innerText(),'Сынамык ЖРТ');
     await page.selectOption('#ptLanguage',lang);
     await page.selectOption('#ptSection',section);
     await page.selectOption('#ptCount',String(count));
     await page.locator('#clock31').setChecked(clock);
     await page.locator('[data-action=start]').first().click();
     await page.waitForSelector('.ag17-testing');
     assert.equal(await page.locator('.pt-options').getAttribute('lang'),lang);
     assert.match(await page.locator('#ptClock').textContent(),clock?/\d+:\d+/:/Машыгуу|Практика/);
     const state=await page.evaluate(()=>{
       const d=JSON.parse(localStorage.getItem(ORT_PROFILE12.key('ort_platform_6_state'))).draft;
       return {count:d.items.length,unique:new Set(d.items.map(q=>q.id)).size,sections:d.items.map(q=>q.sec||q.sectionId).join(''),mode:d.mode};
     });
     assert.equal(state.count,count);
     assert.equal(state.unique,count);
     assert.equal(state.sections,section?'CCCCC':'AABBCCDDEE');
     assert.equal(state.mode,section?(clock?'quick':'practice'):'short-exam');
     await page.locator('[data-action=flag]').click();
     await page.locator('.pt-option').first().click();
     await page.locator('[data-action=next]').click();
     await page.locator('[data-action=prev]').click();
     assert.equal(await page.locator('[data-action=flag]').getAttribute('aria-pressed'),'true');
     await shot('test-'+(section||'all'));
   }
   await page.goto(base+'/lab23.html#microNephron');
   await page.locator('#scene[data-renderer=webgl]').waitFor();
   const panel=page.locator('.work31');
   await panel.locator('summary').click();
   const act=panel.locator('div').first().locator('button');
   await act.nth(0).click();
   await page.locator('#variables input').first().fill('7');
   await act.nth(1).click();
   assert.match(await panel.locator('output').innerText(),/Δ/);
   await panel.locator('div').last().locator('button').click();
   assert.equal(await page.locator('#variables input').first().inputValue(),'5');
   await act.nth(2).click();
   assert.equal(await page.locator('.lab-time30 input').inputValue(),'50');
   await act.nth(4).click();
   await panel.locator('div').last().locator('button').first().click();
   assert.match(await panel.locator('output').textContent(),/Туура|кызматы|Верно|функция/);
   await act.nth(5).click();
   await panel.locator('div').last().locator('button').filter({hasText:/Боумен/}).click();
   assert.equal(await panel.locator('button:disabled').count(),1);
   await shot('exercise');
   await page.goto(base+'/lab23.html#microEye');
   await page.locator('[data-find-slice]').click();
   assert.equal(await page.locator('#parts').isHidden(),true);
   assert.match(await page.locator('#explain').textContent(),/Чечекей|Хрусталик/);
   const lens=page.locator('#scene');
   await lens.evaluate(el=>el.scrollIntoView({block:'center'}));
   await shot('section');
   const box=await lens.boundingBox();
   await lens.click({position:{x:box.width*.38,y:box.height*.5}});
   await shot("lens");
   assert.match(await page.locator('#explain').textContent(),/Туура!|Верно!/);
   assert.equal(await page.locator('#parts button[aria-pressed=true]').count(),1);
   await page.goto(base+'/lab23.html#heart');
   await page.locator('#scene[data-anatomy=glb]').waitFor({timeout:45000});
   await page.locator('#parts button').first().click();
   const caption=page.locator('#explain');
   assert.match(await caption.textContent(),/Оң дүлөйчө · Правое предсердие · Atrium dextrum/);
   await caption.evaluate(el=>el.scrollIntoView({block:'center'}));
   await shot('landmarks');
   await panel.locator('summary').click();
   await act.filter({hasText:'Кызматын аныкта'}).click();
   const variants=panel.locator('div').last().locator('button');
   assert.equal(await variants.count(),4);
   await variants.first().click();
   assert.match(await panel.locator('output').textContent(),/Туура|кызматы/);
   assert.deepEqual(errors,[]);
   return;
 }
 for(const width of (process.env.W31||'390 1440').split(' ').map(Number)){
  await page.setViewportSize({width,height:width>800?960:860});
  for(const [name,url,sel] of [['home','index.html','#dashboard14[aria-busy=false]'],['exam','ort-platform.html#setup','.ag-exam-mode'],['short','ort-platform.html?mode=short#setup','#ptCount'],['subjects','subject15.html','.ag-subject-choice'],['results','index.html#results','.ag18-chart'],['profile','account.html','main'],['lab','lab23.html#heart','#scene[data-anatomy=glb]']]){
    if(process.env.PAGES&&!process.env.PAGES.split(' ').includes(name))continue;
    await page.goto(base+'/'+url,{waitUntil:'domcontentloaded'});
    await page.waitForSelector(sel,{state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    await shot(name);
    if(name==='home'){
      await page.evaluate(()=>localStorage.setItem('ort14_theme','dark'));
      await page.reload();await page.waitForSelector(sel);await shot('dark');
      await page.evaluate(()=>localStorage.setItem('ort14_theme','light'));
    }
    if(name==='short'){
      await page.selectOption('#ptSection','A');
      await page.locator('[data-action=start]').first().click();
      await page.waitForSelector('.ag17-testing');
      await shot('attempt');
    }
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>io.close(()=>fs.rmSync(dir,{recursive:true,force:true}))));
