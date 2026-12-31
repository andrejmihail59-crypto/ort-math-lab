'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

async function setup(page,base,{mode='short',lang='ky',section='',count=20,level='all'}={}){
  await page.goto(base+'/ort-platform.html#setup');
  await page.locator('.ag-exam-mode:has(input[value="'+mode+'"])').click();
  await page.locator('#ptLanguage').selectOption(lang);
  if(mode!=='full'){
    await page.locator('#ptSection').selectOption(section);
    await page.locator('#ptCount').selectOption(String(mode==='short'&&!section?count*5:count));
    await page.locator('#ptLevel').selectOption(level);
  }
  return page.locator('[data-action=start]');
}
async function check(page,count,language,name){
  await page.locator('.pt-option').first().waitFor();
  assert.equal(await page.locator('.ag181-question-count b').innerText(),'1 / '+count);
  assert.equal(await page.locator('.pt-options').getAttribute('lang'),language);
  const sections=await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(window.ORT_PROFILE12.key('ort_platform_6_state')));
    return state.draft.items.map(r=>r.sec||r.section);
  });
  assert.equal(sections.length,count);
  if(count===100||count===150)for(const id of 'ABCDE')assert.equal(sections.filter(s=>s===id).length,count/5);
  if(name){
    await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
    await page.screenshot({path:path.join(process.env.AG23_SHOTS,name+'.png'),animations:'disabled'});
  }
  console.log('PASS start',language,count,name||'');
}
module.exports={setup,check};
