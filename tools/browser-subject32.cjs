'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
for(const key of ['DATABASE_URL','RENDER','ORT_HTTPS'])delete process.env[key];
process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'ag32-'));
const {server,io}=require('../server');
const records=process.env.CHECK33 ? require('../subject-additions33') : require('../subject32'),out=process.env.SHOTS32;
if(out)fs.mkdirSync(out,{recursive:true});
const widths=[390,820,1440];
const expected={biology:40,chemistry:40,math:40,physics:40,history:40,kyrgyz:40,russian:40,english:50,geography:9};
async function check(){
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 for(const lang of ['ky','ru']){
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:860}});
  const errors=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.addInitScript(l=>localStorage.setItem('agartuu_language_v16',l),lang);
  const quiz=page.locator('#quiz');
  const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(window.ORT_PROFILE12.key(k))||'[]'),key);
  const submit=async count=>{
   assert.equal(await quiz.locator('fieldset').count(),count);
   assert.equal(await quiz.locator('details').count(),0);
   await quiz.locator('input').first().check();
   await quiz.locator('form button').last().click();
   await quiz.locator('details').first().waitFor();
   assert.equal(await quiz.locator('details').count(),count);
  };
  for(const [subject,size] of Object.entries(expected)){
   const item=records.find(q=>q.subject===subject&&q.svg)||records.find(q=>q.subject===subject);
   assert(item,subject);
   await page.goto(base+'/subject15.html?subject='+subject);
   await page.locator('#subject-tab-practice').click();
   await page.selectOption('#agTopic',item.lesson);
   await page.selectOption('#agDifficulty',['easy','medium','hard','advanced'][item.level-1]);
   await page.locator('#agCount').selectOption(await page.locator('#agCount option').last().getAttribute('value'));
   await page.getByRole('button',{name:lang==='ky'?'Машыгууну баштоо':'Начать практику',exact:true}).click();
   await quiz.locator('fieldset').first().waitFor();
   const selected=(await read('agartuu214_subject_rotation')).at(-1).indices;
   const family=records.filter(q=>q.id===item.id||item.familyId&&q.familyId===item.familyId);
   const chosen=await page.evaluate(({subject,selected})=>selected.map(i=>window.ORT15_SUBJECTS[subject].rows[i]),{subject,selected});
   assert(chosen.every(q=>q[0]===item.lesson&&(q[5]||'medium')===['easy','medium','hard','advanced'][item.level-1]));
   const index=chosen.findIndex(row=>family.some(q=>q.id===row[6]));
   assert(index>=0,subject);
   const field=quiz.locator('fieldset').nth(index);
   await field.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
   if(item.svg)await field.locator('img[src^="data:image/svg"]').first().evaluate(n=>n.decode());
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    await field.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
    assert(await field.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth+1),subject+' '+width);
    if(out)await page.screenshot({path:path.join(out,lang+width+'-'+subject+'.png'),animations:'disabled'});
   }
   await submit(selected.length);
   await page.locator('#subject-tab-mock').click();
   await page.locator('#subjectMock > button').first().click();
   const timer=quiz.locator('[role=timer]');
   await timer.waitFor();
   const time=await timer.innerText();
   assert.match(time,/\d+:\d\d/);
   const ids=(await read('agartuu214_subject_rotation')).at(-1).indices;
   assert.equal(new Set(ids).size,size);
   assert(ids.every(i=>!selected.includes(i)),subject+' immediate repeat');
   if(subject==='biology'){
    await page.waitForFunction(t=>document.querySelector('#quiz [role=timer]').innerText!==t,time);
    const families=await page.evaluate(({ids,subject})=>window.AG31_SUBJECTS.distinct(ids.map(i=>({question:window.ORT15_SUBJECTS[subject].rows[i]}))).length,{ids,subject});
    assert.equal(families,size);
   }
   await submit(size);
   await page.reload();
   const saved=(await read('agartuu16_subject_results')).filter(q=>q.subject===subject);
   assert.deepEqual(saved.map(q=>q.mode),['practice','mock']);
   console.log(lang,subject,selected.length,size,time);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>io.close()));
