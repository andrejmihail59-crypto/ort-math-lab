'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function checkReading(page,base,language,folder) {
  await page.goto(base+'/ort-platform.html#setup');
  await page.locator('#ptMain .ag-exam-mode').first().waitFor();
  await page.evaluate(language=>{
    const pool=language==='ky'?window.ORT_BANK_V7:window.ORT_RU72;
    const items=['map-010','map-009','bell-009','silence-007','sound-002','ditch-009'].map(key=>pool.find(r=>r.id==='ort26-'+key+'-'+language));
    const started=Date.now();
    const draft={items,answers:items.map(()=>null),flags:[],index:0,seconds:3600,
      deadline:started+3600000,mode:'quick',language,started};
    localStorage.setItem(window.ORT_PROFILE12.key('ort_platform_6_state'),JSON.stringify({bankVersion:7,draft}));
    location.hash='resume';
  },language);
  await page.reload();
  const width=page.viewportSize().width;
  const panel=page.locator('.ag-reading-text');
  const question=page.locator('.readingQuestions25 .ag-clean-prompt');
  const toggle=page.locator('.readSwitch25');
  const gotoQuestion=async()=>{
    if(!await question.isVisible() && await toggle.isVisible())await toggle.click();
    await question.waitFor();
  };
  async function capture(name){
    await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(folder)await page.screenshot({path:path.join(folder,'reading-'+language+'-'+width+'-'+name+'.png'),animations:'disabled'});
  }
  await panel.waitFor();
  const ky=language==='ky';
  assert.equal(await panel.locator('[data-line]').count(),ky?107:105);
  assert.deepEqual((await panel.locator('.ag-reading-line > span:first-child').allTextContents()).filter(Boolean).slice(0,3),['5','10','15']);
  await capture('text');
  assert.equal(await panel.evaluate(el=>el.scrollTop),0);
  for(const [i,refs] of (ky?[[42,49,105,107],[20],[138],[32,46,58,67],[],[]]:[[42,50,103,105],[19],[126],[33,48,59,69],[],[]]).entries()){
    if(i)await page.locator('[data-jump="'+i+'"]').evaluate(b=>b.click());
    await gotoQuestion();
    const prompt=await question.innerText();
    for(const n of refs)assert(prompt.includes(String(n)),prompt);
    assert.equal(await page.locator('.ag-reading-refs,.ag-cited-line,.ag-review-range,.ag-reading-text mark,.ag-review-evidence').count(),0);
    assert.equal(await question.locator('button,a').count(),0);
    assert.equal(await panel.evaluate(el=>el.scrollTop),0);
    if(i===3){
      assert.equal(await panel.locator('[data-line]').count(),ky?85:86);
      const expected=require('../tests/silence28.json')[language];
      const printed=await panel.locator('[data-line] > span:last-child').allTextContents();
      assert.deepEqual(printed.map(line=>line.trim().replace(/\s+/gu,' ')),expected);
    }
    if(i>=4){
      assert(!/\d/u.test(prompt));
      assert.equal(await panel.locator('[data-line]').count(),i===4?(ky?124:122):(ky?167:152));
      const options=await page.locator('.readingQuestions25').innerText();
      assert.equal((options.match(/\d+–\d+/gu)||[]).length,4,options);
    }
    await capture(['question','word','paired','silence','ranges','paired-ranges'][i]);
  }
  if(!await panel.isVisible())await toggle.click();
  await page.locator('.ag-reading-toggle').click();
  assert.equal(await panel.locator('[data-line]').count(),0);
  await page.locator('.ag-reading-toggle').click();
  assert(await panel.locator('[data-line]').count()>100);
  console.log('PASS reading without hints',language,width);
}
module.exports={checkReading};
