'use strict';
// Exercise the deployed comparison markup on an isolated local guest draft.
// Reuse one actual pair of cells as a template; the full bank never enters storage.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
for(const key of ['RENDER','DATABASE_URL','ORT_HTTPS'])delete process.env[key];
const dir=process.env.ORT_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'columns31-'));
const {server,io}=require('../server');
const {teacherRows}=require('../managed-question-bank17-server');

async function audit(page,language){
  const rows=teacherRows(null,language).filter(r=>r.canonicalId?.startsWith('ort26-')&&r.sec==='A');
  assert(rows.length>0&&rows.every(r=>r.columns?.length===2));
  await page.addInitScript(lang=>localStorage.setItem('agartuu_language_v16',lang),language);
  await page.goto('http://127.0.0.1:'+server.address().port+'/ort-platform.html#setup');
  await page.locator('#ptMain .ag-exam-mode').first().waitFor();
  await page.evaluate(({language,id})=>{
    const pool=language==='ky'?window.ORT_BANK_V7:window.ORT_RU72;
    const items=[pool.find(q=>q.canonicalId===id)],started=Date.now();
    const draft={items,answers:[null],flags:[],index:0,seconds:3600,deadline:started+3600000,mode:'quick',language,started};
    localStorage.setItem(window.ORT_PROFILE12.key('ort_platform_6_state'),JSON.stringify({bankVersion:7,draft}));
    location.hash='resume';
  },{language,id:rows[0].canonicalId});
  await page.reload();
  await page.locator('.ag-compare').first().waitFor();
  await page.evaluate(rows=>{
    const template=document.querySelector('.ag-compare');
    const format=window.AGARTUU_QUESTION_FORMAT;
    const fragment=document.createDocumentFragment();
    for(const {id,columns} of rows){
      const cells=template.cloneNode(true);
      cells.dataset.columnCheck=id;
      cells.querySelectorAll(':scope > div > span').forEach((el,i)=>{
        el.replaceChildren();
        format.renderText(el,format.notation(columns[i]));
      });
      fragment.append(cells);
    }
    template.replaceWith(fragment);
  },rows.map(({canonicalId:id,columns})=>({id,columns})));
  const errors=[];
  for(const width of [390,820,1440]){
    await page.setViewportSize({width,height:900});
    const result=await page.evaluate(async()=>{
      const cells=Array.from(document.querySelectorAll('[data-column-check] > div > span'));
      document.body.getBoundingClientRect();
      await document.fonts.ready;
      const failures=[];
      for(const span of cells){
        const box=span.parentElement.getBoundingClientRect();
        const range=document.createRange();
        range.selectNodeContents(span);
        const rect=range.getBoundingClientRect();
        if(!rect.width||rect.left<box.left||rect.right>box.right||span.querySelector('.katex-error'))
          failures.push([span.closest('[data-column-check]').dataset.columnCheck,Math.round(rect.width),Math.round(box.width)]);
      }
      return {count:cells.length,failures};
    });
    assert.equal(result.count,2*rows.length);
    console.log(language,width,result.count,JSON.stringify(result.failures));
    errors.push(...result.failures);
  }
  return errors;
}
(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const errors=[];
    for(const language of ['ky','ru']){
      const page=await browser.newPage({serviceWorkers:'block'});
      errors.push(...await audit(page,language));
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();
    await new Promise(resolve=>io.close(resolve));
    fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(err=>{console.error(err);process.exitCode=1});
